// ============================================================================
// Eccentric Pile Cap & Strap Beam Structural Engineering Engine (Verifiable)
// รองรับมาตรฐาน:
//   - MR2566 : กฎกระทรวง พ.ศ. 2566 / วสท. (SDM: 1.4D + 1.7L, φb=0.90, φv=0.85)
//   - ACI318 : ACI 318-19 (SDM: 1.2D + 1.6L, φb=0.90, φv=0.75)
//   - EIT_OLD: วสท. เดิม (SDM: 1.7D + 2.0L, φb=0.90, φv=0.85)
//   - WSD    : วิธีหน่วยแรงใช้งาน (1.0D + 1.0L)
// รองรับเสาเข็ม 1 ต้น, 2 ต้น, 3-9 ต้น (2D Full Biaxial Inertia Tensor) + Strap Beam
// หน่วยหลัก: ระยะ = cm, แรง = ton, โมเมนต์ = t-m, กำลังวัสดุ = ksc
// ============================================================================

export const DESIGN_CODES = {
  MR2566: {
    id: 'MR2566',
    label: 'กฎกระทรวง พ.ศ. 2566 / วสท. (1.4D + 1.7L)',
    shortLabel: 'กฎกระทรวง พ.ศ. 2566 (SDM)',
    method: 'SDM',
    gammaD: 1.4,
    gammaL: 1.7,
    phiB: 0.90,
    phiV: 0.85
  },
  ACI318: {
    id: 'ACI318',
    label: 'ACI 318-19 (1.2D + 1.6L)',
    shortLabel: 'ACI 318-19 (SDM)',
    method: 'SDM',
    gammaD: 1.2,
    gammaL: 1.6,
    phiB: 0.90,
    phiV: 0.75
  },
  EIT_OLD: {
    id: 'EIT_OLD',
    label: 'วสท. เดิม (1.7D + 2.0L)',
    shortLabel: 'วสท. เดิม (SDM)',
    method: 'SDM',
    gammaD: 1.7,
    gammaL: 2.0,
    phiB: 0.90,
    phiV: 0.85
  },
  WSD: {
    id: 'WSD',
    label: 'วิธีหน่วยแรงใช้งาน WSD (1.0D + 1.0L)',
    shortLabel: 'WSD (Working Stress)',
    method: 'WSD',
    gammaD: 1.0,
    gammaL: 1.0,
    phiB: 1.0,
    phiV: 1.0
  }
};

export const REBAR_BARS = {
  RB6:  { name: 'RB6',  diaCm: 0.6, areaCm2: 0.283, grade: 'SR24' },
  RB9:  { name: 'RB9',  diaCm: 0.9, areaCm2: 0.636, grade: 'SR24' },
  DB10: { name: 'DB10', diaCm: 1.0, areaCm2: 0.785, grade: 'SD40' },
  DB12: { name: 'DB12', diaCm: 1.2, areaCm2: 1.131, grade: 'SD40' },
  DB16: { name: 'DB16', diaCm: 1.6, areaCm2: 2.011, grade: 'SD40' },
  DB20: { name: 'DB20', diaCm: 2.0, areaCm2: 3.142, grade: 'SD40' },
  DB25: { name: 'DB25', diaCm: 2.5, areaCm2: 4.909, grade: 'SD40' },
  DB28: { name: 'DB28', diaCm: 2.8, areaCm2: 6.158, grade: 'SD40' },
  DB32: { name: 'DB32', diaCm: 3.2, areaCm2: 8.042, grade: 'SD40' }
};

export const PILE_SHAPES = [
  { id: 'square', label: 'เสาเข็มสี่เหลี่ยม (เช่น S-22, S-26, S-30)' },
  { id: 'i_shape', label: 'เสาเข็มตัวไอ (เช่น I-22, I-26, I-30)' },
  { id: 'round', label: 'เสาเข็มกลม / เสาเข็มเจาะ (เช่น Ø35, Ø40, Ø50)' }
];

const r2 = (v) => (Number.isFinite(v) ? Number(v.toFixed(2)) : 0);
const r3 = (v) => (Number.isFinite(v) ? Number(v.toFixed(3)) : 0);
const r4 = (v) => (Number.isFinite(v) ? Number(v.toFixed(4)) : 0);
const num = (v, fallback = 0) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : fallback;
};

// Default Pile Layouts when user changes Pile Count (N = 1..6)
export function generateDefaultPiles(count, pileSizeCm = 26) {
  const s = Math.max(Math.round(pileSizeCm * 3), 75); // standard 3D spacing
  const half = Math.round(s / 2);
  if (count === 1) {
    return [{ id: 1, label: 'P1', x0: 0, y0: 0, dx: 0, dy: 0 }];
  }
  if (count === 2) {
    return [
      { id: 1, label: 'P1', x0: -half, y0: 0, dx: 0, dy: 0 },
      { id: 2, label: 'P2', x0: half, y0: 0, dx: 0, dy: 0 }
    ];
  }
  if (count === 3) {
    const hTri = Math.round(s * Math.sqrt(3) / 2);
    const yTop = Math.round(hTri * (2 / 3));
    const yBot = -Math.round(hTri * (1 / 3));
    return [
      { id: 1, label: 'P1', x0: 0, y0: yTop, dx: 0, dy: 0 },
      { id: 2, label: 'P2', x0: -half, y0: yBot, dx: 0, dy: 0 },
      { id: 3, label: 'P3', x0: half, y0: yBot, dx: 0, dy: 0 }
    ];
  }
  if (count === 4) {
    return [
      { id: 1, label: 'P1', x0: -half, y0: half, dx: 0, dy: 0 },
      { id: 2, label: 'P2', x0: half, y0: half, dx: 0, dy: 0 },
      { id: 3, label: 'P3', x0: -half, y0: -half, dx: 0, dy: 0 },
      { id: 4, label: 'P4', x0: half, y0: -half, dx: 0, dy: 0 }
    ];
  }
  if (count === 5) {
    const r = Math.round(s * 0.72);
    return [
      { id: 1, label: 'P1', x0: -r, y0: r, dx: 0, dy: 0 },
      { id: 2, label: 'P2', x0: r, y0: r, dx: 0, dy: 0 },
      { id: 3, label: 'P3', x0: 0, y0: 0, dx: 0, dy: 0 },
      { id: 4, label: 'P4', x0: -r, y0: -r, dx: 0, dy: 0 },
      { id: 5, label: 'P5', x0: r, y0: -r, dx: 0, dy: 0 }
    ];
  }
  // 6 piles (3x2 grid)
  return [
    { id: 1, label: 'P1', x0: -s, y0: half, dx: 0, dy: 0 },
    { id: 2, label: 'P2', x0: 0, y0: half, dx: 0, dy: 0 },
    { id: 3, label: 'P3', x0: s, y0: half, dx: 0, dy: 0 },
    { id: 4, label: 'P4', x0: -s, y0: -half, dx: 0, dy: 0 },
    { id: 5, label: 'P5', x0: 0, y0: -half, dx: 0, dy: 0 },
    { id: 6, label: 'P6', x0: s, y0: -half, dx: 0, dy: 0 }
  ];
}

