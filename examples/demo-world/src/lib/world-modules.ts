import { MathUtils, Vector3 } from "three";
import { Camera, type AvatarComponent, type Space } from "@reliefjs/engine";
import { createDroneModel, type DroneModel, type Mover, type createMoverAnimStateMachine } from "@reliefjs/engine/controls";
import { setPrompt } from "@/lib/game-store";
import { gravityZoneAt, gravityZoneFromComponent, nextSpeed, targetSpeed, type GravityZoneDef } from "./world/gravity-zones";
import { floorName, floorsOf, liftAt, liftFromComponent, type LiftDef } from "./world/lifts";
import { lowestSeatedPoint } from "./world/seat-fit";
import { MusicPlayer } from "./world/music-player";
import { musicZoneFromComponent, type MusicZoneDef } from "./world/music-zones";
import { seatFromComponent, seatNear, type SeatDef } from "./world/seats";
import { edgeDistance, keepMoved, parseWater, REST_DEPTH, swimStep, swimsAt, waterAt, type WaterVolume } from "./world/water";
import { WaterSurface } from "./world/water-surface";
import { WaterTint } from "./world/water-tint";

/** Height (m) of the avatar the water depths were tuned for; other sizes are scaled to it. */
const TUNED_HEIGHT = 2.7;
/** The hop out of the water, this close (m) to the edge. */
const HOP = { height: 2.4, duration: 1 };
const HOP_REACH = 1.6;
const SWIM_FAST = 1.4;
/** The crawl from this speed (m/s), treading water again below the other one. */
const CRAWL_FROM = 1.4;
const CRAWL_TO = 0.7;
/** The drone on its pad can be used from this far (m). */
const PAD_REACH = 2.2;
/** Keep fitting the pose to the seat this long (ms): the clip may arrive late. */
const SETTLE_MS = 1500;

const _look = new Vector3();
const _at = new Vector3();
const _moved = new Vector3();

export interface ModuleInput {
  moveX: number;
  moveY: number;
  jump: boolean;
  jumpHeld: boolean;
  sprint: boolean;
  use: boolean;
  /** Take off from the drone's pad. */
  startDrone(): void;
}

interface Options {
  space: Space;
  avatar: AvatarComponent;
  mover: Mover;
  anims: ReturnType<typeof createMoverAnimStateMachine>;
  gravity: number;
}

/**
 * The game side of the world modules: seats, lifts, gravity and music zones placed
 * in the studio, and water to swim in from the world's `data/water.json`.
 */
export class WorldModules {
  private seats: SeatDef[] = [];
  private lifts: LiftDef[] = [];
  private zones: GravityZoneDef[] = [];
  private water: WaterVolume[] = [];
  private musicZones: MusicZoneDef[] = [];
  private music = new MusicPlayer();
  private tint = new WaterTint();
  private surface: WaterSurface | null = null;
  /** Where a drone waits (`data/drone.json`). */
  private pad: Vector3 | null = null;
  private padDrone: DroneModel | null = null;
  private seated: { seat: SeatDef; from: Vector3; until: number } | null = null;
  private swim: Vector3 | null = null;
  private crawling = false;
  private inZone = false;
  private size = 1;

  constructor(private opts: Options) {}

  /** `folder`: the path in front of the world's `/data`. */
  async load(folder = ""): Promise<void> {
    const { components } = this.opts.space;
    const read = <T>(type: any, from: (c: any) => T | null): T[] =>
      (components.byType(type) as any[]).map((c) => from(c.data)).filter((x) => x != null) as T[];
    this.seats = read("seat", seatFromComponent);
    this.lifts = read("lift", liftFromComponent);
    this.zones = read("gravity-zone", gravityZoneFromComponent);
    this.musicZones = read("music-zone", musicZoneFromComponent);
    const readData = async (file: string) => {
      const res = await fetch(`${folder}/data/${file}`).catch(() => null);
      return res?.ok ? res.json() : null;
    };
    const [water, drone] = await Promise.all([readData("water.json"), readData("drone.json")]);
    this.water = parseWater(water);
    if (this.water.length) {
      this.surface = new WaterSurface(this.water);
      this.opts.space.add(this.surface.object);
    }
    if (Array.isArray(drone?.pad)) {
      this.pad = new Vector3(...(drone.pad as [number, number, number]));
      this.padDrone = createDroneModel();
      this.padDrone.setActive(true);
      this.opts.space.add(this.padDrone.object);
    }
    const height = (this.opts.avatar as any).getDimensions?.().y;
    if (height > 0.3) this.size = height / TUNED_HEIGHT;
  }

