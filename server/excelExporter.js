import ExcelJS from 'exceljs';
import { getUnitWeight, calculateWallFinishTakeoff, calculateCeilingTakeoff, calculateAreaSqmTakeoff } from './steelStandards.js';

// ========================================================
// Professional Styled Excel Exporter (Matches Web UI 100%)
// Supports:
//  1) buildBbsWorkbookBuffer(items, offcuts, options)
//  2) buildOffcutsWorkbookBuffer(offcuts, options)
// ========================================================

const FONT_NAME = 'Tahoma';

const COLORS = {
  emeraldDark: 'FF047857',
  emeraldMed: 'FF059669',
  emeraldLight: 'FFD1FAE5',
  emeraldSoft: 'FFECFDF5',
  slateHeader: 'FF1E293B',
  slateSub: 'FF334155',
  slateZebra: 'FFF8FAFC',
  slateBorder: 'FFCBD5E1',
  slateMuted: 'FF64748B',
  amberDark: 'FF92400E',
  amberLight: 'FFFEF3C7',
  amberSoft: 'FFFFFBEB',
  indigoDark: 'FF312E81',
  indigoMed: 'FF4338CA',
  indigoLight: 'FFE0E7FF',
  indigoSoft: 'FFEEF2FF',
  roseDark: 'FFBE123C',
  roseLight: 'FFFFE4E6',
  blueDark: 'FF1D4ED8',
  blueLight: 'FFDBEAFE',
  tealDark: 'FF0F766E',
  tealLight: 'FFCCFBF1',
  white: 'FFFFFFFF',
  textDark: 'FF0F172A'
};

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: COLORS.slateBorder } },
  left: { style: 'thin', color: { argb: COLORS.slateBorder } },
  bottom: { style: 'thin', color: { argb: COLORS.slateBorder } },
  right: { style: 'thin', color: { argb: COLORS.slateBorder } }
};

const TOTAL_BORDER = {
  top: { style: 'medium', color: { argb: COLORS.emeraldMed } },
  left: { style: 'thin', color: { argb: COLORS.slateBorder } },
  bottom: { style: 'double', color: { argb: COLORS.emeraldDark } },
  right: { style: 'thin', color: { argb: COLORS.slateBorder } }
};

const n = (v, d = 2) => {
  const num = Number(v);
  return Number.isFinite(num) ? Number(num.toFixed(d)) : 0;
};

const compareNaturalThai = (a, b) =>
  String(a || '').trim().localeCompare(String(b || '').trim(), 'th', { numeric: true, sensitivity: 'base' });

const getRebarSortRank = (type = '') => {
  const t = String(type || '').toUpperCase().trim();
  const numMatch = t.match(/(\d+(?:\.\d+)?)/);
  const num = numMatch ? parseFloat(numMatch[1]) : 999;
  if (t.startsWith('RB')) return 100 + num;
  if (t.startsWith('DB')) return 200 + num;
  if (t.startsWith('H-') || t.startsWith('H ')) return 300 + num;
  if (t.startsWith('WF')) return 400 + num;
  if (t.startsWith('I-') || t.startsWith('I ')) return 500 + num;
  if (t.includes('SHS') || t.includes('RHS') || t.startsWith('C')) return 600 + num;
  if (t.includes('PVC') || t.includes('ท่อ')) return 700 + num;
  if (t.includes('เพลท')) return 800 + num;
  if (t.includes('คอนกรีต')) return 900 + num;
  return 1000 + num;
};

const getRecordTimestamp = (rec) => {
  if (!rec) return 0;
  if (rec.createdAt) {
    const t = Date.parse(rec.createdAt);
    if (!Number.isNaN(t)) return t;
  }
  const m = String(rec.id || '').match(/(\d{12,14})/);
  if (m) return Number(m[1]);
  if (rec.updatedAt) {
    const t = Date.parse(rec.updatedAt);
    if (!Number.isNaN(t)) return t;
  }
  return 0;
};

const getItemMaxOffcutLength = (item) => {
  if (Array.isArray(item?.offcutPiecesList) && item.offcutPiecesList.length > 0) {
    return Math.max(...item.offcutPiecesList.map(o => Number(o.length) || 0));
  }
  return Number(item?.offcutPerBar) || 0;
};

const formatThaiDateTime = () => {
  try {
    return new Date().toLocaleString('th-TH', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return new Date().toISOString().slice(0, 16).replace('T', ' ');
  }
};

const formatOpeningsText = (openingItems = []) => {
  if (!Array.isArray(openingItems) || openingItems.length === 0) return '-';
  const parts = openingItems
    .filter(o => (Number(o.width) || 0) > 0 && (Number(o.height) || 0) > 0 && (Number(o.qty) || 0) > 0)
    .map(o => `${(o.label || 'ช่องเปิด').trim()} (${Number(o.width)}×${Number(o.height)}×${parseInt(o.qty, 10)})`);
  return parts.length > 0 ? parts.join(', ') : '-';
};

const sortCategoryItems = (items, category = 'all', sortBy = 'size', sortDir = 'asc') => {
  const mul = sortDir === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    let diff = 0;
    if (sortBy === 'name') {
      diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else if (sortBy === 'group') {
      diff = compareNaturalThai(a.group || a.category, b.group || b.category);
    } else if (sortBy === 'time') {
      diff = getRecordTimestamp(a) - getRecordTimestamp(b);
    } else if (sortBy === 'quantity') {
      diff = (Number(a.quantity) || 0) - (Number(b.quantity) || 0);
    } else if (category === 'area_sqm') {
      const ca = calculateAreaSqmTakeoff(a);
      const cb = calculateAreaSqmTakeoff(b);
      if (sortBy === 'workType') diff = compareNaturalThai(ca.areaWorkShortLabel, cb.areaWorkShortLabel);
      else if (sortBy === 'grossArea') diff = ca.grossAreaSqm - cb.grossAreaSqm;
      else if (sortBy === 'openingArea') diff = ca.totalDeductAreaSqm - cb.totalDeductAreaSqm;
      else if (sortBy === 'netArea') diff = ca.netAreaSqm - cb.netAreaSqm;
      else if (sortBy === 'totalArea') diff = ca.totalAreaSqm - cb.totalAreaSqm;
      else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else if (category === 'ceiling') {
      const ca = calculateCeilingTakeoff(a);
      const cb = calculateCeilingTakeoff(b);
      if (sortBy === 'ceilingType') diff = compareNaturalThai(ca.ceilingShortLabel, cb.ceilingShortLabel);
      else if (sortBy === 'netArea') diff = ca.netCeilingAreaSqm - cb.netCeilingAreaSqm;
      else if (sortBy === 'openingArea') diff = ca.openingAreaSqm - cb.openingAreaSqm;
      else if (sortBy === 'boardQty') diff = ca.boardQty - cb.boardQty;
      else if (sortBy === 'frameBars') diff = ca.frameBars - cb.frameBars;
      else if (sortBy === 'paintGallons') {
        diff = (ca.includeCeilingPaint ? ca.ceilingTotalPaintGallons : 0) - (cb.includeCeilingPaint ? cb.ceilingTotalPaintGallons : 0);
      } else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else if (category === 'wall_finish') {
      const ca = calculateWallFinishTakeoff(a);
      const cb = calculateWallFinishTakeoff(b);
      if (sortBy === 'netArea') diff = ca.netWallAreaSqm - cb.netWallAreaSqm;
      else if (sortBy === 'openingArea') diff = ca.openingAreaSqm - cb.openingAreaSqm;
      else if (sortBy === 'brickQty') diff = (ca.includeBrick ? ca.brickQty : 0) - (cb.includeBrick ? cb.brickQty : 0);
      else if (sortBy === 'plasterBags') diff = (ca.includePlaster ? ca.plasterCementBags : 0) - (cb.includePlaster ? cb.plasterCementBags : 0);
      else if (sortBy === 'paintGallons') diff = (ca.includePaint ? ca.totalPaintGallons : 0) - (cb.includePaint ? cb.totalPaintGallons : 0);
      else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else if (category === 'concrete') {
      if (sortBy === 'strength') diff = compareNaturalThai(a.concreteStrength || a.rebarType, b.concreteStrength || b.rebarType);
      else if (sortBy === 'netVolume') diff = (Number(a.netVolume) || 0) - (Number(b.netVolume) || 0);
      else if (sortBy === 'totalVolume') diff = (Number(a.totalVolume) || 0) - (Number(b.totalVolume) || 0);
      else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else if (category === 'plate') {
      if (sortBy === 'size') {
        diff = compareNaturalThai(
          a.rebarType || `${a.plateWidth}x${a.plateLength}x${a.plateThickness}`,
          b.rebarType || `${b.plateWidth}x${b.plateLength}x${b.plateThickness}`
        );
      } else if (sortBy === 'jbolts') {
        diff = (Number(a.totalJBolts) || 0) - (Number(b.totalJBolts) || 0);
      } else if (sortBy === 'weight') {
        diff = Number(a.totalWeightKg ?? a.weightKg ?? 0) - Number(b.totalWeightKg ?? b.weightKg ?? 0);
      } else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else {
      if (sortBy === 'size') {
        diff = getRebarSortRank(a.rebarType || a.barType) - getRebarSortRank(b.rebarType || b.barType);
      } else if (sortBy === 'cutLength') {
        diff = (Number(a.cutLength) || 0) - (Number(b.cutLength) || 0);
      } else if (sortBy === 'offcutLength') {
        diff = getItemMaxOffcutLength(a) - getItemMaxOffcutLength(b);
      } else if (sortBy === 'bars') {
        const ba = Number(a.standardBarsNeeded !== undefined ? a.standardBarsNeeded : (a.barsNeeded || 0));
        const bb = Number(b.standardBarsNeeded !== undefined ? b.standardBarsNeeded : (b.barsNeeded || 0));
        diff = ba - bb;
      } else if (sortBy === 'weight') {
        const wa = Number(a.totalWeightKg !== undefined ? a.totalWeightKg : (a.weightKg || 0));
        const wb = Number(b.totalWeightKg !== undefined ? b.totalWeightKg : (b.weightKg || 0));
        diff = wa - wb;
      }
    }
    if (diff !== 0) return diff * mul;
    return compareNaturalThai(a.label || a.member, b.label || b.member);
  });
};

const sortBbsItems = (items, sortBy = 'size', sortDir = 'asc') => sortCategoryItems(items, 'all', sortBy, sortDir);

const sortOffcuts = (offcuts, sortBy = 'length', sortDir = 'desc') => {
  const mul = sortDir === 'asc' ? 1 : -1;
  return [...offcuts].sort((a, b) => {
    let diff = 0;
    if (sortBy === 'length') {
      diff = (Number(a.length) || 0) - (Number(b.length) || 0);
    } else if (sortBy === 'time') {
      diff = getRecordTimestamp(a) - getRecordTimestamp(b);
    } else if (sortBy === 'name') {
      diff = compareNaturalThai(a.sourceLabel, b.sourceLabel);
    } else if (sortBy === 'size') {
      diff = getRebarSortRank(a.rebarType || a.barType) - getRebarSortRank(b.rebarType || b.barType);
    } else if (sortBy === 'quantity') {
      const qa = a.status === 'used' ? (Number(a.usedQuantity || a.originalQuantity) || 0) : Number(a.quantity ?? 0);
      const qb = b.status === 'used' ? (Number(b.usedQuantity || b.originalQuantity) || 0) : Number(b.quantity ?? 0);
      diff = qa - qb;
    } else if (sortBy === 'weight') {
      diff = (Number(a.weightKg) || 0) - (Number(b.weightKg) || 0);
    }
    if (diff !== 0) return diff * mul;
    return compareNaturalThai(a.sourceLabel, b.sourceLabel);
  });
};

const getSortLabel = (sortBy, sortDir) => {
  const names = {
    size: 'ขนาด/สเปก',
    name: 'ชื่อรายการ (ก-ฮ / T1→T15)',
    group: 'หมวด / กลุ่มงาน',
    time: 'เวลาที่สร้าง',
    cutLength: 'ความยาวตัด',
    offcutLength: 'ความยาวเศษ',
    length: 'ความยาวเศษ',
    bars: 'จำนวนเส้นเต็ม',
    quantity: 'จำนวนชิ้น/ชุด',
    weight: 'น้ำหนักรวม',
    workType: 'ประเภทงาน',
    grossArea: 'พื้นที่เต็ม',
    openingArea: 'หักช่องเปิด',
    netArea: 'พื้นที่สุทธิ',
    totalArea: 'รวมเผื่อ BOQ',
    ceilingType: 'ชนิดฝ้าเพดาน',
    boardQty: 'จำนวนแผ่นฝ้า',
    frameBars: 'โครงคร่าว',
    brickQty: 'จำนวนอิฐ',
    plasterBags: 'ปูนฉาบ (ถุง)',
    paintGallons: 'ปริมาณสี (ก.ล.)',
    strength: 'กำลังอัดคอนกรีต',
    netVolume: 'ปริมาตรสุทธิ',
    totalVolume: 'ปริมาตรรวมสั่ง (คิว)',
    jbolts: 'จำนวน J-Bolt'
  };
  return `${names[sortBy] || 'ชื่อรายการ'} (${sortDir === 'desc' ? 'มาก→น้อย / ยาว→สั้น' : 'น้อย→มาก / สั้น→ยาว'})`;
};

const applyBanner = (ws, totalCols, title, subtitle, bgArgb = COLORS.emeraldDark) => {
  ws.mergeCells(1, 1, 1, totalCols);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: COLORS.white } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 30;

  ws.mergeCells(2, 1, 2, totalCols);
  const subCell = ws.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: FONT_NAME, size: 9, italic: true, color: { argb: 'FFE2E8F0' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateSub } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 20;
};

const styleKpiCard = (ws, startCol, endCol, titleRow, valRow, label, value, bgArgb, accentArgb) => {
  if (endCol > startCol) {
    ws.mergeCells(titleRow, startCol, titleRow, endCol);
    ws.mergeCells(valRow, startCol, valRow, endCol);
  }
  const cLabel = ws.getCell(titleRow, startCol);
  cLabel.value = label;
  cLabel.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.slateMuted } };
  cLabel.alignment = { vertical: 'middle', horizontal: 'center' };

  const cVal = ws.getCell(valRow, startCol);
  cVal.value = value;
  cVal.font = { name: FONT_NAME, size: 12, bold: true, color: { argb: accentArgb } };
  cVal.alignment = { vertical: 'middle', horizontal: 'center' };

  for (let c = startCol; c <= endCol; c++) {
    ws.getCell(titleRow, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    ws.getCell(valRow, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    ws.getCell(titleRow, c).border = {
      top: { style: 'medium', color: { argb: accentArgb } },
      left: c === startCol ? { style: 'thin', color: { argb: COLORS.slateBorder } } : undefined,
      right: c === endCol ? { style: 'thin', color: { argb: COLORS.slateBorder } } : undefined
    };
    ws.getCell(valRow, c).border = {
      bottom: { style: 'thin', color: { argb: COLORS.slateBorder } },
      left: c === startCol ? { style: 'thin', color: { argb: COLORS.slateBorder } } : undefined,
      right: c === endCol ? { style: 'thin', color: { argb: COLORS.slateBorder } } : undefined
    };
  }
};

const getSteelCategoryLabel = (type = '') => {
  const t = String(type || '').toUpperCase().trim();
  if (t.startsWith('RB')) return 'เหล็กเส้นกลม (มอก.20)';
  if (t.startsWith('DB')) return 'เหล็กข้ออ้อย (มอก.24)';
  if (t.startsWith('H-') || t.startsWith('WF') || t.startsWith('I-')) return 'เหล็กรูปพรรณ (มอก.1227)';
  if (t.includes('SHS') || t.includes('RHS') || t.startsWith('C')) return 'เหล็กกล่อง/ตัวซี';
  if (t.includes('PVC') || t.includes('ท่อ')) return 'ท่อ PVC / สุขาภิบาล';
  if (t.includes('เพลท')) return 'เหล็กเพลท & J-Bolt';
  if (t.includes('คอนกรีต')) return 'คอนกรีตผสมเสร็จ';
  return 'วัสดุโครงสร้าง';
};

// ========================================================
// Shared Offcut Inventory Sheet Builder
// ========================================================
function appendOffcutsInventorySheet(wb, allOffcuts, options = {}) {
  const minUsable = Math.max(0.3, Number(options.minUsable) || 1.5);
  const filter = options.filter || 'all';
  const filterType = (options.type || '').toUpperCase().trim();
  const sortBy = options.offcutSortBy || options.sortBy || 'length';
  const sortDir = options.offcutSortDir || options.sortDir || 'desc';

  const availAll = allOffcuts.filter(o => o.status === 'available' && Number(o.quantity ?? 0) > 0);
  const usableList = availAll.filter(o => Number(o.length) >= minUsable);
  const scrapList = availAll.filter(o => Number(o.length) < minUsable);
  const usedList = allOffcuts.filter(o => o.status === 'used');

  const sumPcs = (list, isUsed = false) => list.reduce((s, o) => s + (isUsed ? (Number(o.usedQuantity || o.originalQuantity || o.quantity) || 1) : Number(o.quantity ?? 0)), 0);
  const sumMeters = (list, isUsed = false) => n(list.reduce((s, o) => s + ((Number(o.length) || 0) * (isUsed ? (Number(o.usedQuantity || o.originalQuantity || o.quantity) || 1) : Number(o.quantity ?? 0))), 0));
  const sumKg = (list, isUsed = false) => n(list.reduce((s, o) => {
    if (!isUsed) return s + (Number(o.weightKg) || 0);
    const pcs = Number(o.usedQuantity || o.originalQuantity || o.quantity) || 1;
    const unitW = Number(o.unitWeight) || getUnitWeight(o.rebarType || o.barType, 0.888);
    return s + ((Number(o.length) || 0) * pcs * unitW);
  }, 0));

  const filtered = sortOffcuts(
    allOffcuts.filter(o => {
      const matchStatus =
        filter === 'all' ? true :
        filter === 'usable' ? (o.status === 'available' && Number(o.length) >= minUsable && Number(o.quantity ?? 0) > 0) :
        filter === 'scrap' ? (o.status === 'available' && Number(o.length) < minUsable && Number(o.quantity ?? 0) > 0) :
        filter === 'available' ? (o.status === 'available' && Number(o.quantity ?? 0) > 0) :
        o.status === filter;
      const matchType = !filterType || (o.rebarType || o.barType || '').toUpperCase().trim() === filterType;
      return matchStatus && matchType;
    }),
    sortBy,
    sortDir
  );

  const ws = wb.addWorksheet('คลังเศษเหล็กสะสม', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const filterNames = {
    all: 'ทั้งหมด',
    available: 'เหลืออยู่ทั้งหมด',
    usable: `เศษยาวพร้อมใช้ (≥ ${minUsable} ม.)`,
    scrap: `เศษสั้น/เศษทิ้ง (< ${minUsable} ม.)`,
    used: 'ประวัติที่นำไปใช้แล้ว'
  };

  applyBanner(
    ws,
    13,
    'รายงานคลังเศษเหล็กสะสมและประวัติการนำกลับมาใช้ (Offcut Inventory)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  เกณฑ์เศษยาวพร้อมใช้: ≥ ${minUsable} ม.  |  ตัวกรอง: ${filterNames[filter] || filter}${filterType ? ` (${filterType})` : ''}  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.amberDark
  );

  ws.getRow(3).height = 8;
  ws.getRow(4).height = 18;
  ws.getRow(5).height = 24;
  styleKpiCard(ws, 1, 3, 4, 5, `✅ เศษยาวพร้อมใช้ (≥ ${minUsable} ม.)`, `${sumPcs(usableList)} ท่อน (${sumMeters(usableList)} ม.)`, COLORS.emeraldSoft, COLORS.emeraldDark);
  styleKpiCard(ws, 4, 6, 4, 5, `🗑️ เศษสั้น / เศษทิ้ง (< ${minUsable} ม.)`, `${sumPcs(scrapList)} ท่อน (${sumMeters(scrapList)} ม.)`, COLORS.roseLight, COLORS.roseDark);
  styleKpiCard(ws, 7, 10, 4, 5, '📦 เศษคงเหลือรวมทั้งหมด', `${sumPcs(availAll)} ท่อน • ${sumKg(availAll)} กก.`, COLORS.indigoSoft, COLORS.indigoMed);
  styleKpiCard(ws, 11, 13, 4, 5, '✔️ นำกลับมาใช้แล้ว (ประหยัด)', `${sumPcs(usedList, true)} ท่อน • ${sumKg(usedList, true)} กก.`, COLORS.blueLight, COLORS.blueDark);
  ws.getRow(6).height = 10;

  const headers = [
    'ลำดับ',
    'หมวดงาน',
    'แหล่งที่มา (ชิ้นส่วนต้นทาง)',
    'ชนิดเหล็ก',
    'ความยาวเศษ (ม.)',
    'คงเหลือ (ท่อน)',
    'จำนวนเดิม (ท่อน)',
    'ความยาวรวม (ม.)',
    'น้ำหนักเศษ (กก.)',
    'ประเภท / สถานะ',
    'ป้ายกำกับ',
    'เศษนำไปใช้ที่ไหน',
    'วันที่สร้าง'
  ];

  const headerRow = ws.getRow(7);
  headerRow.height = 30;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.white } };
    const fillCol = idx === 4 ? COLORS.amberDark : (idx === 8 ? COLORS.indigoDark : COLORS.slateHeader);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = { vertical: 'middle', horizontal: idx >= 4 && idx <= 8 ? 'right' : (idx === 0 || idx === 3 || idx === 9 || idx === 12 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const dataStartRow = 8;
  filtered.forEach((o, i) => {
    const rIdx = dataStartRow + i;
    const row = ws.getRow(rIdx);
    const len = n(o.length);
    const isUsed = o.status === 'used';
    const curQty = isUsed ? 0 : Number(o.quantity ?? 0);
    const origQty = Number(o.originalQuantity || o.usedQuantity || o.quantity || 1);
    const totalLen = n(len * curQty);
    const unitW = Number(o.unitWeight) || getUnitWeight(o.rebarType || o.barType, 0.888);
    const weightKg = isUsed ? 0 : n(o.weightKg !== undefined ? o.weightKg : (totalLen * unitW));
    const isUsable = !isUsed && len >= minUsable;
    const statusLabel = isUsed
      ? '✔️ นำไปใช้แล้ว'
      : (isUsable ? '✅ เศษยาวพร้อมใช้' : '🗑️ เศษสั้น/เศษทิ้ง');
    const usedForText = (o.usedFor || '').trim() || (Array.isArray(o.usages) && o.usages.length > 0
      ? o.usages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', ')
      : '-');
    const dateStr = o.createdAt ? String(o.createdAt).split('T')[0] : '-';

    const vals = [
      i + 1,
      o.group || '-',
      o.sourceLabel || '-',
      (o.rebarType || o.barType || '-').toUpperCase(),
      len,
      curQty,
      origQty,
      totalLen,
      weightKg,
      statusLabel,
      o.reservedIntent ? '🎯 จงใจเหลือเก็บไว้ใช้' : '-',
      usedForText,
      dateStr
    ];

    const zebraBg = i % 2 === 1 ? COLORS.slateZebra : COLORS.white;
    vals.forEach((v, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = v;
      cell.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.textDark } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    });

    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(4).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
    row.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };

    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(5).numFmt = '#,##0.00';
    row.getCell(5).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: isUsed ? COLORS.slateMuted : (isUsable ? COLORS.emeraldDark : COLORS.roseDark) } };

    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(6).numFmt = '#,##0';
    row.getCell(6).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: curQty > 0 ? COLORS.emeraldDark : COLORS.slateMuted } };

    row.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(7).numFmt = '#,##0';

    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(8).numFmt = '#,##0.00';

    row.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(9).numFmt = '#,##0.00';
    row.getCell(9).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoMed } };

    // Status pill color
    const stCell = row.getCell(10);
    stCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (isUsed) {
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blueLight } };
      stCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.blueDark } };
    } else if (isUsable) {
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldLight } };
      stCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.emeraldDark } };
    } else {
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.roseLight } };
      stCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.roseDark } };
    }

    const tagCell = row.getCell(11);
    tagCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (o.reservedIntent) {
      tagCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberLight } };
      tagCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.amberDark } };
    } else {
      tagCell.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateMuted } };
    }

    row.getCell(13).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(13).font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateMuted } };

    const maxTextLen = Math.max(String(o.sourceLabel || '').length, usedForText.length);
    row.height = maxTextLen > 45 ? 32 : 23;
  });

  // Footer Total Row with real Excel SUM formulas
  const dataEndRow = dataStartRow + filtered.length - 1;
  const totalRowIdx = dataEndRow + 1;
  const totalRow = ws.getRow(totalRowIdx);
  totalRow.height = 26;
  ws.mergeCells(totalRowIdx, 1, totalRowIdx, 5);
  totalRow.getCell(1).value = `รวมรายการคลังเศษที่แสดง (${filtered.length} รายการ)`;
  totalRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };

  if (filtered.length > 0) {
    totalRow.getCell(6).value = { formula: `SUM(F${dataStartRow}:F${dataEndRow})` };
    totalRow.getCell(7).value = { formula: `SUM(G${dataStartRow}:G${dataEndRow})` };
    totalRow.getCell(8).value = { formula: `SUM(H${dataStartRow}:H${dataEndRow})` };
    totalRow.getCell(9).value = { formula: `SUM(I${dataStartRow}:I${dataEndRow})` };
  } else {
    totalRow.getCell(6).value = 0;
    totalRow.getCell(7).value = 0;
    totalRow.getCell(8).value = 0;
    totalRow.getCell(9).value = 0;
  }

  for (let c = 1; c <= 13; c++) {
    const cell = totalRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 6 && c <= 9) cell.alignment = { vertical: 'middle', horizontal: 'right' };
  }
  totalRow.getCell(6).numFmt = '#,##0';
  totalRow.getCell(7).numFmt = '#,##0';
  totalRow.getCell(8).numFmt = '#,##0.00';
  totalRow.getCell(9).numFmt = '#,##0.00';

  ws.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, dataEndRow), column: 13 } };
  ws.columns = [
    { width: 7 },  // ลำดับ
    { width: 26 }, // หมวดงาน
    { width: 34 }, // แหล่งที่มา
    { width: 12 }, // ชนิดเหล็ก
    { width: 15 }, // ความยาวเศษ
    { width: 14 }, // คงเหลือ
    { width: 14 }, // จำนวนเดิม
    { width: 16 }, // ความยาวรวม
    { width: 16 }, // น้ำหนักเศษ
    { width: 19 }, // สถานะ
    { width: 21 }, // ป้ายกำกับ
    { width: 32 }, // นำไปใช้ที่ไหน
    { width: 13 }  // วันที่
  ];

  return ws;
}

