import {
  CONTACT_EPS,
  SAFE_HORIZONTAL,
  SAFE_SLOPE_DEG,
  SAFE_TILT_DEG,
  SAFE_VERTICAL,
} from "./constants";
import { horizontalSpeed } from "./physics";
import type { LanderState } from "./physics";
import { snapshotTiltDeg } from "./physics";
import { onPad, type Terrain } from "./terrain";

export type TouchKind = "air" | "landed" | "crashed";

export interface TouchResult {
  kind: TouchKind;
  onPad: boolean;
  verticalSpeed: number;
  horizontalSpeed: number;
  tiltDeg: number;
  slopeDeg: number;
  reasons: string[];
}

export function classifyTouch(state: LanderState, terrain: Terrain): TouchResult {
  const vSpeed = Math.abs(state.velocity.y);
  const hSpeed = horizontalSpeed(state.velocity);
  const tiltDeg = snapshotTiltDeg(state);
  const slopeDeg = terrain.slopeDegAt(state.position.x, state.position.z);
  const pad = onPad(state.position.x, state.position.z, terrain.pads);
  const reasons: string[] = [];

  if (vSpeed > SAFE_VERTICAL) reasons.push("vertical speed");
  if (hSpeed > SAFE_HORIZONTAL) reasons.push("horizontal speed");
  if (tiltDeg > SAFE_TILT_DEG) reasons.push("tilt");
  if (slopeDeg > SAFE_SLOPE_DEG) reasons.push("slope");

  const ok = reasons.length === 0;
  return {
    kind: ok ? "landed" : "crashed",
    onPad: pad !== null,
    verticalSpeed: vSpeed,
    horizontalSpeed: hSpeed,
    tiltDeg,
    slopeDeg,
    reasons,
  };
}

export function isContact(altitude: number): boolean {
  return altitude <= CONTACT_EPS;
}

export function scoreLanding(opts: {
  fuel: number;
  fuelStart: number;
  touch: TouchResult;
  elapsed: number;
  level: number;
}): { total: number; parts: { label: string; value: number }[] } {
  if (opts.touch.kind === "crashed") {
    const consolation = Math.max(0, Math.round(opts.fuel * 2));
    return {
      total: consolation,
      parts: [
        { label: "Crash salvage", value: consolation },
        { label: "Level", value: opts.level },
      ],
    };
  }

  const softV = Math.max(0, 1 - opts.touch.verticalSpeed / SAFE_VERTICAL);
  const softH = Math.max(0, 1 - opts.touch.horizontalSpeed / SAFE_HORIZONTAL);
  const upright = Math.max(0, 1 - opts.touch.tiltDeg / SAFE_TILT_DEG);
  const fuelFrac = opts.fuelStart > 0 ? opts.fuel / opts.fuelStart : 0;
  const timeBonus = Math.max(0, 180 - opts.elapsed);

  const parts = [
    { label: "Base landing", value: 500 },
    { label: "Soft vertical", value: Math.round(softV * 250) },
    { label: "Soft horizontal", value: Math.round(softH * 180) },
    { label: "Attitude", value: Math.round(upright * 120) },
    { label: "Fuel remaining", value: Math.round(fuelFrac * 200) },
    { label: "Time", value: Math.round(timeBonus) },
    { label: "Pad bonus", value: opts.touch.onPad ? 400 : 0 },
    { label: "Level x", value: opts.level },
  ];
  const subtotal = parts
    .filter((p) => p.label !== "Level x")
    .reduce((a, p) => a + p.value, 0);
  const total = Math.round(subtotal * (1 + (opts.level - 1) * 0.15));
  return { total, parts };
}