  dispose(): void {
    this.music.dispose();
    this.tint.dispose();
    this.surface?.dispose();
    this.padDrone?.dispose();
    setPrompt("");
  }

  /** Sitting or swimming: no moves or drone now. */
  get busy(): boolean {
    return !!this.seated || !!this.swim;
  }

  /** The drone that waits on the pad is gone while one is flying. */
  setFlying(on: boolean): void {
    if (on && this.inZone) this.inZone = false;
    this.padDrone?.setActive(!on);
    if (!on) setPrompt("");
  }

  /** Every physics step while flying: E over the pad lands there. */
  droneStep(use: boolean, land: () => void): void {
    const near = this.nearPad();
    setPrompt(near ? "Land here" : "");
    if (use && near) land();
  }

  private nearPad(): boolean {
    return !!this.pad && this.opts.avatar.position.distanceTo(this.pad) < PAD_REACH;
  }

  /** Every drawn frame. */
  update(dt: number, camera: { x: number; y: number; z: number }): void {
    // heard from the player's head
    const { x, y, z } = this.opts.avatar.position;
    this.music.update(this.musicZones, { x, y: y + this.size * TUNED_HEIGHT * 0.9, z }, dt);
    this.surface?.update(dt);
    if (this.padDrone && this.pad) this.padDrone.update(dt, this.pad, 0);
    this.tint.update(this.water, camera);
    if (this.seated && performance.now() < this.seated.until) this.fitToSeat(this.seated.seat);
  }

  /** Every physics step. True when seated or swimming: nothing else moves the player then. */
  fixedUpdate(dt: number, input: ModuleInput): boolean {
    if (this.seated) {
      setPrompt("Stand up");
      if (input.use || input.jump || Math.hypot(input.moveX, input.moveY) > 0.3) this.standUp();
      return true;
    }
    if (this.updateSwimming(dt, input)) {
      setPrompt("");
      return true;
    }
    const at = this.opts.avatar.position;
    const seat = seatNear(this.seats, at);
    const lift = seat ? null : liftAt(this.lifts, at);
    const next = lift ? this.nextFloor(lift) : null;
    const drone = !seat && !next && this.nearPad();
    setPrompt(seat ? seat.prompt : next ? `${lift!.group}: go to ${floorName(next)}` : drone ? "Fly the drone" : "");
    if (input.use && seat) {
      this.sit(seat);
      return true;
    }
    if (input.use && next) this.teleport(next.arrival);
    if (input.use && drone) {
      input.startDrone();
      return true;
    }
    return false;
  }

  /** Lifted or slowed by a gravity zone. Call after `mover.move()`, before `mover.update()`. */
  applyGravityZone(dt: number): boolean {
    const { mover, avatar, gravity } = this.opts;
    const zone = dt > 0 ? gravityZoneAt(this.zones, avatar.position) : null;
    if (!zone) {
      if (this.inZone) mover.gravity = gravity;
      this.inZone = false;
      return false;
    }
    this.inZone = true;
    mover.gravity = 0;
    // The mover's velocity is metres per step.
    const v = mover.velocity;
    const speed = mover.grounded ? Math.max(0, v.y / dt) : v.y / dt;
    const target = targetSpeed(zone, avatar.position.y);
    // A jump would follow its own arc and ignore the zone: end it once it is slower.
    const state = mover.saveState();
    if (state.jump.isJumping && speed < target)
      mover.restoreState({ ...state, jump: { ...state.jump, isJumping: false, elapsedTime: 0, maxHeight: 0 } });
    v.y = nextSpeed(speed, target, dt) * dt;
    mover.setVelocity(v);
    return !mover.grounded;
  }

  // --- lifts

  private nextFloor(here: LiftDef): LiftDef | null {
    const floors = floorsOf(this.lifts, here.group).reverse();
    if (floors.length < 2) return null;
    return floors[(floors.findIndex((f) => f.floor === here.floor) + 1) % floors.length];
  }

  private teleport(to: { x: number; y: number; z: number }): void {
    const avatar = this.opts.avatar as any;
    const at = new Vector3(to.x, to.y + 0.05, to.z);
    avatar.position.copy(at);
    avatar.rigidBody.teleport(at, avatar.quaternion);
    this.opts.mover.reset();
  }

  // --- seats

