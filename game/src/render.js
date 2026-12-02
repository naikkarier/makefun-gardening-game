// Canvas rendering for Sunpatch Acres: beds as the hero, crops readable at
// every growth stage, the gardener with watering can in hand, a seed and
// harvest inventory panel, and the season calendar always on screen.

import { CROPS, COIN_GOAL, TOTAL_DAYS, cropById, seasonForDay, seasonPrice, stageOf, STAGE_LABELS } from './crops.js';
import { BED_COLS, SOIL_LABELS } from './garden.js';
import { CAN_CAPACITY } from './gardener.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const LAYOUT = {
  bedX: 30, bedY: 118, bedW: 198, bedH: 146, gapX: 14, gapY: 14,
  panelX: 898, panelY: 84, panelW: 356, panelH: 556,
  wellX: 838, wellY: 618,
};

export function bedRect(bed) {
  return {
    x: LAYOUT.bedX + bed.col * (LAYOUT.bedW + LAYOUT.gapX),
    y: LAYOUT.bedY + bed.row * (LAYOUT.bedH + LAYOUT.gapY),
    w: LAYOUT.bedW, h: LAYOUT.bedH,
  };
}

export function bedAt(garden, x, y) {
  for (const bed of garden.beds) {
    const r = bedRect(bed);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return bed;
  }
  return null;
}

export function shopRowRect(i) {
  return { x: LAYOUT.panelX + 14, y: LAYOUT.panelY + 112 + i * 50, w: LAYOUT.panelW - 28, h: 44 };
}

