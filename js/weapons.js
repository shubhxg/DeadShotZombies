import { pistol as PISTOL_SVG, rifle as RIFLE_SVG, shotgun as SHOTGUN_SVG } from './gun-art.js';
import * as THREE from './three.js';
import { snd } from './audio.js';
import { DUST, SPARK, _a, _n, bulletHole, emit, tracer } from './effects.js';
import { camera, muzzle } from './engine.js';
import { aim, die, game, view } from './game.js';
import { drawSplat, hud, msg } from './hud.js';
import { S } from './state.js';
import { $, R, clamp } from './utils.js';
import { ground, statics } from './world.js';
import { zombies } from './zombies.js';

const GUNS = [
  { id: 'pistol', name: 'Pistol', mag: 8, res0: 34, dmg: 40, rate: .2, auto: false, reload: 1.2, spread: .004, pellets: 1, kick: .018, buy: [10, 16], refill: 10, owned: true,
    svg: PISTOL_SVG },
  { id: 'rifle', name: 'Assault rifle', mag: 30, res0: 90, dmg: 27, rate: .095, auto: true, reload: 1.8, spread: .011, pellets: 1, kick: .011, buy: [20, 60], refill: 20, owned: true,
    svg: RIFLE_SVG },
  { id: 'shotgun', name: 'Pump shotgun', mag: 6, res0: 18, dmg: 19, rate: .72, auto: false, reload: 2.3, spread: .055, pellets: 9, kick: .045, buy: [20, 12], refill: 10, owned: false,
    svg: SHOTGUN_SVG }
];

const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
const gun = () => GUNS[game.gun];
function canShoot() { return game.state === 'fight' || game.state === 'intro' || game.state === 'cleared' || game.state === 'travel'; }
function fire() {
  if (!canShoot() || S.paused) return;
  const g = gun();
  if (S.reloadT > 0 || S.drawT > 0 || S.fireCd > 0) return;
  if (g.ammo <= 0) {
    snd.click(); S.fireCd = .25;
    if (g.res > 0) startReload(); else msg(game.cash >= g.buy[0] ? 'Out of ammo! Buy ammo or switch guns' : 'Out of ammo! Switch guns', 2);
    return;
  }
  g.ammo--; S.fireCd = g.rate; game.shots++; S.cp.shots++;
  snd.shot(g.id);
  muzzle.intensity = 2.6; _a.set(.25, -.2, -.7); camera.localToWorld(_a); muzzle.position.copy(_a);
  view.recoil += g.kick; view.shake = Math.max(view.shake, g.id === 'shotgun' ? .25 : .08);
  const xh = $('xh'); xh.classList.add('kick'); setTimeout(() => xh.classList.remove('kick'), 70);
  const W = innerWidth, H = innerHeight;
  const targets = statics.slice();
  for (const z of zombies) if (z.alive) for (const m of z.meshes) if (m.visible) targets.push(m);
  let hitAny = false;
  for (let p = 0; p < g.pellets; p++) {
    ndc.set(aim.x / W * 2 - 1 + R(-g.spread, g.spread), -(aim.y / H * 2 - 1) + R(-g.spread, g.spread) * W / H);
    ray.setFromCamera(ndc, camera); ray.far = 140;
    const h = ray.intersectObjects(targets, false)[0];
    if (!h) { tracer(ray.ray.at(80, new THREE.Vector3())); continue; }
    tracer(h.point);
    const z = h.object.userData.z;
    if (z && z.alive) {
      hitAny = true;
      const part = h.object.userData.part, head = part === 'head';
      const fall = g.id === 'shotgun' ? clamp(1.4 - h.distance / 18, .35, 1.2) : 1;
      z.damage(g.dmg * fall * (head ? 3 : part === 'limb' ? .7 : 1), h, head, ray.ray.direction);
    } else {
      const n = h.face ? _n.copy(h.face.normal).transformDirection(h.object.matrixWorld) : _n.set(0, 1, 0);
      emit(h.point, n, 6, .5, 2, h.object === ground ? DUST : SPARK, .35);
      if (p < 3) bulletHole(h);
    }
  }
  if (hitAny) { game.hits++; S.cp.hits++; const hm = $('hm'); hm.classList.remove('show'); void hm.getBBox; requestAnimationFrame(() => hm.classList.add('show')); }
  if (g.ammo === 0 && g.res > 0) S.autoReloadT = .25;
  hud();
}
function startReload() {
  const g = gun();
  if (S.reloadT > 0 || g.ammo >= g.mag || g.res <= 0 || !canShoot()) return;
  S.reloadT = g.reload; snd.reload(g.reload); $('rl').classList.add('on');
}
function finishReload() {
  const g = gun(); const n = Math.min(g.mag - g.ammo, g.res); g.ammo += n; g.res -= n;
  $('rl').classList.remove('on'); hud();
}
function swapGun(to) {
  if (!canShoot()) return;
  const owned = GUNS.map((g, i) => g.owned ? i : -1).filter(i => i >= 0);
  if (to == null) to = owned[(owned.indexOf(game.gun) + 1) % owned.length];
  else if (to === -1) to = owned[(owned.indexOf(game.gun) - 1 + owned.length) % owned.length];
  if (!GUNS[to] || !GUNS[to].owned || to === game.gun) return;
  game.gun = to; S.reloadT = 0; S.drawT = .35; $('rl').classList.remove('on'); snd.click(.5);
  hud();
}
function buyAmmo() {
  const g = gun();
  if (game.cash < g.buy[0]) { msg('Not enough cash', 1.2); return; }
  game.cash -= g.buy[0]; g.res += g.buy[1]; snd.buy(); msg(`+${g.buy[1]} ${g.name.toLowerCase()} rounds`, 1.2);
  if (g.ammo === 0) S.autoReloadT = .1;
  hud();
}
// every cleared wave tops up each gun you own (at least 10 rounds)
function waveRefill() {
  const got = [];
  for (const g of GUNS) if (g.owned) { g.res += g.refill; got.push(`+${g.refill} ${g.name.toLowerCase()}`); }
  msg('Wave cleared! ' + got.join(', '), 2.4); snd.buy();
  if (gun().ammo === 0) S.autoReloadT = .2;
  hud();
}
function hurt(d) {
  if (game.state !== 'fight') return;
  game.hp = Math.max(0, game.hp - d); S.cp.dmg += d;
  S.dmgFlash = Math.min(1, S.dmgFlash + .6); view.shake = .5; view.roll = R(-.08, .08);
  drawSplat(d); snd.hurt(); hud();
  if (game.hp <= 0) die();
}

export { waveRefill, GUNS, ray, ndc, gun, canShoot, fire, startReload, finishReload, swapGun, buyAmmo, hurt };
