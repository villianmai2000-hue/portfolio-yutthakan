import ExcelJS from 'exceljs';
import { calculateEccentricPile } from '../src/utils/eccentricPileEngine.js';

// ============================================================================
// Professional Engineering Calculation Sheet Excel Exporter (.xlsx)
// รายการคำนวณฐานรากเสาเข็มเยื้องศูนย์ & คานร่วม (Strap Beam)
// - มีสูตรคำนวณจริงในเซลล์ Excel (=SUM, =AVERAGE, =SQRT, =IF, =MAX) ตรวจสอบได้ทุกบรรทัด!
// - จัดรูปแบบพร้อมพิมพ์ A4 แนวตั้งตามมาตรฐานวิศวกรรมโครงสร้างไทย
// ============================================================================

const FONT = 'Tahoma';

const C = {
  navyDark: 'FF0F172A',
  navyMid: 'FF1E3A8A',
  navySoft: 'FFEFF6FF',
  emeraldDark: 'FF065F46',
  emeraldMed: 'FF059669',
  emeraldLight: 'FFD1FAE5',
  emeraldSoft: 'FFECFDF5',
  roseDark: 'FF9F1239',
  roseLight: 'FFFFE4E6',
  amberDark: 'FF92400E',
  amberLight: 'FFFEF3C7',
  slateHeader: 'FF1E293B',
  slateSub: 'FF334155',
  slateZebra: 'FFF8FAFC',
  slateBorder: 'FFCBD5E1',
  slateDarkBorder: 'FF475569',
  slateMuted: 'FF64748B',
  white: 'FFFFFFFF',
  textDark: 'FF0F172A'
};

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: C.slateBorder } },
  left: { style: 'thin', color: { argb: C.slateBorder } },
  bottom: { style: 'thin', color: { argb: C.slateBorder } },
  right: { style: 'thin', color: { argb: C.slateBorder } }
};

const BORDER_BOX = {
  top: { style: 'medium', color: { argb: C.slateDarkBorder } },
  left: { style: 'medium', color: { argb: C.slateDarkBorder } },
  bottom: { style: 'medium', color: { argb: C.slateDarkBorder } },
  right: { style: 'medium', color: { argb: C.slateDarkBorder } }
};

function styleCell(cell, {
  bold = false,
  size = 10,
  color = C.textDark,
  bg = null,
  align = 'left',
  valign = 'middle',
  wrap = true,
  numFmt = null,
  border = BORDER_THIN
} = {}) {
  cell.font = { name: FONT, size, bold, color: { argb: color } };
  if (bg) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
  }
  cell.alignment = { horizontal: align, vertical: valign, wrapText: wrap };
  if (numFmt) cell.numFmt = numFmt;
  if (border) cell.border = border;
}

function addSectionHeader(ws, rowIdx, title, colCount = 8, bg = C.navyMid) {
  ws.mergeCells(rowIdx, 1, rowIdx, colCount);
  const cell = ws.getCell(rowIdx, 1);
  cell.value = title;
  styleCell(cell, { bold: true, size: 11, color: C.white, bg, align: 'left' });
  ws.getRow(rowIdx).height = 24;
  return rowIdx + 1;
}

function addStatusCell(cell, isOk, formula = null) {
  if (formula) {
    cell.value = { formula, result: isOk ? 'OK (ผ่าน)' : 'NG (ไม่ผ่าน)' };
  } else {
    cell.value = isOk ? 'OK (ผ่าน)' : 'NG (ไม่ผ่าน)';
  }
  styleCell(cell, {
    bold: true,
    size: 10,
    color: isOk ? C.emeraldDark : C.roseDark,
    bg: isOk ? C.emeraldLight : C.roseLight,
    align: 'center'
  });
}