export const BUTTONS = {
  action: { x: LAYOUT.panelX + 14, y: LAYOUT.panelY + 452, w: 160, h: 40 },
  sleep: { x: LAYOUT.panelX + 182, y: LAYOUT.panelY + 452, w: 160, h: 40 },
  refill: { x: LAYOUT.panelX + 14, y: LAYOUT.panelY + 500, w: 328, h: 34 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(20,40,18,0.35)';
  roundRect(ctx, x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#5d4423';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

function soilColor(moisture) {
  if (moisture < 20) return '#c9a06a';
  if (moisture < 45) return '#a67c4e';
  if (moisture <= 90) return '#7d5a33';
  return '#5d4225';
}

function drawCropArt(ctx, crop, stage, cx, cy, scale, t) {
  const bob = stage === 'ripe' ? Math.sin(t * 3 + cx * 0.05) * 2 : 0;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  if (stage === 'seed') {
    ctx.fillStyle = '#e8dcc0';
    for (const [dx, dy] of [[-14, 2], [0, -3], [14, 2]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 5, 3.5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -8, 6, -11); ctx.stroke();
  } else if (stage === 'sprout') {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -8); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-8, -10, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -12, 9, 5, 0.6, 0, Math.PI * 2); ctx.fill();
  } else {
    const ripe = stage === 'ripe';
    const grow = ripe ? 1 : 0.62;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -18 * grow); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-12 * grow, -14 * grow, 11 * grow, 6 * grow, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12 * grow, -20 * grow, 11 * grow, 6 * grow, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -26 * grow, 10 * grow, 6 * grow, 0, 0, Math.PI * 2); ctx.fill();
    if (crop.id === 'radish') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, 4, ripe ? 11 : 6, ripe ? 9 : 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6e8e8';
      ctx.beginPath(); ctx.ellipse(0, 9, ripe ? 6 : 3, ripe ? 5 : 3, 0, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'carrot') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, 5, ripe ? 10 : 5, ripe ? 6 : 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2;
      for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(dx, 0); ctx.quadraticCurveTo(dx * 1.6, -14, dx * 2, -22 * grow); ctx.stroke(); }
    } else if (crop.id === 'kale') {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 10 * grow, -12 * grow + Math.sin(a) * 5 * grow, 8 * grow, 5 * grow, a, 0, Math.PI * 2); ctx.fill();
      }
    } else if (crop.id === 'tomato') {
      ctx.fillStyle = crop.fruit;
      const spots = ripe ? [[-11, -14], [10, -20], [0, -8]] : [[-8, -12]];
      for (const [dx, dy] of spots) { ctx.beginPath(); ctx.arc(dx * grow, dy * grow, ripe ? 7 : 4, 0, Math.PI * 2); ctx.fill(); }
    } else if (crop.id === 'sunflower') {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -34 * grow); ctx.stroke();
      if (ripe || grow > 0.6) {
        ctx.fillStyle = crop.fruit;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11 * grow, -38 * grow + Math.sin(a) * 11 * grow, 6 * grow, 3.5 * grow, a, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#6b4a1f';
        ctx.beginPath(); ctx.arc(0, -38 * grow, 7 * grow, 0, Math.PI * 2); ctx.fill();
      }
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, 2, ripe ? 20 : 10, ripe ? 14 : 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c65f08'; ctx.lineWidth = 2;
      for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.ellipse(dx * grow, 2, 6 * grow, (ripe ? 13 : 6), 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(14 * grow, -8 * grow, 9 * grow, 5 * grow, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBed(ctx, bed, state) {
  const r = bedRect(bed);
  const selected = state.selectedBed === bed.index;
  const hovered = state.hoverBed === bed.index;
  ctx.fillStyle = '#8a6a3b';
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.fill();
  ctx.fillStyle = soilColor(bed.moisture);
  roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,15,0.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + i * 30); ctx.lineTo(r.x + r.w - 8, r.y + i * 30); ctx.stroke();
  }
  if (bed.crop) {
    const crop = cropById(bed.crop);
    const stage = stageOf(bed);
    if (stage === 'ripe') {
      ctx.fillStyle = 'rgba(255,214,64,0.22)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    }
    for (const [dx, dy] of [[52, 52], [99, 44], [146, 52], [76, 88], [124, 88]]) {
      drawCropArt(ctx, crop, stage, r.x + dx, r.y + dy, 1, state.time);
    }
    const ratio = Math.min(1, bed.growth / crop.days);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, r.x + 34, r.y + r.h - 34, r.w - 68, 10, 5); ctx.fill();
    ctx.fillStyle = stage === 'ripe' ? '#ffd640' : '#7ee787';
    if (ratio > 0) { roundRect(ctx, r.x + 36, r.y + r.h - 32, (r.w - 72) * ratio, 6, 3); ctx.fill(); }
    ctx.fillStyle = stage === 'ripe' ? '#7a5200' : '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const chip = stage === 'ripe' ? `${crop.name} RIPE` : `${crop.name}: ${STAGE_LABELS[stage]}`;
    ctx.fillStyle = stage === 'ripe' ? '#ffd640' : 'rgba(20,40,18,0.75)';
    roundRect(ctx, r.x + 8, r.y + 6, 124, 22, 6); ctx.fill();
    ctx.fillStyle = stage === 'ripe' ? '#5a3d00' : '#ffffff';
    ctx.fillText(chip, r.x + 70, r.y + 22);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Empty bed: plant a seed', r.x + r.w / 2, r.y + 62);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(SOIL_LABELS[bed.soil], r.x + r.w / 2, r.y + 82);
  }
  // Moisture readout under every bed: water carries between days, so it is always visible.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, r.x + 10, r.y + r.h - 20, 86, 12, 4); ctx.fill();
  ctx.fillStyle = bed.moisture < 20 ? '#e5484d' : bed.moisture < 45 ? '#f5b921' : '#4db8ff';
  roundRect(ctx, r.x + 11, r.y + r.h - 19, 84 * (bed.moisture / 100), 10, 4); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Water ${Math.round(bed.moisture)}%`, r.x + 102, r.y + r.h - 10);
  if (bed.wateredToday) {
    ctx.fillStyle = 'rgba(20,60,90,0.85)';
    roundRect(ctx, r.x + r.w - 62, r.y + 6, 54, 18, 5); ctx.fill();
    ctx.fillStyle = '#bfe9ff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('watered', r.x + r.w - 35, r.y + 19);
  }
  if (selected || hovered) {
    ctx.strokeStyle = selected ? '#ffd640' : '#ffffff';
    ctx.lineWidth = selected ? 4 : 2;
    roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 12); ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, level, pouring, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (pouring) ctx.rotate(-0.5);
  ctx.fillStyle = '#1e9e9e';
  roundRect(ctx, -14, -10, 28, 22, 4); ctx.fill();
  ctx.fillStyle = '#157a7a';
  roundRect(ctx, -14, -14, 28, 6, 3); ctx.fill();
  ctx.strokeStyle = '#157a7a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#1e9e9e';
  ctx.beginPath();
  ctx.moveTo(14, -4); ctx.lineTo(30, 4); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f5f5f';
  ctx.beginPath(); ctx.ellipse(30, 4, 4, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  // Water level window on the can body.
  ctx.fillStyle = '#dff6ff';
  roundRect(ctx, -10, -6, 12, 14, 2); ctx.fill();
  ctx.fillStyle = '#4db8ff';
  const fillH = 14 * (level / CAN_CAPACITY);
  if (fillH > 0) { roundRect(ctx, -10, 8 - fillH, 12, fillH, 2); ctx.fill(); }
  ctx.restore();
}

function drawGardener(ctx, g, state) {
  const bob = g.walking ? Math.abs(Math.sin(g.walkPhase)) * 3 : 0;
  const x = g.x;
  const y = g.y - bob;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, g.y + 30, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a5a8c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const legSwing = g.walking ? Math.sin(g.walkPhase) * 8 : 0;
  ctx.beginPath(); ctx.moveTo(x - 5, y + 12); ctx.lineTo(x - 5 + legSwing, y + 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5, y + 12); ctx.lineTo(x + 5 - legSwing, y + 29); ctx.stroke();
  ctx.fillStyle = '#e07b39';
  roundRect(ctx, x - 13, y - 16, 26, 30, 7); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x, y - 26, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5d76e';
  ctx.beginPath(); ctx.ellipse(x, y - 34, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, x - 9, y - 42, 18, 9, 4); ctx.fill();
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 6;
  const handX = x + g.facing * 20;
  const handY = y + 2;
  ctx.beginPath(); ctx.moveTo(x + g.facing * 10, y - 8); ctx.lineTo(handX, handY); ctx.stroke();
  drawWateringCan(ctx, handX + g.facing * 8, handY + 6, g.canWater, g.wateringTimer > 0, g.facing);
  ctx.fillStyle = 'rgba(20,40,18,0.8)';
  roundRect(ctx, x - 52, y - 66, 104, 18, 5); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Can: ${g.canWater}/${CAN_CAPACITY} pours`, x, y - 53);
}

