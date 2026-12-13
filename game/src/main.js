// Lantern Tide — game state, input and the cast → bite → reel → catch loop.
// Aim with the mouse, hold and release to cast, click on the "!" to hook,
// then hold to reel while easing off in the red and countering each run.

import { BAITS, SPECIES, UPGRADES, catchValue, makeSeededRandom, pickSpeciesForBait, rollWeight, upgradeCost } from './species.js';
import { LagoonSound } from './audio.js';
import { VIEW_W, VIEW_H, WATER_Y, drawLagoon, rodTip } from './scene.js';
import { drawHud } from './hud.js';

const DAY_SECONDS = 180;
const canvas = document.getElementById('lagoon');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

class LanternTideGame {
  constructor() {
    this.sound = new LagoonSound();
    this.random = makeSeededRandom(seed * 7919 + 13);
    this.resetDay();
    this.bindInput();
    this.lastStamp = performance.now();
    this.elapsed = 0;
    if (shotName) this.stageScreenshotScene(shotName);
    requestAnimationFrame((stamp) => this.frame(stamp));
  }

  resetDay() {
    this.phase = 'ready';
    this.started = false;
    this.paused = false;
    this.timeLeft = DAY_SECONDS;
    this.dayProgress = 0.12;
    this.coins = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.catchLog = [];
    this.baitIndex = 3;
    this.upgradeLevels = { lure: 0, line: 0, reel: 0 };
    this.aimAngle = -0.68;
    this.power = 0;
    this.powerDirection = 1;
    this.rodBend = 0;
    this.tension = 0;
    this.projectile = null;
    this.bobber = null;
    this.hooked = null;
    this.catchCard = null;
    this.toast = null;
    this.logOpen = false;
    this.holding = false;
    this.keys = new Set();
    this.particles = [];
    this.biteTimer = 0;
    this.nibbleTimer = 0;
    this.waitTimer = 0;
    this.reelClickTimer = 0;
    this.leafTimer = 0;
    this.ambientFish = [];
    for (let i = 0; i < 15; i += 1) this.ambientFish.push(this.makeAmbientFish(true));
  }

  get baitColor() { return BAITS[this.baitIndex].color; }

  makeAmbientFish(anywhere = false) {
    const species = SPECIES[Math.floor(this.random() * SPECIES.length)];
    const dir = this.random() > 0.5 ? 1 : -1;
    return {
      species, dir,
      x: anywhere ? 430 + this.random() * 800 : (dir > 0 ? 400 : 1260),
      y: species.depth[0] + this.random() * (species.depth[1] - species.depth[0]),
      speed: 14 + this.random() * 30,
      scale: (0.5 + this.random() * 0.45) * (species.length > 90 ? 0.72 : 1),
      phase: this.random() * 6.28,
      curious: false,
    };
  }

