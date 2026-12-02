// Starlight Salvage — entities: the skiff, shards, meteors, void mines, power-ups,
// bolts and spark particles. One job: create them and move them; collisions and
// scoring live in main.js.
import {
  VIEW_W, SKIFF_Y, SKIFF_HALF_W, SKIFF_SPEED, BOLT_SPEED,
  shardFallSpeed, meteorFallSpeed, mineFallSpeed,
} from './config.js';
import { range, pick, chance } from './random.js';

export function createSkiff() {
  return { x: VIEW_W / 2, y: SKIFF_Y, halfW: SKIFF_HALF_W, invuln: 0, shield: false, magnet: 0, thrust: 0 };
}
export function moveSkiff(skiff, input, dt) {
  if (input.left) skiff.x -= SKIFF_SPEED * dt;
  if (input.right) skiff.x += SKIFF_SPEED * dt;
  if (input.pointerActive && input.pointerX != null) {
    // Mouse steers directly; keyboard nudges win while a key is held.
    if (!input.left && !input.right) skiff.x += (input.pointerX - skiff.x) * Math.min(1, dt * 14);
  }
  skiff.x = Math.max(skiff.halfW, Math.min(VIEW_W - skiff.halfW, skiff.x));
  skiff.thrust = (input.left || input.right) ? 1 : 0.4;
  if (skiff.invuln > 0) skiff.invuln -= dt;
  if (skiff.magnet > 0) skiff.magnet -= dt;
}

export function spawnShard(rand, wave) {
  return {
    kind: 'shard', x: range(rand, 40, VIEW_W - 40), y: -24,
    vy: shardFallSpeed(wave, rand), r: 13,
    hue: pick(rand, ['#ffd76a', '#7ee7ff', '#ff9de2', '#b6ff7e']),
    spin: range(rand, -2, 2), angle: 0, caught: false,
  };
}
export function spawnMeteor(rand, wave) {
  return {
    kind: 'meteor', x: range(rand, 40, VIEW_W - 40), y: -30,
    vy: meteorFallSpeed(wave, rand), r: range(rand, 20, 30),
    rot: range(rand, 0, Math.PI * 2), rotSpeed: range(rand, -1.6, 1.6),
  };
}
export function spawnMine(rand, wave) {
  return {
    kind: 'mine', x: range(rand, 50, VIEW_W - 50), y: -26,
    vy: mineFallSpeed(wave, rand), r: 20, pulse: range(rand, 0, Math.PI * 2),
  };
}
export function spawnPowerUp(rand, wave) {
  // Shield and magnet are common; an extra life is rare.
  const roll = rand();
  const kind = roll < 0.42 ? 'shield' : roll < 0.84 ? 'magnet' : 'life';
  return { kind, x: range(rand, 60, VIEW_W - 60), y: -24, vy: 95, r: 18, bob: 0 };
}
export function spawnBolt(skiff) {
  return { x: skiff.x, y: skiff.y - 34, vy: -BOLT_SPEED, r: 5 };
}
export function spawnSparks(list, x, y, color, n, rand) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, s = range(rand, 60, 260);
    list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: range(rand, 0.3, 0.7), max: 0.7, color, r: range(rand, 2, 4) });
  }
}
export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt;
    if (p.life <= 0) list.splice(i, 1);
  }
}
export function updateFalling(item, dt, skiff, magnetPull) {
  item.y += item.vy * dt;
  if (item.angle !== undefined) item.angle += item.spin * dt;
  if (item.rot !== undefined) item.rot += item.rotSpeed * dt;
  if (item.pulse !== undefined) item.pulse += dt * 4;
  if (item.bob !== undefined) item.bob += dt;
  // Magnet pulls shards sideways toward the skiff.
  if (magnetPull && item.kind === 'shard') {
    const dx = skiff.x - item.x;
    item.x += Math.max(-260 * dt, Math.min(260 * dt, dx * dt * 3));
  }
}
export function updateBolts(bolts, dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    bolts[i].y += bolts[i].vy * dt;
    if (bolts[i].y < -20) bolts.splice(i, 1);
  }
}
export function hitsSkiff(item, skiff) {
  const dx = Math.abs(item.x - skiff.x);
  const dy = item.y - skiff.y;
  return dx < skiff.halfW + item.r * 0.55 && dy > -46 && dy < 34;
}
export function shardInNet(shard, skiff) {
  const dx = Math.abs(shard.x - skiff.x);
  return dx < skiff.halfW + 10 && shard.y > skiff.y - 52 && shard.y < skiff.y + 18;
}
export function boltHits(bolt, meteor) {
  const dx = bolt.x - meteor.x, dy = bolt.y - meteor.y;
  return dx * dx + dy * dy < (meteor.r + bolt.r + 4) * (meteor.r + bolt.r + 4);
}
