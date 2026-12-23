import {
  Camera,
  type Space,
  AvatarComponent,
  createInputs,
  Keyboard,
  Gamepad,
  Mouse,
  Touch,
  Custom,
  Interactions,
  Processors,
  withProcessors,
} from "@reliefjs/engine";
import {
  DroneFlight,
  Mover,
  ThirdPersonCameraRig,
  createMoverAnimStateMachine,
} from "@reliefjs/engine/controls";
import { Vector3 } from "three";
import type { MoverAnimLocomotionState } from "@reliefjs/engine/controls";
import { createGame } from "@/lib/utils";
import { EMOTES } from "@/lib/emotes";
import { gameStore, setFlying, setStarted, setPaused } from "@/lib/game-store";
import { GeoView } from "@/lib/geo-view";
import { WorldModules } from "@/lib/world-modules";
import { BASE_PATH, worldPath, type World } from "@/lib/worlds";

// --- Input definitions ---
const GAMEPLAY_INPUTS = {
  Move: {
    type: "vector2" as const,
    bindings: [
      Keyboard.wasd(),
      Keyboard.arrows(),
      Gamepad.leftStick(),
      Gamepad.dpad(),
      Touch.joystick(),
    ],
  },
  Look: {
    type: "vector2" as const,
    bindings: [
      Mouse.pointerLockDelta(),
      withProcessors(Touch.delta(), Processors.scaleVector2(-1)),
      Gamepad.rightStick(),
    ],
  },
  Zoom: {
    type: "value" as const,
    bindings: [Mouse.wheel()],
  },
  Jump: {
    type: "button" as const,
    bindings: [
      Keyboard.button("Space"),
      Gamepad.button("A"),
      Custom.button("jump"),
    ],
    interactions: [Interactions.press()],
  },
  Use: {
    type: "button" as const,
    bindings: [Keyboard.button("KeyE"), Gamepad.button("X"), Custom.button("use")],
  },
  // On foot: run. Drone: down.
  Sprint: {
    type: "button" as const,
    bindings: [
      Keyboard.button("ShiftLeft"),
      Keyboard.button("ShiftRight"),
      Gamepad.button("LB"),
      Custom.button("down"),
    ],
  },
  Drone: {
    type: "button" as const,
    bindings: [Keyboard.button("KeyF"), Gamepad.button("Y"), Custom.button("drone")],
  },
} as const;

// --- Animation clip names ---
const ANIMS = {
  idle: "idle",
  walk: "walk",
  run: "run",
  sprint: "sprint",
  jump_idle: "jump_idle",
  jump_walking: "jump_walking",
  jump_running: "jump_running",
  jump_sprinting: "jump_sprinting",
  jump_double: "jump_double",
  falling: "falling",
  drop_idle: "drop_idle",
  drop_walking: "drop_walking",
  drop_walking_roll: "drop_walking_roll",
  drop_running: "drop_running",
  drop_running_roll: "drop_running_roll",
  drop_sprinting: "drop_sprinting",
  drop_sprinting_roll: "drop_sprinting_roll",
};

function getJumpClip(state: MoverAnimLocomotionState): string {
  switch (state) {
    case "walk":
      return ANIMS.jump_walking;
    case "run":
      return ANIMS.jump_running;
    case "sprint":
      return ANIMS.jump_sprinting;
    default:
      return ANIMS.jump_idle;
  }
}

function getLandingClip(
  state: MoverAnimLocomotionState,
  velocityY: number,
): string {
  const roll = velocityY < -0.6;
  switch (state) {
    case "walk":
      return roll ? ANIMS.drop_walking_roll : ANIMS.drop_walking;
    case "run":
      return roll ? ANIMS.drop_running_roll : ANIMS.drop_running;
    case "sprint":
      return roll ? ANIMS.drop_sprinting_roll : ANIMS.drop_sprinting;
    default:
      return ANIMS.drop_idle;
  }
}