  bindInput() {
    const toGameCoords = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * VIEW_W / rect.width,
        y: (event.clientY - rect.top) * VIEW_H / rect.height,
      };
    };
    canvas.addEventListener('mousemove', (event) => {
      const mouse = toGameCoords(event);
      const tip = rodTip(this);
      const angle = Math.atan2(mouse.y - tip.y, Math.max(60, mouse.x - tip.x));
      this.aimAngle = Math.max(-1.15, Math.min(-0.18, angle));
    });
    canvas.addEventListener('mousedown', (event) => {
      event.preventDefault();
      this.sound.wake();
      this.pressAction();
    });
    window.addEventListener('mouseup', () => this.releaseAction());
    canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      this.sound.wake();
      this.pressAction();
    }, { passive: false });
    window.addEventListener('touchend', () => this.releaseAction());
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.sound.wake();
      const key = event.key.toLowerCase();
      this.keys.add(key);
      if (key === ' ') { event.preventDefault(); this.pressAction(); }
      else if (key === 'q') this.cycleBait(-1);
      else if (key === 'e') this.cycleBait(1);
      else if (key === 'l') this.logOpen = !this.logOpen;
      else if (key === 'p') this.paused = !this.paused;
      else if (key === 'm') this.showToast(this.sound.toggleMute() ? 'Sound off' : 'Sound on');
      else if (key === 'r' && this.phase === 'summary') this.resetDay();
      else if (['1', '2', '3'].includes(key)) this.buyUpgrade(Number(key) - 1);
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      this.keys.delete(key);
      if (key === ' ') this.releaseAction();
    });
  }

  showToast(text) { this.toast = { text, age: 0 }; }

  cycleBait(step) {
    if (this.phase === 'reeling' || this.phase === 'casting') return;
    this.baitIndex = (this.baitIndex + step + BAITS.length) % BAITS.length;
    this.showToast(`Bait: ${BAITS[this.baitIndex].name} — ${BAITS[this.baitIndex].note}`);
    this.sound.nibblePlip();
  }

  buyUpgrade(index) {
    const upgrade = UPGRADES[index];
    const level = this.upgradeLevels[upgrade.id];
    const cost = upgradeCost(upgrade, level);
    if (this.coins < cost) {
      this.showToast(`${upgrade.name} costs ${cost} coins — catch more fish first`);
      return;
    }
    this.coins -= cost;
    this.upgradeLevels[upgrade.id] += 1;
    this.showToast(`${upgrade.name} level ${level + 1}: ${upgrade.note}`);
    this.sound.shopBell();
  }

  pressAction() {
    if (this.paused || shotName) return;
    this.holding = true;
    if (this.phase === 'ready') {
      this.started = true;
      this.phase = 'charging';
      this.power = 6;
      this.powerDirection = 1;
    } else if (this.phase === 'bite') {
      this.setHook();
    } else if (this.phase === 'waiting') {
      // Striking at shadows: the fish scatter and the cast is wasted.
      this.combo = 0;
      this.showToast('Too soon — you scared them off');
      this.splashAt(this.bobber.x, WATER_Y, 14);
      this.sound.splash();
      this.bobber = null;
      this.phase = 'ready';
      this.holding = false;
    }
  }

  releaseAction() {
    const wasHolding = this.holding;
    this.holding = false;
    if (this.paused || shotName) return;
    if (this.phase === 'charging' && wasHolding) this.throwCast();
  }

  throwCast() {
    const tip = rodTip(this);
    const speed = 330 + this.power * 6.4;
    this.projectile = {
      x: tip.x, y: tip.y,
      vx: Math.cos(this.aimAngle) * speed,
      vy: Math.sin(this.aimAngle) * speed,
      trail: [],
    };
    this.phase = 'casting';
    this.sound.castWhoosh();
  }

  landCast(x) {
    this.projectile = null;
    this.bobber = { x: Math.max(470, Math.min(1230, x)), dip: 0 };
    this.phase = 'waiting';
    const lure = this.upgradeLevels.lure;
    this.waitTimer = Math.max(1.1, 3.6 - lure * 0.55) * (0.7 + this.random() * 0.7);
    this.nibbleTimer = this.waitTimer * 0.45;
    this.splashAt(this.bobber.x, WATER_Y, 18);
    this.sound.splash();
    // The nearest ambient fish turns curious and drifts toward the bait.
    let nearest = null; let best = 1e9;
    for (const fish of this.ambientFish) {
      const dist = Math.abs(fish.x - this.bobber.x);
      if (dist < best) { best = dist; nearest = fish; }
    }
    if (nearest) nearest.curious = true;
  }

  startBite() {
    this.phase = 'bite';
    this.biteTimer = 1.05;
    this.splashAt(this.bobber.x, WATER_Y, 10);
    this.sound.biteAlert();
  }

  setHook() {
    const species = pickSpeciesForBait(this.random, this.baitIndex, this.upgradeLevels.lure);
    const weight = rollWeight(this.random, species);
    this.hooked = {
      species, weight,
      x: this.bobber.x, y: WATER_Y + 46,
      dir: -1, scale: 0.85 + Math.min(0.45, weight * 0.05),
      progress: 4, stamina: 100,
      surge: 0, surgeDir: 1, surgeTimer: 1.4 + this.random(),
      tilt: 0, depthPhase: this.random() * 6.28,
    };
    this.bobber = null;
    this.tension = 34;
    this.phase = 'reeling';
    this.splashAt(this.hooked.x, WATER_Y, 26);
    this.sound.hookSet();
    this.sound.splash(true);
    for (const fish of this.ambientFish) fish.curious = false;
  }

  landCatch() {
    const fish = this.hooked;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const value = catchValue(fish.species, fish.weight, this.combo - 1);
    this.coins += value;
    const entry = {
      name: fish.species.name, rarity: fish.species.rarity,
      weight: fish.weight, value, color: fish.species.body,
    };
    this.catchLog.push(entry);
    this.catchCard = { ...entry, age: 0 };
    fish.x = 470; fish.y = WATER_Y - 66; fish.dir = 1; fish.tilt = -0.5;
    this.phase = 'caught';
    this.catchTimer = 2.9;
    this.tension = 0;
    this.splashAt(470, WATER_Y, 34);
    this.sparkleAt(470, WATER_Y - 70, 22);
    this.sound.splash(true);
    this.sound.coinChime();
  }

  snapLine() {
    this.showToast('The line snapped! Ease off in the red.');
    this.combo = 0;
    this.hooked = null;
    this.tension = 0;
    this.phase = 'ready';
    this.sound.lineSnap();
  }

  splashAt(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (this.random() - 0.5) * 1.7;
      const speed = 90 + this.random() * 230;
      this.particles.push({
        kind: 'drop', x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        r: 1.8 + this.random() * 3.2, life: 0.75, maxLife: 0.75,
        color: this.random() > 0.4 ? '#dff4ff' : '#ffe3ae',
      });
    }
    this.particles.push({ kind: 'ring', x, y: y + 3, vx: 0, vy: 0, r: 8, life: 0.9, maxLife: 0.9 });
    this.particles.push({ kind: 'ring', x, y: y + 3, vx: 0, vy: 0, r: 3, life: 1.2, maxLife: 1.2 });
  }

  sparkleAt(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        kind: 'spark', x: x + (this.random() - 0.5) * 130, y: y + (this.random() - 0.5) * 90,
        vx: (this.random() - 0.5) * 40, vy: -26 - this.random() * 46,
        r: 2 + this.random() * 3, life: 1.1, maxLife: 1.1,
      });
    }
  }

  update(dt) {
    if (this.toast) {
      this.toast.age += dt;
      if (this.toast.age > 2.6) this.toast = null;
    }
    if (this.catchCard) {
      this.catchCard.age += dt;
      if (this.catchCard.age > 3.1) this.catchCard = null;
    }
    this.updateParticles(dt);
    this.updateAmbientFish(dt);

    if (this.started && this.phase !== 'summary') {
      this.timeLeft -= dt;
      this.dayProgress = 0.12 + 0.88 * (1 - Math.max(0, this.timeLeft) / DAY_SECONDS);
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.phase = 'summary';
        this.hooked = null;
        this.bobber = null;
        this.sound.dayEndChime();
        return;
      }
    }

    const targetBend = this.phase === 'charging' ? this.power / 130
      : this.phase === 'reeling' ? 0.35 + this.tension / 130
      : this.phase === 'caught' ? 0.45 : 0.08;
    this.rodBend += (targetBend - this.rodBend) * Math.min(1, dt * 7);

    if (this.phase === 'charging') {
      this.power += this.powerDirection * dt * 88;
      if (this.power >= 100) { this.power = 100; this.powerDirection = -1; }
      if (this.power <= 4) { this.power = 4; this.powerDirection = 1; }
    } else if (this.phase === 'casting' && this.projectile) {
      const p = this.projectile;
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 22) p.trail.shift();
      p.vy += 760 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y >= WATER_Y && p.vy > 0) this.landCast(p.x);
    } else if (this.phase === 'waiting') {
      this.waitTimer -= dt;
      this.nibbleTimer -= dt;
      if (this.bobber) this.bobber.dip = Math.max(0, (this.bobber.dip || 0) - dt * 14);
      if (this.nibbleTimer <= 0 && this.waitTimer > 0.25) {
        this.nibbleTimer = 0.55 + this.random() * 0.7;
        if (this.bobber) this.bobber.dip = 6;
        this.sound.nibblePlip();
        if (this.bobber && this.random() > 0.5) {
          this.particles.push({
            kind: 'bubble', x: this.bobber.x + (this.random() - 0.5) * 30, y: WATER_Y + 52,
            vx: 0, vy: -34, r: 3 + this.random() * 3.4, life: 1.4, maxLife: 1.4,
          });
        }
      }
      if (this.waitTimer <= 0) this.startBite();
    } else if (this.phase === 'bite') {
      this.biteTimer -= dt;
      if (this.biteTimer <= 0) {
        this.combo = 0;
        this.showToast('It slipped the hook… cast again');
        this.bobber = null;
        this.phase = 'ready';
      }
    } else if (this.phase === 'reeling' && this.hooked) {
      this.updateReeling(dt);
    } else if (this.phase === 'caught') {
      this.catchTimer -= dt;
      if (this.hooked) {
        this.hooked.y += Math.sin(this.elapsed * 5) * dt * 16;
        this.hooked.tilt = -0.5 + Math.sin(this.elapsed * 6) * 0.12;
      }
      if (this.catchTimer <= 0) {
        this.hooked = null;
        this.phase = 'ready';
      }
    }

    // Falling leaves and, near dusk, fireflies over the reeds.
    this.leafTimer -= dt;
    if (this.leafTimer <= 0) {
      this.leafTimer = 1.6 + this.random() * 2;
      this.particles.push({
        kind: 'leaf', x: 120 + this.random() * 1000, y: 60 + this.random() * 120,
        vx: -14 - this.random() * 18, vy: 17 + this.random() * 14,
        r: 6, rot: this.random() * 6.28, life: 7, maxLife: 7,
      });
      if (this.dayProgress > 0.62) {
        this.particles.push({
          kind: 'firefly', x: 900 + this.random() * 340, y: WATER_Y - 30 - this.random() * 90,
          vx: (this.random() - 0.5) * 22, vy: (this.random() - 0.5) * 14,
          r: 3, rot: this.random() * 6.28, life: 5, maxLife: 5,
        });
      }
    }
  }

  updateReeling(dt) {
    const fish = this.hooked;
    const strength = fish.species.strength;
    // Surge cycle: the fish telegraphs a run left or right, then lunges.
    fish.surgeTimer -= dt;
    if (fish.surgeTimer <= 0) {
      fish.surge = fish.surge > 0.35 ? 0 : 1;
      fish.surgeDir = this.random() > 0.5 ? 1 : -1;
      fish.surgeTimer = fish.surge > 0.35
        ? (0.85 + this.random() * 0.7) / strength
        : 1.15 + this.random() * 1.1;
    }
    const countering = (fish.surgeDir < 0 && (this.keys.has('d') || this.keys.has('arrowright')))
      || (fish.surgeDir > 0 && (this.keys.has('a') || this.keys.has('arrowleft')));
    const lineFactor = 1 - this.upgradeLevels.line * 0.16;
    const reelFactor = 1 + this.upgradeLevels.reel * 0.28;

    if (this.holding) {
      const tiredBonus = fish.stamina < 35 ? 1.45 : 1;
      fish.progress += dt * 10.5 * reelFactor * tiredBonus / strength;
      fish.stamina = Math.max(0, fish.stamina - dt * 7.5);
      const surgeLoad = fish.surge > 0.35 ? (countering ? 9 : 30 * strength) : 4.5;
      this.tension += dt * surgeLoad * lineFactor;
      this.reelClickTimer -= dt;
      if (this.reelClickTimer <= 0) {
        this.reelClickTimer = 0.13;
        this.sound.reelClick();
      }
    } else {
      this.tension -= dt * 34;
      fish.progress -= dt * (fish.surge > 0.35 ? 5.2 * strength : 1.6);
      fish.stamina = Math.min(100, fish.stamina + dt * 3.2);
    }
    if (countering && fish.surge > 0.35) this.tension -= dt * 15;
    this.tension = Math.max(0, this.tension);
    fish.progress = Math.max(0, fish.progress);

    // Position: from the cast point toward the dock as progress grows,
    // darting sideways during a surge and rising near the end.
    const startX = 920;
    const dart = fish.surge > 0.35 ? fish.surgeDir * 54 * Math.sin(this.elapsed * 3.2) : 0;
    fish.x = startX - (startX - 478) * (fish.progress / 100) + dart;
    const depthBase = fish.species.depth[0] + 26;
    const rise = Math.max(0, (fish.progress - 72) / 28);
    fish.y = depthBase - rise * (depthBase - (WATER_Y + 18))
      + Math.sin(this.elapsed * 4.4 + fish.depthPhase) * 13;
    fish.dir = fish.surge > 0.35 ? fish.surgeDir : -1;
    fish.tilt = fish.surge > 0.35 ? 0.16 : -0.08;
    if (this.random() > 0.86) {
      this.particles.push({
        kind: 'bubble', x: fish.x + fish.dir * 40, y: fish.y - 8,
        vx: -fish.dir * 12, vy: -42, r: 2.6 + this.random() * 3.6, life: 1.2, maxLife: 1.2,
      });
    }
    if (fish.y < WATER_Y + 34 && this.random() > 0.72) {
      this.splashAt(fish.x, WATER_Y, 5);
    }

    if (this.tension >= 100) this.snapLine();
    else if (fish.progress >= 100) this.landCatch();
  }

  updateAmbientFish(dt) {
    for (const fish of this.ambientFish) {
      if (fish.curious && this.bobber) {
        const targetX = this.bobber.x - 54;
        const targetY = WATER_Y + 58;
        fish.dir = targetX > fish.x ? 1 : -1;
        fish.x += Math.sign(targetX - fish.x) * Math.min(Math.abs(targetX - fish.x), dt * 66);
        fish.y += (targetY - fish.y) * Math.min(1, dt * 1.6);
      } else {
        fish.x += fish.dir * fish.speed * dt;
        if (fish.x > 1330) { fish.x = 1330; fish.dir = -1; }
        if (fish.x < 372) { fish.x = 372; fish.dir = 1; }
      }
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.kind === 'drop') p.vy += 640 * dt;
      if (p.kind === 'ring') p.r += dt * 64;
      if (p.kind === 'leaf') { p.rot += dt * 2.4; p.x += Math.sin(this.elapsed * 2 + p.rot) * dt * 22; }
      if (p.kind === 'firefly') p.rot += dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // Deterministic staged scenes for the four screenshots: the same render
  // path as live play, frozen at each moment worth showing.
  stageScreenshotScene(name) {
    this.started = true;
    const koi = SPECIES.find((s) => s.id === 'koi');
    const trout = SPECIES.find((s) => s.id === 'trout');
    const perch = SPECIES.find((s) => s.id === 'perch');
    const tetra = SPECIES.find((s) => s.id === 'tetra');
    const catfish = SPECIES.find((s) => s.id === 'catfish');
    const arowana = SPECIES.find((s) => s.id === 'arowana');
    const logEntries = [
      { name: perch.name, rarity: perch.rarity, weight: 0.7, value: 14, color: perch.body },
      { name: tetra.name, rarity: tetra.rarity, weight: 0.4, value: 19, color: tetra.body },
      { name: trout.name, rarity: trout.rarity, weight: 1.9, value: 44, color: trout.body },
      { name: catfish.name, rarity: catfish.rarity, weight: 3.4, value: 68, color: catfish.body },
      { name: koi.name, rarity: koi.rarity, weight: 4.6, value: 118, color: koi.body },
    ];
    this.elapsed = 4.2;

    if (name === 'cover') {
      this.dayProgress = 0.34;
      this.timeLeft = 134;
      this.coins = 248;
      this.combo = 3;
      this.catchLog = logEntries.slice(0, 3);
      this.phase = 'reeling';
      this.tension = 61;
      this.rodBend = 0.82;
      this.hooked = {
        species: koi, weight: 5.1, x: 782, y: WATER_Y + 8, dir: -1,
        scale: 1.28, progress: 68, stamina: 42, surge: 0, surgeDir: -1, tilt: -0.34, depthPhase: 1,
      };
      this.splashAt(782, WATER_Y, 42);
      this.sparkleAt(782, WATER_Y - 30, 16);
    } else if (name === 'reel') {
      this.dayProgress = 0.52;
      this.timeLeft = 96;
      this.coins = 263;
      this.combo = 3;
      this.catchLog = logEntries.slice(0, 4);
      this.phase = 'reeling';
      this.tension = 78;
      this.rodBend = 0.95;
      this.baitIndex = 2;
      this.hooked = {
        species: arowana, weight: 6.3, x: 852, y: 516, dir: 1,
        scale: 1.22, progress: 44, stamina: 58, surge: 1, surgeDir: 1, tilt: 0.14, depthPhase: 2,
      };
      for (let i = 0; i < 14; i += 1) {
        this.particles.push({
          kind: 'bubble', x: 760 + this.random() * 170, y: 500 + this.random() * 90,
          vx: 0, vy: -30, r: 2.6 + this.random() * 4, life: 1.2, maxLife: 1.2,
        });
      }
    } else if (name === 'log') {
      this.dayProgress = 0.66;
      this.timeLeft = 71;
      this.coins = 263;
      this.combo = 5;
      this.catchLog = logEntries;
      this.phase = 'waiting';
      this.bobber = { x: 700, dip: 4 };
      this.rodBend = 0.22;
      this.logOpen = true;
      this.upgradeLevels = { lure: 1, line: 1, reel: 0 };
    } else if (name === 'dusk') {
      this.dayProgress = 0.94;
      this.timeLeft = 24;
      this.coins = 512;
      this.combo = 6;
      this.catchLog = logEntries;
      this.phase = 'casting';
      this.rodBend = 0.5;
      this.projectile = { x: 838, y: 196, vx: 420, vy: -60, trail: [] };
      for (let i = 0; i < 22; i += 1) {
        const u = i / 22;
        this.projectile.trail.push({
          x: 458 + (838 - 458) * u,
          y: 268 + (196 - 268) * u - Math.sin(u * Math.PI) * 128,
        });
      }
      for (let i = 0; i < 12; i += 1) {
        this.particles.push({
          kind: 'firefly', x: 860 + this.random() * 380, y: WATER_Y - 24 - this.random() * 110,
          vx: 0, vy: 0, r: 3, rot: this.random() * 6.28, life: 5, maxLife: 5,
        });
      }
    }
    this.frozen = true;
  }

  frame(stamp) {
    const dt = Math.min(0.05, (stamp - this.lastStamp) / 1000);
    this.lastStamp = stamp;
    if (!this.paused && !this.frozen) {
      this.elapsed += dt;
      this.update(dt);
    }
    drawLagoon(ctx, this, this.elapsed);
    drawHud(ctx, this);
    requestAnimationFrame((next) => this.frame(next));
  }
}

const game = new LanternTideGame();
// Exposed for local playtesting and curious judges in the console.
window.__lanternTide = game;
