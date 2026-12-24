import { InterpolateDiscrete, InterpolateLinear } from "three";

/**
 * Plays the one clip a model loops for ever, with the same result as three's
 * AnimationMixer and a fraction of its work.
 *
 * The mixer can blend any number of clips: every track goes through an
 * interpolant, two buffers and a comparison, and every rotation it writes also
 * works out the Euler angles nobody reads. With one clip at full weight, a
 * value is simply the blend of the two keys around the current time. Values
 * that stand still are not written again, and the matrices of nodes that did
 * not change are kept.
 *
 * The action keeps the time, so the mixer can take over at any moment: call
 * release() first.
 */
export class ClipPlayer {
    /** null when the clip needs the mixer. */
    static create(mixer, action) {
        if (!ClipPlayer.isPlain(mixer, action)) return null;

        const tracks = [];
        const nodes = new Map();

        for (let i = 0; i < action._interpolants.length; i++) {
            const { times, values } = action._clip.tracks[i];
            const mode = action._clip.tracks[i].getInterpolation();
            const { binding } = action._propertyBindings[i];

            // needed once: a binding only finds its object when it is first used
            if (!binding.targetObject) binding.bind();

            const object = binding.targetObject;
            const name = binding.parsedPath?.propertyName;

            if (
                !object?.isObject3D ||
                binding.parsedPath.propertyIndex !== undefined ||
                (name !== "position" && name !== "quaternion" && name !== "scale") ||
                (mode !== InterpolateLinear && mode !== InterpolateDiscrete) ||
                values.length !== times.length * (name === "quaternion" ? 4 : 3)
            ) {
                return null;
            }

            if (!nodes.has(object)) {
                nodes.set(object, { object, moved: true });
            }

            tracks.push({
                times,
                values,
                node: nodes.get(object),
                target: object[name],
                turns: name === "quaternion",
                steps: mode === InterpolateDiscrete,
                /** Index of the key before the current time. -1 = not looked up yet. */
                key: -1,
                /** Between two keys with the same value nothing has to be written. */
                still: false,
                written: false,
                side: 1,
                angle: 0,
                sine: 0,
            });
        }

        // Only keyed nodes keep their matrix: the others may be moved by hand.
        for (const object of nodes.keys()) {
            if (!object.matrixAutoUpdate) return null;
        }

        return new ClipPlayer(mixer, action, tracks, [...nodes.values()]);
    }

    constructor(mixer, action, tracks, nodes) {
        this.mixer = mixer;
        this.action = action;
        this.tracks = tracks;
        this.nodes = nodes;

        for (const { object } of nodes) object.matrixAutoUpdate = false;
    }

    /** Can this player still speak for the mixer? */
    canPlay(action) {
        return action === this.action && ClipPlayer.isPlain(this.mixer, action);
    }

    /** One clip alone, at full weight, not fading. */
    static isPlain(mixer, action) {
        return (
            action.enabled &&
            action.weight === 1 &&
            action._weightInterpolant === null &&
            action._timeScaleInterpolant === null &&
            action._startTime === null &&
            action._effectiveWeight === 1 &&
            mixer._nActiveActions === 1
        );
    }

    /** Gives the nodes back to the mixer. */
    release() {
        // The mixer only writes values that differ from the ones it wrote last,
        // but the nodes have moved on since: make it write them all.
        for (const { buffer, valueSize } of this.action._propertyBindings) {
            buffer.fill(NaN, valueSize, valueSize * 3);
        }

        for (const { object } of this.nodes) {
            object.matrixAutoUpdate = true;
            // the angles were not kept up to date
            object.quaternion._onChangeCallback();
        }
    }

    /** Like AnimationMixer.update(). */
    update(delta) {
        const { mixer, action, tracks, nodes } = this;

        delta *= mixer.timeScale;
        mixer.time += delta;

        const time = action._updateTime(delta * action._updateTimeScale(mixer.time));

        for (let i = 0; i < tracks.length; i++) sample(tracks[i], time);

        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];

