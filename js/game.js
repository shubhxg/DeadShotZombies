// Game flow: checkpoints, waves, walking between checkpoints, snapshots, victory and death.

import * as THREE from './three.js';
import { initAudio, sounds } from './audio.js';
import { groundPool, holePool } from './effects.js';
import { showBanner, updateHud, showToast, showScreens } from './hud.js';
import { shared } from './state.js';
import { byId, randomBetween, pick } from './utils.js';
import { GUNS } from './weapons.js';
import { Zombie, zombies } from './zombies.js';

/**
 * The three checkpoints of the stage. pos is where the player stands [x, z], spawns are [x, z]
 * points where zombies appear, and each wave string lists zombies in spawn order:
 * w walker (random gait), r runner, c crawler, B brute. gap is the average seconds between spawns,
 * and unlock gives the player a gun (index in GUNS) once the previous checkpoint is cleared.
 */
const CHECKPOINTS = [
  {
    name: 'Container yard',
    pos: [0, 0],
    spawns: [
      [-12, -31],
      [-6, -34],
      [0, -36],
      [6, -34],
      [12, -31],
      [-17, -29],
      [17.5, -31],
      [-3, -33],
      [3, -35],
    ],
    waves: ['wwwcw', 'wwrwcwwr', 'wcwrwwrcww'],
    gap: 1.0,
  },
  {
    name: 'Under the crane',
    pos: [0, -48],
    spawns: [
      [-12, -76],
      [-6, -79],
      [0, -80],
      [6, -78],
      [12, -75],
      [-17, -68],
      [17, -66],
      [-3, -78],
      [3, -79],
      [-13, -73],
      [13, -73],
    ],
    waves: ['wwcrwww', 'rwwcrwwrwc', 'wrwcwrrwwcrw'],
    gap: 0.75,
    unlock: 2,
  },
  {
    name: 'The warehouse',
    pos: [0, -96],
    spawns: [
      [-10, -124],
      [-4, -126],
      [0, -127],
      [4, -125],
      [10, -123],
      [-16, -105],
      [16, -105],
      [-6, -129],
      [6, -129],
    ],
    waves: ['wwrcwwrwc', 'wrwcrwwrwwrc', 'wwBwcwrwwrcw'],
    gap: 0.65,
  },
];
/** The walking routes between checkpoints, as [x, z] points. */
const RAIL_PATHS = [
  [
    [0, 0],
    [0, -14],
    [-1, -28],
    [0, -38.5],
    [0, -48],
  ],
  [
    [0, -48],
    [1, -62],
    [0, -74],
    [0, -82],
    [0, -88],
    [0, -96],
  ],
];
const player = new THREE.Vector3(0, 0, 0);
const EYE_HEIGHT = 1.65;

/**
 * Difficulty levels. speed scales every zombie's walking speed and spawnGap scales the time
 * between spawns (bigger means a calmer wave).
 */
const DIFFICULTIES = {
  medium: { label: 'Medium', speed: 0.62, spawnGap: 1.35 },
  hard: { label: 'Hard', speed: 1, spawnGap: 1 },
};

/** Where the best score for a difficulty is stored in the browser. */
const bestScoreKey = (difficulty) => 'deaddocks-best-' + difficulty;

const game = {
  state: 'menu',
  difficulty: 'hard',
  score: 0,
  cash: 0,
  hp: 100,
  kills: 0,
  heads: 0,
  shots: 0,
  hits: 0,
  checkpointIndex: 0,
  wave: 0,
  checkpointResults: [],
  gun: 0,
  t: 0,
};
const aim = { x: innerWidth / 2, y: innerHeight / 2 };
const view = { yaw: 0, pitch: 0, base: 0, recoil: 0, shake: 0, roll: 0 };

function resetGuns() {
  GUNS.forEach((g, i) => {
    g.ammo = g.mag;
    g.res = g.res0;
    g.owned = i < 2;
  });
  game.gun = 0;
}

function saveCheckpointSnapshot() {
  shared.checkpointSnapshot = {
    score: game.score,
    cash: game.cash,
    hp: Math.max(game.hp, 60),
    kills: game.kills,
    heads: game.heads,
    shots: game.shots,
    hits: game.hits,
    checkpointResults: game.checkpointResults.slice(),
    guns: GUNS.map((g) => [g.ammo, g.res, g.owned]),
    currentGun: game.gun,
  };
}

