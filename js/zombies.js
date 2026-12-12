import * as THREE from './three.js';
import { snd } from './audio.js';
import { BLOOD, ZAX, _a, emit, groundBlood, woundMat } from './effects.js';
import { scene } from './engine.js';
import { game, player } from './game.js';
import { floater, hud } from './hud.js';
import { S } from './state.js';
import { R, clamp, lerp, pick } from './utils.js';
import { hurt } from './weapons.js';
import { buildBody, stumpMat } from './zombie-looks.js';

// Zombie types, used by the wave strings in game.js:
// w walker (random gait), r runner, c crawler, B brute
const TYPES = {
  w: { hp: 100, dmg: 7, atk: 1.25, score: 100, cash: 5 },
  r: { hp: 70, dmg: 5, atk: .9, score: 150, cash: 8 },
  c: { hp: 60, dmg: 4, atk: 1.1, score: 120, cash: 6 },
  B: { hp: 1100, dmg: 20, atk: 1.7, score: 1000, cash: 50 }
};
// how each gait moves: speed range in m/s
const GAITS = { shamble: [.75, 1.2], limp: [.5, .85], drag: [.4, .7], stagger: [.6, 1.05], hunch: [.8, 1.25], run: [2.5, 3.2], crawl: [.3, .5], brute: [.9, 1.05] };
const WALKER_GAITS = ['shamble', 'shamble', 'limp', 'drag', 'stagger', 'hunch'];
const woundGeo = new THREE.PlaneGeometry(.18, .18);
const _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

