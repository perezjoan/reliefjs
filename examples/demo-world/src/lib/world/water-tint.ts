import { waterAt, type WaterVolume } from "./water";

/** Light blue over the picture while the camera is under water. A plain page layer: nothing to render. */
export class WaterTint {
  private el: HTMLElement | null = null;
  private on = false;

  /** Call every frame with the camera's position. */
  update(volumes: readonly WaterVolume[], camera: { x: number; y: number; z: number } | null): void {
    const on = !!camera && waterAt(volumes, camera) !== null;
    if (on === this.on) return;
    this.on = on;
    if (!this.el) {
      const el = document.createElement("div");
      // Over the game, under the buttons and panels (they start at z-index 10).
      el.style.cssText =
        "position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;transition:opacity .15s linear;" +
        "background:linear-gradient(rgba(120,215,255,.24),rgba(20,120,200,.42))";
      document.body.appendChild(el);
      // The first time too it fades in.
      void el.offsetHeight;
      this.el = el;
    }
    this.el.style.opacity = on ? "1" : "0";
  }

  dispose(): void {
    this.el?.remove();
    this.el = null;
    this.on = false;
  }
}
