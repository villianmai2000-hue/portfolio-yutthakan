// ============================================================================
// 1:1 Millimeter AutoCAD Drawing Generator for Eccentric Pile Cap & Strap Beam
// Matched to Thai Structural Reference Standards:
//   - DRMK Engineering Design (F1E 1-Pile & F2E 2-Pile: Δx/Δy edge extension dims,
//     stepped top X dims incl. column center, BOTH left & right eccentric Y dims,
//     pile-to-pile bottom spacing, centered pile spec caption, DB12 รัดรอบ)
//   - อ.อดิเทพ Strap Beam (Hatched expansion strips, diagonal pile-axis CG line,
//     Lspan & Lsupport dims, Section A-A near support + Section B-B midspan)
//   - DVP S-11 Shop Drawing (Rebar Mesh Plan 2, +0.00 ground line + earth hatch,
//     pedestal stirrups, rebar section dots, lean 1:3:5 + sand hatch, drawing frame)
// Supports TWO Styles:
//   - 'standard' (โหมดธรรมดา): Clean fast Plan + Section + Schedule
//   - 'detailed' (โหมดสวยงาม S-11 / DRMK / Strap Beam ครบชุด)
// ============================================================================

import { calculateEccentricPile } from '../src/utils/eccentricPileEngine.js';
import { generateDxf, generateAutoLisp } from './cadAiEngine.js';

const CAD_LAYERS = [
  { name: 'S-CONC',      color: 7,  linetype: 'CONTINUOUS' }, // White: Concrete Outlines & Sheet Frame
  { name: 'S-COL',       color: 6,  linetype: 'CONTINUOUS' }, // Magenta: Column Pedestal
  { name: 'S-BEAM',      color: 30, linetype: 'CONTINUOUS' }, // Orange: Strap Beam
  { name: 'S-PILE-ACT',  color: 4,  linetype: 'CONTINUOUS' }, // Cyan: Actual Shifted Piles
  { name: 'S-PILE-ORIG', color: 8,  linetype: 'DASHED' },     // Gray Dashed: Original Design Piles & Cap
  { name: 'S-REBAR',     color: 1,  linetype: 'CONTINUOUS' }, // Red: Reinforcement Bars & Dots
  { name: 'S-HATCH',     color: 8,  linetype: 'CONTINUOUS' }, // Gray: Earth / Lean / Sand / Expansion Hatch
  { name: 'A-GRID',      color: 8,  linetype: 'CENTER' },     // Gray Centerline: Axes, Diagonal Pile Axis & CG
  { name: 'A-DIM',       color: 2,  linetype: 'CONTINUOUS' }, // Yellow: Dimensions & Leaders
  { name: 'A-TEXT',      color: 3,  linetype: 'CONTINUOUS' }  // Green: Thai Annotations & Title Block
];

const fmtCm = (mmVal) => {
  const cm = Math.abs(mmVal) / 10;
  return Math.abs(cm - Math.round(cm)) < 0.05 ? `${Math.round(cm)}` : cm.toFixed(1);
};