/**
 * Restores score, cash and ammo saved when the current checkpoint started (used by Retry checkpoint).
 */

function loadCheckpointSnapshot() {
  Object.assign(game, {
    score: shared.checkpointSnapshot.score,
    cash: shared.checkpointSnapshot.cash,
    hp: shared.checkpointSnapshot.hp,
    kills: shared.checkpointSnapshot.kills,
    heads: shared.checkpointSnapshot.heads,
    shots: shared.checkpointSnapshot.shots,
    hits: shared.checkpointSnapshot.hits,
    checkpointResults: shared.checkpointSnapshot.checkpointResults.slice(),
    currentGun: shared.checkpointSnapshot.gun,
  });
  GUNS.forEach((g, i) => {
    [g.ammo, g.res, g.owned] = shared.checkpointSnapshot.guns[i];
  });
}

function clearZombies() {
  for (const z of zombies) z.dispose();
  zombies.length = 0;
}

/**
 * Resets everything and starts the stage from checkpoint 1.
 * @param {'medium'|'hard'} [difficulty] defaults to the last one played
 */

function startStage(difficulty = game.difficulty) {
  game.difficulty = DIFFICULTIES[difficulty] ? difficulty : 'hard';
  initAudio();
  Object.assign(game, {
    score: 0,
    cash: 0,
    hp: 100,
    kills: 0,
    heads: 0,
    shots: 0,
    hits: 0,
    checkpointResults: [],
  });
  resetGuns();
  for (const m of groundPool) m.visible = false;
  for (const m of holePool) m.visible = false;
  enterCheckpoint(0);
}

/**
 * Moves the player to a checkpoint, saves a snapshot and shows its intro banner.
 * @param {number} index checkpoint index, from 0
 */

function enterCheckpoint(index) {
  clearZombies();
  game.checkpointIndex = index;
  game.wave = 0;
  game.state = 'intro';
  const c = CHECKPOINTS[index];
  player.set(c.pos[0], 0, c.pos[1]);
  view.base = 0;
  view.yaw = 0;
  view.pitch = 0;
  view.roll = 0;
  shared.checkpointStats = { kills: 0, heads: 0, shots: 0, hits: 0, dmg: 0, t: 0 };
  saveCheckpointSnapshot();
  shared.reloadTimer = 0;
  shared.weaponDrawTimer = 0;
  showScreens(null);
  byId('hud').classList.add('is-visible');
  showBanner(`Checkpoint ${index + 1}<small>${c.name}</small>`, 2.2);
  shared.waveDelay = 2.4;
  shared.spawnQueue = [];
  updateHud();
}

/**
 * Queues the zombies of the current wave and switches to the fight state.
 */

function startWave() {
  const c = CHECKPOINTS[game.checkpointIndex];
  shared.spawnQueue = c.waves[game.wave].split('');
  shared.spawnTimer = 0.3;
  game.state = 'fight';
  updateHud();
}

/**
 * Spawns the next queued zombie at the spawn point farthest from other zombies.
 */

function spawnNextZombie() {
  const c = CHECKPOINTS[game.checkpointIndex];
  const t = shared.spawnQueue.shift();
  let best = null,
    bd = -1;
  for (let k = 0; k < 4; k++) {
    const s = pick(c.spawns);
    let md = 99;
    for (const z of zombies)
      if (z.alive) md = Math.min(md, Math.hypot(z.g.position.x - s[0], z.g.position.z - s[1]));
    if (md > bd) {
      bd = md;
      best = s;
    }
  }
  // Crawlers come up out of the ground close in front of the player, so they are a real threat
  // and their heads are easy enough to hit.
  if (t === 'c') {
    const angle = randomBetween(-0.55, 0.55);
    const distance = randomBetween(6.5, 10.5);
    new Zombie(t, player.x - Math.sin(angle) * distance, player.z - Math.cos(angle) * distance);
    return;
  }
  new Zombie(t, best[0] + randomBetween(-1, 1), best[1] + randomBetween(-1, 1));
}

/**
 * Scores the finished checkpoint, awards stars, health and cash, and sets up the walk to the next one.
 */

