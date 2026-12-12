// Small shared helpers: DOM lookup, random numbers, clamping, blending and touch detection.

/**
 * Shorthand for document.getElementById.
 * @param {string} id
 * @returns {HTMLElement}
 */
const byId = (id) => document.getElementById(id);

/**
 * Random number between min and max.
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
const randomBetween = (min, max) => min + Math.random() * (max - min);

/**
 * Random item from a list.
 * @template T
 * @param {T[]} list
 * @returns {T}
 */
const pick = (list) => list[(Math.random() * list.length) | 0];

/**
 * Limits a value to a range.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

/**
 * Linear blend between two numbers.
 * @param {number} from
 * @param {number} to
 * @param {number} t 0 gives from, 1 gives to
 * @returns {number}
 */
const lerp = (from, to, t) => from + (to - from) * t;
const isTouch =
  matchMedia('(pointer:coarse)').matches ||
  ('ontouchstart' in window && navigator.maxTouchPoints > 0);
if (isTouch) document.body.classList.add('is-touch');

export { byId, randomBetween, pick, clamp, lerp, isTouch };
