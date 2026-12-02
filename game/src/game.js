// Game loop and rules for Sunpatch Acres: planting, watering, harvesting,
// buying seeds, sleeping through days, particles, and staged screenshots.

import { CROPS, COIN_GOAL, TOTAL_DAYS, cropById, seasonForDay, seasonPrice, stageOf } from './crops.js';
import { makeGarden, plantInBed, waterBed, harvestBed, advanceDay } from './garden.js';
import { makeGardener, moveGardener, walkTo, pourCan, refillCan, addHarvest, buySeed } from './gardener.js';
import { makeInput } from './input.js';
import { drawScene, drawTitle, drawSummary, drawEnd, bedAt, bedRect, shopRowRect, BUTTONS, LAYOUT, VIEW_W, VIEW_H } from './render.js';
import { playPlant, playWater, playHarvest, playCoin, playBuy, playRefill, playDayEnd, playError, playGrow, setMuted, isMuted } from './audio.js';

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function readShotParam() {
  const fromSearch = new URLSearchParams(window.location.search).get('shot');
  if (fromSearch) return fromSearch;
  const hash = window.location.hash.replace(/^#/, '');
  return new URLSearchParams(hash).get('shot');
}

function readSeedParam() {
  const fromSearch = new URLSearchParams(window.location.search).get('seed');
  if (fromSearch) return Number(fromSearch) || 1;
  const hash = window.location.hash.replace(/^#/, '');
  return Number(new URLSearchParams(hash).get('seed')) || 1;
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('status');
  const rng = makeRng(readSeedParam());
  const state = {
    mode: 'title',
    garden: makeGarden(),
    gardener: makeGardener(),
    selectedBed: 5,
    hoverBed: -1,
    actionLabel: 'Plant radish (E)',
    message: '',
    caption: 'Beds show seed, sprout, growing and ripe crops | Watering can in hand | Seed and harvest inventory | Season calendar',
    particles: [],
    floaters: [],
    summary: null,
    time: 0,
    harvestFlash: 0,
  };

  const toWorld = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * VIEW_W, y: ((clientY - rect.top) / rect.height) * VIEW_H };
  };
  const input = makeInput(canvas, toWorld);
  const bounds = { left: 40, right: 880, top: 100, bottom: 660 };

  function announce(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function say(text) {
    state.message = text;
    announce(text);
  }

  function spawnParticles(x, y, count, color, spread, size) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: x + (rng() - 0.5) * spread,
        y: y + (rng() - 0.5) * spread * 0.4,
        vx: (rng() - 0.5) * 60,
        vy: 40 + rng() * 90,
        size: size * (0.6 + rng() * 0.8),
        color,
        life: 0.5 + rng() * 0.4,
        maxLife: 0.9,
      });
    }
  }

  function spawnFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
  }

  function selectedBed() {
    return state.garden.beds[state.selectedBed];
  }

  function updateActionLabel() {
    const bed = selectedBed();
    const g = state.gardener;
    if (!bed) { state.actionLabel = 'Pick a bed'; return; }
    if (!bed.crop) {
      const crop = cropById(g.selectedSeed);
      state.actionLabel = g.seeds[crop.id] > 0 ? `Plant ${crop.name} (E)` : `Buy ${crop.name} seed (B)`;
    } else if (stageOf(bed) === 'ripe') {
      state.actionLabel = `Harvest ${cropById(bed.crop).name} (E)`;
    } else {
      state.actionLabel = g.canWater > 0 ? `Water bed (E)` : 'Refill can (F)';
    }
  }

  function goToBed(bed) {
    const r = bedRect(bed);
    walkTo(state.gardener, r.x + r.w / 2, r.y + r.h + 26);
  }

  function doAction() {
    const bed = selectedBed();
    const g = state.gardener;
    if (!bed) return;
    goToBed(bed);
    const r = bedRect(bed);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (!bed.crop) {
      const crop = cropById(g.selectedSeed);
      if (g.seeds[crop.id] <= 0) {
        say(`No ${crop.name} seeds left. Press B or click its shop row to buy one for ${crop.seedCost} coins.`);
        playError();
        return;
      }
      g.seeds[crop.id] -= 1;
      plantInBed(state.garden, bed, crop.id);
      spawnParticles(cx, cy + 20, 10, '#a67c4e', 60, 3);
      spawnFloater(cx, cy - 30, `${crop.name} planted`, '#ffffff');
      say(`${crop.name} planted in Bed ${bed.index + 1}. It needs about ${crop.days} damp days to ripen.`);
      playPlant();
    } else if (stageOf(bed) === 'ripe') {
      const crop = cropById(bed.crop);
      const price = seasonPrice(crop, seasonForDay(state.garden.day).name);
      harvestBed(bed);
      addHarvest(g, crop.id, price);
      spawnParticles(cx, cy, 16, '#ffd640', 80, 4);
      spawnParticles(cx, cy, 8, crop.fruit, 60, 5);
      spawnFloater(cx, cy - 44, `+${price} coins`, '#ffd640');
      spawnFloater(cx, cy - 20, `${crop.name} harvested`, '#ffffff');
      say(`Harvested ${crop.name} for ${price} coins. Coins: ${g.coins} of ${COIN_GOAL}.`);
      playHarvest();
      playCoin();
    } else {
      if (!pourCan(g)) {
        say('The watering can is empty. Walk to the well and press F to refill it.');
        playError();
        return;
      }
      const moisture = waterBed(bed);
      spawnParticles(cx, cy - 10, 22, '#4db8ff', 90, 3.5);
      spawnFloater(cx, cy - 40, `Soil moisture ${Math.round(moisture)}%`, '#bfe9ff');
      say(`Watered Bed ${bed.index + 1}. Soil moisture is now ${Math.round(moisture)}%. It carries into tomorrow.`);
      playWater();
    }
    updateActionLabel();
  }

  function doBuy() {
    const g = state.gardener;
    const crop = cropById(g.selectedSeed);
    if (buySeed(g, crop)) {
      say(`Bought one ${crop.name} seed for ${crop.seedCost} coins. You hold ${g.seeds[crop.id]}.`);
      playBuy();
    } else {
      say(`Not enough coins for a ${crop.name} seed (${crop.seedCost}c). Harvest ripe crops first.`);
      playError();
    }
    updateActionLabel();
  }

  function doRefill() {
    refillCan(state.gardener);
    walkTo(state.gardener, LAYOUT.wellX - 40, LAYOUT.wellY - 10);
    spawnParticles(LAYOUT.wellX, LAYOUT.wellY - 6, 12, '#4db8ff', 40, 3);
    say('Watering can refilled at the well. Six pours ready.');
    playRefill();
    updateActionLabel();
  }

  function doSleep() {
    if (state.garden.day >= TOTAL_DAYS) {
      state.mode = 'end';
      say(state.gardener.coins >= COIN_GOAL ? 'Goal reached. A bountiful year!' : 'The season ends below the coin goal.');
      return;
    }
    const summary = advanceDay(state.garden, rng);
    state.summary = summary;
    state.mode = 'summary';
    for (const grown of summary.grew) {
      const r = bedRect(state.garden.beds[grown.bed]);
      spawnParticles(r.x + r.w / 2, r.y + 40, 8, '#7ee787', 70, 3);
    }
    if (summary.grew.length) playGrow();
    playDayEnd();
    say(`Day ${summary.day} complete. ${summary.ripened.length} crop(s) ripened overnight.`);
  }

  function restart() {
    state.garden = makeGarden();
    state.gardener = makeGardener();
    state.selectedBed = 5;
    state.summary = null;
    state.particles = [];
    state.floaters = [];
    state.mode = 'play';
    say('Spring Day 1. Plant radishes first: they ripen in two damp days.');
    updateActionLabel();
  }

  function startPlay() {
    state.mode = 'play';
    say('Spring Day 1. Click an empty bed, then press E to plant. Water beds to keep soil damp.');
    updateActionLabel();
  }

  function inRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function handleClick(click) {
    if (state.mode === 'title') { startPlay(); return; }
    if (state.mode === 'summary') { state.mode = 'play'; say(`Day ${state.garden.day} begins. ${seasonForDay(state.garden.day).note}.`); return; }
    if (state.mode === 'end') { restart(); return; }
    if (inRect(click.x, click.y, BUTTONS.action)) { doAction(); return; }
    if (inRect(click.x, click.y, BUTTONS.sleep)) { doSleep(); return; }
    if (inRect(click.x, click.y, BUTTONS.refill)) { doRefill(); return; }
    for (let i = 0; i < CROPS.length; i++) {
      if (inRect(click.x, click.y, shopRowRect(i))) {
        state.gardener.selectedSeed = CROPS[i].id;
        doBuy();
        return;
      }
    }
    const bed = bedAt(state.garden, click.x, click.y);
    if (bed) {
      if (state.selectedBed === bed.index) doAction();
      else {
        state.selectedBed = bed.index;
        goToBed(bed);
        const cropText = bed.crop ? `${cropById(bed.crop).name}, ${stageOf(bed)}` : 'empty';
        say(`Bed ${bed.index + 1} selected (${cropText}, soil moisture ${Math.round(bed.moisture)}%). Click again or press E to act.`);
        updateActionLabel();
      }
      return;
    }
    walkTo(state.gardener, click.x, click.y);
  }

  function stageShot(name) {
    const garden = state.garden;
    const g = state.gardener;
    const setBed = (index, cropId, growth, moisture) => {
      const bed = garden.beds[index];
      bed.crop = cropId;
      bed.growth = growth;
      bed.moisture = moisture;
      bed.wateredToday = moisture > 70;
    };
    if (name === 'cover') {
      garden.day = 7;
      garden.weather = 'Sunny';
      setBed(0, 'radish', 0.2, 62);
      setBed(1, 'carrot', 1.1, 71);
      setBed(2, 'kale', 2.6, 58);
      setBed(3, 'tomato', 5, 84);
      setBed(4, 'radish', 2, 77);
      setBed(5, 'sunflower', 3.8, 66);
      setBed(6, 'pumpkin', 4.5, 52);
      setBed(7, 'carrot', 0.3, 60);
      setBed(8, 'tomato', 2.2, 48);
      setBed(9, 'kale', 4, 81);
      setBed(10, 'radish', 1.2, 69);
      setBed(11, null, 0, 44);
      g.coins = 186; g.displayCoins = 186;
      g.seeds = { radish: 4, carrot: 3, kale: 2, tomato: 3, sunflower: 1, pumpkin: 1 };
      g.harvested = { radish: 6, carrot: 4, kale: 1, tomato: 2, sunflower: 0, pumpkin: 0 };
      g.totalHarvested = 13; g.totalEarned = 214;
      g.canWater = 5;
      g.x = 700; g.y = 608; g.targetX = 700; g.targetY = 608; g.facing = 1;
      state.selectedBed = 3;
      state.caption = 'Garden beds with seed, sprout, growing and ripe crops | Watering can in hand, 5 of 6 pours | Seed and harvest inventory | Season calendar: Spring Day 7 of 10';
      say('Spring Day 7. Tomato and kale are ripe. Beds show every growth stage.');
    } else if (name === 'water') {
      garden.day = 14;
      garden.weather = 'Sunny';
      setBed(0, 'tomato', 3.1, 82);
      setBed(1, 'sunflower', 4.2, 78);
      setBed(2, 'carrot', 1.4, 30);
      setBed(3, 'tomato', 1.2, 24);
      setBed(4, 'kale', 2.0, 55);
      setBed(5, 'tomato', 4.6, 88);
      setBed(6, 'sunflower', 2.4, 61);
      setBed(7, 'radish', 0.4, 70);
      setBed(8, 'pumpkin', 3.0, 42);
      setBed(9, 'tomato', 5, 90);
      setBed(10, 'sunflower', 5.4, 73);
      setBed(11, 'carrot', 2.2, 36);
      g.coins = 248; g.displayCoins = 248;
      g.seeds = { radish: 2, carrot: 2, kale: 1, tomato: 4, sunflower: 2, pumpkin: 1 };
      g.harvested = { radish: 9, carrot: 6, kale: 2, tomato: 3, sunflower: 1, pumpkin: 0 };
      g.totalHarvested = 21; g.totalEarned = 342;
      g.canWater = 3;
      const r = bedRect(garden.beds[5]);
      g.x = r.x + r.w - 24; g.y = r.y + r.h + 34; g.targetX = g.x; g.targetY = g.y; g.facing = -1;
      g.wateringTimer = 0.6;
      state.selectedBed = 5;
      state.caption = 'Watering raises soil moisture, which carries between days | Watering can in hand, 3 pours left | Seed and harvest inventory | Season calendar: Summer Day 4 of 10';
      say('Watered Bed 6. Soil moisture is now 88%. Dry beds at 24% grow slowly until watered.');
      spawnParticles(r.x + r.w / 2, r.y + 50, 26, '#4db8ff', 100, 3.5);
      spawnFloater(r.x + r.w / 2, r.y + 24, 'Soil moisture 88%', '#bfe9ff');
    } else if (name === 'harvest') {
      garden.day = 19;
      garden.weather = 'Breezy';
      setBed(0, 'tomato', 5, 80);
      setBed(1, 'sunflower', 6, 76);
      setBed(2, 'tomato', 3.4, 64);
      setBed(3, 'sunflower', 6, 82);
      setBed(4, 'carrot', 3, 71);
      setBed(5, 'tomato', 5, 85);
      setBed(6, 'kale', 3.1, 58);
      setBed(7, 'sunflower', 4.4, 67);
      setBed(8, 'pumpkin', 5.2, 54);
      setBed(9, 'tomato', 2.0, 49);
      setBed(10, 'radish', 2, 74);
      setBed(11, 'sunflower', 1.3, 62);
      g.coins = 312; g.displayCoins = 298;
      g.seeds = { radish: 3, carrot: 1, kale: 2, tomato: 2, sunflower: 3, pumpkin: 2 };
      g.harvested = { radish: 11, carrot: 8, kale: 3, tomato: 7, sunflower: 4, pumpkin: 0 };
      g.totalHarvested = 33; g.totalEarned = 486;
      g.canWater = 4;
      const r = bedRect(garden.beds[5]);
      g.x = r.x + r.w - 24; g.y = r.y + r.h + 34; g.targetX = g.x; g.targetY = g.y; g.facing = -1;
      state.selectedBed = 5;
      state.caption = 'Harvesting ripe tomatoes and sunflowers: coins tick up | Watering can in hand | Seed and harvest inventory | Season calendar: Summer Day 9 of 10';
      say('Harvested Tomato for 51 coins (Summer bonus). Coins: 312 of 400.');
      spawnParticles(r.x + r.w / 2, r.y + 50, 18, '#ffd640', 90, 4);
      spawnFloater(r.x + r.w / 2, r.y + 18, '+51 coins', '#ffd640');
      spawnFloater(r.x + r.w / 2, r.y + 42, 'Tomato harvested', '#ffffff');
    } else if (name === 'season') {
      garden.day = 28;
      garden.weather = 'Rain overnight';
      setBed(0, 'pumpkin', 8, 86);
      setBed(1, 'kale', 4, 79);
      setBed(2, 'pumpkin', 6.8, 72);
      setBed(3, 'carrot', 2.4, 63);
      setBed(4, 'pumpkin', 8, 83);
      setBed(5, 'kale', 2.8, 68);
      setBed(6, 'tomato', 3.6, 57);
      setBed(7, 'pumpkin', 5.1, 66);
      setBed(8, 'kale', 4, 88);
      setBed(9, 'radish', 1.6, 74);
      setBed(10, 'pumpkin', 8, 81);
      setBed(11, 'sunflower', 4.8, 59);
      g.coins = 386; g.displayCoins = 386;
      g.seeds = { radish: 1, carrot: 0, kale: 1, tomato: 0, sunflower: 0, pumpkin: 1 };
      g.harvested = { radish: 13, carrot: 10, kale: 7, tomato: 11, sunflower: 7, pumpkin: 3 };
      g.totalHarvested = 51; g.totalEarned = 742;
      g.canWater = 6;
      g.x = 250; g.y = 430; g.targetX = 250; g.targetY = 430; g.facing = 1;
      state.selectedBed = 0;
      state.summary = {
        day: 27, season: 'Autumn', weather: 'Rain overnight', rained: true,
        grew: [
          { bed: 0, crop: 'Pumpkin', from: 'growing', to: 'ripe' },
          { bed: 4, crop: 'Pumpkin', from: 'growing', to: 'ripe' },
          { bed: 10, crop: 'Pumpkin', from: 'growing', to: 'ripe' },
          { bed: 1, crop: 'Kale', from: 'growing', to: 'ripe' },
          { bed: 2, crop: 'Pumpkin', from: 'sprout', to: 'growing' },
        ],
        ripened: [
          { bed: 0, crop: 'Pumpkin' }, { bed: 4, crop: 'Pumpkin' },
          { bed: 10, crop: 'Pumpkin' }, { bed: 1, crop: 'Kale' },
        ],
      };
      state.mode = 'summary';
      state.caption = 'Autumn summary: pumpkins ripened, moisture carried over | Can in hand | Seed and harvest inventory | Autumn Day 8 of 10';
      say('Day 27 complete. Four crops ripened overnight. Coins: 386 of 400.');
    }
    updateActionLabel();
  }

  const shot = readShotParam();
  if (shot) {
    state.mode = 'play';
    stageShot(shot);
    if (shot === 'season') state.mode = 'summary';
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;

    if (input.consumeKey('Enter')) {
      if (state.mode === 'title') startPlay();
      else if (state.mode === 'summary') { state.mode = 'play'; say(`Day ${state.garden.day} begins.`); }
      else if (state.mode === 'end') restart();
    }
    if (input.consumeKey('KeyM')) {
      setMuted(!isMuted());
      say(isMuted() ? 'Sound off.' : 'Sound on.');
    }
    if (state.mode === 'play') {
      moveGardener(state.gardener, input, dt, bounds);
      const hover = bedAt(state.garden, input.mouseX, input.mouseY);
      state.hoverBed = hover ? hover.index : -1;
      if (input.consumeKey('KeyE') || input.consumeKey('Space')) doAction();
      if (input.consumeKey('KeyB')) doBuy();
      if (input.consumeKey('KeyF')) doRefill();
      if (input.consumeKey('KeyN')) doSleep();
      for (let i = 0; i < CROPS.length; i++) {
        if (input.consumeKey(`Digit${i + 1}`)) {
          state.gardener.selectedSeed = CROPS[i].id;
          say(`${CROPS[i].name} seed selected. ${CROPS[i].blurb}. Buy ${CROPS[i].seedCost}c, sell ${seasonPrice(CROPS[i], seasonForDay(state.garden.day).name)}c in ${seasonForDay(state.garden.day).name}.`);
          updateActionLabel();
        }
      }
      if (input.consumeKey('Tab')) {
        state.selectedBed = (state.selectedBed + 1) % state.garden.beds.length;
        goToBed(selectedBed());
        updateActionLabel();
      }
    }
    const click = input.takeClick();
    if (click) handleClick(click);

    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) {
      f.y -= 26 * dt;
      f.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    if (state.mode === 'title') drawTitle(ctx, state);
    else if (state.mode === 'summary') drawSummary(ctx, state);
    else if (state.mode === 'end') drawEnd(ctx, state);
    else drawScene(ctx, state);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__sunpatch = { state, doAction, doSleep, doBuy, doRefill, stageShot, restart };
  return state;
}

export { VIEW_W, VIEW_H };
