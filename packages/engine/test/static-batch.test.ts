import {
	BoxGeometry,
	Frustum,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	PerspectiveCamera,
	Quaternion,
	Texture,
	Vector3,
} from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { rendererMock, cameraMock } = vi.hoisted(() => ({
	rendererMock: {
		shadowMap: { autoUpdate: false, needsUpdate: false, enabled: true },
		domElement: { clientHeight: 1000, height: 1000, addEventListener: () => {} },
		getPixelRatio: () => 1,
		compileAsync: () => Promise.resolve(),
	},
	cameraMock: { current: null as any, _frustum: null as any },
}));

vi.mock("../src/internal/renderer.js", () => ({ default: rendererMock }));
vi.mock("../src/camera", () => ({ default: cameraMock }));

import { FPS_FLAGS, STATIC_SHADOW_LIGHTS } from "../src/internal/constants";
import emitter from "../src/internal/engine-emitter";
import { EngineEvents } from "../src/internal/engine-events";
import { SET_LIGHTING_STATE } from "../src/internal/lighting-state.js";
import InstancedModelWrapper from "../src/internal/media/model/instanced-wrapper.js";
import GeometryInstancer from "../src/internal/pipeline/instanced-geometry.js";
import ModelPipeline from "../src/internal/pipeline/model.js";
import StaticBatches from "../src/internal/pipeline/static-batch/index.js";
import { mergeGeometries } from "../src/internal/pipeline/static-batch/geometry.js";
import { createTable } from "../src/internal/pipeline/static-batch/material.js";
import { bringBack, letGo } from "../src/internal/pipeline/static-batch/pictures.js";
import { batchKey, textureKey } from "../src/internal/pipeline/static-batch/rules.js";
import Scene from "../src/internal/scene.js";

const pipelineOptions = { visibleOnDiffuse: true, visibleOnOcclusion: true, visibleOnMirror: true };

/** A model as the loader makes it: one box per material, placed along x. */
function makeModel(materials: MeshStandardMaterial[], x = 0) {
	let copyBuffer: any = null;
	const meshes = materials.map((material, i) => {
		const box = new BoxGeometry().translate(i * 1.5, 0, 0);
		const geometry: any = new GeometryInstancer(box, {
			rotation: true,
			scale: true,
			opacity: true,
			useNormal: true,
			copyBuffer,
		});
		copyBuffer ??= geometry;
		return ModelPipeline.get(new Mesh(box, material), geometry, material, {
			instance: true,
			renderMode: "default",
			plugins: [],
			envmapIntensity: 1,
			pipelineOptions,
		} as any) as any;
	});
	const model = new InstancedModelWrapper({ instancedMeshes: meshes, collisionNode: null, useTransparency: false });
	const item: any = model.addItem({ position: { x, y: 0, z: -10 } });
	Scene.add(model);
	model.updateMatrixWorld(true);
	return { model, meshes, item };
}

const colours = (n: number, opts = {}) =>
	Array.from({ length: n }, (_, i) => new MeshStandardMaterial({ color: i * 1000 + 1, roughness: i / 10, ...opts }));

async function frames(n: number) {
	for (let i = 0; i < n; i++) {
		(emitter as any).emit(EngineEvents.PRE_RENDER, 0, 0);
		(emitter as any).emit(EngineEvents.BEFORE_SCENE_RENDER, Scene, cameraMock.current);
		await Promise.resolve();
	}
}

const batchMeshes = () => StaticBatches.group.children as any[];
/** Triangle corners the batches draw now. */
const drawn = () =>
	batchMeshes().reduce(
		(sum, m) => sum + (m.visible ? [...m._multiDrawCounts.slice(0, m._multiDrawCount)].reduce((a: number, b: any) => a + b, 0) : 0),
		0,
	);

function lookAlong(z: number) {
	const camera = new PerspectiveCamera(90, 1, 0.1, 500);
	camera.lookAt(0, 0, z);
	camera.updateMatrixWorld(true);
	const frustum = new Frustum().setFromProjectionMatrix(
		new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
	);
	(camera as any).frustum = frustum;
	cameraMock.current = camera;
	cameraMock._frustum = frustum;
}

