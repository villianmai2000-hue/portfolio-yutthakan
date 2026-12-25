// ============================================================================
// 1:1 Millimeter AutoCAD Drawing Generator for Eccentric Pile Cap & Strap Beam
// Outputs:
//  - Enlarged Pile Cap Plan View (with Original vs Actual Shifted Piles, CG, Rebar,
//    AND Full Strap Beam + Adjacent Footing in Plan View when Strap Beam is ON!)
//  - Footing Cross-Section View (Pedestal, H, d, Rebar Hooks, Pile Embedment, Lean/Sand)
//  - Strap Beam Longitudinal Section + Cross-Section A-A (when Strap Beam is ON)
//  - Complete Engineering Summary Schedule right inside the CAD sheet
// Supports ALL AutoCAD DXF versions: R12, 2007, 2010, 2013, 2018-2022 + AutoLISP (.lsp)
// ============================================================================

import { calculateEccentricPile } from '../src/utils/eccentricPileEngine.js';
import { generateDxf, generateAutoLisp } from './cadAiEngine.js';

const CAD_LAYERS = [
  { name: 'S-CONC',      color: 7,  linetype: 'CONTINUOUS' }, // White: New Concrete Outline
  { name: 'S-COL',       color: 6,  linetype: 'CONTINUOUS' }, // Magenta: Column Pedestal
  { name: 'S-BEAM',      color: 30, linetype: 'CONTINUOUS' }, // Orange: Strap Beam
  { name: 'S-PILE-ACT',  color: 4,  linetype: 'CONTINUOUS' }, // Cyan: Actual Shifted Piles
  { name: 'S-PILE-ORIG', color: 8,  linetype: 'DASHED' },     // Gray Dashed: Original Design Piles & Cap
  { name: 'S-REBAR',     color: 1,  linetype: 'CONTINUOUS' }, // Red: Reinforcement Bars
  { name: 'A-GRID',      color: 8,  linetype: 'CENTER' },     // Gray Centerline: Axes & CG
  { name: 'A-DIM',       color: 2,  linetype: 'CONTINUOUS' }, // Yellow: Dimensions & Leaders
  { name: 'A-TEXT',      color: 3,  linetype: 'CONTINUOUS' }  // Green: Thai Annotations & Schedule
];

