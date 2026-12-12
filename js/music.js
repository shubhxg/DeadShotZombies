import { audioContext, master } from './audio.js';
import { randomBetween, pick } from './utils.js';

// Quiet, procedural horror score: a low detuned drone that slowly breathes,
// with sparse minor-key notes echoing in a delay. No audio files needed.
const LEVEL = 0.16; // overall music volume (the guns sit at about 1)
let out = null,
  musicOn = true,
  tense = 0;
const NOTES = [293.66, 311.13, 349.23, 440, 466.16, 587.33, 277.18]; // D phrygian-ish

/**
 * Starts the background score. Needs the audio context from initAudio.
 */

function startMusic() {
  if (!audioContext || out) return;
  const t = audioContext.currentTime;
  out = audioContext.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(musicOn ? LEVEL : 0.0001, t + 5);
  out.connect(master);
  const lp = audioContext.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  lp.Q.value = 3;
  lp.connect(out);
  const dl = audioContext.createDelay(2);
  dl.delayTime.value = 0.62;
  const fb = audioContext.createGain();
  fb.gain.value = 0.5;
  dl.connect(fb).connect(dl);
  dl.connect(out);
  // drone
  for (const [f, det, type, v] of [
    [73.42, -7, 'sawtooth', 0.14],
    [73.42, 8, 'sawtooth', 0.14],
    [110, -3, 'sawtooth', 0.07],
    [36.71, 0, 'sine', 0.45],
  ]) {
    const o = audioContext.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = det;
    const g = audioContext.createGain();
    g.gain.value = v;
    o.connect(g).connect(lp);
    o.start();
  }
  const lfo = audioContext.createOscillator();
  lfo.frequency.value = 0.045;
  const lg = audioContext.createGain();
  lg.gain.value = 200;
  lfo.connect(lg).connect(lp.frequency);
  lfo.start();
  // sparse melody
  const note = () => {
    setTimeout(note, randomBetween(2600, 6500) * (tense ? 0.6 : 1));
    if (audioContext.state !== 'running') return;
    const s = audioContext.currentTime + 0.05,
      f = pick(NOTES) * (Math.random() < 0.35 ? 0.5 : 1);
    const o = audioContext.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = audioContext.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.09, s + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 3.8);
    o.connect(g);
    g.connect(out);
    g.connect(dl);
    o.start(s);
    o.stop(s + 4);
    // during a fight, add a low heartbeat-like pulse under the note
    if (tense)
      for (const d of [0, 0.28]) {
        const p = audioContext.createOscillator();
        p.type = 'sine';
        p.frequency.setValueAtTime(58, s + d);
        p.frequency.exponentialRampToValueAtTime(38, s + d + 0.2);
        const pg = audioContext.createGain();
        pg.gain.setValueAtTime(0.0001, s + d);
        pg.gain.exponentialRampToValueAtTime(0.35, s + d + 0.02);
        pg.gain.exponentialRampToValueAtTime(0.0001, s + d + 0.3);
        p.connect(pg).connect(out);
        p.start(s + d);
        p.stop(s + d + 0.35);
      }
  };
  setTimeout(note, 3000);
}

/**
 * Makes the music busier, with a heartbeat, while zombies are attacking.
 * @param {boolean} inFight
 */

function setTension(inFight) {
  tense = inFight ? 1 : 0;
}

/**
 * Fades the music in or out.
 * @returns {boolean} true if music is now on
 */

function toggleMusic() {
  musicOn = !musicOn;
  if (out) {
    const t = audioContext.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(musicOn ? LEVEL : 0.0001, t, 0.4);
  }
  return musicOn;
}

export { startMusic, setTension, toggleMusic };
