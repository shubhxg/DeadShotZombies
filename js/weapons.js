// Guns: shooting, reloading, switching, buying ammo, wave refills and player damage.

import { pistol as PISTOL_SVG, rifle as RIFLE_SVG, shotgun as SHOTGUN_SVG } from './gun-art.js';
import * as THREE from './three.js';
import { sounds } from './audio.js';
import {
  DUST,
  SPARK,
  tmpVector,
  tmpNormal,
  bulletHole,
  emitParticles,
  drawTracer,
} from './effects.js';
import { camera, muzzle } from './engine.js';
import { aim, killPlayer, game, view } from './game.js';
import { paintScreenBlood, updateHud, showToast } from './hud.js';
import { shared } from './state.js';
import { byId, randomBetween, clamp } from './utils.js';
import { ground, shootableStatics } from './world.js';
import { zombies } from './zombies.js';

/**
 * Weapon definitions. Fields:
 * - mag: magazine size; res0: reserve rounds at the start of the stage
 * - dmg: damage per pellet (x3 for headshots, x0.7 for arms and legs)
 * - rate: seconds between shots; auto: keep firing while the trigger is held
 * - reload: reload time in seconds; spread: aim randomness; pellets: rays per shot
 * - kick: recoil added to the camera; buy: [price, rounds] for Buy Ammo
 * - refill: reserve rounds added after every cleared wave; owned: available to the player
 * At runtime each gun also gets ammo (rounds in the magazine) and res (reserve rounds).
 */
const GUNS = [
  {
    id: 'pistol',
    name: 'Pistol',
    mag: 8,
    res0: 34,
    dmg: 40,
    rate: 0.2,
    auto: false,
    reload: 1.2,
    spread: 0.004,
    pellets: 1,
    kick: 0.018,
    buy: [10, 16],
    refill: 10,
    owned: true,
    svg: PISTOL_SVG,
  },
  {
    id: 'rifle',
    name: 'Assault rifle',
    mag: 30,
    res0: 90,
    dmg: 27,
    rate: 0.095,
    auto: true,
    reload: 1.8,
    spread: 0.011,
    pellets: 1,
    kick: 0.011,
    buy: [20, 60],
    refill: 20,
    owned: true,
    svg: RIFLE_SVG,
  },
  {
    id: 'shotgun',
    name: 'Pump shotgun',
    mag: 6,
    res0: 18,
    dmg: 19,
    rate: 0.72,
    auto: false,
    reload: 2.3,
    spread: 0.055,
    pellets: 9,
    kick: 0.045,
    buy: [20, 12],
    refill: 10,
    owned: false,
    svg: SHOTGUN_SVG,
  },
];

const raycaster = new THREE.Raycaster();
const aimNdc = new THREE.Vector2();

/**
 * The gun the player is holding.
 * @returns {object} entry from GUNS
 */
const currentGun = () => GUNS[game.gun];

/**
 * Whether the player may shoot right now (not in a menu or dead).
 * @returns {boolean}
 */

function canShoot() {
  return (
    game.state === 'fight' ||
    game.state === 'intro' ||
    game.state === 'cleared' ||
    game.state === 'travel'
  );
}

/**
 * Fires the current gun at the crosshair: handles ammo, recoil, sound, hits and auto reload.
 */

function fire() {
  if (!canShoot() || shared.paused) return;
  const g = currentGun();
  if (shared.reloadTimer > 0 || shared.weaponDrawTimer > 0 || shared.fireCooldown > 0) return;
  if (g.ammo <= 0) {
    sounds.click();
    shared.fireCooldown = 0.25;
    if (g.res > 0) startReload();
    else
      showToast(
        game.cash >= g.buy[0] ? 'Out of ammo! Buy ammo or switch guns' : 'Out of ammo! Switch guns',
        2,
      );
    return;
  }
  g.ammo--;
  shared.fireCooldown = g.rate;
  game.shots++;
  shared.checkpointStats.shots++;
  sounds.shot(g.id);
  muzzle.intensity = 2.6;
  tmpVector.set(0.25, -0.2, -0.7);
  camera.localToWorld(tmpVector);
  muzzle.position.copy(tmpVector);
  view.recoil += g.kick;
  view.shake = Math.max(view.shake, g.id === 'shotgun' ? 0.25 : 0.08);
  const xh = byId('crosshair');
  xh.classList.add('is-kicking');
  setTimeout(() => xh.classList.remove('is-kicking'), 70);
  const W = innerWidth,
    H = innerHeight;
  const targets = shootableStatics.slice();
  for (const z of zombies) if (z.alive) for (const m of z.meshes) if (m.visible) targets.push(m);
  let hitAny = false;
  for (let p = 0; p < g.pellets; p++) {
    aimNdc.set(
      (aim.x / W) * 2 - 1 + randomBetween(-g.spread, g.spread),
      -((aim.y / H) * 2 - 1) + (randomBetween(-g.spread, g.spread) * W) / H,
    );
    raycaster.setFromCamera(aimNdc, camera);
    raycaster.far = 140;
    const h = raycaster.intersectObjects(targets, false)[0];
    if (!h) {
      drawTracer(raycaster.ray.at(80, new THREE.Vector3()));
      continue;
    }
    drawTracer(h.point);
    const z = h.object.userData.z;
    if (z && z.alive) {
      hitAny = true;
      const part = h.object.userData.part,
        head = part === 'head';
      const fall = g.id === 'shotgun' ? clamp(1.4 - h.distance / 18, 0.35, 1.2) : 1;
      z.damage(
        g.dmg * fall * (head ? 3 : part === 'limb' ? 0.7 : 1),
        h,
        head,
        raycaster.ray.direction,
      );
    } else {
      const n = h.face
        ? tmpNormal.copy(h.face.normal).transformDirection(h.object.matrixWorld)
        : tmpNormal.set(0, 1, 0);
      emitParticles(h.point, n, 6, 0.5, 2, h.object === ground ? DUST : SPARK, 0.35);
      if (p < 3) bulletHole(h);
    }
  }
  if (hitAny) {
    game.hits++;
    shared.checkpointStats.hits++;
    const hm = byId('hit-marker');
    hm.classList.remove('is-showing');
    void hm.getBBox;
    requestAnimationFrame(() => hm.classList.add('is-showing'));
  }
  if (g.ammo === 0 && g.res > 0) shared.autoReloadTimer = 0.25;
  updateHud();
}

