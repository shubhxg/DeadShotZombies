// HUD updates, banners, toasts, floating score text and screen blood.

import * as THREE from './three.js';
import { camera } from './engine.js';
import { CHECKPOINTS, game, starRatingHtml, DIFFICULTIES } from './game.js';
import { shared } from './state.js';
import { paintSplat } from './textures.js';
import { byId, randomBetween, isTouch, pick } from './utils.js';
import { GUNS, currentGun } from './weapons.js';
import { zombies } from './zombies.js';

const bloodCanvas = byId('screen-blood'),
  bloodContext = bloodCanvas.getContext('2d');

/**
 * Paints blood splats near the screen edges; more damage means more blood.
 * @param {number} damage
 */

function paintScreenBlood(damage) {
  const W = bloodCanvas.width,
    H = bloodCanvas.height,
    n = (2 + damage / 4) | 0;
  for (let i = 0; i < n; i++) {
    const edge = Math.random() < 0.5;
    const x = edge
        ? Math.random() < 0.5
          ? randomBetween(0, W * 0.2)
          : randomBetween(W * 0.8, W)
        : randomBetween(0, W),
      y = edge
        ? randomBetween(0, H)
        : Math.random() < 0.5
          ? randomBetween(0, H * 0.2)
          : randomBetween(H * 0.75, H);
    const r = randomBetween(14, 46) * (W / 1000);
    paintSplat(
      bloodContext,
      x,
      y,
      r,
      pick(['rgba(140,0,0,.85)', 'rgba(100,0,0,.85)', 'rgba(170,10,10,.75)']),
    );
    bloodContext.fillStyle = 'rgba(120,0,0,.7)';
    for (let k = 0; k < 3; k++)
      bloodContext.fillRect(
        x + randomBetween(-r, r),
        y,
        randomBetween(2, 5),
        randomBetween(r, r * 4),
      );
  }
  shared.screenBloodAlpha = 1;
}

/**
 * Shows a large center banner such as "Checkpoint 1 cleared!".
 * @param {string} html banner content
 * @param {number} seconds how long it stays
 */

function showBanner(html, seconds) {
  const b = byId('banner');
  b.innerHTML = html;
  b.classList.add('is-visible');
  shared.bannerTimer = seconds;
}

/**
 * Shows a short message near the bottom of the screen.
 * @param {string} text
 * @param {number} seconds
 */

function showToast(text, seconds) {
  const m = byId('toast-message');
  m.textContent = text;
  m.classList.add('is-visible');
  shared.toastTimer = seconds;
}

const tmpProjected = new THREE.Vector3();

/**
 * Shows "+100" or "HEADSHOT" text that floats up from a point in the world.
 * @param {THREE.Vector3} worldPosition
 * @param {string} text
 * @param {boolean} isHeadshot
 */

function showFloatingText(worldPosition, text, isHeadshot) {
  tmpProjected.copy(worldPosition).project(camera);
  const d = document.createElement('div');
  d.className = 'floating-text' + (isHeadshot ? ' is-headshot' : '');
  d.textContent = text;
  d.style.left = (tmpProjected.x * 0.5 + 0.5) * innerWidth + 'px';
  d.style.top = (-tmpProjected.y * 0.5 + 0.5) * innerHeight + 'px';
  byId('floating-texts').appendChild(d);
  setTimeout(() => d.remove(), 1000);
}

let lastGun = -1;

/**
 * Refreshes health, score, cash, ammo, weapon and checkpoint info.
 */

function updateHud() {
  const g = currentGun();
  const hp = byId('health-label');
  hp.textContent = 'Health: ' + Math.ceil(game.hp);
  hp.classList.toggle('is-low', game.hp <= 30);
  byId('score-label').textContent = 'Score: ' + game.score.toLocaleString();
  byId('cash-label').textContent = 'Bonus: $' + game.cash;
  const b = byId('buy-ammo-button');
  b.innerHTML = `BUY AMMO<small>$${g.buy[0]} for ${g.buy[1]} rounds</small>`;
  b.disabled = game.cash < g.buy[0];
  const a = byId('ammo-counter');
  a.textContent = `${g.ammo} / ${g.res}`;
  a.classList.toggle('is-empty', g.ammo === 0);
  byId('weapon-name').textContent =
    g.name +
    (GUNS.filter((x) => x.owned).length > 1
      ? isTouch
        ? ' · tap to swap'
        : ' · 1 2 3 to swap'
      : '');
  if (lastGun !== game.gun) {
    byId('weapon-image').innerHTML = g.svg;
    lastGun = game.gun;
  }
  byId('checkpoint-list').innerHTML = CHECKPOINTS.map((c, i) => {
    const s = game.checkpointResults[i];
    return `<li class="${i === game.checkpointIndex && !s ? 'is-current' : ''}">${s ? s.score.toLocaleString() + ' <span class="star-rating">' + starRatingHtml(s.stars) + '</span>' : i === game.checkpointIndex ? 'in progress' : ''}</li>`;
  }).join('');
  let top = '';
  if (game.state === 'fight' || game.state === 'intro') {
    const left = shared.spawnQueue.length + zombies.filter((z) => z.alive).length;
    top =
      `${DIFFICULTIES[game.difficulty].label} · Wave ${game.wave + 1}/${CHECKPOINTS[game.checkpointIndex].waves.length}` +
      (game.state === 'fight' ? ` · ${left} left` : '');
  }
  byId('wave-status').textContent = top;
}

/**
 * Shows one full-screen menu and hides the others.
 * @param {string|null} visibleScreenId element id, or null to hide all
 */

function showScreens(visibleScreenId) {
  for (const screenId of ['main-menu', 'death-screen', 'victory-screen', 'pause-menu'])
    byId(screenId).classList.toggle('is-visible', screenId === visibleScreenId);
  byId('game-root').style.cursor = visibleScreenId ? 'default' : 'none';
}

export {
  bloodCanvas,
  bloodContext,
  paintScreenBlood,
  showBanner,
  showToast,
  showFloatingText,
  updateHud,
  showScreens,
};
