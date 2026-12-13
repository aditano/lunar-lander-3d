import * as THREE from "three";

interface P {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  color: THREE.Color;
}

export class ParticleField {
  points: THREE.Points;
  private geo: THREE.BufferGeometry;
  private posArr: Float32Array;
  private colArr: Float32Array;
  private sizeArr: Float32Array;
  private list: P[] = [];
  private max: number;

  constructor(max = 400) {
    this.max = max;
    this.geo = new THREE.BufferGeometry();
    this.posArr = new Float32Array(max * 3);
    this.colArr = new Float32Array(max * 3);
    this.sizeArr = new Float32Array(max);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.posArr, 3));
    this.geo.setAttribute("color", new THREE.BufferAttribute(this.colArr, 3));
    this.geo.setAttribute("size", new THREE.BufferAttribute(this.sizeArr, 1));
    const mat = new THREE.PointsMaterial({
      size: 0.35,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
  }

  spawn(
    origin: THREE.Vector3,
    vel: THREE.Vector3,
    color: THREE.Color,
    count: number,
    life = 0.7,
    spread = 0.8,
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push({
        pos: origin.clone().add(new THREE.Vector3(rand(), rand(), rand()).multiplyScalar(spread * 0.2)),
        vel: vel.clone().add(new THREE.Vector3(rand(), Math.random() * spread, rand()).multiplyScalar(spread)),
        life,
        max: life,
        size: 0.15 + Math.random() * 0.4,
        color: color.clone(),
      });
    }
  }

  explode(origin: THREE.Vector3): void {
    this.spawn(origin, new THREE.Vector3(0, 4, 0), new THREE.Color(0xffaa44), 80, 1.4, 8);
    this.spawn(origin, new THREE.Vector3(0, 2, 0), new THREE.Color(0xff5533), 50, 1.1, 6);
    this.spawn(origin, new THREE.Vector3(0, 1, 0), new THREE.Color(0xccc4b0), 40, 1.8, 5);
  }

  update(dt: number): void {
    const g = 1.62;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.list.splice(i, 1);
        continue;
      }
      p.vel.y -= g * dt * 0.35;
      p.pos.addScaledVector(p.vel, dt);
    }
    for (let i = 0; i < this.max; i++) {
      const p = this.list[i];
      if (!p) {
        this.posArr[i * 3 + 1] = -999;
        continue;
      }
      this.posArr[i * 3] = p.pos.x;
      this.posArr[i * 3 + 1] = p.pos.y;
      this.posArr[i * 3 + 2] = p.pos.z;
      const fade = p.life / p.max;
      this.colArr[i * 3] = p.color.r * fade;
      this.colArr[i * 3 + 1] = p.color.g * fade;
      this.colArr[i * 3 + 2] = p.color.b * fade;
      this.sizeArr[i] = p.size;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

function rand(): number {
  return Math.random() * 2 - 1;
}

export class Debris {
  group = new THREE.Group();
  private bits: { m: THREE.Mesh; v: THREE.Vector3; av: THREE.Vector3; life: number }[] = [];

  explode(origin: THREE.Vector3): void {
    this.clear();
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.25 + Math.random() * 0.5, 0.12 + Math.random() * 0.3, 0.2),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc9a227 : 0xd8d2c4, metalness: 0.5, roughness: 0.4 }),
      );
      m.position.copy(origin);
      m.castShadow = true;
      const v = new THREE.Vector3(rand() * 8, 4 + Math.random() * 8, rand() * 8);
      const av = new THREE.Vector3(rand() * 8, rand() * 8, rand() * 8);
      this.group.add(m);
      this.bits.push({ m, v, av, life: 4 });
    }
  }

  update(dt: number, heightAt: (x: number, z: number) => number): void {
    for (const b of this.bits) {
      b.life -= dt;
      b.v.y -= 1.62 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += b.av.x * dt;
      b.m.rotation.y += b.av.y * dt;
      const ground = heightAt(b.m.position.x, b.m.position.z);
      if (b.m.position.y < ground + 0.1) {
        b.m.position.y = ground + 0.1;
        b.v.multiplyScalar(0);
      }
      b.m.visible = b.life > 0;
    }
  }

  clear(): void {
    for (const b of this.bits) this.group.remove(b.m);
    this.bits = [];
  }
}
