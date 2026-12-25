// ============================================================================
// 1:1 Millimeter AutoCAD Drawing Generator for Eccentric Pile Cap & Strap Beam
// Supports TWO Styles:
//   - 'standard' (โหมดธรรมดา): Clean fast Plan + Section + Schedule
//   - 'detailed' (โหมดสวยงาม สไตล์แบบก่อสร้าง DVP S-11):
//       1) แปลนตำแหน่งเสาเข็ม & มิติขยายฐาน (Stepped dims, section cuts, pile hatch, custom IDs)
//       2) แปลนตะแกรงเหล็กเสริม (Full rebar mesh nX × nY, hooks, @spacing, 1-DB16 รัดรอบ!)
//       3) รูปตัดฐานราก Section 1-1 (ระดับ +0.00, ดินถม, เสาตอม่อ+เหล็กปลอก, จุดตัดเหล็ก,
//          หัวเข็มฝัง 8 ซม. + รอยตัดเข็ม, คอนกรีตหยาบ 1:3:5, ทรายอัดแน่น, เส้นชี้ครบทุกจุด!)
//       4) คานร่วม Strap Beam (แปลนรวม + รูปตัดตามยาว + หน้าตัด A-A เมื่อเปิดใช้งาน)
//       5) กรอบแบบก่อสร้าง + Title Block & ตารางสรุปรายการคำนวณ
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
  { name: 'S-HATCH',     color: 8,  linetype: 'CONTINUOUS' }, // Gray: Earth / Lean / Sand / Pile Hatch
  { name: 'A-GRID',      color: 8,  linetype: 'CENTER' },     // Gray Centerline: Axes & CG
  { name: 'A-DIM',       color: 2,  linetype: 'CONTINUOUS' }, // Yellow: Dimensions & Leaders
  { name: 'A-TEXT',      color: 3,  linetype: 'CONTINUOUS' }  // Green: Thai Annotations & Title Block
];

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

  const dimH = (x1, x2, yRef, yDim, label, txtH = 56) => {
    const dir = yDim >= yRef ? 1 : -1;
    line('A-DIM', x1, yRef + dir * 20, x1, yDim + dir * 42);
    line('A-DIM', x2, yRef + dir * 20, x2, yDim + dir * 42);
    line('A-DIM', x1 - 30, yDim, x2 + 30, yDim);
    const tk = 24;
    line('A-DIM', x1 - tk, yDim - tk, x1 + tk, yDim + tk);
    line('A-DIM', x2 - tk, yDim - tk, x2 + tk, yDim + tk);
    const mid = (x1 + x2) / 2;
    text('A-DIM', mid - Math.max(45, label.length * txtH * 0.27), yDim + 24, txtH, label, 0);
  };

  const dimV = (y1, y2, xRef, xDim, label, txtH = 56) => {
    const dir = xDim >= xRef ? 1 : -1;
    line('A-DIM', xRef + dir * 20, y1, xDim + dir * 42, y1);
    line('A-DIM', xRef + dir * 20, y2, xDim + dir * 42, y2);
    line('A-DIM', xDim, y1 - 30, xDim, y2 + 30);
    const tk = 24;
    line('A-DIM', xDim - tk, y1 - tk, xDim + tk, y1 + tk);
    line('A-DIM', xDim - tk, y2 - tk, xDim + tk, y2 + tk);
    const mid = (y1 + y2) / 2;
    text('A-DIM', xDim - 28, mid - Math.max(40, label.length * txtH * 0.26), txtH, label, 90);
  };

  const leader = (xFrom, yFrom, xElbow, yElbow, xEnd, labelLines, txtH = 50) => {
    pline('A-DIM', [[xFrom, yFrom], [xElbow, yElbow], [xEnd, yElbow]], false);
    circle('A-DIM', xFrom, yFrom, 14);
    const tx = xEnd >= xElbow ? xEnd + 40 : xEnd - Math.max(480, labelLines[0].length * txtH * 0.56);
    labelLines.forEach((str, i) => text('A-TEXT', tx, yElbow - 18 - i * (txtH * 1.65), txtH, str));
  };

  // Diagonal hatch helper inside a rectangle (lean concrete / sand / soil)
  const hatchRect = (x, y, w, h, step = 90, reverse = false) => {
    for (let d = -h; d < w + h; d += step) {
      let x1 = x + d, y1 = y;
      let x2 = x + d + (reverse ? -h : h), y2 = y + h;
      // Clip to [x, x+w]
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

  // Draw pile shape (square or round) + optional S-11 concrete stipple/diagonal cross
  const drawPileShape = (layer, px, py, ltype = null, detailedHatch = false) => {
    if (input.pileShape === 'round') {
      circle(layer, px, py, pileRmm, ltype);
      if (detailedHatch) circle('S-HATCH', px, py, pileRmm * 0.72);
    } else {
      rect(layer, px - pileRmm, py - pileRmm, pileDmm, pileDmm, ltype);
      if (detailedHatch) {
        rect('S-HATCH', px - pileRmm * 0.72, py - pileRmm * 0.72, pileDmm * 0.72, pileDmm * 0.72);
        // Corner diagonal marks inside pile head (classic S-11 pile symbol!)
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          circle('S-HATCH', px + sx * pileRmm * 0.45, py + sy * pileRmm * 0.45, 11);
        }
      }
    }
    line(layer, px - 32, py, px + 32, py);
    line(layer, px, py - 32, px, py + 32);
  };

  // Convert cm -> mm
  const mm = (cm) => cm * 10;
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
  const tieBarLabel = g.N === 1 ? '1-DB12 (รัดรอบ)' : '1-DB16 (รัดรอบ)';

  // Master Layout Coordinates (1:1 mm)
  const ox = Math.max(1700, -xMinMm + 1050);
  const spanMm = strap ? strap.spanM * 1000 : 0;
  const secYBot = 1650;
  const secYTop = secYBot + capHmm;
  const colRise = isDetailed ? 1150 : 850;
  const pileShowLen = 820;
  const embedMm = 80;

  // Place Plan View neatly ABOVE Section View (with extra room if Detailed mode also draws Rebar Mesh Plan!)
  const oyPlan1 = secYTop + colRise + Math.max(capBmm / 2, 700) + 1200;

  // =========================================================================
  // 1. SECTION VIEW (Bottom-Left — S-11 Detailed Style or Clean Standard Style)
  // =========================================================================
  const groundY = secYTop + colRise - 250; // +0.00 ระดับที่กำหนด

  // Ground level line + earth hatch (Detailed S-11 Style!)
  if (isDetailed) {
    const gxL = ox + xMinMm - 620;
    const gxR = strap ? ox + spanMm + Math.max(capLmm / 2, 950) + 450 : ox + xMaxMm + 750;
    line('S-CONC', gxL, groundY, ox - cxMm / 2, groundY);
    line('S-CONC', ox + cxMm / 2, groundY, strap ? ox + spanMm - cxMm / 2 : gxR, groundY);
    if (strap) line('S-CONC', ox + spanMm + cxMm / 2, groundY, gxR, groundY);
    // Earth hatch band below ground line
    hatchRect(gxL, groundY - 120, Math.max(200, (ox - cxMm / 2) - gxL), 120, 110, false);
    hatchRect(ox + cxMm / 2, groundY - 120, Math.min(750, gxR - (ox + cxMm / 2)), 120, 110, false);
    // +0.00 Level Triangle Tag
    const lvX = gxL + 160;
    pline('A-DIM', [[lvX, groundY], [lvX - 45, groundY + 75], [lvX + 45, groundY + 75]], true);
    text('A-TEXT', lvX - 110, groundY + 145, 48, 'ระดับที่กำหนด');
    text('A-DIM', lvX - 60, groundY + 85, 50, '+0.00');
  }

  // Pedestal Column + Longitudinal Steel + Stirrups
  rect('S-COL', ox - cxMm / 2, secYTop, cxMm, colRise);
  // Column break top symbol (zigzag)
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
    // Pedestal stirrups every 150mm
    for (let sy = secYTop + 100; sy < topY - 40; sy += 150) {
      line('S-REBAR', ox - cxMm / 2 + 38, sy, ox + cxMm / 2 - 38, sy);
    }
  }

  // Pile Cap Body (Solid Continuous Polyline)
  rect('S-CONC', ox + xMinMm, secYBot, capLmm, capHmm);

  // Lean Concrete 1:3:5 (50mm) + Compacted Sand (80mm) with Hatching in Detailed mode
  const leanH = 50;
  const sandH = 80;
  rect('S-HATCH', ox + xMinMm - 50, secYBot - leanH, capLmm + 100, leanH);
  rect('S-HATCH', ox + xMinMm - 100, secYBot - leanH - sandH, capLmm + 200, sandH);
  if (isDetailed) {
    hatchRect(ox + xMinMm - 50, secYBot - leanH, capLmm + 100, leanH, 70, false);
    hatchRect(ox + xMinMm - 100, secYBot - leanH - sandH, capLmm + 200, sandH, 70, true);
  }

  // Main Rebar Bottom + Top Hooks + Rebar Cross-Section Dots + Perimeter Tie!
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
    // Rebar cross-section circles along bottom bar (actual count = rbYCount!)
    const dotSpan = capLmm - 2 * coverMm - 70;
    const nDots = Math.min(rbYCount, 14);
    for (let k = 0; k < nDots; k++) {
      const dxPos = ox + xMinMm + coverMm + 35 + (nDots > 1 ? (k * dotSpan) / (nDots - 1) : dotSpan / 2);
      circle('S-REBAR', dxPos, botRebarY + 22, 14);
      if (input.topBottomCage || g.N === 1) {
        circle('S-REBAR', dxPos, topRebarY - 22, 13);
      }
    }
    // Perimeter tie bar dots on left & right inner faces (1-DB16 รัดรอบ)
    const midCapY = (botRebarY + topRebarY) / 2;
    circle('S-REBAR', ox + xMinMm + coverMm + 22, midCapY, 13);
    circle('S-REBAR', ox + xMaxMm - coverMm - 22, midCapY, 13);
    line('S-REBAR', ox + xMinMm + coverMm, midCapY, ox + xMaxMm - coverMm, midCapY, 'DASHED');
  }

  // Column dowels bent cleanly into footing
  pline('S-REBAR', [[ox - cxMm / 2 + 42, secYTop + colRise - 20], [ox - cxMm / 2 + 42, botRebarY + 42], [ox - cxMm / 2 - 200, botRebarY + 42]], false);
  pline('S-REBAR', [[ox + cxMm / 2 - 42, secYTop + colRise - 20], [ox + cxMm / 2 - 42, botRebarY + 42], [ox + cxMm / 2 + 200, botRebarY + 42]], false);

  // Shifted Piles Projected onto X-Section (embedded 80mm into footing + zigzag break bottom!)
  for (const p of piles) {
    const px = ox + mm(p.x);
    const pyBot = secYBot - pileShowLen;
    pline('S-PILE-ACT', [
      [px - pileRmm, pyBot],
      [px - pileRmm, secYBot + embedMm],
      [px + pileRmm, secYBot + embedMm],
      [px + pileRmm, pyBot]
    ], false);
    if (isDetailed) {
      // Zigzag concrete break line at bottom of pile
      pline('S-PILE-ACT', [
        [px - pileRmm - 30, pyBot],
        [px - 28, pyBot],
        [px - 10, pyBot + 45],
        [px + 10, pyBot - 45],
        [px + 28, pyBot],
        [px + pileRmm + 30, pyBot]
      ], false);
      // Pile head starter bars into cap
      line('S-REBAR', px - pileRmm * 0.45, secYBot - 150, px - pileRmm * 0.45, secYBot + embedMm + 220);
      line('S-REBAR', px + pileRmm * 0.45, secYBot - 150, px + pileRmm * 0.45, secYBot + embedMm + 220);
    } else {
      line('S-PILE-ACT', px - pileRmm, pyBot, px + pileRmm, pyBot);
    }
    text('A-TEXT', px - 70, pyBot - 105, 50, p.label || `P${p.id}`);
  }

  // Left Multi-Tier Dimensions on Section View (matching S-11!)
  dimV(secYBot, secYTop, ox + xMinMm, ox + xMinMm - 240, `${(g.capH / 100).toFixed(3)}`, 54);
  dimV(botRebarY, secYTop, ox + xMinMm, ox + xMinMm - 460, `d=${(g.d / 100).toFixed(2)}`, 50);
  if (isDetailed) {
    dimV(secYBot - leanH, secYBot, ox + xMinMm - 50, ox + xMinMm - 240, '0.050', 44);
    dimV(secYBot - leanH - sandH, secYBot - leanH, ox + xMinMm - 100, ox + xMinMm - 240, '0.080', 44);
    dimV(secYBot, groundY, ox + xMinMm, ox + xMinMm - 690, `${((groundY - secYBot) / 1000).toFixed(2)} ม.`, 52);
  }

  // Section Callout Leaders (placed cleanly away from Strap Beam if Strap Beam is ON!)
  if (!strap) {
    const ldX = ox + xMaxMm + 240;
    const ldEnd = ox + xMaxMm + 420;
    if (isDetailed) {
      leader(ox + xMaxMm - coverMm, (botRebarY + topRebarY) / 2, ldX, secYTop + 260, ldEnd, [tieBarLabel], 50);
      leader(ox + xMaxMm - coverMm - 40, botRebarY, ldX, secYTop - 20, ldEnd, [`${rbXCount}-${rbXSize} @${spX} m. (แกน X)`], 50);
      leader(ox + xMaxMm - coverMm - 80, botRebarY + 25, ldX, secYBot + 170, ldEnd, [`${rbYCount}-${rbYSize} @${spY} m. (แกน Y)`], 50);
      leader(ox + xMaxMm + 20, secYBot - leanH / 2, ldX, secYBot - 70, ldEnd, ['คอนกรีตหยาบ 1:3:5 หนา 0.05 ม.'], 48);
      leader(ox + xMaxMm + 40, secYBot - leanH - sandH / 2, ldX, secYBot - 220, ldEnd, ['ทรายหยาบราดน้ำอัดแน่น หนา 0.08 ม.'], 48);
      leader(ox + mm(piles[piles.length - 1].x) + pileRmm, secYBot - 420, ldX, secYBot - 420, ldEnd, [
        `เสาเข็มคอนกรีตอัดแรง จำนวน ${g.N} ต้น`,
        `${input.pileShape === 'round' ? 'Ø' : '□'}${(m.D / 100).toFixed(2)}x${(m.D / 100).toFixed(2)} ม. (${m.pileSafe} ตัน/ต้น)`
      ], 48);
    } else {
      text('A-TEXT', ox + xMaxMm + 120, secYBot + 60, 52, 'คอนกรีตหยาบ 5 ซม. + ทรายอัดแน่น 8 ซม.');
      text('A-TEXT', ox + xMaxMm + 120, secYTop - 90, 54, `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. (${m.pileSafe} ตัน/ต้น)`);
    }
  } else {
    // Strap Beam Longitudinal Section + Adjacent Footing + Cross-Section A-A
    const adjOx = ox + spanMm;
    const strapHmm = mm(strap.hStrap);
    const strapBmm = mm(strap.bStrap);
    const adjCapL = Math.max(mm(g.capL), 1100);
    const beamStartX = ox + xMaxMm;
    const beamEndX = adjOx - adjCapL / 2;
    const beamYBot = secYTop - strapHmm;

    if (beamEndX > beamStartX) {
      rect('S-BEAM', beamStartX, beamYBot, beamEndX - beamStartX, strapHmm);
      line('S-REBAR', ox - cxMm / 2 + 50, secYTop - mm(strap.coverStrap), adjOx + cxMm / 2 - 50, secYTop - mm(strap.coverStrap));
      line('S-REBAR', ox - cxMm / 2 + 50, beamYBot + mm(strap.coverStrap), adjOx + cxMm / 2 - 50, beamYBot + mm(strap.coverStrap));
      const stStep = Math.max(mm(strap.stirSpace), 150);
      for (let sx = beamStartX + 120; sx < beamEndX - 80; sx += stStep) {
        line('S-REBAR', sx, beamYBot + mm(strap.coverStrap), sx, secYTop - mm(strap.coverStrap));
      }
      text('A-TEXT', (beamStartX + beamEndX) / 2 - 580, secYTop + 140, 62, `คานร่วม STRAP BEAM ${strap.bStrap}x${strap.hStrap} ซม. (d=${strap.dStrap} ซม.)`);
      text('A-DIM', (beamStartX + beamEndX) / 2 - 580, secYTop + 50, 52, `Mu=${strap.Mmax_u} t-m (φMn=${strap.strapFlex.phiMn}) | Vu=${strap.Vspan_u}t (φVn=${strap.phiVn_strap})`);
    }
    text('A-TEXT', ox + xMaxMm + 260, secYBot - 240, 50, `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. (${m.pileSafe} ตัน/ต้น)`);
    text('A-DIM', ox + xMaxMm + 260, secYBot - 350, 48, 'คอนกรีตหยาบ 1:3:5 (0.05 ม.) + ทรายหยาบราดน้ำอัดแน่น (0.08 ม.)');

    // Adjacent Cap + Column + Piles
    rect('S-COL', adjOx - cxMm / 2, secYTop, cxMm, colRise);
    rect('S-CONC', adjOx - adjCapL / 2, secYBot, adjCapL, capHmm);
    rect('S-PILE-ACT', adjOx - adjCapL * 0.28 - pileRmm, secYBot - pileShowLen, pileDmm, pileShowLen + embedMm);
    rect('S-PILE-ACT', adjOx + adjCapL * 0.28 - pileRmm, secYBot - pileShowLen, pileDmm, pileShowLen + embedMm);
    text('A-TEXT', adjOx - 360, secYBot - pileShowLen - 110, 54, `Radj=${strap.Radj_s}t (${strap.rPileAdjAfter}t/ต้น)`);
    text('A-TEXT', ox - 360, secYBot - pileShowLen - 190, 54, `Recc=${strap.Recc_s}t (${strap.rPileEccAfter}t/ต้น)`);

    // Strap Beam Cross-Section A-A right beside adjacent cap
    const csX = adjOx + adjCapL / 2 + 650;
    const csY = secYBot + 100;
    rect('S-BEAM', csX, csY, strapBmm, strapHmm);
    rect('S-REBAR', csX + mm(strap.coverStrap), csY + mm(strap.coverStrap), strapBmm - 2 * mm(strap.coverStrap), strapHmm - 2 * mm(strap.coverStrap));
    for (let k = 0; k < Math.min(strap.topBars, 6); k++) {
      const bx = csX + mm(strap.coverStrap) + 25 + (k * (strapBmm - 2 * mm(strap.coverStrap) - 50)) / Math.max(1, Math.min(strap.topBars, 6) - 1);
      circle('S-REBAR', bx, csY + strapHmm - mm(strap.coverStrap) - 25, 14);
    }
    for (let k = 0; k < Math.min(strap.botBars, 4); k++) {
      const bx = csX + mm(strap.coverStrap) + 25 + (k * (strapBmm - 2 * mm(strap.coverStrap) - 50)) / Math.max(1, Math.min(strap.botBars, 4) - 1);
      circle('S-REBAR', bx, csY + mm(strap.coverStrap) + 25, 12);
    }
    dimH(csX, csX + strapBmm, csY, csY - 180, `b=${strap.bStrap}`, 50);
    dimV(csY, csY + strapHmm, csX + strapBmm, csX + strapBmm + 180, `h=${strap.hStrap}`, 50);
    text('A-TEXT', csX - 60, csY + strapHmm + 105, 58, 'หน้าตัดคานร่วม A-A');
    text('A-DIM', csX - 80, csY - 300, 46, `บน ${strap.topBars}-${strap.topSize}`);
    text('A-DIM', csX - 80, csY - 375, 46, `ล่าง ${strap.botBars}-${strap.botSize}`);
    text('A-DIM', csX - 80, csY - 450, 46, `ปลอก ${strap.stirSize}@${strap.stirSpace}`);
  }

  text('A-TEXT', ox + xMinMm, secYBot - pileShowLen - 330, 92, strap ? 'Section 1-1: รูปตัดคานร่วมเชื่อมฐานข้างเคียง' : `Section 1-1: รูปตัดขยายฐานราก (${res.meta.footingName})`);
  text('A-DIM', ox + xMinMm, secYBot - pileShowLen - 430, 56, 'SCALE  1:1 mm (มาตราส่วนพิมพ์ 1:25)');

  // =========================================================================
  // 2. PLAN VIEW 1: แปลนตำแหน่งเสาเข็มเยื้องศูนย์ & มิติขยายฐาน (+ คานร่วมถ้าเปิด)
  // =========================================================================
  const planRightExtent = strap ? ox + spanMm + Math.max(capLmm / 2, 1100) : ox + xMaxMm + 420;
  line('A-GRID', ox + xMinMm - 380, oyPlan1, planRightExtent, oyPlan1, 'CENTER');
  line('A-GRID', ox, oyPlan1 + yMinMm - 380, ox, oyPlan1 + yMaxMm + 380, 'CENTER');

  // Original Pile Cap (Dashed) & New Enlarged Pile Cap (Solid)
  rect('S-PILE-ORIG', ox - mm(g.capL / 2), oyPlan1 - mm(g.capB / 2), mm(g.capL), mm(g.capB), 'DASHED');
  rect('S-CONC', ox + xMinMm, oyPlan1 + yMinMm, capLmm, capBmm);

  // Section Cut Arrows (1)-(1) in Detailed Mode (cleanly outside the B dimension line!)
  if (isDetailed) {
    const cutL = ox + xMinMm - 510;
    const cutR = ox + xMaxMm + 320;
    circle('A-DIM', cutL, oyPlan1, 105);
    text('A-TEXT', cutL - 30, oyPlan1 - 42, 82, '1');
    circle('A-DIM', cutR, oyPlan1, 105);
    text('A-TEXT', cutR - 30, oyPlan1 - 42, 82, '1');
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
    // Avoid label collision when 1 pile sits near center pedestal
    const lblY = g.N === 1 ? oyPlan1 + yMaxMm + 55 : py + pileRmm + 35;
    const lblX = g.N === 1 ? ox + xMinMm : px - 125;
    text('A-TEXT', lblX, lblY, 50, `${p.label || `P${p.id}`} (${p.Rserv}t)`);
    if (p.shiftTotal > 0.2 && g.N > 1) {
      text('A-DIM', px - 145, py - pileRmm - 68, 42, `dx=${p.dx},dy=${p.dy}`);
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

  // CG Crosshair (placed cleanly above cap so ZERO overlap with pedestal!)
  const cgX = ox + mm(ecc.xCG);
  const cgY = oyPlan1 + mm(ecc.yCG);
  circle('A-DIM', cgX, cgY, 42);
  line('A-DIM', cgX - 65, cgY - 65, cgX + 65, cgY + 65);
  line('A-DIM', cgX - 65, cgY + 65, cgX + 65, cgY - 65);
  text('A-DIM', ox + xMaxMm - 420, oyPlan1 + yMaxMm + 55, 46, `CG(${ecc.xCG},${ecc.yCG})`);

  // Plan Dimensions (Overall + Stepped pile chain in Detailed Mode!)
  dimH(ox + xMinMm, ox + xMaxMm, oyPlan1 + yMinMm, oyPlan1 + yMinMm - 260, `L = ${(g.newCapL / 100).toFixed(3)} ม.`, 56);
  dimV(oyPlan1 + yMinMm, oyPlan1 + yMaxMm, ox + xMinMm, ox + xMinMm - 260, `B = ${(g.newCapB / 100).toFixed(3)} ม.`, 56);
  if (isDetailed && piles.length >= 2) {
    const sortedX = [...new Set([xMinMm, ...piles.map((p) => mm(p.x)), xMaxMm])].sort((a, b) => a - b);
    for (let i = 0; i < sortedX.length - 1; i++) {
      if (sortedX[i + 1] - sortedX[i] >= 120) {
        dimH(ox + sortedX[i], ox + sortedX[i + 1], oyPlan1 + yMaxMm, oyPlan1 + yMaxMm + 210, `${((sortedX[i + 1] - sortedX[i]) / 1000).toFixed(3)}`, 44);
      }
    }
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
      text('A-TEXT', (beamStartX + beamEndX) / 2 - 520, oyPlan1 + strapBmm / 2 + 80, 62, `คานร่วม STRAP BEAM ${strap.bStrap}x${strap.hStrap} ซม.`);
      text('A-DIM', (beamStartX + beamEndX) / 2 - 500, oyPlan1 - strapBmm / 2 - 120, 50, `บน ${strap.topBars}-${strap.topSize} / ล่าง ${strap.botBars}-${strap.botSize} / ปลอก ${strap.stirSize}@${strap.stirSpace}`);
    }
    rect('S-CONC', adjOx - adjCapL / 2, oyPlan1 - adjCapB / 2, adjCapL, adjCapB);
    rect('S-COL', adjOx - cxMm / 2, oyPlan1 - cyMm / 2, cxMm, cyMm);
    const adjSpacing = strap.adjN > 1 ? Math.min(adjCapL * 0.56, mm(m.D * 3)) : 0;
    for (let k = 0; k < Math.min(strap.adjN, 4); k++) {
      const pxAdj = strap.adjN === 1 ? adjOx : adjOx + (k % 2 === 0 ? -adjSpacing / 2 : adjSpacing / 2);
      const pyAdj = strap.adjN <= 2 ? oyPlan1 : oyPlan1 + (k < 2 ? adjCapB * 0.25 : -adjCapB * 0.25);
      drawPileShape('S-PILE-ACT', pxAdj, pyAdj, null, isDetailed);
    }
    dimH(adjOx - adjCapL / 2, adjOx + adjCapL / 2, oyPlan1 - adjCapB / 2, oyPlan1 - adjCapB / 2 - 260, `ฐานข้างเคียง (${strap.adjN} ต้น)`, 54);
    dimH(ox, adjOx, oyPlan1 + Math.max(yMaxMm, adjCapB / 2), oyPlan1 + Math.max(yMaxMm, adjCapB / 2) + 420, `ระยะช่วงคานร่วม Lspan = ${strap.spanM.toFixed(2)} ม.`, 68);
  }

  text('A-TEXT', ox + xMinMm, oyPlan1 + yMinMm - 460, 66, strap ? `Plan 1: แปลนฐานเยื้อง + คานร่วม` : `Plan 1: แปลนตำแหน่งเสาเข็ม & มิติฐาน`);
  text('A-DIM', ox + xMinMm, oyPlan1 + yMinMm - 565, 50, `${res.meta.footingName}  (SCALE 1:25)`);

  // =========================================================================
  // 3. DETAILED MODE BONUS: แปลนตะแกรงเหล็กเสริมฐานราก (Rebar Mesh Plan — สไตล์ DVP S-11!)
  // =========================================================================
  let topMostY = oyPlan1 + yMaxMm + (strap ? 620 : 480);
  if (isDetailed && !strap) {
    const oxMesh = ox + xMaxMm + 1850 + Math.max(0, -xMinMm);
    const oyMesh = oyPlan1;
    // Footing Concrete Outline
    rect('S-CONC', oxMesh + xMinMm, oyMesh + yMinMm, capLmm, capBmm);
    // Column Pedestal Outline (Dashed)
    rect('S-COL', oxMesh - cxMm / 2, oyMesh - cyMm / 2, cxMm, cyMm, 'DASHED');

    // FULL REBAR MESH: ALL horizontal bars (X-direction) & ALL vertical bars (Y-direction)!
    const meshLeft = oxMesh + xMinMm + coverMm;
    const meshRight = oxMesh + xMaxMm - coverMm;
    const meshBot = oyMesh + yMinMm + coverMm;
    const meshTop = oyMesh + yMaxMm - coverMm;
    const meshW = meshRight - meshLeft;
    const meshH = meshTop - meshBot;

    for (let i = 0; i < rbXCount; i++) {
      const by = meshBot + (rbXCount > 1 ? (i * meshH) / (rbXCount - 1) : meshH / 2);
      line('S-REBAR', meshLeft, by, meshRight, by);
      // 90° L-hook ticks at both ends
      line('S-REBAR', meshLeft, by, meshLeft + 25, by + 25);
      line('S-REBAR', meshRight, by, meshRight - 25, by + 25);
    }
    for (let j = 0; j < rbYCount; j++) {
      const bx = meshLeft + (rbYCount > 1 ? (j * meshW) / (rbYCount - 1) : meshW / 2);
      line('S-REBAR', bx, meshBot, bx, meshTop);
      line('S-REBAR', bx, meshBot, bx + 25, meshBot + 25);
      line('S-REBAR', bx, meshTop, bx + 25, meshTop - 25);
    }

    // Stepped Cover-Mesh-Cover Dimensions (exact S-11 style: 0.075 | mesh | 0.075!)
    dimH(oxMesh + xMinMm, meshLeft, oyMesh + yMaxMm, oyMesh + yMaxMm + 180, '0.075', 42);
    dimH(meshLeft, meshRight, oyMesh + yMaxMm, oyMesh + yMaxMm + 180, `${(meshW / 1000).toFixed(3)}`, 46);
    dimH(meshRight, oxMesh + xMaxMm, oyMesh + yMaxMm, oyMesh + yMaxMm + 180, '0.075', 42);
    dimH(oxMesh + xMinMm, oxMesh + xMaxMm, oyMesh + yMaxMm, oyMesh + yMaxMm + 390, `${(capLmm / 1000).toFixed(3)}`, 54);

    dimV(oyMesh + yMinMm, meshBot, oxMesh + xMinMm, oxMesh + xMinMm - 180, '0.075', 42);
    dimV(meshBot, meshTop, oxMesh + xMinMm, oxMesh + xMinMm - 180, `${(meshH / 1000).toFixed(3)}`, 46);
    dimV(meshTop, oyMesh + yMaxMm, oxMesh + xMinMm, oxMesh + xMinMm - 180, '0.075', 42);
    dimV(oyMesh + yMinMm, oyMesh + yMaxMm, oxMesh + xMinMm, oxMesh + xMinMm - 390, `${(capBmm / 1000).toFixed(3)}`, 54);

    // Rebar Mesh Callout Leaders (3 cleanly separated vertical levels!)
    leader(meshRight - 40, meshTop - 20, oxMesh + xMaxMm + 180, oyMesh + yMaxMm + 40, oxMesh + xMaxMm + 300, [
      `${rbXCount}-${rbXSize} @${spX} m. (เหล็กหลัก X)`
    ], 46);
    leader(meshRight - meshW * 0.22, oyMesh, oxMesh + xMaxMm + 180, oyMesh, oxMesh + xMaxMm + 300, [
      `${rbYCount}-${rbYSize} @${spY} m. (เหล็กแกน Y)`
    ], 46);
    leader(meshRight, meshBot + 20, oxMesh + xMaxMm + 180, oyMesh + yMinMm - 110, oxMesh + xMaxMm + 300, [tieBarLabel], 46);

    text('A-TEXT', oxMesh + xMinMm, oyMesh + yMinMm - 460, 66, 'Plan 2: แปลนตะแกรงเหล็กเสริมฐานราก');
    text('A-DIM', oxMesh + xMinMm, oyMesh + yMinMm - 565, 50, `${res.meta.footingName}  (SCALE 1:25)`);
    topMostY = Math.max(topMostY, oyMesh + yMaxMm + 580);
  }

  // =========================================================================
  // 4. CALCULATION SCHEDULE & SHOP-DRAWING TITLE BLOCK (Right Column!)
  // =========================================================================
  const schedX = strap
    ? (ox + spanMm + Math.max(mm(g.capL), 1100) / 2 + 1500)
    : (isDetailed ? (ox + xMaxMm + 1850 + Math.max(0, -xMinMm) + xMaxMm + 1550) : (ox + xMaxMm + 1550));
  const schedW = 2800;
  const schedTop = topMostY;
  const rows = [
    `โครงการ: ${res.meta.projectName}`,
    `เจ้าของโครงการ: ${res.meta.ownerName}`,
    `ฐานราก: ${res.meta.footingName}  |  วันที่: ${res.meta.calcDate}`,
    `มาตรฐาน: ${res.code.shortLabel}`,
    `วัสดุ: f'c=${m.fc} ksc | fy=${m.fy} ksc | เข็ม ${input.pileLabel || 'S'} (${m.D} ซม., ${m.pileSafe}t)`,
    `ขนาดฐานขยาย: ${g.newCapL} x ${g.newCapB} x ${g.capH} ซม. (d=${g.d} ซม.)`,
    `จุดศูนย์ถ่วง CG: (${ecc.xCG}, ${ecc.yCG}) ซม. | เยื้องสูงสุด ${ecc.maxPileShift} ซม.`,
    `น้ำหนักใช้งาน Pserv=${res.loads.P_serv}t | ประลัย Pu=${res.loads.P_u}t`,
    `แรงเข็มสูงสุด Rmax=${res.reactions.Rmax}t <= ${m.pileAllow}t (${res.reactions.pileLoadOk ? 'OK' : 'NG'})`,
    `เหล็กหลัก X: ${rbXCount}-${rbXSize} @${spX}m (Mu=${st.MuX} <= φMn=${st.flexX.phiMn} t-m)`,
    `เหล็กแกน Y: ${rbYCount}-${rbYSize} @${spY}m (Mu=${st.MuY} <= φMn=${st.flexY.phiMn} t-m)`,
    `เฉือนทางเดียว X: Vu=${st.VuX} <= φVc=${st.phiVcX}t | ทะลุ: Vup=${st.Vup} <= ${st.phiVcp}t`,
    `สรุปผลตรวจสอบ: ${res.allCapChecksOk ? 'ผ่านเกณฑ์ทั้งหมด (ALL OK)' : 'ต้องปรับปรุงแก้ไข (CHECK NG)'}`,
    `ผู้เขียนแบบ / คำนวณ: ${res.meta.designerName}`
  ];
  const rowH = 165;
  const schedH = (rows.length + 1) * rowH;
  rect('S-CONC', schedX, schedTop - schedH, schedW, schedH);
  line('S-CONC', schedX, schedTop - rowH, schedX + schedW, schedTop - rowH);
  text('A-TEXT', schedX + 70, schedTop - rowH + 45, 72, isDetailed ? 'ตารางรายการคำนวณ & แบบขยายฐานราก' : 'ตารางสรุปรายการคำนวณเสาเข็มเยื้องศูนย์');
  rows.forEach((txt, idx) => {
    const ry = schedTop - (idx + 2) * rowH;
    line('A-DIM', schedX, ry, schedX + schedW, ry);
    text('A-TEXT', schedX + 55, ry + 52, 48, txt);
  });

  // Outer Shop-Drawing Border Frame in Detailed Mode!
  if (isDetailed) {
    const fLeft = ox + xMinMm - 950;
    const fRight = schedX + schedW + 280;
    const fBot = Math.min(secYBot - pileShowLen - 620, schedTop - schedH - 280);
    const fTop = topMostY + 320;
    rect('S-CONC', fLeft, fBot, fRight - fLeft, fTop - fBot);
    rect('S-CONC', fLeft - 120, fBot - 120, (fRight - fLeft) + 240, (fTop - fBot) + 240);
  }

  return {
    id: `eccentric-${res.meta.footingName}-${style}`,
    title: `แบบขยายฐานรากเยื้องศูนย์ ${res.meta.footingName} (${isDetailed ? 'S-11 Detailed' : 'Standard'})`,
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
