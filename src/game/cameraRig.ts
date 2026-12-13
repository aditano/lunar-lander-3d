import * as THREE from "three";
import type { LanderState } from "./physics";

export type CameraMode = "chase" | "cockpit" | "orbit";

const modes: CameraMode[] = ["chase", "cockpit", "orbit"];

export class CameraRig {
  mode: CameraMode = "chase";
  private chase = new THREE.Vector3();
  private look = new THREE.Vector3();
  orbitYaw = 0.6;
  orbitPitch = 0.45;
  orbitDist = 28;
  dragging = false;
  private lastX = 0;
  private lastY = 0;

  constructor(canvas: HTMLCanvasElement) {
    canvas.addEventListener("pointerdown", (e) => {
      if (this.mode !== "orbit") return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.orbitYaw -= dx * 0.008;
      this.orbitPitch = Math.max(0.08, Math.min(1.3, this.orbitPitch - dy * 0.008));
    });
    canvas.addEventListener("pointerup", () => {
      this.dragging = false;
    });
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (this.mode !== "orbit") return;
        this.orbitDist = Math.max(8, Math.min(80, this.orbitDist + e.deltaY * 0.02));
      },
      { passive: true },
    );
  }

  cycle(): CameraMode {
    const i = modes.indexOf(this.mode);
    this.mode = modes[(i + 1) % modes.length];
    return this.mode;
  }

  update(cam: THREE.PerspectiveCamera, lander: LanderState, dt: number): void {
    const p = lander.position;
    switch (this.mode) {
      case "chase": {
        const back = 14;
        const up = 6;
        const target = new THREE.Vector3(
          p.x - Math.sin(lander.yaw) * back,
          p.y + up,
          p.z - Math.cos(lander.yaw) * back,
        );
        this.chase.lerp(target, 1 - Math.exp(-4.2 * dt));
        this.look.lerp(new THREE.Vector3(p.x, p.y + 1.2, p.z), 1 - Math.exp(-6 * dt));
        cam.position.copy(this.chase);
        cam.lookAt(this.look);
        break;
      }
      case "cockpit": {
        cam.position.set(p.x, p.y + 2.6, p.z);
        const fwd = new THREE.Vector3(
          Math.sin(lander.yaw) * Math.cos(lander.pitch),
          -0.85 - lander.pitch * 0.3,
          Math.cos(lander.yaw) * Math.cos(lander.pitch),
        );
        cam.lookAt(p.x + fwd.x * 8, p.y + fwd.y * 8, p.z + fwd.z * 8);
        cam.up.set(Math.sin(lander.roll) * 0.4, 1, 0);
        break;
      }
      case "orbit": {
        const x = p.x + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
        const y = p.y + Math.sin(this.orbitPitch) * this.orbitDist;
        const z = p.z + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
        cam.position.set(x, y, z);
        cam.up.set(0, 1, 0);
        cam.lookAt(p.x, p.y, p.z);
        break;
      }
      default: {
        const _exhaustive: never = this.mode;
        return _exhaustive;
      }
    }
    if (this.mode !== "cockpit") cam.up.set(0, 1, 0);
  }
}