// ========================================================
// Dedicated Non-Linear Category Sheet Builders
// (area_sqm, ceiling, wall_finish, concrete, plate)
// ========================================================

function appendAreaSqmSheets(wb, rawItems = [], opts = {}) {
  const sortBy = opts.sortBy || 'name';
  const sortDir = opts.sortDir || 'asc';
  const groupFilter = opts.groupFilter || '';
  const includeSummarySheet = Boolean(opts.includeSummarySheet);
  const items = sortCategoryItems(rawItems, 'area_sqm', sortBy, sortDir);

  let totalGross = 0;
  let totalDeduct = 0;
  let totalNet = 0;
  let totalBoq = 0;
  const computed = items.map(it => {
    const af = calculateAreaSqmTakeoff(it);
    totalGross += af.grossAreaSqm;
    totalDeduct += af.totalDeductAreaSqm;
    totalNet += af.netAreaSqm;
    totalBoq += af.totalAreaSqm;
    return { item: it, af };
  });

  const ws = wb.addWorksheet('รายการงานตารางเมตร', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  const totalCols = 13;
  applyBanner(
    ws,
    totalCols,
    '📐 รายการถอดปริมาณงานคิดเป็นตารางเมตร (ผนัง / ฝ้า / ทาสี / พื้น)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  จำนวน ${items.length} รายการ  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.indigoDark
  );

  ws.getRow(3).height = 8;
  ws.getRow(4).height = 18;
  ws.getRow(5).height = 24;
  styleKpiCard(ws, 1, 2, 4, 5, '📋 จำนวนรายการ', `${items.length} รายการ`, COLORS.slateZebra, COLORS.slateHeader);
  styleKpiCard(ws, 3, 5, 4, 5, '📏 พื้นที่เต็มรวม', `${n(totalGross).toLocaleString('en-US')} ตร.ม.`, COLORS.blueLight, COLORS.blueDark);
  styleKpiCard(ws, 6, 8, 4, 5, '🚪 หักช่องเปิดรวม', `-${n(totalDeduct).toLocaleString('en-US')} ตร.ม.`, COLORS.roseLight, COLORS.roseDark);
  styleKpiCard(ws, 9, 10, 4, 5, '📐 พื้นที่สุทธิรวม', `${n(totalNet).toLocaleString('en-US')} ตร.ม.`, COLORS.indigoSoft, COLORS.indigoMed);
  styleKpiCard(ws, 11, 13, 4, 5, '✅ รวมเผื่อสั่ง / BOQ', `${n(totalBoq).toLocaleString('en-US')} ตร.ม.`, COLORS.emeraldSoft, COLORS.emeraldDark);
  ws.getRow(6).height = 10;

  const headers = [
    'ลำดับ', 'หมวด / กลุ่มงาน', 'ชื่อรายการ', 'ประเภทงาน', 'ขนาด (ก×ส ม.)',
    'จำนวน×ด้าน', 'พื้นที่เต็ม (ตร.ม.)', 'หักช่องเปิด (ตร.ม.)', 'รายละเอียดช่องเปิดที่หัก',
    'พื้นที่สุทธิ (ตร.ม.)', 'เผื่อ (%)', 'รวมเผื่อ BOQ (ตร.ม.)', 'หมายเหตุ'
  ];
  const hRow = ws.getRow(7);
  hRow.height = 30;
  headers.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
    const fillCol = i === 7 ? COLORS.roseDark : (i === 9 ? COLORS.indigoDark : (i === 11 ? COLORS.emeraldDark : COLORS.slateHeader));
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = { vertical: 'middle', horizontal: (i === 6 || i === 7 || i === 9 || i === 10 || i === 11) ? 'right' : (i === 0 || i === 4 || i === 5 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const dataStart = 8;
  let curRow = dataStart;
  if (computed.length === 0) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    const emptyCell = ws.getCell(curRow, 1);
    emptyCell.value = 'ไม่มีรายการงานคิดเป็นตารางเมตรตามตัวกรองที่เลือก';
    emptyCell.font = { name: FONT_NAME, size: 10, italic: true, color: { argb: COLORS.slateMuted } };
    emptyCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(curRow).height = 28;
    for (let c = 1; c <= totalCols; c++) ws.getCell(curRow, c).border = THIN_BORDER;
    curRow++;
  } else {
    computed.forEach(({ item, af }, idx) => {
      const row = ws.getRow(curRow);
      const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const openingText = formatOpeningsText(af.openingItems);
      const noteText = (item.usedFor || item.note || '-').trim() || '-';
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานตารางเมตร').trim(),
        (item.label || item.member || 'รายการพื้นที่').trim(),
        af.areaWorkShortLabel,
        `${af.areaWidth} × ${af.areaHeight}`,
        `${af.quantity} × ${af.areaSides} ด้าน`,
        af.grossAreaSqm,
        af.totalDeductAreaSqm,
        openingText,
        af.netAreaSqm,
        af.areaWastePercent,
        af.totalAreaSqm,
        noteText
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = {
          vertical: 'middle',
          horizontal: (cIdx === 6 || cIdx === 7 || cIdx === 9 || cIdx === 10 || cIdx === 11) ? 'right' : (cIdx === 0 || cIdx === 4 || cIdx === 5 ? 'center' : 'left'),
          wrapText: true
        };
      });
      row.getCell(3).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.textDark } };
      row.getCell(4).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.indigoMed } };
      row.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoSoft } };
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0.00';
      if (af.totalDeductAreaSqm > 0) row.getCell(8).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.roseDark } };
      if (openingText !== '-') row.getCell(9).font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateMuted } };
      row.getCell(10).numFmt = '#,##0.00';
      row.getCell(10).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.indigoDark } };
      row.getCell(11).numFmt = '0.0"%"';
      row.getCell(12).numFmt = '#,##0.00';
      row.getCell(12).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
      row.height = Math.max(24, Math.min(52, Math.ceil(openingText.length / 32) * 16 + 10));
      curRow++;
    });
  }

  const dataEnd = dataStart + computed.length - 1;
  const totRow = ws.getRow(curRow);
  totRow.height = 28;
  ws.mergeCells(curRow, 1, curRow, 6);
  totRow.getCell(1).value = `รวมพื้นที่ทั้งหมด (${computed.length} รายการ)`;
  totRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  if (computed.length > 0) {
    totRow.getCell(7).value = { formula: `SUM(G${dataStart}:G${dataEnd})` };
    totRow.getCell(8).value = { formula: `SUM(H${dataStart}:H${dataEnd})` };
    totRow.getCell(9).value = '-';
    totRow.getCell(10).value = { formula: `SUM(J${dataStart}:J${dataEnd})` };
    totRow.getCell(11).value = '-';
    totRow.getCell(12).value = { formula: `SUM(L${dataStart}:L${dataEnd})` };
    totRow.getCell(13).value = '';
  } else {
    totRow.getCell(7).value = 0;
    totRow.getCell(8).value = 0;
    totRow.getCell(9).value = '-';
    totRow.getCell(10).value = 0;
    totRow.getCell(11).value = '-';
    totRow.getCell(12).value = 0;
    totRow.getCell(13).value = '';
  }
  for (let c = 1; c <= totalCols; c++) {
    const cell = totRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoLight } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoDark } };
    cell.border = TOTAL_BORDER;
    if (c === 7 || c === 8 || c === 10 || c === 12) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    if (c === 9 || c === 11) cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  totRow.getCell(7).numFmt = '#,##0.00';
  totRow.getCell(8).numFmt = '#,##0.00';
  totRow.getCell(10).numFmt = '#,##0.00';
  totRow.getCell(12).numFmt = '#,##0.00';

  ws.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, dataEnd), column: totalCols } };
  ws.columns = [
    { width: 7 }, { width: 25 }, { width: 28 }, { width: 18 }, { width: 14 },
    { width: 13 }, { width: 15 }, { width: 15 }, { width: 34 },
    { width: 16 }, { width: 10 }, { width: 18 }, { width: 22 }
  ];

  if (includeSummarySheet) {
    const wsS = wb.addWorksheet('สรุปงานตร.ม. แยกประเภท-หมวด', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const sCols = 6;
    applyBanner(
      wsS,
      sCols,
      '📊 สรุปปริมาณงานคิดเป็นตารางเมตร แยกตามประเภทงานและหมวดงาน (BOQ Summary)',
      `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  รวม ${computed.length} รายการ`,
      COLORS.indigoDark
    );

    const writeSummaryBlock = (startRow, title, rowsList) => {
      let r = startRow;
      wsS.mergeCells(r, 1, r, sCols);
      const tCell = wsS.getCell(r, 1);
      tCell.value = title;
      tCell.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: COLORS.indigoDark } };
      tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoLight } };
      tCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      for (let c = 1; c <= sCols; c++) wsS.getCell(r, c).border = THIN_BORDER;
      wsS.getRow(r).height = 25;
      r++;

      const sh = ['ประเภท / หมวดงาน', 'จำนวนรายการ', 'พื้นที่เต็ม (ตร.ม.)', 'หักช่องเปิด (ตร.ม.)', 'พื้นที่สุทธิ (ตร.ม.)', 'รวมเผื่อ BOQ (ตร.ม.)'];
      const hr = wsS.getRow(r);
      hr.height = 26;
      sh.forEach((h, i) => {
        const cell = hr.getCell(i + 1);
        cell.value = h;
        cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 5 ? COLORS.emeraldDark : COLORS.slateSub } };
        cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'right', wrapText: true };
        cell.border = THIN_BORDER;
      });
      r++;

      const blkStart = r;
      if (rowsList.length === 0) {
        wsS.mergeCells(r, 1, r, sCols);
        wsS.getCell(r, 1).value = 'ไม่มีข้อมูล';
        wsS.getCell(r, 1).alignment = { vertical: 'middle', horizontal: 'center' };
        wsS.getRow(r).height = 22;
        for (let c = 1; c <= sCols; c++) wsS.getCell(r, c).border = THIN_BORDER;
        r++;
      } else {
        rowsList.forEach((entry, idx) => {
          const row = wsS.getRow(r);
          row.height = 23;
          const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
          const vals = [entry.label, entry.count, n(entry.gross), n(entry.deduct), n(entry.net), n(entry.boq)];
          vals.forEach((v, ci) => {
            const cell = row.getCell(ci + 1);
            cell.value = v;
            cell.font = { name: FONT_NAME, size: 10, bold: ci === 0 || ci === 5, color: { argb: ci === 5 ? COLORS.emeraldDark : COLORS.textDark } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
            cell.border = THIN_BORDER;
            cell.alignment = { vertical: 'middle', horizontal: ci === 0 ? 'left' : 'right' };
          });
          row.getCell(2).numFmt = '#,##0';
          row.getCell(3).numFmt = '#,##0.00';
          row.getCell(4).numFmt = '#,##0.00';
          row.getCell(5).numFmt = '#,##0.00';
          row.getCell(6).numFmt = '#,##0.00';
          r++;
        });
      }

      const blkEnd = blkStart + rowsList.length - 1;
      const tr = wsS.getRow(r);
      tr.height = 26;
      tr.getCell(1).value = 'รวมทั้งหมด';
      tr.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
      if (rowsList.length > 0) {
        tr.getCell(2).value = { formula: `SUM(B${blkStart}:B${blkEnd})` };
        tr.getCell(3).value = { formula: `SUM(C${blkStart}:C${blkEnd})` };
        tr.getCell(4).value = { formula: `SUM(D${blkStart}:D${blkEnd})` };
        tr.getCell(5).value = { formula: `SUM(E${blkStart}:E${blkEnd})` };
        tr.getCell(6).value = { formula: `SUM(F${blkStart}:F${blkEnd})` };
      } else {
        for (let c = 2; c <= 6; c++) tr.getCell(c).value = 0;
      }
      for (let c = 1; c <= sCols; c++) {
        const cell = tr.getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
        cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
        cell.border = TOTAL_BORDER;
        if (c >= 2) cell.alignment = { vertical: 'middle', horizontal: 'right' };
      }
      tr.getCell(2).numFmt = '#,##0';
      tr.getCell(3).numFmt = '#,##0.00';
      tr.getCell(4).numFmt = '#,##0.00';
      tr.getCell(5).numFmt = '#,##0.00';
      tr.getCell(6).numFmt = '#,##0.00';
      return r + 2;
    };

    const byType = new Map();
    const byGroup = new Map();
    computed.forEach(({ item, af }) => {
      const tk = af.areaWorkShortLabel || 'งานพื้นที่';
      const tv = byType.get(tk) || { label: tk, count: 0, gross: 0, deduct: 0, net: 0, boq: 0 };
      tv.count += 1; tv.gross += af.grossAreaSqm; tv.deduct += af.totalDeductAreaSqm; tv.net += af.netAreaSqm; tv.boq += af.totalAreaSqm;
      byType.set(tk, tv);

      const gk = (item.group || item.category || 'งานตารางเมตร').trim();
      const gv = byGroup.get(gk) || { label: gk, count: 0, gross: 0, deduct: 0, net: 0, boq: 0 };
      gv.count += 1; gv.gross += af.grossAreaSqm; gv.deduct += af.totalDeductAreaSqm; gv.net += af.netAreaSqm; gv.boq += af.totalAreaSqm;
      byGroup.set(gk, gv);
    });

    const nextR = writeSummaryBlock(4, '📐 1. สรุปแยกตามประเภทงาน (ผนัง / ฝ้า / ทาสี / พื้น)', Array.from(byType.values()));
    writeSummaryBlock(nextR, '🏗️ 2. สรุปแยกตามหมวด / กลุ่มงาน', Array.from(byGroup.values()));
    wsS.columns = [{ width: 32 }, { width: 15 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 20 }];
  }
}