export async function buildEccentricPileWorkbookBuffer(rawInput = {}) {
  const res = calculateEccentricPile(rawInput);
  const wb = new ExcelJS.Workbook();
  wb.creator = res.meta.designerName || 'Structural Engineering Calculator';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  // ==========================================================================
  // SHEET 1: รายการคำนวณฐานรากเสาเข็มเยื้องศูนย์ (Main Calculation Sheet)
  // ==========================================================================
  const ws = wb.addWorksheet('รายการคำนวณฐานราก', {
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.45, bottom: 0.45, header: 0.2, footer: 0.2 }
    }
  });

  ws.columns = [
    { width: 8 },   // A: ลำดับ / No.
    { width: 26 },  // B: รายการ
    { width: 13 },  // C: ค่า / พิกัด
    { width: 13 },  // D: ค่า / พิกัด
    { width: 13 },  // E: ค่า / พิกัด
    { width: 13 },  // F: ค่า / พิกัด
    { width: 13 },  // G: หน่วย / ผลลัพธ์
    { width: 15 }   // H: สถานะ OK/NG
  ];

  let r = 1;

  // --- Title Block (DRMK / EIT Professional Header) ---
  ws.mergeCells(r, 1, r, 8);
  ws.getCell(r, 1).value = `รายการคำนวณฐานรากเสาเข็มเยื้องศูนย์ (${res.geometry.N} ต้น) — ${res.code.shortLabel}`;
  styleCell(ws.getCell(r, 1), { bold: true, size: 13, color: C.white, bg: C.navyDark, align: 'center', border: BORDER_BOX });
  ws.getRow(r).height = 30;
  r++;

  const metaPairs = [
    ['โครงการ:', res.meta.projectName, 'ฐานราก:', res.meta.footingName],
    ['เจ้าของโครงการ:', res.meta.ownerName, 'ผู้ออกแบบ:', res.meta.designerName],
    ['สถานที่:', res.meta.locationName, 'วันที่คำนวณ:', res.meta.calcDate],
    ['มาตรฐานออกแบบ:', res.code.label, 'สรุปผลรวม:', res.allCapChecksOk ? 'ผ่านเกณฑ์ทั้งหมด (ALL OK)' : 'ต้องปรับปรุงแก้ไข (CHECK NG)']
  ];
  for (let i = 0; i < metaPairs.length; i++) {
    const [k1, v1, k2, v2] = metaPairs[i];
    ws.mergeCells(r, 1, r, 2);
    ws.mergeCells(r, 3, r, 5);
    ws.getCell(r, 1).value = k1;
    ws.getCell(r, 3).value = v1;
    ws.getCell(r, 6).value = k2;
    ws.mergeCells(r, 7, r, 8);
    ws.getCell(r, 7).value = v2;
    styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg: C.slateZebra });
    styleCell(ws.getCell(r, 3), { size: 9.5, bg: C.white });
    styleCell(ws.getCell(r, 6), { bold: true, size: 9.5, bg: C.slateZebra });
    const isSummaryRow = i === metaPairs.length - 1;
    styleCell(ws.getCell(r, 7), {
      bold: isSummaryRow,
      size: 9.5,
      color: isSummaryRow ? (res.allCapChecksOk ? C.emeraldDark : C.roseDark) : C.textDark,
      bg: isSummaryRow ? (res.allCapChecksOk ? C.emeraldLight : C.roseLight) : C.white,
      align: isSummaryRow ? 'center' : 'left'
    });
    ws.getRow(r).height = 20;
    r++;
  }
  r++;

  // --- SECTION 1: ข้อมูลวัสดุ พารามิเตอร์ ขนาดฐานราก และน้ำหนักบรรทุก ---
  r = addSectionHeader(ws, r, '1. ข้อมูลวัสดุ เสาเข็ม ขนาดฐานรากเดิม และน้ำหนักบรรทุก (Design Parameters)');
  const paramRowStart = r;

  const addParamRow = (lbl1, val1, unit1, fmt1, lbl2, val2, unit2, fmt2) => {
    ws.mergeCells(r, 1, r, 2);
    ws.getCell(r, 1).value = lbl1;
    ws.getCell(r, 3).value = val1;
    ws.getCell(r, 4).value = unit1;
    ws.mergeCells(r, 5, r, 6);
    ws.getCell(r, 5).value = lbl2;
    ws.getCell(r, 7).value = val2;
    ws.getCell(r, 8).value = unit2;
    styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg: C.slateZebra });
    styleCell(ws.getCell(r, 3), { bold: true, size: 10, color: C.navyMid, bg: C.navySoft, align: 'right', numFmt: fmt1 });
    styleCell(ws.getCell(r, 4), { size: 9, color: C.slateMuted, align: 'center' });
    styleCell(ws.getCell(r, 5), { bold: true, size: 9.5, bg: C.slateZebra });
    styleCell(ws.getCell(r, 7), { bold: true, size: 10, color: C.navyMid, bg: C.navySoft, align: 'right', numFmt: fmt2 });
    styleCell(ws.getCell(r, 8), { size: 9, color: C.slateMuted, align: 'center' });
    ws.getRow(r).height = 20;
    return r++;
  };

  const rowMat1 = addParamRow("กำลังอัดคอนกรีต f'c", res.materials.fc, 'ksc', '#,##0', 'กำลังครากเหล็ก fy', res.materials.fy, 'ksc', '#,##0');
  const rowMat2 = addParamRow('ตัวคูณแรงดัด φb / แรงเฉือน φv', res.code.phiB, `φv=${res.code.phiV}`, '0.00', 'ตัวคูณน้ำหนัก γD / γL', res.code.gammaD, `γL=${res.code.gammaL}`, '0.00');
  const rowPile1 = addParamRow(`ขนาดหน้าตัดเสาเข็ม (${res.input.pileLabel || 'S'})`, res.materials.D, 'cm', '#,##0.0', 'กำลังรับน้ำหนักปลอดภัย Psafe', res.materials.pileSafe, 'ton/ต้น', '#,##0.00');
  const rowPile2 = addParamRow('ยอมให้รับน้ำหนักเพิ่มสูงสุด', res.materials.overloadPct, '%', '0.0', 'กำลังเสาเข็มที่ยอมให้สูงสุด', { formula: `G${rowPile1}*(1+C${r}/100)`, result: res.materials.pileAllow }, 'ton/ต้น', '#,##0.00');
  const rowCol = addParamRow('ขนาดเสาตอม่อ cx', res.geometry.cx, 'cm', '#,##0.0', 'ขนาดเสาตอม่อ cy', res.geometry.cy, 'cm', '#,##0.0');
  const rowCapOrig = addParamRow('ความยาวฐานเดิม L', res.geometry.capL, 'cm', '#,##0.0', 'ความกว้างฐานเดิม B', res.geometry.capB, 'cm', '#,##0.0');
  const rowCapH = addParamRow('ความลึกฐานราก H', res.geometry.capH, 'cm', '#,##0.0', 'ความลึกประสิทธิผล d', { formula: `C${r}-${res.geometry.dDeduct}`, result: res.geometry.d }, 'cm', '#,##0.0');
  const rowLoad1 = addParamRow('น้ำหนักบรรทุกคงที่ PD', res.loads.PD, 'ton', '#,##0.00', 'น้ำหนักบรรทุกจร PL', res.loads.PL, 'ton', '#,##0.00');
  const rowCapNew = addParamRow('ความยาวฐานขยายใหม่ Lnew', res.geometry.newCapL, 'cm', '#,##0.0', 'ความกว้างฐานขยายใหม่ Bnew', res.geometry.newCapB, 'cm', '#,##0.0');
  const rowWf = addParamRow(
    'น้ำหนักฐานรากขยาย Wf',
    res.input.includeCapWeight !== false
      ? { formula: `(C${rowCapNew}/100)*(G${rowCapNew}/100)*(C${rowCapH}/100)*2.4`, result: res.geometry.Wf }
      : 0,
    'ton',
    '#,##0.00',
    'น้ำหนักบรรทุกใช้งานรวม Pserv',
    { formula: `C${rowLoad1}+G${rowLoad1}+C${r}`, result: res.loads.P_serv },
    'ton',
    '#,##0.00'
  );
  const rowPu = addParamRow(
    'น้ำหนักประลัยรวม Pu',
    { formula: `${res.code.gammaD}*(C${rowLoad1}+C${rowWf})+${res.code.gammaL}*G${rowLoad1}`, result: res.loads.P_u },
    'ton',
    '#,##0.00',
    'ระยะขอบฐานรากขั้นต่ำ (1D)',
    res.geometry.minEdgeReq,
    'cm',
    '#,##0.0'
  );
  // Suppress unused variable warnings
  void paramRowStart; void rowMat1; void rowMat2; void rowCol; void rowCapOrig; void rowPu;
  r++;

  // --- SECTION 2: ตารางพิกัดเสาเข็ม ค่าเยื้องศูนย์ และแรงปฏิกิริยาเสาเข็ม (LIVE FORMULAS!) ---
  r = addSectionHeader(ws, r, '2. พิกัดเสาเข็มเยื้องศูนย์ จุดศูนย์ถ่วงกลุ่มเสาเข็ม (CG) และแรงปฏิกิริยาแต่ละต้น');

  const pileHeaders = ['เข็มที่', 'พิกัดเดิม x0 (cm)', 'พิกัดเดิม y0 (cm)', 'เยื้อง Δx (cm)', 'เยื้อง Δy (cm)', 'พิกัดจริง x (cm)', 'พิกัดจริง y (cm)', 'เยื้องรวม δ (cm)'];
  pileHeaders.forEach((h, idx) => {
    const cell = ws.getCell(r, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 9, color: C.white, bg: C.slateHeader, align: 'center' });
  });
  ws.getRow(r).height = 22;
  r++;

  const pileStartRow = r;
  res.piles.forEach((p, idx) => {
    const bg = idx % 2 === 1 ? C.slateZebra : C.white;
    ws.getCell(r, 1).value = `P${p.id}`;
    ws.getCell(r, 2).value = p.x0;
    ws.getCell(r, 3).value = p.y0;
    ws.getCell(r, 4).value = p.dx;
    ws.getCell(r, 5).value = p.dy;
    ws.getCell(r, 6).value = { formula: `B${r}+D${r}`, result: p.x };
    ws.getCell(r, 7).value = { formula: `C${r}+E${r}`, result: p.y };
    ws.getCell(r, 8).value = { formula: `SQRT(D${r}^2+E${r}^2)`, result: Number(p.shiftTotal.toFixed(2)) };

    styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg, align: 'center' });
    for (let c = 2; c <= 8; c++) {
      styleCell(ws.getCell(r, c), {
        bold: c >= 6,
        size: 9.5,
        color: c === 8 && p.shiftTotal > res.materials.D ? C.roseDark : C.textDark,
        bg: c === 8 && p.shiftTotal > res.materials.D ? C.roseLight : bg,
        align: 'right',
        numFmt: '0.00'
      });
    }
    ws.getRow(r).height = 19;
    r++;
  });
  const pileEndRow = r - 1;

  // CG & Max Shift Summary Row (Live AVERAGE & MAX formulas!)
  ws.mergeCells(r, 1, r, 5);
  ws.getCell(r, 1).value = 'จุดศูนย์ถ่วงกลุ่มเสาเข็มจริง (X_CG, Y_CG) และระยะเยื้องสูงสุด δmax';
  ws.getCell(r, 6).value = { formula: `AVERAGE(F${pileStartRow}:F${pileEndRow})`, result: res.eccentricity.xCG };
  ws.getCell(r, 7).value = { formula: `AVERAGE(G${pileStartRow}:G${pileEndRow})`, result: res.eccentricity.yCG };
  ws.getCell(r, 8).value = { formula: `MAX(H${pileStartRow}:H${pileEndRow})`, result: res.eccentricity.maxPileShift };
  styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg: C.amberLight, color: C.amberDark, align: 'right' });
  styleCell(ws.getCell(r, 6), { bold: true, size: 9.5, bg: C.amberLight, color: C.amberDark, align: 'right', numFmt: '0.00' });
  styleCell(ws.getCell(r, 7), { bold: true, size: 9.5, bg: C.amberLight, color: C.amberDark, align: 'right', numFmt: '0.00' });
  styleCell(ws.getCell(r, 8), { bold: true, size: 9.5, bg: C.amberLight, color: C.amberDark, align: 'right', numFmt: '0.00' });
  const rowCG = r;
  ws.getRow(r).height = 21;
  r++;

  // Eccentricity & Moments Row
  ws.mergeCells(r, 1, r, 2);
  ws.getCell(r, 1).value = 'ระยะเยื้องศูนย์รวม ex = 0 - X_CG';
  ws.getCell(r, 3).value = { formula: `-F${rowCG}`, result: res.eccentricity.ex };
  ws.getCell(r, 4).value = 'cm';
  ws.mergeCells(r, 5, r, 6);
  ws.getCell(r, 5).value = 'ระยะเยื้องศูนย์รวม ey = 0 - Y_CG';
  ws.getCell(r, 7).value = { formula: `-G${rowCG}`, result: res.eccentricity.ey };
  ws.getCell(r, 8).value = 'cm';
  styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg: C.slateZebra });
  styleCell(ws.getCell(r, 3), { bold: true, size: 9.5, align: 'right', numFmt: '0.00' });
  styleCell(ws.getCell(r, 4), { size: 9, color: C.slateMuted, align: 'center' });
  styleCell(ws.getCell(r, 5), { bold: true, size: 9.5, bg: C.slateZebra });
  styleCell(ws.getCell(r, 7), { bold: true, size: 9.5, align: 'right', numFmt: '0.00' });
  styleCell(ws.getCell(r, 8), { size: 9, color: C.slateMuted, align: 'center' });
  ws.getRow(r).height = 19;
  r++;

  ws.mergeCells(r, 1, r, 2);
  ws.getCell(r, 1).value = 'โมเมนต์เยื้องศูนย์แกน X (My,serv)';
  ws.getCell(r, 3).value = res.loads.My_serv;
  ws.getCell(r, 4).value = 't-m';
  ws.mergeCells(r, 5, r, 6);
  ws.getCell(r, 5).value = 'โมเมนต์เยื้องศูนย์แกน Y (Mx,serv)';
  ws.getCell(r, 7).value = res.loads.Mx_serv;
  ws.getCell(r, 8).value = 't-m';
  styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg: C.slateZebra });
  styleCell(ws.getCell(r, 3), { bold: true, size: 9.5, align: 'right', numFmt: '0.000' });
  styleCell(ws.getCell(r, 4), { size: 9, color: C.slateMuted, align: 'center' });
  styleCell(ws.getCell(r, 5), { bold: true, size: 9.5, bg: C.slateZebra });
  styleCell(ws.getCell(r, 7), { bold: true, size: 9.5, align: 'right', numFmt: '0.000' });
  styleCell(ws.getCell(r, 8), { size: 9, color: C.slateMuted, align: 'center' });
  ws.getRow(r).height = 19;
  r += 2;

  // --- SECTION 3: ตารางตรวจสอบแรงปฏิกิริยาเสาเข็มแต่ละต้น ---
  r = addSectionHeader(ws, r, '3. ตารางตรวจสอบแรงปฏิกิริยาในเสาเข็มแต่ละต้น (Pile Reaction Check)');

  const rxHeaders = ['เข็มที่', "x' = x-Xcg (cm)", "y' = y-Ycg (cm)", 'R ใช้งาน (ton)', 'Ru ประลัย (ton)', '% ของ Psafe', 'ระยะขอบน้อยสุด', 'ผลตรวจสอบ'];
  rxHeaders.forEach((h, idx) => {
    const cell = ws.getCell(r, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 9, color: C.white, bg: C.slateHeader, align: 'center' });
  });
  ws.getRow(r).height = 22;
  r++;

  const rxStartRow = r;
  res.piles.forEach((p, idx) => {
    const bg = idx % 2 === 1 ? C.slateZebra : C.white;
    const srcRow = pileStartRow + idx;
    ws.getCell(r, 1).value = `P${p.id}`;
    ws.getCell(r, 2).value = { formula: `F${srcRow}-$F$${rowCG}`, result: Number(p.xr.toFixed(2)) };
    ws.getCell(r, 3).value = { formula: `G${srcRow}-$G$${rowCG}`, result: Number(p.yr.toFixed(2)) };
    ws.getCell(r, 4).value = p.Rserv;
    ws.getCell(r, 5).value = p.Ru;
    ws.getCell(r, 6).value = { formula: `(D${r}/$G$${rowPile1})*100`, result: p.pctSafe };
    ws.getCell(r, 7).value = p.edgeMin;
    addStatusCell(ws.getCell(r, 8), p.isOk, `IF(AND(D${r}>=0,D${r}<=$G$${rowPile2}),"OK (ผ่าน)","NG (เกินเกณฑ์)")`);

    styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg, align: 'center' });
    styleCell(ws.getCell(r, 2), { size: 9.5, bg, align: 'right', numFmt: '0.00' });
    styleCell(ws.getCell(r, 3), { size: 9.5, bg, align: 'right', numFmt: '0.00' });
    styleCell(ws.getCell(r, 4), { bold: true, size: 9.5, bg, align: 'right', numFmt: '0.00' });
    styleCell(ws.getCell(r, 5), { size: 9.5, bg, align: 'right', numFmt: '0.00' });
    styleCell(ws.getCell(r, 6), { size: 9.5, bg, align: 'right', numFmt: '0.0"%"' });
    styleCell(ws.getCell(r, 7), { size: 9.5, bg, align: 'right', numFmt: '0.0" cm"' });
    ws.getRow(r).height = 20;
    r++;
  });
  const rxEndRow = r - 1;

  // Equilibrium Sum Check Row
  ws.mergeCells(r, 1, r, 3);
  ws.getCell(r, 1).value = 'ตรวจสอบสมดุลแรงรวม ΣR (ต้องเท่ากับ Pserv / Pu)';
  ws.getCell(r, 4).value = { formula: `SUM(D${rxStartRow}:D${rxEndRow})`, result: res.reactions.sumRserv };
  ws.getCell(r, 5).value = { formula: `SUM(E${rxStartRow}:E${rxEndRow})`, result: res.reactions.sumRu };
  ws.getCell(r, 6).value = { formula: `MAX(F${rxStartRow}:F${rxEndRow})`, result: Number(((res.reactions.Rmax / res.materials.pileSafe) * 100).toFixed(1)) };
  ws.getCell(r, 7).value = `สูงสุด ${res.reactions.Rmax} t`;
  addStatusCell(ws.getCell(r, 8), res.reactions.pileLoadOk, `IF(AND(MIN(D${rxStartRow}:D${rxEndRow})>=0,MAX(D${rxStartRow}:D${rxEndRow})<=$G$${rowPile2}),"OK (ผ่าน)","NG (เกินเกณฑ์)")`);
  styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, bg: C.navySoft, align: 'right' });
  styleCell(ws.getCell(r, 4), { bold: true, size: 9.5, bg: C.navySoft, align: 'right', numFmt: '0.00' });
  styleCell(ws.getCell(r, 5), { bold: true, size: 9.5, bg: C.navySoft, align: 'right', numFmt: '0.00' });
  styleCell(ws.getCell(r, 6), { bold: true, size: 9.5, bg: C.navySoft, align: 'right', numFmt: '0.0"%"' });
  styleCell(ws.getCell(r, 7), { bold: true, size: 9, bg: C.navySoft, align: 'center' });
  ws.getRow(r).height = 21;
  r++;

  // Decision Banner Row
  ws.mergeCells(r, 1, r, 2);
  ws.mergeCells(r, 3, r, 8);
  ws.getCell(r, 1).value = 'แนวทางแก้ไขที่แนะนำ:';
  ws.getCell(r, 3).value = `${res.decision.actionTitle} — ${res.decision.actionDetail}`;
  const decBg = res.decision.actionLevel === 'OK_NO_CHANGE' ? C.emeraldLight : res.decision.actionLevel === 'EXPAND_AND_CHECK_STEEL' ? C.amberLight : C.roseLight;
  const decColor = res.decision.actionLevel === 'OK_NO_CHANGE' ? C.emeraldDark : res.decision.actionLevel === 'EXPAND_AND_CHECK_STEEL' ? C.amberDark : C.roseDark;
  styleCell(ws.getCell(r, 1), { bold: true, size: 9.5, color: decColor, bg: decBg });
  styleCell(ws.getCell(r, 3), { bold: true, size: 9.5, color: decColor, bg: decBg });
  ws.getRow(r).height = 34;
  r += 2;

  // --- SECTION 4: ตรวจสอบกำลังคอนกรีตและเหล็กเสริมฐานราก ---
  r = addSectionHeader(ws, r, `4. ตรวจสอบกำลังรับแรงดัด แรงเฉือน และเหล็กเสริมฐานราก (${res.code.shortLabel})`);

  const chkHeaders = ['ข้อ', 'รายการตรวจสอบโครงสร้างฐานราก', 'ค่าแรงกระทำ', 'กำลังต้านทาน', 'หน่วย', 'รายละเอียด / เหล็กที่ใช้', 'เกณฑ์', 'ผลตรวจสอบ'];
  chkHeaders.forEach((h, idx) => {
    const cell = ws.getCell(r, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 9, color: C.white, bg: C.slateHeader, align: 'center' });
  });
  ws.getRow(r).height = 22;
  r++;

  const checks = [
    [
      '4.1',
      'กำลังรับโมเมนต์ดัดแกน X (ต้านโมเมนต์ Mu,x)',
      res.structural.MuX,
      res.structural.flexX.phiMn,
      't-m',
      `${res.input.rebarXCount}-${res.input.rebarXSize} (As=${res.structural.flexX.As} cm², ω=${res.structural.flexX.omega})`,
      'φMn ≥ Mu',
      res.structural.flexX.phiMn >= res.structural.MuX - 1e-6,
      true
    ],
    [
      '4.2',
      'เหล็กเสริมขั้นต่ำแกน X (As,x ≥ As,min)',
      res.structural.flexX.AsMin,
      res.structural.flexX.As,
      'cm²',
      `หน้ากว้าง B=${res.geometry.newCapB}×H=${res.geometry.capH} cm`,
      'As ≥ As,min',
      res.structural.flexX.asMinOk,
      true
    ],
    [
      '4.3',
      'กำลังรับโมเมนต์ดัดแกน Y (ต้านโมเมนต์ Mu,y)',
      res.structural.MuY,
      res.structural.flexY.phiMn,
      't-m',
      `${res.input.rebarYCount}-${res.input.rebarYSize} (As=${res.structural.flexY.As} cm², ω=${res.structural.flexY.omega})`,
      'φMn ≥ Mu',
      res.structural.flexY.phiMn >= res.structural.MuY - 1e-6,
      true
    ],
    [
      '4.4',
      'เหล็กเสริมขั้นต่ำแกน Y (As,y ≥ As,min)',
      res.structural.flexY.AsMin,
      res.structural.flexY.As,
      'cm²',
      `ความยาว L=${res.geometry.newCapL}×H=${res.geometry.capH} cm`,
      'As ≥ As,min',
      res.structural.flexY.asMinOk,
      true
    ],
    [
      '4.5',
      'แรงเฉือนทางเดียวแกน X (One-Way Beam Shear)',
      res.structural.VuX,
      res.structural.phiVcX,
      'ton',
      res.structural.xvX !== null ? `ระยะ xv = ${res.structural.xvX} cm (ระนาบ d=${res.geometry.d})` : `ระนาบเฉือนห่างผิวตอม่อ d=${res.geometry.d} cm`,
      'φVc ≥ Vu',
      res.structural.shearXOk,
      true
    ],
    [
      '4.6',
      'แรงเฉือนทางเดียวแกน Y (One-Way Beam Shear)',
      res.structural.VuY,
      res.structural.phiVcY,
      'ton',
      res.structural.xvY !== null ? `ระยะ xv = ${res.structural.xvY} cm (ระนาบ d=${res.geometry.d})` : `ระนาบเฉือนห่างผิวตอม่อ d=${res.geometry.d} cm`,
      'φVc ≥ Vu',
      res.structural.shearYOk,
      true
    ],
    [
      '4.7',
      'แรงเฉือนทะลุรอบตอม่อ (Two-Way Punching Shear)',
      res.structural.Vup,
      res.structural.phiVcp,
      'ton',
      `เส้นรอบรูปวิกฤต bo = ${res.structural.b0} cm`,
      'φVcp ≥ Vup',
      res.structural.punchingOk,
      true
    ],
    [
      '4.8',
      'ระยะฝังยึดเหล็กเสริมงอฉากแกน X (Lavail ≥ Ldh)',
      res.structural.LdhX,
      res.structural.availLenX,
      'cm',
      `เหล็ก ${res.input.rebarXSize} หักระยะหุ้มปลาย 7.5 cm`,
      'Lavail ≥ Ldh',
      res.structural.devLenXOk,
      true
    ]
  ];

  checks.forEach((chk, idx) => {
    const [no, desc, demand, cap, unit, note, rule, ok, useFormula] = chk;
    const bg = idx % 2 === 1 ? C.slateZebra : C.white;
    ws.getCell(r, 1).value = no;
    ws.getCell(r, 2).value = desc;
    ws.getCell(r, 3).value = demand;
    ws.getCell(r, 4).value = cap;
    ws.getCell(r, 5).value = unit;
    ws.getCell(r, 6).value = note;
    ws.getCell(r, 7).value = rule;
    addStatusCell(ws.getCell(r, 8), ok, useFormula ? `IF(D${r}>=C${r},"OK (ผ่าน)","NG (ไม่ผ่าน)")` : null);

    styleCell(ws.getCell(r, 1), { bold: true, size: 9, bg, align: 'center' });
    styleCell(ws.getCell(r, 2), { size: 9.5, bg });
    styleCell(ws.getCell(r, 3), { bold: true, size: 9.5, bg, align: 'right', numFmt: '0.00' });
    styleCell(ws.getCell(r, 4), { bold: true, size: 9.5, color: C.navyMid, bg, align: 'right', numFmt: '0.00' });
    styleCell(ws.getCell(r, 5), { size: 9, color: C.slateMuted, bg, align: 'center' });
    styleCell(ws.getCell(r, 6), { size: 8.5, color: C.slateMuted, bg });
    styleCell(ws.getCell(r, 7), { size: 8.5, bg, align: 'center' });
    ws.getRow(r).height = 22;
    r++;
  });

  if (res.loads.tieBeamMomentTotal_u > 0.05) {
    r++;
    ws.mergeCells(r, 1, r, 8);
    ws.getCell(r, 1).value = `หมายเหตุคานคอดิน (Tie Beam): ฐานรากมีโมเมนต์ที่ต้องถ่ายเข้าคานคอดิน/ตอม่อ M_tie,u = ${res.loads.tieBeamMomentTotal_u} t-m (Mx=${res.loads.tieBeamMomentY_u}, My=${res.loads.tieBeamMomentX_u} t-m) กรุณาตรวจสอบเหล็กบน-ล่างและเหล็กปลอกคานคอดินร่วมด้วย`;
    styleCell(ws.getCell(r, 1), { bold: true, size: 9, color: C.navyMid, bg: C.navySoft });
    ws.getRow(r).height = 28;
    r++;
  }

  // Signature Footer
  r += 2;
  ws.mergeCells(r, 1, r, 4);
  ws.mergeCells(r, 5, r, 8);
  ws.getCell(r, 1).value = `ลงชื่อผู้ออกแบบ/คำนวณ: ................................................... (${res.meta.designerName})`;
  ws.getCell(r, 5).value = 'ลงชื่อวิศวกรผู้ตรวจสอบ: ...................................................';
  styleCell(ws.getCell(r, 1), { size: 9.5, align: 'center', border: null });
  styleCell(ws.getCell(r, 5), { size: 9.5, align: 'center', border: null });
  ws.getRow(r).height = 24;

  // ==========================================================================
  // SHEET 2: ออกแบบคานร่วม (Strap Beam Design Sheet)
  // ==========================================================================
  const ws2 = wb.addWorksheet('ออกแบบคานร่วม Strap Beam', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  ws2.columns = [
    { width: 8 }, { width: 32 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 22 }, { width: 15 }
  ];

  let r2 = 1;
  ws2.mergeCells(r2, 1, r2, 7);
  ws2.getCell(r2, 1).value = `รายการคำนวณคานร่วม (STRAP BEAM) — ${res.meta.footingName}`;
  styleCell(ws2.getCell(r2, 1), { bold: true, size: 12.5, color: C.white, bg: C.navyDark, align: 'center', border: BORDER_BOX });
  ws2.getRow(r2).height = 28;
  r2 += 2;

  if (!res.strap) {
    ws2.mergeCells(r2, 1, r2, 7);
    ws2.getCell(r2, 1).value = 'รายการนี้ไม่ได้เปิดใช้งานการออกแบบคานร่วม (Strap Beam) — สามารถเปิดโหมดคานร่วมบนหน้าเว็บแล้วส่งออกใหม่ได้ทุกเมื่อ';
    styleCell(ws2.getCell(r2, 1), { bold: true, size: 10, color: C.slateMuted, bg: C.slateZebra, align: 'center' });
    ws2.getRow(r2).height = 36;
  } else {
    const st = res.strap;
    r2 = addSectionHeader(ws2, r2, '1. ข้อมูลคานร่วมและสมดุลน้ำหนักฐานรากข้างเคียง (Equilibrium)', 7);

    const strapRows = [
      ['1.1', 'ระยะห่างศูนย์กลางตอม่อถึงฐานข้างเคียง (Lspan)', st.spanM, 'm', 'ระยะตามแบบผังฐานราก'],
      ['1.2', 'ระยะเยื้องศูนย์จุด CG กลุ่มเสาเข็ม (e = |Xcg|)', st.eStrapM, 'm', st.shiftOutward ? 'เยื้องออกนอกฐาน (เพิ่มแขนรับแรง)' : 'เยื้องเข้าหาฐานข้างเคียง'],
      ['1.3', 'ระยะห่างจุดรองรับจริงของคานร่วม (Lsupport)', st.LsupportM, 'm', st.shiftOutward ? 'Lspan + e' : 'Lspan - e'],
      ['1.4', 'ขนาดหน้าตัดคานร่วม (b × h)', `${st.bStrap} × ${st.hStrap}`, 'cm', `ระยะหุ้ม ${st.coverStrap} cm -> d = ${st.dStrap} cm`],
      ['1.5', 'น้ำหนักคานคอนกรีตเอง (Wbeam)', st.wBeam_t_m, 't/m', `(${st.bStrap}/100)×(${st.hStrap}/100)×2.4`],
      ['1.6', 'น้ำหนักดินเหนือคาน (Wsoil)', st.wSoil_t_m, 't/m', 'รวมน้ำหนักดินถมเหนือคาน'],
      ['1.7', 'น้ำหนักบรรทุกแผ่รวมใช้งาน (Wtotal,serv)', st.wTotal_serv, 't/m', `ประลัย Wu = ${st.wTotal_u} t/m`],
      ['1.8', 'แรงปฏิกิริยาฐานเยื้องศูนย์หลังใส่คานร่วม (Recc)', st.Recc_s, 'ton', `เฉลี่ยต่อต้น = ${st.rPileEccAfter} ton (เกณฑ์ ≤ ${res.materials.pileAllow} ton)`],
      ['1.9', 'แรงปฏิกิริยาฐานข้างเคียงหลังใส่คานร่วม (Radj)', st.Radj_s, 'ton', `เฉลี่ยต่อต้น = ${st.rPileAdjAfter} ton (เกณฑ์ ≤ ${st.adjAllow} ton)`],
      ['1.10', 'ตรวจสอบสมดุลแรงรวม (ΣP - ΣR)', st.checkSumDiff, 'ton', 'ต้องเท่ากับ 0.000 (สมดุล 100%)']
    ];

    strapRows.forEach((row, idx) => {
      const bg = idx % 2 === 1 ? C.slateZebra : C.white;
      ws2.getCell(r2, 1).value = row[0];
      ws2.getCell(r2, 2).value = row[1];
      ws2.mergeCells(r2, 3, r2, 4);
      ws2.getCell(r2, 3).value = row[2];
      ws2.getCell(r2, 5).value = row[3];
      ws2.mergeCells(r2, 6, r2, 7);
      ws2.getCell(r2, 6).value = row[4];
      styleCell(ws2.getCell(r2, 1), { bold: true, size: 9, bg, align: 'center' });
      styleCell(ws2.getCell(r2, 2), { size: 9.5, bg });
      styleCell(ws2.getCell(r2, 3), { bold: true, size: 9.5, color: C.navyMid, bg, align: 'right', numFmt: typeof row[2] === 'number' ? '0.000' : '@' });
      styleCell(ws2.getCell(r2, 5), { size: 9, color: C.slateMuted, bg, align: 'center' });
      styleCell(ws2.getCell(r2, 6), { size: 9, color: C.slateMuted, bg });
      ws2.getRow(r2).height = 20;
      r2++;
    });

    r2++;
    r2 = addSectionHeader(ws2, r2, '2. ตรวจสอบกำลังรับแรงดัดและแรงเฉือนของคานร่วม (Strap Beam Strength Check)', 7);

    const sHeaders = ['ข้อ', 'รายการตรวจสอบคานร่วม', 'ค่าแรงประลัย', 'กำลังต้านทาน', 'หน่วย', 'เหล็กเสริมที่จัดไว้', 'ผลตรวจสอบ'];
    sHeaders.forEach((h, i) => {
      styleCell(ws2.getCell(r2, i + 1), { bold: true, size: 9, color: C.white, bg: C.slateHeader, align: 'center' });
      ws2.getCell(r2, i + 1).value = h;
    });
    ws2.getRow(r2).height = 22;
    r2++;

    const sChecks = [
      ['2.1', 'แรงเสาเข็มฐานเยื้องศูนย์ (หลังมี Strap Beam)', st.rPileEccAfter, res.materials.pileAllow, 'ton/ต้น', `จำนวน ${res.geometry.N} ต้น`, st.strapPileEccOk],
      ['2.2', 'แรงเสาเข็มฐานข้างเคียง (หลังมี Strap Beam)', st.rPileAdjAfter, st.adjAllow, 'ton/ต้น', `จำนวน ${st.adjN} ต้น`, st.strapPileAdjOk],
      ['2.3', 'โมเมนต์ดัดสูงสุดในคานร่วม (Mu vs φMn)', st.Mmax_u, st.strapFlex.phiMn, 't-m', `บน ${st.topBars}-${st.topSize} (As=${st.strapFlex.As} cm²) / ล่าง ${st.botBars}-${st.botSize}`, st.strapFlexOk],
      ['2.4', 'แรงเฉือนสูงสุดในช่วงคานร่วม (Vu vs φVn)', st.Vspan_u, st.phiVn_strap, 'ton', `ปลอก ${st.stirLegs}-${st.stirSize}@${st.stirSpace} cm (φVc=${st.phiVc_strap}, φVs=${st.phiVs_strap})`, st.strapShearOk]
    ];
    sChecks.forEach((sc, idx) => {
      const bg = idx % 2 === 1 ? C.slateZebra : C.white;
      ws2.getCell(r2, 1).value = sc[0];
      ws2.getCell(r2, 2).value = sc[1];
      ws2.getCell(r2, 3).value = sc[2];
      ws2.getCell(r2, 4).value = sc[3];
      ws2.getCell(r2, 5).value = sc[4];
      ws2.getCell(r2, 6).value = sc[5];
      addStatusCell(ws2.getCell(r2, 7), sc[6], `IF(D${r2}>=C${r2},"OK (ผ่าน)","NG (ไม่ผ่าน)")`);
      styleCell(ws2.getCell(r2, 1), { bold: true, size: 9, bg, align: 'center' });
      styleCell(ws2.getCell(r2, 2), { size: 9.5, bg });
      styleCell(ws2.getCell(r2, 3), { bold: true, size: 9.5, bg, align: 'right', numFmt: '0.00' });
      styleCell(ws2.getCell(r2, 4), { bold: true, size: 9.5, color: C.navyMid, bg, align: 'right', numFmt: '0.00' });
      styleCell(ws2.getCell(r2, 5), { size: 9, color: C.slateMuted, bg, align: 'center' });
      styleCell(ws2.getCell(r2, 6), { size: 8.5, color: C.slateMuted, bg });
      ws2.getRow(r2).height = 22;
      r2++;
    });
  }

  // ==========================================================================
  // SHEET 3: เกณฑ์พิจารณาและสูตรอ้างอิง (Engineering Reference & Audit Guide)
  // ==========================================================================
  const ws3 = wb.addWorksheet('เกณฑ์และสูตรอ้างอิง', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  ws3.columns = [{ width: 8 }, { width: 32 }, { width: 58 }];

  let r3 = 1;
  ws3.mergeCells(r3, 1, r3, 3);
  ws3.getCell(r3, 1).value = 'แนวทางการพิจารณาแก้ไขเสาเข็มเยื้องศูนย์และสูตรวิศวกรรมอ้างอิง (ตรวจสอบได้ 100%)';
  styleCell(ws3.getCell(r3, 1), { bold: true, size: 12, color: C.white, bg: C.navyDark, align: 'center' });
  ws3.getRow(r3).height = 28;
  r3 += 2;

  const refRows = [
    ['เกณฑ์ 1', 'เยื้องศูนย์ไม่เกิน 1/10 ของขนาดเสาเข็ม', 'ไม่ต้องขยายฐานราก (หากแรงในเสาเข็มทุกต้นไม่เกินกำลังปลอดภัย Psafe)'],
    ['เกณฑ์ 2', 'เยื้องศูนย์เกิน 1/10 แต่ไม่เกิน 1.0D', 'ขยายขอบฐานรากให้คลุมระยะขอบ ≥ 1.0D รอบเสาเข็มจริง + ตรวจสอบเหล็กเสริมและแรงเฉือน'],
    ['เกณฑ์ 3', 'เยื้องศูนย์มากกว่า 1.0D หรือแรงเข็มเกิน +10%', 'ออกแบบคานร่วม (Strap Beam) เชื่อมฐานข้างเคียง หรือพิจารณาตอกเสาเข็มเสริม (Add-on Pile)'],
    ['เกณฑ์ 4', 'น้ำหนักบรรทุกเพิ่มของเสาเข็มต่อต้น', 'ต้องไม่เกิน +10% ของน้ำหนักบรรทุกปลอดภัย (Rmax ≤ 1.10 × Psafe) และห้ามเกิดแรงถอนหากเข็มไม่ได้ออกแบบรับแรงดึง'],
    ['สูตร 1', 'จุดศูนย์ถ่วงกลุ่มเสาเข็ม (CG)', 'Xcg = (Σ xi) / N ,  Ycg = (Σ yi) / N ,  ex = 0 - Xcg ,  ey = 0 - Ycg'],
    ['สูตร 2', 'แรงปฏิกิริยาเสาเข็ม 2 ต้น (Exact Axis)', 'ฉายโมเมนต์ลงแนวแกนเข็ม L12 -> R1,2 = P/2 ∓ M∥/L12 และส่งโมเมนต์ตั้งฉาก M⊥ เข้าคานคอดิน'],
    ['สูตร 3', 'แรงปฏิกิริยาเสาเข็มกลุ่ม ≥ 3 ต้น (2D Biaxial)', 'Ri = P/N + [(My·Ixx - Mx·Ixy)·x\'i + (Mx·Iyy - My·Ixy)·y\'i] / (Ixx·Iyy - Ixy²), ตรวจสมดุล ΣRi = P'],
    ['สูตร 4', 'แรงเฉือนทางเดียว (One-Way Beam Shear)', 'ตัดระนาบห่างผิวตอม่อ d — หากเสาเข็มคร่อมระนาบเฉือนคิดสัดส่วนแรง fv = 0.5 + xv/dp, เทียบ φVc = φv·0.53·√f\'c·b·d'],
    ['สูตร 5', 'กำลังโมเมนต์ดัด (SDM กฎกระทรวง พ.ศ. 2566)', 'ρ = As/(b·d), ω = ρ·fy/f\'c, φMn = φb·f\'c·b·d²·ω·(1 - 0.59ω), เช็ค As ≥ As,min และ L_avail ≥ Ldh'],
    ['สูตร 6', 'ความลึกประสิทธิผลคานร่วม (Strap Beam)', 'd = h - cover - d_stirrup - d_bar/2 (ระวังเครื่องหมายลบทั้งหมด — ห้ามบวกผิดเหมือนเอกสารตัวอย่างบางฉบับ!)']
  ];
  refRows.forEach((row, idx) => {
    const bg = idx % 2 === 1 ? C.slateZebra : C.white;
    ws3.getCell(r3, 1).value = row[0];
    ws3.getCell(r3, 2).value = row[1];
    ws3.getCell(r3, 3).value = row[2];
    styleCell(ws3.getCell(r3, 1), { bold: true, size: 9.5, bg: C.navySoft, color: C.navyMid, align: 'center' });
    styleCell(ws3.getCell(r3, 2), { bold: true, size: 9.5, bg });
    styleCell(ws3.getCell(r3, 3), { size: 9.5, bg });
    ws3.getRow(r3).height = 24;
    r3++;
  });

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
