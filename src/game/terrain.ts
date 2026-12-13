import { clamp, lerp } from "./math";
import type { Vec3 } from "./math";
import { WORLD_SIZE } from "./constants";

export interface LandingPad {
  x: number;
  z: number;
  radius: number;
  y: number;
}

export interface TerrainParams {
  seed: number;
  hillAmp: number;
  craterCount: number;
  roughness: number;
  pads: { x: number; z: number; radius: number }[];
}

export interface Terrain {
  params: TerrainParams;
  pads: LandingPad[];
  heightAt: (x: number, z: number) => number;
  slopeDegAt: (x: number, z: number) => number;
  normalAt: (x: number, z: number) => Vec3;
}

function hash2(ix: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
}

function valueNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sz);
}

function fbm(x: number, z: number, seed: number, octaves: number): number {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, z * freq, seed + i * 19);
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return sum / norm;
}

interface Crater {
  x: number;
  z: number;
  r: number;
  depth: number;
}

function makeCraters(params: TerrainParams): Crater[] {
  const craters: Crater[] = [];
  const rng = mulberry(params.seed + 91);
  for (let i = 0; i < params.craterCount; i++) {
    craters.push({
      x: (rng() - 0.5) * WORLD_SIZE * 0.9,
      z: (rng() - 0.5) * WORLD_SIZE * 0.9,
      r: 6 + rng() * (18 + params.roughness * 10),
      depth: 2 + rng() * (4 + params.roughness * 6),
    });
  }
  return craters;
}

function mulberry(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function craterDelta(x: number, z: number, craters: Crater[]): number {
  let d = 0;
  for (const c of craters) {
    const dx = x - c.x;
    const dz = z - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist >= c.r * 1.25) continue;
    const n = dist / c.r;
    if (n < 1) {
      const bowl = (1 - n * n) * (1 - n * n);
      d -= bowl * c.depth;
    } else {
      const rim = 1 - (n - 1) / 0.25;
      d += Math.max(0, rim) * c.depth * 0.18;
    }
  }
  return d;
}

function rawHeight(x: number, z: number, params: TerrainParams, craters: Crater[]): number {
  const nx = x / 40;
  const nz = z / 40;
  const hills = (fbm(nx, nz, params.seed, 5) - 0.5) * 2 * params.hillAmp;
  const ripples = (fbm(nx * 3.2, nz * 3.2, params.seed + 7, 3) - 0.5) * params.roughness * 3.5;
  return hills + ripples + craterDelta(x, z, craters);
}

export function createTerrain(params: TerrainParams): Terrain {
  const craters = makeCraters(params);
  const pads: LandingPad[] = params.pads.map((p) => {
    const y = rawHeight(p.x, p.z, params, craters);
    return { x: p.x, z: p.z, radius: p.radius, y };
  });

  const heightAt = (x: number, z: number): number => {
    let h = rawHeight(x, z, params, craters);
    for (const pad of pads) {
      const dist = Math.hypot(x - pad.x, z - pad.z);
      const inner = pad.radius * 0.92;
      if (dist < pad.radius * 1.15) {
        const t = clamp((pad.radius * 1.15 - dist) / (pad.radius * 1.15 - inner * 0.4), 0, 1);
        const smooth = t * t * (3 - 2 * t);
        h = lerp(h, pad.y, smooth);
      }
    }
    return h;
  };

  const normalAt = (x: number, z: number): Vec3 => {
    const e = 0.6;
    const hl = heightAt(x - e, z);
    const hr = heightAt(x + e, z);
    const hd = heightAt(x, z - e);
    const hu = heightAt(x, z + e);
    const nx = hl - hr;
    const nz = hd - hu;
    const ny = 2 * e;
    const len = Math.hypot(nx, ny, nz) || 1;
    return { x: nx / len, y: ny / len, z: nz / len };
  };

  const slopeDegAt = (x: number, z: number): number => {
    const n = normalAt(x, z);
    return (Math.acos(clamp(n.y, -1, 1)) * 180) / Math.PI;
  };

  return { params, pads, heightAt, slopeDegAt, normalAt };
}

export function onPad(x: number, z: number, pads: LandingPad[]): LandingPad | null {
  let best: LandingPad | null = null;
  let bestD = Infinity;
  for (const pad of pads) {
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d <= pad.radius && d < bestD) {
      best = pad;
      bestD = d;
    }
  }
  return best;
}
