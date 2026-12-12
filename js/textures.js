// Procedural canvas textures and the shared materials used to build the level.

import * as THREE from './three.js';
import { renderer } from './engine.js';
import { randomBetween, pick } from './utils.js';

/**
 * Draws on a new canvas and wraps it as a Three.js texture.
 * @param {number} width
 * @param {number} height
 * @param {(ctx: CanvasRenderingContext2D, width: number, height: number) => void} draw
 * @param {[number, number]} [repeat] tile count; makes the texture repeat
 * @returns {THREE.CanvasTexture}
 */

function makeCanvasTexture(width, height, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  draw(g, width, height);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/**
 * Sprinkles small random dots for grit and noise.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {number} count
 * @param {number} maxAlpha
 * @param {string[]} colors
 */

function paintSpeckles(ctx, width, height, count, maxAlpha, colors) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = Math.random() * maxAlpha;
    ctx.fillStyle = pick(colors);
    ctx.fillRect(
      Math.random() * width,
      Math.random() * height,
      randomBetween(1, 3),
      randomBetween(1, 3),
    );
  }
  ctx.globalAlpha = 1;
}

/**
 * Paints a soft round stain that fades out at the edge.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {string} color
 * @param {number} alpha
 */

function paintBlot(ctx, x, y, radius, color, alpha) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * Paints a blood-style splat: a blob with droplets around it.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {string} color
 */

function paintSplat(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx.fill();
  for (let i = 0; i < 10; i++) {
    const a = randomBetween(0, 6.28),
      d = radius * randomBetween(0.7, 1.9),
      rr = radius * randomBetween(0.08, 0.3);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, 7);
    ctx.fill();
  }
}

const concreteTex = makeCanvasTexture(
  512,
  512,
  (g, w, h) => {
    g.fillStyle = '#727375';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++)
      paintBlot(
        g,
        randomBetween(0, w),
        randomBetween(0, h),
        randomBetween(20, 100),
        pick(['#5b5c5e', '#86878a', '#585550', '#635e56']),
        0.4,
      );
    paintSpeckles(g, w, h, 12000, 0.28, ['#000', '#fff', '#3a3a3a']);
    g.strokeStyle = 'rgba(35,35,35,.55)';
    g.lineWidth = 3;
    for (let i = 0; i <= 2; i++) {
      g.beginPath();
      g.moveTo(i * 256, 0);
      g.lineTo(i * 256, h);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * 256);
      g.lineTo(w, i * 256);
      g.stroke();
    }
    g.strokeStyle = 'rgba(25,25,25,.6)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      let x = randomBetween(0, w),
        y = randomBetween(0, h);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += randomBetween(-16, 16);
        y += randomBetween(-16, 16);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 6; i++)
      paintBlot(g, randomBetween(0, w), randomBetween(0, h), randomBetween(10, 30), '#2b2726', 0.5);
  },
  [16, 30],
);

function corrugatedTexture(base, label, rust) {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 18) {
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(x, 0, 6, h);
      g.fillStyle = 'rgba(255,255,255,.11)';
      g.fillRect(x + 9, 0, 3, h);
    }
    for (let i = 0; i < 26; i++)
      paintBlot(
        g,
        randomBetween(0, w),
        randomBetween(h * 0.45, h),
        randomBetween(10, 55),
        pick(['#5b3a22', '#3d2b20', '#2a2a2a']),
        rust,
      );
    for (let i = 0; i < 18; i++) {
      g.fillStyle = 'rgba(95,52,25,.28)';
      g.fillRect(
        randomBetween(0, w),
        randomBetween(0, h * 0.4),
        randomBetween(2, 6),
        randomBetween(30, 140),
      );
    }
    paintSpeckles(g, w, h, 4000, 0.2, ['#000', '#fff']);
    g.strokeStyle = 'rgba(0,0,0,.55)';
    g.lineWidth = 12;
    g.strokeRect(0, 0, w, h);
    if (label) {
      g.font = 'bold 38px Arial,sans-serif';
      g.fillStyle = 'rgba(235,235,230,.72)';
      g.fillText(label, 44, 86);
      g.font = 'bold 16px Arial,sans-serif';
      g.fillText('DDKU ' + ((100000 + Math.random() * 899999) | 0), 44, 112);
    }
  });
}

