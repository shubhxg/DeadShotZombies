import * as THREE from './three.js';
import { renderer } from './engine.js';
import { R, pick } from './utils.js';

function cv(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function speck(g, w, h, n, a, cols) {
  for (let i = 0; i < n; i++) { g.globalAlpha = Math.random() * a; g.fillStyle = pick(cols); g.fillRect(Math.random() * w, Math.random() * h, R(1, 3), R(1, 3)); }
  g.globalAlpha = 1;
}
function blot(g, x, y, r, col, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
}
function splatShape(g, x, y, r, col) {
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  for (let i = 0; i < 10; i++) {
    const a = R(0, 6.28), d = r * R(.7, 1.9), rr = r * R(.08, .3);
    g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, 7); g.fill();
  }
}

const concreteTex = cv(512, 512, (g, w, h) => {
  g.fillStyle = '#727375'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 50; i++) blot(g, R(0, w), R(0, h), R(20, 100), pick(['#5b5c5e', '#86878a', '#585550', '#635e56']), .4);
  speck(g, w, h, 12000, .28, ['#000', '#fff', '#3a3a3a']);
  g.strokeStyle = 'rgba(35,35,35,.55)'; g.lineWidth = 3;
  for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke(); }
  g.strokeStyle = 'rgba(25,25,25,.6)'; g.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) { let x = R(0, w), y = R(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += R(-16, 16); y += R(-16, 16); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 6; i++) blot(g, R(0, w), R(0, h), R(10, 30), '#2b2726', .5);
}, [16, 30]);

function corrugated(base, label, rust) {
  return cv(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 18) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 6, h); g.fillStyle = 'rgba(255,255,255,.11)'; g.fillRect(x + 9, 0, 3, h); }
    for (let i = 0; i < 26; i++) blot(g, R(0, w), R(h * .45, h), R(10, 55), pick(['#5b3a22', '#3d2b20', '#2a2a2a']), rust);
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(95,52,25,.28)'; g.fillRect(R(0, w), R(0, h * .4), R(2, 6), R(30, 140)); }
    speck(g, w, h, 4000, .2, ['#000', '#fff']);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 12; g.strokeRect(0, 0, w, h);
    if (label) { g.font = 'bold 38px Arial,sans-serif'; g.fillStyle = 'rgba(235,235,230,.72)'; g.fillText(label, 44, 86); g.font = 'bold 16px Arial,sans-serif'; g.fillText(('DDKU ' + (100000 + Math.random() * 899999 | 0)), 44, 112); }
  });
}
const CCOL = [['#7b2b25', 'KESTREL LINE'], ['#2c4e7c', 'ORVIK SHIPPING'], ['#2f6c66', 'HALDANE'], ['#8c6a29', 'TAMSIN CARGO'], ['#5d6168', 'NORDHAL'], ['#a8602a', 'BRAXA'], ['#6b2e44', 'KESTREL LINE'], ['#33507a', 'ORVIK SHIPPING']];
const contMats = CCOL.map(([c, l]) => new THREE.MeshLambertMaterial({ map: corrugated(c, l, .35) }));
const wallTex = corrugated('#6c7174', null, .25); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 1);
const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });
const woodTex = cv(256, 256, (g, w, h) => {
  g.fillStyle = '#9b7748'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 42) { g.fillStyle = pick(['#a37f4e', '#8f6c40', '#b08a57']); g.fillRect(0, y, w, 38); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 38, w, 4); }
  for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(60,40,20,.25)'; g.beginPath(); const y = R(0, h); g.moveTo(0, y); g.bezierCurveTo(80, y + R(-6, 6), 160, y + R(-6, 6), w, y + R(-4, 4)); g.stroke(); }
  g.strokeStyle = '#5a4128'; g.lineWidth = 14; g.strokeRect(0, 0, w, h);
  g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.stroke();
  speck(g, w, h, 2000, .2, ['#000']);
});
const crateMat = new THREE.MeshLambertMaterial({ map: woodTex });
const fenceTex = cv(256, 128, (g, w, h) => {
  g.fillStyle = '#b8a27c'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) { g.fillStyle = pick(['#c2ab84', '#a8916c', '#b59d76']); g.fillRect(x, 0, 30, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 30, 0, 2, h); }
  speck(g, w, h, 1500, .25, ['#000', '#5a4128']);
});
function barrelTex(c) {
  return cv(128, 128, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.35)'; [14, 60, 106].forEach(y => g.fillRect(0, y, w, 7));
    for (let i = 0; i < 12; i++) blot(g, R(0, w), R(0, h), R(5, 20), '#3b2416', .5);
    speck(g, w, h, 600, .3, ['#000']);
  });
}
const barrelMats = [new THREE.MeshLambertMaterial({ map: barrelTex('#8f1f17') }), new THREE.MeshLambertMaterial({ map: barrelTex('#2a5f8c') }), new THREE.MeshLambertMaterial({ map: barrelTex('#3d8fa3') })];
const hazTex = cv(128, 128, (g, w, h) => {
  g.fillStyle = '#d9d9d6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2c21b'; g.beginPath(); g.moveTo(64, 12); g.lineTo(118, 110); g.lineTo(10, 110); g.closePath(); g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 7; g.stroke();
  g.fillStyle = '#111'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.fillText('!', 64, 98);
});
const hazMat = new THREE.MeshLambertMaterial({ map: hazTex });
const hullTex = cv(512, 256, (g, w, h) => {
  g.fillStyle = '#7b7f83'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) blot(g, R(0, w), R(0, h), R(15, 60), pick(['#5a3a24', '#505357', '#8a8d90']), .35);
  for (let x = 20; x < w; x += 40) { g.fillStyle = '#222'; g.beginPath(); g.arc(x, 70, 7, 0, 7); g.fill(); }
  g.fillStyle = '#5b2420'; g.fillRect(0, h * .78, w, h * .22);
  speck(g, w, h, 5000, .2, ['#000', '#fff']);
});
const hullMat = new THREE.MeshLambertMaterial({ map: hullTex });
const yellowMat = new THREE.MeshLambertMaterial({ color: 0xc99a1e });
const redSteel = new THREE.MeshLambertMaterial({ color: 0x8e2a22 });
const blueSteel = new THREE.MeshLambertMaterial({ color: 0x2b55a0 });
const orangeSteel = new THREE.MeshLambertMaterial({ color: 0xd06a1a });
const greySteel = new THREE.MeshLambertMaterial({ color: 0x55595d });
const jerseyMat = new THREE.MeshLambertMaterial({ map: cv(128, 64, (g, w, h) => { g.fillStyle = '#a3a19b'; g.fillRect(0, 0, w, h); speck(g, w, h, 1500, .3, ['#000', '#fff']); g.fillStyle = 'rgba(200,40,30,.8)'; for (let x = -20; x < w; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 38, h * .4); g.lineTo(x + 20, h * .4); g.fill(); } }) });

const skyTex = cv(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#30353c'); gr.addColorStop(.3, '#555b63'); gr.addColorStop(.5, '#8a8e90'); gr.addColorStop(1, '#7c8083');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 320; i++) { const y = R(0, h * .5); blot(g, R(0, w), y, R(25, 110), pick(['#3f444b', '#5b6067', '#b6b8b6', '#8d9196']), R(.15, .35)); }
});

export { cv, speck, blot, splatShape, concreteTex, corrugated, CCOL, contMats, wallTex, wallMat, woodTex, crateMat, fenceTex, barrelTex, barrelMats, hazTex, hazMat, hullTex, hullMat, yellowMat, redSteel, blueSteel, orangeSteel, greySteel, jerseyMat, skyTex };