// --- Movement tuning ---
const SPEED = 9;
const SPRINT_BOOST = 1.6;
const GRAVITY = -1.81;
/** The drone turns back up here (m): higher there is only sky. */
const DRONE_CEILING = 90;
/** Fallen this far (m) under the lowest ground: out of the world. */
const FALL_LIMIT = 40;

// Module-level reference for external control
let scriptInstance: GameScript | null = null;

export function startGame() {
  scriptInstance?.start();
}

export function togglePause() {
  scriptInstance?.togglePause();
}

/** Do a move from the wheel. */
export function playEmote(clip: string) {
  scriptInstance?.playEmote(clip);
}

/** The map side of the running world; null when it has no real coordinates. */
export function getGeoView(): GeoView | null {
  return scriptInstance?.geo ?? null;
}

export function playerPosition() {
  return scriptInstance?.playerPosition ?? null;
}

/** Look around by a mouse move (pixels). */
export function turnCamera(dx: number, dy: number) {
  scriptInstance?.turnCamera(dx, dy);
}

let lastLoad: Promise<void> = Promise.resolve();

export class GameScript {
  private gone = false;
  private space: Space | null = null;
  private cleanup: (() => void) | null = null;
  private _player: AvatarComponent | null = null;

  // Control primitives
  private inputs: ReturnType<typeof createInputs<typeof GAMEPLAY_INPUTS>> | null = null;
  private cameraRig: ThirdPersonCameraRig | null = null;
  private mover: Mover | null = null;
  private animStateMachine: ReturnType<typeof createMoverAnimStateMachine> | null = null;
  private controlsActive = false;
  private modules: WorldModules | null = null;
  private drone: DroneFlight | null = null;
  geo: GeoView | null = null;
  /** Where the player last stood, and the lowest ground so far. */
  private safe = new Vector3();
  private lowest = Infinity;
  /** The move being done, and when it ends by itself (ms). */
  private emote: { until: number } | null = null;

  constructor(private world: World) {}

  get playerPosition() {
    return this._player?.position ?? null;
  }

  turnCamera(dx: number, dy: number) {
    if (this.controlsActive) this.cameraRig?.rotate(dx, dy);
  }

  /**
   * Initialize the game scene.
   * Returns when space is fully loaded and ready.
   */
  async init() {
    // One world at a time: one that was left while loading is taken away first.
    const before = lastLoad;
    let done!: () => void;
    lastLoad = new Promise((resolve) => (done = resolve));
    try {
      await before;
      if (!this.gone) await this.load();
    } finally {
      done();
      if (this.gone) this.dispose();
    }
  }

