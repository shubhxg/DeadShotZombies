// Shared mutable game state that several modules read and write.
export const S = {
  cp: {}, queue: [], spawnT: 0, waveDelay: 0, travel: null, snap: null, deadT: 0,
  fireCd: 0, reloadT: 0, drawT: 0, triggerHeld: false, autoReloadT: 0,
  dmgFlash: 0, splatA: 0, bannerT: 0, msgT: 0, paused: false
};
