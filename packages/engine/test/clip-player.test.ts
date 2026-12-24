import {
  AnimationClip,
  AnimationMixer,
  Bone,
  BoxGeometry,
  Group,
  InterpolateDiscrete,
  InterpolateSmooth,
  Mesh,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
  VectorKeyframeTrack,
} from "three";
import { describe, expect, it } from "vitest";

import ClassicWrapper from "../src/internal/media/model/classic-wrapper.js";
import { ClipPlayer } from "../src/internal/media/model/clip-player.js";

const turn = (angle: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle).toArray();

function clip(smooth = false) {
  const tracks = [
    // starts late, stands still in the middle, ends early
    new VectorKeyframeTrack("a.position", [0.2, 0.5, 1, 1.5], [0, 0, 0, 1, 2, 3, 1, 2, 3, 4, 0, 1]),
    new QuaternionKeyframeTrack("a.quaternion", [0, 1, 2], [...turn(0), ...turn(2), ...turn(-1)]),
    new VectorKeyframeTrack("b.position", [0, 1, 2], [0, 0, 0, 5, 0, 0, 0, 0, 0], InterpolateDiscrete),
    new VectorKeyframeTrack("b.scale", [0, 2], [1, 1, 1, 2, 2, 2]),
  ];
  if (smooth) tracks.push(new VectorKeyframeTrack("b.position", [0, 1, 2], [0, 0, 0, 5, 0, 0, 0, 0, 0], InterpolateSmooth));
  return new AnimationClip("loop", 2, tracks);
}

function rig() {
  const scene = new Group();
  const a = new Bone();
  const b = new Bone();
  a.name = "a";
  b.name = "b";
  a.add(b);
  scene.add(a, new Mesh(new BoxGeometry()));
  return { scene, a, b };
}

function pose({ scene, a, b }: ReturnType<typeof rig>) {
  scene.updateMatrixWorld();
  return [...a.matrixWorld.elements, ...b.matrixWorld.elements];
}

function same(got: number[], wanted: number[]) {
  got.forEach((v, i) => expect(v).toBeCloseTo(wanted[i], 5));
}

const STEPS = [0, 0.1, 0.15, 0.3, 0.2, 0.3, 0.3, 0.4, 0.3, 0.05, 3.1, 0.01, 1.99, 0.5];

function modelAndMixer(smooth = false) {
  const reference = rig();
  const mixer = new AnimationMixer(reference.scene);
  mixer.clipAction(clip(smooth)).play();
  const own = rig();
  const model: any = new ClassicWrapper({ scene: own.scene, animations: [clip(smooth)] } as any, {});
  model.play("loop");
  return { reference, mixer, own, model };
}

describe("ClipPlayer", () => {
  it("gives the poses of three's mixer, loops included", () => {
    const { reference, mixer, own, model } = modelAndMixer();
    for (const step of STEPS) {
      mixer.update(step);
      model.update(step);
      same(pose(own), pose(reference));
    }
    expect(model._player).toBeInstanceOf(ClipPlayer);
    expect(model.mixer._actions[0].time).toBeCloseTo((mixer as any)._actions[0].time);
  });

  it("leaves other clips to the mixer", () => {
    const { reference, mixer, own, model } = modelAndMixer(true);
    for (const step of STEPS) {
      mixer.update(step);
      model.update(step);
      same(pose(own), pose(reference));
    }
    expect(model._player).toBeNull();
  });

  it("hands over to whoever uses the mixer directly", () => {
    const { reference, mixer, own, model } = modelAndMixer();
    for (const step of STEPS) {
      mixer.update(step);
      model.update(step);
    }
    // back to a moment the mixer has already written
    for (const time of [0, 0.7, 0.8, 1.9]) {
      (mixer as any)._actions[0].time = time;
      model.mixer._actions[0].time = time;
      mixer.update(0);
      model.mixer.update(0);
      same(pose(own), pose(reference));
    }
    model.update(0.1);
    mixer.update(0.1);
    same(pose(own), pose(reference));
    expect(model._player).toBeNull();
  });

  it("puts the rest pose back when the clip is stopped", () => {
    const { own, model } = modelAndMixer();
    const rest = pose(rig());
    for (const step of STEPS) model.update(step);
    model.stop("loop");
    same(pose(own), rest);
    expect(own.a.matrixAutoUpdate).toBe(true);
  });
});
