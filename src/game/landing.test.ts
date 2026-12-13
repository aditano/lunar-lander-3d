import { describe, expect, it } from "vitest";
import { classifyTouch, isContact, scoreLanding } from "./landing";
import { createLander } from "./physics";
import { vec3 } from "./math";
import { createTerrain } from "./terrain";
import { SAFE_HORIZONTAL, SAFE_TILT_DEG, SAFE_VERTICAL } from "./constants";

function flatTerrain() {
  return createTerrain({
    seed: 1,
    hillAmp: 0,
    craterCount: 0,
    roughness: 0,
    pads: [{ x: 0, z: 0, radius: 12 }],
  });
}

describe("landing vs crash classification", () => {
  it("accepts a slow, upright touchdown on a pad", () => {
    const terrain = flatTerrain();
    const y = terrain.heightAt(0, 0) + 3.4;
    const state = createLander({
      position: vec3(0, y, 0),
      velocity: vec3(0.2, -0.8, 0.1),
    });
    const result = classifyTouch(state, terrain);
    expect(result.kind).toBe("landed");
    expect(result.onPad).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  it("crashes when vertical speed is too high", () => {
    const terrain = flatTerrain();
    const y = terrain.heightAt(0, 0) + 3.4;
    const state = createLander({
      position: vec3(0, y, 0),
      velocity: vec3(0, -(SAFE_VERTICAL + 0.5), 0),
    });
    const result = classifyTouch(state, terrain);
    expect(result.kind).toBe("crashed");
    expect(result.reasons).toContain("vertical speed");
  });

  it("crashes when horizontal speed is too high", () => {
    const terrain = flatTerrain();
    const y = terrain.heightAt(0, 0) + 3.4;
    const state = createLander({
      position: vec3(0, y, 0),
      velocity: vec3(SAFE_HORIZONTAL + 0.4, -0.4, 0),
    });
    const result = classifyTouch(state, terrain);
    expect(result.kind).toBe("crashed");
    expect(result.reasons).toContain("horizontal speed");
  });

  it("crashes when tilt exceeds the safe threshold", () => {
    const terrain = flatTerrain();
    const y = terrain.heightAt(0, 0) + 3.4;
    const tilt = ((SAFE_TILT_DEG + 5) * Math.PI) / 180;
    const state = createLander({
      position: vec3(0, y, 0),
      velocity: vec3(0, -0.3, 0),
      pitch: tilt,
    });
    const result = classifyTouch(state, terrain);
    expect(result.kind).toBe("crashed");
    expect(result.reasons).toContain("tilt");
  });

  it("crashes on overly steep ground even if speeds are low", () => {
    const steep = createTerrain({
      seed: 2,
      hillAmp: 40,
      craterCount: 0,
      roughness: 0,
      pads: [],
    });
    const x = 30;
    const z = 0;
    const y = steep.heightAt(x, z) + 3.4;
    const state = createLander({
      position: vec3(x, y, z),
      velocity: vec3(0, -0.2, 0),
    });
    const slope = steep.slopeDegAt(x, z);
    expect(slope).toBeGreaterThan(12);
    const result = classifyTouch(state, steep);
    expect(result.kind).toBe("crashed");
    expect(result.reasons).toContain("slope");
  });
});

describe("contact and scoring", () => {
  it("treats altitude at or below epsilon as contact", () => {
    expect(isContact(0.12)).toBe(true);
    expect(isContact(0.13)).toBe(false);
    expect(isContact(-1)).toBe(true);
  });

  it("awards pad bonus on a successful landing", () => {
    const terrain = flatTerrain();
    const state = createLander({
      position: vec3(0, terrain.heightAt(0, 0) + 3.4, 0),
      velocity: vec3(0, -0.4, 0),
      fuel: 40,
    });
    const touch = classifyTouch(state, terrain);
    const withPad = scoreLanding({
      fuel: 40,
      fuelStart: 100,
      touch,
      elapsed: 40,
      level: 1,
    });
    expect(withPad.parts.some((p) => p.label === "Pad bonus" && p.value === 400)).toBe(true);
    expect(withPad.total).toBeGreaterThan(500);
  });
});
