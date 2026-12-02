// Starlight Salvage — game loop + states. One job: own the state machine
// (title → playing → wave-clear → paused → game over → restart), spawn timers,
// collisions and scoring, and hand the world to render.js each frame.
import {
  VIEW_W, VIEW_H, DECK_Y, START_LIVES, MAX_LIVES, BOLT_COOLDOWN,
  INVULN_SECONDS, MAGNET_SECONDS, SHARD_POINTS, METEOR_POINTS,
  shardQuota, shardSpawnInterval, meteorSpawnInterval, mineSpawnInterval,
} from './config.js';
import { mulberry32, chance } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  createSkiff, moveSkiff, spawnShard, spawnMeteor, spawnMine, spawnPowerUp,
  spawnBolt, spawnSparks, updateParticles, updateFalling, updateBolts,
  hitsSkiff, shardInNet, boltHits,
} from './entities.js';
import { createStarfield, drawWorld, drawHud, drawTitle, drawPaused, drawWaveClear, drawGameOver } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W; canvas.height = VIEW_H;

const rand = mulberry32((Date.now() % 2147483647) || 12345);
const audio = createAudio();
const input = createInput(canvas);

const g = {
  state: 'title', // title | playing | paused | waveclear | gameover
  score: 0, lives: START_LIVES, wave: 1, bestWave: 1,
  caughtThisWave: 0, totalCaught: 0, streak: 0, comboMult: 1,
  quota: shardQuota(1),
  skiff: createSkiff(),
  shards: [], meteors: [], mines: [], powerUps: [], bolts: [], particles: [],
  starfield: createStarfield(rand, 90),
  shardTimer: 0.4, meteorTimer: 1.4, mineTimer: 4,
  boltCooldown: 0, waveClearTimer: 0, shake: 0, time: 0,
  button: null, // current overlay button rect (canvas coords)
};

function comboForStreak(streak) { return streak >= 5 ? 3 : streak >= 3 ? 2 : 1; }

function startRun() {
  g.state = 'playing';
  g.score = 0; g.lives = START_LIVES; g.wave = 1; g.bestWave = 1;
  g.caughtThisWave = 0; g.totalCaught = 0; g.streak = 0; g.comboMult = 1;
  g.quota = shardQuota(1);
  g.skiff = createSkiff();
  g.shards = []; g.meteors = []; g.mines = []; g.powerUps = []; g.bolts = []; g.particles = [];
  g.shardTimer = 0.4; g.meteorTimer = 1.6; g.mineTimer = 5;
  g.boltCooldown = 0; g.shake = 0;
  audio.unlock(); audio.startAmbient();
  announce('Wave 1. Catch ' + g.quota + ' shards.');
}
function beginWave(n) {
  g.wave = n; g.bestWave = Math.max(g.bestWave, n);
  g.caughtThisWave = 0; g.quota = shardQuota(n);
  g.shards = []; g.meteors = []; g.mines = [];
  g.powerUps = [spawnPowerUp(rand, n)];
  g.shardTimer = 0.5; g.meteorTimer = 1.2; g.mineTimer = 4;
  announce('Wave ' + n + '. Catch ' + g.quota + ' shards.');
}
function gameOver() {
  g.state = 'gameover';
  audio.gameOverJingle(); audio.stopAmbient();
  announce('Game over. Final score ' + g.score + '.');
}
function loseLife(kind) {
  if (g.skiff.invuln > 0) return;
  if (g.skiff.shield) {
    g.skiff.shield = false;
    spawnSparks(g.particles, g.skiff.x, g.skiff.y, '#7dd3fc', 18, rand);
    audio.meteorBoom();
    g.skiff.invuln = INVULN_SECONDS;
    announce('Shield absorbed the hit.');
    return;
  }
  g.lives -= 1; g.shake = 14; g.skiff.invuln = INVULN_SECONDS;
  audio.hitThud();
  spawnSparks(g.particles, g.skiff.x, g.skiff.y, '#f87171', 22, rand);
  announce('Hit! ' + g.lives + ' lives left.');
  if (g.lives <= 0) gameOver();
}

