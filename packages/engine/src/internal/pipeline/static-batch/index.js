import { Group } from "three";

import Camera from "../../../camera";
import { FPS_FLAGS, IS_EDIT_MODE } from "../../constants";
import emitter from "../../engine-emitter";
import { EngineEvents } from "../../engine-events";
import { CURRENT_LIGHTING_STATE } from "../../lighting-state";
import Occlusion from "../../occlusion";
import Renderer from "../../renderer";
import Scene from "../../scene";
import { getPixelScale, isFullShadowRefresh } from "../instanced-geometry";
import { Batch, texturesOf } from "./batch";
import { bringBack, letGo } from "./pictures";
import { batchKey } from "./rules";
import { maxLayers } from "./texture-layers";

/**
 * FPS: draws the meshes that never move together.
 *
 * Every draw call costs the processor time, and a large world is thousands of
 * small still meshes that differ only by colour or texture. Once a mesh has
 * stayed where it is for a while, its triangles are copied, in world space,
 * into a batch with others like it, and one call draws all those in view.
 *
 * The mesh stays in the scene: its `visible` still says if it is in view, it
 * still hides what is behind it and still answers other code, but the
 * renderer passes over it (its layers are empty). As soon as it moves, changes
 * or goes away it leaves its batch and is drawn by itself again.
 */

/** Frames a mesh must have been still, and frames without new meshes, before batches are made. */
const SETTLE_FRAMES = 60;

/** ... but no longer than this for the oldest one: a busy world may never be quiet. */
const PATIENCE_FRAMES = 1200;

/** Fewer meshes than this are not worth a batch. */
const MIN_MESHES = 4;

/** A batch is sent to the graphics card in one go: larger ones would be felt. */
const MAX_VERTICES = 250000;

/** Work per frame while making batches (ms). */
const SLICE = 3;

/** Batches with less than this part left of what they were made for are taken apart. */
const MIN_LEFT = 0.25;

/** Finding the meshes is up to the scene's own objects: code walking the scene must not see each twice. */
class BatchGroup extends Group {
    traverse() {}
    traverseVisible() {}
    updateMatrixWorld() {}
}

export class StaticBatches {
    group = new BatchGroup();

    /** Every mesh with one instance and simple settings, with the frame it came. */
    tracked = new Map();

    /** mesh -> { batch, i, layers } for the meshes drawn by a batch. */
    placed = new Map();

    /** The instance (position, visible...) shared by the meshes of a model -> its meshes in a batch. */
    models = new Map();

    batches = new Set();

    frame = 0;
    changedAt = 0;
    work = null;
    active = true;
    listening = false;

    // ---- meshes --------------------------------------------------------

    add(mesh) {
        this._listen();
        this.tracked.set(mesh, this.frame);
        this.changedAt = this.frame;
    }

    /** The mesh changes, moves or goes away. */
    remove(mesh) {
        if (!this.tracked.delete(mesh)) return;

        this._leave(mesh);
    }

    _enter(mesh, batch, i) {
        const { wrapper } = mesh._single;

        this.placed.set(mesh, { batch, i, layers: mesh.layers.mask });

        if (!this.models.has(wrapper)) {
            this.models.set(wrapper, {
                meshes: new Set(),
                state: placeOf(wrapper, new Float64Array(11)),
                shown: null,
            });
        }

        const model = this.models.get(wrapper);

        model.meshes.add(mesh);
        batch.models[i] = model;

        if (this.active) this._takeOver(mesh);
    }

    _leave(mesh) {
        const place = this.placed.get(mesh);

        if (place == null) return;

        const { batch, i } = place;
        const { wrapper } = mesh._single;
        const model = this.models.get(wrapper);

        if (this.active) this._handBack(mesh);

        this.placed.delete(mesh);
        model.meshes.delete(mesh);
        if (model.meshes.size === 0) this.models.delete(wrapper);

        batch.drop(i);

        if (batch.left < batch.size * MIN_LEFT) this._takeApart(batch);
    }

    _takeApart(batch) {
        // first: the meshes leaving it ask for this again
        if (!this.batches.delete(batch)) return;

        for (const mesh of batch.meshes) {
            if (mesh == null) continue;

            this._leave(mesh);
            // it may join another batch later
            this.tracked.set(mesh, this.frame);
        }

        this.changedAt = this.frame;
        batch.dispose();
    }

    /** From now on the batch draws the mesh. */
    _takeOver(mesh) {
        // it may never have been in view: others draw with its instance buffers
        if (mesh.geometry.copyBuffer == null) {
            mesh.geometry.sort(mesh.instances, Camera.current, true);
        }

        mesh.removeEvents();
        mesh.layers.mask = 0;
        freeGeometry(mesh.geometry);
    }

    /** The mesh draws itself again. */
    _handBack(mesh) {
        mesh.layers.mask = this.placed.get(mesh).layers;
        mesh._single.filled = false;
        mesh.addEvents();
        texturesOf(mesh).forEach(bringBack);
    }

