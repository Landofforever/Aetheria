import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(scene, name) {
    this.group = new THREE.Group();
    this.name = name;
    this.speed = 0;
    this.facing = 0;
    this.phase = 0;
    this.velocityY = 0;
    this.jumpOffset = 0;
    this.grounded = true;

    this.buildModel();
    this.setName(name);
    scene.add(this.group);
  }

  buildModel() {
    const skin = new THREE.MeshStandardMaterial({ color: 0xf0c29a, roughness: 0.8, flatShading: true });
    const armor = new THREE.MeshStandardMaterial({ color: 0x58688a, roughness: 0.55, metalness: 0.35, flatShading: true });
    const armorDark = new THREE.MeshStandardMaterial({ color: 0x39445c, roughness: 0.65, metalness: 0.3, flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4a24a, roughness: 0.4, metalness: 0.6, flatShading: true });
    const crimson = new THREE.MeshStandardMaterial({ color: 0xb23a35, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
    const blade = new THREE.MeshStandardMaterial({ color: 0xcfd8e3, roughness: 0.25, metalness: 0.8 });

    const g = this.group;

    // Legs (pivot at the hip).
    const legGeo = new THREE.BoxGeometry(0.22, 0.72, 0.26);
    legGeo.translate(0, -0.36, 0);
    this.legL = new THREE.Group();
    this.legL.position.set(-0.16, 0.74, 0);
    const legLMesh = new THREE.Mesh(legGeo, armorDark);
    legLMesh.castShadow = true;
    this.legL.add(legLMesh);

    this.legR = new THREE.Group();
    this.legR.position.set(0.16, 0.74, 0);
    const legRMesh = new THREE.Mesh(legGeo, armorDark);
    legRMesh.castShadow = true;
    this.legR.add(legRMesh);
    g.add(this.legL, this.legR);

    // Boots.
    const bootGeo = new THREE.BoxGeometry(0.26, 0.16, 0.36);
    const bootL = new THREE.Mesh(bootGeo, new THREE.MeshStandardMaterial({ color: 0x2a2f3c, roughness: 0.8, flatShading: true }));
    bootL.position.set(0, -0.66, 0.06);
    bootL.castShadow = true;
    this.legL.add(bootL);
    const bootR = bootL.clone();
    this.legR.add(bootR);

    // Torso and belt.
    this.torso = new THREE.Group();
    this.torso.position.y = 1.06;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.34), armor);
    chest.castShadow = true;
    this.torso.add(chest);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 0.37), gold);
    belt.position.y = -0.3;
    this.torso.add(belt);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), gold);
    emblem.position.set(0, 0.08, 0.18);
    emblem.rotation.z = Math.PI / 4;
    this.torso.add(emblem);
    g.add(this.torso);

    // Shoulders, arms and hands.
    const armGeo = new THREE.BoxGeometry(0.17, 0.58, 0.2);
    armGeo.translate(0, -0.29, 0);
    this.armL = new THREE.Group();
    this.armL.position.set(-0.39, 1.33, 0);
    this.armL.add(new THREE.Mesh(armGeo, armorDark));
    this.armR = new THREE.Group();
    this.armR.position.set(0.39, 1.33, 0);
    this.armR.add(new THREE.Mesh(armGeo, armorDark));
    for (const arm of [this.armL, this.armR]) {
      arm.children[0].castShadow = true;
      arm.rotation.z = arm === this.armL ? 0.08 : -0.08;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), skin);
      hand.position.y = -0.6;
      arm.add(hand);
      g.add(arm);
    }
    const padGeo = new THREE.SphereGeometry(0.19, 10, 8);
    const padL = new THREE.Mesh(padGeo, gold);
    padL.position.set(-0.39, 1.36, 0);
    padL.scale.set(1.05, 0.75, 1.05);
    padL.castShadow = true;
    const padR = padL.clone();
    padR.position.x = 0.39;
    g.add(padL, padR);

    // Head and helmet.
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skin);
    head.position.y = 1.62;
    head.castShadow = true;
    g.add(head);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      armor
    );
    helmet.position.y = 1.64;
    helmet.rotation.x = -0.12;
    helmet.castShadow = true;
    g.add(helmet);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.3), crimson);
    crest.position.y = 1.86;
    crest.castShadow = true;
    g.add(crest);

    // Cape hanging from the shoulders.
    const capeGeo = new THREE.PlaneGeometry(0.62, 1.0);
    capeGeo.translate(0, -0.5, 0);
    this.cape = new THREE.Mesh(capeGeo, crimson);
    this.cape.position.set(0, 1.42, -0.2);
    this.cape.rotation.x = 0.18;
    this.cape.castShadow = true;
    g.add(this.cape);

    // Sword on the back.
    const sword = new THREE.Group();
    const swordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.2, 0.035), blade);
    swordBlade.position.y = 0.2;
    const swordHilt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.07), gold);
    swordHilt.position.y = -0.4;
    const swordGrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), armorDark);
    swordGrip.position.y = -0.58;
    sword.add(swordBlade, swordHilt, swordGrip);
    sword.position.set(0.12, 1.32, -0.26);
    sword.rotation.z = -0.55;
    sword.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    g.add(sword);
  }

  setName(name) {
    this.name = name;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = '700 52px "Segoe UI", Arial, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(6, 10, 22, 0.92)';
    ctx.strokeText(name, 256, 46);
    ctx.fillStyle = '#f2f7ff';
    ctx.fillText(name, 256, 46);
    ctx.font = '600 27px "Segoe UI", Arial, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(6, 10, 22, 0.92)';
    ctx.strokeText('Lv. 1  Adventurer', 256, 94);
    ctx.fillStyle = '#8fe3ff';
    ctx.fillText('Lv. 1  Adventurer', 256, 94);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    if (this.nameTag) {
      this.nameTag.material.map.dispose();
      this.nameTag.material.dispose();
      this.nameTag.material = mat;
    } else {
      this.nameTag = new THREE.Sprite(mat);
      this.nameTag.scale.set(3.4, 0.85, 1);
      this.nameTag.position.y = 2.55;
      this.group.add(this.nameTag);
    }
  }

  update(dt, input, camYaw, obstacles, heightAt, boundary, time) {
    const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
    const move = new THREE.Vector3();
    if (input.forward) move.add(forward);
    if (input.back) move.sub(forward);
    if (input.right) move.add(right);
    if (input.left) move.sub(right);

    const moving = move.lengthSq() > 0.0001;
    const targetSpeed = moving ? (input.sprint ? 9.4 : 5.6) : 0;
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 10, dt);

    const p = this.group.position;
    if (moving) {
      move.normalize();
      p.x += move.x * this.speed * dt;
      p.z += move.z * this.speed * dt;

      // Keep the player out of trees, stones and the gate.
      for (const o of obstacles) {
        const dx = p.x - o.x;
        const dz = p.z - o.z;
        const dist = Math.hypot(dx, dz);
        const minDist = o.r + 0.45;
        if (dist < minDist && dist > 0.0001) {
          p.x = o.x + (dx / dist) * minDist;
          p.z = o.z + (dz / dist) * minDist;
        }
      }

      // Soft world boundary.
      const fromCenter = Math.hypot(p.x, p.z);
      if (fromCenter > boundary) {
        p.x = (p.x / fromCenter) * boundary;
        p.z = (p.z / fromCenter) * boundary;
      }

      const targetFacing = Math.atan2(move.x, move.z);
      let diff = targetFacing - this.facing;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.facing += diff * Math.min(1, dt * 12);
    }
    this.group.rotation.y = this.facing;

    // Jump.
    if (input.jump && this.grounded) {
      this.velocityY = 8.4;
      this.grounded = false;
    }
    if (!this.grounded) {
      this.jumpOffset += this.velocityY * dt;
      this.velocityY -= 24 * dt;
      if (this.jumpOffset <= 0) {
        this.jumpOffset = 0;
        this.velocityY = 0;
        this.grounded = true;
      }
    }
    p.y = heightAt(p.x, p.z) + this.jumpOffset;

    // Walk cycle.
    const stride = Math.min(1, this.speed / 5.6);
    this.phase += dt * (2.2 + this.speed * 1.55);
    if (!this.grounded) {
      this.legL.rotation.x = THREE.MathUtils.damp(this.legL.rotation.x, -0.5, 12, dt);
      this.legR.rotation.x = THREE.MathUtils.damp(this.legR.rotation.x, 0.35, 12, dt);
      this.armL.rotation.x = THREE.MathUtils.damp(this.armL.rotation.x, -0.7, 10, dt);
      this.armR.rotation.x = THREE.MathUtils.damp(this.armR.rotation.x, 0.5, 10, dt);
    } else {
      const swing = Math.sin(this.phase) * 0.72 * stride;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.65;
      this.armR.rotation.x = swing * 0.65;
    }
    const idle = Math.sin(time * 2.0) * 0.02;
    this.torso.position.y = 1.06 + idle * (1 - stride);
    this.nameTag.position.y = 2.55 + idle + Math.abs(Math.sin(this.phase)) * 0.05 * stride;
    this.cape.rotation.x = 0.18 + stride * 0.22 + Math.sin(this.phase) * 0.06 * stride + Math.sin(time * 1.6) * 0.03;
  }
}

export { UP };