function appendCeilingSheets(wb, rawItems = [], opts = {}) {
  const sortBy = opts.sortBy || 'name';
  const sortDir = opts.sortDir || 'asc';
  const groupFilter = opts.groupFilter || '';
  const includeSummarySheet = Boolean(opts.includeSummarySheet);
  const items = sortCategoryItems(rawItems, 'ceiling', sortBy, sortDir);

  let totalNet = 0, totalBoards = 0, totalFrames = 0, totalAngles = 0, totalPaintGal = 0;
  const computed = items.map(it => {
    const cf = calculateCeilingTakeoff(it);
    totalNet += cf.netCeilingAreaSqm;
    totalBoards += cf.boardQty;
    totalFrames += cf.frameBars;
    totalAngles += cf.wallAngleBars;
    totalPaintGal += cf.includeCeilingPaint ? cf.ceilingTotalPaintGallons : 0;
    return { item: it, cf };
  });

  const ws = wb.addWorksheet('รายการงานฝ้าเพดาน', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  const totalCols = 15;
  applyBanner(
    ws,
    totalCols,
    '🏠 รายการถอดปริมาณงานฝ้าเพดาน (Ceiling Takeoff BOQ)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  จำนวน ${items.length} รายการ  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.tealDark
  );

  ws.getRow(3).height = 8;
  ws.getRow(4).height = 18;
  ws.getRow(5).height = 24;
  styleKpiCard(ws, 1, 3, 4, 5, '📋 จำนวนรายการ', `${items.length} รายการ`, COLORS.slateZebra, COLORS.slateHeader);
  styleKpiCard(ws, 4, 6, 4, 5, '📐 พื้นที่ฝ้าสุทธิรวม', `${n(totalNet).toLocaleString('en-US')} ตร.ม.`, COLORS.tealLight, COLORS.tealDark);
  styleKpiCard(ws, 7, 9, 4, 5, '🧩 แผ่นฝ้าที่ต้องสั่ง', `${totalBoards.toLocaleString('en-US')} แผ่น/เส้น`, COLORS.emeraldSoft, COLORS.emeraldDark);
  styleKpiCard(ws, 10, 12, 4, 5, '📏 โครงคร่าว / ฉากริม', `${totalFrames.toLocaleString('en-US')} / ${totalAngles.toLocaleString('en-US')} เส้น`, COLORS.blueLight, COLORS.blueDark);
  styleKpiCard(ws, 13, 15, 4, 5, '🎨 สีทาฝ้ารวม', `${n(totalPaintGal).toLocaleString('en-US')} ก.ล. (${n(totalPaintGal / 5, 1)} ถัง)`, COLORS.indigoSoft, COLORS.indigoMed);
  ws.getRow(6).height = 10;

  const headers = [
    'ลำดับ', 'หมวด / กลุ่มงาน', 'ชื่อห้อง / แนวฝ้า', 'ชนิดฝ้าเพดาน', 'ขนาด (ก×ย ม.)',
    'จำนวน (ห้อง)', 'หักช่องเปิด (ตร.ม.)', 'รายละเอียดช่องเปิด', 'พื้นที่สุทธิ (ตร.ม.)',
    'แผ่นฝ้า (แผ่น/เส้น)', 'โครงคร่าว (เส้น)', 'ฉากริม (เส้น)', 'สกรู (ตัว)',
    'ปูนฉาบรอยต่อ (กก.)', 'สีทาฝ้ารวม (ก.ล.)'
  ];
  const hRow = ws.getRow(7);
  hRow.height = 30;
  headers.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
    const fillCol = i === 8 ? COLORS.tealDark : (i === 9 ? COLORS.emeraldDark : COLORS.slateHeader);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = { vertical: 'middle', horizontal: (i >= 5 && i !== 7) ? 'right' : (i === 0 || i === 4 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const dataStart = 8;
  let curRow = dataStart;
  if (computed.length === 0) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    ws.getCell(curRow, 1).value = 'ไม่มีรายการงานฝ้าเพดานตามตัวกรองที่เลือก';
    ws.getCell(curRow, 1).font = { name: FONT_NAME, size: 10, italic: true, color: { argb: COLORS.slateMuted } };
    ws.getCell(curRow, 1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(curRow).height = 28;
    for (let c = 1; c <= totalCols; c++) ws.getCell(curRow, c).border = THIN_BORDER;
    curRow++;
  } else {
    computed.forEach(({ item, cf }, idx) => {
      const row = ws.getRow(curRow);
      const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const openingText = formatOpeningsText(cf.openingItems);
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานฝ้าเพดาน').trim(),
        (item.label || item.member || 'ฝ้าเพดาน').trim(),
        cf.ceilingShortLabel,
        `${cf.ceilingWidth} × ${cf.ceilingLength}`,
        cf.quantity,
        cf.openingAreaSqm,
        openingText,
        cf.netCeilingAreaSqm,
        cf.boardQty,
        cf.frameBars,
        cf.wallAngleBars,
        cf.screwQty,
        cf.compoundKg || 0,
        cf.includeCeilingPaint ? cf.ceilingTotalPaintGallons : 0
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: (cIdx >= 5 && cIdx !== 7) ? 'right' : (cIdx === 0 || cIdx === 4 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(3).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.textDark } };
      row.getCell(4).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.tealDark } };
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(9).numFmt = '#,##0.00';
      row.getCell(9).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.tealDark } };
      row.getCell(10).numFmt = '#,##0';
      row.getCell(10).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.emeraldDark } };
      row.getCell(11).numFmt = '#,##0';
      row.getCell(12).numFmt = '#,##0';
      row.getCell(13).numFmt = '#,##0';
      row.getCell(14).numFmt = '#,##0.00';
      row.getCell(15).numFmt = '#,##0.00';
      row.height = Math.max(24, Math.min(48, Math.ceil(openingText.length / 28) * 16 + 10));
      curRow++;
    });
  }

  const dataEnd = dataStart + computed.length - 1;
  const totRow = ws.getRow(curRow);
  totRow.height = 28;
  ws.mergeCells(curRow, 1, curRow, 5);
  totRow.getCell(1).value = `รวมงานฝ้าเพดานทั้งหมด (${computed.length} รายการ)`;
  totRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  const sumCols = [[6, 'F'], [7, 'G'], [9, 'I'], [10, 'J'], [11, 'K'], [12, 'L'], [13, 'M'], [14, 'N'], [15, 'O']];
  totRow.getCell(8).value = '-';
  sumCols.forEach(([c, colLetter]) => {
    totRow.getCell(c).value = computed.length > 0 ? { formula: `SUM(${colLetter}${dataStart}:${colLetter}${dataEnd})` } : 0;
  });
  for (let c = 1; c <= totalCols; c++) {
    const cell = totRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.tealLight } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.tealDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 6 && c !== 8) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    if (c === 8) cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  totRow.getCell(6).numFmt = '#,##0';
  totRow.getCell(7).numFmt = '#,##0.00';
  totRow.getCell(9).numFmt = '#,##0.00';
  totRow.getCell(10).numFmt = '#,##0';
  totRow.getCell(11).numFmt = '#,##0';
  totRow.getCell(12).numFmt = '#,##0';
  totRow.getCell(13).numFmt = '#,##0';
  totRow.getCell(14).numFmt = '#,##0.00';
  totRow.getCell(15).numFmt = '#,##0.00';

  ws.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, dataEnd), column: totalCols } };
  ws.columns = [
    { width: 7 }, { width: 24 }, { width: 26 }, { width: 22 }, { width: 14 },
    { width: 12 }, { width: 14 }, { width: 26 }, { width: 15 },
    { width: 15 }, { width: 14 }, { width: 13 }, { width: 12 }, { width: 15 }, { width: 14 }
  ];

  if (includeSummarySheet) {
    const wsS = wb.addWorksheet('สรุปสั่งซื้อวัสดุฝ้าเพดาน', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const sCols = 8;
    applyBanner(
      wsS,
      sCols,
      '🏠 สรุปยอดสั่งซื้อวัสดุงานฝ้าเพดาน แยกตามชนิดฝ้า (BOQ Summary)',
      `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  รวม ${computed.length} รายการ`,
      COLORS.tealDark
    );

    const byType = new Map();
    computed.forEach(({ cf }) => {
      const k = cf.ceilingLabel || cf.ceilingShortLabel;
      const cur = byType.get(k) || { label: k, net: 0, boards: 0, frames: 0, angles: 0, screws: 0, compound: 0, paint: 0 };
      cur.net += cf.netCeilingAreaSqm;
      cur.boards += cf.boardQty;
      cur.frames += cf.frameBars;
      cur.angles += cf.wallAngleBars;
      cur.screws += cf.screwQty;
      cur.compound += cf.compoundKg || 0;
      cur.paint += cf.includeCeilingPaint ? cf.ceilingTotalPaintGallons : 0;
      byType.set(k, cur);
    });
    const rows = Array.from(byType.values());

    const sh = ['ชนิดฝ้าเพดาน', 'พื้นที่สุทธิ (ตร.ม.)', 'แผ่นฝ้า (แผ่น/เส้น)', 'โครงคร่าว (เส้น)', 'ฉากริม (เส้น)', 'สกรู (ตัว)', 'ปูนฉาบรอยต่อ (กก.)', 'สีทาฝ้า (ก.ล.)'];
    const hr = wsS.getRow(5);
    hr.height = 28;
    sh.forEach((h, i) => {
      const cell = hr.getCell(i + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 2 ? COLORS.tealDark : COLORS.slateHeader } };
      cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'right', wrapText: true };
      cell.border = THIN_BORDER;
    });

    const startR = 6;
    let r = startR;
    rows.forEach((entry, idx) => {
      const row = wsS.getRow(r);
      row.height = 24;
      const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [entry.label, n(entry.net), entry.boards, entry.frames, entry.angles, entry.screws, n(entry.compound), n(entry.paint)];
      vals.forEach((v, ci) => {
        const cell = row.getCell(ci + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 10, bold: ci === 0 || ci === 2, color: { argb: ci === 2 ? COLORS.tealDark : COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: ci === 0 ? 'left' : 'right' };
      });
      row.getCell(2).numFmt = '#,##0.00';
      row.getCell(3).numFmt = '#,##0';
      row.getCell(4).numFmt = '#,##0';
      row.getCell(5).numFmt = '#,##0';
      row.getCell(6).numFmt = '#,##0';
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0.00';
      r++;
    });

    const endR = startR + rows.length - 1;
    const tr = wsS.getRow(r);
    tr.height = 26;
    tr.getCell(1).value = 'รวมทั้งหมด';
    tr.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    ['B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach((col, i) => {
      tr.getCell(i + 2).value = rows.length > 0 ? { formula: `SUM(${col}${startR}:${col}${endR})` } : 0;
    });
    for (let c = 1; c <= sCols; c++) {
      const cell = tr.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.tealLight } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.tealDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 2) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
    tr.getCell(2).numFmt = '#,##0.00';
    tr.getCell(3).numFmt = '#,##0';
    tr.getCell(4).numFmt = '#,##0';
    tr.getCell(5).numFmt = '#,##0';
    tr.getCell(6).numFmt = '#,##0';
    tr.getCell(7).numFmt = '#,##0.00';
    tr.getCell(8).numFmt = '#,##0.00';
    wsS.columns = [{ width: 34 }, { width: 17 }, { width: 17 }, { width: 15 }, { width: 14 }, { width: 13 }, { width: 17 }, { width: 15 }];
  }
}

