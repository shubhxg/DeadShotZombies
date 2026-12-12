import * as THREE from './three.js';
import { blot, cv, speck, splatShape } from './textures.js';
import { R, pick } from './utils.js';

// Everything about how a zombie looks: skin, faces, hair, clothes and the
// procedural body. zombies.js handles how they move and fight.

/* ---------- skin ---------- */
const SKIN_TONES = ['#a7a493', '#8d9a78', '#a99c73', '#8f8088', '#7a6250', '#8e99a2', '#b0a08f', '#6d6a55'];
function skinTex(base) {
  return cv(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) blot(g, R(0, w), R(0, h), R(6, 28), pick(['#5a6a4c', '#6e5a62', '#3d4436', '#7c2a20', '#4f5a6a']), .4);
    g.strokeStyle = 'rgba(50,40,70,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 10; i++) { let x = R(0, w), y = R(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-9, 9); y += R(-9, 9); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 7; i++) splatShape(g, R(0, w), R(0, h), R(2, 6), 'rgba(110,10,8,.8)');
    for (let i = 0; i < 3; i++) blot(g, R(0, w), R(0, h), R(5, 10), '#2a0c08', .7);
    speck(g, w, h, 1500, .3, ['#000', '#3a2a20']);
  });
}
const SKINS = SKIN_TONES.map(c => ({ c, mat: new THREE.MeshLambertMaterial({ map: skinTex(c) }) }));

/* ---------- faces (front of a sphere is u = .25) ---------- */
function faceTex(base, o) {
  return cv(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) blot(g, R(0, w), R(0, h), R(8, 34), pick(['#4d5a42', '#6c5a4c', '#7c2a20', '#3d4436', '#5a4a5e']), .5);
    const cx = 128, ey = 118;
    // eyes
    for (const dx of [-25, 25]) {
      blot(g, cx + dx, ey, 24, '#120a08', .95);
      if (o.eye === 'gone' && dx < 0) { g.fillStyle = '#1a0503'; g.beginPath(); g.ellipse(cx + dx, ey, 9, 8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(120,8,6,.9)'; g.fillRect(cx + dx - 2, ey, 4, 40); continue; }
      g.fillStyle = o.eye === 'red' ? '#d8402a' : o.eye === 'yellow' ? '#e8d27a' : '#e9e6d6';
      g.beginPath(); g.ellipse(cx + dx, ey, 8, 5.5, 0, 0, 7); g.fill();
      if (o.eye !== 'milky') { g.fillStyle = '#000'; g.beginPath(); g.arc(cx + dx + R(-2, 2), ey, 2.4, 0, 7); g.fill(); }
      else blot(g, cx + dx, ey, 6, '#b9c2c8', .8);
    }
    // brows / wrinkles
    g.strokeStyle = 'rgba(40,25,20,.6)'; g.lineWidth = 2;
    for (const dx of [-25, 25]) { g.beginPath(); g.moveTo(cx + dx - 12, ey - 14 + R(-3, 3)); g.lineTo(cx + dx + 12, ey - 15 + R(-3, 3)); g.stroke(); }
    // nose shadow
    g.fillStyle = 'rgba(40,25,20,.55)'; g.beginPath(); g.moveTo(cx, ey + 4); g.lineTo(cx - 8, ey + 30); g.lineTo(cx + 8, ey + 30); g.fill();
    // mouth
    const my = 172;
    if (o.mouth === 'gape') { g.fillStyle = '#1f0403'; g.beginPath(); g.ellipse(cx, my, 22, 18, 0, 0, 7); g.fill(); }
    else if (o.mouth === 'torn') { g.fillStyle = '#2a0605'; g.beginPath(); g.moveTo(cx - 20, my - 8); g.lineTo(cx + 34, my - 4); g.lineTo(cx + 26, my + 14); g.lineTo(cx - 18, my + 10); g.fill(); }
    else { g.fillStyle = '#2a0605'; g.beginPath(); g.ellipse(cx, my, 20, 9, 0, 0, 7); g.fill(); }
    g.fillStyle = '#cfc39c';
    for (let x = cx - 16; x < cx + 14; x += 5.5) { if (Math.random() < .8) g.fillRect(x, my - (o.mouth === 'gape' ? 17 : 9), 4, R(4, 8)); if (Math.random() < .7) g.fillRect(x + 2, my + (o.mouth === 'gape' ? 11 : 3), 4, 6); }
    if (o.lips) { g.strokeStyle = 'rgba(120,20,40,.7)'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, my, 22, 11, 0, 0, 7); g.stroke(); }
    // blood drool + gore
    for (let i = 0; i < 9; i++) { g.fillStyle = pick(['rgba(130,8,6,.9)', 'rgba(90,4,4,.9)']); g.fillRect(cx + R(-24, 24), my + 6, R(2, 5), R(14, 70)); }
    for (let i = 0; i < 6; i++) splatShape(g, R(0, w), R(70, h), R(3, 10), 'rgba(110,8,6,.85)');
    if (o.wound) { const x = cx + R(-40, 40), y = R(60, 190); g.fillStyle = '#5a0b07'; g.beginPath(); g.ellipse(x, y, R(10, 18), R(6, 12), R(0, 3), 0, 7); g.fill(); blot(g, x, y, 10, '#d8c8a0', .5); }
    g.strokeStyle = 'rgba(60,20,15,.6)'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) { g.beginPath(); const x = R(60, 200), y = R(70, 210); g.moveTo(x, y); g.lineTo(x + R(-22, 22), y + R(-22, 22)); g.stroke(); }
    speck(g, w, h, 2500, .3, ['#000']);
  });
}
const FACES = SKINS.map(s => [0, 1, 2].map(() => new THREE.MeshLambertMaterial({
  map: faceTex(s.c, { eye: pick(['white', 'white', 'milky', 'yellow', 'red', 'gone']), mouth: pick(['gape', 'torn', 'shut']), wound: Math.random() < .5, lips: Math.random() < .3 })
})));

