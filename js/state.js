// Mutable game state shared between modules.
// ES module imports are read-only, so values that several modules change live on this object.

export const shared = {
  /** Per-checkpoint stats used for the star rating: kills, heads, shots, hits, dmg, t */
  checkpointStats: {},
  /** Zombie type letters still waiting to spawn in the current wave */
  spawnQueue: [],
  /** Seconds until the next zombie spawns */
  spawnTimer: 0,
  /** Seconds until the next wave starts (or the victory screen shows) */
  waveDelay: 0,
  /** The walk between checkpoints: { curve, t, len, wait }, or null */
  railTravel: null,
  /** Score, cash and ammo saved at the start of the checkpoint, for Retry */
  checkpointSnapshot: null,
  /** Seconds since the player died */
  deathTimer: 0,
  /** Seconds until the gun can fire again */
  fireCooldown: 0,
  /** Seconds left in the current reload, 0 when not reloading */
  reloadTimer: 0,
  /** Seconds left while raising a newly selected gun */
  weaponDrawTimer: 0,
  /** Whether the fire button or mouse is held (for automatic fire) */
  triggerHeld: false,
  /** Seconds until an automatic reload after the magazine runs dry */
  autoReloadTimer: 0,
  /** Strength of the red damage vignette, fades to 0 */
  damageFlash: 0,
  /** Opacity of the blood painted on the screen, fades to 0 */
  screenBloodAlpha: 0,
  /** Seconds the center banner stays visible */
  bannerTimer: 0,
  /** Seconds the toast message stays visible */
  toastTimer: 0,
  /** Whether the pause menu is open */
  paused: false,
};
