import * as THREE from 'three';
import { buildWorld, heightAt, WORLD_RADIUS } from './game/world.js';
import { Player } from './game/player.js';
import { initUI } from './ui.js';

const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);

const world = buildWorld(scene);
const ui = initUI();
const player = new Player(scene, ui.playerName());
player.group.position.set(0, heightAt(0, 9), 9);

// ---------- Camera state ----------
let camYaw = 0;
let camPitch = 0.34;
let camDist = 9.5;
const camPos = new THREE.Vector3();
const camTarget = new THREE.Vector3();

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- Input ----------
const keys = new Set();
const input = { forward: false, back: false, left: false, right: false, sprint: false, jump: false };
let jumpQueued = false;
let started = false;
let playing = false;
let dragging = false;
let lastPointer = { x: 0, y: 0 };

const MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space',
]);

window.addEventListener('keydown', (event) => {
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (event.code === 'KeyH') {
    event.preventDefault();
    if (ui.isGuideOpen()) ui.closeGuide();
    else if (started) ui.openGuide();
    return;
  }
  if (event.code === 'Escape' && ui.isGuideOpen()) {
    ui.closeGuide();
    return;
  }
  if (MOVE_KEYS.has(event.code)) {
    if (playing) event.preventDefault();
    keys.add(event.code);
    if (event.code === 'Space' && playing) jumpQueued = true;
  }
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
});

window.addEventListener('blur', () => {
  keys.clear();
  dragging = false;
});

// Look around: drag with mouse or one finger.
canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  lastPointer = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture?.(event.pointerId);
  canvas.classList.add('grabbing');
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - lastPointer.x;
  const dy = event.clientY - lastPointer.y;
  lastPointer = { x: event.clientX, y: event.clientY };
  camYaw -= dx * 0.0052;
  camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.07, 1.15);
});
const endDrag = (event) => {
  dragging = false;
  canvas.classList.remove('grabbing');
  if (event?.pointerId !== undefined) {
    try {
      canvas.releasePointerCapture?.(event.pointerId);
    } catch {
      /* pointer capture was already released */
    }
  }
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
canvas.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault();
    camDist = THREE.MathUtils.clamp(camDist + event.deltaY * 0.011, 4.5, 18);
  },
  { passive: false }
);

// ---------- UI wiring ----------
ui.onEnter((name) => {
  started = true;
  playing = true;
  if (name !== player.name) player.setName(name);
  ui.toast(`Welcome to the Vale, ${name}. Press H for the Dev Guide.`, 'info');
});

ui.onGuideChange((open) => {
  playing = started && !open;
  keys.clear();
  dragging = false;
});

// ---------- Quest state ----------
const quest = {
  explore: false,
  runes: false,
  runeCount: 0,
  gate: false,
};
const SPAWN = new THREE.Vector3(0, 0, 9);
let gateHintShown = false;

function updateQuest() {
  ui.setQuest(quest);
}

function stepQuest() {
  const p = player.group.position;

  if (!quest.explore && Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z) > 17) {
    quest.explore = true;
    ui.toast('Objective complete: Explore the Emerald Vale', 'quest');
    updateQuest();
  }

  if (!quest.runes) {
    for (const rune of world.runes) {
      if (rune.active) continue;
      if (Math.hypot(p.x - rune.x, p.z - rune.z) < 3.4) {
        world.activateRune(rune);
        quest.runeCount += 1;
        if (quest.runeCount >= world.runes.length) {
          quest.runes = true;
          ui.toast('All runestones awake. Return to the Aether Gate.', 'quest');
        } else {
          ui.toast(`Runestone awakened (${quest.runeCount} of ${world.runes.length})`, 'quest');
        }
        updateQuest();
      }
    }
  }

  if (quest.runes && !quest.gate) {
    if (!gateHintShown && Math.hypot(p.x, p.z) < 12) {
      gateHintShown = true;
      ui.toast('Step onto the Aether Gate plaza to finish.', 'info');
    }
    if (Math.hypot(p.x, p.z) < 5.6) {
      quest.gate = true;
      ui.toast('Quest complete! You are now a Warden of the Vale.', 'quest');
      updateQuest();
    }
  }
}

// ---------- Game loop ----------
const clock = new THREE.Clock();
let elapsed = 0;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  input.forward = playing && (keys.has('KeyW') || keys.has('ArrowUp'));
  input.back = playing && (keys.has('KeyS') || keys.has('ArrowDown'));
  input.left = playing && (keys.has('KeyA') || keys.has('ArrowLeft'));
  input.right = playing && (keys.has('KeyD') || keys.has('ArrowRight'));
  input.sprint = playing && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
  input.jump = playing && jumpQueued;
  jumpQueued = false;

  player.update(dt, input, camYaw, world.obstacles, heightAt, WORLD_RADIUS, elapsed);
  world.update(dt, elapsed);

  if (playing) stepQuest();

  // Third-person camera.
  camTarget.set(player.group.position.x, player.group.position.y + 1.75, player.group.position.z);
  const cosP = Math.cos(camPitch);
  const desiredX = camTarget.x + Math.sin(camYaw) * cosP * camDist;
  const desiredY = camTarget.y + Math.sin(camPitch) * camDist;
  const desiredZ = camTarget.z + Math.cos(camYaw) * cosP * camDist;
  const minY = heightAt(desiredX, desiredZ) + 0.7;
  const focus = 1 - Math.exp(-dt * 9);

  if (camPos.lengthSq() === 0) {
    camPos.set(desiredX, Math.max(desiredY, minY), desiredZ);
  }
  camPos.x += (desiredX - camPos.x) * focus;
  camPos.z += (desiredZ - camPos.z) * focus;
  camPos.y += (Math.max(desiredY, minY) - camPos.y) * focus;

  camera.position.copy(camPos);
  camera.lookAt(camTarget);

  renderer.render(scene, camera);
}

updateQuest();
renderer.setAnimationLoop(frame);

// Expose a small debug handle for the team while learning.
window.aetheria = { scene, camera, renderer, world, player, quest };