// ============================================================================
// 4 Built-in Realistic Engineering Examples (Verified against Reference Sheets)
// ============================================================================
export const ECCENTRIC_PILE_PRESETS = [
  {
    id: 'drmk_f1e',
    badge: 'ตัวอย่าง 1 (ฐาน 1 ต้น)',
    name: 'F1E — ฐานเสาเข็มเยื้องศูนย์ 1 ต้น (กฎกระทรวง 2566)',
    subtitle: 'เสาเข็ม S-26 (30 ตัน) ฐาน 70×70×50 ซม. เยื้อง Δx=+6, Δy=+2.8 ซม. เหล็ก 5-DB16',
    data: {
      projectName: 'อาคารคอนกรีตเสริมเหล็ก',
      ownerName: 'ฝ่ายวิศวกรรมโครงสร้าง',
      locationName: 'หน้างานก่อสร้าง',
      footingName: 'F1E (ฐานเสาเข็ม 1 ต้น)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'square',
      pileLabel: 'S-26',
      pileSizeCm: 26,
      pileSafeLoad: 30,
      overloadAllowPct: 10,
      cx: 30,
      cy: 30,
      capL: 70,
      capB: 70,
      capH: 50,
      effectiveDepthDeduction: 15,
      edgeFactorD: 1.0,
      expandMode: 'min_1d',
      roundCapTo5cm: false,
      manualCapL: 80,
      manualCapB: 80,
      loadPD: 15,
      loadPL: 12,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      includeCapWeight: true,
      rebarXCount: 5,
      rebarXSize: 'DB16',
      rebarYCount: 5,
      rebarYSize: 'DB16',
      topBottomCage: true,
      piles: [
        { id: 1, x0: 0, y0: 0, dx: 6.0, dy: 2.8 }
      ],
      enableStrapBeam: false,
      strapSpanM: 4.5,
      strapAdjPD: 15,
      strapAdjPL: 12,
      strapAdjPileCount: 1,
      strapAdjPileSafe: 30,
      strapB: 30,
      strapH: 55,
      strapCover: 5.0,
      strapSoilDepthM: 0.8,
      strapSoilUnitWt: 1800,
      strapTopBars: 3,
      strapTopSize: 'DB20',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'RB9',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'drmk_f2e',
    badge: 'ตัวอย่าง 2 (ฐาน 2 ต้น)',
    name: 'F2E — ฐานเสาเข็มเยื้องศูนย์ 2 ต้น (กฎกระทรวง 2566)',
    subtitle: 'เสาเข็ม S-26 (30 ตัน) ฐาน 150×60×50 ซม. P1(-5.6,+3.7) P2(+6.5,-2.8) — ตรวจพบจุดบกพร่องในตัวอย่างเดิมได้จริง!',
    data: {
      projectName: 'อาคารคอนกรีตเสริมเหล็ก',
      ownerName: 'ฝ่ายวิศวกรรมโครงสร้าง',
      locationName: 'หน้างานก่อสร้าง',
      footingName: 'F2E (ฐานเสาเข็ม 2 ต้น)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'square',
      pileLabel: 'S-26',
      pileSizeCm: 26,
      pileSafeLoad: 30,
      overloadAllowPct: 10,
      cx: 30,
      cy: 30,
      capL: 150,
      capB: 60,
      capH: 50,
      effectiveDepthDeduction: 10,
      edgeFactorD: 1.0,
      expandMode: 'min_1d',
      roundCapTo5cm: false,
      loadPD: 22,
      loadPL: 18,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      includeCapWeight: true,
      rebarXCount: 3,
      rebarXSize: 'DB20',
      rebarYCount: 7,
      rebarYSize: 'DB16',
      topBottomCage: false,
      piles: [
        { id: 1, x0: -49.0, y0: 0, dx: -5.6, dy: 3.7 },
        { id: 2, x0: 49.0, y0: 0, dx: 6.5, dy: -2.8 }
      ],
      enableStrapBeam: false,
      strapSpanM: 5.0,
      strapAdjPD: 22,
      strapAdjPL: 18,
      strapAdjPileCount: 2,
      strapAdjPileSafe: 30,
      strapB: 30,
      strapH: 60,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 1800,
      strapTopBars: 3,
      strapTopSize: 'DB20',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'RB9',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'strap_2pile',
    badge: 'ตัวอย่าง 3 (คานร่วม Strap Beam)',
    name: 'F2-STRAP — เยื้องศูนย์เกินขนาดเข็ม 2 ต้น + คานร่วม',
    subtitle: 'เสาเข็ม S-22 (30 ตัน) เยื้อง -23/+18 ซม. (เกิน 1D=22 ซม.) ขยายฐาน 151×60 ซม. + Strap Beam 30×60 ซม.',
    data: {
      projectName: 'โครงการแก้ไขฐานรากเสาเข็มเยื้องศูนย์',
      ownerName: 'งานโครงสร้างอาคาร',
      locationName: 'หน้างานก่อสร้าง',
      footingName: 'F2-STRAP (ฐาน 2 ต้น + คานร่วม)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'square',
      pileLabel: 'S-22',
      pileSizeCm: 22,
      pileSafeLoad: 30,
      overloadAllowPct: 10,
      cx: 30,
      cy: 30,
      capL: 110,
      capB: 60,
      capH: 60,
      effectiveDepthDeduction: 10,
      edgeFactorD: 1.0,
      expandMode: 'min_1d',
      roundCapTo5cm: false,
      loadPD: 36,
      loadPL: 24,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      includeCapWeight: false,
      rebarXCount: 4,
      rebarXSize: 'DB20',
      rebarYCount: 9,
      rebarYSize: 'DB16',
      topBottomCage: false,
      piles: [
        { id: 1, x0: -33.0, y0: 0, dx: -23.0, dy: 8.0 },
        { id: 2, x0: 33.0, y0: 0, dx: 18.0, dy: -12.0 }
      ],
      enableStrapBeam: true,
      strapSpanM: 5.0,
      strapAdjPD: 36,
      strapAdjPL: 24,
      strapAdjPileCount: 2,
      strapAdjPileSafe: 30,
      strapB: 30,
      strapH: 60,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 2000,
      strapTopBars: 3,
      strapTopSize: 'DB25',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'DB12',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'group_4pile',
    badge: 'ตัวอย่าง 4 (ฐานกลุ่ม 4 ต้น)',
    name: 'F4E — ฐานเสาเข็มกลุ่ม 4 ต้นเยื้องศูนย์ 2 แกน',
    subtitle: 'เสาเข็ม S-26 (30 ตัน × 4 ต้น = 120 ตัน) ฐาน 140×140×65 ซม. คำนวณแรงปฏิกิริยา 2 แกนเต็มรูปแบบ (Ixx, Iyy, Ixy)',
    data: {
      projectName: 'อาคารสำนักงาน 3 ชั้น',
      ownerName: 'ฝ่ายวิศวกรรมโครงสร้าง',
      locationName: 'หน้างานก่อสร้าง',
      footingName: 'F4E (ฐานเสาเข็มกลุ่ม 4 ต้น)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'square',
      pileLabel: 'S-26',
      pileSizeCm: 26,
      pileSafeLoad: 30,
      overloadAllowPct: 10,
      cx: 40,
      cy: 40,
      capL: 140,
      capB: 140,
      capH: 65,
      effectiveDepthDeduction: 12,
      edgeFactorD: 1.0,
      loadPD: 62,
      loadPL: 42,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      includeCapWeight: true,
      rebarXCount: 8,
      rebarXSize: 'DB20',
      rebarYCount: 8,
      rebarYSize: 'DB20',
      topBottomCage: false,
      piles: [
        { id: 1, x0: -40, y0: 40, dx: -12, dy: 8 },
        { id: 2, x0: 40, y0: 40, dx: 6, dy: 10 },
        { id: 3, x0: -40, y0: -40, dx: -9, dy: -5 },
        { id: 4, x0: 40, y0: -40, dx: 14, dy: -11 }
      ],
      enableStrapBeam: false,
      strapSpanM: 6.0,
      strapAdjPD: 55,
      strapAdjPL: 35,
      strapAdjPileCount: 4,
      strapAdjPileSafe: 30,
      strapB: 35,
      strapH: 70,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 1800,
      strapTopBars: 4,
      strapTopSize: 'DB25',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'DB12',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'siam_4pile',
    badge: 'ตัวอย่าง 5 (ม.สยาม 4 ต้น)',
    name: 'F4-SIAM — ฐาน 4 ต้น + โมเมนต์ 2 แกน (ตรงบทความ ม.สยาม รูปที่ 9)',
    subtitle: 'P = 100 ตัน, Mx = 10 t-m, My = 16 t-m, เข็ม P1 เยื้อง (-25, -15 ซม.) -> R = 34.35 / 23.23 / 14.48 / 27.94 ตัน',
    data: {
      projectName: 'ตัวอย่างตรวจสอบตามบทความวิชาการ ม.สยาม (รูปที่ 9)',
      ownerName: 'ฝ่ายวิศวกรรมโครงสร้าง',
      locationName: 'หน้างานก่อสร้าง',
      footingName: 'F4-SIAM (4 ต้น + โมเมนต์ 2 แกน)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'round',
      pileLabel: 'Ø40',
      pileSizeCm: 40,
      pileSafeLoad: 35,
      overloadAllowPct: 10,
      cx: 50,
      cy: 50,
      capL: 280,
      capB: 280,
      capH: 85,
      effectiveDepthDeduction: 12,
      edgeFactorD: 1.0,
      loadPD: 60,
      loadPL: 40,
      momentMDx: 6,
      momentMLx: 4,
      momentMDy: 10,
      momentMLy: 6,
      includeCapWeight: false,
      rebarXCount: 12,
      rebarXSize: 'DB20',
      rebarYCount: 12,
      rebarYSize: 'DB20',
      topBottomCage: false,
      piles: [
        { id: 1, x0: 100, y0: 100, dx: -25, dy: -15 },
        { id: 2, x0: -100, y0: 100, dx: 0, dy: 0 },
        { id: 3, x0: -100, y0: -100, dx: 0, dy: 0 },
        { id: 4, x0: 100, y0: -100, dx: 0, dy: 0 }
      ],
      enableStrapBeam: false,
      strapSpanM: 6.0,
      strapAdjPD: 60,
      strapAdjPL: 40,
      strapAdjPileCount: 4,
      strapAdjPileSafe: 35,
      strapB: 40,
      strapH: 80,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 1800,
      strapTopBars: 4,
      strapTopSize: 'DB25',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'DB12',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'siam_6pile',
    badge: 'ตัวอย่าง 6 (ฐาน 6 ต้น)',
    name: 'F6-SIAM — ฐานกลุ่ม 6 ต้น + โมเมนต์ 2 แกน (อ้างอิง ม.สยาม รูปที่ 10)',
    subtitle: 'P = 180 ตัน, Mx = -20 t-m, My = 30 t-m, เสาเข็ม 6 ต้นเยื้องศูนย์ครบทุกต้น เช็คสมดุล 2 แกนเต็มรูปแบบ',
    data: {
      projectName: 'ตัวอย่างฐานรากกลุ่ม 6 ต้น อ้างอิง ม.สยาม (รูปที่ 10)',
      ownerName: 'ฝ่ายวิศวกรรมโครงสร้าง',
      locationName: 'หน้างานก่อสร้าง',
      footingName: 'F6-SIAM (6 ต้น + โมเมนต์ 2 แกน)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'round',
      pileLabel: 'Ø40',
      pileSizeCm: 40,
      pileSafeLoad: 40,
      overloadAllowPct: 10,
      cx: 60,
      cy: 60,
      capL: 400,
      capB: 250,
      capH: 95,
      effectiveDepthDeduction: 12,
      edgeFactorD: 1.0,
      loadPD: 110,
      loadPL: 70,
      momentMDx: -12,
      momentMLx: -8,
      momentMDy: 18,
      momentMLy: 12,
      includeCapWeight: false,
      rebarXCount: 14,
      rebarXSize: 'DB25',
      rebarYCount: 16,
      rebarYSize: 'DB20',
      topBottomCage: false,
      piles: [
        { id: 1, x0: -150, y0: -75, dx: -12, dy: 10 },
        { id: 2, x0: 0, y0: -75, dx: -8, dy: 6 },
        { id: 3, x0: 150, y0: -75, dx: 5, dy: -18 },
        { id: 4, x0: -150, y0: 75, dx: 14, dy: 5 },
        { id: 5, x0: 0, y0: 75, dx: -8, dy: 8 },
        { id: 6, x0: 150, y0: 75, dx: -5, dy: 14 }
      ],
      enableStrapBeam: false,
      strapSpanM: 6.0,
      strapAdjPD: 100,
      strapAdjPL: 60,
      strapAdjPileCount: 6,
      strapAdjPileSafe: 40,
      strapB: 40,
      strapH: 85,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 1800,
      strapTopBars: 5,
      strapTopSize: 'DB25',
      strapBotBars: 2,
      strapBotSize: 'DB20',
      strapStirrupSize: 'DB12',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'dvp_s11_f2',
    badge: 'แบบ S-11 (F2 ตามสัญญา)',
    name: 'F2 ตามสัญญา S-11 — ฐาน 2 ต้น 150×60×60 (5-DB20 / 7-DB16)',
    subtitle: 'เสาเข็ม □0.26×0.26 ม. (30 ตัน × 2 ต้น) ตอม่อ 30×30 เหล็ก 5-DB20@0.10 + 7-DB16@0.20 + 1-DB16 รัดรอบ',
    data: {
      projectName: 'ก่อสร้างอาคารฝ่ายตรวจสอบและซ่อมแซม คลังพัสดุ กรมที่ดิน',
      ownerName: 'กรมที่ดิน',
      locationName: 'เขตบางขุนเทียน กรุงเทพมหานคร',
      footingName: 'F2 (ตามสัญญา S-11)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'square',
      pileLabel: 'S-26',
      pileSizeCm: 26,
      pileSafeLoad: 30,
      overloadAllowPct: 10,
      cx: 30,
      cy: 30,
      capL: 150,
      capB: 60,
      capH: 60,
      effectiveDepthDeduction: 10,
      edgeFactorD: 1.25,
      expandMode: 'symmetric',
      roundCapTo5cm: true,
      loadPD: 34,
      loadPL: 22,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      includeCapWeight: true,
      rebarXCount: 5,
      rebarXSize: 'DB20',
      rebarYCount: 7,
      rebarYSize: 'DB16',
      topBottomCage: false,
      piles: [
        { id: 1, label: 'P1', x0: -45, y0: 0, dx: -5, dy: 3 },
        { id: 2, label: 'P2', x0: 45, y0: 0, dx: 4, dy: -2 }
      ],
      enableStrapBeam: false,
      strapSpanM: 5.0,
      strapAdjPD: 34,
      strapAdjPL: 22,
      strapAdjPileCount: 2,
      strapAdjPileSafe: 30,
      strapB: 30,
      strapH: 60,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 1800,
      strapTopBars: 3,
      strapTopSize: 'DB20',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'DB12',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  },
  {
    id: 'dvp_s11_f3',
    badge: 'แบบ S-11 (F3 สามเหลี่ยม)',
    name: 'F3 ตามสัญญา S-11 — ฐาน 3 ต้น 150×138×60 (5-DB20 / DB12)',
    subtitle: 'เสาเข็ม 3 ต้น □0.26×0.26 ม. (30 ตัน × 3 ต้น = 90 ตัน) ตอม่อ 30×30 เหล็ก 5-DB20 + DB12@0.20 + 1-DB16 รัดรอบ',
    data: {
      projectName: 'ก่อสร้างอาคารฝ่ายตรวจสอบและซ่อมแซม คลังพัสดุ กรมที่ดิน',
      ownerName: 'กรมที่ดิน',
      locationName: 'เขตบางขุนเทียน กรุงเทพมหานคร',
      footingName: 'F3 (ตามสัญญา S-11)',
      designerName: 'ยุทธการ คำกลอน',
      calcDate: new Date().toISOString().slice(0, 10),
      designCode: 'MR2566',
      fc: 240,
      fy: 4000,
      pileShape: 'square',
      pileLabel: 'S-26',
      pileSizeCm: 26,
      pileSafeLoad: 30,
      overloadAllowPct: 10,
      cx: 30,
      cy: 30,
      capL: 150,
      capB: 138,
      capH: 60,
      effectiveDepthDeduction: 10,
      edgeFactorD: 1.25,
      expandMode: 'symmetric',
      roundCapTo5cm: true,
      loadPD: 50,
      loadPL: 34,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      includeCapWeight: true,
      rebarXCount: 7,
      rebarXSize: 'DB20',
      rebarYCount: 7,
      rebarYSize: 'DB20',
      topBottomCage: false,
      piles: [
        { id: 1, label: 'P1', x0: 0, y0: 52, dx: 4, dy: 5 },
        { id: 2, label: 'P2', x0: -45, y0: -26, dx: -5, dy: -3 },
        { id: 3, label: 'P3', x0: 45, y0: -26, dx: 6, dy: -4 }
      ],
      enableStrapBeam: false,
      strapSpanM: 5.0,
      strapAdjPD: 50,
      strapAdjPL: 34,
      strapAdjPileCount: 3,
      strapAdjPileSafe: 30,
      strapB: 30,
      strapH: 65,
      strapCover: 5.0,
      strapSoilDepthM: 1.0,
      strapSoilUnitWt: 1800,
      strapTopBars: 4,
      strapTopSize: 'DB20',
      strapBotBars: 2,
      strapBotSize: 'DB16',
      strapStirrupSize: 'DB12',
      strapStirrupLegs: 2,
      strapStirrupSpacing: 15
    }
  }
];

// ============================================================================
// Helper: Solve exact pile reactions for any (P, My, Mx) and pile coordinates
// My = moment adding load to +X piles (bending about Y-axis), t-m
// Mx = moment adding load to +Y piles (bending about X-axis), t-m
// ============================================================================
function solvePileReactions(pilesRel, P, My_tm, Mx_tm) {
  const n = pilesRel.length;
  if (n === 0) return { reactions: [], mode: 'none', mParallel: 0, mPerp: 0, axisLenCm: 0 };

  if (n === 1) {
    return {
      reactions: [P],
      mode: 'single',
      mParallel: 0,
      mPerp: Math.hypot(My_tm, Mx_tm),
      axisLenCm: 0
    };
  }

  let Iyy = 0; // Σ x'^2 (cm^2)
  let Ixx = 0; // Σ y'^2 (cm^2)
  let Ixy = 0; // Σ x'y' (cm^2)
  for (const p of pilesRel) {
    Iyy += p.xr * p.xr;
    Ixx += p.yr * p.yr;
    Ixy += p.xr * p.yr;
  }
  const det = Ixx * Iyy - Ixy * Ixy;

  // Full 2D biaxial bending (N >= 3 non-collinear piles)
  if (n >= 3 && det > 1e-2) {
    const My_tcm = My_tm * 100;
    const Mx_tcm = Mx_tm * 100;
    const kx = (My_tcm * Ixx - Mx_tcm * Ixy) / det;
    const ky = (Mx_tcm * Iyy - My_tcm * Ixy) / det;
    const reactions = pilesRel.map((p) => P / n + kx * p.xr + ky * p.yr);
    return {
      reactions,
      mode: 'biaxial_2d',
      mParallel: 0,
      mPerp: 0,
      axisLenCm: 0,
      mCoeff: kx * 100, // t/m (matches Siam U paper m = (My*Ix - Mx*Ixy)/(Ix*Iy - Ixy^2))
      nCoeff: ky * 100  // t/m (matches Siam U paper n = (Mx*Iy - My*Ixy)/(Ix*Iy - Ixy^2))
    };
  }

  // Collinear / 2-pile group: exact projection along pile line + perpendicular moment carried by tie beam
  // Determine principal axis (ux, uy) using farthest pair
  let bestDist = 0;
  let ux = 1;
  let uy = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ddx = pilesRel[j].xr - pilesRel[i].xr;
      const ddy = pilesRel[j].yr - pilesRel[i].yr;
      const d = Math.hypot(ddx, ddy);
      if (d > bestDist) {
        bestDist = d;
        ux = ddx / d;
        uy = ddy / d;
      }
    }
  }
  if (bestDist < 1e-4) {
    return { reactions: pilesRel.map(() => P / n), mode: 'coincident', mParallel: 0, mPerp: Math.hypot(My_tm, Mx_tm), axisLenCm: 0 };
  }
  // Canonical orientation: prefer ux >= 0
  if (ux < 0 || (Math.abs(ux) < 1e-6 && uy < 0)) {
    ux = -ux;
    uy = -uy;
  }
  const vx = -uy;
  const vy = ux;

  // Project moments onto pile line u and perpendicular axis v
  const mParallel = My_tm * ux + Mx_tm * uy; // t-m along pile axis
  const mPerp = My_tm * vx + Mx_tm * vy;     // t-m perpendicular to pile axis (carried by tie beam!)
  let sumS2 = 0;
  const sCoords = pilesRel.map((p) => {
    const s = p.xr * ux + p.yr * uy; // cm along pile line from CG
    sumS2 += s * s;
    return s;
  });

  const reactions = sCoords.map((s) => P / n + (mParallel * 100 * s) / Math.max(sumS2, 1e-6));
  const kAxis = (mParallel * 100) / Math.max(sumS2, 1e-6);
  return {
    reactions,
    mode: 'collinear_axis',
    mParallel,
    mPerp,
    axisLenCm: bestDist,
    ux,
    uy,
    mCoeff: kAxis * ux * 100,
    nCoeff: kAxis * uy * 100
  };
}

// ============================================================================
// Helper: Compute Flexural Capacity (SDM or WSD) for Rectangular Section
// ============================================================================
function computeFlexureCapacity({ bCm, dCm, hCm, fc, fy, nBars, barSize, code, topBottomCage = false }) {
  const bar = REBAR_BARS[barSize] || REBAR_BARS.DB16;
  const As = nBars * bar.areaCm2; // cm^2
  const rho = As / Math.max(bCm * dCm, 1);
  const rhoMinStd = fy >= 3900 ? 0.0018 : 0.0020;
  const AsMin = topBottomCage ? (rhoMinStd * bCm * hCm) / 2 : rhoMinStd * bCm * hCm;
  const beta1 = fc <= 280 ? 0.85 : Math.max(0.65, 0.85 - (0.05 * (fc - 280)) / 70);

  if (code.method === 'WSD') {
    const fcAllow = 0.45 * fc;
    const fsAllow = fy >= 3900 ? 1700 : 1500;
    const Ec = 15120 * Math.sqrt(fc);
    const nMod = Math.round(2040000 / Ec);
    const k = 1 / (1 + fsAllow / (nMod * fcAllow));
    const j = 1 - k / 3;
    const R = 0.5 * fcAllow * j * k;
    const MnSteel = (As * fsAllow * j * dCm) / 1e5; // t-m
    const MnConc = (R * bCm * dCm * dCm) / 1e5;    // t-m
    const capacity = Math.min(MnSteel, MnConc);
    return {
      bar,
      As: r2(As),
      AsMin: r2(AsMin),
      rho: r4(rho),
      omega: 0,
      beta1,
      nMod,
      k: r3(k),
      j: r3(j),
      R: r2(R),
      fsAllow,
      fcAllow,
      phiMn: r2(capacity),
      asMinOk: As >= AsMin - 1e-6
    };
  }

  // SDM (MR2566 / ACI318 / EIT_OLD)
  const omega = (rho * fy) / fc;
  const rhoBal = 0.85 * beta1 * (fc / fy) * (6120 / (6120 + fy));
  const rhoMax = 0.75 * rhoBal;
  const phiMn = (code.phiB * fc * bCm * dCm * dCm * omega * (1 - 0.59 * omega)) / 1e5; // t-m
  return {
    bar,
    As: r2(As),
    AsMin: r2(AsMin),
    rho: r4(rho),
    rhoMax: r4(rhoMax),
    omega: r4(omega),
    beta1: r2(beta1),
    phiMn: r2(phiMn),
    asMinOk: As >= AsMin - 1e-6,
    underReinforcedOk: rho <= rhoMax
  };
}

// ============================================================================
// Helper: Compute Required Steel Area As_req (cm^2) for a given Mu (t-m)
// ============================================================================
function computeRequiredAs({ Mu_tm, bCm, dCm, fc, fy, code }) {
  if (Mu_tm <= 0) return 0;
  if (code.method === 'WSD') {
    const fcAllow = 0.45 * fc;
    const fsAllow = fy >= 3900 ? 1700 : 1500;
    const nMod = Math.round(2040000 / (15120 * Math.sqrt(fc)));
    const k = 1 / (1 + fsAllow / (nMod * fcAllow));
    const j = 1 - k / 3;
    return (Mu_tm * 1e5) / (fsAllow * j * dCm);
  }
  const Rn = (Mu_tm * 1e5) / (code.phiB * bCm * dCm * dCm); // ksc
  const disc = 1 - (2 * Rn) / (0.85 * fc);
  if (disc <= 0) return Infinity; // section too small!
  const rhoReq = (0.85 * fc / fy) * (1 - Math.sqrt(disc));
  return rhoReq * bCm * dCm;
}

// ============================================================================
// Main Calculation Function — Pure, Deterministic, 100% Verifiable
// ============================================================================
export function calculateEccentricPile(rawInput = {}) {
  const preset0 = ECCENTRIC_PILE_PRESETS[0].data;
  const input = { ...preset0, ...rawInput };
  const code = DESIGN_CODES[input.designCode] || DESIGN_CODES.MR2566;

  const fc = Math.max(120, num(input.fc, 240));
  const fy = Math.max(2400, num(input.fy, 4000));
  const D = Math.max(10, num(input.pileSizeCm, 26));
  const pileSafe = Math.max(1, num(input.pileSafeLoad, 30));
  const overloadPct = Math.max(0, num(input.overloadAllowPct, 10));
  const pileAllow = pileSafe * (1 + overloadPct / 100);

  const cx = Math.max(15, num(input.cx, 30));
  const cy = Math.max(15, num(input.cy, 30));
  const capL = Math.max(30, num(input.capL, 70));
  const capB = Math.max(30, num(input.capB, 70));
  const capH = Math.max(25, num(input.capH, 50));
  const dDeduct = Math.max(5, Math.min(capH - 10, num(input.effectiveDepthDeduction, 10)));
  const d = capH - dDeduct;
  const edgeFactorD = Math.max(0.5, num(input.edgeFactorD, 1.0));

  const PD = Math.max(0, num(input.loadPD, 0));
  const PL = Math.max(0, num(input.loadPL, 0));
  const MDx = num(input.momentMDx, 0);
  const MLx = num(input.momentMLx, 0);
  const MDy = num(input.momentMDy, 0);
  const MLy = num(input.momentMLy, 0);
  const includeCapWeight = input.includeCapWeight !== false;

  const rawPiles = Array.isArray(input.piles) && input.piles.length > 0
    ? input.piles
    : [{ id: 1, x0: 0, y0: 0, dx: 0, dy: 0 }];

  // ---- STEP 1: Coordinates, Shift Magnitude & CG ----
  const piles = rawPiles.map((p, idx) => {
    const x0 = num(p.x0, 0);
    const y0 = num(p.y0, 0);
    const dx = num(p.dx, 0);
    const dy = num(p.dy, 0);
    const x = x0 + dx;
    const y = y0 + dy;
    const shiftTotal = Math.hypot(dx, dy);
    const id = p.id || idx + 1;
    const label = String(p.label || `P${id}`).trim() || `P${id}`;
    return { id, label, x0, y0, dx, dy, x, y, shiftTotal };
  });
  const N = piles.length;

  const xCG = piles.reduce((s, p) => s + p.x, 0) / N;
  const yCG = piles.reduce((s, p) => s + p.y, 0) / N;
  // Column is at (0,0) -> eccentricity of load relative to pile group CG:
  const ex = -xCG; // cm
  const ey = -yCG; // cm
  const eTotal = Math.hypot(ex, ey);
  const maxPileShift = Math.max(...piles.map((p) => p.shiftTotal));
  const maxPileShiftAxis = Math.max(...piles.map((p) => Math.max(Math.abs(p.dx), Math.abs(p.dy))));

  const pilesRel = piles.map((p) => ({
    ...p,
    xr: p.x - xCG,
    yr: p.y - yCG
  }));

  const sumX2 = pilesRel.reduce((s, p) => s + p.xr * p.xr, 0);
  const sumY2 = pilesRel.reduce((s, p) => s + p.yr * p.yr, 0);
  const sumXY = pilesRel.reduce((s, p) => s + p.xr * p.yr, 0);

  // ---- STEP 2: Auto-Enlarged Pile Cap Bounds (Supports 4 Engineering Modes + 5cm Rounding + Manual Override!) ----
  const expandMode = input.expandMode || 'preserve_edge'; // 'min_1d' | 'preserve_edge' | 'symmetric' | 'manual'
  const roundCapTo5cm = input.roundCapTo5cm !== undefined ? Boolean(input.roundCapTo5cm) : expandMode !== 'min_1d';
  const minEdgeReq = Math.max(edgeFactorD * D, D / 2 + 10);
  const maxOrigAbsX = Math.max(...piles.map((p) => Math.abs(p.x0)));
  const maxOrigAbsY = Math.max(...piles.map((p) => Math.abs(p.y0)));
  const origEdgeX = Math.max(0, capL / 2 - maxOrigAbsX);
  const origEdgeY = Math.max(0, capB / 2 - maxOrigAbsY);

  // In 'min_1d', multi-pile Y uses bare minEdgeReq (matches DRMK F2E 162.1x60); in 'preserve_edge'/'symmetric', preserves full original edge on ALL sides!
  const edgeClearX = N === 1 ? Math.max(minEdgeReq, capL / 2) : Math.max(minEdgeReq, origEdgeX);
  const edgeClearY = expandMode === 'min_1d'
    ? (N === 1 ? Math.max(minEdgeReq, capB / 2) : minEdgeReq)
    : (N === 1 ? Math.max(minEdgeReq, capB / 2) : Math.max(minEdgeReq, origEdgeY));

  let xMinReq = Math.min(-capL / 2, ...piles.map((p) => p.x - edgeClearX), -cx / 2 - 15);
  let xMaxReq = Math.max(capL / 2, ...piles.map((p) => p.x + edgeClearX), cx / 2 + 15);
  let yMinReq = Math.min(-capB / 2, ...piles.map((p) => p.y - edgeClearY), -cy / 2 - 15);
  let yMaxReq = Math.max(capB / 2, ...piles.map((p) => p.y + edgeClearY), cy / 2 + 15);

  const ceil5 = (v) => Math.ceil((v - 1e-6) / 5) * 5;

  if (expandMode === 'symmetric') {
    let halfX = Math.max(Math.abs(xMinReq), Math.abs(xMaxReq));
    let halfY = Math.max(Math.abs(yMinReq), Math.abs(yMaxReq));
    let totalX = 2 * halfX;
    let totalY = 2 * halfY;
    if (roundCapTo5cm) {
      totalX = ceil5(totalX);
      totalY = ceil5(totalY);
    }
    xMinReq = -totalX / 2;
    xMaxReq = totalX / 2;
    yMinReq = -totalY / 2;
    yMaxReq = totalY / 2;
  } else if (expandMode === 'manual') {
    const manL = Math.max(capL * 0.5, num(input.manualCapL, xMaxReq - xMinReq));
    const manB = Math.max(capB * 0.5, num(input.manualCapB, yMaxReq - yMinReq));
    const midX = (xMinReq + xMaxReq) / 2;
    const midY = (yMinReq + yMaxReq) / 2;
    xMinReq = midX - manL / 2;
    xMaxReq = midX + manL / 2;
    yMinReq = midY - manB / 2;
    yMaxReq = midY + manB / 2;
  } else if (roundCapTo5cm) {
    // Round up cleanly to practical 5 cm formwork increments while keeping all piles inside!
    const rawL = xMaxReq - xMinReq;
    const rawB = yMaxReq - yMinReq;
    const targetL = ceil5(rawL);
    const targetB = ceil5(rawB);
    const addL = targetL - rawL;
    const addB = targetB - rawB;
    xMinReq -= addL / 2;
    xMaxReq += addL / 2;
    yMinReq -= addB / 2;
    yMaxReq += addB / 2;
  }

  const newCapL = r2(xMaxReq - xMinReq);
  const newCapB = r2(yMaxReq - yMinReq);
  const capExpanded = newCapL > capL + 0.05 || newCapB > capB + 0.05;
  const origCapWeight = (capL / 100) * (capB / 100) * (capH / 100) * 2.4;
  const newCapWeight = (newCapL / 100) * (newCapB / 100) * (capH / 100) * 2.4;
  const Wf = includeCapWeight ? newCapWeight : 0;

  // ---- STEP 3: Service & Factored Loads + Moments + Pile Reactions ----
  const P_serv_col = PD + PL;
  const P_serv = PD + Wf + PL;
  const P_u_col = code.gammaD * PD + code.gammaL * PL;
  const P_u = code.gammaD * (PD + Wf) + code.gammaL * PL;

  // Moments about Pile Group CG (My acts in X-dir, Mx acts in Y-dir)
  // Note: Column loads (PD, PL) act at (0,0) with lever arm (ex, ey); cap self-weight acts near cap center
  const capCenterX = (xMinReq + xMaxReq) / 2;
  const capCenterY = (yMinReq + yMaxReq) / 2;
  const wfEx = capCenterX - xCG;
  const wfEy = capCenterY - yCG;

  const My_ecc_serv = (P_serv_col * ex + Wf * wfEx) / 100; // t-m
  const Mx_ecc_serv = (P_serv_col * ey + Wf * wfEy) / 100; // t-m
  const My_serv = MDy + MLy + My_ecc_serv;
  const Mx_serv = MDx + MLx + Mx_ecc_serv;

  const My_ecc_u = (P_u_col * ex + code.gammaD * Wf * wfEx) / 100;
  const Mx_ecc_u = (P_u_col * ey + code.gammaD * Wf * wfEy) / 100;
  const My_u = code.gammaD * MDy + code.gammaL * MLy + My_ecc_u;
  const Mx_u = code.gammaD * MDx + code.gammaL * MLx + Mx_ecc_u;

  const servSolved = solvePileReactions(pilesRel, P_serv, My_serv, Mx_serv);
  const factSolved = solvePileReactions(pilesRel, P_u, My_u, Mx_u);

  const pileResults = pilesRel.map((p, idx) => {
    const Rserv = servSolved.reactions[idx] || 0;
    const Ru = factSolved.reactions[idx] || 0;
    const pctSafe = (Rserv / pileSafe) * 100;
    const overloadPctActual = Math.max(0, ((Rserv - pileSafe) / pileSafe) * 100);
    const isTension = Rserv < 0;
    const isOk = !isTension && Rserv <= pileAllow + 1e-6;
    // Actual edge distances from pile center to new enlarged cap edges
    const edgeLeft = p.x - xMinReq;
    const edgeRight = xMaxReq - p.x;
    const edgeBot = p.y - yMinReq;
    const edgeTop = yMaxReq - p.y;
    return {
      ...p,
      Rserv: r2(Rserv),
      Ru: r2(Ru),
      pctSafe: r2(pctSafe),
      overloadPctActual: r2(overloadPctActual),
      isTension,
      isOk,
      edgeMin: r2(Math.min(edgeLeft, edgeRight, edgeBot, edgeTop))
    };
  });

  const Rmax = Math.max(...pileResults.map((p) => p.Rserv));
  const Rmin = Math.min(...pileResults.map((p) => p.Rserv));
  const Rumax = Math.max(...pileResults.map((p) => p.Ru));
  const sumRserv = pileResults.reduce((s, p) => s + p.Rserv, 0);
  const sumRu = pileResults.reduce((s, p) => s + p.Ru, 0);
  const pileLoadOk = Rmax <= pileAllow + 1e-6 && Rmin >= -1e-6;
  const maxOverloadPct = Math.max(0, ((Rmax - pileSafe) / pileSafe) * 100);

  // ---- STEP 4: Engineering Classification (4-Rule Criteria) ----
  const limitSmall = Math.min(D / 10, 7.5); // 1/10 of pile size (e.g. 2.2~3.0 cm)
  let actionLevel = 'OK_NO_CHANGE';
  let actionTitle = 'ไม่ต้องแก้ไข (เยื้องศูนย์อยู่ในเกณฑ์ปลอดภัย)';
  let actionDetail = 'ระยะเยื้องศูนย์ไม่เกิน 1/10 ของขนาดเสาเข็ม และแรงในเสาเข็มทุกต้นไม่เกินกำลังปลอดภัย สามารถใช้แบบฐานรากเดิมได้';

  if (!pileLoadOk || maxPileShift > D) {
    actionLevel = 'STRAP_OR_ADD_PILE';
    actionTitle = 'ต้องทำคานร่วม (Strap Beam) หรือตอกเสาเข็มเสริม';
    const reasons = [];
    if (maxPileShift > D) reasons.push(`เสาเข็มเยื้องศูนย์สูงสุด ${r2(maxPileShift)} ซม. > 1.0D (${D} ซม.)`);
    if (Rmax > pileAllow) reasons.push(`แรงในเสาเข็มสูงสุด ${r2(Rmax)} ตัน > ${r2(pileAllow)} ตัน (เกิน +${overloadPct}% ของกำลังปลอดภัย)`);
    if (Rmin < 0) reasons.push(`เกิดแรงถอนในเสาเข็ม (${r2(Rmin)} ตัน)`);
    actionDetail = `${reasons.join(' และ ')} — แนะนำขยายขอบฐานรากให้คลุม ≥ 1D (${r2(minEdgeReq)} ซม.) ร่วมกับออกแบบคานร่วม (Strap Beam) เชื่อมฐานข้างเคียง หรือพิจารณาตอกเสาเข็มเสริม`;
  } else if (maxPileShift > limitSmall || capExpanded || Rmax > pileSafe) {
    actionLevel = 'EXPAND_AND_CHECK_STEEL';
    actionTitle = 'ขยายขนาดฐานราก + ตรวจสอบเหล็กเสริมและคานคอดิน';
    actionDetail = `ระยะเยื้องศูนย์สูงสุด ${r2(maxPileShift)} ซม. (เกิน 1/10D = ${r2(limitSmall)} ซม. แต่ไม่เกินขนาดเข็ม ${D} ซม.) และแรงเสาเข็มสูงสุด ${r2(Rmax)} ตัน ≤ ${r2(pileAllow)} ตัน (ไม่เกิน +${overloadPct}%) — ให้ขยายฐานเป็น ${r2(newCapL)} × ${r2(newCapB)} ซม. และตรวจสอบกำลังรับดัด/เฉือนด้านล่าง`;
  }

  // ---- STEP 5: Pile Cap Structural Checks (Flexure, One-Way Shear, Punching Shear, Development Length) ----
  // Design moments at column face (+X, -X, +Y, -Y)
  let MuX = 0; // Moment resisted by X-direction bars (bending across width B_new)
  let MuY = 0; // Moment resisted by Y-direction bars (bending across length L_new)
  let xMomentArmCm = 0;
  let yMomentArmCm = 0;

  if (N === 1) {
    // 1-Pile Eccentric Cap (exact DRMK F1E convention):
    // Δx produces moment bending X-bars (resisted by B width), Δy produces moment bending Y-bars (resisted by L width)
    MuX = (P_u_col * Math.abs(piles[0].dx)) / 100;
    MuY = (P_u_col * Math.abs(piles[0].dy)) / 100;
    xMomentArmCm = Math.abs(piles[0].dx);
    yMomentArmCm = Math.abs(piles[0].dy);
  } else {
    let mPosX = 0, mNegX = 0, mPosY = 0, mNegY = 0;
    for (const p of pileResults) {
      if (p.x > cx / 2) {
        const arm = p.x - cx / 2;
        mPosX += p.Ru * (arm / 100);
        if (arm > xMomentArmCm) xMomentArmCm = arm;
      } else if (p.x < -cx / 2) {
        const arm = -cx / 2 - p.x;
        mNegX += p.Ru * (arm / 100);
        if (arm > xMomentArmCm) xMomentArmCm = arm;
      }
      if (p.y > cy / 2) {
        const arm = p.y - cy / 2;
        mPosY += p.Ru * (arm / 100);
        if (arm > yMomentArmCm) yMomentArmCm = arm;
      } else if (p.y < -cy / 2) {
        const arm = -cy / 2 - p.y;
        mNegY += p.Ru * (arm / 100);
        if (arm > yMomentArmCm) yMomentArmCm = arm;
      }
    }
    MuX = Math.max(mPosX, mNegX);
    MuY = Math.max(mPosY, mNegY);
    // For narrow 2-pile cap where piles sit within ±cy/2, check secondary moment from Y-shift
    if (MuY < 1e-4 && Math.abs(Mx_u) > 0) {
      MuY = Math.abs(Mx_u);
    }
  }

  // Tie Beam (คานคอดิน) moment required when N=1 or collinear N=2
  const tieBeamMomentX_u = N === 1 ? Math.abs(My_u) : (factSolved.mode === 'collinear_axis' ? Math.abs(factSolved.mPerp * (-factSolved.uy || 0)) : 0);
  const tieBeamMomentY_u = N === 1 ? Math.abs(Mx_u) : (factSolved.mode === 'collinear_axis' ? Math.abs(factSolved.mPerp * (factSolved.ux || 1)) : 0);
  const tieBeamMomentTotal_u = N === 1 ? Math.hypot(MuX, MuY) : Math.abs(factSolved.mPerp || 0);

  // Flexure capacities (X-bars run along L, resisted by width B; Y-bars run along B, resisted by width L)
  const flexX = computeFlexureCapacity({
    bCm: newCapB,
    dCm: d,
    hCm: capH,
    fc,
    fy,
    nBars: Math.max(2, Math.round(num(input.rebarXCount, 4))),
    barSize: input.rebarXSize || 'DB20',
    code,
    topBottomCage: Boolean(input.topBottomCage)
  });
  const flexY = computeFlexureCapacity({
    bCm: newCapL,
    dCm: d,
    hCm: capH,
    fc,
    fy,
    nBars: Math.max(2, Math.round(num(input.rebarYCount, 5))),
    barSize: input.rebarYSize || 'DB16',
    code,
    topBottomCage: Boolean(input.topBottomCage)
  });

  const AsReqX = computeRequiredAs({ Mu_tm: MuX, bCm: newCapB, dCm: d, fc, fy, code });
  const AsReqY = computeRequiredAs({ Mu_tm: MuY, bCm: newCapL, dCm: d, fc, fy, code });
  const flexXOk = flexX.phiMn >= MuX - 1e-6 && flexX.asMinOk;
  const flexYOk = flexY.phiMn >= MuY - 1e-6 && flexY.asMinOk;

  // One-Way Beam Shear at distance d from column face (with ACI/EIT pile-overlap fraction!)
  const calcOneWaySide = (axis, sign) => {
    const colHalf = axis === 'x' ? cx / 2 : cy / 2;
    const shearPlane = colHalf + d;
    let Vu = 0;
    let criticalXv = null;
    for (const p of pileResults) {
      const coord = axis === 'x' ? p.x * sign : p.y * sign;
      if (coord <= 0) continue;
      const xv = coord - shearPlane; // distance from shear plane outward to pile center
      let frac = 0;
      if (xv >= D / 2) frac = 1.0;
      else if (xv > -D / 2) frac = 0.5 + xv / D;
      else frac = 0;
      if (frac > 0) {
        Vu += frac * p.Ru;
        if (criticalXv === null || xv > criticalXv) criticalXv = xv;
      }
    }
    return { Vu, criticalXv };
  };

  const shPosX = calcOneWaySide('x', 1);
  const shNegX = calcOneWaySide('x', -1);
  const shPosY = calcOneWaySide('y', 1);
  const shNegY = calcOneWaySide('y', -1);

  const VuX = Math.max(shPosX.Vu, shNegX.Vu);
  const xvX = shPosX.Vu >= shNegX.Vu ? shPosX.criticalXv : shNegX.criticalXv;
  const VuY = Math.max(shPosY.Vu, shNegY.Vu);
  const xvY = shPosY.Vu >= shNegY.Vu ? shPosY.criticalXv : shNegY.criticalXv;

  const vcUnit = code.method === 'WSD' ? 0.29 * Math.sqrt(fc) : code.phiV * 0.53 * Math.sqrt(fc); // ksc
  const phiVcX = (vcUnit * newCapB * d) / 1000; // ton (shear plane cuts across width B)
  const phiVcY = (vcUnit * newCapL * d) / 1000; // ton (shear plane cuts across width L)
  const shearXOk = phiVcX >= VuX - 1e-6;
  const shearYOk = phiVcY >= VuY - 1e-6;

  // Two-Way Punching Shear at distance d/2 around pedestal
  const punchHalfX = cx / 2 + d / 2;
  const punchHalfY = cy / 2 + d / 2;
  let Vup = 0;
  for (const p of pileResults) {
    const outX = Math.abs(p.x) - punchHalfX;
    const outY = Math.abs(p.y) - punchHalfY;
    const outMax = Math.max(outX, outY);
    let frac = 0;
    if (outMax >= D / 2) frac = 1.0;
    else if (outMax > -D / 2) frac = 0.5 + outMax / D;
    Vup += frac * p.Ru;
  }
  const b0 = 2 * (cx + d) + 2 * (cy + d);
  const betaC = Math.max(cx, cy) / Math.min(cx, cy);
  const vcpCoef = code.method === 'WSD'
    ? Math.min(0.53, 0.265 * (1 + 2 / betaC))
    : code.phiV * Math.min(1.06, 0.53 * (1 + 2 / betaC));
  const phiVcp = (vcpCoef * Math.sqrt(fc) * b0 * d) / 1000; // ton
  const punchingOk = phiVcp >= Vup - 1e-6;

  // 90° Standard Hook Development Length Check (EIT / ACI 318)
  // Ldh = (0.066 * fy * db) / sqrt(fc) [with 0.7 side-cover modifier included: 0.075*0.88 ≈ 0.066] >= max(8*db, 15cm)
  const dbX = flexX.bar.diaCm;
  const dbY = flexY.bar.diaCm;
  const LdhX = Math.max((0.066 * fy * dbX) / Math.sqrt(fc), 8 * dbX, 15);
  const LdhY = Math.max((0.066 * fy * dbY) / Math.sqrt(fc), 8 * dbY, 15);
  const availLenX = Math.max(xMaxReq - cx / 2, -xMinReq - cx / 2) - 7.5;
  const availLenY = Math.max(yMaxReq - cy / 2, -yMinReq - cy / 2) - 7.5;
  // Check hook development length along each axis only where piles actually cantilever outside the column face (N >= 2)
  const hasCantileverX = N >= 2 && piles.some((p) => Math.abs(p.x) > cx / 2 + 1);
  const hasCantileverY = N >= 2 && piles.some((p) => Math.abs(p.y) > cy / 2 + 1);
  const devLenXOk = !hasCantileverX || availLenX >= LdhX - 1e-6;
  const devLenYOk = !hasCantileverY || availLenY >= LdhY - 1e-6;

  // ---- STEP 6: Optional Strap Beam Calculation (คานร่วมเชื่อมฐานข้างเคียง) ----
  const enableStrapBeam = Boolean(input.enableStrapBeam);
  let strap = null;
  if (enableStrapBeam) {
    const spanM = Math.max(1.5, num(input.strapSpanM, 5.0));
    const adjPD = Math.max(0, num(input.strapAdjPD, PD));
    const adjPL = Math.max(0, num(input.strapAdjPL, PL));
    const adjN = Math.max(1, Math.round(num(input.strapAdjPileCount, N)));
    const adjSafe = Math.max(1, num(input.strapAdjPileSafe, pileSafe));
    const adjAllow = adjSafe * (1 + overloadPct / 100);

    const bStrap = Math.max(20, num(input.strapB, 30));
    const hStrap = Math.max(30, num(input.strapH, 60));
    const coverStrap = Math.max(2.5, num(input.strapCover, 5.0));
    const soilDepth = Math.max(0, num(input.strapSoilDepthM, 1.0));
    const soilUnitWt = Math.max(0, num(input.strapSoilUnitWt, 2000)); // kg/m^3

    const topBars = Math.max(2, Math.round(num(input.strapTopBars, 3)));
    const topSize = input.strapTopSize || 'DB25';
    const botBars = Math.max(2, Math.round(num(input.strapBotBars, 2)));
    const botSize = input.strapBotSize || 'DB16';
    const stirSize = input.strapStirrupSize || 'DB12';
    const stirLegs = Math.max(2, Math.round(num(input.strapStirrupLegs, 2)));
    const stirSpace = Math.max(5, num(input.strapStirrupSpacing, 15));

    const topBarObj = REBAR_BARS[topSize] || REBAR_BARS.DB25;
    const stirObj = REBAR_BARS[stirSize] || REBAR_BARS.DB12;

    // Correct effective depth d = h - cover - d_stirrup - d_bar/2 (fixes typo in PDF!)
    const dStrap = hStrap - coverStrap - stirObj.diaCm - topBarObj.diaCm / 2;

    // Strap Beam Dead Load (self weight + soil overburden on top of beam width or 1.0m strip)
    const wBeam_t_m = (bStrap / 100) * (hStrap / 100) * 2.4; // ton/m
    const wSoil_t_m = (bStrap / 100) * soilDepth * (soilUnitWt / 1000); // ton/m (exact over beam width b)
    const wTotal_serv = wBeam_t_m + wSoil_t_m; // ton/m
    const wTotal_u = code.gammaD * wTotal_serv; // ton/m (all dead/soil load)

    // Static equilibrium of Strap Beam connecting Eccentric Footing CG (at xCG) to Adjacent Footing (at +spanM)
    // Eccentricity along strap axis: e_strap = xCG (m). If xCG < 0, support moves outward so L_support = spanM + |xCG|
    const eStrapM = Math.abs(xCG) / 100;
    const shiftOutward = xCG <= 0; // true if pile CG shifted away from adjacent footing
    const LsupportM = shiftOutward ? spanM + eStrapM : Math.max(0.5, spanM - eStrapM);

    // Service reactions (taking moments about adjacent footing support at x = spanM)
    const Pecc_s = P_serv;
    const Padj_s = adjPD + adjPL;
    const WbeamTotal_s = wTotal_serv * spanM;
    // R_ecc * Lsupport = Pecc * spanM + WbeamTotal * (spanM / 2)
    const Recc_s = (Pecc_s * spanM + WbeamTotal_s * (spanM / 2)) / LsupportM;
    const Radj_s = Pecc_s + Padj_s + WbeamTotal_s - Recc_s;
    const checkSumDiff = (Pecc_s + Padj_s + WbeamTotal_s) - (Recc_s + Radj_s);

    // Per-pile reaction after Strap Beam relieves the overturning moment
    const rPileEccAfter = Recc_s / N;
    const rPileAdjAfter = Radj_s / adjN;
    const strapPileEccOk = rPileEccAfter <= pileAllow + 1e-6 && rPileEccAfter >= 0;
    const strapPileAdjOk = rPileAdjAfter <= adjAllow + 1e-6 && rPileAdjAfter >= 0;

    // Factored forces on Strap Beam
    const Pecc_u = P_u;
    const WbeamTotal_u = wTotal_u * spanM;
    const Recc_u = (Pecc_u * spanM + WbeamTotal_u * (spanM / 2)) / LsupportM;

    // Maximum Shear & Moment along Strap Beam:
    // Between eccentric CG and column (length eStrapM): V = Recc_u, M_col = Recc_u * eStrapM (hogging/sagging depending on shift!)
    // Along span between eccentric column (x=0) and adjacent column (x=spanM):
    // V(0+) = Recc_u - Pecc_u; V(x) = V(0+) - wTotal_u * x
    const VcolRight_u = Recc_u - Pecc_u;
    const VadjLeft_u = VcolRight_u - wTotal_u * spanM;
    const Vmax_u = Math.max(Math.abs(Recc_u), Math.abs(VcolRight_u), Math.abs(VadjLeft_u));
    // Moment at eccentric column face: M_col = Recc_u * eStrapM (exact transfer moment of strap beam!)
    // Plus simple-span beam moment wL^2/8 along span:
    const M_ecc_u = Math.abs(Recc_u * eStrapM);
    const M_span_u = (wTotal_u * spanM * spanM) / 8;
    // Exact max moment along beam (at zero shear point if inside span, or at eccentric column)
    let Mmax_u = Math.max(M_ecc_u, M_span_u);
    if (wTotal_u > 1e-6) {
      const xZero = VcolRight_u / wTotal_u;
      if (xZero > 0 && xZero < spanM) {
        const MxZero = Math.abs(Recc_u * (eStrapM + xZero) - Pecc_u * xZero - 0.5 * wTotal_u * xZero * xZero);
        Mmax_u = Math.max(Mmax_u, MxZero);
      }
    }
    const Mmax_s = Math.max(Math.abs(Recc_s * eStrapM), (wTotal_serv * spanM * spanM) / 8);

    // Strap Beam Flexural Capacity
    const strapFlex = computeFlexureCapacity({
      bCm: bStrap,
      dCm: dStrap,
      hCm: hStrap,
      fc,
      fy,
      nBars: topBars,
      barSize: topSize,
      code,
      topBottomCage: false
    });
    const strapAsReq = computeRequiredAs({ Mu_tm: Mmax_u, bCm: bStrap, dCm: dStrap, fc, fy, code });
    const strapFlexOk = strapFlex.phiMn >= Mmax_u - 1e-6 && strapFlex.asMinOk;

    // Strap Beam Shear & Stirrup Capacity (critical shear at beam span V_span_u = max(|VcolRight_u|, |VadjLeft_u|), plus check Vmax_u!)
    // Note: Recc_u acts inside pile cap (deep zone); critical beam shear in free strap span is V_span_u!
    const Vspan_u = Math.max(Math.abs(VcolRight_u), Math.abs(VadjLeft_u));
    const fyStirrup = stirObj.grade === 'SR24' ? 2400 : Math.min(fy, 4000);
    const Av = stirLegs * stirObj.areaCm2; // cm^2
    const Vc_strap = (0.53 * Math.sqrt(fc) * bStrap * dStrap) / 1000; // ton
    const Vs_strap = (Av * fyStirrup * dStrap) / (stirSpace * 1000); // ton
    const phiVn_strap = code.method === 'WSD'
      ? (0.29 * Math.sqrt(fc) * bStrap * dStrap) / 1000 + (Av * (fyStirrup * 0.5) * dStrap) / (stirSpace * 1000)
      : code.phiV * (Vc_strap + Vs_strap);
    const strapShearOk = phiVn_strap >= Vspan_u - 1e-6;

    strap = {
      spanM: r2(spanM),
      eStrapM: r3(eStrapM),
      LsupportM: r3(LsupportM),
      shiftOutward,
      bStrap,
      hStrap,
      coverStrap,
      dStrap: r2(dStrap),
      wBeam_t_m: r3(wBeam_t_m),
      wSoil_t_m: r3(wSoil_t_m),
      wTotal_serv: r3(wTotal_serv),
      wTotal_u: r3(wTotal_u),
      Pecc_s: r2(Pecc_s),
      Padj_s: r2(Padj_s),
      Recc_s: r2(Recc_s),
      Radj_s: r2(Radj_s),
      Recc_u: r2(Recc_u),
      WbeamTotal_s: r2(WbeamTotal_s),
      WbeamTotal_u: r2(WbeamTotal_u),
      soilDepth: r2(soilDepth),
      soilUnitWt,
      topBarDiaCm: topBarObj.diaCm,
      stirDiaCm: stirObj.diaCm,
      Av: r3(Av),
      fyStirrup,
      checkSumDiff: r3(checkSumDiff),
      rPileEccAfter: r2(rPileEccAfter),
      rPileAdjAfter: r2(rPileAdjAfter),
      adjN,
      adjSafe,
      adjAllow: r2(adjAllow),
      strapPileEccOk,
      strapPileAdjOk,
      VcolRight_u: r2(VcolRight_u),
      VadjLeft_u: r2(VadjLeft_u),
      Vspan_u: r2(Vspan_u),
      Vmax_u: r2(Vmax_u),
      M_ecc_u: r2(M_ecc_u),
      M_span_u: r2(M_span_u),
      Mmax_u: r2(Mmax_u),
      Mmax_s: r2(Mmax_s),
      topBars,
      topSize,
      botBars,
      botSize,
      stirSize,
      stirLegs,
      stirSpace,
      strapFlex,
      strapAsReq: Number.isFinite(strapAsReq) ? r2(strapAsReq) : null,
      strapFlexOk,
      phiVc_strap: r2(code.method === 'WSD' ? (0.29 * Math.sqrt(fc) * bStrap * dStrap) / 1000 : code.phiV * Vc_strap),
      phiVs_strap: r2(code.method === 'WSD' ? (Av * (fyStirrup * 0.5) * dStrap) / (stirSpace * 1000) : code.phiV * Vs_strap),
      phiVn_strap: r2(phiVn_strap),
      strapShearOk,
      allStrapOk: strapPileEccOk && strapPileAdjOk && strapFlexOk && strapShearOk
    };
  }

  // ---- STEP 7: Smart Auto-Recommendations (Actionable 1-Click Engineering Fixes!) ----
  const suggestions = [];
  if (!pileLoadOk && !enableStrapBeam) {
    suggestions.push({
      severity: 'critical',
      title: `แรงในเสาเข็มเกินเกณฑ์ (${r2(Rmax)} > ${r2(pileAllow)} ตัน)`,
      detail: 'แนะนำเปิดออกแบบคานร่วม (Strap Beam) เพื่อช่วยถ่ายโมเมนต์เยื้องศูนย์ไปยังฐานข้างเคียง หรือพิจารณาตอกเสาเข็มเสริม (Add-on Pile)',
      actionLabel: 'เปิดออกแบบคานร่วม (Strap Beam)',
      patch: { enableStrapBeam: true }
    });
  } else if (maxPileShift > D && !enableStrapBeam) {
    suggestions.push({
      severity: 'warning',
      title: `เสาเข็มเยื้องศูนย์เกิน 1 เท่าขนาดเสาเข็ม (${r2(maxPileShift)} > ${D} ซม.)`,
      detail: 'ตามแนวทางปฏิบัติงานโครงสร้าง เมื่อเข็มเยื้องเกินขนาดหน้าตัดเข็ม แนะนำพิจารณาทำคานร่วม (Strap Beam) เชื่อมฐานข้างเคียงเพื่อความมั่นคง',
      actionLabel: 'เปิดออกแบบคานร่วม (Strap Beam)',
      patch: { enableStrapBeam: true }
    });
  }

  if (!shearXOk || !shearYOk || !punchingOk) {
    // Compute minimum H needed to pass shear
    let needD = d;
    if (!shearXOk && VuX > 0) needD = Math.max(needD, (VuX * 1000) / (vcUnit * newCapB));
    if (!shearYOk && VuY > 0) needD = Math.max(needD, (VuY * 1000) / (vcUnit * newCapL));
    if (!punchingOk && Vup > 0) needD = Math.max(needD, d * Math.sqrt(Vup / Math.max(phiVcp, 0.1)));
    const recH = Math.ceil((needD + dDeduct + 2) / 5) * 5;
    suggestions.push({
      severity: 'critical',
      title: 'กำลังรับแรงเฉือนของฐานรากไม่ผ่าน (NG)',
      detail: `แนะนำเพิ่มความลึกฐานรากจาก H = ${capH} ซม. เป็น H = ${recH} ซม. (เพื่อให้ φVc ≥ Vu และ φVcp ≥ Vup)`,
      actionLabel: `ปรับความลึกฐานเป็น H = ${recH} ซม.`,
      patch: { capH: recH }
    });
  }

  if (!flexXOk) {
    const reqArea = Math.max(Number.isFinite(AsReqX) ? AsReqX : 999, flexX.AsMin);
    const barArea = flexX.bar.areaCm2;
    const recCount = Math.min(24, Math.max(Math.ceil(reqArea / barArea), Math.round(num(input.rebarXCount, 4)) + 1));
    const momentFail = flexX.phiMn < MuX - 1e-6;
    suggestions.push({
      severity: 'critical',
      title: momentFail
        ? `เหล็กเสริมแกน X ไม่พอรับโมเมนต์ (φMn = ${flexX.phiMn} < Mu = ${r2(MuX)} t-m)`
        : `เหล็กเสริมแกน X ต่ำกว่าเกณฑ์ขั้นต่ำ As,min (${flexX.As} < ${flexX.AsMin} ตร.ซม.)`,
      detail: `ต้องการพื้นที่เหล็ก As ≥ ${Number.isFinite(AsReqX) ? r2(reqArea) : 'ขยายหน้าตัด'} ตร.ซม. แนะนำปรับเหล็กแกน X เป็น ${recCount}-${flexX.bar.name} (${r2(recCount * barArea)} ตร.ซม.)`,
      actionLabel: `ปรับเหล็กแกน X เป็น ${recCount}-${flexX.bar.name}`,
      patch: { rebarXCount: recCount }
    });
  }

  if (!flexYOk) {
    const reqArea = Math.max(Number.isFinite(AsReqY) ? AsReqY : 999, flexY.AsMin);
    const barArea = flexY.bar.areaCm2;
    const recCount = Math.min(24, Math.max(Math.ceil(reqArea / barArea), Math.round(num(input.rebarYCount, 5)) + 1));
    const momentFail = flexY.phiMn < MuY - 1e-6;
    suggestions.push({
      severity: 'critical',
      title: momentFail
        ? `เหล็กเสริมแกน Y ไม่พอรับโมเมนต์ (φMn = ${flexY.phiMn} < Mu = ${r2(MuY)} t-m)`
        : `เหล็กเสริมแกน Y ต่ำกว่าเกณฑ์ขั้นต่ำ As,min (${flexY.As} < ${flexY.AsMin} ตร.ซม.)`,
      detail: `ต้องการพื้นที่เหล็ก As ≥ ${Number.isFinite(AsReqY) ? r2(reqArea) : 'ขยายหน้าตัด'} ตร.ซม. แนะนำปรับเหล็กแกน Y เป็น ${recCount}-${flexY.bar.name} (${r2(recCount * barArea)} ตร.ซม.)`,
      actionLabel: `ปรับเหล็กแกน Y เป็น ${recCount}-${flexY.bar.name}`,
      patch: { rebarYCount: recCount }
    });
  }

  if (N === 1 && tieBeamMomentTotal_u > 0.05) {
    suggestions.push({
      severity: 'info',
      title: `ข้อควรตรวจสอบสำคัญสำหรับฐาน 1 ต้น: คานคอดินรับโมเมนต์เยื้องศูนย์`,
      detail: `เสาเข็มเดี่ยวไม่สามารถต้านการหมุนได้เอง — คานคอดิน 2 ทิศทางและเสาตอม่อต้องรับโมเมนต์ประลัย Mx = ${r2(MuY)} t-m, My = ${r2(MuX)} t-m (รวม ${r2(tieBeamMomentTotal_u)} t-m) พร้อมจัดเหล็กปลอกตอม่อถี่ @10 ซม. บริเวณโคนตอม่อ`
    });
  } else if (N === 2 && Math.abs(factSolved.mPerp || 0) > 0.1) {
    suggestions.push({
      severity: 'info',
      title: `ฐาน 2 ต้นมีโมเมนต์เยื้องแกนรอง M⊥ = ${r2(Math.abs(factSolved.mPerp))} t-m`,
      detail: `เสาเข็ม 2 ต้นเรียงแถวเดียวรับแรงดัดได้เฉพาะตามแนวแกนเชื่อมเข็ม — โมเมนต์ตั้งฉากแกนเข็ม (M⊥,u = ${r2(Math.abs(factSolved.mPerp))} t-m) ต้องให้คานคอดินตั้งฉากช่วยรับและยึดรั้งหัวตอม่อไว้เสมอ`
    });
  }

  if (strap && !strap.strapFlexOk) {
    const recTop = Math.min(10, strap.topBars + 1);
    suggestions.push({
      severity: 'critical',
      title: `เหล็กเสริมคานร่วม Strap Beam ไม่พอ (${strap.strapFlex.phiMn} < ${strap.Mmax_u} t-m)`,
      detail: `แนะนำเพิ่มเหล็กหลักคานร่วมเป็น ${recTop}-${strap.topSize} หรือเพิ่มความลึกคานเป็น ${strap.hStrap + 10} ซม.`,
      actionLabel: `ปรับเหล็กคานร่วมเป็น ${recTop}-${strap.topSize}`,
      patch: { strapTopBars: recTop }
    });
  }

  if (strap && !strap.strapShearOk) {
    const recSpace = Math.max(7.5, Math.floor((strap.stirSpace - 5) / 2.5) * 2.5);
    suggestions.push({
      severity: 'critical',
      title: `เหล็กปลอกคานร่วมไม่พอรับแรงเฉือน (${strap.phiVn_strap} < ${strap.Vspan_u} ตัน)`,
      detail: `แนะนำลดระยะเรียงเหล็กปลอกเป็น @${recSpace} ซม. หรือขยายขนาดหน้าตัดคานร่วม`,
      actionLabel: `ปรับเหล็กปลอกเป็น @${recSpace} ซม.`,
      patch: { strapStirrupSpacing: recSpace }
    });
  }

  const allCapChecksOk =
    (enableStrapBeam ? (strap?.strapPileEccOk && strap?.strapPileAdjOk) : pileLoadOk) &&
    flexXOk &&
    flexYOk &&
    shearXOk &&
    shearYOk &&
    punchingOk &&
    devLenXOk &&
    devLenYOk &&
    (!enableStrapBeam || Boolean(strap?.allStrapOk));

  return {
    input,
    code,
    meta: {
      projectName: input.projectName || 'โครงการก่อสร้าง',
      ownerName: input.ownerName || '-',
      locationName: input.locationName || '-',
      footingName: input.footingName || `F${N}E`,
      designerName: input.designerName || '-',
      calcDate: input.calcDate || new Date().toISOString().slice(0, 10)
    },
    materials: { fc, fy, D, pileSafe, overloadPct, pileAllow: r2(pileAllow) },
    geometry: {
      N,
      cx,
      cy,
      capL,
      capB,
      capH,
      dDeduct,
      d: r2(d),
      edgeFactorD,
      expandMode,
      roundCapTo5cm,
      minEdgeReq: r2(minEdgeReq),
      xMinReq: r2(xMinReq),
      xMaxReq: r2(xMaxReq),
      yMinReq: r2(yMinReq),
      yMaxReq: r2(yMaxReq),
      newCapL,
      newCapB,
      capExpanded,
      origCapWeight: r2(origCapWeight),
      newCapWeight: r2(newCapWeight),
      Wf: r2(Wf)
    },
    eccentricity: {
      xCG: r2(xCG),
      yCG: r2(yCG),
      ex: r2(ex),
      ey: r2(ey),
      eTotal: r2(eTotal),
      maxPileShift: r2(maxPileShift),
      maxPileShiftAxis: r2(maxPileShiftAxis),
      limitSmall: r2(limitSmall),
      sumX2: r2(sumX2),
      sumY2: r2(sumY2),
      sumXY: r2(sumXY),
      Ix_m2: r4(sumY2 / 10000),
      Iy_m2: r4(sumX2 / 10000),
      Ixy_m2: r4(sumXY / 10000),
      mCoeff_serv: r4(servSolved.mCoeff || 0),
      nCoeff_serv: r4(servSolved.nCoeff || 0),
      mCoeff_u: r4(factSolved.mCoeff || 0),
      nCoeff_u: r4(factSolved.nCoeff || 0),
      solverMode: servSolved.mode,
      axisLenCm: r2(servSolved.axisLenCm || 0)
    },
    loads: {
      PD: r2(PD),
      PL: r2(PL),
      MDx: r2(MDx),
      MLx: r2(MLx),
      MDy: r2(MDy),
      MLy: r2(MLy),
      Mxo_serv: r2(MDx + MLx),
      Myo_serv: r2(MDy + MLy),
      Wf: r2(Wf),
      P_serv_col: r2(P_serv_col),
      P_serv: r2(P_serv),
      P_u_col: r2(P_u_col),
      P_u: r2(P_u),
      My_ecc_serv: r3(My_ecc_serv),
      Mx_ecc_serv: r3(Mx_ecc_serv),
      My_serv: r3(My_serv),
      Mx_serv: r3(Mx_serv),
      My_u: r3(My_u),
      Mx_u: r3(Mx_u),
      mParallel_serv: r3(servSolved.mParallel || 0),
      mPerp_serv: r3(servSolved.mPerp || 0),
      mParallel_u: r3(factSolved.mParallel || 0),
      mPerp_u: r3(factSolved.mPerp || 0),
      tieBeamMomentX_u: r2(tieBeamMomentX_u),
      tieBeamMomentY_u: r2(tieBeamMomentY_u),
      tieBeamMomentTotal_u: r2(tieBeamMomentTotal_u)
    },
    piles: pileResults,
    reactions: {
      Rmax: r2(Rmax),
      Rmin: r2(Rmin),
      Rumax: r2(Rumax),
      sumRserv: r2(sumRserv),
      sumRu: r2(sumRu),
      maxOverloadPct: r2(maxOverloadPct),
      pileLoadOk
    },
    decision: {
      actionLevel,
      actionTitle,
      actionDetail
    },
    structural: {
      MuX: r2(MuX),
      MuY: r2(MuY),
      xMomentArmCm: r2(xMomentArmCm),
      yMomentArmCm: r2(yMomentArmCm),
      AsReqX: Number.isFinite(AsReqX) ? r2(AsReqX) : null,
      AsReqY: Number.isFinite(AsReqY) ? r2(AsReqY) : null,
      flexX,
      flexY,
      flexXOk,
      flexYOk,
      VuX: r2(VuX),
      xvX: xvX === null ? null : r2(xvX),
      VuY: r2(VuY),
      xvY: xvY === null ? null : r2(xvY),
      phiVcX: r2(phiVcX),
      phiVcY: r2(phiVcY),
      shearXOk,
      shearYOk,
      Vup: r2(Vup),
      b0: r2(b0),
      phiVcp: r2(phiVcp),
      betaC: r2(betaC),
      vcUnit: r3(vcUnit),
      vcpCoef: r3(vcpCoef),
      punchingOk,
      LdhX: r2(LdhX),
      LdhY: r2(LdhY),
      availLenX: r2(availLenX),
      availLenY: r2(availLenY),
      hasCantileverX,
      hasCantileverY,
      devLenXOk,
      devLenYOk
    },
    strap,
    suggestions,
    allCapChecksOk
  };
}
