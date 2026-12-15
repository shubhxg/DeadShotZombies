// Mouse, touch and keyboard controls, plus the menu buttons.

import { toggleMusic } from './music.js';
import { initAudio, setAudioPaused, toggleSound } from './audio.js';
import {
  aim,
  enterCheckpoint,
  game,
  loadCheckpointSnapshot,
  startStage,
  DIFFICULTIES,
  bestScoreKey,
} from './game.js';
import { showScreens } from './hud.js';
import { shared } from './state.js';
import { byId, clamp } from './utils.js';
import { buyAmmo, canShoot, fire, startReload, swapGun } from './weapons.js';

const rootEl = byId('game-root');
let dragId = null,
  dragX = 0,
  dragY = 0;

function isOnInterface(e) {
  return e.target.closest && e.target.closest('button, .hud-top-right, .screen.is-visible');
}
rootEl.addEventListener('pointerdown', (e) => {
  if (isOnInterface(e)) return;
  if (e.pointerType === 'mouse') {
    aim.x = e.clientX;
    aim.y = e.clientY;
    if (e.button === 0) {
      shared.triggerHeld = true;
      fire();
    } else if (e.button === 2) startReload();
  } else if (dragId === null) {
    dragId = e.pointerId;
    dragX = e.clientX;
    dragY = e.clientY;
  }
});
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    aim.x = e.clientX;
    aim.y = e.clientY;
  } else if (e.pointerId === dragId) {
    const s = 1.35;
    aim.x = clamp(aim.x + (e.clientX - dragX) * s, 8, innerWidth - 8);
    aim.y = clamp(aim.y + (e.clientY - dragY) * s, 8, innerHeight - 8);
    dragX = e.clientX;
    dragY = e.clientY;
  }
});
const endDrag = (e) => {
  if (e.pointerId === dragId) dragId = null;
  if (e.pointerType === 'mouse') shared.triggerHeld = false;
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
rootEl.addEventListener('contextmenu', (e) => e.preventDefault());
rootEl.addEventListener(
  'wheel',
  (e) => {
    if (canShoot()) swapGun(e.deltaY > 0 ? null : -1);
  },
  { passive: true },
);
const fireButton = byId('fire-button');
fireButton.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  fireButton.classList.add('is-pressed');
  shared.triggerHeld = true;
  fire();
});
const releaseFireButton = () => {
  fireButton.classList.remove('is-pressed');
  shared.triggerHeld = false;
};
fireButton.addEventListener('pointerup', releaseFireButton);
fireButton.addEventListener('pointercancel', releaseFireButton);
fireButton.addEventListener('pointerleave', releaseFireButton);
byId('reload-button').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  startReload();
});
byId('swap-button').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  swapGun();
});
byId('weapon-panel').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  swapGun();
});
byId('buy-ammo-button').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  buyAmmo();
});
byId('pause-button').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  setPause(true);
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'r') startReload();
  else if (k >= '1' && k <= '3') swapGun(+k - 1);
  else if (k === 'q') swapGun();
  else if (k === 'b') buyAmmo();
  else if (k === 'p' || k === 'escape') {
    if (canShoot()) setPause(!shared.paused);
  } else if (k === ' ' && !e.repeat && canShoot()) {
    shared.triggerHeld = true;
    fire();
    e.preventDefault();
  }
});
addEventListener('keyup', (e) => {
  if (e.key === ' ') shared.triggerHeld = false;
});

function setPause(p) {
  if (p && !canShoot()) return;
  shared.paused = p;
  shared.triggerHeld = false;
  showScreens(p ? 'pause-menu' : null);
  setAudioPaused(p);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && canShoot() && !shared.paused) setPause(true);
});
byId('play-medium-button').onclick = () => startStage('medium');
byId('play-hard-button').onclick = () => startStage('hard');
byId('play-again-button').onclick = () => startStage();
byId('death-restart-button').onclick = () => startStage();
byId('pause-restart-button').onclick = () => {
  setPause(false);
  startStage();
};
byId('resume-button').onclick = () => setPause(false);
byId('retry-button').onclick = () => {
  initAudio();
  loadCheckpointSnapshot();
  game.hp = Math.max(shared.checkpointSnapshot.hp, 60);
  const i = game.checkpointIndex;
  enterCheckpoint(i);
};
byId('music-toggle').onclick = () => {
  byId('music-toggle').textContent = 'Music: ' + (toggleMusic() ? 'on' : 'off');
};
byId('sound-toggle').onclick = () => {
  byId('sound-toggle').textContent = 'Sound: ' + (toggleSound() ? 'on' : 'off');
};
// Show the best score for each difficulty on the main menu
try {
  const bests = Object.entries(DIFFICULTIES)
    .map(([name, d]) => [d.label, +localStorage.getItem(bestScoreKey(name)) || 0])
    .filter(([, score]) => score > 0)
    .map(([label, score]) => `${label}: ${score.toLocaleString()}`);
  if (bests.length) byId('best-score').textContent = 'Best scores · ' + bests.join(' · ');
} catch (e) {}