function drawWell(ctx, state) {
  const { wellX: x, wellY: y } = LAYOUT;
  ctx.fillStyle = '#9aa5ad';
  ctx.beginPath(); ctx.ellipse(x, y, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4db8ff';
  ctx.beginPath(); ctx.ellipse(x, y - 2, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b7a83'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 30, 14, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5a4315';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Well: refill can (F)', x, y + 28);
}

function drawCalendar(ctx, state) {
  const season = seasonForDay(state.garden.day);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(20,60,25,0.65)';
  ctx.lineWidth = 4;
  ctx.strokeText('Sunpatch Acres', 24, 34);
  ctx.fillText('Sunpatch Acres', 24, 34);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#dff0d8';
  ctx.fillText(`Weather: ${state.garden.weather}`, 24, 54);
  const cx = 330;
  ctx.fillStyle = 'rgba(20,40,18,0.55)';
  roundRect(ctx, cx, 8, 470, 54, 10); ctx.fill();
  ctx.fillStyle = season.accent;
  roundRect(ctx, cx + 8, 14, 110, 42, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(season.name.toUpperCase(), cx + 63, 42);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Season calendar: ${season.name} Day ${season.dayInSeason} of 10`, cx + 128, 30);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#dff0d8';
  ctx.fillText(`Day ${state.garden.day} of ${TOTAL_DAYS} total. ${season.note}`, cx + 128, 50);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, cx + 128, 54, 300, 5, 2); ctx.fill();
  ctx.fillStyle = '#ffd640';
  roundRect(ctx, cx + 128, 54, 300 * (state.garden.day / TOTAL_DAYS), 5, 2); ctx.fill();
  const g = state.gardener;
  ctx.fillStyle = 'rgba(20,40,18,0.55)';
  roundRect(ctx, 1010, 8, 246, 54, 10); ctx.fill();
  ctx.fillStyle = '#ffd640';
  ctx.beginPath(); ctx.arc(1036, 35, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5200';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('c', 1036, 41);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Coins: ${Math.round(g.displayCoins)}`, 1056, 32);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = g.coins >= COIN_GOAL ? '#7ee787' : '#dff0d8';
  ctx.fillText(`Goal: ${COIN_GOAL} coins by Day ${TOTAL_DAYS}`, 1056, 52);
}

function drawInventory(ctx, state) {
  const { panelX: px, panelY: py, panelW: pw, panelH: ph } = LAYOUT;
  const season = seasonForDay(state.garden.day);
  const g = state.gardener;
  panel(ctx, px, py, pw, ph, '#fff7e0');
  ctx.fillStyle = '#3d2b12';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed and harvest inventory', px + 14, py + 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#6b5636';
  ctx.fillText('Click a row to select and buy seeds. Star = in season bonus.', px + 14, py + 48);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('Crop', px + 44, py + 70);
  ctx.fillText('Seeds', px + 150, py + 70);
  ctx.fillText('Harvested', px + 205, py + 70);
  ctx.fillText('Buy / Sell', px + 280, py + 70);
  CROPS.forEach((crop, i) => {
    const r = shopRowRect(i);
    const selected = g.selectedSeed === crop.id;
    const inSeason = crop.season === season.name;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#d99a00' : '#d8c9a3';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    drawCropArt(ctx, crop, 'ripe', r.x + 24, r.y + 28, 0.62, 0);
    ctx.fillStyle = '#3d2b12';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${crop.name}${inSeason ? ' *' : ''}`, r.x + 44, r.y + 20);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#6b5636';
    ctx.fillText(crop.blurb, r.x + 44, r.y + 36);
    ctx.fillStyle = '#3d2b12';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(g.seeds[crop.id]), r.x + 158, r.y + 29);
    ctx.fillText(String(g.harvested[crop.id]), r.x + 228, r.y + 29);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = inSeason ? '#1e7a46' : '#3d2b12';
    ctx.fillText(`${crop.seedCost}c / ${seasonPrice(crop, season.name)}c`, r.x + 298, r.y + 29);
  });
  const bed = state.garden.beds[state.selectedBed];
  const infoY = py + 422;
  ctx.fillStyle = '#3d2b12';
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  if (bed) {
    const cropText = bed.crop ? `${cropById(bed.crop).name} ${STAGE_LABELS[stageOf(bed)]}` : 'Empty';
    ctx.fillText(`Bed ${bed.index + 1}: ${cropText} | ${SOIL_LABELS[bed.soil]} | Moisture ${Math.round(bed.moisture)}%`, px + 14, infoY);
  }
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#6b5636';
  ctx.fillText(`Watering can in hand: ${g.canWater} of ${CAN_CAPACITY} pours. Dry beds grow slowly.`, px + 14, infoY + 16);
  const drawButton = (rect, label, fill, textColor) => {
    ctx.fillStyle = fill;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9); ctx.fill();
    ctx.strokeStyle = '#5d4423'; ctx.lineWidth = 2;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9); ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 5);
  };
  drawButton(BUTTONS.action, state.actionLabel, '#3f9e4d', '#ffffff');
  drawButton(BUTTONS.sleep, `Sleep: end Day ${state.garden.day} (N)`, '#3a5a8c', '#ffffff');
  drawButton(BUTTONS.refill, 'Refill watering can at the well (F)', '#e8f4ff', '#1c4a6b');
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(20,40,18,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawCaption(ctx, state) {
  ctx.fillStyle = '#14281a';
  ctx.fillRect(0, VIEW_H - 56, VIEW_W, 56);
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.caption, VIEW_W / 2, VIEW_H - 32);
  ctx.fillStyle = '#cfe8c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(state.message || 'WASD or arrows move. Click a bed, then E or Space to plant, water or harvest. 1-6 pick seed. N sleeps.', VIEW_W / 2, VIEW_H - 12);
}

export function drawScene(ctx, state) {
  const season = seasonForDay(state.garden.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 72, VIEW_W, VIEW_H - 72);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const [cx, cy] of [[180, 40], [620, 30], [900, 44]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 46, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e8d5a8';
  ctx.fillRect(20, 600, 860, 52);
  ctx.fillStyle = '#7a5a2e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Garden beds: seed, sprout, growing and ripe crops. Water and soil carry between days.', 30, 104);
  for (const bed of state.garden.beds) drawBed(ctx, bed, state);
  drawWell(ctx, state);
  drawGardener(ctx, state.gardener, state);
  drawCalendar(ctx, state);
  drawInventory(ctx, state);
  drawParticles(ctx, state);
  drawCaption(ctx, state);
}

export function drawTitle(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = 'rgba(18,38,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 110, 700, 470, '#fff7e0');
  ctx.fillStyle = '#2e6b34';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sunpatch Acres', VIEW_W / 2, 185);
  ctx.fillStyle = '#3d2b12';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Plant, water and harvest through Spring, Summer and Autumn.', VIEW_W / 2, 222);
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    `Goal: earn ${COIN_GOAL} coins by the end of Day ${TOTAL_DAYS}.`,
    'WASD or arrow keys: move the gardener. Mouse: click beds and shop rows.',
    'E or Space: plant, water or harvest the selected bed.',
    'Keys 1-6: choose a seed. B: buy a seed. F: refill the watering can.',
    'N: sleep and end the day. Water and soil carry over to tomorrow.',
    'Fast radishes pay quickly. Slow pumpkins pay big in Autumn.',
    'Crops in their favourite season grow faster and sell for more.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 262 + i * 30));
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, VIEW_W / 2 - 170, 488, 340, 52, 10); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to start', VIEW_W / 2, 522);
}

export function drawSummary(ctx, state) {
  drawScene(ctx, state);
  const s = state.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(18,38,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 310, 120, 560, 440, '#fff7e0');
  ctx.fillStyle = '#2e6b34';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${s.day} complete`, 590, 180);
  ctx.fillStyle = '#3d2b12';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`${s.season}. ${s.weather}. Soil moisture carried over.`, 590, 214);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('Growth overnight:', 370, 254);
  ctx.font = '16px system-ui, sans-serif';
  const growthLines = s.grew.length
    ? s.grew.slice(0, 6).map((g) => `Bed ${g.bed + 1}: ${g.crop} ${g.from} to ${g.to}`)
    : ['No crop changed stage. Water dry beds to speed growth.'];
  growthLines.forEach((line, i) => ctx.fillText(line, 370, 282 + i * 26));
  const y = 282 + growthLines.length * 26 + 14;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(s.ripened.length ? `Ready to harvest: ${s.ripened.map((r) => r.crop).join(', ')}` : 'Nothing ripened yet. Keep beds damp.', 370, y);
  ctx.fillText(`Coins: ${state.gardener.coins} of ${COIN_GOAL}. Harvested so far: ${state.gardener.totalHarvested}.`, 370, y + 30);
  ctx.fillStyle = '#3a5a8c';
  roundRect(ctx, 590 - 180, 486, 360, 50, 10); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Start Day ${state.garden.day} (Enter)`, 590, 518);
}

export function drawEnd(ctx, state) {
  drawScene(ctx, state);
  const g = state.gardener;
  const won = g.coins >= COIN_GOAL;
  ctx.fillStyle = 'rgba(18,38,20,0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 320, 110, 640, 470, '#fff7e0');
  ctx.fillStyle = won ? '#2e6b34' : '#8c4a1c';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'A bountiful year!' : 'The season ends', VIEW_W / 2, 185);
  ctx.fillStyle = '#3d2b12';
  ctx.font = '19px system-ui, sans-serif';
  const lines = [
    `Final tally after ${TOTAL_DAYS} days of gardening.`,
    `Coins: ${g.coins} (goal ${COIN_GOAL}) ${won ? 'Goal reached!' : 'Goal missed.'}`,
    `Crops harvested: ${g.totalHarvested}`,
    `Coins earned from harvests: ${g.totalEarned}`,
    ...CROPS.map((c) => `${c.name}: ${g.harvested[c.id]} harvested, ${g.seeds[c.id]} seeds left`),
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 232 + i * 28));
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, VIEW_W / 2 - 160, 492, 320, 50, 10); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Play again (Enter)', VIEW_W / 2, 524);
}

export { BED_COLS };
