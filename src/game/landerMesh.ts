import * as THREE from "three";

export function createLanderMesh(): THREE.Group {
  const root = new THREE.Group();
  root.name = "lander";

  const foil = new THREE.MeshStandardMaterial({
    color: 0xd8d2c4,
    metalness: 0.55,
    roughness: 0.38,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xc9a227,
    metalness: 0.8,
    roughness: 0.28,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x2a2e34,
    metalness: 0.4,
    roughness: 0.5,
  });
  const black = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.7 });

  const descent = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.35, 1.7, 8), gold);
  descent.position.y = 1.15;
  descent.castShadow = true;
  root.add(descent);

  const oct = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.22, 8), foil);
  oct.position.y = 2.05;
  oct.castShadow = true;
  root.add(oct);

  const ascent = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 2.2), foil);
  ascent.position.y = 3.05;
  ascent.castShadow = true;
  root.add(ascent);

  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.08), dark);
  hatch.position.set(0, 3.15, 1.14);
  root.add(hatch);
  const foilPanel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.05, 0.06), gold);
  foilPanel.position.set(0, 3.0, -1.12);
  root.add(foilPanel);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x9fd4ff,
    emissive: 0x224466,
    metalness: 0.2,
    roughness: 0.15,
  });
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), windowMat);
  win.position.set(-0.45, 3.35, 1.12);
  root.add(win);
  const win2 = win.clone();
  win2.position.x = 0.45;
  root.add(win2);

  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.05, 1.4, 16, 1, true), dark);
  bell.position.y = 0.15;
  root.add(bell);
  const bellCap = new THREE.Mesh(new THREE.CircleGeometry(1.05, 16), black);
  bellCap.rotation.x = Math.PI / 2;
  bellCap.position.y = -0.55;
  root.add(bellCap);

  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), foil);
  dish.rotation.x = Math.PI;
  dish.position.set(0.9, 4.05, -0.2);
  root.add(dish);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), dark);
  pole.position.set(0.9, 3.6, -0.2);
  root.add(pole);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Group();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), foil);
    strut.rotation.z = 0.55;
    strut.position.set(1.35, 0.55, 0);
    strut.castShadow = true;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.12, 10), dark);
    pad.position.set(2.35, -0.55, 0);
    pad.castShadow = true;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), foil);
    foot.position.set(2.05, 0.05, 0);
    leg.add(strut, pad, foot);
    const rcs = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 0.35), dark);
    rcs.position.set(1.55, 2.55, 0);
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.22, 6), black);
    noz.rotation.z = Math.PI / 2;
    noz.position.set(1.78, 2.55, 0);
    leg.add(rcs, noz);
    leg.rotation.y = a;
    root.add(leg);
  }

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.8, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  flame.rotation.x = Math.PI;
  flame.position.y = -1.35;
  flame.name = "flame";
  flame.visible = false;
  root.add(flame);

  const rcsFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.35, 6),
      new THREE.MeshBasicMaterial({
        color: 0xaad4ff,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    f.position.set(Math.cos(a) * 1.95, 2.55, Math.sin(a) * 1.95);
    f.visible = false;
    f.name = "rcs";
    rcsFlames.push(f);
    root.add(f);
  }

  root.userData.flame = flame;
  root.userData.rcsFlames = rcsFlames;
  return root;
}
