import { describe, expect, it } from "vitest";
import { createTerrain, onPad } from "./terrain";

describe("terrain height sampling", () => {
  it("is deterministic for a given seed", () => {
    const a = createTerrain({
      seed: 42,
      hillAmp: 12,
      craterCount: 8,
      roughness: 1,
      pads: [{ x: 0, z: 0, radius: 10 }],
    });
    const b = createTerrain({
      seed: 42,
      hillAmp: 12,
      craterCount: 8,
      roughness: 1,
      pads: [{ x: 0, z: 0, radius: 10 }],
    });
    expect(a.heightAt(12.5, -8.25)).toBeCloseTo(b.heightAt(12.5, -8.25), 10);
    expect(a.heightAt(0, 0)).toBeCloseTo(a.pads[0].y, 5);
  });

  it("flattens a landing pad compared to nearby hills", () => {
    const terrain = createTerrain({
      seed: 7,
      hillAmp: 20,
      craterCount: 12,
      roughness: 1.2,
      pads: [{ x: 5, z: -3, radius: 12 }],
    });
    const h0 = terrain.heightAt(5, -3);
    const h1 = terrain.heightAt(6, -3);
    expect(Math.abs(h1 - h0)).toBeLessThan(0.35);
    expect(terrain.slopeDegAt(5, -3)).toBeLessThan(4);
    expect(onPad(5, -3, terrain.pads)?.radius).toBe(12);
    expect(onPad(80, 80, terrain.pads)).toBeNull();
  });

  it("changes height when seed or roughness changes", () => {
    const a = createTerrain({
      seed: 1,
      hillAmp: 10,
      craterCount: 0,
      roughness: 0.2,
      pads: [],
    });
    const b = createTerrain({
      seed: 99,
      hillAmp: 10,
      craterCount: 0,
      roughness: 0.2,
      pads: [],
    });
    expect(a.heightAt(20, 15)).not.toBeCloseTo(b.heightAt(20, 15), 2);
  });

  it("returns a unit-ish surface normal", () => {
    const terrain = createTerrain({
      seed: 3,
      hillAmp: 8,
      craterCount: 4,
      roughness: 0.8,
      pads: [],
    });
    const n = terrain.normalAt(11, 9);
    expect(Math.hypot(n.x, n.y, n.z)).toBeCloseTo(1, 5);
    expect(n.y).toBeGreaterThan(0.4);
  });
});