function fireBolt() {
  if (g.boltCooldown > 0) return;
  g.boltCooldown = BOLT_COOLDOWN;
  g.bolts.push(spawnBolt(g.skiff));
  audio.boltZap();
}

function update(dt) {
  g.time += dt;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 30);
  updateParticles(g.particles, dt);

  if (g.state === 'waveclear') {
    g.waveClearTimer -= dt;
    if (g.waveClearTimer <= 0) { beginWave(g.wave + 1); g.state = 'playing'; }
    return;
  }
  if (g.state !== 'playing') return;

  moveSkiff(g.skiff, input.state, dt);
  if (g.boltCooldown > 0) g.boltCooldown -= dt;

  // Spawning.
  g.shardTimer -= dt;
  if (g.shardTimer <= 0) { g.shards.push(spawnShard(rand, g.wave)); g.shardTimer = shardSpawnInterval(g.wave); }
  g.meteorTimer -= dt;
  if (g.meteorTimer <= 0) { g.meteors.push(spawnMeteor(rand, g.wave)); g.meteorTimer = meteorSpawnInterval(g.wave); }
  if (g.wave >= 2) {
    g.mineTimer -= dt;
    if (g.mineTimer <= 0) { g.mines.push(spawnMine(rand, g.wave)); g.mineTimer = mineSpawnInterval(g.wave); }
  }

  const magnetOn = g.skiff.magnet > 0;
  for (const s of g.shards) updateFalling(s, dt, g.skiff, magnetOn);
  for (const m of g.meteors) updateFalling(m, dt, g.skiff, false);
  for (const m of g.mines) updateFalling(m, dt, g.skiff, false);
  for (const p of g.powerUps) updateFalling(p, dt, g.skiff, false);
  updateBolts(g.bolts, dt);

  // Bolts destroy meteors (+5). Mines cannot be shot.
  for (let bi = g.bolts.length - 1; bi >= 0; bi--) {
    const b = g.bolts[bi];
    for (let mi = g.meteors.length - 1; mi >= 0; mi--) {
      if (boltHits(b, g.meteors[mi])) {
        const m = g.meteors[mi];
        spawnSparks(g.particles, m.x, m.y, '#ffb347', 16, rand);
        g.meteors.splice(mi, 1); g.bolts.splice(bi, 1);
        g.score += METEOR_POINTS;
        audio.meteorBoom();
        break;
      }
    }
  }

  // Shards: catch in the net, or lost on the deck (combo breaks).
  for (let i = g.shards.length - 1; i >= 0; i--) {
    const s = g.shards[i];
    if (shardInNet(s, g.skiff)) {
      g.shards.splice(i, 1);
      g.streak += 1; g.comboMult = comboForStreak(g.streak);
      g.score += SHARD_POINTS * g.comboMult;
      g.caughtThisWave += 1; g.totalCaught += 1;
      spawnSparks(g.particles, s.x, s.y, s.hue, 10, rand);
      audio.catchChime(g.comboMult);
      if (g.caughtThisWave >= g.quota) {
        g.state = 'waveclear'; g.waveClearTimer = 1.4;
        audio.waveFanfare();
        announce('Wave ' + g.wave + ' clear!');
      }
    } else if (s.y >= DECK_Y) {
      g.shards.splice(i, 1);
      if (g.streak > 0) { g.streak = 0; g.comboMult = 1; audio.missThud(); }
    }
  }

  // Power-ups.
  for (let i = g.powerUps.length - 1; i >= 0; i--) {
    const p = g.powerUps[i];
    if (hitsSkiff(p, g.skiff)) {
      g.powerUps.splice(i, 1);
      if (p.kind === 'shield') { g.skiff.shield = true; announce('Shield up!'); }
      else if (p.kind === 'magnet') { g.skiff.magnet = MAGNET_SECONDS; announce('Magnet! Shards pulled in for 8 seconds.'); }
      else { g.lives = Math.min(MAX_LIVES, g.lives + 1); announce('Extra life!'); }
      audio.powerChime();
      spawnSparks(g.particles, p.x, p.y, '#facc15', 14, rand);
    } else if (p.y > DECK_Y + 30) g.powerUps.splice(i, 1);
  }

  // Meteors and mines hitting the skiff cost a life.
  for (let i = g.meteors.length - 1; i >= 0; i--) {
    const m = g.meteors[i];
    if (hitsSkiff(m, g.skiff)) { g.meteors.splice(i, 1); loseLife('meteor'); }
    else if (m.y > VIEW_H + 40) g.meteors.splice(i, 1);
  }
  for (let i = g.mines.length - 1; i >= 0; i--) {
    const m = g.mines[i];
    if (hitsSkiff(m, g.skiff)) { g.mines.splice(i, 1); loseLife('mine'); }
    else if (m.y > VIEW_H + 40) g.mines.splice(i, 1);
  }
}

