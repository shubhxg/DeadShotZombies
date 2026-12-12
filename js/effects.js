// Visual effects: blood and bullet-hole decals, particles and bullet tracers.

import * as THREE from './three.js';
import { camera, scene } from './engine.js';
import { paintBlot, makeCanvasTexture, paintSplat } from './textures.js';
import { randomBetween } from './utils.js';

const bloodDecalTex = makeCanvasTexture(128, 128, (g, w, h) => {
  paintSplat(g, 64, 64, 26, 'rgba(110,4,4,.92)');
  for (let i = 0; i < 6; i++)
    paintBlot(
      g,
      randomBetween(40, 88),
      randomBetween(40, 88),
      randomBetween(6, 16),
      '#3a0000',
      0.6,
    );
});
const holeTex = makeCanvasTexture(64, 64, (g, w, h) => {
  paintBlot(g, 32, 32, 26, '#000', 0.55);
  g.fillStyle = '#0a0a0a';
  g.beginPath();
  g.arc(32, 32, 7, 0, 7);
  g.fill();
});
const decalMatOpts = {
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -4,
};
const groundBloodMat = new THREE.MeshLambertMaterial(
  Object.assign({ map: bloodDecalTex }, decalMatOpts),
);
const holeMat = new THREE.MeshBasicMaterial(Object.assign({ map: holeTex }, decalMatOpts));
const woundMat = new THREE.MeshBasicMaterial(
  Object.assign({ map: bloodDecalTex, color: 0xaa2222 }, decalMatOpts),
);
const planeGeo = new THREE.PlaneGeometry(1, 1);
const groundPool = [],
  holePool = [];
let nextGroundDecal = 0,
  nextHoleDecal = 0;
for (let i = 0; i < 70; i++) {
  const m = new THREE.Mesh(planeGeo, groundBloodMat);
  m.rotation.x = -Math.PI / 2;
  m.visible = false;
  m.receiveShadow = true;
  scene.add(m);
  groundPool.push(m);
}
for (let i = 0; i < 40; i++) {
  const m = new THREE.Mesh(planeGeo, holeMat);
  m.visible = false;
  scene.add(m);
  holePool.push(m);
}

/**
 * Places a blood pool decal on the ground, reusing the oldest one.
 * @param {number} x world x
 * @param {number} z world z
 * @param {number} size width in meters
 */

function groundBlood(x, z, size) {
  const m = groundPool[nextGroundDecal++ % groundPool.length];
  m.visible = true;
  m.position.set(x, 0.012 + (nextGroundDecal % 10) * 0.0012, z);
  m.rotation.z = randomBetween(0, 6);
  m.scale.set(size, size * randomBetween(0.7, 1.2), 1);
}

const tmpNormal = new THREE.Vector3(),
  Z_AXIS = new THREE.Vector3(0, 0, 1);

/**
 * Leaves a bullet hole decal where a shot hit a wall or the ground.
 * @param {THREE.Intersection} hit raycast hit
 */

function bulletHole(hit) {
  if (!hit.face) return;
  const m = holePool[nextHoleDecal++ % holePool.length];
  m.visible = true;
  tmpNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
  m.position.copy(hit.point).addScaledVector(tmpNormal, 0.01);
  m.quaternion.setFromUnitVectors(Z_AXIS, tmpNormal);
  m.scale.setScalar(randomBetween(0.14, 0.2));
}
// particles
const MAX_PARTICLES = 900;
const particlePositions = new Float32Array(MAX_PARTICLES * 3),
  particleColors = new Float32Array(MAX_PARTICLES * 3),
  particleVelocities = new Float32Array(MAX_PARTICLES * 3),
  particleLife = new Float32Array(MAX_PARTICLES);
for (let i = 0; i < MAX_PARTICLES; i++) particlePositions[i * 3 + 1] = -999;
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
const particleTexture = makeCanvasTexture(32, 32, (g) => {
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(0.6, 'rgba(255,255,255,.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
});
const particlePoints = new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({
    size: 0.085,
    map: particleTexture,
    vertexColors: true,
    transparent: true,
    alphaTest: 0.25,
    depthWrite: false,
  }),
);
particlePoints.frustumCulled = false;
scene.add(particlePoints);
let nextParticle = 0;

