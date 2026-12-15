// How zombies move and fight: gaits, animation, AI, damage and death.

import * as THREE from './three.js';
import { sounds } from './audio.js';
import { BLOOD, DUST, Z_AXIS, tmpVector, emitParticles, groundBlood, woundMat } from './effects.js';
import { scene } from './engine.js';
import { DIFFICULTIES, game, player } from './game.js';
import { showFloatingText, updateHud } from './hud.js';
import { shared } from './state.js';
import { randomBetween, lerp, pick } from './utils.js';
import { damagePlayer } from './weapons.js';
import { buildBody, stumpMat } from './zombie-looks.js';

// Zombie types, used by the wave strings in game.js:
// w walker (random gait), r runner, c crawler, B brute
const TYPES = {
  w: { hp: 100, dmg: 7, atk: 1.05, score: 100, cash: 5 },
  r: { hp: 70, dmg: 5, atk: 0.9, score: 150, cash: 8 },
  c: { hp: 60, dmg: 4, atk: 1.1, score: 120, cash: 6 },
  B: { hp: 1100, dmg: 20, atk: 1.7, score: 1000, cash: 50 },
};
// how each gait moves: speed range in m/s
const GAITS = {
  shamble: [1.3, 1.9],
  limp: [1.4, 1.8],
  drag: [1.25, 1.6],
  stagger: [1.1, 1.6],
  hunch: [1.4, 2.0],
  run: [3.8, 4.8],
  crawl: [1.5, 1.9],
  brute: [1.45, 1.7],
};
const RISE_TIME = 0.8;
const RISE_DEPTH = 0.5;
const WALKER_GAITS = ['shamble', 'shamble', 'limp', 'drag', 'stagger', 'hunch'];
const woundGeo = new THREE.PlaneGeometry(0.18, 0.18);
const tmpScale = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);

const zombies = [];

/**
 * One zombie: picks a random gait, builds a random body, walks or crawls to the player and attacks.
 * Creating one adds it to the scene and to the zombies list.
 */