function appendWallFinishSheets(wb, rawItems = [], opts = {}) {
  const sortBy = opts.sortBy || 'name';
  const sortDir = opts.sortDir || 'asc';
  const groupFilter = opts.groupFilter || '';
  const includeSummarySheet = Boolean(opts.includeSummarySheet);
  const items = sortCategoryItems(rawItems, 'wall_finish', sortBy, sortDir);

  let totalNet = 0, totalBricks = 0, totalMortar = 0, totalPlaster = 0, totalPaintArea = 0, totalPaintGal = 0;
  const computed = items.map(it => {
    const wf = calculateWallFinishTakeoff(it);
    totalNet += wf.netWallAreaSqm;
    if (wf.includeBrick) { totalBricks += wf.brickQty; totalMortar += wf.mortarCementBags; }
    if (wf.includePlaster) { totalPlaster += wf.plasterCementBags; }
    if (wf.includePaint) { totalPaintArea += wf.paintAreaSqm; totalPaintGal += wf.totalPaintGallons; }
    return { item: it, wf };
  });

  const ws = wb.addWorksheet('รายการก่อ-ฉาบ-ทาสี', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  const totalCols = 17;
  applyBanner(
    ws,
    totalCols,
    '🧱🎨 รายการถอดปริมาณงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (BOQ สถาปัตย์)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  จำนวน ${items.length} รายการ  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.roseDark
  );

  ws.getRow(3).height = 8;
  ws.getRow(4).height = 18;
  ws.getRow(5).height = 24;
  styleKpiCard(ws, 1, 3, 4, 5, '📐 พื้นที่ผนังสุทธิรวม', `${n(totalNet).toLocaleString('en-US')} ตร.ม.`, COLORS.roseLight, COLORS.roseDark);
  styleKpiCard(ws, 4, 6, 4, 5, '🧱 จำนวนอิฐสั่งซื้อรวม', `${totalBricks.toLocaleString('en-US')} ก้อน/แผ่น`, COLORS.amberSoft, COLORS.amberDark);
  styleKpiCard(ws, 7, 10, 4, 5, '🪣 ปูนก่อ + ปูนฉาบ', `ก่อ ${Math.ceil(totalMortar)} ถุง • ฉาบ ${Math.ceil(totalPlaster)} ถุง`, COLORS.emeraldSoft, COLORS.emeraldDark);
  styleKpiCard(ws, 11, 13, 4, 5, '🖌️ พื้นที่ทาสีรวม', `${n(totalPaintArea).toLocaleString('en-US')} ตร.ม.`, COLORS.blueLight, COLORS.blueDark);
  styleKpiCard(ws, 14, 17, 4, 5, '🎨 ปริมาณสีรวม (รองพื้น+ทับหน้า)', `${n(totalPaintGal).toLocaleString('en-US')} ก.ล. (${n(totalPaintGal / 5, 1)} ถัง 5ก.ล.)`, COLORS.indigoSoft, COLORS.indigoMed);
  ws.getRow(6).height = 10;

  const headers = [
    'ลำดับ', 'หมวด / กลุ่มงาน', 'ชื่อผนัง / รายการ', 'ขนาด (ย×ส ม.)', 'จำนวน (แผง)',
    'หักช่องเปิด (ตร.ม.)', 'รายละเอียดช่องเปิดที่หัก', 'พื้นที่สุทธิ (ตร.ม.)', 'ชนิดอิฐ',
    'จำนวนอิฐ (ก้อน/แผ่น)', 'ปูนก่อ (ถุง)', 'พื้นที่ฉาบ (ตร.ม.)', 'ปูนฉาบ (ถุง)',
    'พื้นที่ทาสี (ตร.ม.)', 'สีรองพื้น (ก.ล.)', 'สีทับหน้า (ก.ล.)', 'หมายเหตุ'
  ];
  const hRow = ws.getRow(7);
  hRow.height = 30;
  headers.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
    const fillCol = i === 7 ? COLORS.roseDark : (i === 9 ? COLORS.amberDark : (i === 14 || i === 15 ? COLORS.indigoDark : COLORS.slateHeader));
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = { vertical: 'middle', horizontal: (i >= 4 && i !== 6 && i !== 8 && i !== 16) ? 'right' : (i === 0 || i === 3 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const dataStart = 8;
  let curRow = dataStart;
  if (computed.length === 0) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    ws.getCell(curRow, 1).value = 'ไม่มีรายการงานผนังก่ออิฐ-ฉาบปูน-ทาสีตามตัวกรองที่เลือก';
    ws.getCell(curRow, 1).font = { name: FONT_NAME, size: 10, italic: true, color: { argb: COLORS.slateMuted } };
    ws.getCell(curRow, 1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(curRow).height = 28;
    for (let c = 1; c <= totalCols; c++) ws.getCell(curRow, c).border = THIN_BORDER;
    curRow++;
  } else {
    computed.forEach(({ item, wf }, idx) => {
      const row = ws.getRow(curRow);
      const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const openingText = formatOpeningsText(wf.openingItems);
      const noteText = (item.usedFor || item.note || '-').trim() || '-';
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานผนัง').trim(),
        (item.label || item.member || 'ผนัง').trim(),
        `${wf.wallLength} × ${wf.wallHeight}`,
        wf.quantity,
        wf.openingAreaSqm,
        openingText,
        wf.netWallAreaSqm,
        wf.includeBrick ? wf.brickShortLabel : '-',
        wf.includeBrick ? wf.brickQty : 0,
        wf.includeBrick ? wf.mortarCementBags : 0,
        wf.includePlaster ? wf.plasterAreaSqm : 0,
        wf.includePlaster ? wf.plasterCementBags : 0,
        wf.includePaint ? wf.paintAreaSqm : 0,
        wf.includePaint ? wf.primerGallons : 0,
        wf.includePaint ? wf.topCoatGallons : 0,
        noteText
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: (cIdx >= 4 && cIdx !== 6 && cIdx !== 8 && cIdx !== 16) ? 'right' : (cIdx === 0 || cIdx === 3 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(3).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.textDark } };
      row.getCell(6).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0.00';
      row.getCell(8).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.roseDark } };
      row.getCell(10).numFmt = '#,##0';
      row.getCell(11).numFmt = '#,##0.00';
      row.getCell(12).numFmt = '#,##0.00';
      row.getCell(13).numFmt = '#,##0.00';
      row.getCell(14).numFmt = '#,##0.00';
      row.getCell(15).numFmt = '#,##0.00';
      row.getCell(16).numFmt = '#,##0.00';
      row.height = Math.max(24, Math.min(50, Math.ceil(openingText.length / 28) * 16 + 10));
      curRow++;
    });
  }

  const dataEnd = dataStart + computed.length - 1;
  const totRow = ws.getRow(curRow);
  totRow.height = 28;
  ws.mergeCells(curRow, 1, curRow, 4);
  totRow.getCell(1).value = `รวมทั้งหมดทุกผนัง (${computed.length} รายการ)`;
  totRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  totRow.getCell(7).value = '-';
  totRow.getCell(9).value = '-';
  totRow.getCell(17).value = '';
  const sumCols = [[5, 'E'], [6, 'F'], [8, 'H'], [10, 'J'], [11, 'K'], [12, 'L'], [13, 'M'], [14, 'N'], [15, 'O'], [16, 'P']];
  sumCols.forEach(([c, colLetter]) => {
    totRow.getCell(c).value = computed.length > 0 ? { formula: `SUM(${colLetter}${dataStart}:${colLetter}${dataEnd})` } : 0;
  });
  for (let c = 1; c <= totalCols; c++) {
    const cell = totRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.roseLight } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.roseDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 5 && c !== 7 && c !== 9 && c !== 17) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    if (c === 7 || c === 9) cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  totRow.getCell(5).numFmt = '#,##0';
  totRow.getCell(6).numFmt = '#,##0.00';
  totRow.getCell(8).numFmt = '#,##0.00';
  totRow.getCell(10).numFmt = '#,##0';
  totRow.getCell(11).numFmt = '#,##0.00';
  totRow.getCell(12).numFmt = '#,##0.00';
  totRow.getCell(13).numFmt = '#,##0.00';
  totRow.getCell(14).numFmt = '#,##0.00';
  totRow.getCell(15).numFmt = '#,##0.00';
  totRow.getCell(16).numFmt = '#,##0.00';

  ws.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, dataEnd), column: totalCols } };
  ws.columns = [
    { width: 7 }, { width: 22 }, { width: 24 }, { width: 13 }, { width: 11 },
    { width: 14 }, { width: 26 }, { width: 15 }, { width: 18 },
    { width: 15 }, { width: 12 }, { width: 14 }, { width: 12 },
    { width: 14 }, { width: 13 }, { width: 13 }, { width: 20 }
  ];

  if (includeSummarySheet) {
    const wsS = wb.addWorksheet('สรุปสั่งซื้อก่อ-ฉาบ-ทาสี', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const sCols = 6;
    applyBanner(
      wsS,
      sCols,
      '🧱🎨 สรุปยอดสั่งซื้อวัสดุงานผนัง ก่อ-ฉาบ-ทาสี (BOQ Ordering Summary)',
      `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  รวม ${computed.length} รายการ`,
      COLORS.roseDark
    );

    const brickMap = new Map();
    const plasterMap = new Map();
    const paintMap = new Map();
    computed.forEach(({ wf }) => {
      if (wf.includeBrick && wf.brickAreaSqm > 0) {
        const cur = brickMap.get(wf.brickType) || { label: wf.brickLabel, area: 0, qty: 0, bags: 0, sand: 0, ton: 0 };
        cur.area += wf.brickAreaSqm; cur.qty += wf.brickQty; cur.bags += wf.mortarCementBags; cur.sand += wf.mortarSandCum; cur.ton += (wf.wallDeadLoadKg || 0) / 1000;
        brickMap.set(wf.brickType, cur);
      }
      if (wf.includePlaster && wf.plasterAreaSqm > 0) {
        const cur = plasterMap.get(wf.plasterType) || { label: wf.plasterLabel, area: 0, bags: 0, sand: 0 };
        cur.area += wf.plasterAreaSqm; cur.bags += wf.plasterCementBags; cur.sand += wf.plasterSandCum;
        plasterMap.set(wf.plasterType, cur);
      }
      if (wf.includePaint && wf.paintAreaSqm > 0) {
        const cur = paintMap.get(wf.paintType) || { label: wf.paintLabel, area: 0, primer: 0, top: 0, total: 0 };
        cur.area += wf.paintAreaSqm; cur.primer += wf.primerGallons; cur.top += wf.topCoatGallons; cur.total += wf.totalPaintGallons;
        paintMap.set(wf.paintType, cur);
      }
    });

    let r = 4;
    const renderSubSection = (title, headersList, rowsVals, numFmts, bgAccent) => {
      wsS.mergeCells(r, 1, r, sCols);
      wsS.getCell(r, 1).value = title;
      wsS.getCell(r, 1).font = { name: FONT_NAME, size: 11, bold: true, color: { argb: COLORS.textDark } };
      wsS.getCell(r, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgAccent } };
      wsS.getCell(r, 1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      for (let c = 1; c <= sCols; c++) wsS.getCell(r, c).border = THIN_BORDER;
      wsS.getRow(r).height = 24;
      r++;

      const hr = wsS.getRow(r);
      hr.height = 25;
      for (let c = 1; c <= sCols; c++) {
        const cell = hr.getCell(c);
        cell.value = headersList[c - 1] || '';
        cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateSub } };
        cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right', wrapText: true };
        cell.border = THIN_BORDER;
      }
      r++;

      if (rowsVals.length === 0) {
        wsS.mergeCells(r, 1, r, sCols);
        wsS.getCell(r, 1).value = 'ไม่มีรายการในส่วนนี้';
        wsS.getCell(r, 1).alignment = { vertical: 'middle', horizontal: 'center' };
        wsS.getRow(r).height = 22;
        for (let c = 1; c <= sCols; c++) wsS.getCell(r, c).border = THIN_BORDER;
        r += 2;
        return;
      }
      rowsVals.forEach((rv, idx) => {
        const row = wsS.getRow(r);
        row.height = 23;
        const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
        for (let c = 1; c <= sCols; c++) {
          const cell = row.getCell(c);
          cell.value = rv[c - 1] !== undefined ? rv[c - 1] : '';
          cell.font = { name: FONT_NAME, size: 10, bold: c === 1, color: { argb: COLORS.textDark } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
          cell.border = THIN_BORDER;
          cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right' };
          if (numFmts[c - 1]) cell.numFmt = numFmts[c - 1];
        }
        r++;
      });
      r++;
    };

    renderSubSection(
      '🧱 1. สรุปงานก่อผนัง (อิฐ + ปูนก่อ + ทรายหยาบ)',
      ['ชนิดอิฐ / ผนัง', 'พื้นที่ก่อ (ตร.ม.)', 'จำนวนสั่งซื้อ (ก้อน/แผ่น)', 'ปูนก่อ (ถุง)', 'ทรายหยาบ (คิว)', 'น้ำหนักผนัง (ตัน)'],
      Array.from(brickMap.values()).map(v => [v.label, n(v.area), v.qty, n(v.bags), n(v.sand, 2), n(v.ton, 2)]),
      [null, '#,##0.00', '#,##0', '#,##0.00', '#,##0.00', '#,##0.00'],
      COLORS.amberLight
    );
    renderSubSection(
      '🪣 2. สรุปงานฉาบปูน (ปูนฉาบ + ทรายละเอียด)',
      ['ชนิดปูนฉาบ', 'พื้นที่ฉาบรวม (ตร.ม.)', 'ปูนฉาบคำนวณ (ถุง)', 'ปูนฉาบปัดสั่ง (ถุง)', 'ทรายละเอียด (คิว)', ''],
      Array.from(plasterMap.values()).map(v => [v.label, n(v.area), n(v.bags), Math.ceil(v.bags), n(v.sand, 2), '']),
      [null, '#,##0.00', '#,##0.00', '#,##0', '#,##0.00', null],
      COLORS.emeraldLight
    );
    renderSubSection(
      '🎨 3. สรุปงานทาสี (1 ถังใหญ่ = 5 แกลลอน)',
      ['ชนิดสีทาผนัง', 'พื้นที่ทาสีรวม (ตร.ม.)', 'สีรองพื้น (ก.ล.)', 'สีทับหน้า (ก.ล.)', 'รวมสีทั้งหมด (ก.ล.)', 'รวมถังใหญ่ (5 ก.ล.)'],
      Array.from(paintMap.values()).map(v => [v.label, n(v.area), n(v.primer), n(v.top), n(v.total), n(v.total / 5, 2)]),
      [null, '#,##0.00', '#,##0.00', '#,##0.00', '#,##0.00', '#,##0.00'],
      COLORS.indigoLight
    );
    wsS.columns = [{ width: 34 }, { width: 18 }, { width: 18 }, { width: 16 }, { width: 18 }, { width: 18 }];
  }
}

