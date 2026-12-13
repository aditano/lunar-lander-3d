import * as THREE from "three";
import { WORLD_SIZE } from "./constants";
import type { Terrain } from "./terrain";

export function createWorld(terrain: Terrain): {
  group: THREE.Group;
  moon: THREE.Mesh;
  lights: THREE.DirectionalLight;
} {
  const group = new THREE.Group();

  const res = 140;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, res, res);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrain.heightAt(x, z);
    pos.setY(i, y);
    const n = terrain.normalAt(x, z);
    const shade = 0.55 + n.y * 0.28 + (Math.sin(x * 0.15) + Math.cos(z * 0.12)) * 0.03;
    const r = 0.62 * shade;
    const g = 0.58 * shade;
    const b = 0.5 * shade;
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const moonMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.02,
    flatShading: false,
  });
  const moon = new THREE.Mesh(geo, moonMat);
  moon.receiveShadow = true;
  moon.castShadow = true;
  group.add(moon);

  for (const pad of terrain.pads) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(pad.radius * 0.55, pad.radius * 0.95, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf2e6b8,
        emissive: 0x665522,
        roughness: 0.6,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pad.x, pad.y + 0.08, pad.z);
    ring.receiveShadow = true;
    group.add(ring);

    const cross = new THREE.Mesh(
      new THREE.PlaneGeometry(pad.radius * 1.2, pad.radius * 0.12),
      new THREE.MeshBasicMaterial({ color: 0xffef9a, transparent: true, opacity: 0.85 }),
    );
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(pad.x, pad.y + 0.1, pad.z);
    const cross2 = cross.clone();
    cross2.rotation.z = Math.PI / 2;
    group.add(cross, cross2);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 1.6, 6),
        new THREE.MeshStandardMaterial({ color: 0xddd6c4 }),
      );
      pole.position.set(
        pad.x + Math.cos(a) * pad.radius,
        pad.y + 0.8,
        pad.z + Math.sin(a) * pad.radius,
      );
      pole.castShadow = true;
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x66ffaa : 0xffdd66 }),
      );
      lamp.position.copy(pole.position);
      lamp.position.y += 0.9;
      const light = new THREE.PointLight(i % 2 ? 0x66ffaa : 0xffdd66, 0.6, 18);
      light.position.copy(lamp.position);
      group.add(pole, lamp, light);
    }
  }

  const starGeo = new THREE.BufferGeometry();
  const starCount = 1800;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 380 + Math.random() * 220;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi));
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, sizeAttenuation: true }),
  );
  group.add(stars);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(18, 32, 24),
    new THREE.MeshStandardMaterial({
      color: 0x3a6fb0,
      emissive: 0x112244,
      roughness: 0.55,
      metalness: 0.1,
    }),
  );
  earth.position.set(-90, 110, -160);
  const land = new THREE.Mesh(
    new THREE.SphereGeometry(18.05, 32, 24, 0, Math.PI * 0.6, 0.4, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x3d8a4a, roughness: 0.8 }),
  );
  land.position.copy(earth.position);
  land.rotation.y = 0.8;
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(20.5, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0x7ec8ff,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
    }),
  );
  glow.position.copy(earth.position);
  group.add(earth, land, glow);

  const sun = new THREE.DirectionalLight(0xfff1d0, 2.4);
  sun.position.set(80, 140, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 400;
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  sun.shadow.bias = -0.0004;
  group.add(sun);
  group.add(new THREE.AmbientLight(0x1a2230, 0.35));
  group.add(new THREE.HemisphereLight(0x0a1020, 0x3a342c, 0.45));

  return { group, moon, lights: sun };
}
