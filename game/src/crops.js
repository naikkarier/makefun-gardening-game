// Crop catalogue and season tuning for Sunpatch Acres.
// Every crop pays off on its own schedule: quick radishes for steady coins,
// slow pumpkins for a big autumn payout. Seasons reward different crops,
// so what you plant now trades off against what the season will reward.

export const CROPS = [
  { id: 'radish',    name: 'Radish',    days: 2, seedCost: 4,  sellPrice: 11, season: 'Spring', leaf: '#3f9e4d', fruit: '#e5484d', blurb: 'Fast cash, 2 days' },
  { id: 'carrot',    name: 'Carrot',    days: 3, seedCost: 6,  sellPrice: 18, season: 'Spring', leaf: '#2f8f3e', fruit: '#f08c1e', blurb: 'Reliable, 3 days' },
  { id: 'kale',      name: 'Kale',      days: 4, seedCost: 8,  sellPrice: 26, season: 'Autumn', leaf: '#1e7a46', fruit: '#57b96a', blurb: 'Hardy greens, 4 days' },
  { id: 'tomato',    name: 'Tomato',    days: 5, seedCost: 10, sellPrice: 34, season: 'Summer', leaf: '#35854a', fruit: '#d93b2b', blurb: 'Summer star, 5 days' },
  { id: 'sunflower', name: 'Sunflower', days: 6, seedCost: 12, sellPrice: 44, season: 'Summer', leaf: '#4a9e3f', fruit: '#f5b921', blurb: 'Tall and bright, 6 days' },
  { id: 'pumpkin',   name: 'Pumpkin',   days: 8, seedCost: 16, sellPrice: 72, season: 'Autumn', leaf: '#2e7d32', fruit: '#e8720c', blurb: 'Slow giant, 8 days' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}

export const SEASONS = [
  { name: 'Spring', days: 10, sky: '#a8d8f0', grass: '#7ec850', accent: '#e5484d', note: 'Radish and carrot grow fast' },
  { name: 'Summer', days: 10, sky: '#7ec8f7', grass: '#5fb53a', accent: '#f5b921', note: 'Tomato and sunflower shine' },
  { name: 'Autumn', days: 10, sky: '#f2c98a', grass: '#a8a13a', accent: '#e8720c', note: 'Pumpkin and kale pay best' },
];

export const TOTAL_DAYS = 30;
export const COIN_GOAL = 400;
export const START_COINS = 60;

export function seasonForDay(day) {
  const index = Math.min(2, Math.floor((day - 1) / 10));
  return { ...SEASONS[index], index, dayInSeason: day - index * 10 };
}

// A crop in its favourite season grows faster and sells for more.
export function seasonGrowthBonus(crop, seasonName) {
  return crop.season === seasonName ? 1.25 : 1;
}

export function seasonPrice(crop, seasonName) {
  return crop.season === seasonName ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

// Growth stages a player can tell apart at a glance.
export function stageOf(plot) {
  if (!plot.crop) return 'empty';
  const ratio = plot.growth / cropById(plot.crop).days;
  if (ratio >= 1) return 'ripe';
  if (ratio >= 0.55) return 'growing';
  if (ratio >= 0.2) return 'sprout';
  return 'seed';
}

export const STAGE_LABELS = { seed: 'Seed', sprout: 'Sprout', growing: 'Growing', ripe: 'RIPE', empty: 'Empty bed' };
