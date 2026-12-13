import {
  SAFE_HORIZONTAL,
  SAFE_TILT_DEG,
  SAFE_VERTICAL,
} from "./constants";
import type { CameraMode } from "./cameraRig";
import type { LevelDef } from "./levels";
import { horizontalSpeed, radarAltitude, snapshotTiltDeg, type LanderState } from "./physics";
import type { Terrain } from "./terrain";
import type { TouchResult } from "./landing";
import { LEVELS } from "./levels";
import type { BestScores } from "./scores";

function cls(ok: boolean, warn: boolean): string {
  if (!ok) return "bad";
  if (warn) return "warn";
  return "ok";
}

export function renderHud(
  el: HTMLElement,
  state: LanderState,
  terrain: Terrain,
  level: LevelDef,
  score: number,
  cam: CameraMode,
  paused: boolean,
): void {
  const alt = radarAltitude(state, terrain);
  const v = state.velocity.y;
  const h = horizontalSpeed(state.velocity);
  const tilt = snapshotTiltDeg(state);
  const vUnsafe = Math.abs(v) > SAFE_VERTICAL;
  const vWarn = Math.abs(v) > SAFE_VERTICAL * 0.7;
  const hUnsafe = h > SAFE_HORIZONTAL;
  const hWarn = h > SAFE_HORIZONTAL * 0.7;
  const tUnsafe = tilt > SAFE_TILT_DEG;
  const tWarn = tilt > SAFE_TILT_DEG * 0.7;
  const fuelLow = state.fuel < 18;

  el.innerHTML = `
    <div class="hud-top">
      <div class="chip ${cls(alt > 4, alt < 12)}"><div class="k">Altitude</div><div class="v">${alt.toFixed(1)} m</div></div>
      <div class="chip ${cls(!vUnsafe, vWarn)}"><div class="k">Vertical</div><div class="v">${v.toFixed(2)} m/s</div></div>
      <div class="chip ${cls(!hUnsafe, hWarn)}"><div class="k">Horizontal</div><div class="v">${h.toFixed(2)} m/s</div></div>
      <div class="chip ${cls(!tUnsafe, tWarn)}"><div class="k">Tilt</div><div class="v">${tilt.toFixed(1)}°</div></div>
      <div class="chip"><div class="k">Throttle</div><div class="v">${Math.round(state.throttle * 100)}%</div></div>
      <div class="chip"><div class="k">Level ${level.id}</div><div class="v">${level.name}</div></div>
      <div class="chip"><div class="k">Score</div><div class="v">${score}</div></div>
    </div>
    <div class="fuel ${fuelLow ? "low" : ""}" title="Fuel"><div class="fill" style="height:${state.fuel}%"></div></div>
    <div class="attitude" title="Attitude">
      <div class="ball" style="transform: rotate(${state.roll}rad) translateY(${state.pitch * 28}px)"></div>
      <div class="cross"></div>
    </div>
    <div class="hud-bottom">
      <div class="chip"><div class="k">Camera</div><div class="v">${cam}</div></div>
      <div class="chip"><div class="k">Fuel</div><div class="v">${state.fuel.toFixed(1)}%</div></div>
    </div>
    ${paused ? `<div class="paused-banner">PAUSED</div>` : ""}
  `;
}

export function startScreen(bests: BestScores): string {
  const bestList = LEVELS.map((l) => {
    const b = bests[String(l.id)];
    return `<div>${l.id}. ${l.name} — ${b != null ? b : "—"}</div>`;
  }).join("");
  return `
    <div class="card">
      <h1>LUNAR LANDER 3D</h1>
      <p>Descend through vacuum, kill your speed, and kiss the regolith. Pads pay extra. Craters do not.</p>
      <div class="controls-grid">
        <b>W / S</b><span>Throttle up / down</span>
        <b>Shift / Ctrl</b><span>Throttle (alt)</span>
        <b>Space</b><span>Full thrust</span>
        <b>Arrows / A D / IJKL</b><span>Pitch &amp; roll</span>
        <b>Q / E</b><span>Yaw (RCS)</span>
        <b>C</b><span>Camera: chase / cockpit / orbit</span>
        <b>R / P / M</b><span>Restart / pause / mute</span>
        <b>Gamepad</b><span>Stick attitude, triggers throttle</span>
        <b>Touch</b><span>Left stick + right throttle</span>
      </div>
      <div style="font-size:13px;color:var(--muted)">Best scores<br/>${bestList}</div>
      <div class="row">
        <button class="primary" data-action="play">Begin descent</button>
      </div>
    </div>`;
}

export function endScreen(
  kind: "landed" | "crashed",
  touch: TouchResult,
  parts: { label: string; value: number }[],
  total: number,
  best: number,
  level: LevelDef,
  hasNext: boolean,
): string {
  const title = kind === "landed" ? "TOUCHDOWN" : "HARD IMPACT";
  const why =
    kind === "crashed"
      ? `Failure: ${touch.reasons.join(", ") || "unknown"}. V ${touch.verticalSpeed.toFixed(2)} · H ${touch.horizontalSpeed.toFixed(2)} · tilt ${touch.tiltDeg.toFixed(1)}° · slope ${touch.slopeDeg.toFixed(1)}°`
      : `${touch.onPad ? "On the pad." : "Off-pad, but survivable."} V ${touch.verticalSpeed.toFixed(2)} · H ${touch.horizontalSpeed.toFixed(2)} · tilt ${touch.tiltDeg.toFixed(1)}°`;
  const items = parts
    .map((p) => `<li><span>${p.label}</span><span>${p.value}</span></li>`)
    .join("");
  return `
    <div class="card">
      <h1>${title}</h1>
      <p>${level.name} — ${why}</p>
      <ul class="breakdown">${items}<li><b>Total</b><b>${total}</b></li><li><span>Best this level</span><span>${best}</span></li></ul>
      <div class="row">
        <button class="primary" data-action="retry">Retry</button>
        ${hasNext && kind === "landed" ? `<button class="primary" data-action="next">Next level</button>` : ""}
        <button data-action="menu">Menu</button>
      </div>
    </div>`;
}

export function touchMarkup(): string {
  return `
    <div class="stick"><div class="knob"></div></div>
    <div class="slider"><div class="knob"></div></div>
    <div class="tbtns">
      <div class="tbtn" data-act="yawL">Q</div>
      <div class="tbtn" data-act="yawR">E</div>
      <div class="tbtn" data-act="cam">CAM</div>
      <div class="tbtn" data-act="pause">II</div>
      <div class="tbtn" data-act="restart">R</div>
    </div>`;
}
