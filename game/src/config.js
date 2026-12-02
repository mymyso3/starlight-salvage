// Starlight Salvage — tuning constants. One job: every number the game balances on.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const DECK_Y = 668;          // shards that reach here are lost
export const SKIFF_Y = 596;         // skiff centre height
export const SKIFF_HALF_W = 58;
export const SKIFF_SPEED = 560;     // px per second, keyboard
export const BOLT_SPEED = 780;
export const BOLT_COOLDOWN = 0.22;  // seconds between bolts
export const START_LIVES = 3;
export const MAX_LIVES = 5;
export const INVULN_SECONDS = 1.6;
export const MAGNET_SECONDS = 8;
export const SHARD_POINTS = 10;
export const METEOR_POINTS = 5;

// Wave N needs 8 + 2*N shards to clear.
export function shardQuota(wave) { return 8 + 2 * wave; }
// Fall speed grows with the wave; meteors always fall faster than shards.
export function shardFallSpeed(wave, rand) { return 130 + wave * 16 + rand() * 40; }
export function meteorFallSpeed(wave, rand) { return 190 + wave * 26 + rand() * 60; }
export function mineFallSpeed(wave, rand) { return 55 + wave * 6 + rand() * 18; }
export function meteorSpawnInterval(wave) { return Math.max(0.55, 1.9 - wave * 0.16); }
export function mineSpawnInterval(wave) { return Math.max(2.2, 5.2 - wave * 0.3); }
export function shardSpawnInterval(wave) { return Math.max(0.5, 0.95 - wave * 0.05); }
