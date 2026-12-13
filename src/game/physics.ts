import {
  ANG_DAMP,
  EMPTY_MASS,
  FIXED_DT,
  LANDER_LEG_HEIGHT,
  LUNAR_G,
  MAIN_ISP_G0,
  RCS_FUEL_RATE,
  RCS_THRUST,
  INERTIA,
} from "./constants";
import { bodyUp, clamp, copy, tiltFromUp, vec3, wrapPi, type Vec3 } from "./math";
import type { Terrain } from "./terrain";

export interface ControlInput {
  throttle: number;
  pitch: number;
  roll: number;
  yaw: number;
}

export interface LanderState {
  position: Vec3;
  velocity: Vec3;
  pitch: number;
  yaw: number;
  roll: number;
  angVel: Vec3;
  fuel: number;
  throttle: number;
  rcsPitch: boolean;
  rcsRoll: boolean;
  rcsYaw: boolean;
}

export function createLander(partial: Partial<LanderState> & { position: Vec3 }): LanderState {
  return {
    velocity: vec3(),
    pitch: 0,
    yaw: 0,
    roll: 0,
    angVel: vec3(),
    fuel: 100,
    throttle: 0,
    rcsPitch: false,
    rcsRoll: false,
    rcsYaw: false,
    ...partial,
    position: copy(partial.position),
  };
}

export function wetMass(fuel: number): number {
  return EMPTY_MASS + Math.max(0, fuel) * 12;
}

export function maxThrust(fuel: number): number {
  return wetMass(fuel) * LUNAR_G * 2.15;
}

export function radarAltitude(state: LanderState, terrain: Terrain): number {
  return state.position.y - terrain.heightAt(state.position.x, state.position.z) - LANDER_LEG_HEIGHT;
}

export function horizontalSpeed(v: Vec3): number {
  return Math.hypot(v.x, v.z);
}

export function verticalSpeed(v: Vec3): number {
  return v.y;
}

export function integrate(
  state: LanderState,
  input: ControlInput,
  dt: number = FIXED_DT,
): LanderState {
  const next: LanderState = {
    position: copy(state.position),
    velocity: copy(state.velocity),
    pitch: state.pitch,
    yaw: state.yaw,
    roll: state.roll,
    angVel: copy(state.angVel),
    fuel: state.fuel,
    throttle: clamp(input.throttle, 0, 1),
    rcsPitch: false,
    rcsRoll: false,
    rcsYaw: false,
  };

  const hasFuel = next.fuel > 0;
  if (!hasFuel) next.throttle = 0;

  const mass = wetMass(next.fuel);
  const accel = vec3(0, -LUNAR_G, 0);

  if (hasFuel && next.throttle > 0) {
    const thrust = maxThrust(next.fuel) * next.throttle;
    const dir = bodyUp(next.pitch, next.yaw, next.roll);
    accel.x += (dir.x * thrust) / mass;
    accel.y += (dir.y * thrust) / mass;
    accel.z += (dir.z * thrust) / mass;
    const burn = (thrust / MAIN_ISP_G0) * dt;
    next.fuel = Math.max(0, next.fuel - burn);
  }

  const pitchCmd = hasFuel ? clamp(input.pitch, -1, 1) : 0;
  const rollCmd = hasFuel ? clamp(input.roll, -1, 1) : 0;
  const yawCmd = hasFuel ? clamp(input.yaw, -1, 1) : 0;

  next.rcsPitch = Math.abs(pitchCmd) > 0.08;
  next.rcsRoll = Math.abs(rollCmd) > 0.08;
  next.rcsYaw = Math.abs(yawCmd) > 0.08;

  const torqueScale = RCS_THRUST / INERTIA;
  next.angVel.x += pitchCmd * torqueScale * dt;
  next.angVel.z += rollCmd * torqueScale * dt;
  next.angVel.y += yawCmd * torqueScale * dt;

  const damp = Math.exp(-ANG_DAMP * dt);
  next.angVel.x *= damp;
  next.angVel.y *= damp;
  next.angVel.z *= damp;

  next.pitch = wrapPi(next.pitch + next.angVel.x * dt);
  next.yaw = wrapPi(next.yaw + next.angVel.y * dt);
  next.roll = wrapPi(next.roll + next.angVel.z * dt);

  if (hasFuel && (next.rcsPitch || next.rcsRoll || next.rcsYaw)) {
    const rcs =
      (Number(next.rcsPitch) + Number(next.rcsRoll) + Number(next.rcsYaw)) * RCS_FUEL_RATE * dt;
    next.fuel = Math.max(0, next.fuel - rcs);
  }

  next.velocity.x += accel.x * dt;
  next.velocity.y += accel.y * dt;
  next.velocity.z += accel.z * dt;
  next.position.x += next.velocity.x * dt;
  next.position.y += next.velocity.y * dt;
  next.position.z += next.velocity.z * dt;

  return next;
}

export function snapshotTiltDeg(state: LanderState): number {
  return (tiltFromUp(state.pitch, state.yaw, state.roll) * 180) / Math.PI;
}