export function buildEccentricPileCadJob(rawInput = {}) {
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

  const dimH = (x1, x2, yRef, yDim, label, txtH = 65) => {
    const dir = yDim >= yRef ? 1 : -1;
    line('A-DIM', x1, yRef + dir * 25, x1, yDim + dir * 45);
    line('A-DIM', x2, yRef + dir * 25, x2, yDim + dir * 45);
    line('A-DIM', x1 - 35, yDim, x2 + 35, yDim);
    const tk = 28;
    line('A-DIM', x1 - tk, yDim - tk, x1 + tk, yDim + tk);
    line('A-DIM', x2 - tk, yDim - tk, x2 + tk, yDim + tk);
    const mid = (x1 + x2) / 2;
    text('A-DIM', mid - Math.max(60, label.length * txtH * 0.28), yDim + 30, txtH, label, 0);
  };

  const dimV = (y1, y2, xRef, xDim, label, txtH = 65) => {
    const dir = xDim >= xRef ? 1 : -1;
    line('A-DIM', xRef + dir * 25, y1, xDim + dir * 45, y1);
    line('A-DIM', xRef + dir * 25, y2, xDim + dir * 45, y2);
    line('A-DIM', xDim, y1 - 35, xDim, y2 + 35);
    const tk = 28;
    line('A-DIM', xDim - tk, y1 - tk, xDim + tk, y1 + tk);
    line('A-DIM', xDim - tk, y2 - tk, xDim + tk, y2 + tk);
    const mid = (y1 + y2) / 2;
    text('A-DIM', xDim - 32, mid - Math.max(50, label.length * txtH * 0.26), txtH, label, 90);
  };

  // Convert cm -> mm (1:1 millimeter CAD coordinates)
  const mm = (cm) => cm * 10;

  // =========================================================================
  // 1. PLAN VIEW (Top-Left, centered at eccentric column origin (ox, oy))
  //    If Strap Beam is enabled, draws FULL Plan: Eccentric Cap + Strap Beam + Adjacent Cap!
  // =========================================================================
  const capLmm = mm(g.newCapL);
  const capBmm = mm(g.newCapB);
  const xMinMm = mm(g.xMinReq);
  const xMaxMm = mm(g.xMaxReq);
  const yMinMm = mm(g.yMinReq);
  const yMaxMm = mm(g.yMaxReq);
  const cxMm = mm(g.cx);
  const cyMm = mm(g.cy);
  const pileDmm = mm(m.D);
  const pileRmm = pileDmm / 2;

  const ox = Math.max(1800, -xMinMm + 900);
  const oy = Math.max(3800, capBmm / 2 + 3200);

  // Centerlines through Eccentric Column (0,0)
  const spanMm = strap ? strap.spanM * 1000 : 0;
  const planRightExtent = strap ? ox + spanMm + Math.max(capLmm / 2, 1100) : ox + xMaxMm + 450;
  line('A-GRID', ox + xMinMm - 420, oy, planRightExtent, oy, 'CENTER');
  line('A-GRID', ox, oy + yMinMm - 420, ox, oy + yMaxMm + 420, 'CENTER');

  // Original Pile Cap (Dashed Gray)
  rect('S-PILE-ORIG', ox - mm(g.capL / 2), oy - mm(g.capB / 2), mm(g.capL), mm(g.capB), 'DASHED');

  // Enlarged New Pile Cap (Solid Continuous Polyline)
  rect('S-CONC', ox + xMinMm, oy + yMinMm, capLmm, capBmm);

  // Main Rebar representation inside Plan View (offset 75mm inside edges)
  const rbPad = 75;
  line('S-REBAR', ox + xMinMm + rbPad, oy + yMinMm + rbPad + 40, ox + xMaxMm - rbPad, oy + yMinMm + rbPad + 40);
  line('S-REBAR', ox + xMinMm + rbPad + 40, oy + yMinMm + rbPad, ox + xMinMm + rbPad + 40, oy + yMaxMm - rbPad);

  // Draw Original Piles (Dashed) & Actual Shifted Piles (Cyan) + Shift Lines
  const drawPileShape = (layer, px, py, ltype = null) => {
    if (input.pileShape === 'round') {
      circle(layer, px, py, pileRmm, ltype);
    } else {
      rect(layer, px - pileRmm, py - pileRmm, pileDmm, pileDmm, ltype);
    }
    // Crosshair at pile center
    line(layer, px - 35, py, px + 35, py);
    line(layer, px, py - 35, px, py + 35);
  };

  for (const p of piles) {
    const px0 = ox + mm(p.x0);
    const py0 = oy + mm(p.y0);
    const px = ox + mm(p.x);
    const py = oy + mm(p.y);
    drawPileShape('S-PILE-ORIG', px0, py0, 'DASHED');
    drawPileShape('S-PILE-ACT', px, py);
    if (p.shiftTotal > 0.2) {
      line('A-DIM', px0, py0, px, py);
    }
    text('A-TEXT', px - 130, py + pileRmm + 35, 55, `P${p.id} (${p.Rserv}t)`);
    if (p.shiftTotal > 0.2) {
      text('A-DIM', px - 160, py - pileRmm - 75, 45, `dx=${p.dx},dy=${p.dy}`);
    }
  }

  // Column Pedestal at (ox, oy)
  rect('S-COL', ox - cxMm / 2, oy - cyMm / 2, cxMm, cyMm);
  line('S-COL', ox - cxMm / 2, oy - cyMm / 2, ox + cxMm / 2, oy + cyMm / 2);
  line('S-COL', ox - cxMm / 2, oy + cyMm / 2, ox + cxMm / 2, oy - cyMm / 2);

  // CG Crosshair
  const cgX = ox + mm(ecc.xCG);
  const cgY = oy + mm(ecc.yCG);
  circle('A-DIM', cgX, cgY, 45);
  line('A-DIM', cgX - 75, cgY - 75, cgX + 75, cgY + 75);
  line('A-DIM', cgX - 75, cgY + 75, cgX + 75, cgY - 75);
  text('A-DIM', cgX - 180, oy + yMaxMm + 65, 48, `CG(${ecc.xCG},${ecc.yCG})`);

  // Plan Dimensions (Lnew & Bnew + Rebar callout)
  dimH(ox + xMinMm, ox + xMaxMm, oy + yMinMm, oy + yMinMm - 280, `L = ${(g.newCapL / 100).toFixed(2)} ม. (${g.newCapL} ซม.)`, 62);
  dimV(oy + yMinMm, oy + yMaxMm, ox + xMinMm, ox + xMinMm - 280, `B = ${(g.newCapB / 100).toFixed(2)} ม.`, 62);
  text('A-TEXT', ox + xMinMm, oy + yMaxMm + 220, 68, `เหล็กหลัก X: ${input.rebarXCount}-${input.rebarXSize}  |  เหล็กแกน Y: ${input.rebarYCount}-${input.rebarYSize}`);

  // If Strap Beam is ON -> Draw Strap Beam + Adjacent Footing RIGHT IN PLAN VIEW!
  if (strap) {
    const adjOx = ox + spanMm;
    const strapBmm = mm(strap.bStrap);
    const adjCapL = Math.max(mm(g.capL), 1100);
    const adjCapB = Math.max(mm(g.capB), 700);

    // Adjacent Column Centerline
    line('A-GRID', adjOx, oy - adjCapB / 2 - 420, adjOx, oy + adjCapB / 2 + 420, 'CENTER');

    // Strap Beam Plan Body connecting Eccentric Cap to Adjacent Cap
    const beamStartX = ox + xMaxMm;
    const beamEndX = adjOx - adjCapL / 2;
    if (beamEndX > beamStartX) {
      rect('S-BEAM', beamStartX, oy - strapBmm / 2, beamEndX - beamStartX, strapBmm);
      // Dashed longitudinal reinforcement lines inside strap beam
      line('S-REBAR', ox - cxMm / 2 + 50, oy - strapBmm / 2 + 45, adjOx + cxMm / 2 - 50, oy - strapBmm / 2 + 45, 'DASHED');
      line('S-REBAR', ox - cxMm / 2 + 50, oy + strapBmm / 2 - 45, adjOx + cxMm / 2 - 50, oy + strapBmm / 2 - 45, 'DASHED');
      text('A-TEXT', (beamStartX + beamEndX) / 2 - 550, oy + strapBmm / 2 + 80, 68, `คานร่วม STRAP BEAM ${strap.bStrap}x${strap.hStrap} ซม.`);
      text('A-DIM', (beamStartX + beamEndX) / 2 - 520, oy - strapBmm / 2 - 125, 55, `บน ${strap.topBars}-${strap.topSize} / ล่าง ${strap.botBars}-${strap.botSize} / ปลอก ${strap.stirSize}@${strap.stirSpace}`);
    }

    // Adjacent Footing Plan + Pedestal + Piles
    rect('S-CONC', adjOx - adjCapL / 2, oy - adjCapB / 2, adjCapL, adjCapB);
    rect('S-COL', adjOx - cxMm / 2, oy - cyMm / 2, cxMm, cyMm);
    const adjSpacing = strap.adjN > 1 ? Math.min(adjCapL * 0.56, mm(m.D * 3)) : 0;
    for (let k = 0; k < Math.min(strap.adjN, 4); k++) {
      const pxAdj = strap.adjN === 1 ? adjOx : adjOx + (k % 2 === 0 ? -adjSpacing / 2 : adjSpacing / 2);
      const pyAdj = strap.adjN <= 2 ? oy : oy + (k < 2 ? adjCapB * 0.25 : -adjCapB * 0.25);
      drawPileShape('S-PILE-ACT', pxAdj, pyAdj);
    }
    dimH(adjOx - adjCapL / 2, adjOx + adjCapL / 2, oy - adjCapB / 2, oy - adjCapB / 2 - 280, `ฐานข้างเคียง (${strap.adjN} ต้น)`, 60);
    dimH(ox, adjOx, oy + Math.max(yMaxMm, adjCapB / 2), oy + Math.max(yMaxMm, adjCapB / 2) + 420, `ระยะช่วงคานร่วม Lspan = ${strap.spanM.toFixed(2)} ม.`, 75);
  }

  // Plan View Title
  text('A-TEXT', ox + xMinMm, oy + yMinMm - 540, 105, strap ? `1. แบบแปลนฐานรากเยื้องศูนย์ + คานร่วม (${res.meta.footingName})` : `1. แบบแปลนขยายฐานรากเสาเข็มเยื้องศูนย์ (${res.meta.footingName})`);
  text('A-DIM', ox + xMinMm, oy + yMinMm - 660, 62, 'มาตราส่วน 1:1 มม.  (เส้นประ = ตำแหน่งตามแบบเดิม  |  เส้นทึบ = ตำแหน่งจริง & ขยายฐานใหม่)');

  // =========================================================================
  // 2. SECTION VIEW (Directly Below Plan View — aligned on X!)
  // =========================================================================
  const capHmm = mm(g.capH);
  const secYBot = 1200; // Bottom of pile cap in Section View
  const secYTop = secYBot + capHmm;
  const colRise = 850;
  const pileShowLen = 750;
  const embedMm = 100;

  // Pedestal Column above Eccentric Footing
  rect('S-COL', ox - cxMm / 2, secYTop, cxMm, colRise);
  // Pile Cap Body
  rect('S-CONC', ox + xMinMm, secYBot, capLmm, capHmm);
  // Lean Concrete (50mm) + Compacted Sand (100mm)
  rect('S-PILE-ORIG', ox + xMinMm - 50, secYBot - 50, capLmm + 100, 50);
  rect('S-PILE-ORIG', ox + xMinMm - 100, secYBot - 150, capLmm + 200, 100);

  // Main Rebar with 90° hooks + Perimeter Tie
  const botRebarY = secYBot + mm(g.dDeduct);
  pline('S-REBAR', [
    [ox + xMinMm + 75, secYTop - 75],
    [ox + xMinMm + 75, botRebarY],
    [ox + xMaxMm - 75, botRebarY],
    [ox + xMaxMm - 75, secYTop - 75]
  ], false);
  if (input.topBottomCage) {
    line('S-REBAR', ox + xMinMm + 75, secYTop - 75, ox + xMaxMm - 75, secYTop - 75);
  }
  // Column dowels bent into footing
  pline('S-REBAR', [[ox - cxMm / 2 + 50, secYTop + colRise - 50], [ox - cxMm / 2 + 50, botRebarY + 35], [ox - cxMm / 2 - 180, botRebarY + 35]], false);
  pline('S-REBAR', [[ox + cxMm / 2 - 50, secYTop + colRise - 50], [ox + cxMm / 2 - 50, botRebarY + 35], [ox + cxMm / 2 + 180, botRebarY + 35]], false);

  // Shifted Piles Projected onto X-Section
  for (const p of piles) {
    const px = ox + mm(p.x);
    rect('S-PILE-ACT', px - pileRmm, secYBot - pileShowLen, pileDmm, pileShowLen + embedMm);
    text('A-TEXT', px - 80, secYBot - pileShowLen - 90, 52, `P${p.id}`);
  }

  // Section Height Dimensions (H & d)
  dimV(secYBot, secYTop, ox + xMinMm, ox + xMinMm - 280, `H = ${g.capH} ซม.`, 62);
  dimV(botRebarY, secYTop, ox + xMinMm, ox + xMinMm - 520, `d = ${g.d} ซม.`, 56);
  if (strap) {
    // Place lean/sand & pile notes cleanly in the open bay beneath the Strap Beam (zero overlap with stirrups!)
    text('A-TEXT', ox + xMaxMm + 280, secYBot - 240, 54, `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. (${m.pileSafe} ตัน/ต้น)`);
    text('A-DIM', ox + xMaxMm + 280, secYBot - 350, 50, `คอนกรีตหยาบ 5 ซม. + ทรายอัดแน่น 10 ซม.`);
  } else {
    text('A-TEXT', ox + xMaxMm + 120, secYBot + 60, 52, `คอนกรีตหยาบ 5 ซม. + ทรายอัดแน่น 10 ซม.`);
    text('A-TEXT', ox + xMaxMm + 120, secYTop - 90, 54, `เสาเข็ม ${input.pileLabel || 'S'} ขนาด ${m.D} ซม. (${m.pileSafe} ตัน/ต้น)`);
  }

  // If Strap Beam is ON -> Draw Strap Beam Longitudinal Section + Adjacent Cap + Cross-Section A-A!
  if (strap) {
    const adjOx = ox + spanMm;
    const strapHmm = mm(strap.hStrap);
    const strapBmm = mm(strap.bStrap);
    const adjCapL = Math.max(mm(g.capL), 1100);
    const beamStartX = ox + xMaxMm;
    const beamEndX = adjOx - adjCapL / 2;
    const beamYBot = secYTop - strapHmm;

    // Strap Beam longitudinal elevation
    if (beamEndX > beamStartX) {
      rect('S-BEAM', beamStartX, beamYBot, beamEndX - beamStartX, strapHmm);
      // Top & Bottom Longitudinal Bars
      line('S-REBAR', ox - cxMm / 2 + 50, secYTop - mm(strap.coverStrap), adjOx + cxMm / 2 - 50, secYTop - mm(strap.coverStrap));
      line('S-REBAR', ox - cxMm / 2 + 50, beamYBot + mm(strap.coverStrap), adjOx + cxMm / 2 - 50, beamYBot + mm(strap.coverStrap));
      // Stirrup ticks along beam
      const stStep = Math.max(mm(strap.stirSpace), 150);
      for (let sx = beamStartX + 120; sx < beamEndX - 80; sx += stStep) {
        line('S-REBAR', sx, beamYBot + mm(strap.coverStrap), sx, secYTop - mm(strap.coverStrap));
      }
      text('A-TEXT', (beamStartX + beamEndX) / 2 - 580, secYTop + 120, 66, `STRAP BEAM ${strap.bStrap}x${strap.hStrap} ซม. (d=${strap.dStrap} ซม.)`);
      text('A-DIM', (beamStartX + beamEndX) / 2 - 580, secYTop + 35, 54, `Mu=${strap.Mmax_u} t-m (φMn=${strap.strapFlex.phiMn}) | Vu=${strap.Vspan_u}t (φVn=${strap.phiVn_strap})`);
    }

    // Adjacent Cap + Column + Piles
    rect('S-COL', adjOx - cxMm / 2, secYTop, cxMm, colRise);
    rect('S-CONC', adjOx - adjCapL / 2, secYBot, adjCapL, capHmm);
    rect('S-PILE-ACT', adjOx - adjCapL * 0.28 - pileRmm, secYBot - pileShowLen, pileDmm, pileShowLen + embedMm);
    rect('S-PILE-ACT', adjOx + adjCapL * 0.28 - pileRmm, secYBot - pileShowLen, pileDmm, pileShowLen + embedMm);
    text('A-TEXT', adjOx - 360, secYBot - pileShowLen - 110, 56, `Radj=${strap.Radj_s}t (${strap.rPileAdjAfter}t/ต้น)`);
    text('A-TEXT', ox - 360, secYBot - pileShowLen - 190, 56, `Recc=${strap.Recc_s}t (${strap.rPileEccAfter}t/ต้น)`);

    // Strap Beam Cross-Section A-A right beside adjacent cap
    const csX = adjOx + adjCapL / 2 + 700;
    const csY = secYBot + 100;
    rect('S-BEAM', csX, csY, strapBmm, strapHmm);
    rect('S-REBAR', csX + mm(strap.coverStrap), csY + mm(strap.coverStrap), strapBmm - 2 * mm(strap.coverStrap), strapHmm - 2 * mm(strap.coverStrap));
    // Top bar circles
    for (let k = 0; k < Math.min(strap.topBars, 6); k++) {
      const bx = csX + mm(strap.coverStrap) + 25 + (k * (strapBmm - 2 * mm(strap.coverStrap) - 50)) / Math.max(1, Math.min(strap.topBars, 6) - 1);
      circle('S-REBAR', bx, csY + strapHmm - mm(strap.coverStrap) - 25, 14);
    }
    // Bottom bar circles
    for (let k = 0; k < Math.min(strap.botBars, 4); k++) {
      const bx = csX + mm(strap.coverStrap) + 25 + (k * (strapBmm - 2 * mm(strap.coverStrap) - 50)) / Math.max(1, Math.min(strap.botBars, 4) - 1);
      circle('S-REBAR', bx, csY + mm(strap.coverStrap) + 25, 12);
    }
    dimH(csX, csX + strapBmm, csY, csY - 180, `b=${strap.bStrap}`, 52);
    dimV(csY, csY + strapHmm, csX + strapBmm, csX + strapBmm + 180, `h=${strap.hStrap}`, 52);
    text('A-TEXT', csX - 60, csY + strapHmm + 110, 62, 'หน้าตัดคานร่วม A-A');
    text('A-DIM', csX - 80, csY - 310, 48, `บน ${strap.topBars}-${strap.topSize}`);
    text('A-DIM', csX - 80, csY - 390, 48, `ล่าง ${strap.botBars}-${strap.botSize}`);
    text('A-DIM', csX - 80, csY - 470, 48, `ปลอก ${strap.stirSize}@${strap.stirSpace}`);
  }

  text('A-TEXT', ox + xMinMm, secYBot - pileShowLen - 340, 105, strap ? '2. รูปตัดคานร่วมเชื่อมฐานรากข้างเคียง (LONGITUDINAL SECTION)' : '2. รูปตัดฐานรากขยายใหม่ (CROSS SECTION A-A)');

  // =========================================================================
  // 3. CALCULATION SCHEDULE BOX (Placed cleanly to the right of drawings)
  // =========================================================================
  const schedX = strap ? (ox + spanMm + Math.max(mm(g.capL), 1100) / 2 + 1600) : (ox + xMaxMm + 1450);
  const schedW = 2400;
  const schedTop = oy + yMaxMm + 350;
  const rows = [
    `รายการคำนวณฐานราก: ${res.meta.footingName}`,
    `โครงการ: ${res.meta.projectName}`,
    `มาตรฐาน: ${res.code.shortLabel}`,
    `วัสดุ: f'c=${m.fc} ksc | fy=${m.fy} ksc | เข็ม ${input.pileLabel || 'S'} (${m.D} ซม., ${m.pileSafe}t)`,
    `ขนาดฐานขยาย: ${g.newCapL} x ${g.newCapB} x ${g.capH} ซม. (d=${g.d} ซม.)`,
    `จุดศูนย์ถ่วงจริง CG: (${ecc.xCG}, ${ecc.yCG}) ซม. | เยื้องสูงสุด ${ecc.maxPileShift} ซม.`,
    `น้ำหนักใช้งาน Pserv=${res.loads.P_serv}t | ประลัย Pu=${res.loads.P_u}t`,
    `แรงเข็มสูงสุด Rmax=${res.reactions.Rmax}t <= ${m.pileAllow}t (${res.reactions.pileLoadOk ? 'OK' : 'NG'})`,
    `ดัดแกน X: Mu=${st.MuX} <= φMn=${st.flexX.phiMn} t-m (${input.rebarXCount}-${input.rebarXSize})`,
    `ดัดแกน Y: Mu=${st.MuY} <= φMn=${st.flexY.phiMn} t-m (${input.rebarYCount}-${input.rebarYSize})`,
    `เฉือนทางเดียว X: Vu=${st.VuX} <= φVc=${st.phiVcX}t (${st.shearXOk ? 'OK' : 'NG'})`,
    `เฉือนทะลุ Punching: Vup=${st.Vup} <= φVcp=${st.phiVcp}t (${st.punchingOk ? 'OK' : 'NG'})`,
    `สรุปผลตรวจสอบทั้งหมด: ${res.allCapChecksOk ? 'ผ่านเกณฑ์ทั้งหมด (ALL OK)' : 'ต้องปรับปรุงแก้ไข (CHECK NG)'}`
  ];
  const rowH = 155;
  const schedH = (rows.length + 1) * rowH;
  rect('S-CONC', schedX, schedTop - schedH, schedW, schedH);
  line('S-CONC', schedX, schedTop - rowH, schedX + schedW, schedTop - rowH);
  text('A-TEXT', schedX + 70, schedTop - rowH + 45, 72, 'ตารางสรุปรายการคำนวณเสาเข็มเยื้องศูนย์');
  rows.forEach((txt, idx) => {
    const ry = schedTop - (idx + 2) * rowH;
    line('A-DIM', schedX, ry, schedX + schedW, ry);
    text('A-TEXT', schedX + 60, ry + 48, 56, txt);
  });

  return {
    id: `eccentric-${res.meta.footingName}`,
    title: `แบบขยายฐานรากเยื้องศูนย์ ${res.meta.footingName}`,
    scale: '1:1',
    units: 'mm',
    layers: CAD_LAYERS,
    entities
  };
}

export function buildEccentricPileDxf(rawInput = {}, version = '2007') {
  const job = buildEccentricPileCadJob(rawInput);
  return generateDxf(job, { version });
}

export function buildEccentricPileLsp(rawInput = {}) {
  const job = buildEccentricPileCadJob(rawInput);
  return generateAutoLisp(job, { autoExecute: false });
}
