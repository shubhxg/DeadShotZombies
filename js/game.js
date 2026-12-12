import * as THREE from './three.js';
import { initAudio, snd } from './audio.js';
import { groundPool, holePool, pts } from './effects.js';
import { scene } from './engine.js';
import { banner, hud, msg, showScreens } from './hud.js';
import { S } from './state.js';
import { $, R, pick } from './utils.js';
import { GUNS, gun } from './weapons.js';
import { Zombie, zombies } from './zombies.js';

const CPS = [
  { name: 'Container yard', pos: [0, 0], spawns: [[-12, -31], [-6, -34], [0, -36], [6, -34], [12, -31], [-17, -29], [17.5, -31], [-3, -33], [3, -35]],
    waves: ['wwwcw', 'wwrwcwwr', 'wcwrwwrcww'], gap: 1.4 },
  { name: 'Under the crane', pos: [0, -48], spawns: [[-12, -76], [-6, -79], [0, -80], [6, -78], [12, -75], [-17, -68], [17, -66], [-3, -78], [3, -79], [-13, -73], [13, -73]],
    waves: ['wwcrwww', 'rwwcrwwrwc', 'wrwcwrrwwcrw'], gap: 1.05, unlock: 2 },
  { name: 'The warehouse', pos: [0, -96], spawns: [[-10, -124], [-4, -126], [0, -127], [4, -125], [10, -123], [-16, -105], [16, -105], [-6, -129], [6, -129]],
    waves: ['wwrcwwrwc', 'wrwcrwwrwwrc', 'wwBwcwrwwrcw'], gap: .95 }
];
const PATHS = [
  [[0, 0], [0, -14], [-1, -28], [0, -38.5], [0, -48]],
  [[0, -48], [1, -62], [0, -74], [0, -82], [0, -88], [0, -96]]
];
const player = new THREE.Vector3(0, 0, 0);
const EYE = 1.65;

const game = { state: 'menu', score: 0, cash: 0, hp: 100, kills: 0, heads: 0, shots: 0, hits: 0, cpi: 0, wave: 0, cpScores: [], gun: 0, t: 0 };
const aim = { x: innerWidth / 2, y: innerHeight / 2 };
const view = { yaw: 0, pitch: 0, base: 0, recoil: 0, shake: 0, roll: 0 };

function resetGuns() { GUNS.forEach((g, i) => { g.ammo = g.mag; g.res = g.res0; g.owned = i < 2; }); game.gun = 0; }
function takeSnap() { S.snap = { score: game.score, cash: game.cash, hp: Math.max(game.hp, 60), kills: game.kills, heads: game.heads, shots: game.shots, hits: game.hits, cpScores: game.cpScores.slice(), guns: GUNS.map(g => [g.ammo, g.res, g.owned]), gun: game.gun }; }
function loadSnap() { Object.assign(game, { score: S.snap.score, cash: S.snap.cash, hp: S.snap.hp, kills: S.snap.kills, heads: S.snap.heads, shots: S.snap.shots, hits: S.snap.hits, cpScores: S.snap.cpScores.slice(), gun: S.snap.gun }); GUNS.forEach((g, i) => { [g.ammo, g.res, g.owned] = S.snap.guns[i]; }); }
function clearZombies() { for (const z of zombies) z.dispose(); zombies.length = 0; }