function appendConcreteSheets(wb, rawItems = [], opts = {}) {
  const sortBy = opts.sortBy || 'name';
  const sortDir = opts.sortDir || 'asc';
  const groupFilter = opts.groupFilter || '';
  const includeSummarySheet = Boolean(opts.includeSummarySheet);
  const items = sortCategoryItems(rawItems, 'concrete', sortBy, sortDir);

  let totalPts = 0, totalNetVol = 0, totalOrderVol = 0, totalKg = 0;
  items.forEach(it => {
    totalPts += Number(it.quantity) || 1;
    totalNetVol += Number(it.netVolume) || 0;
    totalOrderVol += Number(it.totalVolume) || 0;
    totalKg += Number(it.totalWeightKg) || 0;
  });

  const ws = wb.addWorksheet('รายการงานปูนคอนกรีต', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  const totalCols = 12;
  applyBanner(
    ws,
    totalCols,
    '🧱 รายการถอดปริมาณงานปูนคอนกรีตผสมเสร็จ (Concrete Volume Takeoff)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  จำนวน ${items.length} รายการ  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.amberDark
  );

  ws.getRow(3).height = 8;
  ws.getRow(4).height = 18;
  ws.getRow(5).height = 24;
  styleKpiCard(ws, 1, 2, 4, 5, '📋 จำนวนรายการ', `${items.length} รายการ`, COLORS.slateZebra, COLORS.slateHeader);
  styleKpiCard(ws, 3, 4, 4, 5, '📍 จำนวนจุดรวม', `${totalPts.toLocaleString('en-US')} จุด`, COLORS.blueLight, COLORS.blueDark);
  styleKpiCard(ws, 5, 7, 4, 5, '📐 ปริมาตรสุทธิรวม', `${n(totalNetVol, 3)} คิว (m³)`, COLORS.indigoSoft, COLORS.indigoMed);
  styleKpiCard(ws, 8, 10, 4, 5, '🚛 รวมสั่งคอนกรีต (รวมเผื่อ)', `${n(totalOrderVol, 2)} คิว (m³)`, COLORS.amberSoft, COLORS.amberDark);
  styleKpiCard(ws, 11, 12, 4, 5, '⚖️ น้ำหนักประมาณการ', `${n(totalKg / 1000, 2)} ตัน`, COLORS.emeraldSoft, COLORS.emeraldDark);
  ws.getRow(6).height = 10;

  const headers = [
    'ลำดับ', 'หมวด / กลุ่มงาน', 'ชิ้นส่วนคอนกรีต', 'กำลังอัด (Strength)',
    'กว้าง (ม.)', 'ยาว (ม.)', 'ลึก/หนา (ม.)', 'จำนวน (จุด)',
    'ปริมาตรสุทธิ (คิว)', 'เผื่อเท (%)', 'รวมสั่งคอนกรีต (คิว)', 'น้ำหนักประมาณ (ตัน)'
  ];
  const hRow = ws.getRow(7);
  hRow.height = 30;
  headers.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 10 ? COLORS.amberDark : COLORS.slateHeader } };
    cell.alignment = { vertical: 'middle', horizontal: i >= 4 ? 'right' : (i === 0 || i === 3 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const dataStart = 8;
  let curRow = dataStart;
  if (items.length === 0) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    ws.getCell(curRow, 1).value = 'ไม่มีรายการงานปูนคอนกรีตตามตัวกรองที่เลือก';
    ws.getCell(curRow, 1).font = { name: FONT_NAME, size: 10, italic: true, color: { argb: COLORS.slateMuted } };
    ws.getCell(curRow, 1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(curRow).height = 28;
    for (let c = 1; c <= totalCols; c++) ws.getCell(curRow, c).border = THIN_BORDER;
    curRow++;
  } else {
    items.forEach((item, idx) => {
      const row = ws.getRow(curRow);
      row.height = 24;
      const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานคอนกรีต').trim(),
        (item.label || item.member || 'ชิ้นส่วนคอนกรีต').trim(),
        item.concreteStrength || item.rebarType || '240 ksc',
        n(item.concreteWidth, 2),
        n(item.concreteLength, 2),
        n(item.concreteDepth || item.concreteHeight, 2),
        Number(item.quantity) || 1,
        n(item.netVolume, 3),
        n(item.wastePercent !== undefined ? item.wastePercent : (item.concreteWastePercent || 5), 1),
        n(item.totalVolume, 3),
        n((Number(item.totalWeightKg) || 0) / 1000, 3)
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: cIdx >= 4 ? 'right' : (cIdx === 0 || cIdx === 3 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(3).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.textDark } };
      row.getCell(4).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.amberDark } };
      row.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
      row.getCell(5).numFmt = '#,##0.00';
      row.getCell(6).numFmt = '#,##0.00';
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0';
      row.getCell(9).numFmt = '#,##0.000';
      row.getCell(10).numFmt = '0.0"%"';
      row.getCell(11).numFmt = '#,##0.000';
      row.getCell(11).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
      row.getCell(12).numFmt = '#,##0.000';
      curRow++;
    });
  }

  const dataEnd = dataStart + items.length - 1;
  const totRow = ws.getRow(curRow);
  totRow.height = 28;
  ws.mergeCells(curRow, 1, curRow, 7);
  totRow.getCell(1).value = `รวมคอนกรีตทั้งหมด (${items.length} รายการ)`;
  totRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  totRow.getCell(8).value = items.length > 0 ? { formula: `SUM(H${dataStart}:H${dataEnd})` } : 0;
  totRow.getCell(9).value = items.length > 0 ? { formula: `SUM(I${dataStart}:I${dataEnd})` } : 0;
  totRow.getCell(10).value = '-';
  totRow.getCell(11).value = items.length > 0 ? { formula: `SUM(K${dataStart}:K${dataEnd})` } : 0;
  totRow.getCell(12).value = items.length > 0 ? { formula: `SUM(L${dataStart}:L${dataEnd})` } : 0;
  for (let c = 1; c <= totalCols; c++) {
    const cell = totRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberLight } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 8 && c !== 10) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    if (c === 10) cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  totRow.getCell(8).numFmt = '#,##0';
  totRow.getCell(9).numFmt = '#,##0.000';
  totRow.getCell(11).numFmt = '#,##0.000';
  totRow.getCell(12).numFmt = '#,##0.000';

  ws.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, dataEnd), column: totalCols } };
  ws.columns = [
    { width: 7 }, { width: 24 }, { width: 26 }, { width: 16 },
    { width: 11 }, { width: 11 }, { width: 12 }, { width: 12 },
    { width: 16 }, { width: 11 }, { width: 18 }, { width: 17 }
  ];

  if (includeSummarySheet) {
    const wsS = wb.addWorksheet('สรุปสั่งคอนกรีตแยกกำลังอัด', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const sCols = 6;
    applyBanner(
      wsS,
      sCols,
      '🚛 สรุปยอดสั่งคอนกรีตผสมเสร็จ แยกตามกำลังอัด (Strength ksc)',
      `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  รวม ${items.length} รายการ`,
      COLORS.amberDark
    );

    const byStr = new Map();
    items.forEach(it => {
      const k = it.concreteStrength || it.rebarType || '240 ksc';
      const cur = byStr.get(k) || { label: k, pts: 0, net: 0, waste: 0, total: 0, ton: 0 };
      cur.pts += Number(it.quantity) || 1;
      cur.net += Number(it.netVolume) || 0;
      cur.waste += Number(it.wasteVolume) || 0;
      cur.total += Number(it.totalVolume) || 0;
      cur.ton += (Number(it.totalWeightKg) || 0) / 1000;
      byStr.set(k, cur);
    });
    const rows = Array.from(byStr.values());
    const sh = ['กำลังอัด (Strength)', 'จำนวนชิ้นส่วน (จุด)', 'ปริมาตรสุทธิ (คิว)', 'เผื่อเทรวม (คิว)', 'ปริมาตรรวมสั่ง (คิว)', 'น้ำหนักประมาณ (ตัน)'];
    const hr = wsS.getRow(5);
    hr.height = 28;
    sh.forEach((h, i) => {
      const cell = hr.getCell(i + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 4 ? COLORS.amberDark : COLORS.slateHeader } };
      cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'right', wrapText: true };
      cell.border = THIN_BORDER;
    });

    const startR = 6;
    let r = startR;
    rows.forEach((entry, idx) => {
      const row = wsS.getRow(r);
      row.height = 24;
      const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [entry.label, entry.pts, n(entry.net, 3), n(entry.waste, 3), n(entry.total, 3), n(entry.ton, 3)];
      vals.forEach((v, ci) => {
        const cell = row.getCell(ci + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 10, bold: ci === 0 || ci === 4, color: { argb: ci === 4 ? COLORS.amberDark : COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: ci === 0 ? 'left' : 'right' };
      });
      row.getCell(2).numFmt = '#,##0';
      row.getCell(3).numFmt = '#,##0.000';
      row.getCell(4).numFmt = '#,##0.000';
      row.getCell(5).numFmt = '#,##0.000';
      row.getCell(6).numFmt = '#,##0.000';
      r++;
    });

    const endR = startR + rows.length - 1;
    const tr = wsS.getRow(r);
    tr.height = 26;
    tr.getCell(1).value = 'รวมทั้งหมด';
    tr.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    ['B', 'C', 'D', 'E', 'F'].forEach((col, i) => {
      tr.getCell(i + 2).value = rows.length > 0 ? { formula: `SUM(${col}${startR}:${col}${endR})` } : 0;
    });
    for (let c = 1; c <= sCols; c++) {
      const cell = tr.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberLight } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 2) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
    tr.getCell(2).numFmt = '#,##0';
    tr.getCell(3).numFmt = '#,##0.000';
    tr.getCell(4).numFmt = '#,##0.000';
    tr.getCell(5).numFmt = '#,##0.000';
    tr.getCell(6).numFmt = '#,##0.000';
    wsS.columns = [{ width: 24 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 20 }, { width: 18 }];
  }
}

function appendPlateSheets(wb, rawItems = [], opts = {}) {
  const sortBy = opts.sortBy || 'name';
  const sortDir = opts.sortDir || 'asc';
  const groupFilter = opts.groupFilter || '';
  const includeSummarySheet = Boolean(opts.includeSummarySheet);
  const items = sortCategoryItems(rawItems, 'plate', sortBy, sortDir);

  let totalQty = 0, totalPlateKg = 0, totalJBolts = 0, totalWeightKg = 0;
  items.forEach(it => {
    totalQty += Number(it.quantity) || 1;
    totalPlateKg += Number(it.totalPlateWeightKg) || 0;
    totalJBolts += Number(it.totalJBolts) || 0;
    totalWeightKg += Number(it.totalWeightKg) || 0;
  });

  const ws = wb.addWorksheet('รายการเหล็กเพลท-JBolt', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });
  const totalCols = 13;
  applyBanner(
    ws,
    totalCols,
    '⬛ รายการถอดปริมาณงานเหล็กเพลท & J-Bolt (Base Plate & Anchor Bolts)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  จำนวน ${items.length} รายการ  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.indigoDark
  );

  ws.getRow(3).height = 8;
  ws.getRow(4).height = 18;
  ws.getRow(5).height = 24;
  styleKpiCard(ws, 1, 2, 4, 5, '📋 จำนวนรายการ', `${items.length} รายการ`, COLORS.slateZebra, COLORS.slateHeader);
  styleKpiCard(ws, 3, 5, 4, 5, '⬛ จำนวนเพลทรวม', `${totalQty.toLocaleString('en-US')} แผ่น`, COLORS.indigoSoft, COLORS.indigoMed);
  styleKpiCard(ws, 6, 8, 4, 5, '⚖️ น้ำหนักเพลทรวม', `${n(totalPlateKg).toLocaleString('en-US')} กก.`, COLORS.blueLight, COLORS.blueDark);
  styleKpiCard(ws, 9, 10, 4, 5, '🔩 J-Bolt รวม', `${totalJBolts.toLocaleString('en-US')} ชุด`, COLORS.amberSoft, COLORS.amberDark);
  styleKpiCard(ws, 11, 13, 4, 5, '🏗️ น้ำหนักรวมทั้งสิ้น', `${n(totalWeightKg).toLocaleString('en-US')} กก. (${n(totalWeightKg / 1000, 3)} ตัน)`, COLORS.emeraldSoft, COLORS.emeraldDark);
  ws.getRow(6).height = 10;

  const headers = [
    'ลำดับ', 'หมวด / กลุ่มงาน', 'ชื่อชิ้นส่วน', 'ขนาดเพลท (mm)', 'จำนวน (แผ่น)',
    'นน./แผ่น (กก.)', 'นน.เพลทรวม (กก.)', 'สเปก J-Bolt', 'J-Bolt (ชุด)',
    'นน.J-Bolt (กก.)', 'น็อต (ตัว)', 'แหวน (ตัว)', 'น้ำหนักรวมทั้งสิ้น (กก.)'
  ];
  const hRow = ws.getRow(7);
  hRow.height = 30;
  headers.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 12 ? COLORS.indigoDark : COLORS.slateHeader } };
    cell.alignment = { vertical: 'middle', horizontal: (i >= 4 && i !== 7) ? 'right' : (i === 0 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const dataStart = 8;
  let curRow = dataStart;
  if (items.length === 0) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    ws.getCell(curRow, 1).value = 'ไม่มีรายการงานเหล็กเพลทตามตัวกรองที่เลือก';
    ws.getCell(curRow, 1).font = { name: FONT_NAME, size: 10, italic: true, color: { argb: COLORS.slateMuted } };
    ws.getCell(curRow, 1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(curRow).height = 28;
    for (let c = 1; c <= totalCols; c++) ws.getCell(curRow, c).border = THIN_BORDER;
    curRow++;
  } else {
    items.forEach((item, idx) => {
      const row = ws.getRow(curRow);
      row.height = 24;
      const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานโครงสร้างเหล็ก').trim(),
        (item.label || item.member || 'เพลท').trim(),
        item.rebarType || `${item.plateWidth || 300}x${item.plateLength || 300}x${item.plateThickness || 6}mm`,
        Number(item.quantity) || 1,
        n(item.plateWeightKg || item.unitWeight, 2),
        n(item.totalPlateWeightKg, 2),
        `${item.jboltSize || 'DB16'} ยาว ${item.jboltLength || 0.4}ม.`,
        Number(item.totalJBolts) || 0,
        n(item.totalJBoltWeightKg, 2),
        Number(item.totalNuts) || 0,
        Number(item.totalWashers) || 0,
        n(item.totalWeightKg, 2)
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: (cIdx >= 4 && cIdx !== 7) ? 'right' : (cIdx === 0 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(3).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.textDark } };
      row.getCell(5).numFmt = '#,##0';
      row.getCell(6).numFmt = '#,##0.00';
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(9).numFmt = '#,##0';
      row.getCell(10).numFmt = '#,##0.00';
      row.getCell(11).numFmt = '#,##0';
      row.getCell(12).numFmt = '#,##0';
      row.getCell(13).numFmt = '#,##0.00';
      row.getCell(13).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoDark } };
      curRow++;
    });
  }

  const dataEnd = dataStart + items.length - 1;
  const totRow = ws.getRow(curRow);
  totRow.height = 28;
  ws.mergeCells(curRow, 1, curRow, 4);
  totRow.getCell(1).value = `รวมเพลท & J-Bolt ทั้งหมด (${items.length} รายการ)`;
  totRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  totRow.getCell(6).value = '-';
  totRow.getCell(8).value = '-';
  [[5, 'E'], [7, 'G'], [9, 'I'], [10, 'J'], [11, 'K'], [12, 'L'], [13, 'M']].forEach(([c, colLetter]) => {
    totRow.getCell(c).value = items.length > 0 ? { formula: `SUM(${colLetter}${dataStart}:${colLetter}${dataEnd})` } : 0;
  });
  for (let c = 1; c <= totalCols; c++) {
    const cell = totRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoLight } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 5 && c !== 6 && c !== 8) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    if (c === 6 || c === 8) cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  totRow.getCell(5).numFmt = '#,##0';
  totRow.getCell(7).numFmt = '#,##0.00';
  totRow.getCell(9).numFmt = '#,##0';
  totRow.getCell(10).numFmt = '#,##0.00';
  totRow.getCell(11).numFmt = '#,##0';
  totRow.getCell(12).numFmt = '#,##0';
  totRow.getCell(13).numFmt = '#,##0.00';

  ws.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, dataEnd), column: totalCols } };
  ws.columns = [
    { width: 7 }, { width: 24 }, { width: 26 }, { width: 22 }, { width: 13 },
    { width: 13 }, { width: 16 }, { width: 18 }, { width: 13 },
    { width: 15 }, { width: 11 }, { width: 11 }, { width: 18 }
  ];

  if (includeSummarySheet) {
    const wsS = wb.addWorksheet('สรุปสั่งซื้อเพลท-JBolt', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const sCols = 8;
    applyBanner(
      wsS,
      sCols,
      '⬛ สรุปยอดสั่งซื้อเหล็กเพลทและชุด J-Bolt แยกตามขนาด',
      `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  รวม ${items.length} รายการ`,
      COLORS.indigoDark
    );

    const bySpec = new Map();
    items.forEach(it => {
      const k = it.rebarType || `${it.plateWidth || 300}x${it.plateLength || 300}x${it.plateThickness || 6}mm`;
      const cur = bySpec.get(k) || {
        size: k, qty: 0, plateKg: 0, jboltSpec: `${it.jboltSize || 'DB16'} ยาว ${it.jboltLength || 0.4}m`,
        jbolts: 0, jboltKg: 0, nuts: 0, totalKg: 0
      };
      cur.qty += Number(it.quantity) || 1;
      cur.plateKg += Number(it.totalPlateWeightKg) || 0;
      cur.jbolts += Number(it.totalJBolts) || 0;
      cur.jboltKg += Number(it.totalJBoltWeightKg) || 0;
      cur.nuts += Number(it.totalNuts) || 0;
      cur.totalKg += Number(it.totalWeightKg) || 0;
      bySpec.set(k, cur);
    });
    const rows = Array.from(bySpec.values());
    const sh = ['ขนาดเพลท', 'จำนวน (แผ่น)', 'นน.เพลท (กก.)', 'สเปก J-Bolt', 'J-Bolt (ชุด)', 'นน.J-Bolt (กก.)', 'น็อต (ตัว)', 'น้ำหนักรวม (กก.)'];
    const hr = wsS.getRow(5);
    hr.height = 28;
    sh.forEach((h, i) => {
      const cell = hr.getCell(i + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 7 ? COLORS.indigoDark : COLORS.slateHeader } };
      cell.alignment = { vertical: 'middle', horizontal: (i === 0 || i === 3) ? 'left' : 'right', wrapText: true };
      cell.border = THIN_BORDER;
    });

    const startR = 6;
    let r = startR;
    rows.forEach((entry, idx) => {
      const row = wsS.getRow(r);
      row.height = 24;
      const zebra = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [entry.size, entry.qty, n(entry.plateKg), entry.jboltSpec, entry.jbolts, n(entry.jboltKg), entry.nuts, n(entry.totalKg)];
      vals.forEach((v, ci) => {
        const cell = row.getCell(ci + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 10, bold: ci === 0 || ci === 7, color: { argb: ci === 7 ? COLORS.indigoDark : COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: (ci === 0 || ci === 3) ? 'left' : 'right' };
      });
      row.getCell(2).numFmt = '#,##0';
      row.getCell(3).numFmt = '#,##0.00';
      row.getCell(5).numFmt = '#,##0';
      row.getCell(6).numFmt = '#,##0.00';
      row.getCell(7).numFmt = '#,##0';
      row.getCell(8).numFmt = '#,##0.00';
      r++;
    });

    const endR = startR + rows.length - 1;
    const tr = wsS.getRow(r);
    tr.height = 26;
    tr.getCell(1).value = 'รวมทั้งหมด';
    tr.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    tr.getCell(4).value = '-';
    [[2, 'B'], [3, 'C'], [5, 'E'], [6, 'F'], [7, 'G'], [8, 'H']].forEach(([c, col]) => {
      tr.getCell(c).value = rows.length > 0 ? { formula: `SUM(${col}${startR}:${col}${endR})` } : 0;
    });
    for (let c = 1; c <= sCols; c++) {
      const cell = tr.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoLight } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 2 && c !== 4) cell.alignment = { vertical: 'middle', horizontal: 'right' };
      if (c === 4) cell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
    tr.getCell(2).numFmt = '#,##0';
    tr.getCell(3).numFmt = '#,##0.00';
    tr.getCell(5).numFmt = '#,##0';
    tr.getCell(6).numFmt = '#,##0.00';
    tr.getCell(7).numFmt = '#,##0';
    tr.getCell(8).numFmt = '#,##0.00';
    wsS.columns = [{ width: 24 }, { width: 14 }, { width: 16 }, { width: 20 }, { width: 14 }, { width: 16 }, { width: 13 }, { width: 18 }];
  }
}

