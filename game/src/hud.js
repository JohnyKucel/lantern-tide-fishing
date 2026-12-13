// Lantern Tide HUD: a small type scale (display serif for the title, one
// sans for everything else), tabular-feeling numerals, and panels grouped
// by space — day state top, catch log right, controls along the bottom.

import { BAITS, RARITY_COLORS, UPGRADES, upgradeCost } from './species.js';
import { VIEW_W, VIEW_H } from './scene.js';

const CREAM = '#fdf6e3';
const SAND = '#e8d5ae';
const GOLD = '#ffd166';
const PANEL = 'rgba(16,38,48,0.82)';
const PANEL_EDGE = 'rgba(255,209,102,0.45)';

export function roundedPanel(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function coinIcon(ctx, x, y, r = 10) {
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b8740d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#8a5a08';
  ctx.font = `900 ${r + 3}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
}

function fishIcon(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 13, y);
  ctx.quadraticCurveTo(x + 2, y - 8, x - 8, y - 3);
  ctx.lineTo(x - 15, y - 9);
  ctx.lineTo(x - 13, y);
  ctx.lineTo(x - 15, y + 9);
  ctx.lineTo(x - 8, y + 3);
  ctx.quadraticCurveTo(x + 2, y + 8, x + 13, y);
  ctx.fill();
  ctx.fillStyle = '#10262f';
  ctx.beginPath(); ctx.arc(x + 8, y - 1.5, 1.8, 0, 6.29); ctx.fill();
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function drawTopBar(ctx, game) {
  roundedPanel(ctx, 14, 12, VIEW_W - 28, 62, 16);
  // Title block.
  ctx.fillStyle = CREAM;
  ctx.font = '700 27px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Lantern Tide', 32, 36);
  label(ctx, 'ONE GOLDEN DAY OF FISHING', 33, 59, 10.5, SAND, 700);

  // Coins, catches, combo — the day's worth so far.
  coinIcon(ctx, 292, 34, 11);
  label(ctx, `${game.coins}`, 312, 35, 24, GOLD, 900);
  label(ctx, 'coins', 313, 58, 11, SAND, 700);
  fishIcon(ctx, 408, 34, '#8fd0ff');
  label(ctx, `${game.catchLog.length} caught`, 428, 35, 20, CREAM, 800);
  label(ctx, game.combo > 1 ? `combo ×${game.combo}` : 'combo —', 429, 58, 11, game.combo > 1 ? '#ffb3d9' : SAND, 700);

  // Day clock with a sun-track progress bar.
  label(ctx, formatClock(game.timeLeft), 640, 33, 27, game.timeLeft < 30 ? '#ff9e6b' : CREAM, 900, 'center');
  const barX = 548; const barW = 184;
  ctx.fillStyle = 'rgba(253,246,227,0.22)';
  ctx.beginPath(); ctx.roundRect(barX, 52, barW, 8, 4); ctx.fill();
  const dayGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  dayGrad.addColorStop(0, '#ffd166');
  dayGrad.addColorStop(0.6, '#f08a4b');
  dayGrad.addColorStop(1, '#6b4a7a');
  ctx.fillStyle = dayGrad;
  ctx.beginPath(); ctx.roundRect(barX, 52, barW * Math.max(0.02, game.dayProgress), 8, 4); ctx.fill();
  label(ctx, 'sunset', barX + barW + 8, 56, 11, SAND, 700);

  // Bait selector on the right of the bar.
  const bait = BAITS[game.baitIndex];
  label(ctx, 'BAIT  Q / E', 1012, 26, 10.5, SAND, 700, 'right');
  ctx.fillStyle = bait.color;
  ctx.beginPath(); ctx.ellipse(1030, 44, 6, 9.5, 0.5, 0, 6.29); ctx.fill();
  label(ctx, bait.name, 1046, 38, 18, CREAM, 800);
  label(ctx, bait.note, 1046, 58, 11.5, SAND, 600);
}

function drawCatchLog(ctx, game, expanded) {
  const w = expanded ? 372 : 246;
  const x = VIEW_W - w - 14;
  const y = 86;
  const rows = expanded ? 6 : 4;
  const h = expanded ? 356 : 196;
  roundedPanel(ctx, x, y, w, h, 16);
  label(ctx, expanded ? 'Catch Log — what the day was worth' : 'CATCH LOG', x + 16, y + 24, expanded ? 17 : 12, GOLD, 900);
  if (!expanded) label(ctx, 'L', x + w - 16, y + 24, 12, SAND, 800, 'right');
  const entries = game.catchLog.slice(-rows).reverse();
  if (entries.length === 0) {
    label(ctx, 'No fish yet — cast toward', x + 16, y + 56, 13.5, SAND, 600);
    label(ctx, 'the glittering water.', x + 16, y + 76, 13.5, SAND, 600);
  }
  entries.forEach((entry, i) => {
    const rowY = y + 54 + i * (expanded ? 30 : 27);
    fishIcon(ctx, x + 24, rowY, entry.color);
    label(ctx, entry.name, x + 46, rowY - 6, expanded ? 15.5 : 13.5, CREAM, 800);
    label(ctx, `${entry.rarity} · ${entry.weight.toFixed(1)} kg`, x + 46, rowY + 9, 11, RARITY_COLORS[entry.rarity], 700);
    coinIcon(ctx, x + w - 62, rowY, 8);
    label(ctx, `+${entry.value}`, x + w - 48, rowY, 15, GOLD, 900);
  });
  const totalY = y + h - (expanded ? 118 : 26);
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 16, totalY - 14); ctx.lineTo(x + w - 16, totalY - 14); ctx.stroke();
  label(ctx, `Day total: ${game.coins} coins · ${game.catchLog.length} fish`, x + 16, totalY + 2, expanded ? 15 : 12.5, CREAM, 800);

  if (expanded) drawShop(ctx, game, x + 16, totalY + 26, w - 32);
}

function drawShop(ctx, game, x, y, w) {
  label(ctx, 'TACKLE SHOP — press 1 · 2 · 3', x, y, 12, GOLD, 900);
  UPGRADES.forEach((upgrade, i) => {
    const rowY = y + 26 + i * 27;
    const level = game.upgradeLevels[upgrade.id];
    const cost = upgradeCost(upgrade, level);
    const afford = game.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(255,209,102,0.16)' : 'rgba(253,246,227,0.07)';
    ctx.beginPath(); ctx.roundRect(x, rowY - 12, w, 24, 8); ctx.fill();
    label(ctx, upgrade.key, x + 14, rowY, 14, GOLD, 900, 'center');
    label(ctx, `${upgrade.name} ${'●'.repeat(level)}${'○'.repeat(Math.max(0, 4 - level))}`, x + 30, rowY, 14, CREAM, 800);
    label(ctx, upgrade.note, x + 30 + 162, rowY, 11, SAND, 600);
    coinIcon(ctx, x + w - 52, rowY, 8);
    label(ctx, `${cost}`, x + w - 38, rowY, 14, afford ? GOLD : '#9aa5a8', 900);
  });
}

function drawShopStrip(ctx, game) {
  // Compact shop reminder bottom-left, so upgrades are always discoverable.
  const x = 14; const y = VIEW_H - 118; const w = 330; const h = 62;
  roundedPanel(ctx, x, y, w, h, 14);
  label(ctx, 'SHOP', x + 14, y + 16, 11, GOLD, 900);
  UPGRADES.forEach((upgrade, i) => {
    const colX = x + 14 + i * 108;
    const level = game.upgradeLevels[upgrade.id];
    const cost = upgradeCost(upgrade, level);
    label(ctx, `${upgrade.key} ${upgrade.name.split(' ')[1]}${level ? ` ${level}` : ''}`, colX, y + 34, 13, CREAM, 800);
    coinIcon(ctx, colX + 7, y + 51, 7);
    label(ctx, `${cost}`, colX + 19, y + 51, 12.5, game.coins >= cost ? GOLD : '#9aa5a8', 800);
  });
}

function drawPowerMeter(ctx, game) {
  if (game.phase !== 'charging' && game.phase !== 'ready') return;
  const x = 470; const y = VIEW_H - 108; const w = 340; const h = 20;
  roundedPanel(ctx, x - 14, y - 30, w + 28, 62, 14);
  label(ctx, game.phase === 'charging' ? 'CAST POWER — release to throw!' : 'HOLD CLICK / SPACE TO CHARGE', x + w / 2, y - 14, 12.5, GOLD, 900, 'center');
  ctx.fillStyle = 'rgba(253,246,227,0.2)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  const power = game.phase === 'charging' ? game.power : 0;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#8fd0ff');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  if (power > 1) { ctx.beginPath(); ctx.roundRect(x, y, w * power / 100, h, 9); ctx.fill(); }
  ctx.strokeStyle = 'rgba(253,246,227,0.6)';
  ctx.lineWidth = 1.4;
  for (const tick of [0.25, 0.5, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(x + w * tick, y + 3);
    ctx.lineTo(x + w * tick, y + h - 3);
    ctx.stroke();
  }
}

function drawReelMeters(ctx, game) {
  if (game.phase !== 'reeling' || !game.hooked) return;
  const x = 400; const y = VIEW_H - 122; const w = 480;
  roundedPanel(ctx, x - 16, y - 40, w + 32, 104, 16);
  const fish = game.hooked;
  label(ctx, `${fish.species.name} — ${fish.weight.toFixed(1)} kg`, x, y - 20, 17, CREAM, 900);
  label(ctx, fish.surge > 0.35
    ? (fish.surgeDir < 0 ? 'IT RUNS LEFT — hold D!' : 'IT RUNS RIGHT — hold A!')
    : 'HOLD to reel · ease off in the red', x + w, y - 20, 13.5,
    fish.surge > 0.35 ? '#ff9e6b' : SAND, 800, 'right');

  // Tension bar with a green sweet zone and a red danger zone.
  label(ctx, 'TENSION', x, y + 4, 11, SAND, 800);
  const barY = y + 14;
  const zones = [[0, 0.45, '#3fae6a'], [0.45, 0.75, '#ffd166'], [0.75, 1, '#e4572e']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.roundRect(x + w * from, barY, w * (to - from) - 3, 17, 6);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const needleX = x + w * Math.min(1, game.tension / 100);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#10262f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(needleX, barY - 5);
  ctx.lineTo(needleX + 8, barY - 15);
  ctx.lineTo(needleX - 8, barY - 15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(needleX - 2, barY - 4, 4, 25);

  // Reel progress and fish stamina side by side.
  label(ctx, 'REEL IN', x, y + 47, 11, SAND, 800);
  ctx.fillStyle = 'rgba(253,246,227,0.2)';
  ctx.beginPath(); ctx.roundRect(x + 62, y + 40, 190, 12, 6); ctx.fill();
  ctx.fillStyle = '#8fd0ff';
  ctx.beginPath(); ctx.roundRect(x + 62, y + 40, 190 * Math.min(1, fish.progress / 100), 12, 6); ctx.fill();
  label(ctx, 'STAMINA', x + 272, y + 47, 11, SAND, 800);
  ctx.fillStyle = 'rgba(253,246,227,0.2)';
  ctx.beginPath(); ctx.roundRect(x + 334, y + 40, 146, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffb3d9';
  ctx.beginPath(); ctx.roundRect(x + 334, y + 40, 146 * Math.max(0, fish.stamina / 100), 12, 6); ctx.fill();
}

function drawCatchCard(ctx, game) {
  if (!game.catchCard) return;
  const card = game.catchCard;
  const w = 380; const h = 118;
  const x = VIEW_W / 2 - w / 2; const y = 108;
  const pop = Math.min(1, card.age * 5);
  ctx.save();
  ctx.translate(VIEW_W / 2, y + h / 2);
  ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
  ctx.translate(-VIEW_W / 2, -(y + h / 2));
  roundedPanel(ctx, x, y, w, h, 18);
  ctx.strokeStyle = RARITY_COLORS[card.rarity];
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 15); ctx.stroke();
  label(ctx, 'CAUGHT!', x + w / 2, y + 24, 13, GOLD, 900, 'center');
  ctx.fillStyle = CREAM;
  ctx.font = '700 31px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(card.name, x + w / 2, y + 56);
  label(ctx, `${card.rarity} · ${card.weight.toFixed(1)} kg`, x + w / 2 - 58, y + 92, 15, RARITY_COLORS[card.rarity], 800, 'center');
  coinIcon(ctx, x + w / 2 + 42, y + 92, 9);
  label(ctx, `+${card.value} coins`, x + w / 2 + 104, y + 92, 16, GOLD, 900, 'center');
  ctx.restore();
}

function drawHintBar(ctx, game) {
  const hints = {
    ready: 'Mouse aims · hold Click / Space to charge the cast · Q/E bait · 1/2/3 shop · L log',
    charging: 'Release to cast — farther water, deeper fish',
    casting: 'The cast sails out over the lagoon…',
    waiting: 'Watch the bobber… nibbles mean a fish is near. Click early and you scare it off.',
    bite: 'NOW! Click / Space to set the hook!',
    reeling: 'Hold to reel · release when tension is red · A/D counter the run',
    caught: 'Beautiful. Cast again while the light lasts.',
    summary: 'Press R to fish another day',
  };
  const text = hints[game.phase] || '';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(text).width + 44;
  roundedPanel(ctx, VIEW_W / 2 - w / 2, VIEW_H - 44, w, 32, 16);
  label(ctx, text, VIEW_W / 2, VIEW_H - 28, 15, game.phase === 'bite' ? GOLD : CREAM, 700, 'center');
}

function drawSummary(ctx, game) {
  if (game.phase !== 'summary') return;
  ctx.fillStyle = 'rgba(10,20,34,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 520; const h = 400;
  const x = VIEW_W / 2 - w / 2; const y = VIEW_H / 2 - h / 2;
  roundedPanel(ctx, x, y, w, h, 22);
  ctx.fillStyle = CREAM;
  ctx.font = '700 40px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('The Day Is Done', VIEW_W / 2, y + 52);
  label(ctx, 'LANTERN LIT · LAGOON QUIET · NET FULL OF STORIES', VIEW_W / 2, y + 88, 11.5, SAND, 700, 'center');
  const heaviest = game.catchLog.reduce((best, e) => (!best || e.weight > best.weight ? e : best), null);
  const rows = [
    ['Fish caught', `${game.catchLog.length}`],
    ['Coins earned', `${game.coins}`],
    ['Heaviest catch', heaviest ? `${heaviest.name} · ${heaviest.weight.toFixed(1)} kg` : '—'],
    ['Best combo', `×${Math.max(1, game.bestCombo)}`],
  ];
  rows.forEach(([name, value], i) => {
    const rowY = y + 138 + i * 42;
    label(ctx, name, x + 56, rowY, 18, SAND, 700);
    label(ctx, value, x + w - 56, rowY, 20, CREAM, 900, 'right');
  });
  const grade = game.coins >= 700 ? 'S — Lagoon Legend'
    : game.coins >= 450 ? 'A — Master Angler'
    : game.coins >= 260 ? 'B — Fine Fisher'
    : game.coins >= 120 ? 'C — Pleasant Day' : 'D — The fish send regards';
  label(ctx, grade, VIEW_W / 2, y + 322, 26, GOLD, 900, 'center');
  label(ctx, 'Press R to fish another golden day', VIEW_W / 2, y + 362, 16, CREAM, 700, 'center');
}

function drawPauseAndTitle(ctx, game) {
  if (!game.started && game.phase === 'ready') {
    const w = 430; const x = 30; const y = 196;
    roundedPanel(ctx, x, y, w, 128, 18);
    ctx.fillStyle = CREAM;
    ctx.font = '700 34px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Lantern Tide', x + 24, y + 36);
    label(ctx, 'Three minutes of golden light. Cast far,', x + 24, y + 70, 16, SAND, 600);
    label(ctx, 'hook on the “!”, and fill the log book.', x + 24, y + 92, 16, SAND, 600);
    label(ctx, 'Hold click to cast →', x + 24, y + 114, 14, GOLD, 900);
  }
  if (game.paused) {
    ctx.fillStyle = 'rgba(10,20,34,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = CREAM;
    ctx.font = '700 44px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 16);
    label(ctx, 'P to resume · M sound on/off', VIEW_W / 2, VIEW_H / 2 + 28, 17, SAND, 700, 'center');
  }
  if (game.toast) {
    ctx.font = '800 16px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(game.toast.text).width + 40;
    roundedPanel(ctx, VIEW_W / 2 - w / 2, 86, w, 36, 18);
    label(ctx, game.toast.text, VIEW_W / 2, 104, 16, GOLD, 800, 'center');
  }
}

export function drawHud(ctx, game) {
  drawTopBar(ctx, game);
  drawCatchLog(ctx, game, game.logOpen);
  if (!game.logOpen) drawShopStrip(ctx, game);
  drawPowerMeter(ctx, game);
  drawReelMeters(ctx, game);
  drawCatchCard(ctx, game);
  drawHintBar(ctx, game);
  drawPauseAndTitle(ctx, game);
  drawSummary(ctx, game);
}