const CONTAINER_COLORS = [
  ['#7b2b25', 'KESTREL LINE'],
  ['#2c4e7c', 'ORVIK SHIPPING'],
  ['#2f6c66', 'HALDANE'],
  ['#8c6a29', 'TAMSIN CARGO'],
  ['#5d6168', 'NORDHAL'],
  ['#a8602a', 'BRAXA'],
  ['#6b2e44', 'KESTREL LINE'],
  ['#33507a', 'ORVIK SHIPPING'],
];
const containerMaterials = CONTAINER_COLORS.map(
  ([c, l]) => new THREE.MeshLambertMaterial({ map: corrugatedTexture(c, l, 0.35) }),
);
const wallTex = corrugatedTexture('#6c7174', null, 0.25);
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
wallTex.repeat.set(6, 1);
const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });
const woodTex = makeCanvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#9b7748';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 42) {
    g.fillStyle = pick(['#a37f4e', '#8f6c40', '#b08a57']);
    g.fillRect(0, y, w, 38);
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(0, y + 38, w, 4);
  }
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = 'rgba(60,40,20,.25)';
    g.beginPath();
    const y = randomBetween(0, h);
    g.moveTo(0, y);
    g.bezierCurveTo(
      80,
      y + randomBetween(-6, 6),
      160,
      y + randomBetween(-6, 6),
      w,
      y + randomBetween(-4, 4),
    );
    g.stroke();
  }
  g.strokeStyle = '#5a4128';
  g.lineWidth = 14;
  g.strokeRect(0, 0, w, h);
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, h);
  g.stroke();
  paintSpeckles(g, w, h, 2000, 0.2, ['#000']);
});
const crateMat = new THREE.MeshLambertMaterial({ map: woodTex });
const fenceTex = makeCanvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = '#b8a27c';
  g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = pick(['#c2ab84', '#a8916c', '#b59d76']);
    g.fillRect(x, 0, 30, h);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(x + 30, 0, 2, h);
  }
  paintSpeckles(g, w, h, 1500, 0.25, ['#000', '#5a4128']);
});

function barrelTex(c) {
  return makeCanvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.35)';
    [14, 60, 106].forEach((y) => g.fillRect(0, y, w, 7));
    for (let i = 0; i < 12; i++)
      paintBlot(g, randomBetween(0, w), randomBetween(0, h), randomBetween(5, 20), '#3b2416', 0.5);
    paintSpeckles(g, w, h, 600, 0.3, ['#000']);
  });
}

const barrelMats = [
  new THREE.MeshLambertMaterial({ map: barrelTex('#8f1f17') }),
  new THREE.MeshLambertMaterial({ map: barrelTex('#2a5f8c') }),
  new THREE.MeshLambertMaterial({ map: barrelTex('#3d8fa3') }),
];
const hazTex = makeCanvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#d9d9d6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2c21b';
  g.beginPath();
  g.moveTo(64, 12);
  g.lineTo(118, 110);
  g.lineTo(10, 110);
  g.closePath();
  g.fill();
  g.strokeStyle = '#111';
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = '#111';
  g.font = 'bold 60px Arial';
  g.textAlign = 'center';
  g.fillText('!', 64, 98);
});
const hazMat = new THREE.MeshLambertMaterial({ map: hazTex });
const hullTex = makeCanvasTexture(512, 256, (g, w, h) => {
  g.fillStyle = '#7b7f83';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++)
    paintBlot(
      g,
      randomBetween(0, w),
      randomBetween(0, h),
      randomBetween(15, 60),
      pick(['#5a3a24', '#505357', '#8a8d90']),
      0.35,
    );
  for (let x = 20; x < w; x += 40) {
    g.fillStyle = '#222';
    g.beginPath();
    g.arc(x, 70, 7, 0, 7);
    g.fill();
  }
  g.fillStyle = '#5b2420';
  g.fillRect(0, h * 0.78, w, h * 0.22);
  paintSpeckles(g, w, h, 5000, 0.2, ['#000', '#fff']);
});
const hullMat = new THREE.MeshLambertMaterial({ map: hullTex });
const yellowMat = new THREE.MeshLambertMaterial({ color: 0xc99a1e });
const redSteel = new THREE.MeshLambertMaterial({ color: 0x8e2a22 });
const blueSteel = new THREE.MeshLambertMaterial({ color: 0x2b55a0 });
const orangeSteel = new THREE.MeshLambertMaterial({ color: 0xd06a1a });
const greySteel = new THREE.MeshLambertMaterial({ color: 0x55595d });
const jerseyMat = new THREE.MeshLambertMaterial({
  map: makeCanvasTexture(128, 64, (g, w, h) => {
    g.fillStyle = '#a3a19b';
    g.fillRect(0, 0, w, h);
    paintSpeckles(g, w, h, 1500, 0.3, ['#000', '#fff']);
    g.fillStyle = 'rgba(200,40,30,.8)';
    for (let x = -20; x < w; x += 36) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 18, 0);
      g.lineTo(x + 38, h * 0.4);
      g.lineTo(x + 20, h * 0.4);
      g.fill();
    }
  }),
});

const skyTex = makeCanvasTexture(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#30353c');
  gr.addColorStop(0.3, '#555b63');
  gr.addColorStop(0.5, '#8a8e90');
  gr.addColorStop(1, '#7c8083');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 320; i++) {
    const y = randomBetween(0, h * 0.5);
    paintBlot(
      g,
      randomBetween(0, w),
      y,
      randomBetween(25, 110),
      pick(['#3f444b', '#5b6067', '#b6b8b6', '#8d9196']),
      randomBetween(0.15, 0.35),
    );
  }
});

export {
  makeCanvasTexture,
  paintSpeckles,
  paintBlot,
  paintSplat,
  concreteTex,
  containerMaterials,
  wallMat,
  crateMat,
  fenceTex,
  barrelMats,
  hazMat,
  hullMat,
  yellowMat,
  redSteel,
  blueSteel,
  orangeSteel,
  greySteel,
  jerseyMat,
  skyTex,
};