beforeEach(() => {
	for (const child of [...Scene.children] as any[]) {
		if (child === StaticBatches.group) continue;
		child.dispose();
		Scene.remove(child);
	}
	expect(StaticBatches.batches.size).toBe(0);
	expect(StaticBatches.tracked.size).toBe(0);
	STATIC_SHADOW_LIGHTS.add(rendererMock);
	FPS_FLAGS.staticBatch = true;
	SET_LIGHTING_STATE(true);
	lookAlong(-1);
});

describe("static batches: rules", () => {
	const key = (material: MeshStandardMaterial) => batchKey(makeModel([material]).meshes[0]);

	it("lets colours share a batch, but not other settings", () => {
		const [a, b] = colours(2).map(key);
		expect(a).not.toBeNull();
		expect(a).toBe(b);
		expect(key(new MeshStandardMaterial({ side: 2 }))).not.toBe(a);
	});

	it("leaves out what is not plainly solid", () => {
		expect(key(new MeshStandardMaterial({ transparent: true }))).toBeNull();
		expect(key(new MeshStandardMaterial({ alphaTest: 0.5 }))).toBeNull();
		expect(key(new MeshStandardMaterial({ normalMap: new Texture() }))).toBeNull();
		expect(key(new MeshStandardMaterial({ depthWrite: false }))).toBeNull();
	});

	it("puts only textures of one size and setting together", () => {
		const make = (width: number, change = {}) => Object.assign(new Texture({ width, height: 4 } as any), change);
		expect(textureKey(make(4))).toBe(textureKey(make(4)));
		expect(textureKey(make(4))).not.toBe(textureKey(make(8)));
		expect(textureKey(make(4))).not.toBe(textureKey(make(4, { anisotropy: 8 })));
		expect(textureKey(make(4, { rotation: 1 }))).toBeNull();
		expect(textureKey(new Texture())).toBeNull();
	});
});

describe("static batches: geometry", () => {
	it("puts turned and scaled meshes in world space", () => {
		const { meshes, item } = makeModel(colours(2), 5);
		item.setQuaternion(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7));
		item.setScale(2, 3, 4);
		lookAlong(-1);
		meshes.forEach((mesh: any) => mesh._update(Scene, cameraMock.current));

		const work = mergeGeometries(meshes, null);
		let step = work.next();
		while (!step.done) step = work.next();
		const { geometry, starts, counts } = step.value as any;
		const matrix = new Matrix4().compose(
			new Vector3(5, 0, -10),
			new Quaternion().fromArray(item.rotation),
			new Vector3(2, 3, 4),
		);
		const own = meshes[1].geometry.attributes.position;
		const expected = new Vector3().fromBufferAttribute(own, 7).applyMatrix4(matrix);
		const got = new Vector3().fromBufferAttribute(geometry.attributes.position, own.count + 7);

		expect(got.distanceTo(expected)).toBeLessThan(1e-5);
		expect([...starts]).toEqual([0, 36]);
		expect([...counts]).toEqual([36, 36]);
		expect(geometry.index.array[36]).toBe(own.count + meshes[1].geometry.index.array[0]);
		expect(Math.round(geometry.attributes.normalRow.getW(own.count) * 32767)).toBe(1);
	});

	it("keeps each material in its row", () => {
		const materials = colours(3, { emissive: 0xffffff, emissiveIntensity: 2 });
		const { data } = createTable(makeModel(materials).meshes, () => 0).image as any;
		expect(data[12 * 2 + 3]).toBeCloseTo(0.2);
		expect(data[12 * 2]).toBeCloseTo(materials[2].color.r);
		expect(data[12 * 2 + 4]).toBe(2);
	});
});

