// Entry point: handles window resizing and runs the main game loop.

import './world.js';
import './input.js';
import { setTension } from './music.js';
import * as THREE from './three.js';
import { tracers, updateParticles } from './effects.js';
import { camera, muzzle, renderer, scene, sun } from './engine.js';
import {
  CHECKPOINTS,
  EYE_HEIGHT,
  aim,
  clearCheckpoint,
  enterCheckpoint,
  game,
  player,
  spawnNextZombie,
  startStage,
  startWave,
  view,
  finishStage,
  DIFFICULTIES,
} from './game.js';
import { showBanner, updateHud, bloodContext, showScreens, bloodCanvas } from './hud.js';
import { shared } from './state.js';
import { byId, randomBetween, clamp, lerp } from './utils.js';
import {
  waveRefill,
  GUNS,
  canShoot,
  finishReload,
  fire,
  currentGun,
  aimNdc,
  raycaster,
  startReload,
} from './weapons.js';
import { sky } from './world.js';
import { Zombie, zombies } from './zombies.js';

function resize() {
  const W = innerWidth,
    H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = W / H < 1 ? 78 : 62;
  camera.updateProjectionMatrix();
  bloodCanvas.width = Math.min(W, 1280);
  bloodCanvas.height = Math.round((bloodCanvas.width * H) / W);
  aim.x = clamp(aim.x, 0, W);
  aim.y = clamp(aim.y, 0, H);
}
addEventListener('resize', resize);
resize();

/* ---------- main loop ---------- */
let lastFrameTime = performance.now();
const crosshairEl = byId('crosshair'),
  vignetteEl = byId('damage-vignette'),
  reloadArc = byId('reload-progress-arc');
let targetCheckTimer = 0;

