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

const sortBbsItems = (items, sortBy = 'size', sortDir = 'asc') => {
  const mul = sortDir === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    let diff = 0;
    if (sortBy === 'size') {
      diff = getRebarSortRank(a.rebarType || a.barType) - getRebarSortRank(b.rebarType || b.barType);
    } else if (sortBy === 'name') {
      diff = compareNaturalThai(a.label || a.member, b.label || b.member);
    } else if (sortBy === 'time') {
      diff = getRecordTimestamp(a) - getRecordTimestamp(b);
    } else if (sortBy === 'cutLength') {
      diff = (Number(a.cutLength) || 0) - (Number(b.cutLength) || 0);
    } else if (sortBy === 'offcutLength') {
      diff = getItemMaxOffcutLength(a) - getItemMaxOffcutLength(b);
    } else if (sortBy === 'bars') {
      const ba = Number(a.standardBarsNeeded !== undefined ? a.standardBarsNeeded : (a.barsNeeded || 0));
      const bb = Number(b.standardBarsNeeded !== undefined ? b.standardBarsNeeded : (b.barsNeeded || 0));
      diff = ba - bb;
    } else if (sortBy === 'quantity') {
      diff = (Number(a.quantity) || 0) - (Number(b.quantity) || 0);
    } else if (sortBy === 'weight') {
      const wa = Number(a.totalWeightKg !== undefined ? a.totalWeightKg : (a.weightKg || 0));
      const wb = Number(b.totalWeightKg !== undefined ? b.totalWeightKg : (b.weightKg || 0));
      diff = wa - wb;
    }
    if (diff !== 0) return diff * mul;
    return compareNaturalThai(a.label || a.member, b.label || b.member);
  });
};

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
    size: 'ขนาดเหล็ก',
    name: 'ชื่อชิ้นส่วน (T1→T15)',
    time: 'เวลาที่สร้าง',
    cutLength: 'ความยาวตัด',
    offcutLength: 'ความยาวเศษ',
    length: 'ความยาวเศษ',
    bars: 'จำนวนเส้นเต็ม',
    quantity: 'จำนวนท่อน/ชิ้น',
    weight: 'น้ำหนักรวม'
  };
  return `${names[sortBy] || 'ขนาดเหล็ก'} (${sortDir === 'desc' ? 'มาก→น้อย / ยาว→สั้น' : 'น้อย→มาก / สั้น→ยาว'})`;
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
// 1) Main BBS Workbook (4 Styled Sheets matching Web UI!)
// ========================================================
export async function buildBbsWorkbookBuffer(allItems, allOffcuts = [], options = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Antigravity BBS & Steel Takeoff';
  wb.created = new Date();

  const sortBy = options.sortBy || 'size';
  const sortDir = options.sortDir || 'asc';
  const groupFilter = options.group && options.group !== 'ทั้งหมด' ? options.group : '';
  const sizeFilter = options.size && options.size !== 'ทั้งหมด' ? options.size.toUpperCase().trim() : '';
  const minUsable = Math.max(0.3, Number(options.minUsable) || 1.5);

  const filteredItems = sortBbsItems(
    allItems.filter(it => {
      const grp = it.group || it.category || 'งานโครงสร้างทั่วไป';
      const sz = (it.rebarType || it.barType || '').toUpperCase().trim();
      if (groupFilter && grp !== groupFilter) return false;
      if (sizeFilter && sz !== sizeFilter) return false;
      return true;
    }),
    sortBy,
    sortDir
  );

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
  const availOffcuts = allOffcuts.filter(o => o.status === 'available' && Number(o.quantity ?? 0) > 0);
  const availOffcutPcs = availOffcuts.reduce((s, o) => s + Number(o.quantity ?? 0), 0);
  const availOffcutMeters = n(availOffcuts.reduce((s, o) => s + ((Number(o.length) || 0) * Number(o.quantity ?? 0)), 0));

  // ──────────────────────────────────────────────────────
  // SHEET 1: ตารางถอดเหล็ก (BBS) — ตรงตามหน้าเว็บ 100%
  // ──────────────────────────────────────────────────────
  const ws1 = wb.addWorksheet('ตารางถอดเหล็ก (BBS)', {
    views: [{ state: 'frozen', ySplit: 7 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols1 = 17;
  applyBanner(
    ws1,
    totalCols1,
    'ตารางถอดเหล็กเส้นและคำนวณเศษคงเหลือ (Bar Bending Schedule & Offcut Tracking)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  หมวด: ${groupFilter || 'ทุกหมวดงาน'}  |  ขนาด: ${sizeFilter || 'ทุกขนาด'}  |  เรียงตาม: ${getSortLabel(sortBy, sortDir)}`,
    COLORS.emeraldDark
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
  allItems.filter(it => !['wall_finish', 'concrete', 'ceiling', 'area_sqm'].includes(it.materialCategory)).forEach(it => {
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
    'ตารางสรุปยอดสั่งซื้อเหล็กทั้งโครงการ (GRAND TOTAL – ทุกหมวดหมู่)',
    `ส่งออกเมื่อ: ${formatThaiDateTime()}  |  รวมทั้งหมด ${allItems.length} รายการ  |  แยกสเปกความยาว 6.0 ม. / 10.0 ม. / 12.0 ม.`,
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
  allItems.filter(it => !['wall_finish', 'concrete', 'ceiling', 'area_sqm'].includes(it.materialCategory)).forEach(it => {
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
  // SHEET 4: คลังเศษเหล็กสะสม (แนบให้ครบจบในไฟล์เดียว!)
  // ──────────────────────────────────────────────────────
  appendOffcutsInventorySheet(wb, allOffcuts, {
    minUsable,
    filter: 'all',
    sortBy: 'length',
    sortDir: 'desc'
  });

  // ──────────────────────────────────────────────────────
  // SHEET 5: สรุปงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (แสดงอัตโนมัติเมื่อมีรายการ wall_finish)
  // ──────────────────────────────────────────────────────
  const wallFinishItems = allItems.filter(it => it.materialCategory === 'wall_finish');
  if (wallFinishItems.length > 0) {
    const ws5 = wb.addWorksheet('สรุปงานก่อ-ฉาบ-ทาสี', {
      views: [{ state: 'frozen', ySplit: 5 }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const totalCols5 = 15;
    applyBanner(
      ws5,
      totalCols5,
      '🧱🎨 รายการถอดปริมาณงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (BOQ สถาปัตย์)',
      `จำนวน ${wallFinishItems.length} รายการ | รวมเผื่อเสียหายและคำนวณยอดสั่งซื้อวัสดุจริง (อิฐ / ปูนก่อ / ปูนฉาบ / ทราย / สีรองพื้น / สีทับหน้า)`,
      COLORS.roseDark
    );

    const headers5 = [
      'ลำดับ', 'หมวดงาน', 'ชื่อผนัง / รายการ', 'ขนาด (ยาว×สูง ม.)', 'จำนวน (แผง)',
      'หักช่องเปิด (ตร.ม.)', 'พื้นที่สุทธิ (ตร.ม.)', 'ชนิดอิฐ', 'จำนวนอิฐ (ก้อน/แผ่น)',
      'ปูนก่อ (ถุง)', 'พื้นที่ฉาบ (ตร.ม.)', 'ปูนฉาบ (ถุง)', 'พื้นที่ทาสี (ตร.ม.)',
      'สีรองพื้น (ก.ล.)', 'สีทับหน้า (ก.ล.)'
    ];
    const hRow5 = ws5.getRow(5);
    hRow5.height = 30;
    headers5.forEach((h, i) => {
      const cell = hRow5.getCell(i + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 6 ? COLORS.roseDark : COLORS.slateHeader } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = THIN_BORDER;
    });

    const dataStart5 = 6;
    let curRow5 = dataStart5;
    wallFinishItems.forEach((item, idx) => {
      const wf = calculateWallFinishTakeoff(item);
      const row = ws5.getRow(curRow5);
      row.height = 24;
      const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานผนัง').trim(),
        (item.label || item.member || 'ผนัง').trim(),
        `${wf.wallLength} × ${wf.wallHeight}`,
        wf.quantity,
        wf.openingAreaSqm,
        wf.netWallAreaSqm,
        wf.includeBrick ? wf.brickShortLabel : '-',
        wf.includeBrick ? wf.brickQty : 0,
        wf.includeBrick ? wf.mortarCementBags : 0,
        wf.includePlaster ? wf.plasterAreaSqm : 0,
        wf.includePlaster ? wf.plasterCementBags : 0,
        wf.includePaint ? wf.paintAreaSqm : 0,
        wf.includePaint ? wf.primerGallons : 0,
        wf.includePaint ? wf.topCoatGallons : 0
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: cIdx >= 4 && cIdx !== 7 ? 'right' : (cIdx === 0 || cIdx === 3 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(7).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.roseDark } };
      row.getCell(6).numFmt = '#,##0.00';
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(9).numFmt = '#,##0';
      row.getCell(10).numFmt = '#,##0.00';
      row.getCell(11).numFmt = '#,##0.00';
      row.getCell(12).numFmt = '#,##0.00';
      row.getCell(13).numFmt = '#,##0.00';
      row.getCell(14).numFmt = '#,##0.00';
      row.getCell(15).numFmt = '#,##0.00';
      curRow5++;
    });

    const dataEnd5 = curRow5 - 1;
    const totRow5 = ws5.getRow(curRow5);
    totRow5.height = 28;
    ws5.mergeCells(curRow5, 1, curRow5, 4);
    totRow5.getCell(1).value = 'รวมทั้งหมดทุกผนัง (GRAND TOTAL)';
    totRow5.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    totRow5.getCell(5).value = { formula: `SUM(E${dataStart5}:E${dataEnd5})` };
    totRow5.getCell(6).value = { formula: `SUM(F${dataStart5}:F${dataEnd5})` };
    totRow5.getCell(7).value = { formula: `SUM(G${dataStart5}:G${dataEnd5})` };
    totRow5.getCell(8).value = '-';
    totRow5.getCell(9).value = { formula: `SUM(I${dataStart5}:I${dataEnd5})` };
    totRow5.getCell(10).value = { formula: `SUM(J${dataStart5}:J${dataEnd5})` };
    totRow5.getCell(11).value = { formula: `SUM(K${dataStart5}:K${dataEnd5})` };
    totRow5.getCell(12).value = { formula: `SUM(L${dataStart5}:L${dataEnd5})` };
    totRow5.getCell(13).value = { formula: `SUM(M${dataStart5}:M${dataEnd5})` };
    totRow5.getCell(14).value = { formula: `SUM(N${dataStart5}:N${dataEnd5})` };
    totRow5.getCell(15).value = { formula: `SUM(O${dataStart5}:O${dataEnd5})` };
    for (let c = 1; c <= totalCols5; c++) {
      const cell = totRow5.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.roseLight } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.roseDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 5 && c !== 8) cell.alignment = { vertical: 'middle', horizontal: 'right' };
      if (c === 8) cell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
    totRow5.getCell(5).numFmt = '#,##0';
    totRow5.getCell(6).numFmt = '#,##0.00';
    totRow5.getCell(7).numFmt = '#,##0.00';
    totRow5.getCell(9).numFmt = '#,##0';
    totRow5.getCell(10).numFmt = '#,##0.00';
    totRow5.getCell(11).numFmt = '#,##0.00';
    totRow5.getCell(12).numFmt = '#,##0.00';
    totRow5.getCell(13).numFmt = '#,##0.00';
    totRow5.getCell(14).numFmt = '#,##0.00';
    totRow5.getCell(15).numFmt = '#,##0.00';

    ws5.columns = [
      { width: 8 }, { width: 24 }, { width: 26 }, { width: 14 }, { width: 12 },
      { width: 15 }, { width: 16 }, { width: 20 }, { width: 16 },
      { width: 13 }, { width: 15 }, { width: 13 }, { width: 15 },
      { width: 14 }, { width: 14 }
    ];
  }

  // ──────────────────────────────────────────────────────
  // SHEET 6: สรุปงานฝ้าเพดาน (แสดงอัตโนมัติเมื่อมีรายการ ceiling)
  // ──────────────────────────────────────────────────────
  const ceilingItems = allItems.filter(it => it.materialCategory === 'ceiling');
  if (ceilingItems.length > 0) {
    const ws6 = wb.addWorksheet('สรุปงานฝ้าเพดาน', {
      views: [{ state: 'frozen', ySplit: 5 }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const totalCols6 = 13;
    applyBanner(
      ws6,
      totalCols6,
      '🏠 รายการถอดปริมาณงานฝ้าเพดาน (Ceiling Takeoff BOQ)',
      `จำนวน ${ceilingItems.length} รายการ | แผ่นฝ้า โครงคร่าว ฉากริม สกรู ปูนฉาบรอยต่อ และสีทาฝ้า (รวมเผื่อตัดเศษ)`,
      COLORS.tealDark
    );

    const headers6 = [
      'ลำดับ', 'หมวดงาน', 'ชื่อห้อง / แนวฝ้า', 'ชนิดฝ้าเพดาน', 'ขนาด (ก×ย ม.)',
      'จำนวน (ห้อง)', 'หักช่องเปิด (ตร.ม.)', 'พื้นที่สุทธิ (ตร.ม.)', 'แผ่นฝ้า (แผ่น/เส้น)',
      'โครงคร่าว (เส้น)', 'ฉากริม (เส้น)', 'สกรู (ตัว)', 'สีทาฝ้ารวม (ก.ล.)'
    ];
    const hRow6 = ws6.getRow(5);
    hRow6.height = 30;
    headers6.forEach((h, i) => {
      const cell = hRow6.getCell(i + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 7 ? COLORS.tealDark : COLORS.slateHeader } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = THIN_BORDER;
    });

    const dataStart6 = 6;
    let curRow6 = dataStart6;
    ceilingItems.forEach((item, idx) => {
      const cf = calculateCeilingTakeoff(item);
      const row = ws6.getRow(curRow6);
      row.height = 24;
      const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานฝ้าเพดาน').trim(),
        (item.label || item.member || 'ฝ้าเพดาน').trim(),
        cf.ceilingShortLabel,
        `${cf.ceilingWidth} × ${cf.ceilingLength}`,
        cf.quantity,
        cf.openingAreaSqm,
        cf.netCeilingAreaSqm,
        cf.boardQty,
        cf.frameBars,
        cf.wallAngleBars,
        cf.screwQty,
        cf.includeCeilingPaint ? cf.ceilingTotalPaintGallons : 0
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: cIdx >= 5 ? 'right' : (cIdx === 0 || cIdx === 4 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(8).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.tealDark } };
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0.00';
      row.getCell(9).numFmt = '#,##0';
      row.getCell(10).numFmt = '#,##0';
      row.getCell(11).numFmt = '#,##0';
      row.getCell(12).numFmt = '#,##0';
      row.getCell(13).numFmt = '#,##0.00';
      curRow6++;
    });

    const dataEnd6 = curRow6 - 1;
    const totRow6 = ws6.getRow(curRow6);
    totRow6.height = 28;
    ws6.mergeCells(curRow6, 1, curRow6, 5);
    totRow6.getCell(1).value = 'รวมงานฝ้าเพดานทั้งหมด (GRAND TOTAL)';
    totRow6.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    totRow6.getCell(6).value = { formula: `SUM(F${dataStart6}:F${dataEnd6})` };
    totRow6.getCell(7).value = { formula: `SUM(G${dataStart6}:G${dataEnd6})` };
    totRow6.getCell(8).value = { formula: `SUM(H${dataStart6}:H${dataEnd6})` };
    totRow6.getCell(9).value = { formula: `SUM(I${dataStart6}:I${dataEnd6})` };
    totRow6.getCell(10).value = { formula: `SUM(J${dataStart6}:J${dataEnd6})` };
    totRow6.getCell(11).value = { formula: `SUM(K${dataStart6}:K${dataEnd6})` };
    totRow6.getCell(12).value = { formula: `SUM(L${dataStart6}:L${dataEnd6})` };
    totRow6.getCell(13).value = { formula: `SUM(M${dataStart6}:M${dataEnd6})` };
    for (let c = 1; c <= totalCols6; c++) {
      const cell = totRow6.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.tealLight } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.tealDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 6) cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
    totRow6.getCell(6).numFmt = '#,##0';
    totRow6.getCell(7).numFmt = '#,##0.00';
    totRow6.getCell(8).numFmt = '#,##0.00';
    totRow6.getCell(9).numFmt = '#,##0';
    totRow6.getCell(10).numFmt = '#,##0';
    totRow6.getCell(11).numFmt = '#,##0';
    totRow6.getCell(12).numFmt = '#,##0';
    totRow6.getCell(13).numFmt = '#,##0.00';

    ws6.columns = [
      { width: 8 }, { width: 24 }, { width: 26 }, { width: 22 }, { width: 14 },
      { width: 12 }, { width: 15 }, { width: 16 }, { width: 15 },
      { width: 14 }, { width: 13 }, { width: 12 }, { width: 15 }
    ];
  }

  // ──────────────────────────────────────────────────────
  // SHEET 7: สรุปงานคิดเป็นตารางเมตร (แสดงอัตโนมัติเมื่อมีรายการ area_sqm)
  // ──────────────────────────────────────────────────────
  const areaSqmItems = allItems.filter(it => it.materialCategory === 'area_sqm');
  if (areaSqmItems.length > 0) {
    const ws7 = wb.addWorksheet('สรุปงานตารางเมตร', {
      views: [{ state: 'frozen', ySplit: 5 }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    const totalCols7 = 11;
    applyBanner(
      ws7,
      totalCols7,
      '📐 รายการถอดปริมาณงานคิดเป็นตารางเมตร (ผนัง / ฝ้า / ทาสี / พื้น)',
      `จำนวน ${areaSqmItems.length} รายการ | แสดงพื้นที่เต็ม หักช่องเปิดประตู-หน้าต่าง พื้นที่สุทธิ และพื้นที่รวมเผื่อ BOQ`,
      COLORS.indigoDark
    );

    const headers7 = [
      'ลำดับ', 'หมวดงาน', 'ชื่อรายการ', 'ประเภทงาน', 'ขนาด (ก×ส ม.)',
      'จำนวน×ด้าน', 'พื้นที่เต็ม (ตร.ม.)', 'หักช่องเปิด (ตร.ม.)', 'พื้นที่สุทธิ (ตร.ม.)',
      'เผื่อ (%)', 'รวมสั่ง/BOQ (ตร.ม.)'
    ];
    const hRow7 = ws7.getRow(5);
    hRow7.height = 30;
    headers7.forEach((h, i) => {
      const cell = hRow7.getCell(i + 1);
      cell.value = h;
      cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.white } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 10 ? COLORS.indigoDark : COLORS.slateHeader } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = THIN_BORDER;
    });

    const dataStart7 = 6;
    let curRow7 = dataStart7;
    areaSqmItems.forEach((item, idx) => {
      const af = calculateAreaSqmTakeoff(item);
      const row = ws7.getRow(curRow7);
      row.height = 24;
      const zebraBg = idx % 2 === 1 ? COLORS.slateZebra : COLORS.white;
      const vals = [
        idx + 1,
        (item.group || item.category || 'งานตารางเมตร').trim(),
        (item.label || item.member || 'รายการพื้นที่').trim(),
        af.areaWorkShortLabel,
        `${af.areaWidth} × ${af.areaHeight}`,
        `${af.quantity} × ${af.areaSides} ด้าน`,
        af.grossAreaSqm,
        af.totalDeductAreaSqm,
        af.netAreaSqm,
        af.areaWastePercent,
        af.totalAreaSqm
      ];
      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: FONT_NAME, size: 9.5, color: { argb: COLORS.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: cIdx >= 6 ? 'right' : (cIdx === 0 || cIdx === 4 || cIdx === 5 ? 'center' : 'left'), wrapText: true };
      });
      row.getCell(11).font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.indigoDark } };
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(8).numFmt = '#,##0.00';
      row.getCell(9).numFmt = '#,##0.00';
      row.getCell(10).numFmt = '0.0"%"';
      row.getCell(11).numFmt = '#,##0.00';
      curRow7++;
    });

    const dataEnd7 = curRow7 - 1;
    const totRow7 = ws7.getRow(curRow7);
    totRow7.height = 28;
    ws7.mergeCells(curRow7, 1, curRow7, 6);
    totRow7.getCell(1).value = 'รวมพื้นที่ทั้งหมด (GRAND TOTAL)';
    totRow7.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
    totRow7.getCell(7).value = { formula: `SUM(G${dataStart7}:G${dataEnd7})` };
    totRow7.getCell(8).value = { formula: `SUM(H${dataStart7}:H${dataEnd7})` };
    totRow7.getCell(9).value = { formula: `SUM(I${dataStart7}:I${dataEnd7})` };
    totRow7.getCell(10).value = '-';
    totRow7.getCell(11).value = { formula: `SUM(K${dataStart7}:K${dataEnd7})` };
    for (let c = 1; c <= totalCols7; c++) {
      const cell = totRow7.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.indigoLight } };
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.indigoDark } };
      cell.border = TOTAL_BORDER;
      if (c >= 7 && c !== 10) cell.alignment = { vertical: 'middle', horizontal: 'right' };
      if (c === 10) cell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
    totRow7.getCell(7).numFmt = '#,##0.00';
    totRow7.getCell(8).numFmt = '#,##0.00';
    totRow7.getCell(9).numFmt = '#,##0.00';
    totRow7.getCell(11).numFmt = '#,##0.00';

    ws7.columns = [
      { width: 8 }, { width: 24 }, { width: 28 }, { width: 20 }, { width: 14 },
      { width: 13 }, { width: 16 }, { width: 16 }, { width: 16 }, { width: 11 }, { width: 18 }
    ];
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
