import * as THREE from './three.js';
import { camera, scene } from './engine.js';
import { blot, cv, splatShape } from './textures.js';
import { R } from './utils.js';

const bloodDecalTex = cv(128, 128, (g, w, h) => { splatShape(g, 64, 64, 26, 'rgba(110,4,4,.92)'); for (let i = 0; i < 6; i++) blot(g, R(40, 88), R(40, 88), R(6, 16), '#3a0000', .6); });
const holeTex = cv(64, 64, (g, w, h) => { blot(g, 32, 32, 26, '#000', .55); g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(32, 32, 7, 0, 7); g.fill(); });
const decalMatOpts = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 };
const groundBloodMat = new THREE.MeshLambertMaterial(Object.assign({ map: bloodDecalTex }, decalMatOpts));
const holeMat = new THREE.MeshBasicMaterial(Object.assign({ map: holeTex }, decalMatOpts));
const woundMat = new THREE.MeshBasicMaterial(Object.assign({ map: bloodDecalTex, color: 0xaa2222 }, decalMatOpts));
const planeGeo = new THREE.PlaneGeometry(1, 1);
const groundPool = [], holePool = [];
let gpi = 0, hpi = 0;
for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(planeGeo, groundBloodMat); m.rotation.x = -Math.PI / 2; m.visible = false; m.receiveShadow = true; scene.add(m); groundPool.push(m); }
for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(planeGeo, holeMat); m.visible = false; scene.add(m); holePool.push(m); }
function groundBlood(x, z, s) {
  const m = groundPool[gpi++ % groundPool.length]; m.visible = true;
  m.position.set(x, .012 + (gpi % 10) * .0012, z); m.rotation.z = R(0, 6); m.scale.set(s, s * R(.7, 1.2), 1);
}
const _n = new THREE.Vector3(), ZAX = new THREE.Vector3(0, 0, 1);
function bulletHole(hit) {
  if (!hit.face) return;
  const m = holePool[hpi++ % holePool.length]; m.visible = true;
  _n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
  m.position.copy(hit.point).addScaledVector(_n, .01);
  m.quaternion.setFromUnitVectors(ZAX, _n); m.scale.setScalar(R(.14, .2));
}
// particles
const PM = 900;
const pPos = new Float32Array(PM * 3), pCol = new Float32Array(PM * 3), pVel = new Float32Array(PM * 3), pLife = new Float32Array(PM);
for (let i = 0; i < PM; i++) pPos[i * 3 + 1] = -999;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const dotTex = cv(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.6, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .085, map: dotTex, vertexColors: true, transparent: true, alphaTest: .25, depthWrite: false }));
pts.frustumCulled = false; scene.add(pts);
let pIdx = 0;
function emit(p, dir, n, spread, speed, col, life, grav = 1) {
  for (let k = 0; k < n; k++) {
    const i = pIdx++ % PM, j = i * 3;
    pPos[j] = p.x; pPos[j + 1] = p.y; pPos[j + 2] = p.z;
    const s = speed * R(.4, 1.1);
    pVel[j] = (dir.x + R(-spread, spread)) * s; pVel[j + 1] = (dir.y + R(-spread, spread) + .3) * s; pVel[j + 2] = (dir.z + R(-spread, spread)) * s;
    const v = R(.75, 1.15); pCol[j] = col[0] * v; pCol[j + 1] = col[1] * v; pCol[j + 2] = col[2] * v;
    pLife[i] = life * R(.6, 1.2) * grav;
  }
}
const BLOOD = [.5, .02, .02], DUST = [.62, .6, .56], SPARK = [1, .8, .4];
function updParticles(dt) {
  for (let i = 0; i < PM; i++) {
    if (pLife[i] <= 0) continue;
    const j = i * 3; pLife[i] -= dt;
    pVel[j + 1] -= 9 * dt;
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
    if (pPos[j + 1] < .02) { pPos[j + 1] = .02; pVel[j] *= .3; pVel[j + 2] *= .3; pVel[j + 1] = 0; }
    if (pLife[i] <= 0) pPos[j + 1] = -999;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
// tracers
const tracers = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0 }));
  l.frustumCulled = false; scene.add(l); tracers.push({ l, t: 0 });
}
let tri = 0;
const _a = new THREE.Vector3();
function tracer(to) {
  const tr = tracers[tri++ % tracers.length];
  _a.set(.22, -.2, -.6); camera.localToWorld(_a);
  const p = tr.l.geometry.attributes.position.array;
  p[0] = _a.x; p[1] = _a.y; p[2] = _a.z; p[3] = to.x; p[4] = to.y; p[5] = to.z;
  tr.l.geometry.attributes.position.needsUpdate = true; tr.t = .06; tr.l.material.opacity = .8;
}

export { bloodDecalTex, holeTex, decalMatOpts, groundBloodMat, holeMat, woundMat, planeGeo, groundPool, holePool, gpi, hpi, groundBlood, _n, ZAX, bulletHole, PM, pPos, pCol, pVel, pLife, pGeo, dotTex, pts, pIdx, emit, BLOOD, DUST, SPARK, updParticles, tracers, tri, _a, tracer };