  private async load() {
    scriptInstance = this;
    // For trying things out in the browser console.
    if (process.env.NODE_ENV !== "production") (globalThis as any).__game = this;

    // Create space - returns when fully loaded
    const { space, reveal } = await createGame({ baseUrl: BASE_PATH, folder: worldPath(this.world) });
    this.space = space;
    if (this.gone) return;

    // Components are immediately available after await
    this._player = this.space.components.byId("player") as AvatarComponent;

    if (!this._player) {
      console.warn("[Game] Player avatar not found");
      return;
    }

    this.geo = GeoView.of(this.space);
    this.safe.copy(this._player.position);
    this.lowest = this._player.position.y;

    // Input system
    this.inputs = createInputs(GAMEPLAY_INPUTS);

    // Camera rig
    this.cameraRig = new ThirdPersonCameraRig({
      camera: Camera.current,
      target: this._player,
      distance: 5,
      height: 0,
      collision: true,
      smoothing: 0.15,
      smoothMethod: "orbit",
      // On a map the mouse stays free for the panel and for clicks: drag to look.
      usePointerLock: !this.geo,
    });

    // Mover
    this.mover = new Mover({
      body: this._player,
      target: Camera.current,
      movement: {
        speed: SPEED,
        gravity: GRAVITY,
        acceleration: 100,
        deceleration: 50,
        airControl: 1,
        facingMode: "movement",
      },
      jump: {
        height: 3,
        duration: 1,
        maxJumps: 2,
        coyoteTime: 0.15,
        maxFallSpeed: 60,
      },
    });

    // Animation state machine
    this.animStateMachine = createMoverAnimStateMachine({
      body: this._player,
      mover: this.mover,
      defaultBlendTime: 0.1,
      locomotionClips: {
        idle: ANIMS.idle,
        walk: ANIMS.walk,
        run: ANIMS.run,
        sprint: ANIMS.sprint,
      },
      locomotionThresholds: { walk: 5, sprint: SPEED * SPRINT_BOOST },
      jump: {
        clip: (ctx) => getJumpClip(ctx.jumpTakeoffState),
        toFallWhen: (ctx) => ctx.finished && !ctx.mover.grounded,
      },
      doubleJump: { clip: ANIMS.jump_double },
      fall: { clip: ANIMS.falling },
      landing: {
        clip: (ctx) =>
          getLandingClip(ctx.jumpTakeoffState, ctx.landingVelocityY),
      },
    });

    // Seats, water, gravity zones and lifts
    this.modules = new WorldModules({
      space: this.space,
      avatar: this._player,
      mover: this.mover,
      anims: this.animStateMachine,
      gravity: GRAVITY,
    });
    await this.modules.load(BASE_PATH + worldPath(this.world));

    // F: fly a drone instead of walking
    this.drone = new DroneFlight({
      avatar: this._player,
      mover: this.mover,
      parent: this.space,
      camera: Camera.current,
      cameraRig: this.cameraRig,
      gravity: GRAVITY,
      ceiling: DRONE_CEILING,
    });

    // Wait for user to start
    this.setActive(false);

    // Reveal the scene now that camera and controls are set up
    await reveal();

    // Reset store state
    gameStore.update({
      started: false,
      paused: false,
    });

    // Register space event handlers
    this.cleanup = this.space.use({
      onFixedUpdate: this.onFixedUpdate,
      onUpdate: this.onUpdate,
      onDispose: this.onDispose,
    });
  }

  /** Also while loading: the world is then taken away as soon as it is there. */
  dispose() {
    this.gone = true;
    // Clean up space event handlers
    this.cleanup?.();
    this.cleanup = null;

    this.drone?.dispose();
    this.drone = null;
    this.modules?.dispose();
    this.modules = null;
    this.animStateMachine?.dispose();
    this.animStateMachine = null;
    this.mover?.dispose();
    this.mover = null;
    this.cameraRig?.dispose();
    this.cameraRig = null;
    this.inputs?.dispose();
    this.inputs = null;

    // Destroy the space
    this.geo = null;
    this.space?.destroy();
    this.space = null;
    this._player = null;
    if (scriptInstance === this) scriptInstance = null;
  }

  private setActive(val: boolean) {
    this.controlsActive = val;
    if (val) {
      this.inputs?.enable();
      this.mover?.reset();
      this.animStateMachine?.forceState("idle");
    } else {
      this.inputs?.disable();
      this.animStateMachine?.forceState("idle");
    }
    if (this.cameraRig) this.cameraRig.active = val;
    if (this.animStateMachine) this.animStateMachine.enabled = val;
  }

  start() {
    if (!this.space) return;

    this.setActive(true);
    setStarted(true);
    this.space.start();
  }

  toggleDrone() {
    if (!this.controlsActive || !this.drone || this.modules?.busy) return;
    this.stopEmote();
    this.drone.toggle();
    this.modules?.setFlying(this.drone.flying);
    setFlying(this.drone.flying);
    if (this.animStateMachine) this.animStateMachine.enabled = !this.drone.flying;
    this.animStateMachine?.forceState("idle");
  }