const zombies = [];
class Zombie {
  constructor(type, x, z) {
    this.type = type; this.T = TYPES[type]; this.hp = this.T.hp;
    this.gait = type === 'r' ? 'run' : type === 'c' ? 'crawl' : type === 'B' ? 'brute' : pick(WALKER_GAITS);
    this.speed = R(...GAITS[this.gait]);
    const b = this.b = buildBody(type, this);
    this.g = b.root; this.meshes = b.meshes; this.head = b.head; this.s = type === 'B' ? 1.45 : 1;
    if (this.gait === 'crawl' && Math.random() < .55) for (const L of b.legs) if (Math.random() < .8) this.cut(L.knee, .07);
    this.arms = this.gait === 'run' ? 'pump' : this.gait === 'crawl' ? 'crawl' : this.gait === 'hunch' ? 'hang' : type === 'B' ? 'hang' : pick(['reach', 'reach', 'one', 'hang', 'claw']);
    this.bias = [R(-.25, .15), R(-.25, .15)];
    this.bad = Math.random() < .5 ? 0 : 1;
    this.lean = this.gait === 'run' ? .38 : R(.04, .2);
    this.tilt = R(-.35, .35); this.seed = R(0, 100);
    this.ph = R(0, 6); this.mv = 0; this.t = 0;
    this.state = 'walk'; this.atkT = R(.2, .6); this.swing = 0; this.hitT = 0; this.dT = 0; this.stumble = 0;
    this.groanT = R(1, 6); this.alive = true; this.wounds = 0;
    this.g.position.set(x, 0, z);
    this.g.rotation.y = Math.atan2(player.x - x, player.z - z);
    scene.add(this.g); zombies.push(this);
  }
  // remove a limb from the knee or elbow down and leave a bloody stump
  cut(group, r) {
    const parent = group.parent; parent.remove(group);
    this.meshes = this.meshes.filter(m => { let o = m; while (o && o !== group) o = o.parent; return !o; });
    const st = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), stumpMat); st.scale.y = .6; st.position.copy(group.position); st.castShadow = true;
    st.userData.z = this; st.userData.part = 'limb'; parent.add(st); this.meshes.push(st);
  }
  damage(amt, hit, isHead, dir) {
    if (!this.alive) return;
    this.hp -= amt;
    emit(hit.point, dir, isHead ? 34 : 20, .7, 3.4, BLOOD, .9);
    _a.copy(dir).negate(); emit(hit.point, _a, 8, .9, 1.6, BLOOD, .6);
    if (this.wounds < 8) {
      const w = new THREE.Mesh(woundGeo, woundMat);
      const obj = hit.object; const lp = obj.worldToLocal(hit.point.clone());
      const n = hit.face ? hit.face.normal : new THREE.Vector3(0, 0, 1);
      w.position.copy(lp).addScaledVector(n, .006); w.quaternion.setFromUnitVectors(ZAX, n);
      _v.setFromMatrixScale(obj.matrixWorld); w.scale.set(R(.5, 1) / _v.x, R(.5, 1) / _v.y, 1 / _v.z);
      obj.add(w); this.wounds++;
    }
    snd.hit();
    if (this.hp <= 0) this.kill(isHead, hit);
    else { this.hitT = this.type === 'B' ? .12 : .28; if (Math.random() < .6) groundBlood(this.g.position.x + R(-.4, .4), this.g.position.z + R(-.4, .4), R(.3, .6)); }
  }
  kill(isHead, hit) {
    this.alive = false; this.state = 'die'; this.dT = 0;
    if (isHead && this.type !== 'B') {
      const hp = new THREE.Vector3(); this.head.getWorldPosition(hp);
      this.b.headG.visible = false; emit(hp, UP, 60, 1, 3.5, BLOOD, 1.1);
      const st = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), stumpMat); st.position.y = .12; this.b.neck.add(st);
    }
    const pts = Math.round(this.T.score * (isHead ? 1.5 : 1)), cash = this.T.cash + (isHead ? 5 : 0);
    game.score += pts; game.cash += cash; S.cp.kills++; if (isHead) S.cp.heads++;
    game.kills++; if (isHead) game.heads++;
    floater(hit.point, isHead ? 'HEADSHOT +' + pts : '+' + pts, isHead);
    groundBlood(this.g.position.x, this.g.position.z, R(1, 1.6) * this.s);
    this.fall = Math.random() < .5 ? -1 : 1;
    snd.die(this.type === 'B');
    hud();
  }
  dispose() { scene.remove(this.g); this.g.traverse(o => { if (o.geometry && o.geometry.userData.own) o.geometry.dispose(); }); }

  update(dt) {
    const g = this.g, b = this.b;
    this.t += dt;
    if (this.state === 'die' || this.state === 'gone') return this.dying(dt);
    const dx = player.x - g.position.x, dz = player.z - g.position.z, dist = Math.hypot(dx, dz) || 1;
    let heading = Math.atan2(dx, dz);
    if (this.gait === 'stagger' && dist > 3) heading += Math.sin(this.t * .7 + this.seed) * .55;
    if (this.gait === 'drag' || this.gait === 'limp') heading += Math.sin(this.t * .4 + this.seed) * .15;
    let dy = heading - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    g.rotation.y += dy * Math.min(1, dt * (this.gait === 'crawl' ? 1.5 : 3.5));
    const reach = this.type === 'B' ? 2.1 : this.gait === 'crawl' ? 1.35 : 1.45;
    const s = Math.sin(this.ph);
    let moving = 0, k = 1;
    if (this.gait === 'limp' || this.gait === 'drag') k = .45 + .75 * Math.abs(s);
    else if (this.gait === 'stagger') { k = .7 + .5 * Math.abs(s); if (this.stumble > 0) { this.stumble -= dt; k = .15; } else if (Math.random() < dt * .12) this.stumble = R(.5, .9); }
    else if (this.gait === 'crawl') k = .25 + 1.1 * Math.max(0, Math.sin(this.ph * 2));
    if (this.hitT > 0) {
      this.hitT -= dt;
      g.position.x -= dx / dist * dt * .5; g.position.z -= dz / dist * dt * .5;
    } else if (dist > reach) {
      moving = 1;
      const sp = this.speed * k * dt;
      g.position.x += Math.sin(g.rotation.y) * sp; g.position.z += Math.cos(g.rotation.y) * sp;
    }
    this.mv = lerp(this.mv, moving, Math.min(1, dt * 6));
    // separation
    for (const o of zombies) {
      if (o === this || !o.alive) continue;
      const ox = g.position.x - o.g.position.x, oz = g.position.z - o.g.position.z, d2 = ox * ox + oz * oz, md = .75 * (this.s + o.s) / 2;
      if (d2 < md * md && d2 > 1e-4) { const d = Math.sqrt(d2), push = (md - d) * .5; g.position.x += ox / d * push; g.position.z += oz / d * push; }
    }
    const rate = this.gait === 'run' ? this.speed * 2.9 : this.gait === 'crawl' ? 2.2 : this.gait === 'brute' ? 3.2 : this.speed * 4.8;
    this.ph += dt * (moving ? rate : 1.4);
    // attack
    if (dist <= reach + .15 && this.hitT <= 0) { this.atkT -= dt; if (this.atkT <= 0 && this.swing <= 0) this.swing = .5; }
    let swingK = 0;
    if (this.swing > 0) {
      const prev = this.swing; this.swing -= dt;
      swingK = Math.sin((1 - this.swing / .5) * Math.PI);
      if (prev > .22 && this.swing <= .22 && dist <= reach + .4 && game.state === 'fight') hurt(this.T.dmg);
      if (this.swing <= 0) { this.atkT = this.T.atk; swingK = 0; }
    }
    this.pose(dt, swingK);
    this.groanT -= dt;
    if (this.groanT <= 0) { this.groanT = R(3, 8); if (dist < 30) snd.groan(dist, this.type); }
  }

  pose(dt, swingK) {
    const b = this.b, ph = this.ph, s = Math.sin(ph), c = Math.cos(ph), mv = this.mv, P = Math.PI, mx = Math.max;
    let hipY = b.hipY, hipsX = 0, spX = this.lean, spZ = 0, nkX = 0, nkZ = this.tilt;
    let lh = [0, 0], lk = [.1, .1], sh = [0, 0], el = [-.2, -.2], sz = [-.1, .1];
    const step = (amp, kn, off = .6) => { lh = [-s * amp * mv, s * amp * mv]; lk = [.1 + kn * mv * mx(0, Math.sin(ph + off)), .1 + kn * mv * mx(0, Math.sin(ph + P + off))]; };
    switch (this.gait) {
      case 'shamble': case 'stagger': step(.42, .55); spZ = s * .08; hipY -= .02 * Math.abs(c) * mv; nkZ += s * .06;
        if (this.stumble > 0) { spX = .7; nkX = -.4; } break;
      case 'brute': step(.32, .5); spX = .28; spZ = s * .13; sz = [-.4, .4]; hipY -= .04 * Math.abs(c); break;
      case 'hunch': step(.34, .45); lk = lk.map(v => v + .3); hipY -= .08; spX = .62; nkX = -.6; break;
      case 'run': step(.85, 1.3, 1); spX = .4; nkX = -.3; hipY -= .05 * Math.abs(c); break;
      case 'limp': { step(.5, .55); const bd = this.bad, load = mx(0, bd ? -s : s);
        lh[bd] *= .3; lk[bd] = .05; hipY -= .08 * load * mv; spZ = (bd ? -1 : 1) * (.06 + .16 * load); nkZ += spZ * .8; break; }
      case 'drag': { step(.42, .5); const bd = this.bad;
        lh[bd] = .5 + .06 * s; lk[bd] = .3; hipY -= .06; spX = .3; spZ = (bd ? -1 : 1) * .16; nkZ -= spZ * .6; break; }
      case 'crawl': {
        hipsX = 1.42; hipY = .16; spX = -.4; nkX = -1.05; nkZ = this.tilt * .5;
        const pull = Math.sin(ph * 2);
        lh = [.04 + .07 * s, .04 - .07 * s]; lk = [.1 + .1 * mx(0, s), .1 + .1 * mx(0, -s)];
        sh = [-2.75 - .45 * pull, -2.75 + .45 * pull]; el = [-.2 - .6 * mx(0, pull), -.2 - .6 * mx(0, -pull)]; sz = [-.3, .3]; spZ = .1 * pull;
      }
    }
    switch (this.arms) {
      case 'reach': sh = [-1.35 + this.bias[0] + .1 * Math.sin(ph * .5), -1.35 + this.bias[1] + .1 * Math.cos(ph * .5)]; el = [-.15, -.28]; break;
      case 'one': sh = [-1.45 + this.bias[0], .25 * s * mv + .05]; el = [-.2, -.3]; break;
      case 'hang': sh = [.3 * s * mv + .05, -.3 * s * mv + .05]; el = [-.3, -.35]; if (this.gait !== 'brute') sz = [-.12, .12]; break;
      case 'claw': sh = [-1.95 + this.bias[0], -1.75 + this.bias[1]]; el = [-.65, -.5]; break;
      case 'pump': sh = [.95 * s, -.95 * s]; el = [-1.35, -1.35]; break;
    }
    if (swingK) {
      if (this.gait === 'crawl') { sh[0] = -2.2 - swingK * .9; el[0] = -.1; nkX -= .2 * swingK; }
      else { sh = [-1.4 - swingK * 1.1, -1.4 - swingK * 1.2]; el = [-.1, -.1]; spX += swingK * .35; }
    }
    if (this.hitT > 0) spX -= .45 * (this.hitT / .28);
    const f = Math.min(1, dt * 12), H = b.hips, SP = b.spine;
    H.position.y = lerp(H.position.y, hipY, f); H.rotation.x = lerp(H.rotation.x, hipsX, f);
    SP.rotation.x = lerp(SP.rotation.x, spX, f); SP.rotation.z = lerp(SP.rotation.z, spZ, f);
    b.neck.rotation.x = lerp(b.neck.rotation.x, nkX, f); b.neck.rotation.z = lerp(b.neck.rotation.z, nkZ, f);
    for (let i = 0; i < 2; i++) {
      const L = b.legs[i], A = b.arms[i];
      L.hip.rotation.x = lerp(L.hip.rotation.x, lh[i], f); L.knee.rotation.x = lerp(L.knee.rotation.x, lk[i], f);
      A.sh.rotation.x = lerp(A.sh.rotation.x, sh[i], f); A.sh.rotation.z = lerp(A.sh.rotation.z, sz[i], f);
      A.el.rotation.x = lerp(A.el.rotation.x, el[i], f);
    }
  }

  dying(dt) {
    const g = this.g, b = this.b;
    this.dT += dt;
    const k = Math.min(1, this.dT / .7), f = Math.min(1, dt * 5);
    if (this.gait === 'crawl') {
      b.hips.rotation.x = lerp(b.hips.rotation.x, P2, f); b.hips.position.y = lerp(b.hips.position.y, .12, f);
      b.spine.rotation.x = lerp(b.spine.rotation.x, 0, f); b.neck.rotation.x = lerp(b.neck.rotation.x, .3, f);
    } else {
      g.rotation.x = -k * k * (P2 - .05);
      g.rotation.z = this.fall * k * .15;
      b.spine.rotation.x = lerp(b.spine.rotation.x, -.1, f);
      b.legs[0].hip.rotation.x = lerp(b.legs[0].hip.rotation.x, .15, f); b.legs[1].hip.rotation.x = lerp(b.legs[1].hip.rotation.x, -.2, f);
      b.legs[0].knee.rotation.x = lerp(b.legs[0].knee.rotation.x, .4, f);
    }
    b.arms[0].sh.rotation.x = lerp(b.arms[0].sh.rotation.x, -2.6, f); b.arms[1].sh.rotation.x = lerp(b.arms[1].sh.rotation.x, -2.3, f);
    if (this.dT > 4) g.position.y -= dt * .35;
    if (this.dT > 6 && this.state !== 'gone') { this.dispose(); this.state = 'gone'; }
  }
}
const P2 = Math.PI / 2;

export { TYPES, GAITS, zombies, Zombie };