describe("static batches: life", () => {
	it("draws still meshes together, and only those in view", async () => {
		const { meshes } = makeModel(colours(5));
		await frames(20);
		expect(StaticBatches.batches.size).toBe(0);
		await frames(120);

		expect(StaticBatches.batches.size).toBe(1);
		expect(drawn()).toBe(5 * 36);
		// neighbours in one range
		expect(batchMeshes()[0]._multiDrawCount).toBe(1);
		// the renderer passes over the meshes, other code still finds them
		expect(meshes.every((m: any) => m.layers.mask === 0 && m.visible)).toBe(true);

		lookAlong(1);
		await frames(1);
		expect(batchMeshes()[0].visible).toBe(false);
		expect(meshes.some((m: any) => m.visible)).toBe(false);
	});

	it("shows everything while the still shadows are drawn", async () => {
		makeModel(colours(5));
		await frames(140);
		lookAlong(1);
		rendererMock.shadowMap.autoUpdate = true;
		const light = { castShadow: true, isScene: true, shadow: { needsUpdate: true, autoUpdate: false } };
		STATIC_SHADOW_LIGHTS.add(light);
		await frames(1);
		expect(drawn()).toBe(5 * 36);
		STATIC_SHADOW_LIGHTS.delete(light);
		rendererMock.shadowMap.autoUpdate = false;
		await frames(1);
		expect(drawn()).toBe(0);
	});

	it("gives a mesh back when it moves", async () => {
		const still = makeModel(colours(5));
		const moving = makeModel(colours(5), 1);
		await frames(140);
		expect(drawn()).toBe(10 * 36);

		moving.item.position.y = 1;
		await frames(1);
		expect(drawn()).toBe(5 * 36);
		expect(moving.meshes.every((m: any) => m.layers.mask === 1 && m.visible && m.updateEvent)).toBe(true);
		expect(still.meshes.every((m: any) => m.layers.mask === 0)).toBe(true);
	});

	it("does not draw hidden models", async () => {
		const { item } = makeModel(colours(5));
		await frames(140);
		item.visible = false;
		await frames(1);
		expect(drawn()).toBe(0);
		item.visible = true;
		await frames(1);
		expect(drawn()).toBe(5 * 36);
	});

	it("can be switched off and on again", async () => {
		const { meshes } = makeModel(colours(5));
		await frames(140);
		FPS_FLAGS.staticBatch = false;
		await frames(2);
		expect(StaticBatches.group.visible).toBe(false);
		expect(meshes.every((m: any) => m.layers.mask === 1 && m.visible && m._single.filled)).toBe(true);
		FPS_FLAGS.staticBatch = true;
		await frames(1);
		expect(StaticBatches.group.visible).toBe(true);
		expect(meshes.every((m: any) => m.layers.mask === 0)).toBe(true);
	});

	it("goes away with its models", async () => {
		const a = makeModel(colours(5));
		const b = makeModel(colours(5));
		await frames(140);
		a.model.dispose();
		await frames(1);
		expect(drawn()).toBe(5 * 36);
		b.model.dispose();
		expect(StaticBatches.batches.size).toBe(0);
		expect(batchMeshes()).toHaveLength(0);
		expect(StaticBatches.models.size).toBe(0);
	});

	it("starts over when the graphics card forgets everything", async () => {
		const { meshes } = makeModel(colours(5));
		await frames(140);
		(StaticBatches as any)._restart();
		expect(meshes.every((m: any) => m.layers.mask === 1)).toBe(true);
		await frames(140);
		expect(drawn()).toBe(5 * 36);
	});
});

describe("static batches: pictures", () => {
	it("frees a decoded picture and decodes it again from its file", async () => {
		const close = vi.fn();
		const texture = new Texture({ width: 4, height: 2, close } as any);
		(texture.source as any).file = "file";
		letGo(texture);
		expect(close).toHaveBeenCalledOnce();
		expect(texture.image.width).toBe(4);

		const again = { width: 4, height: 2 };
		vi.stubGlobal("createImageBitmap", vi.fn(async () => again));
		await bringBack(texture);
		expect(texture.image).toBe(again);
		expect(texture.version).toBeGreaterThan(0);
		vi.unstubAllGlobals();
	});

	it("keeps a picture that cannot be decoded again", () => {
		const close = vi.fn();
		letGo(new Texture({ width: 4, height: 2, close } as any));
		expect(close).not.toHaveBeenCalled();
	});
});