/**
 * Starts reloading the current gun if it is not full and has reserve ammo.
 */

function startReload() {
  const g = currentGun();
  if (shared.reloadTimer > 0 || g.ammo >= g.mag || g.res <= 0 || !canShoot()) return;
  shared.reloadTimer = g.reload;
  sounds.reload(g.reload);
  byId('reload-label').classList.add('is-visible');
}

/**
 * Moves rounds from reserve into the magazine when the reload timer ends.
 */

function finishReload() {
  const g = currentGun();
  const n = Math.min(g.mag - g.ammo, g.res);
  g.ammo += n;
  g.res -= n;
  byId('reload-label').classList.remove('is-visible');
  updateHud();
}

/**
 * Switches weapon.
 * @param {number|null} [targetIndex] index in GUNS; null for next, -1 for previous
 */

function swapGun(targetIndex) {
  if (!canShoot()) return;
  const owned = GUNS.map((g, i) => (g.owned ? i : -1)).filter((i) => i >= 0);
  if (targetIndex == null) targetIndex = owned[(owned.indexOf(game.gun) + 1) % owned.length];
  else if (targetIndex === -1)
    targetIndex = owned[(owned.indexOf(game.gun) - 1 + owned.length) % owned.length];
  if (!GUNS[targetIndex] || !GUNS[targetIndex].owned || targetIndex === game.gun) return;
  game.gun = targetIndex;
  shared.reloadTimer = 0;
  shared.weaponDrawTimer = 0.35;
  byId('reload-label').classList.remove('is-visible');
  sounds.click(0.5);
  updateHud();
}

/**
 * Spends cash on reserve ammo for the current gun.
 */

function buyAmmo() {
  const g = currentGun();
  if (game.cash < g.buy[0]) {
    showToast('Not enough cash', 1.2);
    return;
  }
  game.cash -= g.buy[0];
  g.res += g.buy[1];
  sounds.buy();
  showToast(`+${g.buy[1]} ${g.name.toLowerCase()} rounds`, 1.2);
  if (g.ammo === 0) shared.autoReloadTimer = 0.1;
  updateHud();
}
// every cleared wave tops up each gun you own (at least 10 rounds)

/**
 * Adds reserve ammo to every owned gun after a wave is cleared (at least 10 rounds each).
 */

function waveRefill() {
  const got = [];
  for (const g of GUNS)
    if (g.owned) {
      g.res += g.refill;
      got.push(`+${g.refill} ${g.name.toLowerCase()}`);
    }
  showToast('Wave cleared! ' + got.join(', '), 2.4);
  sounds.buy();
  if (currentGun().ammo === 0) shared.autoReloadTimer = 0.2;
  updateHud();
}

/**
 * Hurts the player: blood on screen, red vignette, shake, and death at 0 health.
 * @param {number} amount health to remove
 */

function damagePlayer(amount) {
  if (game.state !== 'fight') return;
  game.hp = Math.max(0, game.hp - amount);
  shared.checkpointStats.dmg += amount;
  shared.damageFlash = Math.min(1, shared.damageFlash + 0.6);
  view.shake = 0.5;
  view.roll = randomBetween(-0.08, 0.08);
  paintScreenBlood(amount);
  sounds.hurt();
  updateHud();
  if (game.hp <= 0) killPlayer();
}

export {
  waveRefill,
  GUNS,
  raycaster,
  aimNdc,
  currentGun,
  canShoot,
  fire,
  startReload,
  finishReload,
  swapGun,
  buyAmmo,
  damagePlayer,
};
