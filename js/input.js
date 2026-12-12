import { toggleMusic } from './music.js';
import { initAudio, setAudioPaused, toggleSound } from './audio.js';
import { aim, enterCP, game, loadSnap, startStage } from './game.js';
import { showScreens } from './hud.js';
import { S } from './state.js';
import { $, clamp } from './utils.js';
import { buyAmmo, canShoot, fire, startReload, swapGun } from './weapons.js';

const app = $('app');
let dragId = null, dragX = 0, dragY = 0;
function onUI(e) { return e.target.closest && e.target.closest('button,.tr,.screen.on'); }
app.addEventListener('pointerdown', e => {
  if (onUI(e)) return;
  if (e.pointerType === 'mouse') { aim.x = e.clientX; aim.y = e.clientY; if (e.button === 0) { S.triggerHeld = true; fire(); } else if (e.button === 2) startReload(); }
  else if (dragId === null) { dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY; }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { aim.x = e.clientX; aim.y = e.clientY; }
  else if (e.pointerId === dragId) { const s = 1.35; aim.x = clamp(aim.x + (e.clientX - dragX) * s, 8, innerWidth - 8); aim.y = clamp(aim.y + (e.clientY - dragY) * s, 8, innerHeight - 8); dragX = e.clientX; dragY = e.clientY; }
});
const endDrag = e => { if (e.pointerId === dragId) dragId = null; if (e.pointerType === 'mouse') S.triggerHeld = false; };
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
app.addEventListener('contextmenu', e => e.preventDefault());
app.addEventListener('wheel', e => { if (canShoot()) swapGun(e.deltaY > 0 ? null : -1); }, { passive: true });
const fb = $('fire');
fb.addEventListener('pointerdown', e => { e.preventDefault(); fb.classList.add('dn'); S.triggerHeld = true; fire(); });
const fbUp = () => { fb.classList.remove('dn'); S.triggerHeld = false; };
fb.addEventListener('pointerup', fbUp); fb.addEventListener('pointercancel', fbUp); fb.addEventListener('pointerleave', fbUp);
$('reload').addEventListener('pointerdown', e => { e.preventDefault(); startReload(); });
$('swap').addEventListener('pointerdown', e => { e.preventDefault(); swapGun(); });
$('gunbox').addEventListener('pointerdown', e => { e.preventDefault(); swapGun(); });
$('buy').addEventListener('pointerdown', e => { e.preventDefault(); buyAmmo(); });
$('pause').addEventListener('pointerdown', e => { e.preventDefault(); setPause(true); });
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'r') startReload();
  else if (k >= '1' && k <= '3') swapGun(+k - 1);
  else if (k === 'q') swapGun();
  else if (k === 'b') buyAmmo();
  else if (k === 'p' || k === 'escape') { if (canShoot()) setPause(!S.paused); }
  else if (k === ' ' && !e.repeat && canShoot()) { S.triggerHeld = true; fire(); e.preventDefault(); }
});
addEventListener('keyup', e => { if (e.key === ' ') S.triggerHeld = false; });
function setPause(p) {
  if (p && !canShoot()) return;
  S.paused = p; S.triggerHeld = false; showScreens(p ? 'pausem' : null);
  setAudioPaused(p);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && canShoot() && !S.paused) setPause(true); });
$('play').onclick = () => startStage();
$('again').onclick = () => startStage();
$('restart1').onclick = () => startStage();
$('restart2').onclick = () => { setPause(false); startStage(); };
$('resume').onclick = () => setPause(false);
$('retry').onclick = () => { initAudio(); loadSnap(); game.hp = Math.max(S.snap.hp, 60); const i = game.cpi; enterCP(i); };
$('mus').onclick = () => { $('mus').textContent = 'Music: ' + (toggleMusic() ? 'on' : 'off'); };
$('snd').onclick = () => { $('snd').textContent = 'Sound: ' + (toggleSound() ? 'on' : 'off'); };
try { const b = +localStorage.getItem('deaddocks-best'); if (b) $('best').textContent = 'Best score: ' + b.toLocaleString(); } catch (e) { }

export { app, dragId, dragX, dragY, onUI, endDrag, fb, fbUp, setPause };