// ========================================================
// 1) Main Multi-Category Workbook Exporter
// ========================================================
export async function buildBbsWorkbookBuffer(allItems, allOffcuts = [], options = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Antigravity BBS & Material Takeoff';
  wb.created = new Date();

  const category = String(options.category || 'all').trim();
  const sortBy = options.sortBy || (['area_sqm', 'ceiling', 'wall_finish', 'concrete', 'plate'].includes(category) ? 'name' : 'size');
  const sortDir = options.sortDir || 'asc';
  const groupFilter = options.group && options.group !== 'ทั้งหมด' ? options.group : '';
  const sizeFilter = options.size && options.size !== 'ทั้งหมด' ? options.size.toUpperCase().trim() : '';
  const minUsable = Math.max(0.3, Number(options.minUsable) || 1.5);

  const matchGroup = (it) => !groupFilter || (it.group || it.category || 'งานโครงสร้างทั่วไป') === groupFilter;

  // ── โหมดส่งออกเฉพาะหมวดสถาปัตย์ / คอนกรีต / เพลท (2 ชีทสะอาดตรงงานนั้นๆ 100%) ──
  if (category === 'area_sqm') {
    const scoped = allItems.filter(it => it.materialCategory === 'area_sqm' && matchGroup(it));
    appendAreaSqmSheets(wb, scoped, { sortBy, sortDir, groupFilter, includeSummarySheet: true });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
  if (category === 'ceiling') {
    const scoped = allItems.filter(it => it.materialCategory === 'ceiling' && matchGroup(it));
    appendCeilingSheets(wb, scoped, { sortBy, sortDir, groupFilter, includeSummarySheet: true });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
  if (category === 'wall_finish') {
    const scoped = allItems.filter(it => it.materialCategory === 'wall_finish' && matchGroup(it));
    appendWallFinishSheets(wb, scoped, { sortBy, sortDir, groupFilter, includeSummarySheet: true });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
  if (category === 'concrete') {
    const scoped = allItems.filter(it => it.materialCategory === 'concrete' && matchGroup(it));
    appendConcreteSheets(wb, scoped, { sortBy, sortDir, groupFilter, includeSummarySheet: true });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
  if (category === 'plate') {
    const scoped = allItems.filter(it => it.materialCategory === 'plate' && matchGroup(it));
    appendPlateSheets(wb, scoped, { sortBy, sortDir, groupFilter, includeSummarySheet: true });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  // ── โหมดส่งออกหมวดตัดเชิงเส้นเฉพาะหมวด (rebar / beam / box_c_pipe / pvc) หรือรวมทุกหมวด (all) ──
  const isSingleLinear = ['rebar', 'beam', 'box_c_pipe', 'pvc'].includes(category);
  const categoryScopeItems = allItems.filter(it => {
    if (isSingleLinear && (it.materialCategory || 'rebar') !== category) return false;
    return matchGroup(it);
  });

  const filteredItems = sortCategoryItems(
    categoryScopeItems.filter(it => {
      const sz = (it.rebarType || it.barType || '').toUpperCase().trim();
      if (sizeFilter && sz !== sizeFilter) return false;
      return true;
    }),
    category,
    sortBy,
    sortDir
  );

  const categoryItemIdSet = new Set(categoryScopeItems.map(it => it.id));
  const categoryTypesSet = new Set(categoryScopeItems.map(it => (it.rebarType || it.barType || '').toUpperCase().trim()));
  const scopedOffcuts = isSingleLinear
    ? allOffcuts.filter(o => {
        const srcId = o.rebarItemId || o.sourceItemId;
        if (srcId && categoryItemIdSet.has(srcId)) return true;
        const ot = (o.rebarType || o.barType || '').toUpperCase().trim();
        if (category === 'rebar' && !srcId && (ot.startsWith('RB') || ot.startsWith('DB'))) return true;
        return !srcId && categoryTypesSet.has(ot);
      })
    : allOffcuts;

  // Precompute KPIs matching Web Dashboard
  let kpiBars = 0;
  let kpiCutMeters = 0;
  let kpiWeightKg = 0;
  filteredItems.forEach(it => {
    const rawBars = it.standardBarsNeeded !== undefined ? Number(it.standardBarsNeeded) : (Number(it.barsNeeded) || 0);
    const isNoNewBar = Boolean(it.isComboSecondary || (it.isReusedOffcut && !(rawBars > 0)));
    kpiBars += isNoNewBar ? 0 : rawBars;
    kpiCutMeters += Number(it.totalCutLength) || 0;
    kpiWeightKg += Number(it.totalWeightKg !== undefined ? it.totalWeightKg : (it.weightKg || 0));
  });
  const availOffcuts = scopedOffcuts.filter(o => o.status === 'available' && Number(o.quantity ?? 0) > 0);
  const availOffcutPcs = availOffcuts.reduce((s, o) => s + Number(o.quantity ?? 0), 0);
  const availOffcutMeters = n(availOffcuts.reduce((s, o) => s + ((Number(o.length) || 0) * Number(o.quantity ?? 0)), 0));

  const linearBannerMeta = {
    rebar: { sheet: 'ตารางถอดเหล็ก (BBS)', title: 'ตารางถอดเหล็กเส้นและคำนวณเศษคงเหลือ (Bar Bending Schedule & Offcut Tracking)', bg: COLORS.emeraldDark },
    beam: { sheet: 'รายการงานเหล็กบีม', title: '🏗️ ตารางถอดปริมาณงานเหล็กบีม (H-Beam / I-Beam / WF)', bg: COLORS.blueDark },
    box_c_pipe: { sheet: 'รายการเหล็กรูปพรรณ', title: '📦 ตารางถอดปริมาณงานเหล็กรูปพรรณ (เหล็กกล่อง / ตัวซี C / ท่อกลม)', bg: COLORS.amberDark },
    pvc: { sheet: 'รายการงานท่อ PVC', title: '💧 ตารางถอดปริมาณงานท่อ PVC และอุปกรณ์ข้อต่อ/วาล์ว', bg: COLORS.tealDark },
    all: { sheet: 'ตารางถอดเหล็ก (BBS)', title: 'ตารางถอดวัสดุรวมทุกหมวดและคำนวณเศษคงเหลือ (Master BOQ & BBS)', bg: COLORS.emeraldDark }
  };
  const bMeta = linearBannerMeta[category] || linearBannerMeta.all;

  // ──────────────────────────────────────────────────────
  // SHEET 1: ตารางถอดเหล็ก / วัสดุเชิงเส้น (ตรงตามหน้าเว็บ 100%)
  // ──────────────────────────────────────────────────────
  const ws1 = wb.addWorksheet(bMeta.sheet, {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols1 = 17;
  applyBanner(
    ws1,
    totalCols1,
    bMeta.title,
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  ขนาด: ${sizeFilter || 'ทุกขนาด'}  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    bMeta.bg
  );

  ws1.getRow(3).height = 8;
  ws1.getRow(4).height = 18;
  ws1.getRow(5).height = 24;
  styleKpiCard(ws1, 1, 3, 4, 5, '📋 รายการถอดวัสดุทั้งหมด', `${filteredItems.length} รายการ`, COLORS.slateZebra, COLORS.slateHeader);
  styleKpiCard(ws1, 4, 6, 4, 5, '🏗️ เส้นเต็มที่ต้องสั่งซื้อรวม', `${kpiBars.toLocaleString('en-US')} เส้น`, COLORS.emeraldSoft, COLORS.emeraldDark);
  styleKpiCard(ws1, 7, 10, 4, 5, '📏 ความยาวตัดใช้จริงรวม', `${n(kpiCutMeters).toLocaleString('en-US')} ม.`, COLORS.blueLight, COLORS.blueDark);
  styleKpiCard(ws1, 11, 13, 4, 5, '⚖️ น้ำหนักเหล็กตัดใช้รวม', `${n(kpiWeightKg).toLocaleString('en-US')} กก. (${n(kpiWeightKg / 1000, 3)} ตัน)`, COLORS.indigoSoft, COLORS.indigoMed);
  styleKpiCard(ws1, 14, 17, 4, 5, '♻️ เศษคงเหลือในคลังพร้อมใช้', `${availOffcutPcs} ท่อน (${availOffcutMeters} ม.)`, COLORS.amberSoft, COLORS.amberDark);
  ws1.getRow(6).height = 10;

  const headers1 = [
    'ลำดับ',
    'หมวด / กลุ่มงาน',
    'ชื่อส่วนโครงสร้าง',
    'ชนิดเหล็ก',
    'สเปกความยาว / แหล่งตัด',
    'ตัดใช้ (ม.)',
    'จำนวนชิ้น',
    'ได้ท่อน/เส้น',
    'เส้นเต็มที่ใช้',
    'เศษเหลือ/เส้น (ม.)',
    'สถานะเศษ',
    'ท่อนเศษ',
    'เชื่อมโยงเศษ (ไปใช้ที่ไหน / ดึงจากไหน)',
    'รวมตัดจริง (ม.)',
    'กก./ม.',
    'น้ำหนักรวม (กก.)',
    '% เศษ'
  ];

  const hRow1 = ws1.getRow(7);
  hRow1.height = 32;
  headers1.forEach((h, idx) => {
    const cell = hRow1.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.white } };
    let fillCol = COLORS.slateHeader;
    if (idx === 8) fillCol = COLORS.emeraldDark;
    else if (idx === 9 || idx === 10 || idx === 11) fillCol = COLORS.amberDark;
    else if (idx === 15) fillCol = COLORS.indigoDark;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: (idx >= 5 && idx <= 9) || (idx >= 13 && idx <= 16) ? 'right' : (idx === 0 || idx === 3 || idx === 10 || idx === 11 ? 'center' : 'left'),
      wrapText: true
    };
    cell.border = THIN_BORDER;
  });

  const itemStartRow = 8;
  filteredItems.forEach((item, idx) => {
    const rIdx = itemStartRow + idx;
    const row = ws1.getRow(rIdx);
    const barType = (item.rebarType || item.barType || 'DB20').toUpperCase().trim();
    const label = (item.label || item.member || 'ชิ้นส่วน').trim();
    const groupName = (item.group || item.category || 'งานโครงสร้างทั่วไป').trim();
    const stdLen = Number(item.standardLength) || 12;
    const cutLen = n(item.cutLength);
    const qty = Number(item.quantity) || 1;
    const pieces = Number(item.piecesPerBar || item.piecesPerStandardBar || 1);
    const rawBars = item.standardBarsNeeded !== undefined ? Number(item.standardBarsNeeded) : (Number(item.barsNeeded) || 0);
    const barsNeeded = item.isComboSecondary ? 0 : rawBars;
    const totalCutLen = n(item.totalCutLength !== undefined ? item.totalCutLength : (cutLen * qty));
    const unitW = Number(item.unitWeight || item.weightPerMeter) || getUnitWeight(barType, 2.47);
    const weightKg = n(item.totalWeightKg !== undefined ? item.totalWeightKg : (item.weightKg !== undefined ? item.weightKg : (totalCutLen * unitW)));
    const scrapPct = n(item.scrapPercent !== undefined ? item.scrapPercent : (item.wastePercent || 0), 1) / 100;

    // ตรวจสถานะเศษ 🟢 / 🔴 และปลายทางที่ดึงเศษไปใช้ (เหมือนหน้าเว็บ 100%)
    const linkedOffcutsById = allOffcuts.filter(o => o.rebarItemId === item.id || o.sourceItemId === item.id);
    const linkedOffcuts = linkedOffcutsById.length > 0
      ? linkedOffcutsById
      : (!item.isReusedOffcut
          ? allOffcuts.filter(o => (o.sourceLabel || '').trim() === label && (o.rebarType || o.barType || '').toUpperCase().trim() === barType)
          : []);
    const linkedOffcutIdSet = new Set(linkedOffcuts.map(o => o.id));
    const availLinked = linkedOffcuts.filter(o => o.status === 'available' && Number(o.quantity ?? 0) > 0);
    const totalAvailQty = availLinked.reduce((s, o) => s + Number(o.quantity ?? 0), 0);
    const isOffcutAvailable = availLinked.length > 0 && totalAvailQty > 0;
    const isOffcutDepleted = linkedOffcuts.length > 0 && totalAvailQty === 0;

    const origOffcutPieces = item.offcutQuantity !== undefined && item.offcutQuantity !== null && item.offcutQuantity !== ''
      ? Number(item.offcutQuantity)
      : (Array.isArray(item.offcutPiecesList) ? item.offcutPiecesList.reduce((s, o) => s + (Number(o.quantity) || 0), 0) : 0);

    // หาปลายทางที่ดึงเศษจากแถวนี้ไปใช้ (จับคู่ทั้ง offcutId และ sourceItemId + แสดงความยาวเมื่อมีหลายความยาว)
    const hasMultipleOffcutLengths = new Set(linkedOffcuts.map(o => Number(o.length).toFixed(2))).size > 1;
    const consumerTexts = [];
    const seenConsumers = new Set();
    allItems.forEach(c => {
      if (c.id === item.id) return;
      if (Array.isArray(c.offcutAllocations) && c.offcutAllocations.length > 0) {
        const matched = c.offcutAllocations.filter(a =>
          Number(a.barsConsumed) > 0 && (
            (a.offcutId && linkedOffcutIdSet.has(a.offcutId)) ||
            (a.sourceItemId && a.sourceItemId === item.id)
          )
        );
        if (matched.length > 0) {
          const usedBars = matched.reduce((s, a) => s + (Number(a.barsConsumed) || 0), 0);
          const detailTxt = hasMultipleOffcutLengths
            ? matched.filter(a => Number(a.barsConsumed) > 0).map(a => `${a.offcutLength}ม.×${a.barsConsumed}`).join(', ')
            : `${usedBars} ท่อน`;
          seenConsumers.add(c.id);
          consumerTexts.push(`↪ ${(c.label || c.member || '').trim()} (${detailTxt || `${usedBars} ท่อน`})`);
        }
      } else if (c.reusedOffcutId && (linkedOffcutIdSet.has(c.reusedOffcutId) || c.reusedSourceItemId === item.id)) {
        const usedBars = Number(c.offcutBarsConsumed || c.offcutPiecesUsed || c.quantity || 0);
        seenConsumers.add(c.id);
        consumerTexts.push(`↪ ${(c.label || c.member || '').trim()} (${usedBars} ท่อน)`);
      }
    });
    const usageOnlyMap = new Map();
    linkedOffcuts.forEach(o => {
      if (Array.isArray(o.usages)) {
        o.usages.forEach(u => {
          if (u.itemId && !seenConsumers.has(u.itemId)) {
            const prev = usageOnlyMap.get(u.itemId) || { label: (u.itemLabel || '').trim(), qty: 0, parts: [] };
            prev.qty += Number(u.usedQty || 0);
            prev.parts.push(`${o.length}ม.×${u.usedQty}`);
            usageOnlyMap.set(u.itemId, prev);
          }
        });
      }
    });
    usageOnlyMap.forEach((v, uid) => {
      seenConsumers.add(uid);
      const detailTxt = hasMultipleOffcutLengths ? v.parts.join(', ') : `${v.qty} ท่อน`;
      consumerTexts.push(`↪ ${v.label} (${detailTxt})`);
    });

    // หาต้นทางที่แถวนี้ดึงเศษมาใช้
    const sourceTexts = [];
    if (item.isReusedOffcut) {
      if (Array.isArray(item.offcutAllocations) && item.offcutAllocations.length > 0) {
        item.offcutAllocations.filter(a => a.barsConsumed > 0).forEach(a => {
          sourceTexts.push(`← จากเศษ: ${(a.sourceLabel || 'คลังเศษ').trim()} (${a.barsConsumed} ท่อน)`);
        });
      } else if (item.reusedSourceLabel) {
        sourceTexts.push(`← จากเศษ: ${item.reusedSourceLabel.trim()}`);
      }
    }
    const specialSummaryText = item.materialCategory === 'wall_finish'
      ? (() => {
          const wf = calculateWallFinishTakeoff(item);
          const parts = [];
          if (wf.includeBrick) parts.push(`🧱 ${wf.brickShortLabel}: ${wf.brickQty.toLocaleString()} ${wf.brickUnit}${wf.mortarCementBags > 0 ? ` (ปูนก่อ ${wf.mortarCementBags} ถุง)` : ''}`);
          if (wf.includePlaster) parts.push(`🪣 ฉาบ${wf.plasterSides}ด้าน ${wf.plasterAreaSqm} ตร.ม. (${wf.plasterCementBags} ถุง)`);
          if (wf.includePaint) parts.push(`🎨 ทาสี${wf.paintSides}ด้าน ${wf.paintAreaSqm} ตร.ม. (${wf.totalPaintGallons} ก.ล.)`);
          return parts.join('\n');
        })()
      : item.materialCategory === 'ceiling'
        ? (() => {
            const cf = calculateCeilingTakeoff(item);
            const parts = [
              `🏠 ${cf.ceilingShortLabel}: ${cf.boardQty.toLocaleString()} ${cf.boardUnit}`,
              `โครงคร่าว ${cf.frameBars} เส้น • ฉากริม ${cf.wallAngleBars} เส้น`
            ];
            if (cf.includeCeilingPaint && cf.ceilingTotalPaintGallons > 0) parts.push(`🎨 ทาสีฝ้า ${cf.ceilingTotalPaintGallons} ก.ล.`);
            return parts.join('\n');
          })()
        : item.materialCategory === 'area_sqm'
          ? (() => {
              const af = calculateAreaSqmTakeoff(item);
              return `📐 ${af.areaWorkShortLabel}: สุทธิ ${af.netAreaSqm} ตร.ม.${af.areaWastePercent > 0 ? ` (รวมเผื่อ ${af.totalAreaSqm} ตร.ม.)` : ''}`;
            })()
          : '';
    const linkColText = specialSummaryText || [...sourceTexts, ...consumerTexts].join('\n') || (item.usedFor || item.note || '-');

    // สเปกความยาว / แหล่งตัด
    let specText = `เส้นมาตรฐาน ${stdLen}m`;
    if (item.materialCategory === 'plate') {
      specText = `เพลท ${item.plateWidth || 300}x${item.plateLength || 300}x${item.plateThickness || 6}mm`;
    } else if (item.materialCategory === 'concrete') {
      specText = `คอนกรีต ${item.concreteStrength || '240 ksc'} (${item.totalVolume || 0} คิว)`;
    } else if (item.materialCategory === 'wall_finish') {
      specText = `🧱 ผนัง ${item.wallLength || 4}×${item.wallHeight || 3} ม. (สุทธิ ${item.netWallAreaSqm || 0} ตร.ม.)${Number(item.openingAreaSqm) > 0 ? ` หักช่องเปิด -${item.openingAreaSqm}` : ''}`;
    } else if (item.materialCategory === 'ceiling') {
      specText = `🏠 ฝ้า ${item.ceilingWidth || 4}×${item.ceilingLength || 4} ม. (สุทธิ ${item.netCeilingAreaSqm || 0} ตร.ม.)${Number(item.openingAreaSqm) > 0 ? ` หักช่องเปิด -${item.openingAreaSqm}` : ''}`;
    } else if (item.materialCategory === 'area_sqm') {
      specText = `📐 ${item.areaWidth || 4}×${item.areaHeight || 3} ม.${Number(item.areaSides) > 1 ? ` (${item.areaSides} ด้าน)` : ''} สุทธิ ${item.netAreaSqm || 0} ตร.ม.`;
    } else if (item.isComboSecondary) {
      specText = `🔗 ตัดผสมเส้น ${stdLen}m (0 เส้นใหม่)`;
    } else if (item.isReusedOffcut) {
      const srcCount = Array.isArray(item.offcutAllocations) ? item.offcutAllocations.filter(a => a.barsConsumed > 0).length : 1;
      specText = item.overflowQuantity > 0
        ? `♻️ เศษสต็อก${srcCount > 1 ? ` ${srcCount} กอง` : ''} (${item.offcutPiecesUsed}) + เส้น ${stdLen}m (${item.overflowQuantity})`
        : `♻️ จากเศษสต็อก${srcCount > 1 ? ` (${srcCount} กอง)` : ''}`;
    } else if (item.isComboPrimary) {
      specText = `🔗 เส้น ${stdLen}m (ตัดผสม ${item.comboSummary || ''})`;
    } else if (item.useCustomPiecesPerBar) {
      specText = `✂️ เส้น ${stdLen}m (กำหนดตัด ${pieces}/เส้น)`;
    }

    const offcutText = item.offcutDisplay || (Number(item.offcutPerBar) > 0 ? `${n(item.offcutPerBar)} ม.` : '0 ม.');
    const statusText = isOffcutAvailable
      ? `🟢 เหลือพร้อมใช้`
      : (isOffcutDepleted ? '🔴 ใช้หมดแล้ว' : '-');
    const piecesOffcutText = origOffcutPieces <= 0
      ? '-'
      : (isOffcutDepleted
          ? `ใช้หมด (0/${origOffcutPieces})`
          : (linkedOffcuts.length > 0 && totalAvailQty < origOffcutPieces
              ? `เหลือ ${totalAvailQty}/${origOffcutPieces} ท่อน`
              : `${origOffcutPieces} ท่อน`));

    const vals = [
      idx + 1,
      groupName,
      label,
      barType,
      specText,
      cutLen,
      qty,
      pieces,
      barsNeeded,
      offcutText,
      statusText,
      piecesOffcutText,
      linkColText,
      totalCutLen,
      n(unitW, 3),
      weightKg,
      scrapPct
    ];

    const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
    vals.forEach((v, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = v;
      cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    });

    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(3).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.textDark } };

    // Rebar badge
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(4).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.amberDark } };
    row.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };

    // Spec highlight for reused / combo
    if (item.isReusedOffcut) {
      row.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.tealLight } };
      row.getCell(5).font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.tealDark } };
    } else if (item.isComboPrimary || item.isComboSecondary) {
      row.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoSoft } };
      row.getCell(5).font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.indigoMed } };
    }

    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(6).numFmt = '#,##0.00';

    row.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(7).numFmt = '#,##0';

    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(8).numFmt = '#,##0';

    row.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(9).numFmt = '#,##0';
    row.getCell(9).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: barsNeeded > 0 ? COLORS.emeraldDark : COLORS.slateMuted } };

    row.getCell(10).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(10).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: origOffcutPieces > 0 ? COLORS.amberDark : COLORS.slateMuted } };

    // Green/Red offcut status badge!
    const stCell = row.getCell(11);
    stCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (isOffcutAvailable) {
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldLight } };
      stCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.emeraldDark } };
    } else if (isOffcutDepleted) {
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.roseLight } };
      stCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.roseDark } };
    } else {
      stCell.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateMuted } };
    }

    const pcCell = row.getCell(12);
    pcCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (isOffcutDepleted) {
      pcCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.roseLight } };
      pcCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.roseDark } };
    } else if (origOffcutPieces > 0) {
      pcCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberLight } };
      pcCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.amberDark } };
    } else {
      pcCell.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.slateMuted } };
    }

    if (sourceTexts.length > 0 || consumerTexts.length > 0) {
      row.getCell(13).font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.indigoMed } };
    }

    row.getCell(14).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(14).numFmt = '#,##0.00';

    row.getCell(15).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(15).numFmt = '#,##0.000';

    row.getCell(16).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(16).numFmt = '#,##0.00';
    row.getCell(16).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoMed } };

    row.getCell(17).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(17).numFmt = '0.0%';

    // Auto row height for wrapped links/offcut displays
    const lineCount = Math.max(
      linkColText.split('\n').length,
      Math.ceil(offcutText.length / 26),
      Math.ceil(specText.length / 28)
    );
    row.height = Math.max(23, Math.min(54, lineCount * 16 + 8));
  });

  // Footer Grand Total Row (real Excel SUM formulas!)
  const itemEndRow = itemStartRow + filteredItems.length - 1;
  const totalRow1Idx = itemEndRow + 1;
  const tRow1 = ws1.getRow(totalRow1Idx);
  tRow1.height = 28;
  ws1.mergeCells(totalRow1Idx, 1, totalRow1Idx, 6);
  tRow1.getCell(1).value = `รวมทั้งหมดในตาราง (${filteredItems.length} รายการ)`;
  tRow1.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };

  if (filteredItems.length > 0) {
    tRow1.getCell(7).value = { formula: `SUM(G${itemStartRow}:G${itemEndRow})` };
    tRow1.getCell(9).value = { formula: `SUM(I${itemStartRow}:I${itemEndRow})` };
    tRow1.getCell(14).value = { formula: `SUM(N${itemStartRow}:N${itemEndRow})` };
    tRow1.getCell(16).value = { formula: `SUM(P${itemStartRow}:P${itemEndRow})` };
    tRow1.getCell(17).value = `${n(kpiWeightKg / 1000, 3)} ตัน`;
  } else {
    tRow1.getCell(7).value = 0;
    tRow1.getCell(9).value = 0;
    tRow1.getCell(14).value = 0;
    tRow1.getCell(16).value = 0;
    tRow1.getCell(17).value = '0.000 ตัน';
  }

  for (let c = 1; c <= totalCols1; c++) {
    const cell = tRow1.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
    cell.border = TOTAL_BORDER;
    if (c === 7 || c === 9 || c === 14 || c === 16 || c === 17) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
  }
  tRow1.getCell(7).numFmt = '#,##0';
  tRow1.getCell(9).numFmt = '#,##0';
  tRow1.getCell(14).numFmt = '#,##0.00';
  tRow1.getCell(16).numFmt = '#,##0.00';

  ws1.autoFilter = { from: { row: 7, column: 1 }, to: { row: Math.max(7, itemEndRow), column: totalCols1 } };
  ws1.columns = [
    { width: 7 },  // 1 ลำดับ
    { width: 28 }, // 2 หมวด
    { width: 32 }, // 3 ชื่อชิ้นส่วน
    { width: 11 }, // 4 ชนิดเหล็ก
    { width: 28 }, // 5 สเปก/แหล่งตัด
    { width: 12 }, // 6 ตัดใช้
    { width: 12 }, // 7 จำนวนชิ้น
    { width: 12 }, // 8 ได้ท่อน/เส้น
    { width: 13 }, // 9 เส้นเต็มที่ใช้
    { width: 24 }, // 10 เศษเหลือ/เส้น
    { width: 16 }, // 11 สถานะเศษ
    { width: 16 }, // 12 ท่อนเศษ
    { width: 34 }, // 13 เชื่อมโยงเศษ
    { width: 15 }, // 14 รวมตัดจริง
    { width: 10 }, // 15 กก./ม.
    { width: 16 }, // 16 น้ำหนักรวม
    { width: 11 }  // 17 % เศษ
  ];

  // ──────────────────────────────────────────────────────
  // SHEET 2: สรุปรวม GRAND TOTAL (พร้อมยอดรวม 6m / 10m / 12m + น้ำหนักสั่งซื้อ!)
  // ──────────────────────────────────────────────────────
  const ws2 = wb.addWorksheet('สรุปรวม GRAND TOTAL', {
    views: [{ state: 'frozen', ySplit: 5 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const summaryMap = {};
  const linearSummaryItems = categoryScopeItems.filter(it => !['wall_finish', 'concrete', 'ceiling', 'area_sqm', 'plate'].includes(it.materialCategory));
  linearSummaryItems.forEach(it => {
    const type = (it.rebarType || it.barType || 'DB20').toUpperCase().trim();
    const unitW = Number(it.unitWeight || it.weightPerMeter) || getUnitWeight(type, 2.47);
    if (!summaryMap[type]) {
      summaryMap[type] = {
        type,
        unitW,
        bars6: 0,
        bars10: 0,
        bars12: 0,
        totalBars: 0,
        totalCutLength: 0,
        totalCutWeightKg: 0,
        totalOrderWeightKg: 0
      };
    }
    const stdLen = Number(it.standardLength) || 12;
    const rawBars = it.standardBarsNeeded !== undefined ? Number(it.standardBarsNeeded) : (Number(it.barsNeeded) || 0);
    const isNoNewBar = Boolean(it.isComboSecondary || (it.isReusedOffcut && !(rawBars > 0)));
    const bars = isNoNewBar ? 0 : rawBars;

    if (bars > 0) {
      if (stdLen <= 6) summaryMap[type].bars6 += bars;
      else if (stdLen <= 10) summaryMap[type].bars10 += bars;
      else summaryMap[type].bars12 += bars;
      summaryMap[type].totalBars += bars;
      summaryMap[type].totalOrderWeightKg += bars * stdLen * unitW;
    }
    const cutMeters = Number(it.totalCutLength) || ((Number(it.cutLength) || 0) * (Number(it.quantity) || 1));
    const cutKg = Number(it.totalWeightKg !== undefined ? it.totalWeightKg : (it.weightKg !== undefined ? it.weightKg : (cutMeters * unitW)));
    summaryMap[type].totalCutLength += cutMeters;
    summaryMap[type].totalCutWeightKg += cutKg;
  });

  const sortedTypes = Object.keys(summaryMap).sort((a, b) => getRebarSortRank(a) - getRebarSortRank(b));
  const totalCols2 = 12;

  applyBanner(
    ws2,
    totalCols2,
    isSingleLinear ? `ตารางสรุปยอดสั่งซื้อหมวด${bMeta.sheet} (GRAND TOTAL)` : 'ตารางสรุปยอดสั่งซื้อเหล็กทั้งโครงการ (GRAND TOTAL – ทุกหมวดหมู่)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  รวมทั้งหมด ${linearSummaryItems.length} รายการ  |  แยกสเปกความยาว 6.0 ม. / 10.0 ม. / 12.0 ม.`,
    COLORS.indigoDark
  );
  ws2.getRow(3).height = 10;

  const headers2 = [
    'ลำดับ',
    'ขนาดเหล็ก',
    'ประเภท (มอก.)',
    'เส้น 6.0 ม.',
    'เส้น 10.0 ม.',
    'เส้น 12.0 ม.',
    'รวมสั่งซื้อ (เส้น)',
    'ความยาวตัดจริง (ม.)',
    'กก./ม.',
    'น้ำหนักตัดใช้ (กก.)',
    'น้ำหนักตัดใช้ (ตัน)',
    'น้ำหนักสั่งซื้อจริง (ตัน)'
  ];

  const hRow2 = ws2.getRow(5);
  hRow2.height = 30;
  headers2.forEach((h, idx) => {
    const cell = hRow2.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.white } };
    const fillCol = idx === 6 ? COLORS.emeraldDark : (idx >= 9 ? COLORS.indigoDark : COLORS.slateHeader);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = { vertical: 'middle', horizontal: idx >= 3 ? 'right' : (idx === 0 || idx === 1 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const s2Start = 6;
  sortedTypes.forEach((type, i) => {
    const s = summaryMap[type];
    const rIdx = s2Start + i;
    const row = ws2.getRow(rIdx);
    row.height = 24;
    const zebraBg = i % 2 === 1 ? COLORS.slateZebra : COLORS.white;

    const vals = [
      i + 1,
      type,
      getSteelCategoryLabel(type),
      s.bars6,
      s.bars10,
      s.bars12,
      s.totalBars,
      n(s.totalCutLength),
      n(s.unitW, 3),
      n(s.totalCutWeightKg),
      n(s.totalCutWeightKg / 1000, 3),
      n(s.totalOrderWeightKg / 1000, 3)
    ];

    vals.forEach((v, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = v;
      cell.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.textDark } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', horizontal: cIdx >= 3 ? 'right' : (cIdx === 0 || cIdx === 1 ? 'center' : 'left') };
    });

    row.getCell(2).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
    row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
    row.getCell(4).numFmt = '#,##0;-#,##0;"-"';
    row.getCell(5).numFmt = '#,##0;-#,##0;"-"';
    row.getCell(6).numFmt = '#,##0;-#,##0;"-"';
    row.getCell(7).numFmt = '#,##0';
    row.getCell(7).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
    row.getCell(8).numFmt = '#,##0.00';
    row.getCell(9).numFmt = '#,##0.000';
    row.getCell(10).numFmt = '#,##0.00';
    row.getCell(10).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoMed } };
    row.getCell(11).numFmt = '#,##0.000';
    row.getCell(12).numFmt = '#,##0.000';
    row.getCell(12).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
  });

  const s2End = s2Start + sortedTypes.length - 1;
  const tRow2Idx = s2End + 1;
  const tRow2 = ws2.getRow(tRow2Idx);
  tRow2.height = 28;
  ws2.mergeCells(tRow2Idx, 1, tRow2Idx, 3);
  tRow2.getCell(1).value = 'รวมทั้งหมดทั้งโครงการ (GRAND TOTAL)';
  tRow2.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };

  if (sortedTypes.length > 0) {
    tRow2.getCell(4).value = { formula: `SUM(D${s2Start}:D${s2End})` };
    tRow2.getCell(5).value = { formula: `SUM(E${s2Start}:E${s2End})` };
    tRow2.getCell(6).value = { formula: `SUM(F${s2Start}:F${s2End})` };
    tRow2.getCell(7).value = { formula: `SUM(G${s2Start}:G${s2End})` };
    tRow2.getCell(8).value = { formula: `SUM(H${s2Start}:H${s2End})` };
    tRow2.getCell(9).value = '-';
    tRow2.getCell(10).value = { formula: `SUM(J${s2Start}:J${s2End})` };
    tRow2.getCell(11).value = { formula: `SUM(K${s2Start}:K${s2End})` };
    tRow2.getCell(12).value = { formula: `SUM(L${s2Start}:L${s2End})` };
  }

  for (let c = 1; c <= totalCols2; c++) {
    const cell = tRow2.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 4) cell.alignment = { vertical: 'middle', horizontal: c === 9 ? 'center' : 'right' };
  }
  tRow2.getCell(4).numFmt = '#,##0;-#,##0;"-"';
  tRow2.getCell(5).numFmt = '#,##0;-#,##0;"-"';
  tRow2.getCell(6).numFmt = '#,##0;-#,##0;"-"';
  tRow2.getCell(7).numFmt = '#,##0';
  tRow2.getCell(8).numFmt = '#,##0.00';
  tRow2.getCell(10).numFmt = '#,##0.00';
  tRow2.getCell(11).numFmt = '#,##0.000';
  tRow2.getCell(12).numFmt = '#,##0.000';

  ws2.columns = [
    { width: 7 }, { width: 14 }, { width: 24 }, { width: 13 }, { width: 13 }, { width: 13 },
    { width: 16 }, { width: 19 }, { width: 10 }, { width: 18 }, { width: 16 }, { width: 20 }
  ];

  // ──────────────────────────────────────────────────────
  // SHEET 3: สรุปแยกหมวดงาน (สวย ชัด ไม่โดนตัดข้อความ พร้อม Subtotal)
  // ──────────────────────────────────────────────────────
  const ws3 = wb.addWorksheet('สรุปแยกหมวดงาน', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols3 = 9;
  applyBanner(
    ws3,
    totalCols3,
    'ตารางสรุปยอดเหล็กแยกตามหมวด / กลุ่มงานโครงสร้าง',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  แสดงยอดสั่งซื้อแยก 6m / 10m / 12m และน้ำหนักสุทธิรายหมวด`,
    COLORS.slateHeader
  );

  const groupMap = {};
  linearSummaryItems.forEach(it => {
    const grp = (it.group || it.category || 'งานโครงสร้างทั่วไป').trim();
    if (!groupMap[grp]) groupMap[grp] = [];
    groupMap[grp].push(it);
  });

  let curRow3 = 4;
  Object.entries(groupMap).forEach(([grp, grpItems]) => {
    // Group Title Bar
    ws3.mergeCells(curRow3, 1, curRow3, totalCols3);
    const gCell = ws3.getCell(curRow3, 1);
    gCell.value = `🏗️ หมวดงาน: ${grp} (${grpItems.length} รายการ)`;
    gCell.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: COLORS.indigoDark } };
    gCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoLight } };
    gCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    for (let c = 1; c <= totalCols3; c++) ws3.getCell(curRow3, c).border = THIN_BORDER;
    ws3.getRow(curRow3).height = 26;
    curRow3++;

    // Sub-table Header
    const subHeaders = ['ขนาดเหล็ก', 'ประเภท (มอก.)', 'เส้น 6.0 ม.', 'เส้น 10.0 ม.', 'เส้น 12.0 ม.', 'รวมสั่งซื้อ (เส้น)', 'ความยาวตัดจริง (ม.)', 'น้ำหนักตัดใช้ (กก.)', 'น้ำหนักตัดใช้ (ตัน)'];
    const shRow = ws3.getRow(curRow3);
    shRow.height = 26;
    subHeaders.forEach((h, idx) => {
      const cell = shRow.getCell(idx + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx === 5 ? COLORS.emeraldDark : COLORS.slateSub } };
      cell.alignment = { vertical: 'middle', horizontal: idx >= 2 ? 'right' : (idx === 0 ? 'center' : 'left') };
      cell.border = THIN_BORDER;
    });
    curRow3++;

    const subMap = {};
    grpItems.forEach(it => {
      const type = (it.rebarType || it.barType || 'DB20').toUpperCase().trim();
      const unitW = Number(it.unitWeight || it.weightPerMeter) || getUnitWeight(type, 2.47);
      if (!subMap[type]) subMap[type] = { bars6: 0, bars10: 0, bars12: 0, bars: 0, len: 0, weight: 0 };
      const stdLen = Number(it.standardLength) || 12;
      const rawBars = it.standardBarsNeeded !== undefined ? Number(it.standardBarsNeeded) : (Number(it.barsNeeded) || 0);
      const isNoNewBar = Boolean(it.isComboSecondary || (it.isReusedOffcut && !(rawBars > 0)));
      const bars = isNoNewBar ? 0 : rawBars;
      if (bars > 0) {
        if (stdLen <= 6) subMap[type].bars6 += bars;
        else if (stdLen <= 10) subMap[type].bars10 += bars;
        else subMap[type].bars12 += bars;
        subMap[type].bars += bars;
      }
      const cutMeters = Number(it.totalCutLength) || ((Number(it.cutLength) || 0) * (Number(it.quantity) || 1));
      const cutKg = Number(it.totalWeightKg !== undefined ? it.totalWeightKg : (it.weightKg !== undefined ? it.weightKg : (cutMeters * unitW)));
      subMap[type].len += cutMeters;
      subMap[type].weight += cutKg;
    });

    const grpSortedTypes = Object.keys(subMap).sort((a, b) => getRebarSortRank(a) - getRebarSortRank(b));
    const subStart = curRow3;
    grpSortedTypes.forEach((type, i) => {
      const s = subMap[type];
      const row = ws3.getRow(curRow3);
      row.height = 23;
      const zebraBg = i % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [type, getSteelCategoryLabel(type), s.bars6, s.bars10, s.bars12, s.bars, n(s.len), n(s.weight), n(s.weight / 1000, 3)];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: cIdx >= 2 ? 'right' : (cIdx === 0 ? 'center' : 'left') };
      });
      row.getCell(1).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
      row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
      row.getCell(3).numFmt = '#,##0;-#,##0;"-"';
      row.getCell(4).numFmt = '#,##0;-#,##0;"-"';
      row.getCell(5).numFmt = '#,##0;-#,##0;"-"';
      row.getCell(6).numFmt = '#,##0';
      row.getCell(6).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0.00';
      row.getCell(8).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoMed } };
      row.getCell(9).numFmt = '#,##0.000';
      curRow3++;
    });

    // Subtotal row per group
    const subEnd = curRow3 - 1;
    const subTotalRow = ws3.getRow(curRow3);
    subTotalRow.height = 25;
    ws3.mergeCells(curRow3, 1, curRow3, 2);
    subTotalRow.getCell(1).value = `รวมหมวด ${grp}`;
    subTotalRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    if (grpSortedTypes.length > 0) {
      subTotalRow.getCell(3).value = { formula: `SUM(C${subStart}:C${subEnd})` };
      subTotalRow.getCell(4).value = { formula: `SUM(D${subStart}:D${subEnd})` };
      subTotalRow.getCell(5).value = { formula: `SUM(E${subStart}:E${subEnd})` };
      subTotalRow.getCell(6).value = { formula: `SUM(F${subStart}:F${subEnd})` };
      subTotalRow.getCell(7).value = { formula: `SUM(G${subStart}:G${subEnd})` };
      subTotalRow.getCell(8).value = { formula: `SUM(H${subStart}:H${subEnd})` };
      subTotalRow.getCell(9).value = { formula: `SUM(I${subStart}:I${subEnd})` };
    }
    for (let c = 1; c <= totalCols3; c++) {
      const cell = subTotalRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 3) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
    subTotalRow.getCell(3).numFmt = '#,##0;-#,##0;"-"';
    subTotalRow.getCell(4).numFmt = '#,##0;-#,##0;"-"';
    subTotalRow.getCell(5).numFmt = '#,##0;-#,##0;"-"';
    subTotalRow.getCell(6).numFmt = '#,##0';
    subTotalRow.getCell(7).numFmt = '#,##0.00';
    subTotalRow.getCell(8).numFmt = '#,##0.00';
    subTotalRow.getCell(9).numFmt = '#,##0.000';
    curRow3 += 2;
  });

  ws3.columns = [
    { width: 14 }, { width: 25 }, { width: 13 }, { width: 13 }, { width: 13 },
    { width: 17 }, { width: 20 }, { width: 18 }, { width: 18 }
  ];

  // ──────────────────────────────────────────────────────
  // SHEET 4: คลังเศษเหล็กสะสม (แนบเฉพาะหมวดที่มีเศษหรือโหมดรวม)
  // ──────────────────────────────────────────────────────
  if (!isSingleLinear || category === 'rebar' || scopedOffcuts.length > 0) {
    appendOffcutsInventorySheet(wb, scopedOffcuts, {
      minUsable,
      filter: 'all',
      sortBy: 'length',
      sortDir: 'desc'
    });
  }

  // ──────────────────────────────────────────────────────
  // SHEETS 5–9 (โหมดรวมทุกหมวด 'all'): แนบชีทเฉพาะทางของทุกหมวดที่มีข้อมูล!
  // ──────────────────────────────────────────────────────
  if (!isSingleLinear) {
    const concreteItems = categoryScopeItems.filter(it => it.materialCategory === 'concrete');
    if (concreteItems.length > 0) {
      appendConcreteSheets(wb, concreteItems, { sortBy: 'name', sortDir: 'asc', groupFilter, includeSummarySheet: false });
    }
    const wallFinishItems = categoryScopeItems.filter(it => it.materialCategory === 'wall_finish');
    if (wallFinishItems.length > 0) {
      appendWallFinishSheets(wb, wallFinishItems, { sortBy: 'name', sortDir: 'asc', groupFilter, includeSummarySheet: false });
    }
    const ceilingItems = categoryScopeItems.filter(it => it.materialCategory === 'ceiling');
    if (ceilingItems.length > 0) {
      appendCeilingSheets(wb, ceilingItems, { sortBy: 'name', sortDir: 'asc', groupFilter, includeSummarySheet: false });
    }
    const areaSqmItems = categoryScopeItems.filter(it => it.materialCategory === 'area_sqm');
    if (areaSqmItems.length > 0) {
      appendAreaSqmSheets(wb, areaSqmItems, { sortBy: 'name', sortDir: 'asc', groupFilter, includeSummarySheet: false });
    }
    const plateItems = categoryScopeItems.filter(it => it.materialCategory === 'plate');
    if (plateItems.length > 0) {
      appendPlateSheets(wb, plateItems, { sortBy: 'name', sortDir: 'asc', groupFilter, includeSummarySheet: false });
    }
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

// ========================================================
// 2) Dedicated Offcuts Inventory Workbook (2 Styled Sheets!)
// ========================================================
export async function buildOffcutsWorkbookBuffer(allOffcuts = [], options = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Antigravity BBS & Steel Takeoff';
  wb.created = new Date();

  const minUsable = Math.max(0.3, Number(options.minUsable) || 1.5);

  // Sheet 1: คลังเศษเหล็กสะสม (ตามตัวกรองและการเรียงที่หน้าเว็บ)
  appendOffcutsInventorySheet(wb, allOffcuts, options);

  // Sheet 2: สรุปเศษแยกตามขนาดเหล็ก
  const ws2 = wb.addWorksheet('สรุปเศษแยกตามขนาด', {
    views: [{ state: 'frozen', ySplit: 5 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const bySize = {};
  allOffcuts.forEach(o => {
    const tp = (o.rebarType || o.barType || 'DB20').toUpperCase().trim();
    const len = Number(o.length) || 0;
    const unitW = Number(o.unitWeight) || getUnitWeight(tp, 0.888);
    if (!bySize[tp]) {
      bySize[tp] = { type: tp, usablePcs: 0, scrapPcs: 0, availMeters: 0, availKg: 0, usedPcs: 0, usedKg: 0 };
    }
    if (o.status === 'used') {
      const usedQty = Number(o.usedQuantity || o.originalQuantity || o.quantity) || 1;
      bySize[tp].usedPcs += usedQty;
      bySize[tp].usedKg += len * usedQty * unitW;
    } else if (o.status === 'available' && Number(o.quantity ?? 0) > 0) {
      const q = Number(o.quantity ?? 0);
      if (len >= minUsable) bySize[tp].usablePcs += q;
      else bySize[tp].scrapPcs += q;
      bySize[tp].availMeters += len * q;
      bySize[tp].availKg += Number(o.weightKg) || (len * q * unitW);
    }
  });

  const sortedSizes = Object.keys(bySize).sort((a, b) => getRebarSortRank(a) - getRebarSortRank(b));
  const totalCols = 8;

  applyBanner(
    ws2,
    totalCols,
    'สรุปคลังเศษเหล็กแยกตามขนาด (Offcut Summary by Steel Size)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  เกณฑ์เศษยาวพร้อมใช้: ≥ ${minUsable} ม.`,
    COLORS.amberDark
  );
  ws2.getRow(3).height = 10;

  const headers = [
    'ขนาดเหล็ก',
    'ประเภท (มอก.)',
    `เศษยาวพร้อมใช้ ≥${minUsable}ม. (ท่อน)`,
    `เศษสั้น/ทิ้ง <${minUsable}ม. (ท่อน)`,
    'ความยาวคงเหลือรวม (ม.)',
    'น้ำหนักคงเหลือรวม (กก.)',
    'นำกลับมาใช้แล้ว (ท่อน)',
    'น้ำหนักที่ประหยัดได้ (กก.)'
  ];

  const hRow = ws2.getRow(5);
  hRow.height = 30;
  headers.forEach((h, idx) => {
    const cell = hRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.white } };
    const fillCol = idx === 2 ? COLORS.emeraldDark : (idx === 3 ? COLORS.roseDark : (idx >= 6 ? COLORS.blueDark : COLORS.slateHeader));
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillCol } };
    cell.alignment = { vertical: 'middle', horizontal: idx >= 2 ? 'right' : (idx === 0 ? 'center' : 'left'), wrapText: true };
    cell.border = THIN_BORDER;
  });

  const sStart = 6;
  sortedSizes.forEach((tp, i) => {
    const s = bySize[tp];
    const row = ws2.getRow(sStart + i);
    row.height = 24;
    const zebraBg = i % 2 === 1 ? COLORS.slateZebra : COLORS.white;
    const vals = [tp, getSteelCategoryLabel(tp), s.usablePcs, s.scrapPcs, n(s.availMeters), n(s.availKg), s.usedPcs, n(s.usedKg)];
    vals.forEach((v, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = v;
      cell.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.textDark } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', horizontal: cIdx >= 2 ? 'right' : (cIdx === 0 ? 'center' : 'left') };
    });
    row.getCell(1).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.amberDark } };
    row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
    row.getCell(3).numFmt = '#,##0';
    row.getCell(3).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
    row.getCell(4).numFmt = '#,##0';
    row.getCell(4).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.roseDark } };
    row.getCell(5).numFmt = '#,##0.00';
    row.getCell(6).numFmt = '#,##0.00';
    row.getCell(7).numFmt = '#,##0';
    row.getCell(7).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.blueDark } };
    row.getCell(8).numFmt = '#,##0.00';
    row.getCell(8).font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
  });

  const sEnd = sStart + sortedSizes.length - 1;
  const tRowIdx = sEnd + 1;
  const tRow = ws2.getRow(tRowIdx);
  tRow.height = 28;
  ws2.mergeCells(tRowIdx, 1, tRowIdx, 2);
  tRow.getCell(1).value = 'รวมคลังเศษทุกขนาด';
  tRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };

  if (sortedSizes.length > 0) {
    tRow.getCell(3).value = { formula: `SUM(C${sStart}:C${sEnd})` };
    tRow.getCell(4).value = { formula: `SUM(D${sStart}:D${sEnd})` };
    tRow.getCell(5).value = { formula: `SUM(E${sStart}:E${sEnd})` };
    tRow.getCell(6).value = { formula: `SUM(F${sStart}:F${sEnd})` };
    tRow.getCell(7).value = { formula: `SUM(G${sStart}:G${sEnd})` };
    tRow.getCell(8).value = { formula: `SUM(H${sStart}:H${sEnd})` };
  }
  for (let c = 1; c <= totalCols; c++) {
    const cell = tRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.emeraldDark } };
    cell.border = TOTAL_BORDER;
    if (c >= 3) cell.alignment = { vertical: 'middle', horizontal: 'right' };
  }
  tRow.getCell(3).numFmt = '#,##0';
  tRow.getCell(4).numFmt = '#,##0';
  tRow.getCell(5).numFmt = '#,##0.00';
  tRow.getCell(6).numFmt = '#,##0.00';
  tRow.getCell(7).numFmt = '#,##0';
  tRow.getCell(8).numFmt = '#,##0.00';

  ws2.columns = [
    { width: 14 }, { width: 25 }, { width: 22 }, { width: 20 },
    { width: 22 }, { width: 22 }, { width: 20 }, { width: 22 }
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
