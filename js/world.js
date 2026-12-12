// Builds the stage: container yard, gantry crane, ship, warehouse and props.

import * as THREE from './three.js';
import { scene } from './engine.js';
import {
  barrelMats,
  blueSteel,
  concreteTex,
  containerMaterials,
  crateMat,
  fenceTex,
  greySteel,
  hazMat,
  hullMat,
  jerseyMat,
  orangeSteel,
  redSteel,
  skyTex,
  wallMat,
  yellowMat,
} from './textures.js';
import { randomBetween } from './utils.js';

const shootableStatics = [];

function addStatic(mesh, cast = true, rec = true, shoot = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = rec;
  scene.add(mesh);
  if (shoot) shootableStatics.push(mesh);
  return mesh;
}

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(320, 32, 16),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
);
scene.add(sky);
const ground = addStatic(
  new THREE.Mesh(
    new THREE.PlaneGeometry(160, 300),
    new THREE.MeshLambertMaterial({ map: concreteTex }),
  ),
  false,
  true,
);
ground.rotation.x = -Math.PI / 2;
ground.position.z = -60;

const CONTAINER_20FT = new THREE.BoxGeometry(2.44, 2.6, 6.1),
  CONTAINER_40FT = new THREE.BoxGeometry(2.44, 2.6, 12.2);
let containerCount = 0;

function addContainer(x, y, z, rot, long = true, m) {
  const mesh = new THREE.Mesh(
    long ? CONTAINER_40FT : CONTAINER_20FT,
    m != null
      ? containerMaterials[m]
      : containerMaterials[(containerCount++ * 5 + 3) % containerMaterials.length],
  );
  mesh.position.set(x, y * 2.6 + 1.3, z);
  mesh.rotation.y = rot;
  return addStatic(mesh);
}
// a row of 40ft containers along z at x, from z0 to z1, h high (random)

function containerRowAlongZ(x, z0, z1, hmin, hmax) {
  for (let z = z0; z > z1; z -= 12.4) {
    const n = Math.round(randomBetween(hmin, hmax));
    for (let k = 0; k < n; k++)
      addContainer(x + randomBetween(-0.15, 0.15), k, z - 6.1, randomBetween(-0.02, 0.02));
  }
}

function containerRowAlongX(z, x0, x1, hmin, hmax) {
  for (let x = x0; x < x1 - 2; x += 12.4) {
    const n = Math.round(randomBetween(hmin, hmax));
    for (let k = 0; k < n; k++)
      addContainer(
        x + 6.1,
        k,
        z + randomBetween(-0.15, 0.15),
        Math.PI / 2 + randomBetween(-0.02, 0.02),
      );
  }
}

const crateGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);

function crate(x, z, s = 1, y = 0, r = randomBetween(-0.3, 0.3)) {
  const m = new THREE.Mesh(crateGeo, crateMat);
  m.scale.setScalar(s);
  m.position.set(x, y + 0.6 * s, z);
  m.rotation.y = r;
  return addStatic(m);
}

const barrelGeo = new THREE.CylinderGeometry(0.36, 0.36, 1.05, 14);

function barrel(x, z, m) {
  const b = new THREE.Mesh(barrelGeo, barrelMats[m == null ? (Math.random() * 3) | 0 : m]);
  b.position.set(x, 0.525, z);
  b.rotation.y = randomBetween(0, 6);
  return addStatic(b);
}

function addBox(w, h, d, mat, x, y, z, ry = 0, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return addStatic(m, cast);
}

function jersey(x, z, r) {
  addBox(0.6, 0.8, 3, jerseyMat, x, 0.4, z, r);
}

function fence(x, z, r, len) {
  const t = fenceTex.clone();
  t.needsUpdate = true;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(len / 4, 1);
  addBox(len, 2.2, 0.12, new THREE.MeshLambertMaterial({ map: t }), x, 1.1, z, r);
}

function lamp(x, z) {
  addBox(0.18, 9, 0.18, greySteel, x, 4.5, z);
  addBox(1.6, 0.12, 0.12, greySteel, x + (x < 0 ? 0.7 : -0.7), 9, z);
  addBox(
    0.6,
    0.18,
    0.35,
    new THREE.MeshBasicMaterial({ color: 0xfff6d0 }),
    x + (x < 0 ? 1.3 : -1.3),
    8.9,
    z,
    0,
    false,
  );
}

function sign(x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), hazMat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  scene.add(m);
}

// outer walls of containers
containerRowAlongZ(-23, 14, -86, 2, 3);
containerRowAlongZ(23, 14, -86, 2, 3);
containerRowAlongZ(-26, 14, -86, 3, 4);
containerRowAlongZ(26, 14, -86, 3, 4);
containerRowAlongX(14, -24, 24, 2, 3);
// cross row 1 (gap in middle)
for (const [x0, x1] of [
  [-22, -4.5],
  [4.5, 22],
])
  for (let x = x0; x < x1 - 4; x += 6.3) {
    const n = Math.round(randomBetween(1, 2));
    for (let k = 0; k < n; k++) addContainer(x + 3.05, k, -38.5, Math.PI / 2, false);
  }
