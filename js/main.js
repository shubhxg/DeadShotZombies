import './world.js';
import './input.js';
import { setTension } from './music.js';
import * as THREE from './three.js';
import { tracers, updParticles } from './effects.js';
import { camera, muzzle, renderer, scene, sun } from './engine.js';
import { CPS, EYE, aim, cpCleared, enterCP, game, player, spawnOne, startStage, startWave, view, winStage } from './game.js';
import { banner, hud, sg, showScreens, splatC } from './hud.js';
import { S } from './state.js';
import { $, R, clamp, lerp } from './utils.js';
import { waveRefill, GUNS, canShoot, finishReload, fire, gun, ndc, ray, startReload } from './weapons.js';
import { sky } from './world.js';
import { Zombie, zombies } from './zombies.js';

function resize() {
  const W = innerWidth, H = innerHeight;
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W / H < 1 ? 78 : 62; camera.updateProjectionMatrix();
  splatC.width = Math.min(W, 1280); splatC.height = Math.round(splatC.width * H / W);
  aim.x = clamp(aim.x, 0, W); aim.y = clamp(aim.y, 0, H);
}
addEventListener('resize', resize); resize();

/* ---------- main loop ---------- */
let last = performance.now();
const xhEl = $('xh'), vigEl = $('vig'), rarc = $('rarc');
let hoverT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.paused) { renderer.render(scene, camera); return; }
  game.t += dt;
  const st = game.state;

  // timers
  if (S.fireCd > 0) S.fireCd -= dt;
  if (S.drawT > 0) S.drawT -= dt;
  if (S.autoReloadT > 0) { S.autoReloadT -= dt; if (S.autoReloadT <= 0) startReload(); }
  if (S.reloadT > 0) { S.reloadT -= dt; rarc.style.strokeDashoffset = 289 * (S.reloadT / gun().reload); if (S.reloadT <= 0) { finishReload(); rarc.style.strokeDashoffset = 289; } }
  if (S.triggerHeld && gun().auto && st !== 'dead') fire();
  if (S.bannerT > 0) { S.bannerT -= dt; if (S.bannerT <= 0) $('banner').classList.remove('on'); }
  if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) $('msg').classList.remove('on'); }

  // state machine
  if (st === 'intro') {
    S.waveDelay -= dt; if (S.waveDelay <= 0) startWave();
  } else if (st === 'fight') {
    S.cp.t += dt;
    S.spawnT -= dt;
    const alive = zombies.filter(z => z.alive).length;
    if (S.queue.length && S.spawnT <= 0 && alive < 9) { spawnOne(); S.spawnT = CPS[game.cpi].gap * R(.6, 1.3); hud(); }
    if (!S.queue.length && alive === 0) {
      game.wave++;
      waveRefill();
      if (game.wave >= CPS[game.cpi].waves.length) cpCleared();
      else { game.state = 'intro'; S.waveDelay = 2.2; banner(`Wave ${game.wave + 1}`, 1.6); hud(); }
    }
  } else if (st === 'cleared') {
    if (S.travel) { S.travel.wait -= dt; if (S.travel.wait <= 0) { game.state = 'travel'; banner('', 0); $('banner').classList.remove('on'); } }
    else { S.waveDelay -= dt; if (S.waveDelay <= 0) winStage(); }
  } else if (st === 'travel') {
    S.travel.t += dt * 6.5 / S.travel.len;
    const u = Math.min(1, S.travel.t);
    const e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    const p = S.travel.curve.getPointAt(e);
    const ahead = S.travel.curve.getPointAt(Math.min(1, e + .02));
    player.copy(p);
    const dir = Math.atan2(-(ahead.x - p.x), -(ahead.z - p.z));
    view.base = lerp(view.base, u < .95 ? dir + Math.sin(u * Math.PI * 2) * .25 : 0, dt * 2);
    if (u >= 1) { view.base = 0; enterCP(game.cpi + 1); }
  } else if (st === 'dead') {
    S.deadT += dt;
    if (S.deadT > 1.6 && !$('dead').classList.contains('on')) showScreens('dead');
  }

  setTension(st === 'fight');
  // zombies
  for (const z of zombies) z.update(dt);
  for (let i = zombies.length - 1; i >= 0; i--) if (zombies[i].state === 'gone') zombies.splice(i, 1);

  // camera
  const W = innerWidth, H = innerHeight;
  const nx = aim.x / W * 2 - 1, ny = aim.y / H * 2 - 1;
  const walking = st === 'travel';
  if (st === 'dead') {
    const k = Math.min(1, S.deadT / 1.1);
    camera.position.set(player.x, lerp(EYE, .5, k * k), player.z + k * 1.9);
    view.pitch = lerp(view.pitch, .55, dt * 2.5); view.roll = lerp(view.roll, .35, dt * 2);
  } else {
    const ty = view.base - nx * (st === 'menu' ? 0 : .7), tp = -ny * .3 + .03;
    view.yaw = lerp(view.yaw, ty, Math.min(1, dt * 4.5)); view.pitch = lerp(view.pitch, tp, Math.min(1, dt * 4.5));
    view.roll = lerp(view.roll, 0, dt * 4);
    const bob = walking ? Math.sin(game.t * 9) * .045 : Math.sin(game.t * 1.6) * .008;
    camera.position.set(player.x + (walking ? Math.cos(game.t * 4.5) * .03 : 0), EYE + bob, player.z);
  }
  if (st === 'menu') { view.yaw = Math.sin(game.t * .12) * .6; view.pitch = .06; camera.position.set(0, 2.4, 4); }
  view.recoil = lerp(view.recoil, 0, Math.min(1, dt * 10));
  view.shake = Math.max(0, view.shake - dt * 2);
  const sh = view.shake * .03;
  camera.rotation.set(view.pitch + view.recoil + R(-sh, sh), view.yaw + R(-sh, sh), view.roll);
  sky.position.copy(camera.position);
  sun.position.set(player.x + 25, 45, player.z + 15); sun.target.position.set(player.x, 0, player.z - 18);
  muzzle.intensity = Math.max(0, muzzle.intensity - dt * 40);
  for (const t of tracers) if (t.t > 0) { t.t -= dt; t.l.material.opacity = Math.max(0, t.t / .06) * .8; }
  updParticles(dt);

  // HUD fx
  xhEl.style.transform = `translate(${aim.x}px,${aim.y}px)`;
  xhEl.style.display = canShoot() ? '' : 'none';
  hoverT -= dt;
  if (hoverT <= 0 && st === 'fight') {
    hoverT = .1;
    ndc.set(nx, -ny); ray.setFromCamera(ndc, camera);
    const tg = []; for (const z of zombies) if (z.alive) tg.push(...z.meshes);
    xhEl.classList.toggle('on', tg.length > 0 && ray.intersectObjects(tg, false).length > 0);
  }
  S.dmgFlash = Math.max(0, S.dmgFlash - dt * 1.4);
  const low = canShoot() && game.hp <= 30 ? .35 + Math.sin(game.t * 6) * .15 : 0;
  vigEl.style.opacity = st === 'dead' ? 1 : Math.min(1, S.dmgFlash + low);
  if (S.splatA > 0) { S.splatA -= dt * .45; splatC.style.opacity = Math.max(0, S.splatA); if (S.splatA <= 0) sg.clearRect(0, 0, splatC.width, splatC.height); }
  if (Math.random() < .1 && (st === 'fight')) hud();

  renderer.render(scene, camera);
}
$('load').remove();
requestAnimationFrame(frame);
window.__dd = { THREE, Zombie, game, zombies, GUNS, aim, fire, camera, startStage, S };
