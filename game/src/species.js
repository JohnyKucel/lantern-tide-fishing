// Lantern Tide species table, baits and shop upgrades.
// Every fish is drawn from these numbers: body length, palette, fin shape,
// preferred depth band and the bait it cannot resist.

export const SPECIES = [
  { id: 'perch',   name: 'Sun Perch',      rarity: 'Common',    length: 54,  depth: [478, 540],
    body: '#f2a541', belly: '#ffe3ae', fin: '#c96a2b', stripe: '#b4551f', value: 12,  strength: 0.55, bait: 0, weight: [0.2, 0.9] },
  { id: 'tetra',   name: 'Jade Tetra',     rarity: 'Common',    length: 42,  depth: [492, 566],
    body: '#2fbfa5', belly: '#c9f5e4', fin: '#178a76', stripe: '#0f6b5c', value: 16,  strength: 0.5,  bait: 1, weight: [0.1, 0.5] },
  { id: 'trout',   name: 'Coral Trout',    rarity: 'Uncommon',  length: 74,  depth: [520, 612],
    body: '#ef7d6b', belly: '#ffd9c9', fin: '#c24b3e', stripe: '#ffe9a8', value: 34,  strength: 0.8,  bait: 2, weight: [0.8, 2.4] },
  { id: 'koi',     name: 'Ember Koi',      rarity: 'Rare',      length: 108, depth: [500, 590],
    body: '#f6f0e2', belly: '#ffffff', fin: '#e4572e', stripe: '#e4572e', value: 85,  strength: 1.05, bait: 3, weight: [2.2, 5.8] },
  { id: 'catfish', name: 'Moon Catfish',   rarity: 'Uncommon',  length: 92,  depth: [586, 664],
    body: '#5b6fa6', belly: '#c7d2ee', fin: '#3c4c7c', stripe: '#8fa3d4', value: 46,  strength: 1.0,  bait: 0, weight: [1.6, 4.6] },
  { id: 'eel',     name: 'Twilight Eel',   rarity: 'Rare',      length: 124, depth: [560, 652],
    body: '#6a4c93', belly: '#cdbcf0', fin: '#472f6e', stripe: '#ffd166', value: 96,  strength: 1.15, bait: 1, weight: [1.2, 3.9] },
  { id: 'arowana', name: 'Golden Arowana', rarity: 'Epic',      length: 118, depth: [486, 552],
    body: '#f4c542', belly: '#fff3c4', fin: '#d18f16', stripe: '#b8740d', value: 180, strength: 1.3,  bait: 2, weight: [2.8, 7.2] },
  { id: 'lantern', name: 'Lantern Angler', rarity: 'Legendary', length: 96,  depth: [596, 668],
    body: '#264653', belly: '#7fb3b0', fin: '#17303a', stripe: '#ffd166', value: 320, strength: 1.45, bait: 3, weight: [3.4, 8.6] },
];

export const RARITY_COLORS = {
  Common: '#bfe3c8', Uncommon: '#8fd0ff', Rare: '#ffb3d9',
  Epic: '#ffd166', Legendary: '#ff9e6b',
};

export const BAITS = [
  { name: 'Garden Worm',  note: 'perch & catfish',  color: '#e58e8e' },
  { name: 'Glow Grub',    note: 'tetra & eel',      color: '#b8f26d' },
  { name: 'Pearl Minnow', note: 'trout & arowana',  color: '#e8f4ff' },
  { name: 'Ember Shrimp', note: 'koi & angler',     color: '#ff8c5a' },
];

export const UPGRADES = [
  { key: '1', id: 'lure', name: 'Bright Lure',  note: 'faster, rarer bites', baseCost: 40 },
  { key: '2', id: 'line', name: 'Silk Line',    note: 'slower tension',    baseCost: 45 },
  { key: '3', id: 'reel', name: 'Swift Reel',   note: 'quicker reeling',          baseCost: 50 },
];

export function upgradeCost(upgrade, level) {
  return Math.round(upgrade.baseCost * Math.pow(1.75, level));
}

// Small deterministic generator so screenshot scenes and playtests repeat.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Weighted pick: the chosen bait and the lure level tilt the odds toward
// the species that love that bait and toward rarer fish.
export function pickSpeciesForBait(random, baitIndex, lureLevel) {
  const rarityBoost = { Common: 10, Uncommon: 5.2, Rare: 2.4, Epic: 0.9, Legendary: 0.32 };
  let total = 0;
  const weights = SPECIES.map((species) => {
    let weight = rarityBoost[species.rarity];
    if (species.bait === baitIndex) weight *= 3.4;
    if (species.rarity !== 'Common') weight *= 1 + lureLevel * 0.35;
    total += weight;
    return weight;
  });
  let roll = random() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(random, species) {
  const [low, high] = species.weight;
  const skewed = Math.pow(random(), 1.35);
  return Math.round((low + (high - low) * skewed) * 10) / 10;
}

export function catchValue(species, weightKg, combo) {
  const sizeBonus = 1 + Math.max(0, weightKg - species.weight[0]) * 0.16;
  const comboBonus = 1 + Math.min(combo, 8) * 0.1;
  return Math.round(species.value * sizeBonus * comboBonus);
}
