// Garden state: twelve beds, soil moisture that carries between days,
// per-bed soil quality, and the dawn growth step that ties them together.

import { CROPS, cropById, seasonForDay, seasonGrowthBonus, stageOf } from './crops.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

// Rich beds grow crops a little faster; poor beds need more water to keep up.
const SOIL_PLAN = [
  'rich', 'normal', 'poor', 'normal',
  'normal', 'rich', 'normal', 'poor',
  'poor', 'normal', 'rich', 'normal',
];

export const SOIL_GROWTH = { rich: 1.2, normal: 1, poor: 0.8 };
export const SOIL_LABELS = { rich: 'Rich soil', normal: 'Good soil', poor: 'Poor soil' };

export function makeGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) {
    beds.push({
      index: i,
      col: i % BED_COLS,
      row: Math.floor(i / BED_COLS),
      soil: SOIL_PLAN[i],
      moisture: 55,
      crop: null,
      growth: 0,
      wateredToday: false,
    });
  }
  return { beds, day: 1, weather: 'Sunny' };
}

// Moisture drives growth: dry beds stall, damp beds thrive, soggy beds slow a touch.
export function moistureFactor(moisture) {
  if (moisture < 20) return 0.25;
  if (moisture < 45) return 0.7;
  if (moisture <= 90) return 1;
  return 0.85;
}

export function plantInBed(garden, bed, cropId) {
  bed.crop = cropId;
  bed.growth = 0;
  bed.wateredToday = false;
  return bed;
}

export function waterBed(bed) {
  bed.moisture = Math.min(100, bed.moisture + 45);
  bed.wateredToday = true;
  return bed.moisture;
}

export function harvestBed(bed) {
  const cropId = bed.crop;
  bed.crop = null;
  bed.growth = 0;
  bed.wateredToday = false;
  return cropId;
}

// One night passes: moisture carries over (minus overnight drying, plus rain),
// then every planted bed grows by what its water, soil and season allow.
// Returns a summary the day-end screen can show.
export function advanceDay(garden, rng) {
  const season = seasonForDay(garden.day);
  const summary = { day: garden.day, season: season.name, grew: [], ripened: [], rained: false, weather: 'Sunny' };
  const roll = rng();
  summary.rained = roll < 0.3;
  summary.weather = summary.rained ? 'Rain overnight' : roll < 0.6 ? 'Sunny' : 'Breezy';
  garden.weather = summary.weather;
  for (const bed of garden.beds) {
    bed.moisture = Math.max(0, bed.moisture - 22 + (summary.rained ? 38 : 0));
    bed.wateredToday = false;
    if (!bed.crop) continue;
    const crop = cropById(bed.crop);
    const before = stageOf(bed);
    const step = moistureFactor(bed.moisture) * SOIL_GROWTH[bed.soil] * seasonGrowthBonus(crop, season.name);
    bed.growth = Math.min(crop.days, bed.growth + step);
    const after = stageOf(bed);
    if (after !== before) summary.grew.push({ bed: bed.index, crop: crop.name, from: before, to: after });
    if (after === 'ripe' && before !== 'ripe') summary.ripened.push({ bed: bed.index, crop: crop.name });
  }
  garden.day += 1;
  return summary;
}

export function ripeBeds(garden) {
  return garden.beds.filter((b) => b.crop && stageOf(b) === 'ripe');
}

export function plantedCount(garden) {
  return garden.beds.filter((b) => b.crop).length;
}

export function emptyBeds(garden) {
  return garden.beds.filter((b) => !b.crop);
}

export { CROPS };