// cross row 2 before warehouse yard
for (const [x0, x1] of [
  [-22, -5],
  [5, 22],
])
  for (let x = x0; x < x1 - 4; x += 6.3) {
    const n = Math.round(randomBetween(1, 3));
    for (let k = 0; k < n; k++) addContainer(x + 3.05, k, -82, Math.PI / 2, false);
  }

// CP1 props
addContainer(-15, 0, -16, 0.06, true, 0);
addContainer(-15, 1, -16.4, 0.04, true, 3);
addContainer(15.5, 0, -18, -0.05, true, 1);
addContainer(15.3, 0, -9, Math.PI / 2 + 0.05, false, 5);
crate(-8.5, -6.5);
crate(-9.7, -7.3, 0.9);
crate(-9, -6.9, 0.8, 1.2);
crate(12.5, -23.5, 1.1);
crate(12.2, -25.3, 0.9);
barrel(8.6, -6.2, 0);
barrel(9.4, -5.4, 1);
barrel(-6.5, -24, 0);
jersey(-4.5, -3, 0.25);
jersey(4.5, -3, -0.25);
fence(-20.4, -28, Math.PI / 2, 8);
fence(20.4, -6, Math.PI / 2, 6);
sign(-13.74, 1.6, -16, Math.PI / 2);
sign(14.25, 1.5, -18, -Math.PI / 2);
lamp(-20.5, -12);
lamp(20.5, -26);
// CP2 props + crane
for (const x of [-12.5, 12.5]) for (const z of [-58, -68]) addBox(1, 20, 1, yellowMat, x, 10, z);
addBox(28, 1.6, 1.2, yellowMat, 0, 20.4, -58);
addBox(28, 1.6, 1.2, yellowMat, 0, 20.4, -68);
addBox(1, 1.4, 11, yellowMat, -12.5, 19, -63);
addBox(1, 1.4, 11, yellowMat, 12.5, 19, -63);
addBox(3, 2.6, 3, greySteel, 4, 18.4, -63);
addBox(0.08, 12, 0.08, greySteel, 4, 11, -63, 0, false);
addContainer(4, 1.55, -63, 0, true, 6);
addContainer(-16, 0, -54, 0, true, 2);
addContainer(-16, 1, -54.2, 0, false, 4);
addContainer(18.2, 0, -55, 0.04, true, 7);
addContainer(18.2, 1, -55, 0.04, true, 0);
addContainer(18.2, 2, -55.2, 0.08, true, 5);
crate(-9, -50);
crate(-10.4, -51.2, 1.1);
barrel(9.3, -49.5);
barrel(10, -50.6);
barrel(8.7, -50.9, 2);
jersey(-5, -46.5, 0.3);
jersey(5.5, -47, -0.2);
fence(-20.4, -66, Math.PI / 2, 9);
crate(16, -76, 1.3);
crate(17.2, -75.2);
lamp(-20.5, -50);
lamp(20.5, -70);
sign(-14.75, 1.6, -54, Math.PI / 2);
// distant ship hull + cranes beyond walls
addBox(16, 15, 120, hullMat, -46, 7.5, -50, 0, false);
addBox(10, 6, 20, greySteel, -46, 18, -20, 0, false);
addBox(1, 30, 1, orangeSteel, 40, 15, -40, 0, false);
addBox(1, 30, 1, orangeSteel, 48, 15, -40, 0, false);
addBox(1, 1, 40, orangeSteel, 44, 30, -40, 0, false);
addBox(1, 26, 1, orangeSteel, 42, 13, -95, 0, false);
addBox(14, 1, 1, orangeSteel, 36, 26, -95, 0, false);

// warehouse
const WAREHOUSE_FRONT_Z = -86,
  WAREHOUSE_BACK_Z = -132,
  WAREHOUSE_HALF_WIDTH = 18,
  WAREHOUSE_HEIGHT = 9;