function inButton(p, b) { return b && p && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

function handleInput() {
  const st = input.state;
  // Edge-triggered keys.
  if (input.consumePressed('m')) { const muted = audio.toggleMute(); announce(muted ? 'Muted.' : 'Sound on.'); }
  if (input.consumePressed('p')) {
    if (g.state === 'playing') { g.state = 'paused'; announce('Paused.'); }
    else if (g.state === 'paused') { g.state = 'playing'; announce('Resumed.'); }
  }
  if (input.consumePressed('r') || input.consumePressed('enter')) {
    if (g.state === 'gameover' || g.state === 'title' || g.state === 'paused') startRun();
  }
  if (input.consumePressed(' ')) {
    if (g.state === 'playing') fireBolt();
    else if (g.state === 'title' || g.state === 'gameover') startRun();
  }
  const click = input.consumeClick();
  if (click) {
    audio.unlock();
    if (g.state === 'playing') fireBolt();
    else if (inButton(click, g.button)) startRun();
    else if (g.state === 'paused' && inButton(click, g.button)) g.state = 'playing';
  }
  input.clearPressed();
}

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function render() {
  const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, g, g.time, shakeX, shakeY);
  if (g.state === 'title') g.button = drawTitle(ctx);
  else if (g.state === 'paused') g.button = drawPaused(ctx, audio.muted);
  else if (g.state === 'waveclear') { drawHud(ctx, g); g.button = drawWaveClear(ctx, g.wave); }
  else if (g.state === 'gameover') g.button = drawGameOver(ctx, g);
  else { drawHud(ctx, g); g.button = null; }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleInput();
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Read-only state for automated playtesting (no gameplay effect).
window.__starlight = {
  get state() { return g.state; },
  get score() { return g.score; },
  get lives() { return g.lives; },
  get wave() { return g.wave; },
  get bestWave() { return g.bestWave; },
  get caughtThisWave() { return g.caughtThisWave; },
  get totalCaught() { return g.totalCaught; },
  get streak() { return g.streak; },
  get comboMult() { return g.comboMult; },
  get quota() { return g.quota; },
  get skiffX() { return g.skiff.x; },
  get shardCount() { return g.shards.length; },
  get meteorCount() { return g.meteors.length; },
  get mineCount() { return g.mines.length; },
  get powerUpCount() { return g.powerUps.length; },
  get shield() { return g.skiff.shield; },
  get magnet() { return g.skiff.magnet; },
  nearestShard() { return g.shards.length ? { x: g.shards[0].x, y: g.shards[0].y } : null; },
  nearestMeteor() { return g.meteors.length ? { x: g.meteors[0].x, y: g.meteors[0].y } : null; },
  nearestPowerUp() { return g.powerUps.length ? { x: g.powerUps[0].x, y: g.powerUps[0].y, kind: g.powerUps[0].kind } : null; },
};
