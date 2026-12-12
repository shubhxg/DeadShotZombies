import { startMusic } from './music.js';
import { R, clamp } from './utils.js';

let AC = null, master = null, noiseBuf = null, soundOn = true, lastGroan = 0;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = soundOn ? .7 : 0; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // wind ambience
    const n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const lfo = AC.createOscillator(); lfo.frequency.value = .08; const lg = AC.createGain(); lg.gain.value = 180; lfo.connect(lg).connect(f.frequency); lfo.start();
    const wg = AC.createGain(); wg.gain.value = .07; n.connect(f).connect(wg).connect(master); n.start();
    startMusic();
  } catch (e) { AC = null; }
}
function env(node, t, peak, att, dec) { node.gain.setValueAtTime(.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + att); node.gain.exponentialRampToValueAtTime(.0001, t + att + dec); }
function noise(t, dur, type, f0, f1, peak, q = 1) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); env(g, t, peak, .003, dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function tone(t, dur, type, f0, f1, peak) {
  const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); env(g, t, peak, .004, dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
}
function setAudioPaused(p) { if (AC) { if (p) AC.suspend(); else AC.resume(); } }
function toggleSound() { soundOn = !soundOn; if (master) master.gain.value = soundOn ? .7 : 0; return soundOn; }
const snd = {
  shot(id) { if (!AC) return; const t = AC.currentTime;
    if (id === 'shotgun') { noise(t, .55, 'lowpass', 2600, 160, 1.3); tone(t, .25, 'sine', 120, 35, 1); }
    else if (id === 'rifle') { noise(t, .16, 'lowpass', 5200, 400, .75); tone(t, .1, 'sine', 160, 50, .6); }
    else { noise(t, .26, 'lowpass', 4200, 300, .9); tone(t, .14, 'sine', 150, 45, .8); } },
  click(v = 1) { if (!AC) return; tone(AC.currentTime, .03, 'square', 1500, 900, .15 * v); },
  reload(d) { if (!AC) return; const t = AC.currentTime; tone(t + .05, .04, 'square', 700, 400, .18); noise(t + .1, .08, 'bandpass', 2000, 1500, .3, 3); tone(t + d * .65, .05, 'square', 900, 500, .2); noise(t + d * .65, .06, 'bandpass', 2500, 2000, .35, 3); tone(t + d * .92, .05, 'square', 1200, 700, .22); },
  hit() { if (!AC) return; noise(AC.currentTime, .09, 'bandpass', 900, 400, .5, 2); },
  hurt() { if (!AC) return; const t = AC.currentTime; noise(t, .2, 'lowpass', 700, 120, .9); tone(t, .25, 'sawtooth', 160, 90, .2); },
  die(big) { if (!AC) return; const t = AC.currentTime; noise(t, .3, 'lowpass', 600, 100, .5); this.groan(3, big ? 'B' : 'w', .5); },
  groan(dist, type, short) {
    if (!AC) return; const t = AC.currentTime; if (!short && t - lastGroan < .7) return; lastGroan = t;
    const dur = short ? .6 : R(1, 1.8), f = type === 'B' ? R(45, 60) : type === 'r' ? R(120, 160) : R(75, 110);
    const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.2, t); o.frequency.linearRampToValueAtTime(f * .8, t + dur);
    const vib = AC.createOscillator(); vib.frequency.value = R(5, 9); const vg = AC.createGain(); vg.gain.value = f * .06; vib.connect(vg).connect(o.frequency);
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(R(450, 700), t); bp.frequency.linearRampToValueAtTime(R(300, 500), t + dur);
    const g = AC.createGain(); const pk = clamp(.5 / (1 + dist * .12), .03, .4);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(bp).connect(g).connect(master); o.start(t); vib.start(t); o.stop(t + dur + .05); vib.stop(t + dur + .05);
  },
  buy() { if (!AC) return; const t = AC.currentTime; tone(t, .08, 'triangle', 900, 900, .25); tone(t + .08, .12, 'triangle', 1350, 1350, .25); },
  dieP() { if (!AC) return; const t = AC.currentTime; noise(t, 1.2, 'lowpass', 500, 60, 1); tone(t, 1.4, 'sine', 90, 30, .7); },
  win() { if (!AC) return; const t = AC.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .14, .35, 'triangle', f, f, .25)); }
};

export { AC, master, noiseBuf, soundOn, lastGroan, initAudio, env, noise, tone, setAudioPaused, toggleSound, snd };
