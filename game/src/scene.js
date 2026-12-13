// Lantern Tide scenery: every pixel is drawn in code. One warm light source
// (the low sun, then the dock lantern) ties the lagoon together, and the
// palette slides from golden hour to dusk as the fishing day runs out.

import { makeSeededRandom } from './species.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 438;
export const DOCK_END_X = 398;
export const HAND = { x: 296, y: 368 };

const decor = makeSeededRandom(20261213);
const STARS = Array.from({ length: 90 }, () => ({ x: decor() * VIEW_W, y: decor() * 300, r: 0.8 + decor() * 1.6, tw: decor() * 6.28 }));
const CLOUDS = Array.from({ length: 7 }, (_, i) => ({ x: 90 + i * 185 + decor() * 70, y: 52 + decor() * 130, s: 0.7 + decor() * 0.9, drift: 2 + decor() * 4 }));
const PLANTS = Array.from({ length: 46 }, () => ({ x: 30 + decor() * 1220, h: 34 + decor() * 92, sway: decor() * 6.28, hue: decor() }));
const ROCKS = Array.from({ length: 16 }, () => ({ x: decor() * VIEW_W, w: 26 + decor() * 74, h: 10 + decor() * 22 }));
const SPARKLES = Array.from({ length: 70 }, () => ({ x: decor() * VIEW_W, y: WATER_Y + 6 + decor() * 120, p: decor() * 6.28, len: 8 + decor() * 30 }));
const REEDS = Array.from({ length: 30 }, () => ({ x: 1090 + decor() * 180, h: 62 + decor() * 78, lean: (decor() - 0.5) * 22, head: decor() > 0.45 }));
const LILIES = [
  { x: 560, y: WATER_Y + 16, r: 30 }, { x: 626, y: WATER_Y + 30, r: 21 },
  { x: 1046, y: WATER_Y + 22, r: 34 }, { x: 1128, y: WATER_Y + 40, r: 22 },
  { x: 486, y: WATER_Y + 44, r: 18 },
];

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function mixColor(a, b, t) {
  const ca = hexToRgb(a); const cb = hexToRgb(b);
  const parts = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${parts[0]},${parts[1]},${parts[2]})`;
}
function paletteAt(day) {
  const stops = [
    { at: 0, skyTop: '#6d8fc4', skyMid: '#f0a35e', horizon: '#ffd9a0', waterTop: '#2f8b8f', waterDeep: '#123f4e', hillFar: '#7a6a9c', hillNear: '#4c5a78' },
    { at: 0.55, skyTop: '#54649e', skyMid: '#e87e52', horizon: '#ffb37a', waterTop: '#26707e', waterDeep: '#0f3446', hillFar: '#63558c', hillNear: '#3d4a68' },
    { at: 1, skyTop: '#1c2a52', skyMid: '#6b4a7a', horizon: '#d96f5a', waterTop: '#1d4e5e', waterDeep: '#08222f', hillFar: '#3a3560', hillNear: '#232c48' },
  ];
  let lo = stops[0]; let hi = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (day >= stops[i].at && day <= stops[i + 1].at) { lo = stops[i]; hi = stops[i + 1]; break; }
  }
  const t = hi.at === lo.at ? 0 : (day - lo.at) / (hi.at - lo.at);
  const out = {};
  for (const key of Object.keys(lo)) if (key !== 'at') out[key] = mixColor(lo[key], hi[key], t);
  return out;
}

export function rodTip(game) {
  const bend = game.rodBend || 0;
  return { x: 458 - bend * 26, y: 268 + bend * 58 };
}

function drawSky(ctx, game, t, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.58, pal.skyMid);
  grad.addColorStop(1, pal.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  const dusk = Math.max(0, (game.dayProgress - 0.55) / 0.45);
  if (dusk > 0) {
    for (const star of STARS) {
      ctx.globalAlpha = dusk * (0.45 + 0.4 * Math.sin(t * 1.7 + star.tw));
      ctx.fillStyle = '#fff6dd';
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A slim moon climbs as the sun leaves.
    const moonX = 1086; const moonY = 128 - dusk * 34;
    ctx.globalAlpha = dusk;
    ctx.fillStyle = '#fdf3d8';
    ctx.beginPath(); ctx.arc(moonX, moonY, 24, 0, 6.29); ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(moonX + 11, moonY - 6, 21, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Sun with a warm halo, sinking toward the horizon all day.
  const sunX = 872;
  const sunY = 236 + game.dayProgress * 142;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)');
  halo.addColorStop(0.35, 'rgba(255,166,88,0.34)');
  halo.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 47, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, 6.29); ctx.fill();

  for (const cloud of CLOUDS) {
    const cx = ((cloud.x + t * cloud.drift) % (VIEW_W + 320)) - 160;
    ctx.fillStyle = 'rgba(255,205,170,0.55)';
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * cloud.s, cloud.y + dy * cloud.s, r * cloud.s * 1.7, r * cloud.s * 0.52, 0, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(146,96,128,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cloud.y + 16 * cloud.s, 62 * cloud.s, 11 * cloud.s, 0, 0, 6.29);
    ctx.fill();
  }

  // Distant birds heading home.
  ctx.strokeStyle = 'rgba(38,42,72,0.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const bx = ((i * 173 + t * 17) % (VIEW_W + 160)) - 80;
    const by = 96 + i * 26 + Math.sin(t * 0.9 + i * 2.1) * 7;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, seedOffset, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.0042 + seedOffset)) * amp
      - Math.sin(x * 0.013 + seedOffset * 2) * amp * 0.24;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, game, t, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, mixColor('#1d6373', '#0d2c40', game.dayProgress));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Sun glitter path under the sun.
  const sunX = 872;
  for (let row = 0; row < 15; row += 1) {
    const y = WATER_Y + 8 + row * 15;
    const spread = 26 + row * 11;
    const wobble = Math.sin(t * 2.2 + row * 1.9) * 14;
    ctx.globalAlpha = 0.34 - row * 0.018;
    ctx.fillStyle = '#ffcf87';
    ctx.beginPath();
    ctx.ellipse(sunX + wobble, y, spread * (0.55 + 0.3 * Math.sin(t * 3 + row)), 3.2, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const spark of SPARKLES) {
    const shimmer = 0.5 + 0.5 * Math.sin(t * 2.6 + spark.p + spark.x * 0.01);
    ctx.globalAlpha = 0.1 + shimmer * 0.3;
    ctx.strokeStyle = '#ffe3ae';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(spark.x, spark.y + Math.sin(t * 1.8 + spark.p) * 2);
    ctx.lineTo(spark.x + spark.len * shimmer, spark.y + Math.sin(t * 1.8 + spark.p) * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Gentle light shafts slanting into the deep.
  ctx.save();
  ctx.globalAlpha = 0.07 + (1 - game.dayProgress) * 0.05;
  ctx.fillStyle = '#ffe9b8';
  for (let i = 0; i < 4; i += 1) {
    const x = 560 + i * 190 + Math.sin(t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 70, WATER_Y);
    ctx.lineTo(x + 150, VIEW_H);
    ctx.lineTo(x + 10, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawUnderwaterPlants(ctx, t) {
  ctx.fillStyle = '#0c2b33';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) ctx.lineTo(x, VIEW_H - 16 - Math.sin(x * 0.011) * 9);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  for (const rock of ROCKS) {
    ctx.fillStyle = 'rgba(24,58,66,0.9)';
    ctx.beginPath();
    ctx.ellipse(rock.x, VIEW_H - 12, rock.w / 2, rock.h, 0, Math.PI, 6.29);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (const plant of PLANTS) {
    const sway = Math.sin(t * 1.3 + plant.sway) * 9;
    ctx.strokeStyle = plant.hue > 0.5 ? 'rgba(46,160,130,0.75)' : 'rgba(30,120,110,0.75)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(plant.x, VIEW_H - 8);
    ctx.quadraticCurveTo(plant.x + sway * 0.4, VIEW_H - plant.h * 0.6, plant.x + sway, VIEW_H - plant.h);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(plant.x + 7, VIEW_H - 8);
    ctx.quadraticCurveTo(plant.x + 7 - sway * 0.3, VIEW_H - plant.h * 0.45, plant.x + 7 - sway * 0.7, VIEW_H - plant.h * 0.72);
    ctx.stroke();
  }
}

// One code-drawn fish. dir is 1 (swimming right) or -1; wag drives the tail.
export function drawFish(ctx, species, x, y, dir, wag, scale = 1, tilt = 0) {
  const len = species.length * scale;
  const hgt = len * (species.id === 'eel' ? 0.2 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * dir);
  ctx.scale(dir, 1);
  const tailSwing = Math.sin(wag) * len * 0.14;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.66, -hgt * 0.72 + tailSwing, -len * 0.72, -hgt * 0.78 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.58, tailSwing * 0.6, -len * 0.72, hgt * 0.78 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.66, hgt * 0.72 + tailSwing, -len * 0.42, 0);
  ctx.fill();

  // Body: a plump teardrop, nose to the right.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.72, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.56, -len * 0.12, -hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.44, -hgt * 0.34, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.44, hgt * 0.34, -len * 0.12, hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.56, len * 0.5, 0);
  ctx.fill();

  // Markings: koi patches, otherwise soft bands.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = species.stripe;
  if (species.id === 'koi' || species.id === 'lantern') {
    for (const [px, py, pr] of [[0.18, -0.16, 0.2], [-0.08, 0.12, 0.24], [-0.3, -0.1, 0.15], [0.34, 0.14, 0.12]]) {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(len * px, hgt * py, len * pr, hgt * pr * 1.15, 0.5, 0, 6.29);
      ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(len * (0.22 - i * 0.24), 0, len * 0.055, hgt * 0.52, 0.22, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Warm rim light along the back.
  ctx.strokeStyle = 'rgba(255,214,140,0.75)';
  ctx.lineWidth = Math.max(2, len * 0.03);
  ctx.beginPath();
  ctx.moveTo(len * 0.44, -hgt * 0.14);
  ctx.quadraticCurveTo(len * 0.1, -hgt * 0.54, -len * 0.34, -hgt * 0.3);
  ctx.stroke();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -hgt * 0.44);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.86, -len * 0.3, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.34, len * 0.14, -hgt * 0.44);
  ctx.fill();
  const finFlap = Math.sin(wag * 1.4) * 0.35;
  ctx.save();
  ctx.translate(len * 0.16, hgt * 0.18);
  ctx.rotate(0.7 + finFlap);
  ctx.beginPath();
  ctx.ellipse(len * 0.1, 0, len * 0.13, hgt * 0.17, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  if (species.id === 'catfish') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, side * hgt * 0.08);
      ctx.quadraticCurveTo(len * 0.66, side * hgt * 0.3, len * 0.6, side * hgt * 0.52);
      ctx.stroke();
    }
  }
  if (species.id === 'lantern') {
    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -hgt * 0.34);
    ctx.quadraticCurveTo(len * 0.55, -hgt * 0.85, len * 0.72, -hgt * 0.62);
    ctx.stroke();
    const glow = ctx.createRadialGradient(len * 0.72, -hgt * 0.62, 1, len * 0.72, -hgt * 0.62, len * 0.34);
    glow.addColorStop(0, 'rgba(255,225,150,0.95)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(len * 0.72, -hgt * 0.62, len * 0.34, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(len * 0.72, -hgt * 0.62, 5.5, 0, 6.29); ctx.fill();
  }

  // Gill curve, eye and mouth.
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.36, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, Math.max(3.4, len * 0.045), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14242e';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, Math.max(2, len * 0.026), 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(len * 0.47, hgt * 0.05, len * 0.045, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawDockAndAngler(ctx, game, t) {
  const deckY = WATER_Y - 12;
  // Posts down into the water, with ripple rings.
  for (const px of [46, 168, 292, 378]) {
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(px, deckY, 15, 118);
    ctx.fillStyle = 'rgba(255,190,120,0.25)';
    ctx.fillRect(px + 11, deckY, 4, 118);
    ctx.strokeStyle = 'rgba(255,227,174,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + 7, WATER_Y + 26, 24 + Math.sin(t * 1.8 + px) * 4, 5, 0, 0, 6.29);
    ctx.stroke();
  }
  // Planks with warm top light and dark seams.
  for (let i = 0; i < 7; i += 1) {
    const x = i * 58;
    ctx.fillStyle = i % 2 ? '#7a4f33' : '#86593a';
    ctx.fillRect(x, deckY, 56, 15);
    ctx.fillStyle = 'rgba(255,205,140,0.5)';
    ctx.fillRect(x, deckY, 56, 3);
    ctx.fillStyle = 'rgba(40,22,14,0.55)';
    ctx.fillRect(x + 54, deckY, 2, 15);
  }
  ctx.fillStyle = '#5d3c28';
  ctx.fillRect(0, deckY + 15, DOCK_END_X, 9);
  // A bucket and a coiled rope waiting on the deck.
  ctx.fillStyle = '#2e6f73';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 30); ctx.lineTo(132, deckY - 30);
  ctx.lineTo(127, deckY); ctx.lineTo(101, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f9296';
  ctx.fillRect(94, deckY - 34, 40, 6);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(178, deckY - 4 - i * 4, 24 - i * 4, 6.5, 0, 0, 6.29);
    ctx.stroke();
  }

  // Lantern post at the dock end; its glow grows as dusk falls.
  const lampX = 372; const lampY = deckY - 74;
  ctx.fillStyle = '#3c2a20';
  ctx.fillRect(lampX - 4, lampY + 16, 8, deckY - lampY - 16);
  ctx.fillRect(lampX - 4, lampY - 6, 34, 7);
  const glowStrength = 0.35 + game.dayProgress * 0.75 + Math.sin(t * 7) * 0.04;
  const lampGlow = ctx.createRadialGradient(lampX + 24, lampY + 14, 2, lampX + 24, lampY + 14, 130);
  lampGlow.addColorStop(0, `rgba(255,205,110,${0.55 * glowStrength})`);
  lampGlow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(lampX - 110, lampY - 120, 270, 270);
  ctx.fillStyle = '#2c1e16';
  ctx.fillRect(lampX + 12, lampY, 24, 30);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lampX + 16, lampY + 5, 16, 20);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(lampX + 24, lampY + 15, 5.5, 0, 6.29); ctx.fill();
  // Lantern light spilling on the water.
  ctx.globalAlpha = 0.16 + game.dayProgress * 0.2;
  ctx.fillStyle = '#ffcf87';
  ctx.beginPath();
  ctx.ellipse(lampX + 30, WATER_Y + 34, 66, 9, 0, 0, 6.29);
  ctx.fill();
  ctx.globalAlpha = 1;

  drawAngler(ctx, game, t, deckY);
}

function drawAngler(ctx, game, t, deckY) {
  const hipX = 252; const hipY = deckY - 52;
  const lean = (game.rodBend || 0) * 7 + Math.sin(t * 1.1) * 1.2;
  const shoulderX = hipX + 6 + lean; const shoulderY = hipY - 44;
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#26374a';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(hipX - 3, hipY); ctx.lineTo(hipX - 14, deckY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 7, hipY); ctx.lineTo(hipX + 26, deckY - 4); ctx.stroke();
  ctx.fillStyle = '#1b2634';
  ctx.fillRect(hipX - 26, deckY - 8, 26, 8);
  ctx.fillRect(hipX + 16, deckY - 8, 28, 8);
  // Coat with a warm sunset rim on the right edge.
  ctx.fillStyle = '#31566b';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX + 19, shoulderY - 8, shoulderX + 15, hipY + 8);
  ctx.lineTo(hipX - 16, hipY + 10);
  ctx.quadraticCurveTo(shoulderX - 20, shoulderY + 18, shoulderX - 17, shoulderY - 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 16, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX + 18, shoulderY + 22, shoulderX + 13, hipY + 6);
  ctx.stroke();
  // Scarf fluttering in the evening breeze.
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY - 12);
  ctx.quadraticCurveTo(shoulderX - 30, shoulderY - 6 + Math.sin(t * 3.1) * 4,
    shoulderX - 46, shoulderY + 6 + Math.sin(t * 3.1 + 1) * 6);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(shoulderX + 3, shoulderY - 24, 14.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f0c46a';
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, shoulderY - 34, 27, 7, -0.08, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 2, shoulderY - 39, 15, 9, -0.08, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#c24b3e';
  ctx.fillRect(shoulderX - 13, shoulderY - 38, 30, 4.5);
  // Arms reaching to the rod handle.
  ctx.strokeStyle = '#2a4a5e';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 2);
  ctx.quadraticCurveTo(HAND.x - 26, HAND.y - 16, HAND.x - 4, HAND.y);
  ctx.stroke();
  ctx.strokeStyle = '#31566b';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 12);
  ctx.quadraticCurveTo(HAND.x - 44, HAND.y + 8, HAND.x - 30, HAND.y + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(HAND.x - 2, HAND.y, 6.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(HAND.x - 30, HAND.y + 12, 6, 0, 6.29); ctx.fill();

  // The rod: a bending taper from hands to tip, guides dotted along it.
  const tip = rodTip(game);
  const ctrl = { x: (HAND.x + tip.x) / 2 + 16, y: (HAND.y + tip.y) / 2 - 34 + (game.rodBend || 0) * 30 };
  for (let i = 0; i < 9; i += 1) {
    const a = i / 9; const b = (i + 1) / 9;
    const point = (u) => ({
      x: (1 - u) * (1 - u) * (HAND.x - 34) + 2 * (1 - u) * u * ctrl.x + u * u * tip.x,
      y: (1 - u) * (1 - u) * (HAND.y + 14) + 2 * (1 - u) * u * ctrl.y + u * u * tip.y,
    });
    const p1 = point(a); const p2 = point(b);
    ctx.strokeStyle = i < 2 ? '#5d3c28' : '#7a4f33';
    ctx.lineWidth = 6.5 - i * 0.55;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    if (i >= 3 && i % 2 === 1) {
      ctx.strokeStyle = '#d9d9d9';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p2.x, p2.y + 4, 3.4, 0, 6.29); ctx.stroke();
    }
  }
  // Reel spool under the handle.
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(HAND.x - 22, HAND.y + 18, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath(); ctx.arc(HAND.x - 22, HAND.y + 18, 4, 0, 6.29); ctx.fill();
}

function drawReedsAndLilies(ctx, t) {
  for (const lily of LILIES) {
    const bob = Math.sin(t * 1.6 + lily.x) * 2;
    ctx.fillStyle = '#2e7d5b';
    ctx.beginPath();
    ctx.ellipse(lily.x, lily.y + bob, lily.r, lily.r * 0.34, 0, 0.35, 6.29 - 0.35);
    ctx.lineTo(lily.x, lily.y + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,220,170,0.5)';
    ctx.beginPath();
    ctx.ellipse(lily.x - lily.r * 0.3, lily.y + bob - 2, lily.r * 0.45, lily.r * 0.16, -0.2, 0, 6.29);
    ctx.fill();
  }
  // One pink lotus bloom.
  const lotus = LILIES[2];
  const bob = Math.sin(t * 1.6 + lotus.x) * 2;
  ctx.fillStyle = '#f7a8c4';
  for (const rot of [-0.7, -0.35, 0, 0.35, 0.7]) {
    ctx.save();
    ctx.translate(lotus.x + 8, lotus.y + bob - 6);
    ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 11, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(lotus.x + 8, lotus.y + bob - 8, 4, 0, 6.29); ctx.fill();

  ctx.lineCap = 'round';
  for (const reed of REEDS) {
    const sway = Math.sin(t * 1.4 + reed.x * 0.05) * 5;
    ctx.strokeStyle = 'rgba(38,96,74,0.9)';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(reed.x, WATER_Y + 26);
    ctx.quadraticCurveTo(reed.x + reed.lean * 0.4, WATER_Y - reed.h * 0.5,
      reed.x + reed.lean + sway, WATER_Y - reed.h);
    ctx.stroke();
    if (reed.head) {
      ctx.fillStyle = '#6b4226';
      ctx.beginPath();
      ctx.ellipse(reed.x + reed.lean + sway, WATER_Y - reed.h - 8, 4.6, 13, reed.lean * 0.012, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawLineAndTackle(ctx, game, t) {
  const tip = rodTip(game);
  let target = null;
  if (game.phase === 'casting' && game.projectile) target = game.projectile;
  else if ((game.phase === 'waiting' || game.phase === 'bite') && game.bobber) target = game.bobber;
  else if ((game.phase === 'reeling' || game.phase === 'caught') && game.hooked) {
    target = { x: game.hooked.x + game.hooked.dir * game.hooked.species.length * 0.46, y: game.hooked.y };
  }
  if (target) {
    const taut = game.phase === 'reeling' ? Math.min(1, game.tension / 100) : 0;
    const sag = (1 - taut) * Math.min(90, Math.abs(target.x - tip.x) * 0.16);
    ctx.strokeStyle = 'rgba(255,246,224,0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
    ctx.stroke();
  }

  if ((game.phase === 'waiting' || game.phase === 'bite') && game.bobber) {
    const b = game.bobber;
    const dip = game.phase === 'bite' ? 9 : (b.dip || 0);
    const bobY = WATER_Y + Math.sin(t * 2.4 + b.x) * 2.4 + dip;
    ctx.strokeStyle = 'rgba(255,227,174,0.55)';
    ctx.lineWidth = 2;
    for (const ringR of [16, 30]) {
      ctx.globalAlpha = 0.5 - ringR * 0.008;
      ctx.beginPath();
      ctx.ellipse(b.x, WATER_Y + 4, ringR + Math.sin(t * 2.2) * 3, ringR * 0.24, 0, 0, 6.29);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(b.x, bobY, 9, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath(); ctx.arc(b.x, bobY, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(b.x - 1.6, bobY - 17, 3.2, 9);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(b.x, bobY - 18, 3.6, 0, 6.29); ctx.fill();
    // Bait dangling below the surface.
    ctx.strokeStyle = 'rgba(255,246,224,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(b.x, bobY + 8); ctx.lineTo(b.x + 3, bobY + 44); ctx.stroke();
    ctx.fillStyle = game.baitColor;
    ctx.beginPath(); ctx.ellipse(b.x + 4, bobY + 50, 5, 8, 0.4, 0, 6.29); ctx.fill();
    if (game.phase === 'bite') {
      const pop = 1 + Math.sin(t * 14) * 0.14;
      ctx.save();
      ctx.translate(b.x, bobY - 56);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#7a3b12';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a3b12';
      ctx.font = '900 30px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
  }

  if (game.phase === 'casting' && game.projectile) {
    const p = game.projectile;
    ctx.strokeStyle = 'rgba(255,227,174,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    p.trail.forEach((point, i) => {
      if (i === 0) ctx.moveTo(point.x, point.y); else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(p.x, p.y, 8, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI); ctx.fill();
  }

  // Aim guide: dotted arc preview while ready or charging.
  if (game.phase === 'ready' || game.phase === 'charging') {
    const power = game.phase === 'charging' ? game.power : 46;
    const speed = 330 + power * 6.4;
    let px = tip.x; let py = tip.y;
    let vx = Math.cos(game.aimAngle) * speed;
    let vy = Math.sin(game.aimAngle) * speed;
    ctx.fillStyle = 'rgba(255,243,207,0.85)';
    for (let step = 0; step < 46; step += 1) {
      const dt = 0.055;
      vy += 760 * dt;
      px += vx * dt; py += vy * dt;
      if (py > WATER_Y) break;
      if (step % 3 === 0) {
        ctx.globalAlpha = 0.85 - step * 0.014;
        ctx.beginPath(); ctx.arc(px, py, 3.4, 0, 6.29); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,243,207,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(Math.min(px, 1240), WATER_Y + 3, 20, 5, 0, 0, 6.29);
    ctx.stroke();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const life = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') {
      ctx.globalAlpha = life;
      ctx.fillStyle = p.color || '#dff4ff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = life * 0.65;
      ctx.strokeStyle = '#ffe3ae';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.26, 0, 0, 6.29);
      ctx.stroke();
    } else if (p.kind === 'bubble') {
      ctx.globalAlpha = life * 0.8;
      ctx.strokeStyle = '#cfeeff';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.28, 0, 6.29); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.globalAlpha = life;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.globalAlpha = life * 0.9;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = '#e8833a';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6, 0, 0, 6.29); ctx.fill();
      ctx.restore();
    } else if (p.kind === 'firefly') {
      const pulse = 0.5 + 0.5 * Math.sin(p.rot * 4);
      ctx.globalAlpha = life * pulse;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
      glow.addColorStop(0, 'rgba(255,240,170,0.95)');
      glow.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawLagoon(ctx, game, t) {
  const pal = paletteAt(game.dayProgress);
  drawSky(ctx, game, t, pal);
  ridge(ctx, WATER_Y - 94, 60, 1.7, pal.hillFar);
  ridge(ctx, WATER_Y - 42, 38, 4.9, pal.hillNear);
  // Tree line silhouettes on the far shore.
  ctx.fillStyle = pal.hillNear;
  for (let x = 430; x < VIEW_W; x += 34) {
    const h = 20 + Math.abs(Math.sin(x * 0.37)) * 26;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 9, WATER_Y - h);
    ctx.lineTo(x + 18, WATER_Y);
    ctx.closePath(); ctx.fill();
  }
  drawWater(ctx, game, t, pal);
  drawUnderwaterPlants(ctx, t);

  // Ambient fish under a translucent water veil so they read as submerged.
  for (const fish of game.ambientFish) {
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(t * 1.6 + fish.phase) * 4,
      fish.dir, t * 7 + fish.phase, fish.scale);
  }
  const veil = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  veil.addColorStop(0, 'rgba(38,110,124,0.16)');
  veil.addColorStop(1, 'rgba(8,34,47,0.34)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // The hooked fish is the hero: drawn over the veil, splashing at the top.
  if (game.hooked && (game.phase === 'reeling' || game.phase === 'caught')) {
    const h = game.hooked;
    drawFish(ctx, h.species, h.x, h.y, h.dir, t * 13, h.scale || 1, h.tilt || 0);
  }

  // Surface line with a moving highlight.
  ctx.strokeStyle = 'rgba(255,227,174,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.02 + t * 2.1) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  drawReedsAndLilies(ctx, t);
  drawDockAndAngler(ctx, game, t);
  drawLineAndTackle(ctx, game, t);
  drawParticles(ctx, game);

  // Soft vignette keeps the eye on the lagoon's centre.
  const vignette = ctx.createRadialGradient(640, 350, 380, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(10,16,30,0)');
  vignette.addColorStop(1, 'rgba(10,16,30,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
