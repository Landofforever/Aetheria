import * as THREE from 'three';

// The player can walk inside this radius. The rest is scenery and water.
export const WORLD_RADIUS = 86;
export const WATER_LEVEL = -2.4;

// Height of the ground at any point. The center plaza is flat.
export function heightAt(x, z) {
  const d = Math.hypot(x, z);
  const hills =
    Math.sin(x * 0.07) * Math.cos(z * 0.06) * 1.3 +
    Math.sin((x + z) * 0.04) * 0.9 +
    0.4;
  const blend = THREE.MathUtils.smoothstep(d, 12, 40);
  return hills * blend;
}

function makeGrassTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3d6b45';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i += 1) {
    const g = 90 + Math.floor(Math.random() * 60);
    const r = 35 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgba(${r}, ${g}, ${50 + Math.floor(Math.random() * 30)}, 0.55)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(30, 30);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSky() {
  const geo = new THREE.SphereGeometry(520, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0e1c4f) },
      horizonColor: { value: new THREE.Color(0xf6a57f) },
      bottomColor: { value: new THREE.Color(0x2a2540) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorldPosition = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col = mix(bottomColor, horizonColor, smoothstep(-0.25, 0.02, h));
        col = mix(col, topColor, smoothstep(0.02, 0.62, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.frustumCulled = false;
  return sky;
}

function createTree(scale, variant) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3f2b, roughness: 0.95, flatShading: true });
  const leafColors = [0x2f6b3d, 0x3a7d46, 0x28593a, 0x4b7f3f];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColors[variant % leafColors.length],
    roughness: 0.9,
    flatShading: true,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.9, 6), trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const tiers = [
    { r: 1.55, h: 2.1, y: 2.5 },
    { r: 1.2, h: 1.8, y: 3.6 },
    { r: 0.8, h: 1.5, y: 4.6 },
  ];
  for (const tier of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), leafMat);
    cone.position.y = tier.y;
    cone.castShadow = true;
    group.add(cone);
  }
  group.scale.setScalar(scale);
  return group;
}

function createRock(scale, seed) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x7b8291, roughness: 0.95, flatShading: true });
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mat);
  rock.scale.set(scale * (0.9 + (seed % 5) * 0.08), scale * 0.72, scale * (0.85 + (seed % 3) * 0.12));
  rock.rotation.set(seed * 0.7, seed * 1.3, seed * 0.4);
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

function createCrystalCluster(scale) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x2b4f6e,
    emissive: 0x49c8ff,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.1,
    flatShading: true,
  });
  const shards = [
    { x: 0, z: 0, h: 2.2, s: 0.55, tilt: 0.0 },
    { x: 0.55, z: 0.2, h: 1.4, s: 0.38, tilt: 0.35 },
    { x: -0.45, z: 0.35, h: 1.1, s: 0.32, tilt: -0.4 },
    { x: 0.1, z: -0.5, h: 0.9, s: 0.28, tilt: 0.2 },
  ];
  for (const s of shards) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(s.s, 0), mat);
    mesh.scale.y = s.h / s.s / 1.6;
    mesh.position.set(s.x, s.h * 0.42, s.z);
    mesh.rotation.z = s.tilt;
    mesh.castShadow = true;
    group.add(mesh);
  }
  group.scale.setScalar(scale);
  return group;
}

function createLantern() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9, flatShading: true });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.9, 6), postMat);
  post.position.y = 1.45;
  post.castShadow = true;
  group.add(post);

  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xffd9a0,
    emissive: 0xff9b4a,
    emissiveIntensity: 2.2,
    roughness: 0.4,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), orbMat);
  orb.position.y = 3.0;
  group.add(orb);

  const light = new THREE.PointLight(0xffa860, 22, 16, 2);
  light.position.y = 3.0;
  group.add(light);
  return group;
}

