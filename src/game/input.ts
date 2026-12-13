export interface FrameInput {
  throttle: number;
  pitch: number;
  roll: number;
  yaw: number;
  camera: boolean;
  restart: boolean;
  pause: boolean;
  mute: boolean;
}

export class Input {
  keys = new Set<string>();
  throttleHold = 0;
  touchThrottle = 0;
  touchPitch = 0;
  touchRoll = 0;
  touchYaw = 0;
  cameraQueued = false;
  restartQueued = false;
  pauseQueued = false;
  muteQueued = false;
  usingTouch = false;
  spaceFull = false;

  constructor() {
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
      if (e.code === "KeyC") this.cameraQueued = true;
      if (e.code === "KeyR") this.restartQueued = true;
      if (e.code === "KeyP") this.pauseQueued = true;
      if (e.code === "KeyM") this.muteQueued = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
  }

  bindTouch(root: HTMLElement): void {
    const stick = root.querySelector(".stick") as HTMLElement;
    const knob = stick.querySelector(".knob") as HTMLElement;
    const slider = root.querySelector(".slider") as HTMLElement;
    const sKnob = slider.querySelector(".knob") as HTMLElement;

    const setStick = (clientX: number, clientY: number) => {
      const r = stick.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = (clientX - cx) / (r.width * 0.42);
      let dy = (clientY - cy) / (r.height * 0.42);
      const mag = Math.hypot(dx, dy);
      if (mag > 1) {
        dx /= mag;
        dy /= mag;
      }
      this.touchRoll = dx;
      this.touchPitch = -dy;
      knob.style.left = `${38 + dx * 32}px`;
      knob.style.top = `${38 + dy * 32}px`;
    };

    const setSlide = (clientY: number) => {
      const r = slider.getBoundingClientRect();
      const t = 1 - (clientY - r.top) / r.height;
      this.touchThrottle = Math.max(0, Math.min(1, t));
      sKnob.style.bottom = `${this.touchThrottle * (r.height - 44)}px`;
    };
    sKnob.style.bottom = "0px";

    const bind = (el: HTMLElement, move: (e: PointerEvent) => void) => {
      el.addEventListener("pointerdown", (e) => {
        this.usingTouch = true;
        el.setPointerCapture(e.pointerId);
        move(e);
      });
      el.addEventListener("pointermove", (e) => {
        if (el.hasPointerCapture(e.pointerId)) move(e);
      });
      el.addEventListener("pointerup", () => {
        if (el === stick) {
          this.touchPitch = 0;
          this.touchRoll = 0;
          knob.style.left = "38px";
          knob.style.top = "38px";
        }
      });
    };
    bind(stick, (e) => setStick(e.clientX, e.clientY));
    bind(slider, (e) => setSlide(e.clientY));

    root.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.usingTouch = true;
        const act = (btn as HTMLElement).dataset.act;
        if (act === "yawL") this.touchYaw = -1;
        if (act === "yawR") this.touchYaw = 1;
        if (act === "cam") this.cameraQueued = true;
        if (act === "pause") this.pauseQueued = true;
        if (act === "restart") this.restartQueued = true;
      });
      btn.addEventListener("pointerup", () => {
        this.touchYaw = 0;
      });
    });
  }

  private gamepad(): { throttle: number; pitch: number; roll: number; yaw: number } | null {
    const pads = navigator.getGamepads?.() ?? [];
    const gp = pads.find((p) => p);
    if (!gp) return null;
    const ax = gp.axes;
    const roll = Math.abs(ax[0] ?? 0) > 0.12 ? ax[0] : 0;
    const pitch = Math.abs(ax[1] ?? 0) > 0.12 ? -(ax[1] ?? 0) : 0;
    const yaw = Math.abs(ax[2] ?? 0) > 0.12 ? ax[2] : 0;
    const lt = gp.buttons[6]?.value ?? 0;
    const rt = gp.buttons[7]?.value ?? 0;
    const throttle = Math.max(lt, rt);
    if (gp.buttons[3]?.pressed) this.cameraQueued = true;
    if (gp.buttons[9]?.pressed) this.pauseQueued = true;
    if (gp.buttons[8]?.pressed) this.restartQueued = true;
    if (gp.buttons[4]?.pressed) return { throttle, pitch, roll, yaw: yaw - 1 };
    if (gp.buttons[5]?.pressed) return { throttle, pitch, roll, yaw: yaw + 1 };
    return { throttle, pitch, roll, yaw };
  }

  sample(prevThrottle: number, dt: number): FrameInput {
    const gp = this.gamepad();
    let throttle = prevThrottle;
    const w = this.keys.has("KeyW") || this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const s = this.keys.has("KeyS") || this.keys.has("ControlLeft") || this.keys.has("ControlRight");
    if (w) throttle += 0.7 * dt;
    if (s) throttle -= 0.7 * dt;
    if (this.keys.has("Space")) throttle = 1;
    if (this.usingTouch) throttle = this.touchThrottle;
    if (gp && gp.throttle > 0.02) throttle = gp.throttle;
    throttle = Math.max(0, Math.min(1, throttle));

    let pitch = 0;
    let roll = 0;
    let yaw = 0;
    if (this.keys.has("ArrowUp") || this.keys.has("KeyI")) pitch += 1;
    if (this.keys.has("ArrowDown") || this.keys.has("KeyK")) pitch -= 1;
    if (this.keys.has("ArrowLeft") || this.keys.has("KeyJ") || this.keys.has("KeyA")) roll -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("KeyL") || this.keys.has("KeyD")) roll += 1;
    if (this.keys.has("KeyQ")) yaw -= 1;
    if (this.keys.has("KeyE")) yaw += 1;
    if (this.usingTouch) {
      pitch = this.touchPitch;
      roll = this.touchRoll;
      yaw = this.touchYaw;
    }
    if (gp) {
      pitch = gp.pitch || pitch;
      roll = gp.roll || roll;
      yaw = gp.yaw || yaw;
    }

    const camera = this.cameraQueued;
    const restart = this.restartQueued;
    const pause = this.pauseQueued;
    const mute = this.muteQueued;
    this.cameraQueued = false;
    this.restartQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;

    return { throttle, pitch, roll, yaw, camera, restart, pause, mute };
  }
}
