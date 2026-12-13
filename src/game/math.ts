export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function copy(v: Vec3): Vec3 {
  return { x: v.x, y: v.y, z: v.z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function length(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function deg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function wrapPi(a: number): number {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

/** Rotate body-up (0,1,0) into world space. Order: yaw (Y), pitch (X), roll (Z). */
export function bodyUp(pitch: number, yaw: number, roll: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  // Column of R corresponding to local +Y
  return {
    x: sy * sp * cr + cy * sr,
    y: cp * cr,
    z: cy * sp * cr - sy * sr,
  };
}

/** Tilt from upright in radians (0 = perfectly vertical). */
export function tiltFromUp(pitch: number, yaw: number, roll: number): number {
  const up = bodyUp(pitch, yaw, roll);
  const c = clamp(up.y, -1, 1);
  return Math.acos(c);
}
