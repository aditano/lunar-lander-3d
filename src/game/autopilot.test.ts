import { describe, expect, it } from "vitest";
import { FIXED_DT } from "./constants";
import { classifyTouch, isContact } from "./landing";
import { LEVELS } from "./levels";
import { clamp } from "./math";
import { createLander, integrate, radarAltitude, type ControlInput } from "./physics";
import { createTerrain } from "./terrain";

function autopilotInput(opts: {
  alt: number;
  vx: number;
  vy: number;
  vz: number;
  x: number;
  z: number;
  pitch: number;
  roll: number;
  yaw: number;
  padX: number;
  padZ: number;
}): ControlInput {
  const { alt, vx, vy, vz, x, z, pitch, roll, yaw, padX, padZ } = opts;
  const dx = padX - x;
  const dz = padZ - z;
  const dist = Math.hypot(dx, dz);
  const yawCmd = clamp(-yaw * 3.5, -1, 1);

  const capture = dist > 14 ? 5.5 : 2.2;
  const wantVx = clamp(dx * 0.18, -capture, capture);
  const wantVz = clamp(dz * 0.18, -capture, capture);
  const ax = clamp(wantVx - vx, -4.5, 4.5);
  const az = clamp(wantVz - vz, -4.5, 4.5);

  // bodyUp: +roll => +X thrust, +pitch => +Z thrust (yaw ≈ 0)
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const bodyAx = c * ax + s * az;
  const bodyAz = -s * ax + c * az;
  const targetRoll = clamp(bodyAx * 0.09, -0.22, 0.22);
  const targetPitch = clamp(bodyAz * 0.09, -0.22, 0.22);
  const pitchCmd = clamp((targetPitch - pitch) * 5, -1, 1);
  const rollCmd = clamp((targetRoll - roll) * 5, -1, 1);

  const approach = dist > 16 || Math.hypot(vx, vz) > 2.5;
  const sink = approach ? 0.45 : alt > 20 ? 3.4 : alt > 8 ? 1.6 : 0.7;
  const targetVy = alt < 2.8 ? -0.5 : -sink;
  let throttle = 0.46 + (targetVy - vy) * 0.28;
  if (vy < -2.2) throttle += 0.2;
  if (alt < 6 && Math.hypot(vx, vz) > 1.2) throttle = Math.max(throttle, 0.55);
  throttle = clamp(throttle, 0, 1);

  return { throttle, pitch: pitchCmd, roll: rollCmd, yaw: yawCmd };
}

describe("playable descent", () => {
  it("lands level 1 on the pad with a simple autopilot", () => {
    const level = LEVELS[0];
    const terrain = createTerrain(level.terrain);
    const pad = terrain.pads[0];
    let lander = createLander({
      position: { ...level.start },
      velocity: { ...level.startVelocity },
      yaw: level.startYaw,
      fuel: level.fuel,
    });
    let contact = false;
    for (let i = 0; i < 60 * 90; i++) {
      const alt = radarAltitude(lander, terrain);
      if (isContact(alt)) {
        contact = true;
        break;
      }
      lander = integrate(
        lander,
        autopilotInput({
          alt,
          vx: lander.velocity.x,
          vy: lander.velocity.y,
          vz: lander.velocity.z,
          x: lander.position.x,
          z: lander.position.z,
          pitch: lander.pitch,
          roll: lander.roll,
          yaw: lander.yaw,
          padX: pad.x,
          padZ: pad.z,
        }),
        FIXED_DT,
      );
    }
    expect(contact).toBe(true);
    expect(lander.fuel).toBeGreaterThan(1);
    const touch = classifyTouch(lander, terrain);
    expect(touch.kind).toBe("landed");
    expect(touch.onPad).toBe(true);
  });
});
