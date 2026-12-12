import { AC, master } from './audio.js';
import { R, pick } from './utils.js';

// Quiet, procedural horror score: a low detuned drone that slowly breathes,
// with sparse minor-key notes echoing in a delay. No audio files needed.
const LEVEL = .16;           // overall music volume (the guns sit at about 1)
let out = null, timer = null, musicOn = true, tense = 0;
const NOTES = [293.66, 311.13, 349.23, 440, 466.16, 587.33, 277.18]; // D phrygian-ish

function startMusic() {
  if (!AC || out) return;
  const t = AC.currentTime;
  out = AC.createGain(); out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(musicOn ? LEVEL : .0001, t + 5);
  out.connect(master);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 3; lp.connect(out);
  const dl = AC.createDelay(2); dl.delayTime.value = .62; const fb = AC.createGain(); fb.gain.value = .5;
  dl.connect(fb).connect(dl); dl.connect(out);
  // drone
  for (const [f, det, type, v] of [[73.42, -7, 'sawtooth', .14], [73.42, 8, 'sawtooth', .14], [110, -3, 'sawtooth', .07], [36.71, 0, 'sine', .45]]) {
    const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det;
    const g = AC.createGain(); g.gain.value = v; o.connect(g).connect(lp); o.start();
  }
  const lfo = AC.createOscillator(); lfo.frequency.value = .045; const lg = AC.createGain(); lg.gain.value = 200;
  lfo.connect(lg).connect(lp.frequency); lfo.start();
  // sparse melody
  const note = () => {
    timer = setTimeout(note, R(2600, 6500) * (tense ? .6 : 1));
    if (AC.state !== 'running') return;
    const s = AC.currentTime + .05, f = pick(NOTES) * (Math.random() < .35 ? .5 : 1);
    const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = AC.createGain(); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.09, s + .5); g.gain.exponentialRampToValueAtTime(.0001, s + 3.8);
    o.connect(g); g.connect(out); g.connect(dl); o.start(s); o.stop(s + 4);
    // during a fight, add a low heartbeat-like pulse under the note
    if (tense) for (const d of [0, .28]) {
      const p = AC.createOscillator(); p.type = 'sine'; p.frequency.setValueAtTime(58, s + d); p.frequency.exponentialRampToValueAtTime(38, s + d + .2);
      const pg = AC.createGain(); pg.gain.setValueAtTime(.0001, s + d); pg.gain.exponentialRampToValueAtTime(.35, s + d + .02); pg.gain.exponentialRampToValueAtTime(.0001, s + d + .3);
      p.connect(pg).connect(out); p.start(s + d); p.stop(s + d + .35);
    }
  };
  timer = setTimeout(note, 3000);
}
function setTension(on) { tense = on ? 1 : 0; }
function toggleMusic() {
  musicOn = !musicOn;
  if (out) { const t = AC.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(musicOn ? LEVEL : .0001, t, .4); }
  return musicOn;
}

export { startMusic, setTension, toggleMusic };