  private sit(seat: SeatDef): void {
    const avatar = this.opts.avatar as any;
    this.seated = { seat, from: avatar.position.clone(), until: performance.now() + SETTLE_MS };
    avatar.rigidBody.resetVelocities();
    avatar.rigidBody.enabled = false;
    avatar.position.set(seat.sitAt.x, seat.sitAt.y, seat.sitAt.z);
    avatar.rotation.y = seat.rotY;
    this.play("sitting", 0);
  }

  private standUp(): void {
    const avatar = this.opts.avatar as any;
    const from = this.seated!.from;
    this.seated = null;
    avatar.rigidBody.enabled = true;
    this.teleport(from);
    this.backToWalking();
  }

  /** Moves the avatar so the underside of its thighs rests on the seat, whatever its size. */
  private fitToSeat(seat: SeatDef): void {
    const model = (this.opts.avatar as any)._avatar?.vrm?.vrm;
    let hips: any = null;
    model?.traverse((o: any) => {
      if (!hips && o.isBone && /hips/i.test(o.name)) hips = o;
    });
    if (!hips) return;
    model.updateMatrixWorld(true);
    const hipsAt = hips.getWorldPosition(new Vector3());
    const origin = model.getWorldPosition(new Vector3());
    const lowest = lowestSeatedPoint(model) ?? hipsAt.y - 0.1;
    (this.opts.avatar as any).position.set(
      seat.sitAt.x - (hipsAt.x - origin.x),
      seat.sitAt.y - (lowest - origin.y),
      seat.sitAt.z - (hipsAt.z - origin.z),
    );
  }

  // --- water

  private updateSwimming(dt: number, input: ModuleInput): boolean {
    if (!this.water.length || dt <= 0) return false;
    const { mover, avatar, gravity } = this.opts;
    // The physics body moves at once; the avatar only follows later in the frame.
    const body = (avatar as any).rigidBody;
    _at.set(body.position.x, body.position.y, body.position.z);
    const volume = waterAt(this.water, _at);
    const depth = volume ? (volume.surfaceY - _at.y) / this.size : NaN;
    const hopping = !this.swim && mover.isJumping && mover.velocity.y > 0;
    if (!volume || hopping || !swimsAt(depth, !!this.swim, mover.grounded)) {
      this.endSwim();
      return false;
    }
    if (!this.swim) {
      const v = mover.velocity;
      this.swim = new Vector3(v.x / dt, mover.grounded ? 0 : MathUtils.clamp(v.y / dt, -9, 3), v.z / dt);
      this.crawling = false;
      mover.gravity = gravity;
    }
    if (input.jump && depth < REST_DEPTH + 0.35 && (mover.wallContact || edgeDistance(volume, _at) < HOP_REACH)) {
      this.endSwim();
      const { height, duration } = mover.jumpConfig;
      mover.setJumpConfig(HOP);
      mover.startJump();
      // for this jump only
      mover.setJumpConfig({ height, duration });
      return false;
    }
    const swim = this.swim;
    const up = (input.jumpHeld ? 1 : 0) - (input.sprint && !input.moveX && !input.moveY ? 1 : 0);
    const boost = input.sprint ? SWIM_FAST : 1;
    swimStep(swim, { x: input.moveX, forward: input.moveY, up }, Camera.current.getWorldDirection(_look), depth, boost, dt);
    mover.swim(swim, dt);
    const after = body.position;
    _moved.set(after.x - _at.x, after.y - _at.y, after.z - _at.z).divideScalar(dt);
    keepMoved(swim, _moved);
    const speed = swim.length();
    this.crawling = this.crawling ? speed > CRAWL_TO : speed > CRAWL_FROM;
    this.play(this.crawling && Math.hypot(input.moveX, input.moveY) > 0.05 ? "swim" : "tread", 0.3);
    return true;
  }

  private endSwim(): void {
    if (!this.swim) return;
    this.swim = null;
    this.backToWalking();
  }

  // --- animation

  private play(clip: string, fade: number): void {
    const { anims } = this.opts;
    const avatar = this.opts.avatar as any;
    anims.enabled = false;
    if (avatar.data?.animation === clip) return;
    avatar.play(clip, { fadeIn: fade, fadeOut: fade, stopAll: true, persist: true, loop: "repeat" });
  }

  private backToWalking(): void {
    (this.opts.avatar as any).play("idle", { fadeIn: 0.2, stopAll: true, persist: true });
    this.opts.anims.enabled = true;
    this.opts.anims.forceState("idle");
  }
}