    // ---- making batches ------------------------------------------------

    _onPreRender = () => {
        this.frame++;

        const active = FPS_FLAGS.staticBatch !== false && !IS_EDIT_MODE && CURRENT_LIGHTING_STATE === true;

        if (active !== this.active) this._setActive(active);
        if (!active || !Scene.visible) return;

        if (this.work == null) {
            if (this.changedAt < 0 || this.tracked.size === this.placed.size) return;

            const since = this.frame - this.changedAt;

            if (since < SETTLE_FRAMES && this.frame % PATIENCE_FRAMES !== 0) return;

            this.changedAt = -1;
            this.work = this._make();
        }

        const start = performance.now();

        while (performance.now() - start < SLICE) {
            const { done, value } = this.work.next();

            if (done) {
                this.work = null;
                return;
            }

            // something to wait for: come back next frame
            if (value === true) return;
        }
    };

    /** Groups of meshes that can be drawn together. */
    *_plan() {
        const groups = new Map();
        let n = 0;

        for (const [mesh, since] of [...this.tracked]) {
            if (n++ % 32 === 0) yield;

            if (this.placed.has(mesh) || !this.tracked.has(mesh)) continue;

            // still, seen by the loop below, long enough
            if (mesh._single?.places !== 1 || mesh.updateEvent == null) continue;

            if (this.frame - since < SETTLE_FRAMES) {
                this.changedAt = this.frame;
                continue;
            }

            const key = batchKey(mesh);

            if (key == null) continue;
            if (!groups.has(key)) groups.set(key, []);

            groups.get(key).push(mesh);
        }

        const lists = [];

        for (const meshes of groups.values()) {
            const [texture] = texturesOf(meshes[0]);
            const most = texture ? maxLayers(texture) : Infinity;
            let list = [];
            let vertices = 0;
            let sources = new Set();

            for (const mesh of meshes) {
                const { count } = mesh.geometry.attributes.position;
                const own = texturesOf(mesh).map((t) => t.source);
                const added = own.filter((source) => !sources.has(source)).length;

                if (list.length && (vertices + count > MAX_VERTICES || sources.size + added > most)) {
                    lists.push(list);
                    list = [];
                    vertices = 0;
                    sources = new Set();
                }

                list.push(mesh);
                vertices += count;
                own.forEach((source) => sources.add(source));
            }

            lists.push(list);
        }

        return lists.filter((list) => list.length >= MIN_MESHES);
    }

    *_make() {
        for (const list of yield* this._plan()) {
            // some may have moved or gone while the others were made
            const meshes = list.filter((mesh) => this._isStill(mesh));

            if (meshes.length < MIN_MESHES) continue;

            const batch = new Batch(meshes.slice());

            this.building = batch;

            try {
                yield* this._finish(batch, meshes);
            } catch (e) {
                console.warn("static batch failed", e);
                batch.dispose();
            }

            this.building = null;
            yield true;
        }
    }

    *_finish(batch, meshes) {
        yield* batch.build(Renderer);

        // its shader, without stopping the picture; the meshes are drawn meanwhile
        let ready = false;
        const done = () => (ready = true);

        Renderer.compileAsync(batch.mesh, Camera.current, Scene).then(done, done);

        while (!ready) yield true;

        meshes.forEach((mesh, i) => {
            if (!this._isStill(mesh)) batch.drop(i);
        });

        if (batch.left < MIN_MESHES) {
            batch.dispose();
            return;
        }

        if (this.group.parent == null) Scene.add(this.group);

        this.group.add(batch.mesh);
        this.batches.add(batch);

        batch.meshes.forEach((mesh, i) => {
            if (mesh != null) this._enter(mesh, batch, i);
        });

        this._freeTextures(batch);
    }

    _isStill(mesh) {
        const single = mesh._single;

        return (
            this.tracked.has(mesh) &&
            single?.places === 1 &&
            single.geometry === mesh.geometry &&
            single.wrapper.dynamicShadow !== true &&
            isInScene(mesh)
        );
    }

    /** Textures only drawn from the arrays now: their first copy can go. */
    _freeTextures(batch) {
        const mine = new Set();

        for (const mesh of batch.meshes) {
            if (mesh != null) texturesOf(mesh).forEach((texture) => mine.add(texture));
        }

        if (mine.size === 0) return;

        for (const mesh of this.tracked.keys()) {
            if (this.placed.has(mesh)) continue;

            const material = mesh.lightingMaterials?.material ?? mesh.material;

            for (const name in material) if (material[name]?.isTexture) mine.delete(material[name]);
        }

        mine.forEach(letGo);
    }

    _setActive(active) {
        this.active = active;

        for (const mesh of this.placed.keys()) {
            if (active) this._takeOver(mesh);
            else this._handBack(mesh);
        }

        if (active) this.batches.forEach((batch) => this._freeTextures(batch));

        this.group.visible = active;
    }