/**
 * Sprays particles (blood, dust or sparks) from a point.
 * @param {THREE.Vector3} origin
 * @param {THREE.Vector3} direction main spray direction
 * @param {number} count how many particles
 * @param {number} spread random spread added to the direction
 * @param {number} speed launch speed in m/s
 * @param {number[]} color RGB from 0 to 1
 * @param {number} life seconds before a particle disappears
 * @param {number} [lifeScale=1] multiplier for life
 */

function emitParticles(origin, direction, count, spread, speed, color, life, lifeScale = 1) {
  for (let k = 0; k < count; k++) {
    const i = nextParticle++ % MAX_PARTICLES,
      j = i * 3;
    particlePositions[j] = origin.x;
    particlePositions[j + 1] = origin.y;
    particlePositions[j + 2] = origin.z;
    const s = speed * randomBetween(0.4, 1.1);
    particleVelocities[j] = (direction.x + randomBetween(-spread, spread)) * s;
    particleVelocities[j + 1] = (direction.y + randomBetween(-spread, spread) + 0.3) * s;
    particleVelocities[j + 2] = (direction.z + randomBetween(-spread, spread)) * s;
    const v = randomBetween(0.75, 1.15);
    particleColors[j] = color[0] * v;
    particleColors[j + 1] = color[1] * v;
    particleColors[j + 2] = color[2] * v;
    particleLife[i] = life * randomBetween(0.6, 1.2) * lifeScale;
  }
}

const BLOOD = [0.5, 0.02, 0.02],
  DUST = [0.62, 0.6, 0.56],
  SPARK = [1, 0.8, 0.4];

/**
 * Moves particles with gravity and retires old ones. Call once per frame.
 * @param {number} dt seconds since the last frame
 */

function updateParticles(dt) {
  for (let i = 0; i < MAX_PARTICLES; i++) {
    if (particleLife[i] <= 0) continue;
    const j = i * 3;
    particleLife[i] -= dt;
    particleVelocities[j + 1] -= 9 * dt;
    particlePositions[j] += particleVelocities[j] * dt;
    particlePositions[j + 1] += particleVelocities[j + 1] * dt;
    particlePositions[j + 2] += particleVelocities[j + 2] * dt;
    if (particlePositions[j + 1] < 0.02) {
      particlePositions[j + 1] = 0.02;
      particleVelocities[j] *= 0.3;
      particleVelocities[j + 2] *= 0.3;
      particleVelocities[j + 1] = 0;
    }
    if (particleLife[i] <= 0) particlePositions[j + 1] = -999;
  }
  particleGeometry.attributes.position.needsUpdate = true;
  particleGeometry.attributes.color.needsUpdate = true;
}
// tracers
const tracers = [];
for (let i = 0; i < 16; i++) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const l = new THREE.Line(
    g,
    new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0 }),
  );
  l.frustumCulled = false;
  scene.add(l);
  tracers.push({ l, t: 0 });
}

let nextTracer = 0;
const tmpVector = new THREE.Vector3();

/**
 * Draws a short-lived bullet tracer from the gun to a point.
 * @param {THREE.Vector3} target
 */

function drawTracer(target) {
  const tr = tracers[nextTracer++ % tracers.length];
  tmpVector.set(0.22, -0.2, -0.6);
  camera.localToWorld(tmpVector);
  const p = tr.l.geometry.attributes.position.array;
  p[0] = tmpVector.x;
  p[1] = tmpVector.y;
  p[2] = tmpVector.z;
  p[3] = target.x;
  p[4] = target.y;
  p[5] = target.z;
  tr.l.geometry.attributes.position.needsUpdate = true;
  tr.t = 0.06;
  tr.l.material.opacity = 0.8;
}

export {
  woundMat,
  groundPool,
  holePool,
  groundBlood,
  tmpNormal,
  Z_AXIS,
  bulletHole,
  emitParticles,
  BLOOD,
  DUST,
  SPARK,
  updateParticles,
  tracers,
  tmpVector,
  drawTracer,
};