export function buildWorld(scene) {
  const props = new THREE.Group();
  scene.add(props);

  scene.fog = new THREE.FogExp2(0xdb9f8a, 0.0052);
  scene.add(makeSky());

  // Sun and ambient light.
  const hemi = new THREE.HemisphereLight(0x9fb6ff, 0x46543a, 1.0);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffd6b0, 2.3);
  sun.position.set(58, 52, -38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 190;
  sun.shadow.camera.left = -62;
  sun.shadow.camera.right = 62;
  sun.shadow.camera.top = 62;
  sun.shadow.camera.bottom = -62;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x7fa8ff, 0.45);
  rim.position.set(-40, 24, 50);
  scene.add(rim);

  // Sun disc on the horizon.
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(13, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe8c8, fog: false })
  );
  sunDisc.position.copy(sun.position).normalize().multiplyScalar(470);
  scene.add(sunDisc);

  // Terrain.
  const terrainGeo = new THREE.PlaneGeometry(280, 280, 110, 110);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1, metalness: 0 })
  );
  terrain.receiveShadow = true;
  props.add(terrain);

  // Water around the vale.
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(460, 64),
    new THREE.MeshStandardMaterial({
      color: 0x2b6a86,
      roughness: 0.22,
      metalness: 0.55,
      transparent: true,
      opacity: 0.95,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_LEVEL;
  props.add(water);

  const obstacles = [];
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8f9c, roughness: 0.92, flatShading: true });
  const runes = [];

  // The Aether Gate in the center of the vale.
  const gate = new THREE.Group();
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.9, 0.3, 28), stoneMat);
  plaza.position.y = 0.15;
  plaza.receiveShadow = true;
  plaza.castShadow = true;
  gate.add(plaza);

  const obeliskMat = new THREE.MeshStandardMaterial({ color: 0x5b6072, roughness: 0.7, flatShading: true });
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.78, 5.6, 4), obeliskMat);
  obelisk.position.y = 3.1;
  obelisk.rotation.y = Math.PI / 4;
  obelisk.castShadow = true;
  gate.add(obelisk);

  const gateRingMat = new THREE.MeshStandardMaterial({
    color: 0x1c3a4a,
    emissive: 0x5fd8ff,
    emissiveIntensity: 2.0,
    roughness: 0.3,
  });
  const gateRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 10, 56), gateRingMat);
  gateRing.position.y = 3.6;
  gateRing.rotation.x = Math.PI / 2.4;
  gate.add(gateRing);

  const coreLight = new THREE.PointLight(0x66dcff, 34, 22, 2);
  coreLight.position.y = 3.4;
  gate.add(coreLight);

  // Standing stones around the plaza.
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.cos(a) * 4.9;
    const sz = Math.sin(a) * 4.9;
    if (Math.abs(sx) < 1.4 && sz > 0) continue; // Leave the entrance open.
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4 + (i % 2) * 0.7, 0.65), stoneMat);
    pillar.position.set(sx, 1.25 + (i % 2) * 0.35, sz);
    pillar.rotation.y = -a;
    pillar.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.05;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    gate.add(pillar);
    if (Math.hypot(sx, sz) > 1) obstacles.push({ x: sx, z: sz, r: 0.8 });
  }
  props.add(gate);
  obstaclePush(obstacles, 0, 0, 1.05);

  // Runestones: quest targets around the vale.
  const runeSpots = [
    { x: -24, z: -16 },
    { x: 22, z: -20 },
    { x: 27, z: 13 },
  ];
  for (const spot of runeSpots) {
    const y = heightAt(spot.x, spot.z);
    const group = new THREE.Group();
    group.position.set(spot.x, y, spot.z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.05, 0.35, 9), stoneMat);
    base.position.y = 0.17;
    base.receiveShadow = true;
    base.castShadow = true;
    group.add(base);

    const slabMat = stoneMat.clone();
    slabMat.color.setHex(0x737a8c);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.0, 0.58), slabMat);
    slab.position.y = 1.68;
    slab.rotation.z = (spot.x > 0 ? 1 : -1) * 0.07;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x0f2a36,
      emissive: 0x1f5266,
      emissiveIntensity: 0.5,
      roughness: 0.35,
    });
    const runeV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.09), runeMat);
    runeV.position.set(0, 1.85, 0.31);
    group.add(runeV);
    const runeH = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.09), runeMat);
    runeH.position.set(0, 1.85, 0.31);
    group.add(runeH);

    const light = new THREE.PointLight(0x66e8ff, 0, 18, 2);
    light.position.set(0, 2.6, 1.4);
    group.add(light);

    group.lookAt(0, y, 0);
    props.add(group);
    obstacles.push({ x: spot.x, z: spot.z, r: 1.75 });
    runes.push({ x: spot.x, z: spot.z, group, runeMat, light, active: false });
  }

  // Lantern posts along the path from the spawn point to the gate.
  for (const [lx, lz] of [
    [-4.2, 11],
    [4.2, 11],
    [-4.6, 19],
    [4.6, 19],
  ]) {
    const lantern = createLantern();
    lantern.position.set(lx, heightAt(lx, lz), lz);
    props.add(lantern);
    obstacles.push({ x: lx, z: lz, r: 0.35 });
  }

  // Trees and rocks (seeded so both teammates see the same world).
  const rand = mulberry32(20261218);
  const placed = [];
  const tooCloseToLandmark = (x, z, min) => {
    if (Math.hypot(x, z) < 12) return true;
    if (Math.hypot(x, z - 14) < 9) return true; // Keep the spawn path clear.
    for (const spot of runeSpots) if (Math.hypot(x - spot.x, z - spot.z) < min + 3) return true;
    return placed.some((p) => Math.hypot(x - p.x, z - p.z) < min);
  };

  let treeCount = 0;
  let tries = 0;
  while (treeCount < 74 && tries < 900) {
    tries += 1;
    const a = rand() * Math.PI * 2;
    const d = 16 + rand() * 66;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (tooCloseToLandmark(x, z, 3.4)) continue;
    const scale = 0.8 + rand() * 0.75;
    const tree = createTree(scale, treeCount);
    tree.position.set(x, heightAt(x, z) - 0.05, z);
    tree.rotation.y = rand() * Math.PI * 2;
    props.add(tree);
    obstacles.push({ x, z, r: 0.55 * scale });
    placed.push({ x, z });
    treeCount += 1;
  }

  let rockCount = 0;
  tries = 0;
  while (rockCount < 30 && tries < 500) {
    tries += 1;
    const a = rand() * Math.PI * 2;
    const d = 13 + rand() * 68;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (tooCloseToLandmark(x, z, 2.6)) continue;
    const scale = 0.5 + rand() * 1.3;
    const rock = createRock(scale, rockCount);
    rock.position.set(x, heightAt(x, z) + scale * 0.25, z);
    props.add(rock);
    obstacles.push({ x, z, r: 0.75 * scale });
    placed.push({ x, z });
    rockCount += 1;
  }

  // Glowing crystals for visual landmarks.
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.5;
    const d = 34 + rand() * 22;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (tooCloseToLandmark(x, z, 2)) continue;
    const cluster = createCrystalCluster(0.9 + rand() * 0.7);
    cluster.position.set(x, heightAt(x, z), z);
    cluster.rotation.y = rand() * Math.PI * 2;
    props.add(cluster);
    obstacles.push({ x, z, r: 1.2 });
  }

  // Fireflies drifting over the vale.
  const flyCount = 170;
  const flyGeo = new THREE.BufferGeometry();
  const flyPos = new Float32Array(flyCount * 3);
  const flyBase = [];
  for (let i = 0; i < flyCount; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = 6 + rand() * 48;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const y = heightAt(x, z) + 0.8 + rand() * 4.5;
    flyBase.push({ x, y, z, phase: rand() * Math.PI * 2, speed: 0.4 + rand() * 0.8 });
    flyPos[i * 3] = x;
    flyPos[i * 3 + 1] = y;
    flyPos[i * 3 + 2] = z;
  }
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flies = new THREE.Points(
    flyGeo,
    new THREE.PointsMaterial({
      color: 0xdcffa0,
      size: 0.17,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  props.add(flies);

  function update(dt, time) {
    gateRing.rotation.z += dt * 0.55;
    gateRing.position.y = 3.6 + Math.sin(time * 1.4) * 0.16;
    coreLight.intensity = 30 + Math.sin(time * 2.1) * 6;

    const flyAttr = flyGeo.attributes.position;
    for (let i = 0; i < flyCount; i += 1) {
      const b = flyBase[i];
      flyAttr.setXYZ(
        i,
        b.x + Math.sin(time * b.speed + b.phase) * 1.6,
        b.y + Math.sin(time * b.speed * 1.7 + b.phase) * 0.7,
        b.z + Math.cos(time * b.speed * 0.8 + b.phase) * 1.6
      );
    }
    flyAttr.needsUpdate = true;
  }

  function activateRune(rune) {
    rune.active = true;
    rune.runeMat.emissive.setHex(0x66f0ff);
    rune.runeMat.emissiveIntensity = 2.4;
    rune.runeMat.color.setHex(0x1b4a5c);
    rune.light.intensity = 32;
  }

  return { update, obstacles, runes, activateRune };
}

function obstaclePush(obstacles, x, z, r) {
  obstacles.push({ x, z, r });
}

// Small seeded random generator so the world looks the same for everyone.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