function clearCheckpoint() {
  game.state = 'cleared';
  const acc = shared.checkpointStats.shots
    ? shared.checkpointStats.hits / shared.checkpointStats.shots
    : 0;
  let stars = 1;
  if (acc >= 0.45) stars++;
  if (acc >= 0.7) stars++;
  if (shared.checkpointStats.dmg <= 30) stars++;
  if (
    shared.checkpointStats.dmg === 0 ||
    (shared.checkpointStats.kills &&
      shared.checkpointStats.heads / shared.checkpointStats.kills >= 0.5)
  )
    stars++;
  const bonus = Math.max(0, Math.round((60 - shared.checkpointStats.t) * 20)) + stars * 250;
  game.score += bonus;
  game.cash += 25;
  game.checkpointResults[game.checkpointIndex] = { score: game.score, stars };
  game.hp = Math.min(100, game.hp + 25);
  const c = CHECKPOINTS[game.checkpointIndex + 1];
  let extra = '+25 health, +$25';
  if (c && c.unlock != null && !GUNS[c.unlock].owned) {
    GUNS[c.unlock].owned = true;
    extra += ' · Shotgun unlocked!';
    showToast('New weapon: pump shotgun. Press 3 or tap swap', 3.5);
  }
  showBanner(
    `Checkpoint ${game.checkpointIndex + 1} cleared!<small>${extra}</small><div>${starRatingHtml(stars)}</div>`,
    3,
  );
  updateHud();
  if (game.checkpointIndex + 1 >= CHECKPOINTS.length) {
    shared.waveDelay = 3.2;
    shared.railTravel = null;
  } else {
    const pts = RAIL_PATHS[game.checkpointIndex].map((p) => new THREE.Vector3(p[0], 0, p[1]));
    shared.railTravel = { curve: new THREE.CatmullRomCurve3(pts), t: 0, len: 0, wait: 3 };
    shared.railTravel.len = shared.railTravel.curve.getLength();
  }
}

/**
 * Shows the victory screen with results and saves the best score.
 */

function finishStage() {
  game.state = 'win';
  byId('hud').classList.remove('is-visible');
  const acc = game.shots ? Math.round((game.hits / game.shots) * 100) : 0;
  byId('victory-total').textContent = 'Score: ' + game.score.toLocaleString();
  byId('victory-results').innerHTML = game.checkpointResults
    .map(
      (s, i) =>
        `<span>Checkpoint ${i + 1}</span><span>${s.score.toLocaleString()}</span><span class="star-rating">${starRatingHtml(s.stars)}</span>`,
    )
    .join('');
  let best = 0;
  try {
    best = +localStorage.getItem(bestScoreKey(game.difficulty)) || 0;
    if (game.score > best) {
      localStorage.setItem(bestScoreKey(game.difficulty), game.score);
    }
  } catch (e) {}
  byId('victory-summary').textContent =
    `${game.kills} kills · ${game.heads} headshots · ${acc}% accuracy` +
    (game.score > best ? ' · New best!' : best ? ` · Best ${best.toLocaleString()}` : '');
  showScreens('victory-screen');
  sounds.win();
}

/**
 * Starts the death sequence: the camera falls and the death screen appears.
 */

function killPlayer() {
  game.state = 'dead';
  shared.deathTimer = 0;
  shared.triggerHeld = false;
  byId('hud').classList.remove('is-visible');
  sounds.dieP();
  byId('death-summary').textContent =
    `Score ${game.score.toLocaleString()} · ${game.kills} kills at checkpoint ${game.checkpointIndex + 1}`;
}

/**
 * Builds the star rating markup, filled stars first.
 * @param {number} stars from 1 to 5
 * @returns {string} HTML
 */

function starRatingHtml(stars) {
  return '★'.repeat(stars) + '<i>' + '★'.repeat(5 - stars) + '</i>';
}

export {
  CHECKPOINTS,
  player,
  EYE_HEIGHT,
  game,
  aim,
  view,
  loadCheckpointSnapshot,
  startStage,
  enterCheckpoint,
  startWave,
  spawnNextZombie,
  clearCheckpoint,
  finishStage,
  killPlayer,
  starRatingHtml,
  DIFFICULTIES,
  bestScoreKey,
};