  playEmote(clip: string) {
    const emote = EMOTES.find((e) => e.clip === clip);
    if (!emote || !this.controlsActive || this.drone?.flying || this.modules?.busy || !this.mover?.grounded) return;
    if (this.animStateMachine) this.animStateMachine.enabled = false;
    this.emote = { until: emote.duration ? performance.now() + emote.duration * 1000 : Infinity };
    (this._player as any).play(clip, {
      fadeIn: 0.25,
      stopAll: true,
      persist: true,
      loop: emote.duration ? "once" : "repeat",
    });
  }

  private stopEmote() {
    if (!this.emote) return;
    this.emote = null;
    (this._player as any).play("idle", { fadeIn: 0.2, stopAll: true, persist: true });
    if (this.animStateMachine) this.animStateMachine.enabled = true;
    this.animStateMachine?.forceState("idle");
  }

  togglePause() {
    if (!this.space) return;

    const currentPaused = gameStore.state.paused;

    if (currentPaused) {
      // Resume
      this.setActive(true);
      this.space.start();
      setPaused(false);
    } else {
      // Pause
      this.setActive(false);
      this.space.stop();
      setPaused(true);
    }
  }

  // Called on fixed timestep for physics (via space.use)
  onFixedUpdate = (dt: number) => {
    if (!this.controlsActive || !this.inputs || !this.mover) return;

    this.inputs.update(dt);

    const moveDir = this.inputs.Move.readValue();
    const isSprinting = this.inputs.Sprint.isPressed;
    const speed = isSprinting ? SPEED * SPRINT_BOOST : SPEED;

    const lookDelta = this.inputs.Look.readValue();
    const zoomDelta = this.inputs.Zoom.readValue();

    this.cameraRig?.rotate(lookDelta.x, lookDelta.y);
    this.cameraRig?.zoom(zoomDelta * 0.1);

    if (this.inputs.Drone.wasJustPressed) this.toggleDrone();
    if (this.drone?.flying) {
      this.modules?.droneStep(this.inputs.Use.wasJustPressed, () => this.toggleDrone());
      if (!this.drone.flying) return;
      this.drone.fixedUpdate(dt, {
        moveX: moveDir.x,
        moveY: moveDir.y,
        up: this.inputs.Jump.isPressed,
        down: isSprinting,
      });
      return;
    }

    if (this.emote) {
      const moving = Math.hypot(moveDir.x, moveDir.y) > 0.1 || this.inputs.Jump.wasJustPressed;
      if (moving || this.inputs.Use.wasJustPressed || performance.now() > this.emote.until) this.stopEmote();
    }

    const handled = this.modules?.fixedUpdate(dt, {
      moveX: moveDir.x,
      moveY: moveDir.y,
      jump: this.inputs.Jump.wasJustPressed,
      jumpHeld: this.inputs.Jump.isPressed,
      sprint: isSprinting,
      use: this.inputs.Use.wasJustPressed,
      startDrone: () => this.toggleDrone(),
    });
    if (handled) return;

    this.mover.move(moveDir.x, moveDir.y, speed);

    if (this.inputs.Jump.wasJustPressed) {
      this.mover.startJump();
    }

    const floating = this.modules?.applyGravityZone(dt) ?? false;
    this.mover.update(dt);
    this.catchFall();
    if (floating) this.animStateMachine?.forceState("idle");
    else if (!this.emote) this.animStateMachine?.update(dt);
  };

  /** Past the edge of the ground there is nothing: back to where the player last stood. */
  private catchFall() {
    const { mover, _player: player } = this;
    if (!mover || !player) return;
    if (mover.grounded) {
      this.safe.copy(player.position);
      this.lowest = Math.min(this.lowest, player.position.y);
    } else if (player.position.y < this.lowest - FALL_LIMIT) {
      mover.teleport(this.safe);
      mover.reset();
    }
  }

  // Called every frame when game is running (via space.use)
  onUpdate = (dt: number) => {
    this.modules?.update(dt, Camera.current.position);
    this.drone?.update(dt);
  };

  onDispose = () => {
    console.log("[Game] Game disposed");
  };
}