    /** The graphics card lost everything, and the batches keep no copy: make them again. */
    _restart = () => {
        this.work = null;
        this.building?.dispose();
        this.building = null;
        for (const batch of [...this.batches]) this._takeApart(batch);
    };

    // ---- every frame ---------------------------------------------------

    _onRender = (scene, camera) => {
        if (!this.active || this.placed.size === 0) return;

        this._checkModels(scene, camera);

        const all =
            isFullShadowRefresh() || FPS_FLAGS.meshCull === false || FPS_FLAGS.maxDistance !== Infinity;

        for (const batch of this.batches) this._cull(batch, camera, all);
    };

    /** Models that moved leave their batches; hidden ones are not drawn. */
    _checkModels(scene, camera) {
        for (const [wrapper, model] of [...this.models]) {
            wrapper.updateFromSource();

            if (!isSamePlace(wrapper, model.state) || wrapper.dynamicShadow) {
                for (const mesh of [...model.meshes]) {
                    this._leave(mesh);
                    mesh._update(scene, camera);
                }
                continue;
            }

            const shown = wrapper.visible != false && wrapper.opacity != 0;

            if (shown !== model.shown) {
                model.shown = shown;
                for (const mesh of model.meshes) mesh._setWall(shown);
            }

            // for the draw order of the others drawing with these buffers
            wrapper.geometry.updateProjection(camera);
        }
    }

    _cull(batch, camera, all) {
        const { meshes, models, spheres, slots, shown, size } = batch;
        const { planes } = camera.frustum ?? Camera._frustum;
        const { elements } = camera.matrixWorld;
        const checkWalls = camera === Camera.current;
        const small =
            FPS_FLAGS.minPixels > 0 && camera.isPerspectiveCamera
                ? FPS_FLAGS.minPixels / (2 * getPixelScale(camera))
                : 0;
        let changed = false;

        for (let i = 0, o = 0; i < size; i++, o += 4) {
            const mesh = meshes[i];
            const radius = spheres[o + 3];
            let see = 0;

            // the same tests as a mesh on its own: InstancedPipelineMesh._updateSingle
            if (mesh != null && models[i].shown) {
                const x = spheres[o];
                const y = spheres[o + 1];
                const z = spheres[o + 2];

                see = 1;

                if (!all) {
                    for (let p = 0; p < 6 && see === 1; p++) {
                        const { normal, constant } = planes[p];

                        if (normal.x * x + normal.y * y + normal.z * z + constant < -radius) see = 0;
                    }

                    if (see === 1 && small > 0 && mesh._single.keepSmall === false) {
                        const distance = Math.hypot(x - elements[12], y - elements[13], z - elements[14]);

                        if (distance > radius && radius < distance * small) see = 0;
                    }

                    if (see === 1 && checkWalls && Occlusion.isHidden(slots[i])) see = 0;
                }
            }

            if (see === shown[i]) continue;

            shown[i] = see;
            changed = true;
        }

        // other code asks the mesh if it is in view; it may also have been changed there
        for (let i = 0; i < size; i++) {
            const mesh = meshes[i];

            if (mesh != null && mesh.visible !== (shown[i] === 1)) mesh.visible = !mesh.visible;
        }

        if (changed) batch.updateRanges();
    }

    _listen() {
        if (this.listening) return;

        this.listening = true;
        emitter.on(EngineEvents.PRE_RENDER, this._onPreRender);
        emitter.on(EngineEvents.BEFORE_SCENE_RENDER, this._onRender);
        Renderer?.domElement?.addEventListener("webglcontextrestored", this._restart);
    }
}

function isInScene(object) {
    while (object.parent != null) object = object.parent;

    return object === Scene;
}

function placeOf(wrapper, target) {
    const { position, rotation, scale } = wrapper;

    target[0] = position.x;
    target[1] = position.y;
    target[2] = position.z;
    target[3] = rotation[0];
    target[4] = rotation[1];
    target[5] = rotation[2];
    target[6] = rotation[3];
    target[7] = scale.x;
    target[8] = scale.y;
    target[9] = scale.z;

    return target;
}

const _place = new Float64Array(11);

function isSamePlace(wrapper, state) {
    placeOf(wrapper, _place);

    for (let i = 0; i < 10; i++) if (_place[i] !== state[i]) return false;

    return true;
}

/**
 * Takes the shape of a mesh off the graphics card; three puts it back if the
 * mesh is drawn by itself again. The instance buffers may be used by other
 * meshes and stay.
 */
function freeGeometry(geometry) {
    const { attributes, _maxInstanceCount } = geometry;

    geometry.attributes = Object.fromEntries(
        Object.entries(attributes).filter(([, attribute]) => !attribute.isInstancedBufferAttribute)
    );
    geometry.dispose();
    geometry.attributes = attributes;
    geometry._maxInstanceCount = _maxInstanceCount;
}

export default new StaticBatches();
