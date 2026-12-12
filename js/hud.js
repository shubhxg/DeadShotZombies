import * as THREE from './three.js';
import { camera } from './engine.js';
import { CPS, game, starStr } from './game.js';
import { S } from './state.js';
import { splatShape } from './textures.js';
import { $, R, isTouch, pick } from './utils.js';
import { GUNS, gun } from './weapons.js';
import { zombies } from './zombies.js';

const splatC = $('splat'), sg = splatC.getContext('2d');
function drawSplat(d) {
  const W = splatC.width, H = splatC.height, n = 2 + d / 4 | 0;
  for (let i = 0; i < n; i++) {
    const edge = Math.random() < .5;
    const x = edge ? (Math.random() < .5 ? R(0, W * .2) : R(W * .8, W)) : R(0, W), y = edge ? R(0, H) : (Math.random() < .5 ? R(0, H * .2) : R(H * .75, H));
    const r = R(14, 46) * (W / 1000);
    splatShape(sg, x, y, r, pick(['rgba(140,0,0,.85)', 'rgba(100,0,0,.85)', 'rgba(170,10,10,.75)']));
    sg.fillStyle = 'rgba(120,0,0,.7)'; for (let k = 0; k < 3; k++) sg.fillRect(x + R(-r, r), y, R(2, 5), R(r, r * 4));
  }
  S.splatA = 1;
}
function banner(html, t) { const b = $('banner'); b.innerHTML = html; b.classList.add('on'); S.bannerT = t; }
function msg(t, d) { const m = $('msg'); m.textContent = t; m.classList.add('on'); S.msgT = d; }
const _p = new THREE.Vector3();
function floater(pos, text, hs) {
  _p.copy(pos).project(camera);
  const d = document.createElement('div'); d.className = 'fl' + (hs ? ' hs' : ''); d.textContent = text;
  d.style.left = (_p.x * .5 + .5) * innerWidth + 'px'; d.style.top = (-_p.y * .5 + .5) * innerHeight + 'px';
  $('fls').appendChild(d); setTimeout(() => d.remove(), 1000);
}
let lastGun = -1;
function hud() {
  const g = gun();
  const hp = $('hp'); hp.textContent = 'Health: ' + Math.ceil(game.hp); hp.classList.toggle('low', game.hp <= 30);
  $('score').textContent = 'Score: ' + game.score.toLocaleString();
  $('cash').textContent = 'Bonus: $' + game.cash;
  const b = $('buy'); b.innerHTML = `BUY AMMO<small>$${g.buy[0]} for ${g.buy[1]} rounds</small>`; b.disabled = game.cash < g.buy[0];
  const a = $('ammo'); a.textContent = `${g.ammo} / ${g.res}`; a.classList.toggle('empty', g.ammo === 0);
  $('gunname').textContent = g.name + (GUNS.filter(x => x.owned).length > 1 ? (isTouch ? ' · tap to swap' : ' · 1 2 3 to swap') : '');
  if (lastGun !== game.gun) { $('gunimg').innerHTML = g.svg; lastGun = game.gun; }
  $('cpl').innerHTML = CPS.map((c, i) => { const s = game.cpScores[i]; return `<li class="${i === game.cpi && !s ? 'cur' : ''}">${s ? s.score.toLocaleString() + ' <span class="st">' + starStr(s.stars) + '</span>' : (i === game.cpi ? 'in progress' : '')}</li>`; }).join('');
  let top = '';
  if (game.state === 'fight' || game.state === 'intro') {
    const left = S.queue.length + zombies.filter(z => z.alive).length;
    top = `Wave ${game.wave + 1}/${CPS[game.cpi].waves.length}` + (game.state === 'fight' ? ` · ${left} left` : '');
  }
  $('top').textContent = top;
}
function showScreens(id) { for (const s of ['menu', 'dead', 'win', 'pausem']) $(s).classList.toggle('on', s === id); $('app').style.cursor = id ? 'default' : 'none'; }

export { splatC, sg, drawSplat, banner, msg, _p, floater, lastGun, hud, showScreens };
