// The gardener: movement, the watering can with its water level,
// seed and harvest inventory, and coins.

import { CROPS, START_COINS } from './crops.js';

export const CAN_CAPACITY = 6;

export function makeGardener() {
  const seeds = {};
  const harvested = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    harvested[crop.id] = 0;
  }
  seeds.radish = 3;
  seeds.carrot = 2;
  return {
    x: 420,
    y: 470,
    targetX: 420,
    targetY: 470,
    speed: 230,
    facing: 1,
    walking: false,
    walkPhase: 0,
    canWater: CAN_CAPACITY,
    wateringTimer: 0,
    coins: START_COINS,
    displayCoins: START_COINS,
    seeds,
    harvested,
    selectedSeed: 'radish',
    totalHarvested: 0,
    totalEarned: 0,
  };
}

export function moveGardener(g, input, dt, bounds) {
  let dx = 0;
  let dy = 0;
  if (input.held.has('left')) dx -= 1;
  if (input.held.has('right')) dx += 1;
  if (input.held.has('up')) dy -= 1;
  if (input.held.has('down')) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy) || 1;
    g.x += (dx / len) * g.speed * dt;
    g.y += (dy / len) * g.speed * dt;
    g.targetX = g.x;
    g.targetY = g.y;
    if (dx !== 0) g.facing = dx > 0 ? 1 : -1;
    g.walking = true;
  } else {
    const tx = g.targetX - g.x;
    const ty = g.targetY - g.y;
    const dist = Math.hypot(tx, ty);
    if (dist > 6) {
      g.x += (tx / dist) * g.speed * dt;
      g.y += (ty / dist) * g.speed * dt;
      if (Math.abs(tx) > 4) g.facing = tx > 0 ? 1 : -1;
      g.walking = true;
    } else {
      g.walking = false;
    }
  }
  g.x = Math.max(bounds.left, Math.min(bounds.right, g.x));
  g.y = Math.max(bounds.top, Math.min(bounds.bottom, g.y));
  if (g.walking) g.walkPhase += dt * 9;
  if (g.wateringTimer > 0) g.wateringTimer -= dt;
  if (g.displayCoins !== g.coins) {
    const step = Math.sign(g.coins - g.displayCoins) * Math.max(1, Math.abs(g.coins - g.displayCoins) * dt * 6);
    g.displayCoins += step;
    if (Math.abs(g.coins - g.displayCoins) < 1) g.displayCoins = g.coins;
  }
}

export function walkTo(g, x, y) {
  g.targetX = x;
  g.targetY = y;
}

export function pourCan(g) {
  if (g.canWater <= 0) return false;
  g.canWater -= 1;
  g.wateringTimer = 0.7;
  return true;
}

export function refillCan(g) {
  g.canWater = CAN_CAPACITY;
}

export function canLevelText(g) {
  return `Watering can: ${g.canWater} of ${CAN_CAPACITY} pours left`;
}

export function seedCount(g, cropId) {
  return g.seeds[cropId] || 0;
}

export function addHarvest(g, cropId, coins) {
  g.harvested[cropId] = (g.harvested[cropId] || 0) + 1;
  g.totalHarvested += 1;
  g.coins += coins;
  g.totalEarned += coins;
}

export function buySeed(g, crop) {
  if (g.coins < crop.seedCost) return false;
  g.coins -= crop.seedCost;
  g.seeds[crop.id] += 1;
  return true;
}
