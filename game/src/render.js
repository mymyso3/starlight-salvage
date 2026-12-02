// Starlight Salvage — all canvas drawing. One job: turn game state into pixels.
// Deep-space palette, glowing shards, cratered meteors, animated thruster, parallax
// starfield. HUD text is large so it reads at a glance when shrunk.
import { VIEW_W, VIEW_H, DECK_Y, SKIFF_Y } from './config.js';

export function createStarfield(rand, count) {
  const layers = [];
  for (let l = 0; l < 3; l++) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({ x: rand() * VIEW_W, y: rand() * VIEW_H, r: 0.6 + rand() * (l + 0.8), tw: rand() * Math.PI * 2 });
    }
    layers.push({ speed: 12 + l * 22, stars });
  }
  return layers;
}
export function drawBackground(ctx, starfield, time, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#070b24'); g.addColorStop(0.6, '#0d1233'); g.addColorStop(1, '#1a0f33');
  ctx.fillStyle = g; ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  // Nebula blobs.
  ctx.globalAlpha = 0.16;
  for (const [x, y, r, c] of [[300, 160, 190, '#5b3df0'], [980, 260, 220, '#0e7490'], [640, 520, 160, '#9d174d']]) {
    const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
    ng.addColorStop(0, c); ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const layer of starfield) {
    for (const s of layer.stars) {
      const a = 0.45 + 0.4 * Math.sin(time * 1.5 + s.tw);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath(); ctx.arc(s.x, (s.y + time * layer.speed) % VIEW_H, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Deck: a glowing salvage platform line at the bottom.
  ctx.fillStyle = '#141a38'; ctx.fillRect(-20, DECK_Y, VIEW_W + 40, VIEW_H - DECK_Y);
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(-20, DECK_Y, VIEW_W + 40, 3);
  ctx.fillStyle = '#f59e0b';
  for (let x = 20; x < VIEW_W; x += 80) ctx.fillRect(x, DECK_Y + 12, 40, 4);
  ctx.restore();
}

function drawStar(ctx, x, y, r, color, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.shadowColor = color; ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, rr = i % 2 === 0 ? r : r * 0.38;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawMeteorRock(ctx, m) {
  ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
  ctx.fillStyle = '#8a6d4b';
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, rr = m.r * (0.82 + 0.18 * Math.sin(i * 2.7));
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4630';
  for (const [cx, cy, cr] of [[-m.r * 0.3, -m.r * 0.2, m.r * 0.28], [m.r * 0.35, m.r * 0.25, m.r * 0.22], [m.r * 0.1, -m.r * 0.45, m.r * 0.16]]) {
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, m.r * 0.7, 0.4, 1.6); ctx.stroke();
  ctx.restore();
}
function drawMine(ctx, m, time) {
  const pulse = 1 + 0.12 * Math.sin(m.pulse);
  ctx.save(); ctx.translate(m.x, m.y); ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#f87171'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * m.r * 0.8, Math.sin(a) * m.r * 0.8);
    ctx.lineTo(Math.cos(a) * (m.r + 9), Math.sin(a) * (m.r + 9)); ctx.stroke();
  }
  ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#1f2937';
  ctx.beginPath(); ctx.arc(0, 0, m.r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(0, 0, m.r * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawPowerUp(ctx, p) {
  const bobY = p.y + Math.sin(p.bob * 3) * 4;
  ctx.save(); ctx.translate(p.x, bobY);
  ctx.shadowColor = '#facc15'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.kind === 'shield' ? 'S' : p.kind === 'magnet' ? 'M' : '+', 0, 1);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, p.r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawSkiff(ctx, skiff, time) {
  ctx.save();
  ctx.translate(skiff.x, skiff.y);
  if (skiff.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Thruster flame.
  const flame = 16 + Math.sin(time * 30) * 6 + skiff.thrust * 10;
  ctx.fillStyle = '#fb923c';
  ctx.beginPath(); ctx.moveTo(-12, 20); ctx.lineTo(0, 20 + flame); ctx.lineTo(12, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath(); ctx.moveTo(-6, 20); ctx.lineTo(0, 20 + flame * 0.6); ctx.lineTo(6, 20); ctx.closePath(); ctx.fill();
  // Hull.
  ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.moveTo(-58, 6); ctx.lineTo(-30, -14); ctx.lineTo(30, -14); ctx.lineTo(58, 6); ctx.lineTo(34, 18); ctx.lineTo(-34, 18); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0c4a6e';
  ctx.beginPath(); ctx.moveTo(-30, -14); ctx.lineTo(30, -14); ctx.lineTo(18, 2); ctx.lineTo(-18, 2); ctx.closePath(); ctx.fill();
  // Cockpit + net arc.
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath(); ctx.arc(0, -8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -26, 34, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.strokeStyle = 'rgba(250,204,21,0.5)'; ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 13, -26 - Math.sqrt(Math.max(0, 34 * 34 - (i * 13) ** 2)) * 0.4);
    ctx.lineTo(i * 13, -26); ctx.stroke();
  }
  if (skiff.shield) {
    ctx.strokeStyle = 'rgba(125,211,252,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawWorld(ctx, g, time, shakeX, shakeY) {
  drawBackground(ctx, g.starfield, time, shakeX, shakeY);
  for (const b of g.bolts) {
    ctx.save(); ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(b.x - 3, b.y - 14, 6, 26);
    ctx.restore();
  }
  for (const s of g.shards) drawStar(ctx, s.x, s.y, s.r, s.hue, s.angle);
  for (const m of g.meteors) drawMeteorRock(ctx, m);
  for (const m of g.mines) drawMine(ctx, m, time);
  for (const p of g.powerUps) drawPowerUp(ctx, p);
  for (const pt of g.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawSkiff(ctx, g.skiff, time);
}

export function drawHud(ctx, g) {
  ctx.save();
  ctx.textBaseline = 'middle';
  // Lives top-left.
  ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#f87171';
  ctx.fillText('♥'.repeat(Math.max(0, g.lives)), 24, 34);
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('♥'.repeat(Math.max(0, 5 - g.lives)), 24 + 30 * g.lives, 34);
  if (g.skiff.shield) { ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('SHIELD', 24, 66); }
  if (g.skiff.magnet > 0) { ctx.fillStyle = '#facc15'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('MAGNET ' + Math.ceil(g.skiff.magnet) + 's', 24, 66 + (g.skiff.shield ? 24 : 0)); }
  // Score top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 40px sans-serif';
  ctx.fillText(String(g.score), VIEW_W / 2, 32);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 18px sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 62);
  if (g.comboMult > 1) {
    ctx.fillStyle = '#facc15'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('COMBO ×' + g.comboMult, VIEW_W / 2, 92);
  }
  // Quota progress under the score.
  const quota = g.quota;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(VIEW_W / 2 - 110, 108, 220, 12);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(VIEW_W / 2 - 110, 108, 220 * Math.min(1, g.caughtThisWave / quota), 12);
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('SHARDS ' + g.caughtThisWave + ' / ' + quota, VIEW_W / 2, 134);
  // Wave top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 30px sans-serif';
  ctx.fillText('WAVE ' + g.wave, VIEW_W - 24, 34);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('BEST ' + g.bestWave, VIEW_W - 24, 62);
  ctx.restore();
}

function overlay(ctx, title, lines, buttonLabel) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 64px sans-serif';
  ctx.fillText(title, VIEW_W / 2, 210);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '24px sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, VIEW_W / 2, 300 + i * 36));
  let btn = null;
  if (buttonLabel) {
    btn = { x: VIEW_W / 2 - 150, y: 470, w: 300, h: 64 };
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    ctx.fillStyle = '#1e293b'; ctx.font = 'bold 28px sans-serif';
    ctx.fillText(buttonLabel, VIEW_W / 2, btn.y + 33);
  }
  ctx.restore();
  return btn;
}
export function drawTitle(ctx) {
  return overlay(ctx, '★ STARLIGHT SALVAGE ★', [
    'Catch falling star-shards in your net — chained catches build a combo.',
    'Blast meteors with bolts. Dodge the void mines — they cannot be shot.',
    'Move: ← → or A / D or mouse   •   Fire: Space or click',
    'P pause   •   M mute   •   R restart',
    'Clear each wave\'s shard quota to advance. Good luck, salvager!',
  ], 'LAUNCH  ▶');
}
export function drawPaused(ctx, muted) {
  return overlay(ctx, 'PAUSED', ['Press P or click Resume to keep salvaging.', muted ? 'Sound: MUTED (M to unmute)' : 'Sound: ON (M to mute)'], 'RESUME  ▶');
}
export function drawWaveClear(ctx, wave) {
  ctx.save();
  ctx.fillStyle = 'rgba(250,204,21,0.25)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a'; ctx.font = 'bold 56px sans-serif';
  ctx.fillText('WAVE ' + wave + ' CLEAR!', VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.fillStyle = '#f8fafc'; ctx.font = '28px sans-serif';
  ctx.fillText('Next wave incoming…', VIEW_W / 2, VIEW_H / 2 + 30);
  ctx.restore();
  return null;
}
export function drawGameOver(ctx, g) {
  return overlay(ctx, 'GAME OVER', [
    'Final score: ' + g.score,
    'Best wave: ' + g.bestWave + '   •   Shards caught: ' + g.totalCaught,
    'The starfield keeps its salvage — for now.',
  ], 'FLY AGAIN  ↻');
}