/* ---------- hair ---------- */
const HAIR_COLS = ['#1b140f', '#2b2019', '#3d2f23', '#5a4632', '#6b6560', '#8a7a5a', '#2a2a2e'];
const HAIR = HAIR_COLS.map(c => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: cv(64, 64, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 60; i++) { g.beginPath(); const x = R(0, w); g.moveTo(x, 0); g.lineTo(x + R(-6, 6), h); g.stroke(); }
  speck(g, w, h, 500, .4, ['#000', '#888']); splatShape(g, R(0, w), R(0, h), R(3, 8), 'rgba(90,6,4,.8)');
}) }));

/* ---------- clothes (lathe torso: u = .5 is the front, v = 1 is the shoulders) ---------- */
function rips(g, w, h, n) {
  for (let i = 0; i < n; i++) {
    const x = R(0, w), y = R(h * .1, h * .9), rw = R(6, 22), rh = R(5, 16);
    g.fillStyle = '#8a7f72'; g.beginPath(); for (let a = 0; a < 6.28; a += .5) { const rr = R(.6, 1.2); g.lineTo(x + Math.cos(a) * rw * rr, y + Math.sin(a) * rh * rr); } g.fill();
    blot(g, x, y, rw, '#5a0a06', .6);
  }
}
function grime(g, w, h, blood) {
  speck(g, w, h, 3500, .22, ['#000', '#fff']);
  for (let i = 0; i < 12; i++) blot(g, R(0, w), R(0, h), R(10, 40), '#2a2420', .35);
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { g.beginPath(); const x = R(0, w), y = R(0, h); g.moveTo(x, y); g.quadraticCurveTo(x + R(-20, 20), y + R(5, 15), x + R(-30, 30), y + R(10, 30)); g.stroke(); }
  for (let i = 0; i < blood; i++) splatShape(g, R(0, w), R(0, h * .9), R(5, 18), pick(['rgba(120,8,6,.9)', 'rgba(80,4,4,.9)', 'rgba(100,10,6,.75)']));
  for (let i = 0; i < blood; i++) { g.fillStyle = 'rgba(100,6,5,.8)'; const x = R(0, w); g.fillRect(x, R(h * .4, h), R(2, 5), -R(20, 70)); }
}
const STYLES = {
  tee(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(w / 2, h, 26, 22, 0, 0, 7); g.fill(); if (Math.random() < .5) { g.fillStyle = 'rgba(255,255,255,.35)'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText(pick(['DOCK 9', 'PORT', '★', 'GYM', '77']), w / 2, h * .45); } },
  button(g, w, h, c) { STYLES.tee(g, w, h, c); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w / 2 - 3, 0, 6, h); g.fillStyle = '#ddd'; for (let y = 20; y < h; y += 34) { g.beginPath(); g.arc(w / 2, y, 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(w / 2 - 30, h); g.lineTo(w / 2, h - 24); g.lineTo(w / 2 + 30, h); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(w / 2 - 40, h * .62, 24, 26); for (let x = 0; x < w; x += 22) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 0, 8, h); } },
  office(g, w, h, c) { STYLES.button(g, w, h, c); g.fillStyle = pick(['#7a1a1a', '#1f2f5a', '#333']); g.beginPath(); g.moveTo(w / 2 - 7, h - 20); g.lineTo(w / 2 + 7, h - 20); g.lineTo(w / 2 + 11, h * .25); g.lineTo(w / 2, h * .18); g.lineTo(w / 2 - 11, h * .25); g.fill(); },
  vest(g, w, h, c) { g.fillStyle = '#3a3c40'; g.fillRect(0, 0, w, h); g.fillStyle = pick(['#e8761c', '#d9e021', '#f08a1a']); g.fillRect(w * .18, 0, w * .64, h); g.fillStyle = '#d8d8d0'; g.fillRect(w * .18, h * .3, w * .64, 12); g.fillRect(w * .18, h * .58, w * .64, 12); g.fillRect(w * .36, 0, 12, h); g.fillRect(w * .6, 0, 12, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(w / 2 - 2, 0, 4, h); },
  hoodie(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w * .36, h * .62, w * .28, h * .2); g.strokeStyle = '#ccc'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 12, h * .02); g.lineTo(w / 2 - 14, h * .3); g.moveTo(w / 2 + 12, h * .02); g.lineTo(w / 2 + 14, h * .3); g.stroke(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, w, 14); },
  jacket(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = pick(['#c9c2b4', '#7a2f2b', '#2f2f35']); g.fillRect(w / 2 - 22, 0, 44, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w / 2 - 25, 0, 4, h); g.fillRect(w / 2 + 21, 0, 4, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(w * .3, h * .35, 26, 4); },
  tank(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(w / 2, h, 34, 38, 0, 0, 7); g.fill(); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, 0, 2, h); } },
  blouse(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); const d = pick(['#f2e9e0', '#d8b8c8', '#2a2a2a', '#c94a5a']); for (let i = 0; i < 120; i++) { g.fillStyle = d; g.globalAlpha = .6; g.beginPath(); g.arc(R(0, w), R(0, h), R(2, 5), 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.moveTo(w / 2 - 26, h); g.lineTo(w / 2, h - 40); g.lineTo(w / 2 + 26, h); g.fill(); }
};
const SHIRT_COLS = ['#d8d2c4', '#45536d', '#7a2f2b', '#556b5a', '#b8b0a0', '#2f2f35', '#7b6a4c', '#3c5f8a', '#8a8a8a', '#6a3d5c', '#a64b2a', '#e0dccf'];
function shirtMat(style, c) { return new THREE.MeshLambertMaterial({ map: cv(256, 256, (g, w, h) => { STYLES[style](g, w, h, c); rips(g, w, h, R(1, 4) | 0); grime(g, w, h, 8); }) }); }
const MALE_TOPS = [], FEMALE_TOPS = [];
for (const s of ['tee', 'tee', 'button', 'office', 'vest', 'vest', 'hoodie', 'jacket', 'tank']) MALE_TOPS.push({ s, sleeve: s === 'tank' ? 0 : s === 'tee' || s === 'vest' ? 1 : 2, mat: shirtMat(s, pick(SHIRT_COLS)) });
for (const s of ['tank', 'blouse', 'blouse', 'tee', 'hoodie', 'jacket', 'office']) FEMALE_TOPS.push({ s, sleeve: s === 'tank' ? 0 : s === 'blouse' || s === 'tee' ? 1 : 2, mat: shirtMat(s, pick(SHIRT_COLS)) });
function pantsTex(c, jeans) {
  return cv(128, 128, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    if (jeans) { for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y, w, 1); } g.fillStyle = 'rgba(200,170,90,.35)'; g.fillRect(w * .25, 0, 2, h); g.fillRect(w * .75, 0, 2, h); }
    for (let i = 0; i < 5; i++) blot(g, R(0, w), R(h * .5, h), R(10, 26), '#4a3a2a', .5);
    rips(g, w, h, R(0, 3) | 0); grime(g, w, h, 3);
  });
}
const PANTS = [['#3a4a6a', 1], ['#2d4566', 1], ['#2d2d30', 0], ['#5f5640', 0], ['#4b4f55', 0], ['#5a6b80', 1], ['#3b3a2e', 0]].map(([c, j]) => new THREE.MeshLambertMaterial({ map: pantsTex(c, j) }));
const SKIRTS = ['#2a2a2e', '#6a2030', '#3a4a6a', '#5a4a3a'].map(c => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: pantsTex(c, 0) }));
const SHOES = ['#1c1a18', '#3a2a1e', '#d8d6d0', '#5a5650'].map(c => new THREE.MeshLambertMaterial({ color: c }));
const bruteSkin = new THREE.MeshLambertMaterial({ map: skinTex('#6f7a63') });
const bruteTop = shirtMat('tank', '#2b2a28');
const stumpMat = new THREE.MeshLambertMaterial({ color: 0x6a0c08 });

