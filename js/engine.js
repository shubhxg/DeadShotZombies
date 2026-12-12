// Three.js renderer, scene, camera and lights.

import * as THREE from './three.js';
import { byId, isTouch } from './utils.js';

const renderer = new THREE.WebGLRenderer({
  antialias: !isTouch,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = 'game-canvas';
byId('game-root').prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = 0x7f8386;
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.Fog(FOG, 22, 105);
const camera = new THREE.PerspectiveCamera(62, 1, 0.08, 500);
camera.rotation.order = 'YXZ';
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xd3dbe2, 0x4c4842, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dc, 0.7);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 140 });
sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);
const muzzle = new THREE.PointLight(0xffc070, 0, 10, 2);
scene.add(muzzle);

export { renderer, scene, camera, sun, muzzle };