function startStage() {
  initAudio();
  Object.assign(game, { score: 0, cash: 0, hp: 100, kills: 0, heads: 0, shots: 0, hits: 0, cpScores: [] });
  resetGuns();
  for (const m of groundPool) m.visible = false; for (const m of holePool) m.visible = false;
  enterCP(0);
}
function enterCP(i) {
  clearZombies();
  game.cpi = i; game.wave = 0; game.state = 'intro';
  const c = CPS[i]; player.set(c.pos[0], 0, c.pos[1]);
  view.base = 0; view.yaw = 0; view.pitch = 0; view.roll = 0;
  S.cp = { kills: 0, heads: 0, shots: 0, hits: 0, dmg: 0, t: 0 };
  takeSnap();
  S.reloadT = 0; S.drawT = 0;
  showScreens(null); $('hud').classList.add('on');
  banner(`Checkpoint ${i + 1}<small>${c.name}</small>`, 2.2);
  S.waveDelay = 2.4; S.queue = [];
  hud();
}
function startWave() {
  const c = CPS[game.cpi];
  S.queue = c.waves[game.wave].split(''); S.spawnT = .3; game.state = 'fight';
  hud();
}
function spawnOne() {
  const c = CPS[game.cpi]; const t = S.queue.shift();
  let best = null, bd = -1;
  for (let k = 0; k < 4; k++) { const s = pick(c.spawns); let md = 99; for (const z of zombies) if (z.alive) md = Math.min(md, Math.hypot(z.g.position.x - s[0], z.g.position.z - s[1])); if (md > bd) { bd = md; best = s; } }
  new Zombie(t, best[0] + R(-1, 1), best[1] + R(-1, 1));
}
function cpCleared() {
  game.state = 'cleared';
  const acc = S.cp.shots ? S.cp.hits / S.cp.shots : 0;
  let stars = 1; if (acc >= .45) stars++; if (acc >= .7) stars++; if (S.cp.dmg <= 30) stars++; if (S.cp.dmg === 0 || (S.cp.kills && S.cp.heads / S.cp.kills >= .5)) stars++;
  const bonus = Math.max(0, Math.round((60 - S.cp.t) * 20)) + stars * 250;
  game.score += bonus; game.cash += 25;
  game.cpScores[game.cpi] = { score: game.score, stars };
  game.hp = Math.min(100, game.hp + 25);
  const c = CPS[game.cpi + 1];
  let extra = '+25 health, +$25';
  if (c && c.unlock != null && !GUNS[c.unlock].owned) { GUNS[c.unlock].owned = true; extra += ' · Shotgun unlocked!'; msg('New weapon: pump shotgun. Press 3 or tap swap', 3.5); }
  banner(`Checkpoint ${game.cpi + 1} cleared!<small>${extra}</small><div>${starStr(stars)}</div>`, 3);
  hud();
  if (game.cpi + 1 >= CPS.length) { S.waveDelay = 3.2; S.travel = null; }
  else {
    const pts = PATHS[game.cpi].map(p => new THREE.Vector3(p[0], 0, p[1]));
    S.travel = { curve: new THREE.CatmullRomCurve3(pts), t: 0, len: 0, wait: 3 };
    S.travel.len = S.travel.curve.getLength();
  }
}
function winStage() {
  game.state = 'win'; $('hud').classList.remove('on');
  const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0;
  $('wintot').textContent = 'Score: ' + game.score.toLocaleString();
  $('winres').innerHTML = game.cpScores.map((s, i) => `<span>Checkpoint ${i + 1}</span><span>${s.score.toLocaleString()}</span><span class="st">${starStr(s.stars)}</span>`).join('');
  let best = 0; try { best = +localStorage.getItem('deaddocks-best') || 0; if (game.score > best) { localStorage.setItem('deaddocks-best', game.score); } } catch (e) { }
  $('wininfo').textContent = `${game.kills} kills · ${game.heads} headshots · ${acc}% accuracy` + (game.score > best ? ' · New best!' : best ? ` · Best ${best.toLocaleString()}` : '');
  showScreens('win'); snd.win();
}
function die() {
  game.state = 'dead'; S.deadT = 0; S.triggerHeld = false; $('hud').classList.remove('on');
  snd.dieP();
  $('deadinfo').textContent = `Score ${game.score.toLocaleString()} · ${game.kills} kills at checkpoint ${game.cpi + 1}`;
}
function starStr(n) { return '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i>'; }

export { CPS, PATHS, player, EYE, game, aim, view, resetGuns, takeSnap, loadSnap, clearZombies, startStage, enterCP, startWave, spawnOne, cpCleared, winStage, die, starStr };