/* ---------- geometry ---------- */
const V2 = (x, y) => new THREE.Vector2(x, y);
// a tapered limb with rounded ends, hanging down from y = 0 to y = -len
function limbGeo(len, r0, r1) {
  const p = [], N = 5;
  for (let i = N; i >= 0; i--) { const a = i / N * Math.PI / 2; p.push(V2(Math.cos(a) * r1, -len - Math.sin(a) * r1 * .8)); }
  p.push(V2(r0 * .98 + (r1 - r0) * .25, -len * .7), V2(r0 * 1.08, -len * .3));
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; p.push(V2(Math.cos(a) * r0, Math.sin(a) * r0 * .8)); }
  p[0].x = 0.0001; p[p.length - 1].x = 0.0001;
  const g = new THREE.LatheGeometry(p, 10); g.userData.own = true; return g;
}
const TORSO = {
  male: [[0, -.02], [.35, 0], [.37, .15], [.36, .35], [.41, .6], [.44, .8], [.41, .92], [.27, 1], [.12, 1.03], [0, 1.04]],
  female: [[0, -.02], [.38, 0], [.33, .2], [.28, .4], [.33, .6], [.35, .76], [.33, .9], [.22, 1], [.1, 1.03], [0, 1.04]],
  heavy: [[0, -.02], [.4, 0], [.45, .2], [.46, .4], [.44, .62], [.45, .8], [.42, .93], [.27, 1], [.12, 1.03], [0, 1.04]],
  thin: [[0, -.02], [.32, 0], [.3, .2], [.29, .4], [.34, .62], [.38, .8], [.36, .92], [.24, 1], [.1, 1.03], [0, 1.04]]
};
const torsoGeo = {};
for (const k in TORSO) torsoGeo[k] = new THREE.LatheGeometry(TORSO[k].map(p => V2(p[0], p[1])), 16, Math.PI);
const pelvisGeo = new THREE.SphereGeometry(1, 14, 10);
const sphereGeo = new THREE.SphereGeometry(1, 10, 8);
const skirtGeo = new THREE.CylinderGeometry(.75, 1, 1, 16, 1, true);
function headGeo(seed) {
  const g = new THREE.SphereGeometry(1, 22, 18), p = g.attributes.position, v = new THREE.Vector3();
  const jaw = R(.2, .45), nose = R(.08, .16), brow = R(.02, .07), skew = R(-.06, .06);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (v.y < -.15) v.x *= 1 - (-v.y - .15) * jaw;
    if (v.y < -.4 && v.z > 0) v.z += .06;
    if (v.z > .75 && Math.abs(v.x) < .2 && v.y > -.38 && v.y < .1) v.z += nose * (1 - Math.abs(v.x) / .2) * (1 - Math.abs(v.y + .14) / .24);
    if (v.z > .65 && v.y > .05 && v.y < .28) v.z += brow;
    for (const ex of [-.36, .36]) if (v.z > .7 && Math.abs(v.x - ex) < .17 && Math.abs(v.y - .02) < .12) v.z -= .05;
    if (v.z < 0) v.z *= .94;
    v.x += skew * v.y;
    v.multiplyScalar(1 + (Math.sin(v.x * 7 + seed) * Math.cos(v.y * 6 + seed * 2)) * .025);
    p.setXYZ(i, v.x, v.y * 1.12, v.z * 1.04);
  }
  g.computeVertexNormals();
  return g;
}
const HEADS = [0, 1, 2, 3, 4].map(i => headGeo(i * 1.7));
const capGeo = new THREE.SphereGeometry(1.07, 18, 10, 0, Math.PI * 2, 0, Math.PI * .46);
const longHairGeo = new THREE.CylinderGeometry(.95, 1.15, 1.9, 14, 1, true, Math.PI / 2, Math.PI);
const ponyGeo = new THREE.CylinderGeometry(.18, .06, 1.3, 8).translate(0, -.65, 0);
const footGeo = new THREE.SphereGeometry(1, 10, 8).translate(0, 0, .55);