addBox(
  0.4,
  WAREHOUSE_HEIGHT,
  WAREHOUSE_FRONT_Z - WAREHOUSE_BACK_Z,
  wallMat,
  -WAREHOUSE_HALF_WIDTH,
  WAREHOUSE_HEIGHT / 2,
  (WAREHOUSE_FRONT_Z + WAREHOUSE_BACK_Z) / 2,
);
addBox(
  0.4,
  WAREHOUSE_HEIGHT,
  WAREHOUSE_FRONT_Z - WAREHOUSE_BACK_Z,
  wallMat,
  WAREHOUSE_HALF_WIDTH,
  WAREHOUSE_HEIGHT / 2,
  (WAREHOUSE_FRONT_Z + WAREHOUSE_BACK_Z) / 2,
);
addBox(
  WAREHOUSE_HALF_WIDTH * 2,
  WAREHOUSE_HEIGHT,
  0.4,
  wallMat,
  0,
  WAREHOUSE_HEIGHT / 2,
  WAREHOUSE_BACK_Z,
);
addBox(
  WAREHOUSE_HALF_WIDTH - 5,
  WAREHOUSE_HEIGHT,
  0.4,
  wallMat,
  -(WAREHOUSE_HALF_WIDTH + 5) / 2,
  WAREHOUSE_HEIGHT / 2,
  WAREHOUSE_FRONT_Z,
);
addBox(
  WAREHOUSE_HALF_WIDTH - 5,
  WAREHOUSE_HEIGHT,
  0.4,
  wallMat,
  (WAREHOUSE_HALF_WIDTH + 5) / 2,
  WAREHOUSE_HEIGHT / 2,
  WAREHOUSE_FRONT_Z,
);
addBox(
  10,
  WAREHOUSE_HEIGHT - 5,
  0.4,
  wallMat,
  0,
  5 + (WAREHOUSE_HEIGHT - 5) / 2,
  WAREHOUSE_FRONT_Z,
);
addBox(
  WAREHOUSE_HALF_WIDTH * 2 + 1,
  0.3,
  WAREHOUSE_FRONT_Z - WAREHOUSE_BACK_Z + 1,
  greySteel,
  0,
  WAREHOUSE_HEIGHT + 0.15,
  (WAREHOUSE_FRONT_Z + WAREHOUSE_BACK_Z) / 2,
  0,
  true,
);
for (let z = WAREHOUSE_FRONT_Z - 6; z > WAREHOUSE_BACK_Z + 3; z -= 10) {
  const sk = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 3),
    new THREE.MeshBasicMaterial({ color: 0xe8eef2 }),
  );
  sk.rotation.x = Math.PI / 2;
  sk.position.set(-6, WAREHOUSE_HEIGHT - 0.02, z);
  scene.add(sk);
  const sk2 = sk.clone();
  sk2.position.x = 6;
  scene.add(sk2);
}
for (let z = WAREHOUSE_FRONT_Z - 5; z > WAREHOUSE_BACK_Z; z -= 12)
  for (const x of [-8.5, 8.5])
    addBox(0.45, WAREHOUSE_HEIGHT, 0.45, redSteel, x, WAREHOUSE_HEIGHT / 2, z);
for (let z = WAREHOUSE_FRONT_Z - 5; z > WAREHOUSE_BACK_Z; z -= 12)
  addBox(WAREHOUSE_HALF_WIDTH * 2, 0.5, 0.3, greySteel, 0, WAREHOUSE_HEIGHT - 0.4, z, 0, false);

function rack(x, z0, z1) {
  for (let z = z0; z > z1; z -= 3) {
    addBox(0.12, 4.6, 0.12, blueSteel, x - 0.55, 2.3, z, 0, false);
    addBox(0.12, 4.6, 0.12, blueSteel, x + 0.55, 2.3, z, 0, false);
  }
  for (const y of [0.2, 1.7, 3.2]) {
    addBox(0.12, 0.15, z0 - z1, orangeSteel, x - 0.55, y, (z0 + z1) / 2, 0, false);
    addBox(0.12, 0.15, z0 - z1, orangeSteel, x + 0.55, y, (z0 + z1) / 2, 0, false);
    for (let z = z0 - 1; z > z1 + 0.5; z -= randomBetween(1.1, 2))
      if (Math.random() < 0.8)
        crate(
          x + randomBetween(-0.1, 0.1),
          z,
          randomBetween(0.75, 1.05),
          y + 0.08,
          randomBetween(-0.15, 0.15),
        );
  }
}
rack(-15.8, -110, -129);
rack(15.8, -110, -129);
crate(-2, -130.6);
crate(2.5, -130.8);
crate(-1.6, -130.6, 0.9, 1.2);
barrel(-5.5, -95, 0);
barrel(-6.2, -95.8, 0);
barrel(6, -93.6, 2);
barrel(6.6, -94.5, 1);
crate(-12, -92, 1.2);
crate(12.5, -91, 1.1);
crate(12.8, -92.4, 0.9, 1.1);
addContainer(-13.5, 0, -119, 0, false, 3);
sign(-WAREHOUSE_HALF_WIDTH + 0.25, 2.2, -100, Math.PI / 2);
sign(WAREHOUSE_HALF_WIDTH - 0.25, 2.2, -104, -Math.PI / 2);
// side doors (dark openings)
const doorMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
for (const s of [-1, 1]) {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4), doorMat);
  d.position.set(s * (WAREHOUSE_HALF_WIDTH - 0.22), 2, -106);
  d.rotation.y = (-s * Math.PI) / 2;
  scene.add(d);
}
// interior light
const inLight = new THREE.PointLight(0xfff1d6, 0.7, 40, 1.4);
inLight.position.set(0, 7.5, -108);
scene.add(inLight);

export { shootableStatics, sky, ground };