            if (!node.moved) continue;

            node.moved = false;
            node.object.updateMatrix();
        }
    }
}

function sample(track, time) {
    const { times } = track;
    const last = times.length - 1;
    let key = track.key;

    if (key < 0 || time < times[key] || (key < last && time >= times[key + 1])) {
        key = findKey(times, time, key);
        if (key !== track.key) enterKey(track, key);
    }

    if (track.still && track.written) return;

    const { values, target } = track;
    // before the first key: its value
    const t = track.still
        ? 0
        : Math.max(0, (time - times[key]) / (times[key + 1] - times[key]));

    track.written = true;
    track.node.moved = true;

    if (track.turns) {
        const a = key * 4;

        if (track.still) {
            setTurn(target, values[a], values[a + 1], values[a + 2], values[a + 3]);
            return;
        }

        const b = a + 4;
        let from = 1 - t;
        let to = t;

        if (track.angle > 0) {
            from = Math.sin(from * track.angle) / track.sine;
            to = Math.sin(to * track.angle) / track.sine;
        }

        to *= track.side;

        let x = values[a] * from + values[b] * to;
        let y = values[a + 1] * from + values[b + 1] * to;
        let z = values[a + 2] * from + values[b + 2] * to;
        let w = values[a + 3] * from + values[b + 3] * to;

        if (track.angle === 0) {
            const size = 1 / Math.sqrt(x * x + y * y + z * z + w * w);

            x *= size;
            y *= size;
            z *= size;
            w *= size;
        }

        setTurn(target, x, y, z, w);
        return;
    }

    const a = key * 3;

    if (track.still) {
        target.set(values[a], values[a + 1], values[a + 2]);
        return;
    }

    const b = a + 3;
    const from = 1 - t;

    target.set(
        values[a] * from + values[b] * t,
        values[a + 1] * from + values[b + 1] * t,
        values[a + 2] * from + values[b + 2] * t
    );
}

/** Without the callback that works out the Euler angles. */
function setTurn(quaternion, x, y, z, w) {
    quaternion._x = x;
    quaternion._y = y;
    quaternion._z = z;
    quaternion._w = w;
}

/** The last key at or before `time` (the first one when there is none). */
function findKey(times, time, key) {
    const last = times.length - 1;

    // almost always the next one
    if (key >= 0 && key < last && time >= times[key + 1] && (key + 1 === last || time < times[key + 2])) {
        return key + 1;
    }

    let low = 0;
    let high = last;

    while (low < high) {
        const middle = (low + high + 1) >> 1;

        if (times[middle] <= time) low = middle;
        else high = middle - 1;
    }

    return low;
}

/** What stays the same between two keys. */
function enterKey(track, key) {
    const { times, values, turns } = track;
    const size = turns ? 4 : 3;
    const a = key * size;
    const b = a + size;
    const wasStill = track.still && track.written;
    const old = track.key * size;

    let still = track.steps || key === times.length - 1;

    if (!still) {
        still = true;
        for (let i = 0; i < size && still; i++) still = values[a + i] === values[b + i];
    }

    // from one standstill to the next with the same value
    let same = wasStill && still;

    for (let i = 0; i < size && same; i++) same = values[old + i] === values[a + i];

    track.key = key;
    track.still = still;
    track.written = same;

    if (still || !turns) return;

    // Quaternion.slerpFlat(), its fixed part
    const dot =
        values[a] * values[b] +
        values[a + 1] * values[b + 1] +
        values[a + 2] * values[b + 2] +
        values[a + 3] * values[b + 3];
    const square = 1 - dot * dot;

    track.side = dot >= 0 ? 1 : -1;
    track.sine = square > Number.EPSILON ? Math.sqrt(square) : 0;
    track.angle = track.sine > 0 ? Math.atan2(track.sine, dot * track.side) : 0;
}
