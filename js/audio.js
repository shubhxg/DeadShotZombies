// Sound effects generated with the Web Audio API (no audio files).

import { startMusic } from './music.js';
import { randomBetween, clamp } from './utils.js';

let audioContext = null,
  master = null,
  noiseBuffer = null,
  soundOn = true,
  lastGroan = 0;

/**
 * Creates the audio context on the first user gesture and starts wind and music. Safe to call again: it only resumes a suspended context.
 */

function initAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    master = audioContext.createGain();
    master.gain.value = soundOn ? 0.7 : 0;
    master.connect(audioContext.destination);
    noiseBuffer = audioContext.createBuffer(
      1,
      audioContext.sampleRate * 2,
      audioContext.sampleRate,
    );
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // wind ambience
    const n = audioContext.createBufferSource();
    n.buffer = noiseBuffer;
    n.loop = true;
    const f = audioContext.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 380;
    const lfo = audioContext.createOscillator();
    lfo.frequency.value = 0.08;
    const lg = audioContext.createGain();
    lg.gain.value = 180;
    lfo.connect(lg).connect(f.frequency);
    lfo.start();
    const wg = audioContext.createGain();
    wg.gain.value = 0.07;
    n.connect(f).connect(wg).connect(master);
    n.start();
    startMusic();
  } catch (e) {
    audioContext = null;
  }
}

function envelope(node, t, peak, att, dec) {
  node.gain.setValueAtTime(0.0001, t);
  node.gain.exponentialRampToValueAtTime(peak, t + att);
  node.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
}

function noise(t, dur, type, f0, f1, peak, q = 1) {
  const s = audioContext.createBufferSource();
  s.buffer = noiseBuffer;
  const f = audioContext.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = audioContext.createGain();
  envelope(g, t, peak, 0.003, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}

function tone(t, dur, type, f0, f1, peak) {
  const o = audioContext.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = audioContext.createGain();
  envelope(g, t, peak, 0.004, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/**
 * Suspends or resumes all game audio, used by the pause menu.
 * @param {boolean} paused
 */

function setAudioPaused(paused) {
  if (audioContext) {
    if (paused) audioContext.suspend();
    else audioContext.resume();
  }
}

/**
 * Turns all sound on or off.
 * @returns {boolean} true if sound is now on
 */

function toggleSound() {
  soundOn = !soundOn;
  if (master) master.gain.value = soundOn ? 0.7 : 0;
  return soundOn;
}

const sounds = {
  shot(id) {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    if (id === 'shotgun') {
      noise(t, 0.55, 'lowpass', 2600, 160, 1.3);
      tone(t, 0.25, 'sine', 120, 35, 1);
    } else if (id === 'rifle') {
      noise(t, 0.16, 'lowpass', 5200, 400, 0.75);
      tone(t, 0.1, 'sine', 160, 50, 0.6);
    } else {
      noise(t, 0.26, 'lowpass', 4200, 300, 0.9);
      tone(t, 0.14, 'sine', 150, 45, 0.8);
    }
  },
  click(v = 1) {
    if (!audioContext) return;
    tone(audioContext.currentTime, 0.03, 'square', 1500, 900, 0.15 * v);
  },
  reload(d) {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    tone(t + 0.05, 0.04, 'square', 700, 400, 0.18);
    noise(t + 0.1, 0.08, 'bandpass', 2000, 1500, 0.3, 3);
    tone(t + d * 0.65, 0.05, 'square', 900, 500, 0.2);
    noise(t + d * 0.65, 0.06, 'bandpass', 2500, 2000, 0.35, 3);
    tone(t + d * 0.92, 0.05, 'square', 1200, 700, 0.22);
  },
  hit() {
    if (!audioContext) return;
    noise(audioContext.currentTime, 0.09, 'bandpass', 900, 400, 0.5, 2);
  },
  hurt() {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    noise(t, 0.2, 'lowpass', 700, 120, 0.9);
    tone(t, 0.25, 'sawtooth', 160, 90, 0.2);
  },
  die(big) {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    noise(t, 0.3, 'lowpass', 600, 100, 0.5);
    this.groan(3, big ? 'B' : 'w', 0.5);
  },
  groan(dist, type, short) {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    if (!short && t - lastGroan < 0.7) return;
    lastGroan = t;
    const dur = short ? 0.6 : randomBetween(1, 1.8),
      f =
        type === 'B'
          ? randomBetween(45, 60)
          : type === 'r'
            ? randomBetween(120, 160)
            : randomBetween(75, 110);
    const o = audioContext.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 1.2, t);
    o.frequency.linearRampToValueAtTime(f * 0.8, t + dur);
    const vib = audioContext.createOscillator();
    vib.frequency.value = randomBetween(5, 9);
    const vg = audioContext.createGain();
    vg.gain.value = f * 0.06;
    vib.connect(vg).connect(o.frequency);
    const bp = audioContext.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3;
    bp.frequency.setValueAtTime(randomBetween(450, 700), t);
    bp.frequency.linearRampToValueAtTime(randomBetween(300, 500), t + dur);
    const g = audioContext.createGain();
    const pk = clamp(0.5 / (1 + dist * 0.12), 0.03, 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pk, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(bp).connect(g).connect(master);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.05);
    vib.stop(t + dur + 0.05);
  },
  buy() {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    tone(t, 0.08, 'triangle', 900, 900, 0.25);
    tone(t + 0.08, 0.12, 'triangle', 1350, 1350, 0.25);
  },
  dieP() {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    noise(t, 1.2, 'lowpass', 500, 60, 1);
    tone(t, 1.4, 'sine', 90, 30, 0.7);
  },
  win() {
    if (!audioContext) return;
    const t = audioContext.currentTime;
    [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.14, 0.35, 'triangle', f, f, 0.25));
  },
};

export { audioContext, master, initAudio, setAudioPaused, toggleSound, sounds };