/* ---------- build a random zombie body ---------- */
// Returns a rig of pivots (groups) and the list of hittable meshes.
function buildBody(type, owner) {
  const female = type !== 'B' && Math.random() < .38;
  const build = type === 'B' ? 'heavy' : female ? pick(['female', 'female', 'thin', 'heavy']) : pick(['male', 'male', 'heavy', 'thin', 'thin']);
  const bodyKind = build === 'heavy' && female ? 'heavy' : build;
  const si = Math.random() * SKINS.length | 0;
  const skin = type === 'B' ? bruteSkin : SKINS[si].mat;
  const face = pick(FACES[si]);
  const top = type === 'B' ? { s: 'tank', sleeve: 0, mat: bruteTop } : pick(female ? FEMALE_TOPS : MALE_TOPS);
  const skirt = female && Math.random() < .45;
  const shorts = !skirt && Math.random() < .15;
  const pants = pick(PANTS), shoes = Math.random() < .25 ? skin : pick(SHOES);
  const k = {
    h: female ? R(.9, .98) : R(.96, 1.08),
    wide: build === 'heavy' ? R(1.05, 1.15) : build === 'thin' ? R(.82, .92) : R(.95, 1.08),
    head: R(.92, 1.08), arm: R(.95, 1.1)
  };
  const m = [];
  const mesh = (geo, mat, part, parent) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; o.userData.z = owner; o.userData.part = part; parent.add(o); m.push(o); return o; };
  const grp = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const thighL = .44 * k.h, shinL = .44 * k.h, legR = (.075 + (build === 'heavy' ? .02 : 0)) * k.wide;
  const hipY = thighL + shinL + .07;
  const hips = grp(root, 0, hipY, 0);
  const hipW = (female ? .11 : .1) * k.wide;
  mesh(pelvisGeo, skirt ? skin : pants, 'body', hips).scale.set(.17 * k.wide * (female ? 1.08 : 1), .12, .12 * k.wide);
  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = grp(hips, s * hipW, -.02, 0);
    const legMat = skirt || shorts ? skin : pants;
    mesh(limbGeo(thighL, legR, legR * .72), shorts ? pants : legMat, 'limb', hip);
    const knee = grp(hip, 0, -thighL, 0);
    const shin = mesh(limbGeo(shinL, legR * .72, legR * .5), legMat, 'limb', knee);
    const ankle = grp(knee, 0, -shinL, 0);
    const foot = mesh(footGeo, shoes, 'limb', ankle); foot.scale.set(.05 * k.wide, .045, .11); foot.position.y = -.025;
    legs.push({ hip, knee, shin, foot });
  }
  if (skirt) { const sk = mesh(skirtGeo, pick(SKIRTS), 'body', hips); sk.scale.set(.2 * k.wide, R(.3, .45), .15 * k.wide); sk.position.y = -.12; }
  // torso
  const spine = grp(hips, 0, .06, 0);
  const tH = (female ? .5 : .56) * k.h, tW = (female ? .46 : .52) * k.wide;
  const torso = mesh(torsoGeo[bodyKind], top.mat, 'body', spine); torso.scale.set(tW, tH, tW * (build === 'heavy' ? .66 : .58));
  if (female) for (const s of [-1, 1]) { const b = mesh(sphereGeo, top.mat, 'body', spine); b.scale.set(.055, .05, .04); b.position.set(s * .062 * k.wide, tH * .7, tW * .58 * .28); }
  const neck = grp(spine, 0, tH * 1.02, 0);
  mesh(limbGeo(.09, .05, .055), skin, 'body', neck).position.y = .07;
  const headG = grp(neck, 0, .1, .01);
  const hs = .105 * k.head * (female ? .95 : 1);
  const head = mesh(pick(HEADS), face, 'head', headG); head.scale.setScalar(hs); head.position.y = hs * .9;
  // hair
  const hm = pick(HAIR);
  if (female) {
    const cap = mesh(capGeo, hm, 'head', head); cap.rotation.x = -.18;
    if (Math.random() < .7) { const lh = mesh(longHairGeo, hm, 'head', head); lh.position.set(0, -.55, -.08); lh.scale.set(1, R(.8, 1.2), .95); }
    else { const p = mesh(ponyGeo, hm, 'head', head); p.position.set(0, .3, -.95); p.rotation.x = .35; }
  } else if (Math.random() < .7 && type !== 'B') { const cap = mesh(capGeo, hm, 'head', head); cap.rotation.x = -.3 - R(0, .2); cap.scale.set(1, R(.55, 1), 1); }
  // arms
  const arms = [];
  const shoulderX = tW * .43, uL = .29 * k.h * k.arm, fL = .26 * k.h * k.arm, aR = (.052 + (build === 'heavy' ? .012 : 0)) * k.wide;
  const missing = type !== 'B' && Math.random() < .15 ? pick([-1, 1]) : 0;
  for (const s of [-1, 1]) {
    const sh = grp(spine, s * shoulderX, tH * .88, 0);
    mesh(limbGeo(uL, aR, aR * .8), top.sleeve >= 1 ? top.mat : skin, 'limb', sh);
    const el = grp(sh, 0, -uL, 0);
    let fore = null, hand = null;
    if (missing === s) { const st = mesh(sphereGeo, stumpMat, 'limb', el); st.scale.set(aR * .85, aR * .6, aR * .85); }
    else {
      fore = mesh(limbGeo(fL, aR * .8, aR * .58), top.sleeve >= 2 ? top.mat : skin, 'limb', el);
      hand = mesh(sphereGeo, skin, 'limb', el); hand.scale.set(aR * .75, aR * 1.6, aR * .45); hand.position.y = -fL - aR * 1.2;
    }
    arms.push({ sh, el, fore, hand });
  }
  root.scale.setScalar(type === 'B' ? 1.45 : 1);
  return { root, hips, spine, neck, headG, head, legs, arms, meshes: m, hipY, female, build };
}

export { SKINS, FACES, HAIR, PANTS, buildBody, limbGeo, stumpMat };