export function buildEccentricPileCadJob(rawInput = {}, options = {}) {
  const style = String(options.style || rawInput.cadStyle || 'detailed').toLowerCase() === 'standard' ? 'standard' : 'detailed';
  const isDetailed = style === 'detailed';
  const res = calculateEccentricPile(rawInput);
  const { geometry: g, materials: m, eccentricity: ecc, piles, strap, input, structural: st } = res;
  const entities = [];

  const line = (layer, x1, y1, x2, y2, linetype = null) =>
    entities.push({ type: 'LINE', layer, x1: +x1.toFixed(1), y1: +y1.toFixed(1), x2: +x2.toFixed(1), y2: +y2.toFixed(1), ...(linetype ? { linetype } : {}) });

  const pline = (layer, pts, closed = false, linetype = null) =>
    entities.push({ type: 'POLYLINE', layer, points: pts.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]), closed, ...(linetype ? { linetype } : {}) });

  const rect = (layer, x, y, w, h, linetype = null) =>
    pline(layer, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, linetype);

  const circle = (layer, cx, cy, r, linetype = null) =>
    entities.push({ type: 'CIRCLE', layer, cx: +cx.toFixed(1), cy: +cy.toFixed(1), r: +r.toFixed(1), ...(linetype ? { linetype } : {}) });

  const text = (layer, x, y, height, txt, rotation = 0) =>
    entities.push({ type: 'TEXT', layer, x: +x.toFixed(1), y: +y.toFixed(1), height: +height.toFixed(1), rotation, text: String(txt) });

  const dimH = (x1, x2, yRef, yDim, label, txtH = 54, textOffsetY = 24) => {
    const a = Math.min(x1, x2);
    const b = Math.max(x1, x2);
    const dir = yDim >= yRef ? 1 : -1;
    line('A-DIM', a, yRef + dir * 20, a, yDim + dir * 42);
    line('A-DIM', b, yRef + dir * 20, b, yDim + dir * 42);
    line('A-DIM', a - 28, yDim, b + 28, yDim);
    const tk = 22;
    line('A-DIM', a - tk, yDim - tk, a + tk, yDim + tk);
    line('A-DIM', b - tk, yDim - tk, b + tk, yDim + tk);
    const mid = (a + b) / 2;
    const estHalfW = Math.max(32, String(label).length * txtH * 0.27);
    const extraY = (b - a) < 120 ? 18 : 0;
    text('A-DIM', mid - estHalfW, yDim + textOffsetY + extraY, txtH, label, 0);
  };

  const dimV = (y1, y2, xRef, xDim, label, txtH = 54, textSide = 'left') => {
    const a = Math.min(y1, y2);
    const b = Math.max(y1, y2);
    const dir = xDim >= xRef ? 1 : -1;
    line('A-DIM', xRef + dir * 20, a, xDim + dir * 42, a);
    line('A-DIM', xRef + dir * 20, b, xDim + dir * 42, b);
    line('A-DIM', xDim, a - 28, xDim, b + 28);
    const tk = 22;
    line('A-DIM', xDim - tk, a - tk, xDim + tk, a + tk);
    line('A-DIM', xDim - tk, b - tk, xDim + tk, b + tk);
    const mid = (a + b) / 2;
    const estHalfW = Math.max(28, String(label).length * txtH * 0.26);
    const extraX = (b - a) < 120 ? 18 : 0;
    const tx = textSide === 'right' ? xDim + txtH + 22 + extraX : xDim - 28 - extraX;
    text('A-DIM', tx, mid - estHalfW, txtH, label, 90);
  };

  const leader = (xFrom, yFrom, xElbow, yElbow, xEnd, labelLines, txtH = 48) => {
    pline('A-DIM', [[xFrom, yFrom], [xElbow, yElbow], [xEnd, yElbow]], false);
    circle('A-DIM', xFrom, yFrom, 14);
    const tx = xEnd >= xElbow ? xEnd + 40 : xEnd - Math.max(480, labelLines[0].length * txtH * 0.56);
    labelLines.forEach((str, i) => text('A-TEXT', tx, yElbow - 18 - i * (txtH * 1.65), txtH, str));
  };

  // Diagonal hatch helper inside a rectangle (lean concrete / sand / soil / expanded wings)
  const hatchRect = (x, y, w, h, step = 90, reverse = false) => {
    if (w <= 8 || h <= 8) return;
    for (let d = -h; d < w + h; d += step) {
      let x1 = x + d, y1 = y;
      let x2 = x + d + (reverse ? -h : h), y2 = y + h;
      if (!reverse) {
        if (x1 < x) { y1 += (x - x1); x1 = x; }
        if (x2 > x + w) { y2 -= (x2 - (x + w)); x2 = x + w; }
        if (x2 >= x && x1 <= x + w && y2 > y1) line('S-HATCH', x1, y1, x2, y2);
      } else {
        if (x1 > x + w) { y1 += (x1 - (x + w)); x1 = x + w; }
        if (x2 < x) { y2 -= (x - x2); x2 = x; }
        if (x1 >= x && x2 <= x + w && y2 > y1) line('S-HATCH', x1, y1, x2, y2);
      }
    }
  };

  // Draw pile shape (square or round) + optional S-11 concrete stipple/rebar corner dots
  const drawPileShape = (layer, px, py, ltype = null, detailedHatch = false) => {
    if (input.pileShape === 'round') {
      circle(layer, px, py, pileRmm, ltype);
      if (detailedHatch) circle('S-HATCH', px, py, pileRmm * 0.72);
    } else {
      rect(layer, px - pileRmm, py - pileRmm, pileDmm, pileDmm, ltype);
      if (detailedHatch) {
        rect('S-HATCH', px - pileRmm * 0.72, py - pileRmm * 0.72, pileDmm * 0.72, pileDmm * 0.72);
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          circle('S-HATCH', px + sx * pileRmm * 0.45, py + sy * pileRmm * 0.45, 11);
        }
      }
    }
    line(layer, px - 30, py, px + 30, py);
    line(layer, px, py - 30, px, py + 30);
  };

  // Convert cm -> mm
  const mm = (cm) => cm * 10;
  const origCapLmm = mm(g.capL);
  const origCapBmm = mm(g.capB);
  const capLmm = mm(g.newCapL);
  const capBmm = mm(g.newCapB);
  const capHmm = mm(g.capH);
  const xMinMm = mm(g.xMinReq);
  const xMaxMm = mm(g.xMaxReq);
  const yMinMm = mm(g.yMinReq);
  const yMaxMm = mm(g.yMaxReq);
  const cxMm = mm(g.cx);
  const cyMm = mm(g.cy);
  const pileDmm = mm(m.D);
  const pileRmm = pileDmm / 2;

  const rbXCount = Math.max(2, Math.round(Number(input.rebarXCount) || 4));
  const rbYCount = Math.max(2, Math.round(Number(input.rebarYCount) || 5));
  const rbXSize = input.rebarXSize || 'DB20';
  const rbYSize = input.rebarYSize || 'DB16';
  const coverMm = 75;
  const spX = ((capBmm - 2 * coverMm) / Math.max(1, rbXCount - 1) / 1000).toFixed(2);
  const spY = ((capLmm - 2 * coverMm) / Math.max(1, rbYCount - 1) / 1000).toFixed(2);
  const cageSuffix = (input.topBottomCage || g.N === 1) ? ' # (บน-ล่าง)' : '';
  const tieBarLabel = g.N === 1 ? '1-DB12 (รัดรอบ)' : (g.N === 2 ? 'DB12 รัดรอบ' : '1-DB16 (รัดรอบ)');

  // Master Layout Coordinates (1:1 mm)
  const ox = Math.max(1850, -xMinMm + 1150);
  const spanMm = strap ? strap.spanM * 1000 : 0;
  const secYBot = 1750;
  const secYTop = secYBot + capHmm;
  const colRise = isDetailed ? 1150 : 850;
  const pileShowLen = 820;
  const embedMm = 80;
  const pyBot = secYBot - pileShowLen;

  // Place Plan View neatly ABOVE Section View (extra clearance for strap top Lspan/Lsupport dims!)
  const oyPlan1 = secYTop + colRise + Math.max(capBmm / 2, 720) + (strap ? 1500 : 1280);

  // =========================================================================
  // 1. SECTION VIEW (Bottom-Left — S-11 + DRMK + อ.อดิเทพ Strap Beam)
  // =========================================================================
  const groundY = secYTop + colRise - 250; // +0.00 ระดับที่กำหนด

  // Ground level line + earth hatch (Detailed Mode)
  if (isDetailed) {
    const gxL = ox + xMinMm - 640;
    const gxR = strap ? ox + spanMm + Math.max(capLmm / 2, 950) + 420 : ox + xMaxMm + 750;
    line('S-CONC', gxL, groundY, ox - cxMm / 2, groundY);
    line('S-CONC', ox + cxMm / 2, groundY, strap ? ox + spanMm - cxMm / 2 : gxR, groundY);
    if (strap) line('S-CONC', ox + spanMm + cxMm / 2, groundY, gxR, groundY);
    hatchRect(gxL, groundY - 120, Math.max(200, (ox - cxMm / 2) - gxL), 120, 110, false);
    hatchRect(ox + cxMm / 2, groundY - 120, Math.min(720, gxR - (ox + cxMm / 2)), 120, 110, false);
    const lvX = gxL + 160;
    pline('A-DIM', [[lvX, groundY], [lvX - 45, groundY + 75], [lvX + 45, groundY + 75]], true);
    text('A-TEXT', lvX - 110, groundY + 145, 46, 'ระดับที่กำหนด');
    text('A-DIM', lvX - 55, groundY + 85, 48, '+0.00');
  }

  // Pedestal Column + Stirrups + Break Line
  rect('S-COL', ox - cxMm / 2, secYTop, cxMm, colRise);
  if (isDetailed) {
    const topY = secYTop + colRise;
    pline('S-CONC', [
      [ox - cxMm / 2 - 60, topY],
      [ox - 45, topY],
      [ox - 18, topY + 65],
      [ox + 18, topY - 55],
      [ox + 45, topY],
      [ox + cxMm / 2 + 60, topY]
    ], false);
    for (let sy = secYTop + 100; sy < topY - 40; sy += 150) {
      line('S-REBAR', ox - cxMm / 2 + 38, sy, ox + cxMm / 2 - 38, sy);
    }
  }

  // Pile Cap Body (Solid Continuous Polyline)
  rect('S-CONC', ox + xMinMm, secYBot, capLmm, capHmm);

  // Lean Concrete 1:3:5 (50mm) + Compacted Sand (100mm matching DRMK / 80mm S-11)
  const leanH = 50;
  const sandH = 100;
  rect('S-HATCH', ox + xMinMm - 50, secYBot - leanH, capLmm + 100, leanH);
  rect('S-HATCH', ox + xMinMm - 100, secYBot - leanH - sandH, capLmm + 200, sandH);
  if (isDetailed) {
    hatchRect(ox + xMinMm - 50, secYBot - leanH, capLmm + 100, leanH, 70, false);
    hatchRect(ox + xMinMm - 100, secYBot - leanH - sandH, capLmm + 200, sandH, 70, true);
  }

  // Main Rebar Bottom + Top Hooks + Rebar Cross-Section Dots + Perimeter Tie
  const botRebarY = secYBot + Math.max(embedMm + 30, mm(g.dDeduct));
  const topRebarY = secYTop - coverMm;
  pline('S-REBAR', [
    [ox + xMinMm + coverMm, topRebarY],
    [ox + xMinMm + coverMm, botRebarY],
    [ox + xMaxMm - coverMm, botRebarY],
    [ox + xMaxMm - coverMm, topRebarY]
  ], false);
  if (input.topBottomCage || g.N === 1) {
    line('S-REBAR', ox + xMinMm + coverMm, topRebarY, ox + xMaxMm - coverMm, topRebarY);
  }
  if (isDetailed) {
    const dotSpan = Math.max(60, capLmm - 2 * coverMm - 70);
    const nDots = Math.min(rbYCount, 14);
    for (let k = 0; k < nDots; k++) {
      const dxPos = ox + xMinMm + coverMm + 35 + (nDots > 1 ? (k * dotSpan) / (nDots - 1) : dotSpan / 2);
      circle('S-REBAR', dxPos, botRebarY + 22, 14);
      if (input.topBottomCage || g.N === 1) {
        circle('S-REBAR', dxPos, topRebarY - 22, 13);
      }
    }
    const midCapY = (botRebarY + topRebarY) / 2;
    circle('S-REBAR', ox + xMinMm + coverMm + 22, midCapY, 13);
    circle('S-REBAR', ox + xMaxMm - coverMm - 22, midCapY, 13);
    line('S-REBAR', ox + xMinMm + coverMm, midCapY, ox + xMaxMm - coverMm, midCapY, 'DASHED');
  }

  // Column dowels bent cleanly into footing
  pline('S-REBAR', [[ox - cxMm / 2 + 42, secYTop + colRise - 20], [ox - cxMm / 2 + 42, botRebarY + 42], [ox - cxMm / 2 - 190, botRebarY + 42]], false);
  pline('S-REBAR', [[ox + cxMm / 2 - 42, secYTop + colRise - 20], [ox + cxMm / 2 - 42, botRebarY + 42], [ox + cxMm / 2 + 190, botRebarY + 42]], false);

  // Shifted Piles Projected onto X-Section (embedded 80mm into footing + zigzag break bottom)
  for (const p of piles) {
    const px = ox + mm(p.x);
    pline('S-PILE-ACT', [
      [px - pileRmm, pyBot],
      [px - pileRmm, secYBot + embedMm],
      [px + pileRmm, secYBot + embedMm],
      [px + pileRmm, pyBot]
    ], false);
    if (isDetailed) {
      pline('S-PILE-ACT', [
        [px - pileRmm - 30, pyBot],
        [px - 28, pyBot],
        [px - 10, pyBot + 45],
        [px + 10, pyBot - 45],
        [px + 28, pyBot],
        [px + pileRmm + 30, pyBot]
      ], false);
      line('S-REBAR', px - pileRmm * 0.45, secYBot - 150, px - pileRmm * 0.45, secYBot + embedMm + 200);
      line('S-REBAR', px + pileRmm * 0.45, secYBot - 150, px + pileRmm * 0.45, secYBot + embedMm + 200);
    } else {
      line('S-PILE-ACT', px - pileRmm, pyBot, px + pileRmm, pyBot);
    }
    text('A-TEXT', px - 58, pyBot - 100, 48, p.label || `P${p.id}`);
  }

  // Pile-to-Pile Bottom Center-to-Center Spacing Dimension (DRMK F2E style: e.g. 110.1 ซม.!)
  if (piles.length >= 2) {
    const uniquePileX = [];
    for (const pxVal of piles.map((p) => mm(p.x)).sort((a, b) => a - b)) {
      if (uniquePileX.length === 0 || pxVal - uniquePileX[uniquePileX.length - 1] >= 80) {
        uniquePileX.push(pxVal);
      }
    }
    for (let i = 0; i < uniquePileX.length - 1; i++) {
      const spanPx = uniquePileX[i + 1] - uniquePileX[i];
      if (spanPx >= 120) {
        dimH(ox + uniquePileX[i], ox + uniquePileX[i + 1], pyBot - 115, pyBot - 225, `${fmtCm(spanPx)} ซม.`, 48);
      }
    }
  }

  // Left Multi-Tier Dimensions on Section View
  dimV(secYBot, secYTop, ox + xMinMm, ox + xMinMm - 230, `H=${g.capH} ซม.`, 50);
  dimV(botRebarY, secYTop, ox + xMinMm, ox + xMinMm - 460, `d=${g.d} ซม.`, 48);
  if (isDetailed) {
    dimV(secYBot - leanH, secYBot, ox + xMinMm - 50, ox + xMinMm - 230, '5', 34);
    dimV(secYBot - leanH - sandH, secYBot - leanH, ox + xMinMm - 100, ox + xMinMm - 230, '10', 34);
    dimV(secYBot, groundY, ox + xMinMm, ox + xMinMm - 690, `${((groundY - secYBot) / 1000).toFixed(2)} ม.`, 50);
  }

  // Section Right Side: Either Clean Callout Leaders (non-Strap) OR Full Strap Beam + Sections A-A & B-B!
  let strapRightEndX = ox + xMaxMm + 1500;
  if (!strap) {
    const ldX = ox + xMaxMm + 240;
    const ldEnd = ox + xMaxMm + 420;
    if (isDetailed) {
      leader(ox + xMaxMm - coverMm, (botRebarY + topRebarY) / 2, ldX, secYTop + 260, ldEnd, [tieBarLabel], 48);
      leader(ox + xMaxMm - coverMm - 40, botRebarY, ldX, secYTop - 20, ldEnd, [`${rbXCount}-${rbXSize}${cageSuffix} @${spX} m. (แกน X)`], 48);
      leader(ox + xMaxMm - coverMm - 80, botRebarY + 25, ldX, secYBot + 170, ldEnd, [`${rbYCount}-${rbYSize}${cageSuffix} @${spY} m. (แกน Y)`], 48);
      leader(ox + xMaxMm + 20, secYBot - leanH / 2, ldX, secYBot - 65, ldEnd, ['คอนกรีตหยาบ 1:3:5 หนา 5 ซม.'], 46);
      leader(ox + xMaxMm + 40, secYBot - leanH - sandH / 2, ldX, secYBot - 215, ldEnd, ['ทรายหยาบราดน้ำอัดแน่น หนา 10 ซม.'], 46);
      leader(ox + mm(piles[piles.length - 1].x) + pileRmm, secYBot - 420, ldX, secYBot - 420, ldEnd, [
        `เสาเข็ม ${input.pileLabel || 'S'} จำนวน ${g.N} ต้น (${input.pileShape === 'round' ? 'Ø' : '□'}${m.D} ซม.)`,
        `น้ำหนักบรรทุกปลอดภัย ${m.pileSafe} ตัน/ต้น`
      ], 46);
    } else {
      text('A-TEXT', ox + xMaxMm + 120, secYBot + 60, 50, 'คอนกรีตหยาบ 5 ซม. + ทรายอัดแน่น 10 ซม.');
      text('A-TEXT', ox + xMaxMm + 120, secYTop - 90, 52, `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. (${m.pileSafe} ตัน/ต้น)`);
    }
    // Centered DRMK-style Pile Caption neatly below pile-to-pile dim
    const capCenter = ox + (xMinMm + xMaxMm) / 2;
    text(
      'A-DIM',
      capCenter - 620,
      pyBot - 355,
      46,
      `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. จำนวน ${g.N} ต้น (รับน้ำหนักปลอดภัย ${m.pileSafe} ตัน/ต้น)`
    );
  } else {
    // =========================================================================
    // STRAP BEAM LONGITUDINAL ELEVATION + SECTION A-A + SECTION B-B (อ.อดิเทพ p.5!)
    // =========================================================================
    const adjOx = ox + spanMm;
    const strapHmm = mm(strap.hStrap);
    const strapBmm = mm(strap.bStrap);
    const adjCapL = Math.max(mm(g.capL), 1100);
    const beamStartX = ox + xMaxMm;
    const beamEndX = adjOx - adjCapL / 2;
    const beamYBot = secYTop - strapHmm;
    const beamClear = beamEndX - beamStartX;
    const midStirSpace = Math.max(strap.stirSpace, 20);
    const denseZoneEnd = beamStartX + Math.min(1250, beamClear * 0.28);

    if (beamClear > 50) {
      rect('S-BEAM', beamStartX, beamYBot, beamClear, strapHmm);
      // Continuous Top & Bottom Longitudinal Bars anchored into BOTH columns
      line('S-REBAR', ox - cxMm / 2 + 50, secYTop - mm(strap.coverStrap), adjOx + cxMm / 2 - 50, secYTop - mm(strap.coverStrap));
      line('S-REBAR', ox - cxMm / 2 + 50, beamYBot + mm(strap.coverStrap), adjOx + cxMm / 2 - 50, beamYBot + mm(strap.coverStrap));

      // Dense Stirrups near Eccentric Support (Zone A-A) + Regular Midspan Stirrups (Zone B-B)
      const denseStep = Math.max(75, Math.min(mm(strap.stirSpace), 120));
      const midStep = Math.max(mm(midStirSpace), 180);
      for (let sx = beamStartX + 90; sx < denseZoneEnd; sx += denseStep) {
        line('S-REBAR', sx, beamYBot + mm(strap.coverStrap), sx, secYTop - mm(strap.coverStrap));
      }
      for (let sx = denseZoneEnd + 80; sx < beamEndX - 80; sx += midStep) {
        line('S-REBAR', sx, beamYBot + mm(strap.coverStrap), sx, secYTop - mm(strap.coverStrap));
      }

      // Section Cut Markers (A) & (B) right on the Strap Beam Elevation (อ.อดิเทพ p.5!)
      const cutAx = beamStartX + Math.min(480, beamClear * 0.14);
      const cutBx = (beamStartX + beamEndX) / 2;
      for (const [cxCut, lbl] of [[cutAx, 'A'], [cutBx, 'B']]) {
        line('A-DIM', cxCut, beamYBot - 190, cxCut, secYTop + 210, 'CENTER');
        circle('A-DIM', cxCut, secYTop + 280, 75);
        text('A-TEXT', cxCut - 26, secYTop + 248, 64, lbl);
        circle('A-DIM', cxCut, beamYBot - 260, 75);
        text('A-TEXT', cxCut - 26, beamYBot - 292, 64, lbl);
      }

      text('A-TEXT', (beamStartX + beamEndX) / 2 - 680, secYTop + 440, 58, `คานร่วม STRAP BEAM ${strap.bStrap}x${strap.hStrap} ซม. (d=${strap.dStrap} ซม.)`);
      text('A-DIM', (beamStartX + beamEndX) / 2 - 680, secYTop + 360, 48, `Mu=${strap.Mmax_u} t-m (φMn=${strap.strapFlex.phiMn}) | Vu=${strap.Vspan_u}t (φVn=${strap.phiVn_strap})`);
    }

    // Top Span & Support Dimensions above Columns (Lspan & Lsupport!)
    dimH(ox, adjOx, secYTop + colRise, secYTop + colRise + 180, `Lspan = ${strap.spanM.toFixed(2)} ม.`, 54);
    text('A-DIM', (ox + adjOx) / 2 - 580, secYTop + colRise + 295, 48, `ระยะจุดรองรับจริง Lsupport = ${strap.LsupportM.toFixed(3)} ม. (e = ${strap.eStrapM.toFixed(3)} ม.)`);

    // Bottom info notes cleanly under Strap Beam span (away from pile-to-pile dim!)
    text('A-TEXT', (beamStartX + beamEndX) / 2 - 620, pyBot - 150, 48, `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. (${m.pileSafe} ตัน/ต้น)`);
    text('A-DIM', (beamStartX + beamEndX) / 2 - 620, pyBot - 245, 46, 'คอนกรีตหยาบ 1:3:5 (5 ซม.) + ทรายหยาบราดน้ำอัดแน่น (10 ซม.)');

    // Adjacent Cap + Column + Piles
    rect('S-COL', adjOx - cxMm / 2, secYTop, cxMm, colRise);
    if (isDetailed) {
      const topY = secYTop + colRise;
      for (let sy = secYTop + 100; sy < topY - 40; sy += 150) {
        line('S-REBAR', adjOx - cxMm / 2 + 38, sy, adjOx + cxMm / 2 - 38, sy);
      }
    }
    rect('S-CONC', adjOx - adjCapL / 2, secYBot, adjCapL, capHmm);
    rect('S-HATCH', adjOx - adjCapL / 2 - 50, secYBot - leanH, adjCapL + 100, leanH);
    rect('S-HATCH', adjOx - adjCapL / 2 - 100, secYBot - leanH - sandH, adjCapL + 200, sandH);
    rect('S-PILE-ACT', adjOx - adjCapL * 0.28 - pileRmm, pyBot, pileDmm, pileShowLen + embedMm);
    rect('S-PILE-ACT', adjOx + adjCapL * 0.28 - pileRmm, pyBot, pileDmm, pileShowLen + embedMm);
    text('A-TEXT', adjOx - 380, pyBot - 140, 50, `Radj=${strap.Radj_s}t (${strap.rPileAdjAfter}t/ต้น)`);
    text('A-TEXT', ox - 380, pyBot - 355, 50, `Recc=${strap.Recc_s}t (${strap.rPileEccAfter}t/ต้น)`);

    // Helper to draw a Strap Beam Cross-Section (A-A or B-B)
    const drawStrapCrossSection = (csX, csY, title, stirLabel) => {
      rect('S-BEAM', csX, csY, strapBmm, strapHmm);
      const cMm = mm(strap.coverStrap);
      rect('S-REBAR', csX + cMm, csY + cMm, strapBmm - 2 * cMm, strapHmm - 2 * cMm);
      const nTop = Math.min(strap.topBars, 6);
      for (let k = 0; k < nTop; k++) {
        const bx = csX + cMm + 25 + (nTop > 1 ? (k * (strapBmm - 2 * cMm - 50)) / (nTop - 1) : (strapBmm - 2 * cMm - 50) / 2);
        circle('S-REBAR', bx, csY + strapHmm - cMm - 25, 14);
      }
      const nBot = Math.min(strap.botBars, 4);
      for (let k = 0; k < nBot; k++) {
        const bx = csX + cMm + 25 + (nBot > 1 ? (k * (strapBmm - 2 * cMm - 50)) / (nBot - 1) : (strapBmm - 2 * cMm - 50) / 2);
        circle('S-REBAR', bx, csY + cMm + 25, 12);
      }
      dimH(csX, csX + strapBmm, csY, csY - 175, `b=${strap.bStrap}`, 48);
      dimV(csY, csY + strapHmm, csX + strapBmm, csX + strapBmm + 175, `h=${strap.hStrap}`, 48, 'right');
      text('A-TEXT', csX - 50, csY + strapHmm + 100, 56, title);
      text('A-DIM', csX - 75, csY - 300, 44, `บน ${strap.topBars}-${strap.topSize}`);
      text('A-DIM', csX - 75, csY - 375, 44, `ล่าง ${strap.botBars}-${strap.botSize}`);
      text('A-DIM', csX - 75, csY - 450, 44, stirLabel);
    };

    // SECTION A-A (Near Eccentric Support — Dense Stirrups) + SECTION B-B (Midspan)
    const csX_A = adjOx + adjCapL / 2 + 650;
    const csX_B = csX_A + strapBmm + 950;
    const csY = secYBot + 100;
    drawStrapCrossSection(csX_A, csY, 'SECTION A-A (ใกล้ฐานเยื้อง)', `ปลอก ${strap.stirLegs}-${strap.stirSize}@${strap.stirSpace} ซม.`);
    drawStrapCrossSection(csX_B, csY, 'SECTION B-B (กลางช่วงคาน)', `ปลอก ${strap.stirLegs}-${strap.stirSize}@${midStirSpace} ซม.`);
    strapRightEndX = csX_B + strapBmm + 780;
  }

  text('A-TEXT', ox + xMinMm, pyBot - 485, 86, strap ? 'Section 1-1: รูปตัดคานร่วมเชื่อมฐานข้างเคียง (Section A-A & B-B)' : `Section 1-1: รูปตัดขยายฐานราก (${res.meta.footingName})`);
  text('A-DIM', ox + xMinMm, pyBot - 585, 52, 'SCALE  1:1 mm (มาตราส่วนพิมพ์ 1:25)');

  // =========================================================================
  // 2. PLAN VIEW 1: แปลนตำแหน่งเสาเข็มเยื้องศูนย์ & มิติขยายฐาน (+ คานร่วมถ้าเปิด)
  // =========================================================================
  const planRightExtent = strap ? ox + spanMm + Math.max(capLmm / 2, 1100) : ox + xMaxMm + 460;
  line('A-GRID', ox + xMinMm - 420, oyPlan1, planRightExtent, oyPlan1, 'CENTER');
  line('A-GRID', ox, oyPlan1 + yMinMm - 420, ox, oyPlan1 + yMaxMm + 420, 'CENTER');

  // Expanded Concrete Wings Hatching (อ.อดิเทพ p.3 — highlights newly added concrete!)
  const origXMin = -origCapLmm / 2;
  const origXMax = origCapLmm / 2;
  const origYMin = -origCapBmm / 2;
  const origYMax = origCapBmm / 2;
  if (isDetailed && g.capExpanded) {
    if (xMinMm < origXMin - 5) hatchRect(ox + xMinMm, oyPlan1 + yMinMm, origXMin - xMinMm, capBmm, 75, false);
    if (xMaxMm > origXMax + 5) hatchRect(ox + origXMax, oyPlan1 + yMinMm, xMaxMm - origXMax, capBmm, 75, false);
    const midX1 = Math.max(xMinMm, origXMin);
    const midX2 = Math.min(xMaxMm, origXMax);
    if (midX2 > midX1 + 5) {
      if (yMaxMm > origYMax + 5) hatchRect(ox + midX1, oyPlan1 + origYMax, midX2 - midX1, yMaxMm - origYMax, 75, false);
      if (yMinMm < origYMin - 5) hatchRect(ox + midX1, oyPlan1 + yMinMm, midX2 - midX1, origYMin - yMinMm, 75, false);
    }
  }

  // Original Pile Cap (Dashed) & New Enlarged Pile Cap (Solid)
  rect('S-PILE-ORIG', ox + origXMin, oyPlan1 + origYMin, origCapLmm, origCapBmm, 'DASHED');
  rect('S-CONC', ox + xMinMm, oyPlan1 + yMinMm, capLmm, capBmm);

  // Diagonal Pile-Axis Centerline for 2-Pile Footing (อ.อดิเทพ p.3 & p.6!)
  if (g.N === 2) {
    line(
      'A-DIM',
      ox + mm(piles[0].x),
      oyPlan1 + mm(piles[0].y),
      ox + mm(piles[1].x),
      oyPlan1 + mm(piles[1].y),
      'CENTER'
    );
  }

  // Section Cut Arrows (1)-(1) in Detailed Mode (cleanly outside ALL left/right Y dimension tiers!)
  if (isDetailed) {
    const cutL = ox + xMinMm - (g.N >= 2 ? 680 : 520);
    circle('A-DIM', cutL, oyPlan1, 95);
    text('A-TEXT', cutL - 28, oyPlan1 - 38, 76, '1');
    if (!strap) {
      const cutR = ox + xMaxMm + (g.N === 2 ? 720 : 480);
      circle('A-DIM', cutR, oyPlan1, 95);
      text('A-TEXT', cutR - 28, oyPlan1 - 38, 76, '1');
    }
  }

  // Original & Shifted Piles
  for (const p of piles) {
    const px0 = ox + mm(p.x0);
    const py0 = oyPlan1 + mm(p.y0);
    const px = ox + mm(p.x);
    const py = oyPlan1 + mm(p.y);
    drawPileShape('S-PILE-ORIG', px0, py0, 'DASHED', false);
    drawPileShape('S-PILE-ACT', px, py, null, isDetailed);
    if (p.shiftTotal > 0.2) line('A-DIM', px0, py0, px, py);
    // Avoid label collision on 1-pile or narrow shifted 2-pile caps
    if (g.N === 1) {
      text('A-TEXT', ox + xMinMm, oyPlan1 + yMaxMm + 52, 46, `${p.label || 'P1'} (${p.Rserv}t)`);
    } else {
      const topClear = (oyPlan1 + yMaxMm) - (py + pileRmm);
      const botClear = (py - pileRmm) - (oyPlan1 + yMinMm);
      const putMainAbove = topClear >= 72 || topClear >= botClear;
      const mainY = putMainAbove ? py + pileRmm + 22 : py - pileRmm - 56;
      text('A-TEXT', px - 108, mainY, 40, `${p.label || `P${p.id}`} (${p.Rserv}t)`);
      if (p.shiftTotal > 0.2) {
        const subY = putMainAbove ? py - pileRmm - 52 : py - pileRmm - 102;
        if (subY > oyPlan1 + yMinMm + 18) {
          text('A-DIM', px - 122, subY, 34, `dx=${p.dx},dy=${p.dy}`);
        } else if (py + pileRmm + 70 < oyPlan1 + yMaxMm) {
          text('A-DIM', px - 122, py + pileRmm + 22, 34, `dx=${p.dx},dy=${p.dy}`);
        }
      }
    }
  }

  // Column Pedestal + 8 Rebar Dots in Detailed Mode
  rect('S-COL', ox - cxMm / 2, oyPlan1 - cyMm / 2, cxMm, cyMm);
  if (isDetailed) {
    rect('S-REBAR', ox - cxMm / 2 + 38, oyPlan1 - cyMm / 2 + 38, cxMm - 76, cyMm - 76);
    const dxC = cxMm / 2 - 48, dyC = cyMm / 2 - 48;
    for (const [rx, ry] of [[-dxC, -dyC], [0, -dyC], [dxC, -dyC], [dxC, 0], [dxC, dyC], [0, dyC], [-dxC, dyC], [-dxC, 0]]) {
      circle('S-REBAR', ox + rx, oyPlan1 + ry, 12);
    }
  } else {
    line('S-COL', ox - cxMm / 2, oyPlan1 - cyMm / 2, ox + cxMm / 2, oyPlan1 + cyMm / 2);
    line('S-COL', ox - cxMm / 2, oyPlan1 + cyMm / 2, ox + cxMm / 2, oyPlan1 - cyMm / 2);
  }

  // CG Crosshair (coordinates shown cleanly in Plan 1 subtitle so ZERO dim-line overlap!)
  const cgX = ox + mm(ecc.xCG);
  const cgY = oyPlan1 + mm(ecc.yCG);
  circle('A-DIM', cgX, cgY, 40);
  line('A-DIM', cgX - 60, cgY - 60, cgX + 60, cgY + 60);
  line('A-DIM', cgX - 60, cgY + 60, cgX + 60, cgY - 60);

  // =========================================================================
  // PLAN 1 DIMENSIONS (DRMK F1E Δx/Δy, DRMK F2E Stepped X + Left/Right Y!)
  // =========================================================================
  const overallLLbl = capLmm >= 1200 ? `L = ${g.newCapL} ซม. (${(g.newCapL / 100).toFixed(3)} ม.)` : `L = ${g.newCapL} ซม.`;
  dimH(ox + xMinMm, ox + xMaxMm, oyPlan1 + yMinMm, oyPlan1 + yMinMm - 245, overallLLbl, 52);

  if (g.N === 1) {
    // DRMK F1E Style: Explicit Δx top extension + Δy left extension + overall B on right (or left if strap)!
    const extR = xMaxMm - origXMax;
    const extL = origXMin - xMinMm;
    const extT = yMaxMm - origYMax;
    const extB = origYMin - yMinMm;
    if (extR >= 10) dimH(ox + origXMax, ox + xMaxMm, oyPlan1 + yMaxMm, oyPlan1 + yMaxMm + 195, `+${fmtCm(extR)}`, 42);
    if (extL >= 10) dimH(ox + xMinMm, ox + origXMin, oyPlan1 + yMaxMm, oyPlan1 + yMaxMm + 195, `+${fmtCm(extL)}`, 42);
    if (extT >= 10) dimV(oyPlan1 + origYMax, oyPlan1 + yMaxMm, ox + xMinMm, ox + xMinMm - 195, `+${fmtCm(extT)}`, 42, 'left');
    if (extB >= 10) dimV(oyPlan1 + yMinMm, oyPlan1 + origYMin, ox + xMinMm, ox + xMinMm - 195, `+${fmtCm(extB)}`, 42, 'left');
    if (!strap) {
      dimV(oyPlan1 + yMinMm, oyPlan1 + yMaxMm, ox + xMaxMm, ox + xMaxMm + 225, `B = ${g.newCapB} ซม.`, 52, 'right');
    } else {
      dimV(oyPlan1 + yMinMm, oyPlan1 + yMaxMm, ox + xMinMm, ox + xMinMm - 390, `B = ${g.newCapB} ซม.`, 52, 'left');
    }
  } else if (g.N === 2) {
    // DRMK F2E + อ.อดิเทพ Style:
    // 1) Top Stepped X Chain including Column Center 0 -> e.g. 26.0 | 54.6 | 55.5 | 26.0 !
    const sortedByX = [...piles].sort((a, b) => a.x - b.x);
    const pLeft = sortedByX[0];
    const pRight = sortedByX[1];
    const xChain = [xMinMm, mm(pLeft.x)];
    if (mm(pLeft.x) < -110 && mm(pRight.x) > 110) xChain.push(0);
    xChain.push(mm(pRight.x), xMaxMm);
    const cleanX = xChain.sort((a, b) => a - b).filter((v, idx, arr) => idx === 0 || v - arr[idx - 1] >= 85);
    for (let i = 0; i < cleanX.length - 1; i++) {
      dimH(ox + cleanX[i], ox + cleanX[i + 1], oyPlan1 + yMaxMm, oyPlan1 + yMaxMm + 220, fmtCm(cleanX[i + 1] - cleanX[i]), 44);
    }

    // 2) Left Eccentric Y Chain for pLeft (e.g. 33.7 bottom / 26.3 top!)
    const pyLeft = mm(pLeft.y);
    if (pyLeft - yMinMm >= 80 && yMaxMm - pyLeft >= 80) {
      dimV(oyPlan1 + yMinMm, oyPlan1 + pyLeft, ox + xMinMm, ox + xMinMm - 210, fmtCm(pyLeft - yMinMm), 44, 'left');
      dimV(oyPlan1 + pyLeft, oyPlan1 + yMaxMm, ox + xMinMm, ox + xMinMm - 210, fmtCm(yMaxMm - pyLeft), 44, 'left');
    }

    // 3) Right Eccentric Y Chain for pRight (e.g. 27.2 bottom / 32.8 top) + Outer Overall B (DRMK F2E p.2!)
    const pyRight = mm(pRight.y);
    if (!strap) {
      if (pyRight - yMinMm >= 80 && yMaxMm - pyRight >= 80) {
        dimV(oyPlan1 + yMinMm, oyPlan1 + pyRight, ox + xMaxMm, ox + xMaxMm + 210, fmtCm(pyRight - yMinMm), 44, 'right');
        dimV(oyPlan1 + pyRight, oyPlan1 + yMaxMm, ox + xMaxMm, ox + xMaxMm + 210, fmtCm(yMaxMm - pyRight), 44, 'right');
      }
      dimV(oyPlan1 + yMinMm, oyPlan1 + yMaxMm, ox + xMaxMm, ox + xMaxMm + 445, `B = ${g.newCapB} ซม.`, 52, 'right');
    } else {
      // When Strap Beam occupies the right edge, show overall B cleanly on outer left!
      dimV(oyPlan1 + yMinMm, oyPlan1 + yMaxMm, ox + xMinMm, ox + xMinMm - 435, `B = ${g.newCapB} ซม.`, 52, 'left');
    }
  } else {
    // 3+ Piles: Stepped X on top, Stepped Y on left + Outer Overall B
    const rawX = [...new Set([xMinMm, ...piles.map((p) => mm(p.x)), xMaxMm])].sort((a, b) => a - b);
    const cleanX = rawX.filter((v, idx, arr) => idx === 0 || v - arr[idx - 1] >= 110);
    for (let i = 0; i < cleanX.length - 1; i++) {
      dimH(ox + cleanX[i], ox + cleanX[i + 1], oyPlan1 + yMaxMm, oyPlan1 + yMaxMm + 220, fmtCm(cleanX[i + 1] - cleanX[i]), 44);
    }
    const rawY = [...new Set([yMinMm, ...piles.map((p) => mm(p.y)), yMaxMm])].sort((a, b) => a - b);
    const cleanY = rawY.filter((v, idx, arr) => idx === 0 || v - arr[idx - 1] >= 110);
    for (let i = 0; i < cleanY.length - 1; i++) {
      dimV(oyPlan1 + cleanY[i], oyPlan1 + cleanY[i + 1], ox + xMinMm, ox + xMinMm - 210, fmtCm(cleanY[i + 1] - cleanY[i]), 44, 'left');
    }
    dimV(oyPlan1 + yMinMm, oyPlan1 + yMaxMm, ox + xMinMm, ox + xMinMm - 435, `B = ${g.newCapB} ซม.`, 52, 'left');
  }

  // Strap Beam + Adjacent Footing in Plan View when ON
  if (strap) {
    const adjOx = ox + spanMm;
    const strapBmm = mm(strap.bStrap);
    const adjCapL = Math.max(mm(g.capL), 1100);
    const adjCapB = Math.max(mm(g.capB), 700);
    line('A-GRID', adjOx, oyPlan1 - adjCapB / 2 - 380, adjOx, oyPlan1 + adjCapB / 2 + 380, 'CENTER');
    const beamStartX = ox + xMaxMm;
    const beamEndX = adjOx - adjCapL / 2;
    if (beamEndX > beamStartX) {
      rect('S-BEAM', beamStartX, oyPlan1 - strapBmm / 2, beamEndX - beamStartX, strapBmm);
      line('S-REBAR', ox - cxMm / 2 + 50, oyPlan1 - strapBmm / 2 + 45, adjOx + cxMm / 2 - 50, oyPlan1 - strapBmm / 2 + 45, 'DASHED');
      line('S-REBAR', ox - cxMm / 2 + 50, oyPlan1 + strapBmm / 2 - 45, adjOx + cxMm / 2 - 50, oyPlan1 + strapBmm / 2 - 45, 'DASHED');
      text('A-TEXT', (beamStartX + beamEndX) / 2 - 540, oyPlan1 + strapBmm / 2 + 85, 58, `คานร่วม STRAP BEAM ${strap.bStrap}x${strap.hStrap} ซม.`);
      text('A-DIM', (beamStartX + beamEndX) / 2 - 540, oyPlan1 - strapBmm / 2 - 125, 48, `บน ${strap.topBars}-${strap.topSize} / ล่าง ${strap.botBars}-${strap.botSize} / ปลอก ${strap.stirSize}@${strap.stirSpace}`);
    }
    rect('S-CONC', adjOx - adjCapL / 2, oyPlan1 - adjCapB / 2, adjCapL, adjCapB);
    rect('S-COL', adjOx - cxMm / 2, oyPlan1 - cyMm / 2, cxMm, cyMm);
    const adjSpacing = strap.adjN > 1 ? Math.min(adjCapL * 0.56, mm(m.D * 3)) : 0;
    for (let k = 0; k < Math.min(strap.adjN, 4); k++) {
      const pxAdj = strap.adjN === 1 ? adjOx : adjOx + (k % 2 === 0 ? -adjSpacing / 2 : adjSpacing / 2);
      const pyAdj = strap.adjN <= 2 ? oyPlan1 : oyPlan1 + (k < 2 ? adjCapB * 0.25 : -adjCapB * 0.25);
      drawPileShape('S-PILE-ACT', pxAdj, pyAdj, null, isDetailed);
    }
    dimH(adjOx - adjCapL / 2, adjOx + adjCapL / 2, oyPlan1 - adjCapB / 2, oyPlan1 - adjCapB / 2 - 245, `ฐานข้างเคียง (${strap.adjN} ต้น)`, 52);
    dimH(ox, adjOx, oyPlan1 + Math.max(yMaxMm, adjCapB / 2), oyPlan1 + Math.max(yMaxMm, adjCapB / 2) + 460, `ระยะช่วงคานร่วม Lspan = ${strap.spanM.toFixed(2)} ม.`, 64);
  }

  text('A-TEXT', ox + xMinMm, oyPlan1 + yMinMm - 460, 64, strap ? 'Plan 1: แปลนฐานเยื้องศูนย์ + คานร่วม' : 'Plan 1: แปลนตำแหน่งเสาเข็ม & มิติขยายฐาน');
  text('A-DIM', ox + xMinMm, oyPlan1 + yMinMm - 560, 48, `${res.meta.footingName}  |  CG=(${ecc.xCG}, ${ecc.yCG}) ซม.  (SCALE 1:25)`);

  // =========================================================================
  // 3. DETAILED MODE BONUS: แปลนตะแกรงเหล็กเสริมฐานราก (Plan 2 — สไตล์ DVP S-11)
  // =========================================================================
  let topMostY = oyPlan1 + yMaxMm + (strap ? 660 : 500);
  const oxMesh = ox + xMaxMm + 2150 + Math.max(0, -xMinMm);
  if (isDetailed && !strap) {
    const oyMesh = oyPlan1;
    rect('S-CONC', oxMesh + xMinMm, oyMesh + yMinMm, capLmm, capBmm);
    rect('S-COL', oxMesh - cxMm / 2, oyMesh - cyMm / 2, cxMm, cyMm, 'DASHED');

    const meshLeft = oxMesh + xMinMm + coverMm;
    const meshRight = oxMesh + xMaxMm - coverMm;
    const meshBot = oyMesh + yMinMm + coverMm;
    const meshTop = oyMesh + yMaxMm - coverMm;
    const meshW = meshRight - meshLeft;
    const meshH = meshTop - meshBot;

    for (let i = 0; i < rbXCount; i++) {
      const by = meshBot + (rbXCount > 1 ? (i * meshH) / (rbXCount - 1) : meshH / 2);
      line('S-REBAR', meshLeft, by, meshRight, by);
      line('S-REBAR', meshLeft, by, meshLeft + 25, by + 25);
      line('S-REBAR', meshRight, by, meshRight - 25, by + 25);
    }
    for (let j = 0; j < rbYCount; j++) {
      const bx = meshLeft + (rbYCount > 1 ? (j * meshW) / (rbYCount - 1) : meshW / 2);
      line('S-REBAR', bx, meshBot, bx, meshTop);
      line('S-REBAR', bx, meshBot, bx + 25, meshBot + 25);
      line('S-REBAR', bx, meshTop, bx + 25, meshTop - 25);
    }

    dimH(oxMesh + xMinMm, meshLeft, oyMesh + yMaxMm, oyMesh + yMaxMm + 185, '7.5', 40);
    dimH(meshLeft, meshRight, oyMesh + yMaxMm, oyMesh + yMaxMm + 185, fmtCm(meshW), 44);
    dimH(meshRight, oxMesh + xMaxMm, oyMesh + yMaxMm, oyMesh + yMaxMm + 185, '7.5', 40);
    dimH(oxMesh + xMinMm, oxMesh + xMaxMm, oyMesh + yMaxMm, oyMesh + yMaxMm + 395, `${g.newCapL} ซม.`, 52);

    dimV(oyMesh + yMinMm, meshBot, oxMesh + xMinMm, oxMesh + xMinMm - 185, '7.5', 40, 'left');
    dimV(meshBot, meshTop, oxMesh + xMinMm, oxMesh + xMinMm - 185, fmtCm(meshH), 44, 'left');
    dimV(meshTop, oyMesh + yMaxMm, oxMesh + xMinMm, oxMesh + xMinMm - 185, '7.5', 40, 'left');
    dimV(oyMesh + yMinMm, oyMesh + yMaxMm, oxMesh + xMinMm, oxMesh + xMinMm - 395, `${g.newCapB} ซม.`, 52, 'left');

    leader(meshRight - 40, meshTop - 20, oxMesh + xMaxMm + 180, oyMesh + yMaxMm + 40, oxMesh + xMaxMm + 300, [
      `${rbXCount}-${rbXSize}${cageSuffix} @${spX} m. (แกน X)`
    ], 46);
    leader(meshRight - meshW * 0.22, oyMesh, oxMesh + xMaxMm + 180, oyMesh, oxMesh + xMaxMm + 300, [
      `${rbYCount}-${rbYSize}${cageSuffix} @${spY} m. (แกน Y)`
    ], 46);
    leader(meshRight, meshBot + 20, oxMesh + xMaxMm + 180, oyMesh + yMinMm - 110, oxMesh + xMaxMm + 300, [tieBarLabel], 46);

    text('A-TEXT', oxMesh + xMinMm, oyMesh + yMinMm - 460, 64, 'Plan 2: แปลนตะแกรงเหล็กเสริมฐานราก');
    text('A-DIM', oxMesh + xMinMm, oyMesh + yMinMm - 560, 48, `${res.meta.footingName}  (SCALE 1:25)`);
    topMostY = Math.max(topMostY, oyMesh + yMaxMm + 580);
  }

  // =========================================================================
  // 4. CALCULATION SCHEDULE & SHOP-DRAWING TITLE BLOCK (Right Column)
  // =========================================================================
  const schedX = strap
    ? strapRightEndX
    : (isDetailed ? (oxMesh + xMaxMm + 1650) : (ox + xMaxMm + 1550));
  const schedW = 2900;
  const schedTop = topMostY;
  const rows = [
    `โครงการ: ${res.meta.projectName}`,
    `เจ้าของโครงการ: ${res.meta.ownerName}`,
    `ฐานราก: ${res.meta.footingName}  |  วันที่: ${res.meta.calcDate}`,
    `มาตรฐาน: ${res.code.shortLabel}`,
    `วัสดุ: f'c=${m.fc} ksc | fy=${m.fy} ksc | เข็ม ${input.pileLabel || 'S'} (${m.D} ซม., ${m.pileSafe}t)`,
    `ขนาดฐานเดิม -> ขยาย: ${g.capL}x${g.capB} -> ${g.newCapL}x${g.newCapB}x${g.capH} ซม. (d=${g.d} ซม.)`,
    `จุดศูนย์ถ่วง CG: (${ecc.xCG}, ${ecc.yCG}) ซม. | เยื้องสูงสุด ${ecc.maxPileShift} ซม.`,
    `น้ำหนักใช้งาน Pserv=${res.loads.P_serv}t (Wf=${g.Wf}t) | ประลัย Pu=${res.loads.P_u}t`,
    `แรงเข็มสูงสุด Rmax=${res.reactions.Rmax}t <= ${m.pileAllow}t (${res.reactions.pileLoadOk ? 'OK' : 'NG'})`,
    `เหล็กหลัก X: ${rbXCount}-${rbXSize}${cageSuffix} (Mu=${st.MuX} <= φMn=${st.flexX.phiMn} t-m)`,
    `เหล็กแกน Y: ${rbYCount}-${rbYSize}${cageSuffix} (Mu=${st.MuY} <= φMn=${st.flexY.phiMn} t-m)`,
    `เฉือนทางเดียว X: Vu=${st.VuX} <= φVc=${st.phiVcX}t | ทะลุ: Vup=${st.Vup} <= ${st.phiVcp}t`,
    ...(strap
      ? [`คานร่วม ${strap.bStrap}x${strap.hStrap} (Lsup=${strap.LsupportM}m): Recc=${strap.Recc_s}t | Mu=${strap.Mmax_u}<=${strap.strapFlex.phiMn}`]
      : []),
    `สรุปผลตรวจสอบ: ${res.allCapChecksOk ? 'ผ่านเกณฑ์ทั้งหมด (ALL OK)' : 'ต้องปรับปรุงแก้ไข (CHECK NG)'}`,
    `ผู้เขียนแบบ / คำนวณ: ${res.meta.designerName}`
  ];
  const rowH = 165;
  const schedH = (rows.length + 1) * rowH;
  rect('S-CONC', schedX, schedTop - schedH, schedW, schedH);
  line('S-CONC', schedX, schedTop - rowH, schedX + schedW, schedTop - rowH);
  text('A-TEXT', schedX + 70, schedTop - rowH + 45, 70, isDetailed ? 'ตารางรายการคำนวณ & แบบขยายฐานราก' : 'ตารางสรุปรายการคำนวณเสาเข็มเยื้องศูนย์');
  rows.forEach((txt, idx) => {
    const ry = schedTop - (idx + 2) * rowH;
    line('A-DIM', schedX, ry, schedX + schedW, ry);
    text('A-TEXT', schedX + 55, ry + 52, 46, txt);
  });

  // Outer Shop-Drawing Border Frame in Detailed Mode
  if (isDetailed) {
    const fLeft = ox + xMinMm - 1020;
    const fRight = schedX + schedW + 280;
    const fBot = Math.min(pyBot - 740, schedTop - schedH - 280);
    const fTop = topMostY + 340;
    rect('S-CONC', fLeft, fBot, fRight - fLeft, fTop - fBot);
    rect('S-CONC', fLeft - 120, fBot - 120, (fRight - fLeft) + 240, (fTop - fBot) + 240);
  }

  return {
    id: `eccentric-${res.meta.footingName}-${style}`,
    title: `แบบขยายฐานรากเยื้องศูนย์ ${res.meta.footingName} (${isDetailed ? 'S-11 + DRMK Detailed' : 'Standard'})`,
    scale: '1:1',
    units: 'mm',
    layers: CAD_LAYERS,
    entities
  };
}

export function buildEccentricPileDxf(rawInput = {}, version = '2007', style = 'detailed') {
  const job = buildEccentricPileCadJob(rawInput, { style });
  return generateDxf(job, { version });
}

export function buildEccentricPileLsp(rawInput = {}, style = 'detailed') {
  const job = buildEccentricPileCadJob(rawInput, { style });
  return generateAutoLisp(job, { autoExecute: false });
}
