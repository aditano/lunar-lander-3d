import type { TerrainParams } from "./terrain";
import { vec3, type Vec3 } from "./math";

export interface LevelDef {
  id: number;
  name: string;
  blurb: string;
  fuel: number;
  start: Vec3;
  startVelocity: Vec3;
  startYaw: number;
  terrain: TerrainParams;
}

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: "Tranquility",
    blurb: "Wide pads, plenty of fuel. Learn the descent.",
    fuel: 100,
    start: vec3(18, 92, -24),
    startVelocity: vec3(1.6, -3.2, 0.4),
    startYaw: 0.15,
    terrain: {
      seed: 11,
      hillAmp: 7,
      craterCount: 10,
      roughness: 0.45,
      pads: [
        { x: 0, z: 0, radius: 18 },
        { x: 48, z: -36, radius: 14 },
      ],
    },
  },
  {
    id: 2,
    name: "Fra Mauro",
    blurb: "Less fuel, a bit more drift.",
    fuel: 82,
    start: vec3(-30, 108, 40),
    startVelocity: vec3(3.4, -4.1, -1.8),
    startYaw: -0.4,
    terrain: {
      seed: 23,
      hillAmp: 11,
      craterCount: 16,
      roughness: 0.7,
      pads: [
        { x: 8, z: -6, radius: 13 },
        { x: -40, z: 28, radius: 11 },
      ],
    },
  },
  {
    id: 3,
    name: "Hadley Rille",
    blurb: "Rougher ground. Smaller lights.",
    fuel: 70,
    start: vec3(55, 120, -10),
    startVelocity: vec3(-4.8, -5.0, 2.2),
    startYaw: 0.8,
    terrain: {
      seed: 41,
      hillAmp: 16,
      craterCount: 22,
      roughness: 1.0,
      pads: [
        { x: 4, z: 12, radius: 10 },
        { x: 36, z: 44, radius: 9 },
      ],
    },
  },
  {
    id: 4,
    name: "Taurus-Littrow",
    blurb: "Valley walls and a skinny pad.",
    fuel: 60,
    start: vec3(-20, 135, 62),
    startVelocity: vec3(5.5, -5.6, -3.4),
    startYaw: -1.1,
    terrain: {
      seed: 67,
      hillAmp: 22,
      craterCount: 28,
      roughness: 1.25,
      pads: [
        { x: -6, z: 4, radius: 8 },
        { x: 22, z: -48, radius: 7.5 },
      ],
    },
  },
  {
    id: 5,
    name: "Descartes",
    blurb: "Almost dry. Almost sideways. Almost unfair.",
    fuel: 50,
    start: vec3(70, 148, -55),
    startVelocity: vec3(-6.8, -6.2, 4.5),
    startYaw: 1.6,
    terrain: {
      seed: 99,
      hillAmp: 26,
      craterCount: 34,
      roughness: 1.5,
      pads: [{ x: 0, z: 0, radius: 6.5 }],
    },
  },
];

export function levelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