function gameLoop(now) {
  requestAnimationFrame(gameLoop);
  let dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  if (shared.paused) {
    renderer.render(scene, camera);
    return;
  }
  game.t += dt;
  const st = game.state;

  // timers
  if (shared.fireCooldown > 0) shared.fireCooldown -= dt;
  if (shared.weaponDrawTimer > 0) shared.weaponDrawTimer -= dt;
  if (shared.autoReloadTimer > 0) {
    shared.autoReloadTimer -= dt;
    if (shared.autoReloadTimer <= 0) startReload();
  }
  if (shared.reloadTimer > 0) {
    shared.reloadTimer -= dt;
    reloadArc.style.strokeDashoffset = 289 * (shared.reloadTimer / currentGun().reload);
    if (shared.reloadTimer <= 0) {
      finishReload();
      reloadArc.style.strokeDashoffset = 289;
    }
  }
  if (shared.triggerHeld && currentGun().auto && st !== 'dead') fire();
  if (shared.bannerTimer > 0) {
    shared.bannerTimer -= dt;
    if (shared.bannerTimer <= 0) byId('banner').classList.remove('is-visible');
  }
  if (shared.toastTimer > 0) {
    shared.toastTimer -= dt;
    if (shared.toastTimer <= 0) byId('toast-message').classList.remove('is-visible');
  }

  // state machine
  if (st === 'intro') {
    shared.waveDelay -= dt;
    if (shared.waveDelay <= 0) startWave();
  } else if (st === 'fight') {
    shared.checkpointStats.t += dt;
    shared.spawnTimer -= dt;
    const alive = zombies.filter((z) => z.alive).length;
    if (shared.spawnQueue.length && shared.spawnTimer <= 0 && alive < 9) {
      spawnNextZombie();
      shared.spawnTimer =
        CHECKPOINTS[game.checkpointIndex].gap *
        DIFFICULTIES[game.difficulty].spawnGap *
        randomBetween(0.6, 1.3);
      updateHud();
    }
    if (!shared.spawnQueue.length && alive === 0) {
      game.wave++;
      waveRefill();
      if (game.wave >= CHECKPOINTS[game.checkpointIndex].waves.length) clearCheckpoint();
      else {
        game.state = 'intro';
        shared.waveDelay = 2.2;
        showBanner(`Wave ${game.wave + 1}`, 1.6);
        updateHud();
      }
    }
  } else if (st === 'cleared') {
    if (shared.railTravel) {
      shared.railTravel.wait -= dt;
      if (shared.railTravel.wait <= 0) {
        game.state = 'travel';
        showBanner('', 0);
        byId('banner').classList.remove('is-visible');
      }
    } else {
      shared.waveDelay -= dt;
      if (shared.waveDelay <= 0) finishStage();
    }
  } else if (st === 'travel') {
    shared.railTravel.t += (dt * 6.5) / shared.railTravel.len;
    const u = Math.min(1, shared.railTravel.t);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    const p = shared.railTravel.curve.getPointAt(e);
    const ahead = shared.railTravel.curve.getPointAt(Math.min(1, e + 0.02));
    player.copy(p);
    const dir = Math.atan2(-(ahead.x - p.x), -(ahead.z - p.z));
    view.base = lerp(view.base, u < 0.95 ? dir + Math.sin(u * Math.PI * 2) * 0.25 : 0, dt * 2);
    if (u >= 1) {
      view.base = 0;
      enterCheckpoint(game.checkpointIndex + 1);
    }
  } else if (st === 'dead') {
    shared.deathTimer += dt;
    if (shared.deathTimer > 1.6 && !byId('death-screen').classList.contains('is-visible'))
      showScreens('death-screen');
  }

  setTension(st === 'fight');
  // zombies
  for (const z of zombies) z.update(dt);
  for (let i = zombies.length - 1; i >= 0; i--)
    if (zombies[i].state === 'gone') zombies.splice(i, 1);

  // camera
  const W = innerWidth,
    H = innerHeight;
  const nx = (aim.x / W) * 2 - 1,
    ny = (aim.y / H) * 2 - 1;
  const walking = st === 'travel';
  if (st === 'dead') {
    const k = Math.min(1, shared.deathTimer / 1.1);
    camera.position.set(player.x, lerp(EYE_HEIGHT, 0.5, k * k), player.z + k * 1.9);
    view.pitch = lerp(view.pitch, 0.55, dt * 2.5);
    view.roll = lerp(view.roll, 0.35, dt * 2);
  } else {
    const ty = view.base - nx * (st === 'menu' ? 0 : 0.7),
      tp = -ny * 0.3 + 0.03;
    view.yaw = lerp(view.yaw, ty, Math.min(1, dt * 4.5));
    view.pitch = lerp(view.pitch, tp, Math.min(1, dt * 4.5));
    view.roll = lerp(view.roll, 0, dt * 4);
    const bob = walking ? Math.sin(game.t * 9) * 0.045 : Math.sin(game.t * 1.6) * 0.008;
    camera.position.set(
      player.x + (walking ? Math.cos(game.t * 4.5) * 0.03 : 0),
      EYE_HEIGHT + bob,
      player.z,
    );
  }
  if (st === 'menu') {
    view.yaw = Math.sin(game.t * 0.12) * 0.6;
    view.pitch = 0.06;
    camera.position.set(0, 2.4, 4);
  }
  view.recoil = lerp(view.recoil, 0, Math.min(1, dt * 10));
  view.shake = Math.max(0, view.shake - dt * 2);
  const sh = view.shake * 0.03;
  camera.rotation.set(
    view.pitch + view.recoil + randomBetween(-sh, sh),
    view.yaw + randomBetween(-sh, sh),
    view.roll,
  );
  sky.position.copy(camera.position);
  sun.position.set(player.x + 25, 45, player.z + 15);
  sun.target.position.set(player.x, 0, player.z - 18);
  muzzle.intensity = Math.max(0, muzzle.intensity - dt * 40);
  for (const t of tracers)
    if (t.t > 0) {
      t.t -= dt;
      t.l.material.opacity = Math.max(0, t.t / 0.06) * 0.8;
    }
  updateParticles(dt);

  // HUD fx
  crosshairEl.style.transform = `translate(${aim.x}px,${aim.y}px)`;
  crosshairEl.style.display = canShoot() ? '' : 'none';
  targetCheckTimer -= dt;
  if (targetCheckTimer <= 0 && st === 'fight') {
    targetCheckTimer = 0.1;
    aimNdc.set(nx, -ny);
    raycaster.setFromCamera(aimNdc, camera);
    const tg = [];
    for (const z of zombies) if (z.alive) tg.push(...z.meshes);
    crosshairEl.classList.toggle(
      'is-on-target',
      tg.length > 0 && raycaster.intersectObjects(tg, false).length > 0,
    );
  }
  shared.damageFlash = Math.max(0, shared.damageFlash - dt * 1.4);
  const low = canShoot() && game.hp <= 30 ? 0.35 + Math.sin(game.t * 6) * 0.15 : 0;
  vignetteEl.style.opacity = st === 'dead' ? 1 : Math.min(1, shared.damageFlash + low);
  if (shared.screenBloodAlpha > 0) {
    shared.screenBloodAlpha -= dt * 0.45;
    bloodCanvas.style.opacity = Math.max(0, shared.screenBloodAlpha);
    if (shared.screenBloodAlpha <= 0)
      bloodContext.clearRect(0, 0, bloodCanvas.width, bloodCanvas.height);
  }
  if (Math.random() < 0.1 && st === 'fight') updateHud();

  renderer.render(scene, camera);
}
byId('loading-screen').remove();
requestAnimationFrame(gameLoop);
window.__dd = { THREE, Zombie, game, zombies, GUNS, aim, fire, camera, startStage, shared };