class Zombie {
  constructor(type, x, z) {
    this.type = type;
    this.T = TYPES[type];
    this.hp = this.T.hp;
    this.gait =
      type === 'r' ? 'run' : type === 'c' ? 'crawl' : type === 'B' ? 'brute' : pick(WALKER_GAITS);
    this.speed = randomBetween(...GAITS[this.gait]) * DIFFICULTIES[game.difficulty].speed;
    const b = (this.b = buildBody(type, this));
    this.g = b.root;
    this.meshes = b.meshes;
    this.head = b.head;
    this.s = type === 'B' ? 1.45 : 1;
    if (this.gait === 'crawl' && Math.random() < 0.55)
      for (const L of b.legs) if (Math.random() < 0.8) this.cut(L.knee, 0.07);
    this.arms =
      this.gait === 'run'
        ? 'pump'
        : this.gait === 'crawl'
          ? 'crawl'
          : this.gait === 'hunch'
            ? 'hang'
            : type === 'B'
              ? 'hang'
              : pick(['reach', 'reach', 'one', 'hang', 'claw']);
    this.bias = [randomBetween(-0.25, 0.15), randomBetween(-0.25, 0.15)];
    this.bad = Math.random() < 0.5 ? 0 : 1;
    this.lean = this.gait === 'run' ? 0.38 : randomBetween(0.04, 0.2);
    this.tilt = randomBetween(-0.35, 0.35);
    this.seed = randomBetween(0, 100);
    this.ph = randomBetween(0, 6);
    this.mv = 0;
    this.t = 0;
    this.state = 'walk';
    this.atkT = randomBetween(0.2, 0.6);
    this.swing = 0;
    this.hitT = 0;
    this.dT = 0;
    this.stumble = 0;
    this.groanT = randomBetween(1, 6);
    this.alive = true;
    this.wounds = 0;
    this.g.position.set(x, 0, z);
    // Crawlers spawn close by, so they claw their way up out of the ground instead of popping in
    this.rise = 0;
    if (this.gait === 'crawl') {
      this.rise = RISE_TIME;
      this.g.position.y = -RISE_DEPTH;
      emitParticles(this.g.position.clone().setY(0.05), UP, 26, 1.2, 1.6, DUST, 0.9);
    }
    this.g.rotation.y = Math.atan2(player.x - x, player.z - z);
    scene.add(this.g);
    zombies.push(this);
  }
  // remove a limb from the knee or elbow down and leave a bloody stump
  cut(group, r) {
    const parent = group.parent;
    parent.remove(group);
    this.meshes = this.meshes.filter((m) => {
      let o = m;
      while (o && o !== group) o = o.parent;
      return !o;
    });
    const st = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), stumpMat);
    st.scale.y = 0.6;
    st.position.copy(group.position);
    st.castShadow = true;
    st.userData.z = this;
    st.userData.part = 'limb';
    parent.add(st);
    this.meshes.push(st);
  }
  damage(amt, hit, isHead, dir) {
    if (!this.alive) return;
    this.hp -= amt;
    emitParticles(hit.point, dir, isHead ? 34 : 20, 0.7, 3.4, BLOOD, 0.9);
    tmpVector.copy(dir).negate();
    emitParticles(hit.point, tmpVector, 8, 0.9, 1.6, BLOOD, 0.6);
    if (this.wounds < 8) {
      const w = new THREE.Mesh(woundGeo, woundMat);
      const obj = hit.object;
      const lp = obj.worldToLocal(hit.point.clone());
      const n = hit.face ? hit.face.normal : new THREE.Vector3(0, 0, 1);
      w.position.copy(lp).addScaledVector(n, 0.006);
      w.quaternion.setFromUnitVectors(Z_AXIS, n);
      tmpScale.setFromMatrixScale(obj.matrixWorld);
      w.scale.set(
        randomBetween(0.5, 1) / tmpScale.x,
        randomBetween(0.5, 1) / tmpScale.y,
        1 / tmpScale.z,
      );
      obj.add(w);
      this.wounds++;
    }
    sounds.hit();
    if (this.hp <= 0) this.kill(isHead, hit);
    else {
      this.hitT = this.type === 'B' ? 0.12 : 0.28;
      if (Math.random() < 0.6)
        groundBlood(
          this.g.position.x + randomBetween(-0.4, 0.4),
          this.g.position.z + randomBetween(-0.4, 0.4),
          randomBetween(0.3, 0.6),
        );
    }
  }
  kill(isHead, hit) {
    this.alive = false;
    this.state = 'die';
    this.dT = 0;
    if (isHead && this.type !== 'B') {
      const hp = new THREE.Vector3();
      this.head.getWorldPosition(hp);
      this.b.headG.visible = false;
      emitParticles(hp, UP, 60, 1, 3.5, BLOOD, 1.1);
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), stumpMat);
      st.position.y = 0.12;
      this.b.neck.add(st);
    }
    const pts = Math.round(this.T.score * (isHead ? 1.5 : 1)),
      cash = this.T.cash + (isHead ? 5 : 0);
    game.score += pts;
    game.cash += cash;
    shared.checkpointStats.kills++;
    if (isHead) shared.checkpointStats.heads++;
    game.kills++;
    if (isHead) game.heads++;
    showFloatingText(hit.point, isHead ? 'HEADSHOT +' + pts : '+' + pts, isHead);
    groundBlood(this.g.position.x, this.g.position.z, randomBetween(1, 1.6) * this.s);
    this.fall = Math.random() < 0.5 ? -1 : 1;
    sounds.die(this.type === 'B');
    updateHud();
  }
  dispose() {
    scene.remove(this.g);
    this.g.traverse((o) => {
      if (o.geometry && o.geometry.userData.own) o.geometry.dispose();
    });
  }

  update(dt) {
    const g = this.g;
    this.t += dt;
    if (this.state === 'die' || this.state === 'gone') return this.dying(dt);
    if (this.rise > 0) {
      this.rise = Math.max(0, this.rise - dt);
      g.position.y = -RISE_DEPTH * (this.rise / RISE_TIME);
    }
    const dx = player.x - g.position.x,
      dz = player.z - g.position.z,
      dist = Math.hypot(dx, dz) || 1;
    let heading = Math.atan2(dx, dz);
    if (this.gait === 'stagger' && dist > 3) heading += Math.sin(this.t * 0.7 + this.seed) * 0.55;
    if (this.gait === 'drag' || this.gait === 'limp')
      heading += Math.sin(this.t * 0.4 + this.seed) * 0.15;
    let dy = heading - g.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    g.rotation.y += dy * Math.min(1, dt * (this.gait === 'crawl' ? 1.5 : 3.5));
    const reach = this.type === 'B' ? 2.1 : this.gait === 'crawl' ? 1.35 : 1.45;
    const s = Math.sin(this.ph);
    let moving = 0,
      k = 1;
    if (this.gait === 'limp' || this.gait === 'drag') k = 0.45 + 0.75 * Math.abs(s);
    else if (this.gait === 'stagger') {
      k = 0.7 + 0.5 * Math.abs(s);
      if (this.stumble > 0) {
        this.stumble -= dt;
        k = 0.15;
      } else if (Math.random() < dt * 0.12) this.stumble = randomBetween(0.5, 0.9);
    } else if (this.gait === 'crawl') k = 0.55 + 0.8 * Math.max(0, Math.sin(this.ph * 2));
    if (this.hitT > 0) {
      this.hitT -= dt;
      g.position.x -= (dx / dist) * dt * 0.5;
      g.position.z -= (dz / dist) * dt * 0.5;
    } else if (dist > reach) {
      moving = 1;
      const sp = this.speed * k * dt;
      g.position.x += Math.sin(g.rotation.y) * sp;
      g.position.z += Math.cos(g.rotation.y) * sp;
    }
    this.mv = lerp(this.mv, moving, Math.min(1, dt * 6));
    // separation
    for (const o of zombies) {
      if (o === this || !o.alive) continue;
      const ox = g.position.x - o.g.position.x,
        oz = g.position.z - o.g.position.z,
        d2 = ox * ox + oz * oz,
        md = (0.75 * (this.s + o.s)) / 2;
      if (d2 < md * md && d2 > 1e-4) {
        const d = Math.sqrt(d2),
          push = (md - d) * 0.5;
        g.position.x += (ox / d) * push;
        g.position.z += (oz / d) * push;
      }
    }
    const rate =
      this.gait === 'run'
        ? this.speed * 2.9
        : this.gait === 'crawl'
          ? this.speed * 3.6
          : this.gait === 'brute'
            ? this.speed * 2.1
            : this.speed * 4;
    this.ph += dt * (moving ? rate : 1.4);
    // attack
    if (dist <= reach + 0.15 && this.hitT <= 0) {
      this.atkT -= dt;
      if (this.atkT <= 0 && this.swing <= 0) this.swing = 0.5;
    }
    let swingK = 0;
    if (this.swing > 0) {
      const prev = this.swing;
      this.swing -= dt;
      swingK = Math.sin((1 - this.swing / 0.5) * Math.PI);
      if (prev > 0.22 && this.swing <= 0.22 && dist <= reach + 0.4 && game.state === 'fight')
        damagePlayer(this.T.dmg);
      if (this.swing <= 0) {
        this.atkT = this.T.atk;
        swingK = 0;
      }
    }
    this.pose(dt, swingK);
    this.groanT -= dt;
    if (this.groanT <= 0) {
      this.groanT = randomBetween(3, 8);
      if (dist < 30) sounds.groan(dist, this.type);
    }
  }

  pose(dt, swingK) {
    const b = this.b,
      ph = this.ph,
      s = Math.sin(ph),
      c = Math.cos(ph),
      mv = this.mv,
      P = Math.PI,
      mx = Math.max;
    let hipY = b.hipY,
      hipsX = 0,
      spX = this.lean,
      spZ = 0,
      nkX = 0,
      nkZ = this.tilt;
    let lh = [0, 0],
      lk = [0.1, 0.1],
      sh = [0, 0],
      el = [-0.2, -0.2],
      sz = [-0.1, 0.1];
    const step = (amp, kn, off = 0.6) => {
      lh = [-s * amp * mv, s * amp * mv];
      lk = [
        0.1 + kn * mv * mx(0, Math.sin(ph + off)),
        0.1 + kn * mv * mx(0, Math.sin(ph + P + off)),
      ];
    };
    switch (this.gait) {
      case 'shamble':
      case 'stagger':
        step(0.42, 0.55);
        spZ = s * 0.08;
        hipY -= 0.02 * Math.abs(c) * mv;
        nkZ += s * 0.06;
        if (this.stumble > 0) {
          spX = 0.7;
          nkX = -0.4;
        }
        break;
      case 'brute':
        step(0.32, 0.5);
        spX = 0.28;
        spZ = s * 0.13;
        sz = [-0.4, 0.4];
        hipY -= 0.04 * Math.abs(c);
        break;
      case 'hunch':
        step(0.34, 0.45);
        lk = lk.map((v) => v + 0.3);
        hipY -= 0.08;
        spX = 0.62;
        nkX = -0.6;
        break;
      case 'run':
        step(0.85, 1.3, 1);
        spX = 0.4;
        nkX = -0.3;
        hipY -= 0.05 * Math.abs(c);
        break;
      case 'limp': {
        step(0.5, 0.55);
        const bd = this.bad,
          load = mx(0, bd ? -s : s);
        lh[bd] *= 0.3;
        lk[bd] = 0.05;
        hipY -= 0.08 * load * mv;
        spZ = (bd ? -1 : 1) * (0.06 + 0.16 * load);
        nkZ += spZ * 0.8;
        break;
      }
      case 'drag': {
        step(0.42, 0.5);
        const bd = this.bad;
        lh[bd] = 0.5 + 0.06 * s;
        lk[bd] = 0.3;
        hipY -= 0.06;
        spX = 0.3;
        spZ = (bd ? -1 : 1) * 0.16;
        nkZ -= spZ * 0.6;
        break;
      }
      case 'crawl': {
        hipsX = 1.42;
        hipY = 0.16;
        spX = -0.4;
        nkX = -1.05;
        nkZ = this.tilt * 0.5;
        const pull = Math.sin(ph * 2);
        lh = [0.04 + 0.07 * s, 0.04 - 0.07 * s];
        lk = [0.1 + 0.1 * mx(0, s), 0.1 + 0.1 * mx(0, -s)];
        sh = [-2.75 - 0.45 * pull, -2.75 + 0.45 * pull];
        el = [-0.2 - 0.6 * mx(0, pull), -0.2 - 0.6 * mx(0, -pull)];
        sz = [-0.3, 0.3];
        spZ = 0.1 * pull;
      }
    }
    switch (this.arms) {
      case 'reach':
        sh = [
          -1.35 + this.bias[0] + 0.1 * Math.sin(ph * 0.5),
          -1.35 + this.bias[1] + 0.1 * Math.cos(ph * 0.5),
        ];
        el = [-0.15, -0.28];
        break;
      case 'one':
        sh = [-1.45 + this.bias[0], 0.25 * s * mv + 0.05];
        el = [-0.2, -0.3];
        break;
      case 'hang':
        sh = [0.3 * s * mv + 0.05, -0.3 * s * mv + 0.05];
        el = [-0.3, -0.35];
        if (this.gait !== 'brute') sz = [-0.12, 0.12];
        break;
      case 'claw':
        sh = [-1.95 + this.bias[0], -1.75 + this.bias[1]];
        el = [-0.65, -0.5];
        break;
      case 'pump':
        sh = [0.95 * s, -0.95 * s];
        el = [-1.35, -1.35];
        break;
    }
    if (swingK) {
      if (this.gait === 'crawl') {
        sh[0] = -2.2 - swingK * 0.9;
        el[0] = -0.1;
        nkX -= 0.2 * swingK;
      } else {
        sh = [-1.4 - swingK * 1.1, -1.4 - swingK * 1.2];
        el = [-0.1, -0.1];
        spX += swingK * 0.35;
      }
    }
    if (this.hitT > 0) spX -= 0.45 * (this.hitT / 0.28);
    const f = Math.min(1, dt * 12),
      H = b.hips,
      SP = b.spine;
    H.position.y = lerp(H.position.y, hipY, f);
    H.rotation.x = lerp(H.rotation.x, hipsX, f);
    SP.rotation.x = lerp(SP.rotation.x, spX, f);
    SP.rotation.z = lerp(SP.rotation.z, spZ, f);
    b.neck.rotation.x = lerp(b.neck.rotation.x, nkX, f);
    b.neck.rotation.z = lerp(b.neck.rotation.z, nkZ, f);
    for (let i = 0; i < 2; i++) {
      const L = b.legs[i],
        A = b.arms[i];
      L.hip.rotation.x = lerp(L.hip.rotation.x, lh[i], f);
      L.knee.rotation.x = lerp(L.knee.rotation.x, lk[i], f);
      A.sh.rotation.x = lerp(A.sh.rotation.x, sh[i], f);
      A.sh.rotation.z = lerp(A.sh.rotation.z, sz[i], f);
      A.el.rotation.x = lerp(A.el.rotation.x, el[i], f);
    }
  }

  dying(dt) {
    const g = this.g,
      b = this.b;
    this.dT += dt;
    const k = Math.min(1, this.dT / 0.7),
      f = Math.min(1, dt * 5);
    if (this.gait === 'crawl') {
      b.hips.rotation.x = lerp(b.hips.rotation.x, HALF_PI, f);
      b.hips.position.y = lerp(b.hips.position.y, 0.12, f);
      b.spine.rotation.x = lerp(b.spine.rotation.x, 0, f);
      b.neck.rotation.x = lerp(b.neck.rotation.x, 0.3, f);
    } else {
      g.rotation.x = -k * k * (HALF_PI - 0.05);
      g.rotation.z = this.fall * k * 0.15;
      b.spine.rotation.x = lerp(b.spine.rotation.x, -0.1, f);
      b.legs[0].hip.rotation.x = lerp(b.legs[0].hip.rotation.x, 0.15, f);
      b.legs[1].hip.rotation.x = lerp(b.legs[1].hip.rotation.x, -0.2, f);
      b.legs[0].knee.rotation.x = lerp(b.legs[0].knee.rotation.x, 0.4, f);
    }
    b.arms[0].sh.rotation.x = lerp(b.arms[0].sh.rotation.x, -2.6, f);
    b.arms[1].sh.rotation.x = lerp(b.arms[1].sh.rotation.x, -2.3, f);
    if (this.dT > 4) g.position.y -= dt * 0.35;
    if (this.dT > 6 && this.state !== 'gone') {
      this.dispose();
      this.state = 'gone';
    }
  }
}

const HALF_PI = Math.PI / 2;

export { zombies, Zombie };
