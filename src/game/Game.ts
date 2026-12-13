import * as THREE from "three";
import { GameAudio } from "./audio";
import { CameraRig } from "./cameraRig";
import { FIXED_DT, LANDER_LEG_HEIGHT, MAX_STEPS } from "./constants";
import { endScreen, renderHud, startScreen, touchMarkup } from "./hud";
import { Input } from "./input";
import { classifyTouch, isContact, scoreLanding } from "./landing";
import { createLanderMesh } from "./landerMesh";
import { LEVELS, levelById, type LevelDef } from "./levels";
import { Debris, ParticleField } from "./particles";
import { createLander, integrate, radarAltitude, type LanderState } from "./physics";
import { loadBests, saveBest } from "./scores";
import { createTerrain, type Terrain } from "./terrain";
import { createWorld } from "./world";

type Phase = "menu" | "play" | "ended";

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private landerMesh: THREE.Group;
  private worldRoot: THREE.Group | null = null;
  private particles = new ParticleField();
  private debris = new Debris();
  private audio = new GameAudio();
  private input = new Input();
  private rig: CameraRig;
  private clock = new THREE.Clock();
  private acc = 0;
  private phase: Phase = "menu";
  private paused = false;
  private level: LevelDef = LEVELS[0];
  private terrain!: Terrain;
  private lander!: LanderState;
  private fuelStart = 100;
  private elapsed = 0;
  private lastScore = 0;
  private hudEl: HTMLElement;
  private overlay: HTMLElement;
  private touchEl: HTMLElement;
  private puffTimer = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement) {
    this.hudEl = document.getElementById("hud")!;
    this.overlay = document.getElementById("overlay")!;
    this.touchEl = document.getElementById("touch")!;
    this.touchEl.innerHTML = touchMarkup();
    this.input.bindTouch(this.touchEl);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene.background = new THREE.Color(0x02040a);
    this.scene.fog = new THREE.FogExp2(0x02040a, 0.0016);

    this.cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 900);
    this.rig = new CameraRig(canvas);
    this.landerMesh = createLanderMesh();
    this.scene.add(this.landerMesh);
    this.scene.add(this.particles.points);
    this.scene.add(this.debris.group);

    window.addEventListener("resize", () => this.resize());
    this.overlay.addEventListener("click", (e) => this.onOverlayClick(e));
    this.showMenu();
    this.bootPreview();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private resize(): void {
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  private bootPreview(): void {
    this.setupLevel(LEVELS[0], true);
    this.lander.throttle = 0.15;
    this.syncMesh();
    this.rig.mode = "orbit";
    this.rig.orbitDist = 36;
    this.rig.update(this.cam, this.lander, 1);
    this.renderer.render(this.scene, this.cam);
  }

  private showMenu(): void {
    this.phase = "menu";
    this.paused = false;
    this.hudEl.classList.add("hidden");
    this.touchEl.classList.add("hidden");
    this.overlay.classList.remove("play");
    this.overlay.innerHTML = startScreen(loadBests());
  }

  private onOverlayClick(e: Event): void {
    const btn = (e.target as HTMLElement).closest("button");
    if (!btn) return;
    const act = btn.dataset.action;
    this.audio.startEngine();
    if (act === "play") this.begin(1);
    if (act === "retry") this.begin(this.level.id);
    if (act === "next") this.begin(Math.min(this.level.id + 1, LEVELS.length));
    if (act === "menu") this.showMenu();
  }

  private begin(id: number): void {
    this.setupLevel(levelById(id), false);
    this.phase = "play";
    this.paused = false;
    this.elapsed = 0;
    this.lastScore = 0;
    this.overlay.classList.add("play");
    this.hudEl.classList.remove("hidden");
    this.touchEl.classList.remove("hidden");
    this.rig.mode = "chase";
    this.audio.startEngine();
  }

  private setupLevel(level: LevelDef, preview: boolean): void {
    this.level = level;
    this.terrain = createTerrain(level.terrain);
    this.fuelStart = level.fuel;
    this.lander = createLander({
      position: { ...level.start },
      velocity: { ...level.startVelocity },
      yaw: level.startYaw,
      fuel: level.fuel,
    });
    if (this.worldRoot) this.scene.remove(this.worldRoot);
    const world = createWorld(this.terrain);
    this.worldRoot = world.group;
    this.scene.add(world.group);
    this.debris.clear();
    this.landerMesh.visible = true;
    if (!preview) {
      const ground = this.terrain.heightAt(this.lander.position.x, this.lander.position.z);
      if (this.lander.position.y < ground + LANDER_LEG_HEIGHT + 20) {
        this.lander.position.y = ground + 80;
      }
    }
  }

  private frame(): void {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.acc += dt;
    let steps = 0;
    while (this.acc >= FIXED_DT && steps < MAX_STEPS) {
      this.step(FIXED_DT);
      this.acc -= FIXED_DT;
      steps++;
    }
    this.syncMesh();
    this.particles.update(dt);
    this.debris.update(dt, (x, z) => this.terrain.heightAt(x, z));
    this.rig.update(this.cam, this.lander, dt);
    if (this.worldRoot) {
      this.worldRoot.traverse((o) => {
        const l = o as THREE.PointLight;
        if (l.isPointLight) l.intensity = 0.35 + Math.sin(performance.now() / 250 + l.position.x) * 0.25;
      });
    }
    this.renderer.render(this.scene, this.cam);
    if (this.phase === "play") {
      renderHud(this.hudEl, this.lander, this.terrain, this.level, this.lastScore, this.rig.mode, this.paused);
    }
  }

  private step(dt: number): void {
    const cmd = this.input.sample(this.lander.throttle, dt);
    if (cmd.mute) this.audio.toggleMute();
    if (this.phase !== "play") return;
    if (cmd.camera) this.rig.cycle();
    if (cmd.pause) this.paused = !this.paused;
    if (cmd.restart) {
      this.begin(this.level.id);
      return;
    }
    if (this.paused) {
      this.audio.setEngine(0, 0);
      return;
    }

    this.lander = integrate(this.lander, cmd, dt);
    this.elapsed += dt;

    const alt = radarAltitude(this.lander, this.terrain);
    const near = Math.max(0, 1 - alt / 18);
    this.audio.setEngine(this.lander.throttle, near);

    const flame = this.landerMesh.userData.flame as THREE.Mesh;
    flame.visible = this.lander.throttle > 0.02;
    flame.scale.set(0.7 + this.lander.throttle, 0.6 + this.lander.throttle * 1.4, 0.7 + this.lander.throttle);
    const mat = flame.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.35 + this.lander.throttle * 0.6;

    const rcs = this.landerMesh.userData.rcsFlames as THREE.Mesh[];
    rcs.forEach((m, i) => {
      m.visible =
        (this.lander.rcsPitch && i % 2 === 0) ||
        (this.lander.rcsRoll && i % 2 === 1) ||
        this.lander.rcsYaw;
    });
    this.puffTimer -= dt;
    if ((this.lander.rcsPitch || this.lander.rcsRoll || this.lander.rcsYaw) && this.puffTimer <= 0) {
      this.audio.puff();
      this.puffTimer = 0.12;
    }

    if (this.lander.throttle > 0.05) {
      const origin = new THREE.Vector3(
        this.lander.position.x,
        this.lander.position.y - 1.4,
        this.lander.position.z,
      );
      this.particles.spawn(
        origin,
        new THREE.Vector3(0, -8 * this.lander.throttle, 0),
        new THREE.Color(0xffaa55),
        Math.ceil(this.lander.throttle * 4),
        0.35,
        1.2,
      );
      if (alt < 14) {
        const g = this.terrain.heightAt(this.lander.position.x, this.lander.position.z);
        this.particles.spawn(
          new THREE.Vector3(this.lander.position.x, g + 0.4, this.lander.position.z),
          new THREE.Vector3(0, 2, 0),
          new THREE.Color(0xc4b49a),
          Math.ceil((1 - alt / 14) * this.lander.throttle * 6),
          0.8,
          3,
        );
      }
    }

    if (isContact(alt)) {
      this.finish();
    }
  }

  private finish(): void {
    const ground = this.terrain.heightAt(this.lander.position.x, this.lander.position.z);
    this.lander.position.y = ground + LANDER_LEG_HEIGHT;
    const touch = classifyTouch(this.lander, this.terrain);
    const scored = scoreLanding({
      fuel: this.lander.fuel,
      fuelStart: this.fuelStart,
      touch,
      elapsed: this.elapsed,
      level: this.level.id,
    });
    this.lastScore = scored.total;
    const bests = saveBest(this.level.id, scored.total);
    const best = bests[String(this.level.id)] ?? scored.total;
    this.phase = "ended";
    this.hudEl.classList.add("hidden");
    this.audio.setEngine(0, 0);
    this.audio.stopEngine();

    if (touch.kind === "crashed") {
      this.landerMesh.visible = false;
      this.debris.explode(
        new THREE.Vector3(this.lander.position.x, this.lander.position.y + 1, this.lander.position.z),
      );
      this.particles.explode(
        new THREE.Vector3(this.lander.position.x, this.lander.position.y + 1.2, this.lander.position.z),
      );
      this.audio.crash();
    } else {
      this.lander.velocity = { x: 0, y: 0, z: 0 };
      this.lander.angVel = { x: 0, y: 0, z: 0 };
      this.audio.land();
    }

    this.overlay.classList.remove("play");
    this.overlay.innerHTML = endScreen(
      touch.kind === "crashed" ? "crashed" : "landed",
      touch,
      scored.parts,
      scored.total,
      best,
      this.level,
      this.level.id < LEVELS.length,
    );
  }

  private syncMesh(): void {
    this.landerMesh.position.set(this.lander.position.x, this.lander.position.y, this.lander.position.z);
    this.landerMesh.rotation.set(this.lander.pitch, this.lander.yaw, this.lander.roll, "YXZ");
  }
}
