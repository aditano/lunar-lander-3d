import { describe, expect, it } from "vitest";
import { FIXED_DT, LUNAR_G } from "./constants";
import { bodyUp, tiltFromUp, vec3 } from "./math";
import {
  createLander,
  horizontalSpeed,
  integrate,
  maxThrust,
  snapshotTiltDeg,
  wetMass,
} from "./physics";

describe("gravity integration", () => {
  it("accelerates downward at lunar g with no thrust", () => {
    let state = createLander({ position: vec3(0, 100, 0), fuel: 100, throttle: 0 });
    const steps = 120;
    for (let i = 0; i < steps; i++) {
      state = integrate(state, { throttle: 0, pitch: 0, roll: 0, yaw: 0 });
    }
    const t = steps * FIXED_DT;
    expect(state.velocity.y).toBeCloseTo(-LUNAR_G * t, 5);
    // Symplectic Euler: y = y0 - g dt^2 * n(n+1)/2
    const n = steps;
    expect(state.position.y).toBeCloseTo(100 - LUNAR_G * FIXED_DT * FIXED_DT * (n * (n + 1)) / 2, 6);
    expect(state.position.x).toBeCloseTo(0, 8);
    expect(state.position.z).toBeCloseTo(0, 8);
  });

  it("has no atmospheric drag: horizontal velocity is conserved without thrust", () => {
    let state = createLander({
      position: vec3(0, 80, 0),
      velocity: vec3(12, 0, -3),
      fuel: 0,
    });
    for (let i = 0; i < 60; i++) {
      state = integrate(state, { throttle: 1, pitch: 0, roll: 0, yaw: 0 });
    }
    expect(state.velocity.x).toBeCloseTo(12, 8);
    expect(state.velocity.z).toBeCloseTo(-3, 8);
  });
});

describe("thrust and fuel", () => {
  it("main engine consumes fuel and produces upward acceleration when upright", () => {
    let state = createLander({ position: vec3(0, 50, 0), fuel: 80 });
    const before = state.fuel;
    state = integrate(state, { throttle: 1, pitch: 0, roll: 0, yaw: 0 });
    expect(state.fuel).toBeLessThan(before);
    expect(state.velocity.y).toBeGreaterThan(0);
    const a = state.velocity.y / FIXED_DT;
    expect(a).toBeGreaterThan(LUNAR_G);
  });

  it("throttle 0 does not consume main-engine fuel", () => {
    let state = createLander({ position: vec3(0, 50, 0), fuel: 40 });
    state = integrate(state, { throttle: 0, pitch: 0, roll: 0, yaw: 0 });
    expect(state.fuel).toBeCloseTo(40, 8);
  });

  it("RCS consumes a small amount of fuel and changes attitude", () => {
    let state = createLander({ position: vec3(0, 50, 0), fuel: 50 });
    const before = state.fuel;
    for (let i = 0; i < 30; i++) {
      state = integrate(state, { throttle: 0, pitch: 1, roll: 0, yaw: 0 });
    }
    expect(state.fuel).toBeLessThan(before);
    expect(state.pitch).not.toBeCloseTo(0, 2);
    expect(state.rcsPitch).toBe(true);
  });

  it("zero fuel disables thrust and RCS (you fall)", () => {
    let state = createLander({
      position: vec3(0, 40, 0),
      fuel: 0,
      velocity: vec3(0, 0, 0),
    });
    state = integrate(state, { throttle: 1, pitch: 1, yaw: 1, roll: 1 });
    expect(state.throttle).toBe(0);
    expect(state.velocity.y).toBeCloseTo(-LUNAR_G * FIXED_DT, 8);
    expect(state.pitch).toBeCloseTo(0, 8);
  });

  it("max thrust exceeds hover weight", () => {
    const fuel = 100;
    expect(maxThrust(fuel)).toBeGreaterThan(wetMass(fuel) * LUNAR_G);
  });
});

describe("attitude", () => {
  it("tilts thrust vector off vertical when pitched", () => {
    const up = bodyUp(0.4, 0, 0);
    expect(up.y).toBeLessThan(1);
    expect(Math.hypot(up.x, up.y, up.z)).toBeCloseTo(1, 6);
    expect(tiltFromUp(0, 0, 0)).toBeCloseTo(0, 8);
    expect(snapshotTiltDeg(createLander({ position: vec3(), pitch: 0, roll: 0 }))).toBeCloseTo(
      0,
      5,
    );
  });
});

describe("helpers", () => {
  it("horizontal speed ignores vertical component", () => {
    expect(horizontalSpeed(vec3(3, 99, 4))).toBeCloseTo(5, 8);
  });
});
