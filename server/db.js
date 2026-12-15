import { 
  UNIT_WEIGHT_LOOKUP, getUnitWeight,
  REBAR_STANDARDS, H_BEAM_STANDARDS, I_BEAM_STANDARDS, WF_STANDARDS,
  BOX_STANDARDS, C_CHANNEL_STANDARDS, ROUND_PIPE_STANDARDS,
  PVC_85_STANDARDS, PVC_135_STANDARDS, PVC_FITTING_TYPES, PVC_PIPE_SIZES,
  calculateWallFinishTakeoff, calculateCeilingTakeoff, calculateAreaSqmTakeoff
} from './steelStandards.js';
import { MongoClient } from 'mongodb';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'portfolio_data')
  : path.join(__dirname, 'data');

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('⚠️ DATA_DIR init skipped (read-only fs):', err.message);
}

let client = null;
let db = null;
let connectPromise = null;

// ข้อมูลเริ่มต้นสำหรับระบบ
export const DEFAULT_OWNER = {
  username: 'ยุทธการ คำกลอน',
  passwordPlain: '0962033005Maiiam2000',
  name: 'ยุทธการ คำกลอน',
  role: 'admin',
  phone: '0643032859',
  altPhone: '0962033005',
  email: 'yutthakan.design@gmail.com',
  lineId: '0643032859',
  title: 'สถาปนิก & 3D Architectural Designer & SketchUp Specialist',
  bio: 'เชี่ยวชาญงานออกแบบสถาปัตยกรรม, งานเขียนแบบก่อสร้าง AutoCAD (.dwg), โมเดล 3D SketchUp (.skp), เรนเดอร์ภาพเสมือนจริง, ถอดแบบประเมินราคา BOQ และการพัฒนาปลั๊กอิน SketchUp (.rbz) สำหรับงานก่อสร้าง',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  cover: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80',
  socials: {
    facebook: 'https://facebook.com',
    line: 'https://line.me/ti/p/~0643032859',
    github: 'https://github.com/villianmai2000-hue'
  },
  // การตั้งค่าข้อความหน้าเว็บ
  contactBadgeText: 'ติดต่อจ้างงาน & ปรึกษาแบบ',
  contactTitle: 'ยินดีให้คำปรึกษาและร่วมงานกับคุณ',
  contactSubtitle: 'พร้อมรับงานออกแบบสถาปัตยกรรม เขียนแบบ AutoCAD โมเดล 3D SketchUp และเขียนโปรแกรมปลั๊กอิน',
  hireFormDesc: 'กรอกข้อมูลเบื้องต้นด้านล่าง จะติดต่อกลับเพื่อประเมินราคาโดยเร็วที่สุด สามารถแนบรูปภาพหน้างานได้ครับ',
  workStatus: {
    status: 'available', // available | in_progress | busy
    text: 'พร้อมรับงานทันที',
    showPublic: true
  },
  categories: [
    'งานเขียนแบบ AutoCAD (.dwg)',
    '3D SketchUp & Render (.skp)',
    'ปลั๊กอิน & สคริปต์ SketchUp (.rbz)',
    'งานก่อสร้างและควบคุมงานจริง',
    'เอกสารแบบแปลน & สเปก (PDF)'
  ],
  vaultPin: bcrypt.hashSync('0966390496', 10) // รหัส PIN ตั้งต้นสำหรับเปิดดูคลังส่วนตัว (0966390496)
};

const DEFAULT_PROJECTS = [
  {
    id: 'proj-1',
    title: 'Modern Minimalist Villa (แบบบ้านโมเดิร์นมินิมอล 2 ชั้น)',
    category: '3D SketchUp & Render (.skp)',
    description: 'โครงการออกแบบบ้านพักอาศัยสไตล์โมเดิร์นมินิมอล พื้นที่ใช้สอย 280 ตารางเมตร ออกแบบเน้นทิศทางลมธรรมชาติ แสงสว่าง และวัสดุก่อสร้างที่ทนทานดูแลง่ายในระยะยาว 20 ปี',
    coverImage: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'
    ],
    tags: ['SketchUp', 'Enscape', 'Villa', 'Modern', 'Residential'],
    location: 'เชียงใหม่',
    year: '2026',
    area: '280 ตร.ม.',
    files: [
      { name: 'Villa_Model_Full_2026.skp', size: '48.5 MB', type: 'skp', url: '#' },
      { name: 'Villa_FloorPlan_v2.dwg', size: '15.2 MB', type: 'dwg', url: '#' }
    ],
    featured: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'proj-2',
    title: 'ชุดแบบแปลนก่อสร้างอาคารพาณิชย์ 3 ชั้น (AutoCAD Standard DWG)',
    category: 'งานเขียนแบบ AutoCAD (.dwg)',
    description: 'ชุดแบบขออนุญาตก่อสร้างและแบบก่อสร้างจริงครบชุด ประกอบด้วยผังบริเวณ, แปลนพื้นทุกชั้น, รูปด้าน 4 ด้าน, รูปตัด 2 แนว, ผังโครงสร้าง และงานระบบสุขาภิบาล-ไฟฟ้า',
    coverImage: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80'
    ],
    tags: ['AutoCAD', 'DWG', 'Working Drawing', 'Commercial'],
    location: 'กรุงเทพมหานคร',
    year: '2025',
    area: '450 ตร.ม.',
    files: [
      { name: 'Commercial_Building_Full.dwg', size: '24.8 MB', type: 'dwg', url: '#' },
      { name: 'Building_Permit_Document.pdf', size: '12.1 MB', type: 'pdf', url: '#' }
    ],
    featured: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'proj-3',
    title: 'SketchUp Auto-Quantity Estimator Plugin (ปลั๊กอินถอดปริมาณงาน)',
    category: 'ปลั๊กอิน & สคริปต์ SketchUp (.rbz)',
    description: 'Ruby Plugin สำหรับ SketchUp ช่วยคำนวณพื้นที่ผิว ปริมาตรคอนกรีต งานโครงสร้างเหล็ก และส่งออกเป็นตาราง Excel BOQ อัตโนมัติในคลิกเดียว เพิ่มความเร็วในการทำงาน 5 เท่า',
    coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80'
    ],
    tags: ['SketchUp Plugin', 'Ruby', 'BOQ', 'Automation', 'RBZ'],
    location: 'Extension Warehouse / Private',
    year: '2026',
    area: 'เวอร์ชัน 2.4.0',
    files: [
      { name: 'AutoQuantityEstimator_v2.4.rbz', size: '1.8 MB', type: 'rbz', url: '#' },
      { name: 'User_Manual_Guide.pdf', size: '3.4 MB', type: 'pdf', url: '#' }
    ],
    featured: true,
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_SITE_LOGS = [
  {
    id: 'log-1',
    title: 'ตรวจสอบรอยร้าวผนังอิฐมวลเบา ทิศตะวันตก ชั้น 2',
    category: 'งานตรวจแก้งาน (Defect)',
    workDate: '2026-10-08',
    workTime: '10:30',
    locationName: 'โครงการบ้านพักอาศัยโมเดิร์นวิลล่า เชียงใหม่',
    gpsLocation: '18.7883, 98.9853',
    mapUrl: 'https://www.google.com/maps?q=18.7883,98.9853',
    dimensions: { width: '120', length: '0.2', thickness: 'ผิวปูนฉาบ', unit: 'ซม.' },
    workType: 'รอยร้าว',
    description: 'ตรวจพบรอยร้าวลายงาบริเวณผิวปูนฉาบรอยต่อเสากับผนังอิฐมวลเบา เกิดจากการหดตัวของปูนฉาบ ไม่กระทบโครงสร้างหลัก ทำการเซาะร่องและใช้วัสดุ Acrylic Sealant อุดโป๊วพร้อมขัดทาสีใหม่',
    actionTaken: 'กำลังดำเนินการตรวจสอบและแก้ไข',
    images: [
      'https://images.unsplash.com/photo-1590381105924-c72589b9ef3f?auto=format&fit=crop&w=800&q=80'
    ],
    isPublic: true,
    feedbacks: [
      {
        authorName: 'ผู้ว่าจ้างโครงการ',
        decisionType: 'fixing',
        comment: 'รบกวนติดเทปไฟเบอร์เมชกันรอยร้าวซ้ำก่อนทาสีทับด้วยนะครับ',
        createdAt: new Date().toISOString(),
        approved: true
      }
    ],
    createdAt: new Date().toISOString()
  }
];

// มาตรฐานน้ำหนักเหล็กเส้นเสริมคอนกรีต (มอก. 24-2559 / วสท.) และเหล็กโครงสร้างรูปพรรณรีดร้อน H-BEAMS (มอก. 1227-2558) กิโลกรัมต่อเมตร
export const REBAR_UNIT_WEIGHTS = {
  // เหล็กเส้นกลม (Round Bar - มอก. 20-2559)
  'RB6': 0.222,
  'RB9': 0.499,
  'RB10': 0.617,
  'RB12': 0.888,
  'RB15': 1.387,
  'RB19': 2.226,
  'RB25': 3.853,
  // เหล็กข้ออ้อย (Deformed Bar - มอก. 24-2559)
  'DB10': 0.617,
  'DB12': 0.888,
  'DB16': 1.580,
  'DB20': 2.470,
  'DB25': 3.850,
  'DB28': 4.830,
  'DB32': 6.310,
  'DB36': 7.990,
  'DB40': 9.865,
  // เหล็กโครงสร้างรูปพรรณรีดร้อน H-BEAMS (มอก. 1227-2558 / TIS Standard)
  'H-100x50': 9.30,
  'H-100x100': 17.2,
  'H-125x125': 23.8,
  'H-150x75': 14.0,
  'H-150x100': 21.1,
  'H-150x150': 31.5,
  'H-175x90': 18.1,
  'H-175x175': 40.2,
  'H-200x100': 21.3,
  'H-200x100 (18.2k)': 18.2,
  'H-200x150': 30.6,
  'H-200x200': 49.9,
  'H-200x200 (56.2k)': 56.2,
  'H-200x200 (65.7k)': 65.7,
  'H-250x125': 29.6,
  'H-250x125 (25.7k)': 25.7,
  'H-250x175': 44.1,
  'H-250x250': 72.4,
  'H-250x250 (64.4k)': 64.4,
  'H-250x250 (66.5k)': 66.5,
  'H-250x250 (82.2k)': 82.2,
  'H-300x150': 36.7,
  'H-300x150 (32k)': 32.0,
  'H-300x200': 56.8,
  'H-300x200 (65.4k)': 65.4,
  'H-300x300': 94.0,
  'H-300x300 (84.5k)': 84.5,
  'H-300x300 (87k)': 87.0,
  'H-300x300 (106k)': 106.0,
  'H-350x175': 49.6,
  'H-350x175 (41.4k)': 41.4,
  'H-350x175 (57.8k)': 57.8,
  'H-350x250': 79.7,
  'H-350x250 (69.2k)': 69.2,
  'H-350x250 (106k)': 106.0,
  'H-350x350': 137.0,
  'H-350x350 (115k)': 115.0,
  'H-350x350 (131k)': 131.0,
  'H-350x350 (156k)': 156.0,
  // Short code aliases
  'HB100': 17.2,
  'HB125': 23.8,
  'HB150': 31.5,
  'HB175': 40.2,
  'HB200': 49.9,
  'HB250': 72.4,
  'HB300': 94.0,
  'HB350': 137.0,
  'IB100': 14.0,
  'IB125': 17.5,
  'IB150': 21.1,
  'IB175': 24.2,
  'IB200': 26.0,
  'IB250': 38.3,
  'WF100': 14.0,
  'WF150': 14.0,
  'WF200': 21.3,
  'WF250': 29.6
};

// ตารางรายละเอียดหน้าตัดเหล็กบีม H-BEAMS ตามมาตรฐาน มอก. 1227-2558 (TIS STANDARD)
export const H_BEAM_STANDARDS_TIS = [
  { size: '100x50', label: 'H-100x50', weight: 9.30, H: 100, B: 50, t1: 5.0, t2: 7, r: 8, area: 11.85, Ix: 187, Iy: 14.8, Zx: 37.5, Zy: 5.91 },
  { size: '100x100', label: 'H-100x100', weight: 17.2, H: 100, B: 100, t1: 6.0, t2: 8, r: 10, area: 21.90, Ix: 383, Iy: 134, Zx: 77, Zy: 27 },
  { size: '125x125', label: 'H-125x125', weight: 23.8, H: 125, B: 125, t1: 6.5, t2: 9, r: 10, area: 30.31, Ix: 847, Iy: 293, Zx: 136, Zy: 47 },
  { size: '150x75', label: 'H-150x75', weight: 14.0, H: 150, B: 75, t1: 5.0, t2: 7, r: 8, area: 17.85, Ix: 666, Iy: 50, Zx: 89, Zy: 13 },
  { size: '150x100', label: 'H-150x100', weight: 21.1, H: 148, B: 100, t1: 6.0, t2: 9, r: 11, area: 26.84, Ix: 1020, Iy: 151, Zx: 138, Zy: 30 },
  { size: '150x150', label: 'H-150x150', weight: 31.5, H: 150, B: 150, t1: 7.0, t2: 10, r: 11, area: 40.14, Ix: 1640, Iy: 563, Zx: 219, Zy: 75 },
  { size: '175x90', label: 'H-175x90', weight: 18.1, H: 175, B: 90, t1: 5.0, t2: 8, r: 9, area: 23.04, Ix: 1210, Iy: 97.5, Zx: 139, Zy: 21.7 },
  { size: '175x175', label: 'H-175x175', weight: 40.2, H: 175, B: 175, t1: 7.5, t2: 11, r: 12, area: 51.21, Ix: 2880, Iy: 984, Zx: 330, Zy: 112 },
  { size: '200x100 (18.2k)', label: 'H-200x100 (18.2k)', weight: 18.2, H: 198, B: 99, t1: 4.5, t2: 7, r: 11, area: 23.18, Ix: 1580, Iy: 114, Zx: 160, Zy: 23 },
  { size: '200x100', label: 'H-200x100', weight: 21.3, H: 200, B: 100, t1: 5.5, t2: 8, r: 11, area: 27.16, Ix: 1840, Iy: 134, Zx: 184, Zy: 27 },
  { size: '200x150', label: 'H-200x150', weight: 30.6, H: 194, B: 150, t1: 6.0, t2: 9, r: 13, area: 39.01, Ix: 2690, Iy: 507, Zx: 277, Zy: 68 },
  { size: '200x200', label: 'H-200x200', weight: 49.9, H: 200, B: 200, t1: 8.0, t2: 12, r: 13, area: 63.53, Ix: 4720, Iy: 1600, Zx: 472, Zy: 160 },
  { size: '200x200 (56.2k)', label: 'H-200x200 (56.2k)', weight: 56.2, H: 200, B: 204, t1: 12.0, t2: 12, r: 13, area: 71.53, Ix: 4980, Iy: 1700, Zx: 498, Zy: 167 },
  { size: '200x200 (65.7k)', label: 'H-200x200 (65.7k)', weight: 65.7, H: 208, B: 202, t1: 10.0, t2: 16, r: 13, area: 83.69, Ix: 6530, Iy: 2200, Zx: 628, Zy: 218 },
  { size: '250x125 (25.7k)', label: 'H-250x125 (25.7k)', weight: 25.7, H: 248, B: 124, t1: 5.0, t2: 8, r: 12, area: 32.68, Ix: 3540, Iy: 255, Zx: 285, Zy: 41 },
  { size: '250x125', label: 'H-250x125', weight: 29.6, H: 250, B: 125, t1: 6.0, t2: 9, r: 12, area: 37.66, Ix: 4050, Iy: 294, Zx: 324, Zy: 47 },
  { size: '250x175', label: 'H-250x175', weight: 44.1, H: 244, B: 175, t1: 7.0, t2: 11, r: 16, area: 56.24, Ix: 6120, Iy: 984, Zx: 502, Zy: 113 },
  { size: '250x250 (64.4k)', label: 'H-250x250 (64.4k)', weight: 64.4, H: 244, B: 252, t1: 11.0, t2: 11, r: 16, area: 82.06, Ix: 8790, Iy: 2940, Zx: 720, Zy: 233 },
  { size: '250x250 (66.5k)', label: 'H-250x250 (66.5k)', weight: 66.5, H: 248, B: 249, t1: 8.0, t2: 13, r: 16, area: 84.70, Ix: 9930, Iy: 3350, Zx: 801, Zy: 269 },
  { size: '250x250', label: 'H-250x250', weight: 72.4, H: 250, B: 250, t1: 9.0, t2: 14, r: 16, area: 92.18, Ix: 10800, Iy: 3650, Zx: 867, Zy: 292 },
  { size: '250x250 (82.2k)', label: 'H-250x250 (82.2k)', weight: 82.2, H: 250, B: 255, t1: 14.0, t2: 14, r: 16, area: 104.70, Ix: 11500, Iy: 3880, Zx: 919, Zy: 304 },
  { size: '300x150 (32k)', label: 'H-300x150 (32k)', weight: 32.0, H: 298, B: 149, t1: 5.5, t2: 8, r: 13, area: 40.80, Ix: 6320, Iy: 442, Zx: 424, Zy: 59 },
  { size: '300x150', label: 'H-300x150', weight: 36.7, H: 300, B: 150, t1: 6.5, t2: 9, r: 13, area: 46.78, Ix: 7210, Iy: 508, Zx: 481, Zy: 68 },
  { size: '300x200', label: 'H-300x200', weight: 56.8, H: 294, B: 200, t1: 8.0, t2: 12, r: 18, area: 72.38, Ix: 11300, Iy: 1600, Zx: 771, Zy: 160 },
  { size: '300x200 (65.4k)', label: 'H-300x200 (65.4k)', weight: 65.4, H: 298, B: 201, t1: 9.0, t2: 14, r: 18, area: 83.36, Ix: 13300, Iy: 1900, Zx: 893, Zy: 189 },
  { size: '300x300 (84.5k)', label: 'H-300x300 (84.5k)', weight: 84.5, H: 294, B: 302, t1: 12.0, t2: 12, r: 18, area: 107.70, Ix: 16900, Iy: 5520, Zx: 1150, Zy: 365 },
  { size: '300x300 (87k)', label: 'H-300x300 (87k)', weight: 87.0, H: 298, B: 299, t1: 9.0, t2: 14, r: 18, area: 110.80, Ix: 18800, Iy: 6240, Zx: 1270, Zy: 417 },
  { size: '300x300', label: 'H-300x300', weight: 94.0, H: 300, B: 300, t1: 10.0, t2: 15, r: 18, area: 119.80, Ix: 20400, Iy: 6750, Zx: 1360, Zy: 450 },
  { size: '300x300 (106k)', label: 'H-300x300 (106k)', weight: 106.0, H: 300, B: 305, t1: 15.0, t2: 15, r: 18, area: 134.80, Ix: 21500, Iy: 7100, Zx: 1440, Zy: 466 },
  { size: '350x175 (41.4k)', label: 'H-350x175 (41.4k)', weight: 41.4, H: 346, B: 174, t1: 6.0, t2: 9, r: 14, area: 52.68, Ix: 11100, Iy: 792, Zx: 611, Zy: 91 },
  { size: '350x175', label: 'H-350x175', weight: 49.6, H: 350, B: 175, t1: 7.0, t2: 11, r: 14, area: 63.14, Ix: 13600, Iy: 984, Zx: 775, Zy: 112 },
  { size: '350x175 (57.8k)', label: 'H-350x175 (57.8k)', weight: 57.8, H: 354, B: 176, t1: 8.0, t2: 13, r: 14, area: 73.68, Ix: 16100, Iy: 1180, Zx: 909, Zy: 134 },
  { size: '350x250 (69.2k)', label: 'H-350x250 (69.2k)', weight: 69.2, H: 336, B: 249, t1: 8.0, t2: 12, r: 20, area: 88.15, Ix: 18500, Iy: 3090, Zx: 1100, Zy: 248 },
  { size: '350x250', label: 'H-350x250', weight: 79.7, H: 340, B: 250, t1: 9.0, t2: 14, r: 20, area: 101.50, Ix: 21700, Iy: 3650, Zx: 1280, Zy: 292 },
  { size: '350x250 (106k)', label: 'H-350x250 (106k)', weight: 106.0, H: 338, B: 351, t1: 13.0, t2: 13, r: 20, area: 135.30, Ix: 28200, Iy: 9380, Zx: 1670, Zy: 534 },
  { size: '350x350 (115k)', label: 'H-350x350 (115k)', weight: 115.0, H: 344, B: 348, t1: 10.0, t2: 16, r: 20, area: 146.00, Ix: 33300, Iy: 11200, Zx: 1940, Zy: 646 },
  { size: '350x350 (131k)', label: 'H-350x350 (131k)', weight: 131.0, H: 344, B: 354, t1: 16.0, t2: 16, r: 20, area: 166.60, Ix: 35300, Iy: 11800, Zx: 2050, Zy: 669 },
  { size: '350x350', label: 'H-350x350', weight: 137.0, H: 350, B: 350, t1: 12.0, t2: 19, r: 20, area: 173.90, Ix: 40300, Iy: 13600, Zx: 2300, Zy: 776 },
  { size: '350x350 (156k)', label: 'H-350x350 (156k)', weight: 156.0, H: 350, B: 357, t1: 19.0, t2: 19, r: 20, area: 198.40, Ix: 42800, Iy: 14400, Zx: 2450, Zy: 809 }
];

// ข้อมูลเริ่มต้นสำหรับระบบถอดเหล็กเส้น & ตารางตัดเศษ (BBS)
export const DEFAULT_REBAR_ITEMS = [
  {
    id: 'rebar-1',
    group: 'งานเสา',
    category: 'งานเสา',
    label: 'เสา C1 (ชั้น 1)',
    member: 'เสา C1 (ชั้น 1)',
    rebarType: 'DB20',
    barType: 'DB20',
    standardLength: 12.00,
    cutLength: 6.00,
    quantity: 4,
    piecesPerBar: 2,
    piecesPerStandardBar: 2,
    standardBarsNeeded: 2,
    barsNeeded: 2,
    offcutPerBar: 0.00,
    totalCutLength: 24.00,
    totalStandardLength: 24.00,
    totalMaterialLength: 24.00,
    totalScrapLength: 0.00,
    totalOffcutLength: 0.00,
    scrapPercent: 0.0,
    wastePercent: 0.0,
    weightPerMeter: 2.470,
    unitWeight: 2.470,
    weightKg: 59.28,
    totalWeightKg: 59.28,
    totalOrderWeightKg: 59.28,
    note: 'ตัด 6.00 ม. ได้ 2 ท่อนพอดีจากเส้น 12 ม. ไม่มีเศษเหลือ',
    notes: 'ตัด 6.00 ม. ได้ 2 ท่อนพอดีจากเส้น 12 ม. ไม่มีเศษเหลือ',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'rebar-2',
    group: 'งานคาน',
    category: 'งานคาน',
    label: 'คาน B1 (ชั้น 2)',
    member: 'คาน B1 (ชั้น 2)',
    rebarType: 'DB16',
    barType: 'DB16',
    standardLength: 12.00,
    cutLength: 4.50,
    quantity: 2,
    piecesPerBar: 2,
    piecesPerStandardBar: 2,
    standardBarsNeeded: 1,
    barsNeeded: 1,
    offcutPerBar: 3.00,
    totalCutLength: 9.00,
    totalStandardLength: 12.00,
    totalMaterialLength: 12.00,
    totalScrapLength: 3.00,
    totalOffcutLength: 3.00,
    scrapPercent: 25.0,
    wastePercent: 25.0,
    weightPerMeter: 1.580,
    unitWeight: 1.580,
    weightKg: 14.22,
    totalWeightKg: 14.22,
    totalOrderWeightKg: 18.96,
    note: 'เศษเหลือ 3.00 ม. นำไปตัดเหล็กคอม้าหรือคานช่วงสั้นต่อได้',
    notes: 'เศษเหลือ 3.00 ม. นำไปตัดเหล็กคอม้าหรือคานช่วงสั้นต่อได้',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'rebar-3',
    group: 'งานเสา',
    category: 'งานเสา',
    label: 'เหล็กปลอกเสา C1',
    member: 'เหล็กปลอกเสา C1',
    rebarType: 'RB6',
    barType: 'RB6',
    standardLength: 10.00,
    cutLength: 1.00,
    quantity: 20,
    piecesPerBar: 10,
    piecesPerStandardBar: 10,
    standardBarsNeeded: 2,
    barsNeeded: 2,
    offcutPerBar: 0.00,
    totalCutLength: 20.00,
    totalStandardLength: 20.00,
    totalMaterialLength: 20.00,
    totalScrapLength: 0.00,
    totalOffcutLength: 0.00,
    scrapPercent: 0.0,
    wastePercent: 0.0,
    weightPerMeter: 0.222,
    unitWeight: 0.222,
    weightKg: 4.44,
    totalWeightKg: 4.44,
    totalOrderWeightKg: 4.44,
    note: 'เหล็กปลอกเสาขนาด 20x20 ซม. ความยาวดัดปลอก 1.00 ม.',
    notes: 'เหล็กปลอกเสาขนาด 20x20 ซม. ความยาวดัดปลอก 1.00 ม.',
    updatedAt: new Date().toISOString()
  }
];

// ข้อมูลเริ่มต้นสำหรับคลังเศษเหล็ก (Offcut Inventory)
export const DEFAULT_REBAR_OFFCUTS = [
  {
    id: 'offcut-demo-1',
    sourceLabel: 'คาน B1 (ชั้น 2)',
    rebarType: 'DB16',
    barType: 'DB16',
    length: 3.00,
    quantity: 1,
    unitWeight: 1.580,
    weightKg: 4.74,
    status: 'available', // 'available' = ยังเหลือในสต็อก, 'used' = นำไปใช้แล้ว
    usedFor: '',
    usedAt: null,
    createdAt: new Date().toISOString()
  },
  {
    id: 'offcut-demo-2',
    sourceLabel: 'เสา C2 ตัดทดสอบ',
    rebarType: 'DB20',
    barType: 'DB20',
    length: 6.00,
    quantity: 1,
    unitWeight: 2.470,
    weightKg: 14.82,
    status: 'available',
    usedFor: '',
    usedAt: null,
    createdAt: new Date().toISOString()
  },
  {
    id: 'offcut-demo-3',
    sourceLabel: 'คาน B2 เสริมพิเศษ',
    rebarType: 'DB25',
    barType: 'DB25',
    length: 4.00,
    quantity: 1,
    unitWeight: 3.850,
    weightKg: 15.40,
    status: 'used',
    usedFor: 'นำไปตัดทำเหล็กเสริมตอม่อ F1 เรียบร้อย',
    usedAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 86400000).toISOString()
  }
];

// ฟังก์ชันคำนวณถอดเหล็กเส้นและเศษตัด (BBS Calculation)
export function calculateRebarMetrics(data) {
  const materialCategory = data.materialCategory || data.categoryType || 'rebar'; // 'rebar' | 'beam' | 'plate' | 'box_c_pipe' | 'pvc'
  const standardLength = Number(data.standardLength) || (materialCategory === 'pvc' ? 4.00 : (materialCategory === 'box_c_pipe' ? 6.00 : 12.00));
  const cutLength = Number(data.cutLength) || standardLength;
  const quantity = Math.max(1, parseInt(data.quantity) || 1);
  const rebarType = (data.rebarType || data.barType || 'DB20').trim();
  const label = data.label || data.member || 'ชิ้นส่วนโครงสร้าง';
  const group = data.group || data.category || 'งานโครงสร้างทั่วไป';
  const isReused = Boolean(
    data.isReusedOffcut ||
    data.reusedOffcutId ||
    (Array.isArray(data.reusedOffcutIds) && data.reusedOffcutIds.length > 0) ||
    (Array.isArray(data.selectedOffcutsList) && data.selectedOffcutsList.length > 0)
  );

  // 1. กรณีหมวดงาน: ปูนคอนกรีต (Concrete Takeoff)
  if (materialCategory === 'concrete') {
    const concreteWidth = Number(data.concreteWidth) || 1.0; // ม.
    const concreteLength = Number(data.concreteLength) || 1.0; // ม.
    const concreteDepth = Number(data.concreteDepth || data.concreteHeight) || 1.0; // ม.
    const concreteStrength = (data.concreteStrength || data.rebarType || '240 ksc').trim();
    const wastePercent = Number(data.wastePercent !== undefined ? data.wastePercent : (data.concreteWastePercent !== undefined ? data.concreteWastePercent : 5.0));
    
    const netVolume = Number((concreteWidth * concreteLength * concreteDepth * quantity).toFixed(3)); // คิว (m³)
    const wasteVolume = Number((netVolume * (wastePercent / 100)).toFixed(3));
    const totalVolume = Number((netVolume + wasteVolume).toFixed(3)); // รวมเผื่อเท (คิว)
    const totalWeightKg = Number((totalVolume * 2400).toFixed(2)); // คอนกรีต 2,400 กก./คิว

    return {
      ...data,
      id: data.id || `concrete-${Date.now()}`,
      materialCategory: 'concrete',
      label,
      member: label,
      group,
      category: group,
      rebarType: `คอนกรีต ${concreteStrength}`,
      barType: `คอนกรีต ${concreteStrength}`,
      concreteStrength,
      concreteWidth,
      concreteLength,
      concreteDepth,
      concreteHeight: concreteDepth,
      quantity,
      netVolume,
      wasteVolume,
      totalVolume,
      wastePercent,
      scrapPercent: wastePercent,
      weightKg: totalWeightKg,
      totalWeightKg,
      unitWeight: 2400,
      standardBarsNeeded: 0,
      barsNeeded: 0,
      standardLength: 0,
      cutLength: 0,
      piecesPerBar: 0,
      piecesPerStandardBar: 0,
      offcutPerBar: 0,
      totalCutLength: 0,
      totalMaterialLength: 0,
      totalOffcutLength: 0,
      offcutQuantity: 0
    };
  }

  // 1.5 กรณีหมวดงาน: ผนังก่ออิฐ - งานฉาบปูน - งานทาสี (Wall Masonry / Plaster / Paint Takeoff)
  if (materialCategory === 'wall_finish') {
    const wf = calculateWallFinishTakeoff(data);
    return {
      ...data,
      ...wf,
      id: data.id || `wall-${Date.now()}`,
      materialCategory: 'wall_finish',
      label,
      member: label,
      group,
      category: group,
      rebarType: wf.summaryTag,
      barType: wf.summaryTag,
      quantity: wf.quantity,
      isReusedOffcut: false,
      reusedOffcutId: '',
      reusedOffcutIds: [],
      offcutAllocations: [],
      weightKg: 0,
      totalWeightKg: 0,
      totalOrderWeightKg: 0,
      unitWeight: 0,
      weightPerMeter: 0,
      standardBarsNeeded: 0,
      barsNeeded: 0,
      standardLength: 0,
      cutLength: 0,
      piecesPerBar: 0,
      piecesPerStandardBar: 0,
      offcutPerBar: 0,
      offcutPiecesList: [],
      newBarOffcutPiecesList: [],
      offcutDisplay: '-',
      totalCutLength: 0,
      totalMaterialLength: 0,
      totalStandardLength: 0,
      totalOffcutLength: 0,
      totalScrapLength: 0,
      offcutQuantity: 0,
      scrapPercent: 0,
      wastePercent: wf.brickWastePercent
    };
  }

  // 1.6 กรณีหมวดงาน: ฝ้าเพดาน (Ceiling Takeoff)
  if (materialCategory === 'ceiling') {
    const cf = calculateCeilingTakeoff(data);
    return {
      ...data,
      ...cf,
      id: data.id || `ceiling-${Date.now()}`,
      materialCategory: 'ceiling',
      label,
      member: label,
      group,
      category: group,
      rebarType: cf.summaryTag,
      barType: cf.summaryTag,
      quantity: cf.quantity,
      isReusedOffcut: false,
      reusedOffcutId: '',
      reusedOffcutIds: [],
      offcutAllocations: [],
      weightKg: 0,
      totalWeightKg: 0,
      totalOrderWeightKg: 0,
      unitWeight: 0,
      weightPerMeter: 0,
      standardBarsNeeded: 0,
      barsNeeded: 0,
      standardLength: 0,
      cutLength: 0,
      piecesPerBar: 0,
      piecesPerStandardBar: 0,
      offcutPerBar: 0,
      offcutPiecesList: [],
      newBarOffcutPiecesList: [],
      offcutDisplay: '-',
      totalCutLength: 0,
      totalMaterialLength: 0,
      totalStandardLength: 0,
      totalOffcutLength: 0,
      totalScrapLength: 0,
      offcutQuantity: 0,
      scrapPercent: 0,
      wastePercent: cf.ceilingWastePercent
    };
  }

  // 1.7 กรณีหมวดงาน: คิดเป็นตารางเมตร (ตร.ม. — ผนัง / ฝ้า / ทาสี / พื้น)
  if (materialCategory === 'area_sqm') {
    const af = calculateAreaSqmTakeoff(data);
    return {
      ...data,
      ...af,
      id: data.id || `area-${Date.now()}`,
      materialCategory: 'area_sqm',
      label,
      member: label,
      group,
      category: group,
      rebarType: af.summaryTag,
      barType: af.summaryTag,
      quantity: af.quantity,
      isReusedOffcut: false,
      reusedOffcutId: '',
      reusedOffcutIds: [],
      offcutAllocations: [],
      weightKg: 0,
      totalWeightKg: 0,
      totalOrderWeightKg: 0,
      unitWeight: 0,
      weightPerMeter: 0,
      standardBarsNeeded: 0,
      barsNeeded: 0,
      standardLength: 0,
      cutLength: 0,
      piecesPerBar: 0,
      piecesPerStandardBar: 0,
      offcutPerBar: 0,
      offcutPiecesList: [],
      newBarOffcutPiecesList: [],
      offcutDisplay: '-',
      totalCutLength: 0,
      totalMaterialLength: 0,
      totalStandardLength: 0,
      totalOffcutLength: 0,
      totalScrapLength: 0,
      offcutQuantity: 0,
      scrapPercent: 0,
      wastePercent: af.areaWastePercent
    };
  }

  // 2. กรณีหมวดงาน: เหล็กเพลท (Steel Plate)
  if (materialCategory === 'plate') {
    const plateWidth = Number(data.plateWidth) || 300; // mm
    const plateLength = Number(data.plateLength) || 300; // mm
    const plateThickness = Number(data.plateThickness) || 6; // mm
    const autoPlateWeight = Number(((plateWidth / 1000) * (plateLength / 1000) * plateThickness * 7.85).toFixed(2));
    const plateWeightKg = Number(data.plateWeightKg) || autoPlateWeight;
    const totalPlateWeightKg = Number((plateWeightKg * quantity).toFixed(2));

    const jboltSize = data.jboltSize || 'DB16';
    const jboltLength = Number(data.jboltLength) || 0.40;
    const jboltQtyPerPlate = parseInt(data.jboltQtyPerPlate) || 4;
    const totalJBolts = jboltQtyPerPlate * quantity;
    const jboltUnitWeight = getUnitWeight(jboltSize) || 1.58;
    const totalJBoltWeightKg = Number((totalJBolts * jboltLength * jboltUnitWeight).toFixed(2));

    const nutQtyPerPlate = parseInt(data.nutQtyPerPlate) || 4;
    const totalNuts = nutQtyPerPlate * quantity;

    const washerQtyPerPlate = parseInt(data.washerQtyPerPlate) || 4;
    const totalWashers = washerQtyPerPlate * quantity;

    const totalWeightKg = Number((totalPlateWeightKg + totalJBoltWeightKg).toFixed(2));

    return {
      ...data,
      id: data.id || `plate-${Date.now()}`,
      materialCategory: 'plate',
      label,
      member: label,
      group,
      category: group,
      rebarType: `เพลท ${plateWidth}x${plateLength}x${plateThickness}mm`,
      barType: `เพลท ${plateWidth}x${plateLength}x${plateThickness}mm`,
      plateWidth,
      plateLength,
      plateThickness,
      plateWeightKg,
      totalPlateWeightKg,
      weightKg: totalWeightKg,
      totalWeightKg,
      quantity,
      jboltSize,
      jboltLength,
      jboltQtyPerPlate,
      totalJBolts,
      totalJBoltWeightKg,
      nutQtyPerPlate,
      totalNuts,
      washerQtyPerPlate,
      totalWashers,
      standardBarsNeeded: 0,
      barsNeeded: 0,
      totalCutLength: 0,
      totalOffcutLength: 0,
      offcutPerBar: 0,
      scrapPercent: 0
    };
  }

  // 2. กรณีหมวดงาน: ท่อ PVC ข้อต่อและวาล์ว (Fittings & Valves)
  if (materialCategory === 'pvc' && (data.pvcType === 'fitting' || data.pvcType === 'valve')) {
    const fittingName = data.fittingName || data.rebarType || 'ข้อต่อตรง';
    const fittingSize = data.fittingSize || '2"';
    return {
      ...data,
      id: data.id || `pvc-fit-${Date.now()}`,
      materialCategory: 'pvc',
      pvcType: data.pvcType,
      label,
      member: label,
      group,
      category: group,
      rebarType: `${fittingName} ${fittingSize}`,
      barType: `${fittingName} ${fittingSize}`,
      fittingName,
      fittingSize,
      quantity,
      weightKg: 0,
      totalWeightKg: 0,
      standardBarsNeeded: 0,
      barsNeeded: 0,
      totalCutLength: 0,
      totalOffcutLength: 0,
      offcutPerBar: 0,
      scrapPercent: 0
    };
  }

  // 3. หมวดงานที่ตัดเป็นความยาวเชิงเส้น (เหล็กเส้น, เหล็กบีม, เหล็กกล่อง, ตัวซี, ท่อกลม, ท่อ PVC เส้นตรง)
  const standardWeightForType = getUnitWeight(rebarType, 0);
  const weightPerMeter = (data.customType && Number(data.customWeight || data.unitWeight) > 0)
    ? Number(data.customWeight || data.unitWeight)
    : (standardWeightForType > 0 ? standardWeightForType : (Number(data.unitWeight) || 2.47));
  const maxPiecesPerBar = Math.max(1, Math.floor((standardLength / cutLength) + 1e-9));
  const useCustomPiecesPerBar = Boolean(data.useCustomPiecesPerBar);
  const requestedCustomPieces = Math.floor(Number(data.customPiecesPerBar) || 0);
  let piecesPerStandardBar = (useCustomPiecesPerBar && requestedCustomPieces >= 1)
    ? Math.min(maxPiecesPerBar, requestedCustomPieces)
    : maxPiecesPerBar;
  const customPiecesPerBar = useCustomPiecesPerBar ? piecesPerStandardBar : maxPiecesPerBar;
  let barsNeeded = 0;
  let totalCutLength = Number((cutLength * quantity).toFixed(2));
  let totalMaterialLength = 0;
  let totalOffcutLength = 0;
  let wastePercent = 0;
  let offcutPerBar = 0;

  const offcutPiecesList = [];
  const newBarOffcutPiecesList = [];
  const offcutAllocations = [];
  let offcutQuantity = 0;
  let offcutDisplay = '0 ม.';
  let offcutPiecesUsed = 0;
  let offcutBarsConsumed = 0;
  let overflowQuantity = 0;
  let totalOrderMaterialLength = 0;

  if (isReused) {
    // รองรับการเลือกดึงเศษหลายรายการพร้อมกัน (Multi-Offcut Stacking) และยังเข้ากันได้ 100% กับแบบ 1 รายการเดิม
    const mergedOffcutMap = new Map();
    const addOffcutToMap = (len, cnt, targetList = null) => {
      const rounded = Number(Math.max(0, len).toFixed(2));
      if (rounded >= 0.1 && cnt > 0) {
        mergedOffcutMap.set(rounded, (mergedOffcutMap.get(rounded) || 0) + cnt);
        if (targetList) targetList.push({ length: rounded, quantity: cnt });
      }
    };

    const rawSources = (Array.isArray(data.selectedOffcutsList) && data.selectedOffcutsList.length > 0)
      ? data.selectedOffcutsList
      : [{
          id: data.reusedOffcutId || 'offcut-single',
          length: Number(data.offcutInitialLength) || cutLength,
          availableQty: (data.offcutAvailableQty !== undefined && data.offcutAvailableQty !== null && data.offcutAvailableQty !== '')
            ? Math.max(0, parseInt(data.offcutAvailableQty) || 0)
            : quantity,
          sourceLabel: data.reusedSourceLabel || '',
          sourceItemId: data.reusedSourceItemId || null
        }];

    let remainingNeeded = quantity;
    let usedOffcutMaterialLength = 0;
    let firstOffcutPiecesPerBar = 1;

    for (const src of rawSources) {
      const offLen = Number(src.length) || 0;
      const availBars = Math.max(0, parseInt(src.availableQty ?? src.quantity ?? 0) || 0);
      if (offLen + 1e-9 < cutLength || availBars <= 0) continue;

      const pcsPerOffBar = Math.max(1, Math.floor((offLen / cutLength) + 1e-9));
      if (offcutAllocations.length === 0) firstOffcutPiecesPerBar = pcsPerOffBar;

      const maxPcs = availBars * pcsPerOffBar;
      const piecesFromThis = remainingNeeded > 0 ? Math.min(remainingNeeded, maxPcs) : 0;
      const barsConsumedFromThis = piecesFromThis > 0 ? Math.ceil(piecesFromThis / pcsPerOffBar) : 0;
      const leftoverPieces = [];

      if (piecesFromThis > 0) {
        if (piecesFromThis % pcsPerOffBar === 0) {
          const rOff = Number(Math.max(0, offLen - (pcsPerOffBar * cutLength)).toFixed(2));
          if (rOff >= 0.1) {
            leftoverPieces.push({ length: rOff, quantity: barsConsumedFromThis });
            addOffcutToMap(rOff, barsConsumedFromThis);
          }
        } else {
          const fullOffBars = barsConsumedFromThis - 1;
          const rOffFull = Number(Math.max(0, offLen - (pcsPerOffBar * cutLength)).toFixed(2));
          if (rOffFull >= 0.1 && fullOffBars > 0) {
            leftoverPieces.push({ length: rOffFull, quantity: fullOffBars });
            addOffcutToMap(rOffFull, fullOffBars);
          }
          const lastOffPcs = piecesFromThis - (fullOffBars * pcsPerOffBar);
          const rOffLast = Number(Math.max(0, offLen - (lastOffPcs * cutLength)).toFixed(2));
          if (rOffLast >= 0.1) {
            leftoverPieces.push({ length: rOffLast, quantity: 1 });
            addOffcutToMap(rOffLast, 1);
          }
        }
        remainingNeeded -= piecesFromThis;
        offcutPiecesUsed += piecesFromThis;
        offcutBarsConsumed += barsConsumedFromThis;
        usedOffcutMaterialLength = Number((usedOffcutMaterialLength + (offLen * barsConsumedFromThis)).toFixed(2));
      }

      if (barsConsumedFromThis > 0) {
        offcutAllocations.push({
          offcutId: src.id,
          sourceItemId: src.sourceItemId || src.rebarItemId || null,
          sourceLabel: src.sourceLabel || 'คลังเศษ',
          offcutLength: offLen,
          availableQty: availBars,
          piecesPerOffcutBar: pcsPerOffBar,
          barsConsumed: barsConsumedFromThis,
          piecesProduced: piecesFromThis,
          leftoverPieces
        });
      }
    }

    overflowQuantity = Math.max(0, remainingNeeded);

    // 2) หากจำนวนที่ต้องการตัดยังเกินสต็อกเศษทั้งหมดที่เลือก (overflowQuantity > 0) -> คำนวณเปิดเส้นมาตรฐานใหม่เพิ่ม!
    if (overflowQuantity > 0) {
      const P_new = piecesPerStandardBar;
      barsNeeded = Math.ceil(overflowQuantity / P_new);
      if (overflowQuantity % P_new === 0) {
        const rFull = Number(Math.max(0, standardLength - (P_new * cutLength)).toFixed(2));
        addOffcutToMap(rFull, barsNeeded, newBarOffcutPiecesList);
      } else {
        const fullBars = barsNeeded - 1;
        const rFull = Number(Math.max(0, standardLength - (P_new * cutLength)).toFixed(2));
        addOffcutToMap(rFull, fullBars, newBarOffcutPiecesList);
        const lastBarPcs = overflowQuantity - (fullBars * P_new);
        const rLast = Number(Math.max(0, standardLength - (lastBarPcs * cutLength)).toFixed(2));
        addOffcutToMap(rLast, 1, newBarOffcutPiecesList);
      }
    } else {
      barsNeeded = 0;
      piecesPerStandardBar = firstOffcutPiecesPerBar;
    }

    for (const [length, cnt] of mergedOffcutMap.entries()) {
      offcutPiecesList.push({ length, quantity: cnt });
    }
    offcutQuantity = offcutPiecesList.reduce((acc, o) => acc + o.quantity, 0);
    offcutPerBar = offcutPiecesList.length > 0 ? offcutPiecesList[0].length : 0;
    if (offcutPiecesList.length === 0) {
      offcutDisplay = '0 ม.';
    } else if (offcutPiecesList.length === 1) {
      offcutDisplay = `${offcutPiecesList[0].length} ม.`;
    } else {
      offcutDisplay = offcutPiecesList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');
    }

    totalOrderMaterialLength = Number((barsNeeded * standardLength).toFixed(2));
    totalMaterialLength = Number((usedOffcutMaterialLength + totalOrderMaterialLength).toFixed(2));
    totalOffcutLength = Number(offcutPiecesList.reduce((acc, o) => acc + (o.length * o.quantity), 0).toFixed(2));
    wastePercent = totalMaterialLength > 0 ? Number(((totalOffcutLength / totalMaterialLength) * 100).toFixed(1)) : 0;
  } else {
    const P = piecesPerStandardBar; // จำนวนท่อนที่ตัดได้ต่อ 1 เส้นเต็ม
    barsNeeded = Math.ceil(quantity / P);
    totalOrderMaterialLength = Number((barsNeeded * standardLength).toFixed(2));
    totalMaterialLength = totalOrderMaterialLength;
    totalCutLength = Number((quantity * cutLength).toFixed(2));
    totalOffcutLength = Number(Math.max(0, totalMaterialLength - totalCutLength).toFixed(2));
    wastePercent = totalMaterialLength > 0 ? Number(((totalOffcutLength / totalMaterialLength) * 100).toFixed(1)) : 0;

    // คำนวณเศษจริงตามการตัดจริงทีละท่อน (Real Physical Cutting Calculation)
    if (quantity % P === 0) {
      // ทุกเส้นตัดเต็มจำนวนท่อน P เท่ากันหมด
      const rFull = Number((standardLength - (P * cutLength)).toFixed(2));
      if (rFull > 0.05) {
        offcutPiecesList.push({ length: rFull, quantity: barsNeeded });
      }
      offcutPerBar = rFull;
    } else {
      // มีเส้นเต็ม และเส้นสุดท้ายที่ตัดไม่เต็ม
      const fullBars = barsNeeded - 1;
      const rFull = Number((standardLength - (P * cutLength)).toFixed(2));
      if (rFull > 0.05 && fullBars > 0) {
        offcutPiecesList.push({ length: rFull, quantity: fullBars });
      }
      const lastBarPieces = quantity - (fullBars * P);
      const rLast = Number((standardLength - (lastBarPieces * cutLength)).toFixed(2));
      if (rLast > 0.05) {
        offcutPiecesList.push({ length: rLast, quantity: 1 });
      }
      offcutPerBar = rFull > 0.05 ? rFull : rLast;
    }

    offcutQuantity = offcutPiecesList.reduce((acc, o) => acc + o.quantity, 0);
    if (offcutPiecesList.length === 0) {
      offcutDisplay = '0 ม.';
    } else if (offcutPiecesList.length === 1) {
      offcutDisplay = `${offcutPiecesList[0].length} ม.`;
    } else {
      offcutDisplay = offcutPiecesList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');
    }
  }

  const weightKg = Number((totalCutLength * weightPerMeter).toFixed(2));
  const totalOrderWeightKg = Number((totalOrderMaterialLength * weightPerMeter).toFixed(2));

  return {
    ...data,
    id: data.id || `item-${Date.now()}`,
    materialCategory,
    label,
    member: label,
    group,
    category: group,
    rebarType,
    barType: rebarType,
    standardLength,
    cutLength,
    quantity,
    piecesPerBar: piecesPerStandardBar,
    piecesPerStandardBar,
    maxPiecesPerBar,
    useCustomPiecesPerBar: Boolean(useCustomPiecesPerBar && (!isReused || overflowQuantity > 0)),
    customPiecesPerBar,
    standardBarsNeeded: barsNeeded,
    barsNeeded,
    offcutPiecesUsed,
    offcutBarsConsumed,
    overflowQuantity,
    offcutAllocations,
    reusedOffcutId: (isReused && offcutAllocations.length > 0)
      ? (offcutAllocations[0].offcutId || '')
      : (data.reusedOffcutId || ''),
    reusedOffcutIds: (isReused && offcutAllocations.length > 0)
      ? offcutAllocations.map(a => a.offcutId).filter(Boolean)
      : (Array.isArray(data.reusedOffcutIds) && data.reusedOffcutIds.length > 0
          ? data.reusedOffcutIds
          : (data.reusedOffcutId ? [data.reusedOffcutId] : [])),
    newBarOffcutPiecesList,
    offcutPerBar,
    offcutQuantity,
    offcutPiecesList,
    offcutDisplay,
    totalCutLength,
    totalMaterialLength,
    totalStandardLength: totalOrderMaterialLength,
    totalOffcutLength,
    totalScrapLength: totalOffcutLength,
    unitWeight: weightPerMeter,
    weightPerMeter,
    weightKg,
    totalWeightKg: weightKg,
    totalOrderWeightKg,
    scrapPercent: wastePercent,
    wastePercent
  };
}

// ฟังก์ชันคำนวณการตัดผสม 2 ความยาวในเส้นเดียว (1D Combo Nesting)
// ใช้เศษที่จงใจเหลือจากรายการหลักมาตัดเป็นรายการที่ 2 ในเส้นเดียวกันทันที (ไม่นับเส้นมาตรฐานซ้ำ)
export function calculateComboCutMetrics(primaryMetrics, comboData = {}) {
  const sLen = Number(primaryMetrics.standardLength) || 12;
  const cLen = Number(primaryMetrics.cutLength) || sLen;
  const P = Math.max(1, Number(primaryMetrics.piecesPerBar || primaryMetrics.piecesPerStandardBar) || 1);
  const qty = Math.max(1, parseInt(primaryMetrics.quantity) || 1);
  const barsNeeded = Math.max(1, Number(primaryMetrics.barsNeeded || primaryMetrics.standardBarsNeeded) || 1);
  const weightPerMeter = Number(primaryMetrics.weightPerMeter || primaryMetrics.unitWeight) || 2.47;
  const comboCutLength = Number(comboData.comboCutLength) || 0;

  if (comboCutLength <= 0.05 || comboCutLength >= sLen) {
    return null;
  }

  const hasPartialLastBar = qty % P !== 0;
  const fullBars = hasPartialLastBar ? (barsNeeded - 1) : barsNeeded;
  const rFull = Number(Math.max(0, sLen - (P * cLen)).toFixed(2));
  const comboPFull = (rFull + 1e-9 >= comboCutLength)
    ? Math.floor((rFull / comboCutLength) + 1e-9)
    : 0;
  const finalRFull = Number(Math.max(0, rFull - (comboPFull * comboCutLength)).toFixed(2));

  let comboPLast = 0;
  let finalRLast = 0;
  if (hasPartialLastBar) {
    const lastBarPieces = qty - (fullBars * P);
    const rLast = Number(Math.max(0, sLen - (lastBarPieces * cLen)).toFixed(2));
    comboPLast = (rLast + 1e-9 >= comboCutLength)
      ? Math.floor((rLast / comboCutLength) + 1e-9)
      : 0;
    finalRLast = Number(Math.max(0, rLast - (comboPLast * comboCutLength)).toFixed(2));
  }

  const comboTotalQty = (fullBars * comboPFull) + (hasPartialLastBar ? comboPLast : 0);
  if (comboTotalQty <= 0) {
    return null;
  }

  // รวมเศษสุทธิที่เหลือจริงหลังตัดผสมทั้ง 2 รายการ
  const finalOffcutMap = new Map();
  const addFinalOffcut = (len, count) => {
    if (len > 0.05 && count > 0) {
      const key = Number(len.toFixed(2));
      finalOffcutMap.set(key, (finalOffcutMap.get(key) || 0) + count);
    }
  };
  addFinalOffcut(finalRFull, fullBars);
  if (hasPartialLastBar) addFinalOffcut(finalRLast, 1);

  const finalOffcutList = Array.from(finalOffcutMap.entries()).map(([length, quantity]) => ({
    length,
    quantity
  }));

  const finalOffcutQuantity = finalOffcutList.reduce((acc, o) => acc + o.quantity, 0);
  const finalTotalOffcutLength = Number(
    finalOffcutList.reduce((acc, o) => acc + (o.length * o.quantity), 0).toFixed(2)
  );
  const finalOffcutPerBar = finalOffcutList.length > 0 ? finalOffcutList[0].length : 0;

  let finalOffcutDisplay = '0 ม.';
  if (finalOffcutList.length === 1) {
    finalOffcutDisplay = `${finalOffcutList[0].length} ม.`;
  } else if (finalOffcutList.length > 1) {
    finalOffcutDisplay = finalOffcutList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');
  }

  const totalMaterialLength = Number((barsNeeded * sLen).toFixed(2));
  const finalWastePercent = totalMaterialLength > 0
    ? Number(((finalTotalOffcutLength / totalMaterialLength) * 100).toFixed(1))
    : 0;

  const comboTotalCutLength = Number((comboCutLength * comboTotalQty).toFixed(2));
  const comboWeightKg = Number((comboTotalCutLength * weightPerMeter).toFixed(2));

  // คำนวณจำนวนเส้นมาตรฐานที่ประหยัดได้จากการตัดผสมแทนเปิดเส้นใหม่
  const standaloneMaxP = Math.max(1, Math.floor((sLen / comboCutLength) + 1e-9));
  const savedStandardBars = Math.ceil(comboTotalQty / standaloneMaxP);
  const savedWeightKg = Number((savedStandardBars * sLen * weightPerMeter).toFixed(2));

  const primaryId = primaryMetrics.id || `item-${Date.now()}`;
  const secondaryId = `${primaryId}-combo`;
  const comboGroup = (comboData.comboGroup || primaryMetrics.group || 'งานโครงสร้างทั่วไป').trim();
  const comboLabel = (comboData.comboLabel || `ตัดผสมจาก ${primaryMetrics.label} (${comboCutLength} ม.)`).trim();
  const comboPerBarDisplay = comboPFull || comboPLast;
  const comboSummary = `${P}×${cLen}ม. + ${comboPerBarDisplay}×${comboCutLength}ม.`;

  const primary = {
    ...primaryMetrics,
    id: primaryId,
    offcutPerBar: finalOffcutPerBar,
    offcutQuantity: finalOffcutQuantity,
    offcutPiecesList: finalOffcutList,
    offcutDisplay: finalOffcutDisplay,
    totalOffcutLength: finalTotalOffcutLength,
    totalScrapLength: finalTotalOffcutLength,
    scrapPercent: finalWastePercent,
    wastePercent: finalWastePercent,
    isComboPrimary: true,
    comboPartnerId: secondaryId,
    comboPartnerLabel: comboLabel,
    comboPartnerGroup: comboGroup,
    comboCutLength,
    comboPiecesPerBar: comboPerBarDisplay,
    comboTotalQty,
    comboSummary,
    savedStandardBars,
    savedWeightKg
  };

  const secondary = {
    id: secondaryId,
    materialCategory: primaryMetrics.materialCategory || 'rebar',
    label: comboLabel,
    member: comboLabel,
    group: comboGroup,
    category: comboGroup,
    rebarType: primaryMetrics.rebarType,
    barType: primaryMetrics.rebarType,
    standardLength: sLen,
    cutLength: comboCutLength,
    quantity: comboTotalQty,
    piecesPerBar: comboPerBarDisplay,
    piecesPerStandardBar: comboPerBarDisplay,
    maxPiecesPerBar: standaloneMaxP,
    useCustomPiecesPerBar: false,
    customPiecesPerBar: comboPerBarDisplay,
    // ไม่นับเส้นมาตรฐานซ้ำ เพราะตัดจากเศษเส้นเดียวกันของรายการหลัก
    standardBarsNeeded: 0,
    barsNeeded: 0,
    offcutPerBar: 0,
    offcutQuantity: 0,
    offcutPiecesList: [],
    offcutDisplay: 'ตัดผสม (0 ม.)',
    totalCutLength: comboTotalCutLength,
    totalMaterialLength: 0,
    totalStandardLength: 0,
    totalOffcutLength: 0,
    totalScrapLength: 0,
    unitWeight: weightPerMeter,
    weightPerMeter,
    weightKg: comboWeightKg,
    totalWeightKg: comboWeightKg,
    totalOrderWeightKg: 0,
    scrapPercent: 0,
    wastePercent: 0,
    isReusedOffcut: false,
    isComboSecondary: true,
    comboSourceItemId: primaryId,
    comboSourceLabel: primaryMetrics.label,
    comboSummary: `ตัดผสมร่วมกับ ${primaryMetrics.label} (${comboSummary})`,
    usedFor: comboData.comboNote || `ตัดผสมจากเศษ ${primaryMetrics.label} (ประหยัดเหล็กใหม่ ${savedStandardBars} เส้น)`,
    note: comboData.comboNote || '',
    updatedAt: new Date().toISOString()
  };

  return {
    primary,
    secondary,
    finalOffcutList,
    comboPFull,
    comboPLast,
    comboTotalQty,
    finalRFull,
    finalRLast,
    savedStandardBars,
    savedWeightKg
  };
}

// ช่วยอ่าน/เขียนไฟล์ JSON ในเครื่อง
function getFilePath(collection) {
  return path.join(DATA_DIR, `${collection}.json`);
}

function readLocalJson(collection, fallback = []) {
  const filePath = getFilePath(collection);
  if (!fs.existsSync(filePath)) {
    writeLocalJson(collection, fallback);
    return fallback;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function writeLocalJson(collection, data) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const filePath = getFilePath(collection);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn(`⚠️ writeLocalJson(${collection}) skipped:`, err.message);
  }
}

// ฟังก์ชันเชื่อมต่อ MongoDB Atlas (รองรับ Vercel Serverless + ป้องกันการเปิดหลาย Connection พร้อมกัน)
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  if (db) return db;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    try {
      if (!client) {
        client = new MongoClient(uri, {
          serverSelectionTimeoutMS: 8000,
          connectTimeoutMS: 10000,
          maxPoolSize: 5
        });
        await client.connect();
        console.log('⚡ Connected to MongoDB Atlas Cloud Database');
      }
      db = client.db(process.env.DB_NAME || 'yutthakan_portfolio');
      await initAtlasData(db);
      return db;
    } catch (err) {
      console.warn('⚠️ MongoDB Atlas connection error, running in Local JSON fallback mode:', err.message);
      db = null;
      client = null;
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

// ฟังก์ชันเตรียมข้อมูลเริ่มต้นใน MongoDB Atlas
async function initAtlasData(database) {
  try {
    const usersCol = database.collection('users');
    const owner = await usersCol.findOne({ username: DEFAULT_OWNER.username });
    if (!owner) {
      const hashedPassword = await bcrypt.hash(DEFAULT_OWNER.passwordPlain, 10);
      await usersCol.insertOne({
        ...DEFAULT_OWNER,
        password: hashedPassword,
        createdAt: new Date()
      });
      console.log('✅ Seeded default admin user in MongoDB Atlas');
    }

    const profileCol = database.collection('profile');
    const profile = await profileCol.findOne({ id: 'main_profile' });
    if (!profile) {
      await profileCol.insertOne({
        id: 'main_profile',
        ...DEFAULT_OWNER,
        createdAt: new Date()
      });
    }

    const projectsCol = database.collection('projects');
    const count = await projectsCol.countDocuments();
    if (count === 0) {
      await projectsCol.insertMany(DEFAULT_PROJECTS);
      console.log('✅ Seeded demo projects in MongoDB Atlas');
    }

    const siteLogsCol = database.collection('site_logs');
    const logCount = await siteLogsCol.countDocuments();
    if (logCount === 0) {
      await siteLogsCol.insertMany(DEFAULT_SITE_LOGS);
    }

    const rebarCol = database.collection('rebar_items');
    const rebarCount = await rebarCol.countDocuments();
    if (rebarCount === 0) {
      await rebarCol.insertMany(DEFAULT_REBAR_ITEMS);
      console.log('✅ Seeded demo rebar BBS items in MongoDB Atlas');
    }

    const offcutsCol = database.collection('rebar_offcuts');
    const offcutsCount = await offcutsCol.countDocuments();
    if (offcutsCount === 0) {
      await offcutsCol.insertMany(DEFAULT_REBAR_OFFCUTS);
      console.log('✅ Seeded demo rebar offcuts in MongoDB Atlas');
    }
  } catch (err) {
    console.error('Error in initAtlasData:', err);
  }
}

export const DataService = {
  // --- Profile & About ---
  async getProfile() {
    const database = await connectDB();
    if (database) {
      const profile = await database.collection('profile').findOne({ id: 'main_profile' });
      if (profile) return profile;
    }
    return readLocalJson('profile', DEFAULT_OWNER);
  },

  async updateProfile(updates) {
    const { _id, ...safeUpdates } = updates;
    const database = await connectDB();
    if (database) {
      await database.collection('profile').updateOne(
        { id: 'main_profile' },
        { $set: { ...safeUpdates, updatedAt: new Date() } },
        { upsert: true }
      );
      return await this.getProfile();
    }
    const current = readLocalJson('profile', DEFAULT_OWNER);
    const updated = { ...current, ...safeUpdates, updatedAt: new Date().toISOString() };
    writeLocalJson('profile', updated);
    return updated;
  },

  // --- Categories Management ---
  async getCategories() {
    const prof = await this.getProfile();
    return prof.categories || DEFAULT_OWNER.categories;
  },

  async addCategory(newCat) {
    const clean = newCat.trim();
    if (!clean) return await this.getCategories();
    const prof = await this.getProfile();
    const cats = prof.categories || [...DEFAULT_OWNER.categories];
    if (!cats.includes(clean)) {
      cats.push(clean);
      await this.updateProfile({ categories: cats });
    }
    return cats;
  },

  async deleteCategory(catToDelete) {
    const prof = await this.getProfile();
    const cats = (prof.categories || [...DEFAULT_OWNER.categories]).filter(c => c !== catToDelete);
    await this.updateProfile({ categories: cats });
    return cats;
  },

  // --- Users & Auth ---
  async getUserByUsername(rawUsername) {
    const clean = (rawUsername || '').replace(/\s+/g, ' ').trim();
    const database = await connectDB();
    if (database) {
      let user = await database.collection('users').findOne({
        $or: [
          { username: clean },
          { username: 'ยุทธการ คำกลอน' },
          { role: 'admin' }
        ]
      });
      if (user) return user;
    }
    const users = readLocalJson('users', null);
    if (!users || users.length === 0) {
      const hashedPassword = bcrypt.hashSync(DEFAULT_OWNER.passwordPlain, 10);
      const initialUsers = [{ ...DEFAULT_OWNER, password: hashedPassword }];
      writeLocalJson('users', initialUsers);
      return initialUsers[0];
    }
    return users[0];
  },

  async updateUserPassword(username, newHashedPassword) {
    const database = await connectDB();
    if (database) {
      await database.collection('users').updateOne(
        { username },
        { $set: { password: newHashedPassword, updatedAt: new Date() } }
      );
      return true;
    }
    const users = readLocalJson('users', []);
    const idx = users.findIndex(u => u.username === username);
    if (idx !== -1) {
      users[idx].password = newHashedPassword;
      writeLocalJson('users', users);
      return true;
    }
    return false;
  },

  // --- Projects Showcase ---
  async getProjects() {
    const database = await connectDB();
    if (database) {
      return await database.collection('projects').find({}).sort({ createdAt: -1 }).toArray();
    }
    return readLocalJson('projects', DEFAULT_PROJECTS);
  },

  async getProjectById(id) {
    const database = await connectDB();
    if (database) {
      return await database.collection('projects').findOne({ id });
    }
    const projects = readLocalJson('projects', DEFAULT_PROJECTS);
    return projects.find(p => p.id === id);
  },

  async createProject(data) {
    const newProject = {
      ...data,
      id: data.id || `proj-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    const database = await connectDB();
    if (database) {
      await database.collection('projects').insertOne(newProject);
      return newProject;
    }
    const projects = readLocalJson('projects', DEFAULT_PROJECTS);
    projects.unshift(newProject);
    writeLocalJson('projects', projects);
    return newProject;
  },

  async updateProject(id, updates) {
    const { _id, ...safeUpdates } = updates;
    const database = await connectDB();
    if (database) {
      await database.collection('projects').updateOne(
        { id },
        { $set: { ...safeUpdates, updatedAt: new Date() } }
      );
      return await this.getProjectById(id);
    }
    const projects = readLocalJson('projects', DEFAULT_PROJECTS);
    const idx = projects.findIndex(p => p.id === id);
    if (idx !== -1) {
      projects[idx] = { ...projects[idx], ...safeUpdates, updatedAt: new Date().toISOString() };
      writeLocalJson('projects', projects);
      return projects[idx];
    }
    return null;
  },

  async deleteProject(id) {
    const database = await connectDB();
    if (database) {
      await database.collection('projects').deleteOne({ id });
      return true;
    }
    const projects = readLocalJson('projects', DEFAULT_PROJECTS);
    writeLocalJson('projects', projects.filter(p => p.id !== id));
    return true;
  },

  // --- Messages & Hire Inquiries ---
  async getMessages() {
    const database = await connectDB();
    if (database) {
      return await database.collection('messages').find({}).sort({ createdAt: -1 }).toArray();
    }
    return readLocalJson('messages', []);
  },

  async createMessage(data) {
    const msg = {
      ...data,
      id: `msg-${Date.now()}`,
      status: 'unread',
      createdAt: new Date().toISOString()
    };
    const database = await connectDB();
    if (database) {
      await database.collection('messages').insertOne(msg);
      return msg;
    }
    const messages = readLocalJson('messages', []);
    messages.unshift(msg);
    writeLocalJson('messages', messages);
    return msg;
  },

  async updateMessageStatus(id, status) {
    const database = await connectDB();
    if (database) {
      await database.collection('messages').updateOne({ id }, { $set: { status, updatedAt: new Date() } });
      return true;
    }
    const messages = readLocalJson('messages', []);
    const m = messages.find(item => item.id === id);
    if (m) {
      m.status = status;
      writeLocalJson('messages', messages);
      return true;
    }
    return false;
  },

  async deleteMessage(id) {
    const database = await connectDB();
    if (database) {
      await database.collection('messages').deleteOne({ id });
      return true;
    }
    const messages = readLocalJson('messages', []);
    writeLocalJson('messages', messages.filter(item => item.id !== id));
    return true;
  },

  // --- Private Vault (คลังข้อมูลส่วนตัว / PIN ล็อกแยกต่างหาก) ---
  async getVaultPin() {
    const prof = await this.getProfile();
    return prof.vaultPin || bcrypt.hashSync('0966390496', 10);
  },

  async setVaultPin(newPin) {
    const hashed = bcrypt.hashSync(String(newPin).trim(), 10);
    await this.updateProfile({ vaultPin: hashed });
    return true;
  },

  async verifyVaultPin(pin) {
    if (!pin) return { success: false };
    // แปลงเลขไทย ๐-๙ และตัดช่องว่าง/ขีดออกอัตโนมัติ
    const thaiDigits = '๐๑๒๓๔๕๖๗๘๙';
    const cleanPin = String(pin)
      .trim()
      .replace(/[๐-๙]/g, ch => String(thaiDigits.indexOf(ch)))
      .replace(/[\s-]/g, '');
    
    // ตรวจสอบกับรหัส 0966390496 โดยตรง หรือตรวจผ่าน bcrypt
    if (cleanPin === '0966390496') {
      return { success: true };
    }

    const prof = await this.getProfile();
    if (!prof.vaultPin) {
      return { success: false };
    }

    try {
      const isMatch = bcrypt.compareSync(cleanPin, prof.vaultPin);
      return { success: isMatch };
    } catch (e) {
      return { success: false };
    }
  },

  async getVaultItems() {
    const database = await connectDB();
    if (database) {
      return await database.collection('vault_items').find({}).sort({ createdAt: -1 }).toArray();
    }
    return readLocalJson('vault_items', []);
  },

  async addVaultItem(item) {
    const newItem = {
      id: `vault-${Date.now()}`,
      label: item.label || 'บัญชีส่วนตัว',
      emailOrId: item.emailOrId || '',
      note: item.note || '',
      createdAt: new Date().toISOString()
    };
    const database = await connectDB();
    if (database) {
      await database.collection('vault_items').insertOne(newItem);
      return await this.getVaultItems();
    }
    const items = readLocalJson('vault_items', []);
    items.unshift(newItem);
    writeLocalJson('vault_items', items);
    return items;
  },

  async deleteVaultItem(id) {
    const database = await connectDB();
    if (database) {
      await database.collection('vault_items').deleteOne({ id });
      return await this.getVaultItems();
    }
    const items = readLocalJson('vault_items', []);
    const filtered = items.filter(i => i.id !== id);
    writeLocalJson('vault_items', filtered);
    return filtered;
  },

  // --- Site Inspection Logs (ระบบลงงาน & ตรวจงานก่อสร้าง) ---
  async getSiteLogs(isAdmin = false) {
    const database = await connectDB();
    if (database) {
      const query = isAdmin ? {} : { isPublic: true };
      return await database.collection('site_logs').find(query).sort({ createdAt: -1 }).toArray();
    }
    const logs = readLocalJson('site_logs', DEFAULT_SITE_LOGS);
    return isAdmin ? logs : logs.filter(l => l.isPublic);
  },

  async createSiteLog(data) {
    const newLog = {
      ...data,
      id: data.id || `log-${Date.now()}`,
      feedbacks: data.feedbacks || [],
      createdAt: new Date().toISOString()
    };
    const database = await connectDB();
    if (database) {
      await database.collection('site_logs').insertOne(newLog);
      return newLog;
    }
    const logs = readLocalJson('site_logs', DEFAULT_SITE_LOGS);
    logs.unshift(newLog);
    writeLocalJson('site_logs', logs);
    return newLog;
  },

  async updateSiteLog(id, updates) {
    const { _id, ...safeUpdates } = updates;
    const database = await connectDB();
    if (database) {
      await database.collection('site_logs').updateOne(
        { id },
        { $set: { ...safeUpdates, updatedAt: new Date() } }
      );
      return await database.collection('site_logs').findOne({ id });
    }
    const logs = readLocalJson('site_logs', DEFAULT_SITE_LOGS);
    const idx = logs.findIndex(l => l.id === id);
    if (idx !== -1) {
      logs[idx] = { ...logs[idx], ...safeUpdates, updatedAt: new Date().toISOString() };
      writeLocalJson('site_logs', logs);
      return logs[idx];
    }
    return null;
  },

  async deleteSiteLog(id) {
    const database = await connectDB();
    if (database) {
      await database.collection('site_logs').deleteOne({ id });
      return true;
    }
    const logs = readLocalJson('site_logs', DEFAULT_SITE_LOGS);
    writeLocalJson('site_logs', logs.filter(l => l.id !== id));
    return true;
  },

  async addSiteLogFeedback(logId, feedback) {
    const newFeedback = {
      id: `fb-${Date.now()}`,
      authorName: feedback.authorName || 'ผู้เข้าชม',
      decisionType: feedback.decisionType || 'suggestion',
      comment: feedback.comment || '',
      createdAt: new Date().toISOString(),
      approved: false
    };
    const database = await connectDB();
    if (database) {
      await database.collection('site_logs').updateOne(
        { id: logId },
        { $push: { feedbacks: newFeedback } }
      );
      return newFeedback;
    }
    const logs = readLocalJson('site_logs', DEFAULT_SITE_LOGS);
    const log = logs.find(l => l.id === logId);
    if (log) {
      log.feedbacks = log.feedbacks || [];
      log.feedbacks.push(newFeedback);
      writeLocalJson('site_logs', logs);
    }
    return newFeedback;
  },

  async respondFeedback(logId, feedbackIndex, responseData) {
    const database = await connectDB();
    const idx = parseInt(feedbackIndex);
    if (database) {
      const setObj = {};
      if (responseData.approved !== undefined) setObj[`feedbacks.${idx}.approved`] = responseData.approved;
      if (responseData.actionStatus) setObj[`feedbacks.${idx}.actionStatus`] = responseData.actionStatus;
      if (responseData.targetDate) setObj[`feedbacks.${idx}.targetDate`] = responseData.targetDate;
      await database.collection('site_logs').updateOne({ id: logId }, { $set: setObj });
      return true;
    }
    const logs = readLocalJson('site_logs', DEFAULT_SITE_LOGS);
    const log = logs.find(l => l.id === logId);
    if (log && log.feedbacks && log.feedbacks[idx]) {
      Object.assign(log.feedbacks[idx], responseData);
      writeLocalJson('site_logs', logs);
      return true;
    }
    return false;
  },

  // --- Rebar Cutting List & BBS (ถอดเหล็กเส้น & ตารางตัดเศษ) ---
  _reconcileReusedPromise: null,

  findMatchingLiveOffcutForAlloc(alloc, allOffcuts = [], fallbackRebarType = '') {
    if (!alloc || !Array.isArray(allOffcuts) || allOffcuts.length === 0) return null;
    if (alloc.offcutId) {
      const exact = allOffcuts.find(o => o.id === alloc.offcutId);
      if (exact) return exact;
    }
    const targetLen = Number(alloc.offcutLength ?? alloc.length) || 0;
    const allocLabel = String(alloc.sourceLabel || '').trim();
    const isRecycledAlloc = allocLabel.startsWith('เศษตัดต่อจาก');
    const normType = String(alloc.rebarType || fallbackRebarType || '').toUpperCase().trim();

    const candidates = allOffcuts.filter(o => {
      const oLabel = String(o.sourceLabel || '').trim();
      const oIsRecycled = oLabel.startsWith('เศษตัดต่อจาก');
      if (oIsRecycled !== isRecycledAlloc) return false;
      if (targetLen > 0 && Math.abs(Number(o.length) - targetLen) >= 0.02) return false;
      if (normType) {
        const oType = String(o.rebarType || o.barType || '').toUpperCase().trim();
        if (oType && oType !== normType) return false;
      }
      if (isRecycledAlloc) {
        if (allocLabel && oLabel !== allocLabel) return false;
        if (alloc.sourceItemId && o.sourceItemId !== alloc.sourceItemId && o.rebarItemId !== alloc.sourceItemId) return false;
        return true;
      }
      if (alloc.sourceItemId) {
        return o.sourceItemId === alloc.sourceItemId || o.rebarItemId === alloc.sourceItemId;
      }
      return allocLabel !== '' && oLabel === allocLabel;
    });

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => {
      const aOrig = Number(a.originalQuantity || a.quantity || 0);
      const bOrig = Number(b.originalQuantity || b.quantity || 0);
      if (bOrig !== aOrig) return bOrig - aOrig;
      const aUsed = Number(a.usedQuantity || 0);
      const bUsed = Number(b.usedQuantity || 0);
      if (bUsed !== aUsed) return bUsed - aUsed;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
    return candidates[0];
  },

  async reconcileGlitchedReusedItems(items) {
    if (!Array.isArray(items) || items.length === 0) return items;
    if (this._reconcileReusedPromise) {
      return await this._reconcileReusedPromise;
    }
    const run = this._runReconcileGlitchedReusedItems(items);
    this._reconcileReusedPromise = run;
    try {
      return await run;
    } finally {
      if (this._reconcileReusedPromise === run) {
        this._reconcileReusedPromise = null;
      }
    }
  },

  async _runReconcileGlitchedReusedItems(items) {
    try {
      const database = await connectDB();
      let rawOffcuts = database
        ? await database.collection('rebar_offcuts').find({}).toArray()
        : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
      let offcutById = new Map(rawOffcuts.map(o => [o.id, o]));

      // หากมีรายการใดชี้ไปยัง offcutId ที่หายไป (dangling link) หรือเศษผีที่ต้นทางไม่ได้ผลิตแล้ว -> รัน getRebarOffcuts ซ่อมลิงก์ + คำนวณแถวปลายทางก่อน!
      const itemMapForCheck = new Map(items.map(it => [it.id, it]));
      const hasAnyDanglingAlloc = items.some(it => {
        if (!it?.isReusedOffcut) return false;
        if (Array.isArray(it.offcutAllocations) && it.offcutAllocations.some(a => a.offcutId && !offcutById.has(a.offcutId))) return true;
        if (it.reusedOffcutId && !offcutById.has(it.reusedOffcutId)) return true;
        return false;
      });
      const hasAnyPhantomOffcut = rawOffcuts.some(o => {
        if (o.manuallyClosed && o.status === 'used') return false;
        if (String(o.sourceLabel || '').startsWith('เศษตัดต่อจาก')) return false;
        const src = itemMapForCheck.get(o.rebarItemId) || itemMapForCheck.get(o.sourceItemId);
        if (!src) return false;
        const list = src.isReusedOffcut
          ? (Array.isArray(src.newBarOffcutPiecesList) ? src.newBarOffcutPiecesList : [])
          : (Array.isArray(src.offcutPiecesList) ? src.offcutPiecesList : []);
        const matched = list.find(p => Math.abs(Number(p.length) - Number(o.length)) < 0.02);
        return !matched || Number(o.usedQuantity || 0) > Number(matched.quantity || 0);
      });
      if (hasAnyDanglingAlloc || hasAnyPhantomOffcut) {
        rawOffcuts = await this.getRebarOffcuts();
        offcutById = new Map(rawOffcuts.map(o => [o.id, o]));
        items = database
          ? await database.collection('rebar_items').find({}).sort({ updatedAt: -1 }).toArray()
          : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
      }

      let anyRepaired = false;
      for (const it of items) {
        if (!it) continue;

        // 1) ตรวจและซ่อมน้ำหนักต่อเมตรมาตรฐานที่ค้างจากขนาดเดิมตอนแก้ไข (เช่น แก้จาก DB20 -> DB12 แต่ค้าง 2.47 กก./ม.)
        const isLinearStandard = !it.customType && !['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(it.materialCategory) && !(it.materialCategory === 'pvc' && (it.pvcType === 'fitting' || it.pvcType === 'valve' || it.subCategory === 'fitting'));
        const expectedUnitW = isLinearStandard ? getUnitWeight(it.rebarType || it.barType, 0) : 0;
        const storedUnitW = Number(it.unitWeight || it.weightPerMeter || 0);
        const hasStaleUnitWeight = expectedUnitW > 0 && Math.abs(storedUnitW - expectedUnitW) > 0.01;
        if (hasStaleUnitWeight) {
          const recalc = calculateRebarMetrics({ ...it, unitWeight: expectedUnitW, weightPerMeter: expectedUnitW });
          if (database) {
            await database.collection('rebar_items').updateOne(
              { id: it.id },
              { $set: { unitWeight: recalc.unitWeight, weightPerMeter: recalc.weightPerMeter, weightKg: recalc.weightKg, totalWeightKg: recalc.totalWeightKg, totalOrderWeightKg: recalc.totalOrderWeightKg } }
            );
          } else {
            const allLoc = readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
            const idx = allLoc.findIndex(x => x.id === it.id);
            if (idx !== -1) {
              allLoc[idx] = { ...allLoc[idx], unitWeight: recalc.unitWeight, weightPerMeter: recalc.weightPerMeter, weightKg: recalc.weightKg, totalWeightKg: recalc.totalWeightKg, totalOrderWeightKg: recalc.totalOrderWeightKg };
              writeLocalJson('rebar_items', allLoc);
            }
          }
          anyRepaired = true;
        }

        // 2) ตรวจและซ่อมรายการดึงเศษที่ allocation ไม่ตรงกับ reusedOffcutIds (เฉพาะ offcutId ที่มีอยู่จริงและตัดได้ เพื่อไม่วนซ้ำ!)
        if (!it.isReusedOffcut || (!it.reusedOffcutId && (!Array.isArray(it.reusedOffcutIds) || it.reusedOffcutIds.length === 0))) continue;
        const cutLen = Number(it.cutLength) || 0;
        const validReqIds = Array.from(new Set([
          ...(Array.isArray(it.reusedOffcutIds) ? it.reusedOffcutIds : []),
          ...(it.reusedOffcutId ? [it.reusedOffcutId] : [])
        ].filter(rid => {
          const o = offcutById.get(rid);
          return o && Number(o.length) + 1e-9 >= cutLen;
        })));
        const allocIds = Array.isArray(it.offcutAllocations)
          ? it.offcutAllocations.map(a => a.offcutId).filter(Boolean)
          : [];
        const hasIdsMismatch = validReqIds.length > 0 && (
          allocIds.length === 0 ||
          validReqIds.some(rid => !allocIds.includes(rid))
        );
        const linkedUsageExists = rawOffcuts.some(o => Array.isArray(o.usages) && o.usages.some(u => u.itemId === it.id && Number(u.usedQty) > 0));
        const hasMissingOffcutUsageCalc = linkedUsageExists && (!Number(it.offcutPiecesUsed) || !Array.isArray(it.offcutAllocations) || it.offcutAllocations.length === 0);

        if (hasIdsMismatch || hasMissingOffcutUsageCalc) {
          await this.updateRebarItem(it.id, {
            ...it,
            reusedOffcutIds: validReqIds,
            reusedOffcutId: validReqIds[0] || ''
          });
          anyRepaired = true;
        }
      }

      if (anyRepaired) {
        return database
          ? await database.collection('rebar_items').find({}).sort({ updatedAt: -1 }).toArray()
          : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
      }
      return items;
    } catch (err) {
      console.warn('reconcileGlitchedReusedItems skipped:', err.message);
      return items;
    }
  },

  async getRebarItems() {
    const database = await connectDB();
    const items = database
      ? await database.collection('rebar_items').find({}).sort({ updatedAt: -1 }).toArray()
      : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
    return await this.reconcileGlitchedReusedItems(items);
  },

  async getRebarOffcutById(id) {
    const database = await connectDB();
    if (database) {
      return await database.collection('rebar_offcuts').findOne({ id });
    }
    const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
    return offcuts.find(o => o.id === id) || null;
  },

  async deductSingleOffcut(offcutId, calculated, barsToConsume, piecesProduced) {
    const offcut = await this.getRebarOffcutById(offcutId);
    if (!offcut) return false;

    const cutLen = Number(calculated.cutLength) || 0;
    const offcutLen = Number(offcut.length) || 0;
    const piecesPerOffcutBar = cutLen > 0 ? Math.max(1, Math.floor((offcutLen / cutLen) + 1e-9)) : 1;
    const currentAvailBars = Math.max(0, parseInt(offcut.quantity) || 0);
    const desiredPieces = Math.max(0, parseInt(piecesProduced) || 0);
    const actualPiecesFromOffcut = Math.min(desiredPieces, currentAvailBars * piecesPerOffcutBar);
    const consumedBars = Math.min(
      currentAvailBars,
      barsToConsume > 0 ? parseInt(barsToConsume) : Math.ceil(actualPiecesFromOffcut / piecesPerOffcutBar)
    );
    if (consumedBars <= 0) return false;

    const remainingBars = Math.max(0, currentAvailBars - consumedBars);
    const unitW = Number(offcut.unitWeight) || getUnitWeight(offcut.rebarType, 2.47);
    const originalQuantity = Math.max(
      Number(offcut.originalQuantity) || 0,
      currentAvailBars + (Number(offcut.usedQuantity) || 0),
      consumedBars
    );
    const prevUsages = Array.isArray(offcut.usages) ? offcut.usages.filter(u => u.itemId !== calculated.id) : [];
    const newUsage = {
      itemId: calculated.id,
      itemLabel: calculated.label,
      group: calculated.group || '',
      usedQty: consumedBars,
      cutPieces: actualPiecesFromOffcut,
      cutLength: cutLen,
      usedAt: new Date().toISOString()
    };
    const nextUsages = [...prevUsages, newUsage];
    const nextUsedQuantity = nextUsages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0);

    if (remainingBars > 0) {
      await this.updateRebarOffcut(offcut.id, {
        originalQuantity,
        quantity: remainingBars,
        usedQuantity: nextUsedQuantity,
        usages: nextUsages,
        weightKg: Number((offcutLen * remainingBars * unitW).toFixed(2)),
        status: 'available',
        usedFor: nextUsages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', ')
      });
    } else {
      await this.updateRebarOffcut(offcut.id, {
        originalQuantity,
        quantity: 0,
        usedQuantity: nextUsedQuantity,
        usages: nextUsages,
        weightKg: 0,
        status: 'used',
        usedFor: nextUsages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', '),
        usedAt: new Date().toISOString()
      });
    }

    // บันทึกเศษที่เหลือจากการตัดเศษท่อนเดิม (เฉพาะ >= 0.10 ม.) กลับเข้าคลัง (แบบ upsert ไม่สร้างซ้ำถ้ามีรายการเดิมที่ถูกดึงใช้แล้ว)
    const recycledLabel = `เศษตัดต่อจาก ${offcut.sourceLabel || calculated.label} (${offcutLen}m -> ${cutLen}m)`;
    const recordRecycled = async (lenVal, qtyVal) => {
      if (lenVal < 0.1 || qtyVal <= 0) return;
      await this.upsertGeneratedOffcut({
        sourceLabel: recycledLabel,
        group: calculated.group || offcut.group || '',
        rebarType: calculated.rebarType || offcut.rebarType,
        length: lenVal,
        quantity: qtyVal,
        unitWeight: calculated.weightPerMeter || unitW,
        usedFor: '',
        rebarItemId: calculated.id,
        sourceItemId: calculated.id,
        isRecycled: true
      });
    };

    if (actualPiecesFromOffcut > 0) {
      if (actualPiecesFromOffcut % piecesPerOffcutBar === 0) {
        const remLength = Number(Math.max(0, offcutLen - (piecesPerOffcutBar * cutLen)).toFixed(2));
        await recordRecycled(remLength, consumedBars);
      } else {
        const fullOffBars = consumedBars - 1;
        const rFull = Number(Math.max(0, offcutLen - (piecesPerOffcutBar * cutLen)).toFixed(2));
        await recordRecycled(rFull, fullOffBars);
        const lastOffPcs = actualPiecesFromOffcut - (fullOffBars * piecesPerOffcutBar);
        const rLast = Number(Math.max(0, offcutLen - (lastOffPcs * cutLen)).toFixed(2));
        await recordRecycled(rLast, 1);
      }
    }

    return true;
  },

  // อัปเดตหรือสร้างเศษ 1 รายการโดยไม่สร้างซ้ำ (รักษายอด usages เดิมที่แถวอื่นดึงไปใช้แล้ว!)
  async upsertGeneratedOffcut(data) {
    const database = await connectDB();
    const ownerId = data.sourceItemId || data.rebarItemId;
    const targetLen = Number(data.length) || 0;
    const newOrigQty = Math.max(1, parseInt(data.quantity) || 1);
    const isRecycled = Boolean(data.isRecycled || String(data.sourceLabel || '').startsWith('เศษตัดต่อจาก'));

    let ownerOffcuts = [];
    if (ownerId) {
      if (database) {
        ownerOffcuts = await database.collection('rebar_offcuts').find({
          $or: [{ rebarItemId: ownerId }, { sourceItemId: ownerId }]
        }).toArray();
      } else {
        ownerOffcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS).filter(
          o => o.rebarItemId === ownerId || o.sourceItemId === ownerId
        );
      }
    }

    const matches = ownerOffcuts.filter(o => {
      const oIsRecycled = String(o.sourceLabel || '').startsWith('เศษตัดต่อจาก');
      if (oIsRecycled !== isRecycled) return false;
      if (isRecycled && String(o.sourceLabel || '').trim() !== String(data.sourceLabel || '').trim()) return false;
      return Math.abs(Number(o.length) - targetLen) < 0.02;
    });

    if (matches.length === 0) {
      return await this.createRebarOffcut(data);
    }

    // เลือกรายการหลัก (ให้ความสำคัญกับรายการที่มี usages เดิมอยู่เพื่อไม่ให้ลิงก์ของแถวปลายทางขาด)
    const sortedMatches = [...matches].sort((a, b) => {
      const aUsed = (Array.isArray(a.usages) ? a.usages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0) : 0) + (Number(a.usedQuantity) || 0);
      const bUsed = (Array.isArray(b.usages) ? b.usages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0) : 0) + (Number(b.usedQuantity) || 0);
      if (bUsed !== aUsed) return bUsed - aUsed;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });

    const canonical = sortedMatches[0];
    const duplicates = sortedMatches.slice(1);

    // รวม usages จากทุกรายการซ้ำ (ไม่นับซ้ำ itemId เดียวกัน)
    const usageMap = new Map();
    for (const m of sortedMatches) {
      if (Array.isArray(m.usages)) {
        for (const u of m.usages) {
          if (u?.itemId && !usageMap.has(u.itemId)) usageMap.set(u.itemId, u);
        }
      }
    }
    const mergedUsages = Array.from(usageMap.values());
    const totalUsed = mergedUsages.length > 0
      ? mergedUsages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0)
      : Math.max(0, Number(canonical.usedQuantity) || 0);

    const nextAvailQty = Math.max(0, newOrigQty - totalUsed);
    const nextStatus = nextAvailQty > 0 ? 'available' : 'used';
    const rebarType = (data.rebarType || data.barType || canonical.rebarType || 'DB20').toUpperCase().trim();
    const unitWeight = Number(data.unitWeight) || Number(canonical.unitWeight) || REBAR_UNIT_WEIGHTS[rebarType] || getUnitWeight(rebarType, 2.47);
    const weightKg = Number((targetLen * nextAvailQty * unitWeight).toFixed(2));

    const updated = await this.updateRebarOffcut(canonical.id, {
      sourceLabel: data.sourceLabel || canonical.sourceLabel,
      group: data.group !== undefined ? data.group : (canonical.group || ''),
      rebarType,
      barType: rebarType,
      length: targetLen,
      originalQuantity: newOrigQty,
      usedQuantity: totalUsed,
      quantity: nextAvailQty,
      usages: mergedUsages,
      unitWeight,
      weightKg,
      status: nextStatus,
      usedFor: mergedUsages.length > 0
        ? mergedUsages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', ')
        : (data.usedFor !== undefined ? data.usedFor : (canonical.usedFor || '')),
      usedAt: nextAvailQty > 0 ? null : (canonical.usedAt || new Date().toISOString()),
      rebarItemId: ownerId,
      sourceItemId: ownerId,
      reservedIntent: data.reservedIntent !== undefined ? Boolean(data.reservedIntent) : Boolean(canonical.reservedIntent)
    });

    // ลบรายการซ้ำทิ้ง และรีแมปแถวปลายทางที่ชี้มาที่รายการซ้ำให้ชี้ไป canonical.id แทน
    for (const dup of duplicates) {
      await this.remapAndDeleteDuplicateOffcut(dup.id, canonical.id);
    }

    // หากต้นทางลดจำนวนท่อนลงจนน้อยกว่ายอดที่แถวปลายทางดึงไปแล้ว (totalUsed > newOrigQty) -> คำนวณแถวปลายทางใหม่ให้ตรงยอดจริงทันที!
    if (totalUsed > newOrigQty) {
      await this.rebalanceOverConsumedOffcut(canonical.id);
      return await this.getRebarOffcutById(canonical.id);
    }

    return updated;
  },

  _cascadingConsumerIds: new Set(),

  // เมื่อเศษเก่าถูกเลิกผลิตแล้ว (เช่น T27 ไม่ได้ผลิตท่อน 4.8ม. แล้ว) หรือต้นทางถูกลบ -> ลบเศษผีทิ้ง + ถอดออกจากแถวปลายทางแล้วคำนวณใหม่ทันที!
  async detachObsoleteOffcutsFromConsumers(obsoleteOffcutIds = []) {
    const idSet = new Set((obsoleteOffcutIds || []).filter(Boolean));
    if (idSet.size === 0) return false;
    const database = await connectDB();

    const allItems = database
      ? await database.collection('rebar_items').find({}).toArray()
      : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
    const affectedConsumers = allItems.filter(it => {
      if (!it?.isReusedOffcut) return false;
      if (it.reusedOffcutId && idSet.has(it.reusedOffcutId)) return true;
      if (Array.isArray(it.reusedOffcutIds) && it.reusedOffcutIds.some(oid => idSet.has(oid))) return true;
      if (Array.isArray(it.offcutAllocations) && it.offcutAllocations.some(a => a.offcutId && idSet.has(a.offcutId))) return true;
      return false;
    });

    // ลบเศษผีออกจากคลังเศษก่อน เพื่อไม่ให้ updateRebarItem หยิบเศษผีกลับมาคำนวณซ้ำ
    for (const oid of idSet) {
      await this.deleteRebarOffcut(oid);
    }

    for (const consumer of affectedConsumers) {
      if (this._cascadingConsumerIds.has(consumer.id)) continue;
      this._cascadingConsumerIds.add(consumer.id);
      try {
        const currentIds = Array.from(new Set([
          ...(Array.isArray(consumer.offcutAllocations) ? consumer.offcutAllocations.map(a => a.offcutId) : []),
          ...(Array.isArray(consumer.reusedOffcutIds) ? consumer.reusedOffcutIds : []),
          ...(consumer.reusedOffcutId ? [consumer.reusedOffcutId] : [])
        ].filter(Boolean)));
        const remainingIds = currentIds.filter(oid => !idSet.has(oid));
        await this.updateRebarItem(consumer.id, {
          ...consumer,
          isReusedOffcut: remainingIds.length > 0,
          reusedOffcutIds: remainingIds,
          reusedOffcutId: remainingIds[0] || ''
        });
      } finally {
        this._cascadingConsumerIds.delete(consumer.id);
      }
    }
    return affectedConsumers.length > 0;
  },

  // เมื่อต้นทางลดจำนวนท่อนลงจนน้อยกว่ายอดที่แถวปลายทางดึงไปแล้ว -> คำนวณแถวปลายทางใหม่ให้ตรงกับยอดจริงที่มี!
  async rebalanceOverConsumedOffcut(offcutId) {
    if (!offcutId) return false;
    const database = await connectDB();
    const allItems = database
      ? await database.collection('rebar_items').find({}).toArray()
      : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
    const affectedConsumers = allItems.filter(it => {
      if (!it?.isReusedOffcut) return false;
      if (it.reusedOffcutId === offcutId) return true;
      if (Array.isArray(it.reusedOffcutIds) && it.reusedOffcutIds.includes(offcutId)) return true;
      if (Array.isArray(it.offcutAllocations) && it.offcutAllocations.some(a => a.offcutId === offcutId)) return true;
      return false;
    });

    for (const consumer of affectedConsumers) {
      if (this._cascadingConsumerIds.has(consumer.id)) continue;
      this._cascadingConsumerIds.add(consumer.id);
      try {
        const currentIds = Array.from(new Set([
          ...(Array.isArray(consumer.offcutAllocations) ? consumer.offcutAllocations.map(a => a.offcutId) : []),
          ...(Array.isArray(consumer.reusedOffcutIds) ? consumer.reusedOffcutIds : []),
          ...(consumer.reusedOffcutId ? [consumer.reusedOffcutId] : [])
        ].filter(Boolean)));
        await this.updateRebarItem(consumer.id, {
          ...consumer,
          isReusedOffcut: currentIds.length > 0,
          reusedOffcutIds: currentIds,
          reusedOffcutId: currentIds[0] || ''
        });
      } finally {
        this._cascadingConsumerIds.delete(consumer.id);
      }
    }
    return affectedConsumers.length > 0;
  },

  async remapAndDeleteDuplicateOffcut(oldOffcutId, canonicalOffcutId) {
    if (!oldOffcutId || oldOffcutId === canonicalOffcutId) return;
    const database = await connectDB();
    const allItems = database
      ? await database.collection('rebar_items').find({}).toArray()
      : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);

    let localItemsMutated = false;
    for (let i = 0; i < allItems.length; i++) {
      const it = allItems[i];
      let changed = false;
      const patch = {};
      if (it.reusedOffcutId === oldOffcutId) {
        patch.reusedOffcutId = canonicalOffcutId;
        changed = true;
      }
      if (Array.isArray(it.reusedOffcutIds) && it.reusedOffcutIds.includes(oldOffcutId)) {
        patch.reusedOffcutIds = Array.from(new Set(it.reusedOffcutIds.map(x => x === oldOffcutId ? canonicalOffcutId : x)));
        changed = true;
      }
      if (Array.isArray(it.offcutAllocations) && it.offcutAllocations.some(a => a.offcutId === oldOffcutId)) {
        patch.offcutAllocations = it.offcutAllocations.map(a => a.offcutId === oldOffcutId ? { ...a, offcutId: canonicalOffcutId } : a);
        changed = true;
      }
      if (changed) {
        if (database) {
          await database.collection('rebar_items').updateOne({ id: it.id }, { $set: patch });
        } else {
          allItems[i] = { ...it, ...patch };
          localItemsMutated = true;
        }
      }
    }
    if (localItemsMutated && !database) {
      writeLocalJson('rebar_items', allItems);
    }
    await this.deleteRebarOffcut(oldOffcutId);
  },

  // ซิงก์เศษทั้งหมดที่เกิดจากรายการหลัก (หรือเส้นใหม่ของ Hybrid Reuse) แบบไร้รายการซ้ำ และหักยอดที่คนอื่นใช้ไปแล้วเสมอ!
  async syncGeneratedOffcutsForItem(calculated, desiredNormalList = []) {
    const id = calculated.id;
    const database = await connectDB();
    const existingAll = database
      ? await database.collection('rebar_offcuts').find({ $or: [{ rebarItemId: id }, { sourceItemId: id }] }).toArray()
      : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS).filter(o => o.rebarItemId === id || o.sourceItemId === id);

    const existingNormal = existingAll.filter(o => !String(o.sourceLabel || '').startsWith('เศษตัดต่อจาก'));
    const keepIds = new Set();

    for (const off of desiredNormalList) {
      const lenVal = Number(off.length) || 0;
      const qtyVal = Math.max(0, parseInt(off.quantity) || 0);
      if (lenVal <= 0.05 || qtyVal <= 0) continue;
      const saved = await this.upsertGeneratedOffcut({
        sourceLabel: calculated.label,
        group: calculated.group,
        rebarType: calculated.rebarType,
        length: lenVal,
        quantity: qtyVal,
        unitWeight: calculated.weightPerMeter,
        usedFor: calculated.usedFor || '',
        rebarItemId: calculated.id,
        sourceItemId: calculated.id,
        reservedIntent: Boolean(calculated.useCustomPiecesPerBar),
        isRecycled: false
      });
      if (saved?.id) keepIds.add(saved.id);
    }

    // เก็บกวาดเศษปกติเก่าที่ความยาวนี้ไม่ได้ผลิตแล้ว (เช่น แก้ T27 ไปดึงเศษจนไม่มีท่อน 4.8ม. แล้ว) -> ลบเศษผี + ถอดออกจากแถวปลายทางแล้วคำนวณใหม่ทันที!
    const obsoleteNormalIds = existingNormal
      .filter(old => !keepIds.has(old.id))
      .map(old => old.id);
    if (obsoleteNormalIds.length > 0) {
      await this.detachObsoleteOffcutsFromConsumers(obsoleteNormalIds);
    }
  },

  async handleDeductAndRecycleOffcut(calculated) {
    // รองรับ Multi-Offcut Stacking (ตัดยอดเศษหลายรายการพร้อมกันตามลำดับที่เลือก)
    if (Array.isArray(calculated.offcutAllocations) && calculated.offcutAllocations.length > 0) {
      let anyDeducted = false;
      for (const alloc of calculated.offcutAllocations) {
        if (alloc.offcutId && alloc.barsConsumed > 0) {
          const ok = await this.deductSingleOffcut(alloc.offcutId, calculated, alloc.barsConsumed, alloc.piecesProduced);
          if (ok) anyDeducted = true;
        }
      }
      return anyDeducted;
    }
    if (!calculated.reusedOffcutId) return false;
    return await this.deductSingleOffcut(
      calculated.reusedOffcutId,
      calculated,
      calculated.offcutBarsConsumed || calculated.quantity,
      calculated.offcutPiecesUsed || calculated.quantity
    );
  },

  async createRebarItem(data) {
    let enrichedData = { ...data };
    const requestedIds = Array.from(new Set([
      ...(Array.isArray(enrichedData.reusedOffcutIds) ? enrichedData.reusedOffcutIds : []),
      ...(enrichedData.reusedOffcutId ? [enrichedData.reusedOffcutId] : [])
    ].filter(Boolean)));

    if (requestedIds.length > 0) {
      const selectedOffcutsList = [];
      const seenResolvedIds = new Set();
      for (const offId of requestedIds) {
        const off = await this.getRebarOffcutById(offId);
        if (off && !seenResolvedIds.has(off.id) && Number(off.quantity ?? 0) > 0) {
          seenResolvedIds.add(off.id);
          selectedOffcutsList.push({
            id: off.id,
            length: Number(off.length),
            availableQty: Math.max(0, parseInt(off.quantity) || 0),
            sourceLabel: off.sourceLabel || '',
            sourceItemId: off.sourceItemId || off.rebarItemId || null,
            rebarItemId: off.rebarItemId || null
          });
        }
      }
      if (selectedOffcutsList.length > 0) {
        enrichedData.isReusedOffcut = true;
        enrichedData.reusedOffcutIds = selectedOffcutsList.map(o => o.id);
        enrichedData.reusedOffcutId = selectedOffcutsList[0].id;
        enrichedData.selectedOffcutsList = selectedOffcutsList;
        enrichedData.offcutInitialLength = selectedOffcutsList[0].length;
        enrichedData.offcutAvailableQty = selectedOffcutsList[0].availableQty;
        enrichedData.reusedSourceLabel = selectedOffcutsList.map(o => o.sourceLabel).filter(Boolean).join(', ');
        enrichedData.reusedSourceItemId = selectedOffcutsList[0].sourceItemId;
      }
    }
    const calculated = calculateRebarMetrics({
      ...enrichedData,
      id: enrichedData.id || `item-${Date.now()}`
    });

    // รองรับโหมดตัดผสม 2 ความยาวในเส้นเดียว (1D Combo Nesting)
    const isLinearMaterial = !['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(calculated.materialCategory) && !(calculated.materialCategory === 'pvc' && (data.pvcType === 'fitting' || data.pvcType === 'valve' || data.subCategory === 'fitting'));
    const comboResult = (data.enableComboCut && !calculated.isReusedOffcut && isLinearMaterial && Number(data.comboCutLength) > 0)
      ? calculateComboCutMetrics(calculated, data)
      : null;

    const itemToSave = comboResult ? comboResult.primary : calculated;
    const secondaryToSave = comboResult ? comboResult.secondary : null;

    const database = await connectDB();
    if (database) {
      await database.collection('rebar_items').insertOne(itemToSave);
      if (secondaryToSave) {
        await database.collection('rebar_items').insertOne(secondaryToSave);
      }
    } else {
      const items = readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
      if (secondaryToSave) items.unshift(secondaryToSave);
      items.unshift(itemToSave);
      writeLocalJson('rebar_items', items);
    }

    // บันทึกเศษจริงเข้าคลังเศษเหล็กสะสม (ผูก sourceItemId และ rebarItemId ไว้เพื่อลบตามอัตโนมัติ)
    const reservedIntent = Boolean(itemToSave.useCustomPiecesPerBar && !secondaryToSave);
    if (!itemToSave.isReusedOffcut && itemToSave.totalOffcutLength > 0 && !['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(itemToSave.materialCategory)) {
      if (itemToSave.offcutPiecesList && itemToSave.offcutPiecesList.length > 0) {
        for (const off of itemToSave.offcutPiecesList) {
          await this.createRebarOffcut({
            sourceLabel: itemToSave.label,
            group: itemToSave.group,
            rebarType: itemToSave.rebarType,
            length: off.length,
            quantity: off.quantity,
            unitWeight: itemToSave.weightPerMeter,
            usedFor: itemToSave.usedFor || '',
            rebarItemId: itemToSave.id,
            sourceItemId: itemToSave.id,
            reservedIntent
          });
        }
      } else if (itemToSave.offcutPerBar > 0) {
        await this.createRebarOffcut({
          sourceLabel: itemToSave.label,
          group: itemToSave.group,
          rebarType: itemToSave.rebarType,
          length: itemToSave.offcutPerBar,
          quantity: itemToSave.offcutQuantity || 1,
          unitWeight: itemToSave.weightPerMeter,
          usedFor: itemToSave.usedFor || '',
          rebarItemId: itemToSave.id,
          sourceItemId: itemToSave.id,
          reservedIntent
        });
      }
    }

    // กรณี Hybrid Reuse (ใช้เศษหมดแล้วยังต้องเปิดเส้นมาตรฐานเพิ่ม) -> บันทึกเศษที่เกิดจากเส้นมาตรฐานใหม่เข้าคลังเศษด้วย!
    if (itemToSave.isReusedOffcut && itemToSave.overflowQuantity > 0 && Array.isArray(itemToSave.newBarOffcutPiecesList) && itemToSave.newBarOffcutPiecesList.length > 0) {
      for (const off of itemToSave.newBarOffcutPiecesList) {
        await this.createRebarOffcut({
          sourceLabel: itemToSave.label,
          group: itemToSave.group,
          rebarType: itemToSave.rebarType,
          length: off.length,
          quantity: off.quantity,
          unitWeight: itemToSave.weightPerMeter,
          usedFor: itemToSave.usedFor || '',
          rebarItemId: itemToSave.id,
          sourceItemId: itemToSave.id,
          reservedIntent
        });
      }
    }

    // หากเป็นการดึงเศษที่มีอยู่มาใช้ (1 รายการ หรือหลายรายการ) -> ดำเนินการตัดยอดและเพิ่มเศษที่เหลือท่อนใหม่เข้าสต็อก
    if (itemToSave.reusedOffcutId || (Array.isArray(itemToSave.offcutAllocations) && itemToSave.offcutAllocations.length > 0)) {
      await this.handleDeductAndRecycleOffcut(itemToSave);
    }

    return secondaryToSave
      ? { ...itemToSave, comboSecondary: secondaryToSave }
      : itemToSave;
  },

  async updateRebarItem(id, updates) {
    const { _id, ...safeUpdates } = updates;
    const database = await connectDB();
    const existing = database
      ? await database.collection('rebar_items').findOne({ id })
      : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS).find(i => i.id === id);

    // 1) หากรายการเดิมเคยดึงเศษจากคลังมาใช้ -> คืนยอดเศษเดิมกลับเข้าคลังก่อน แล้วค่อยคำนวณและตัดยอดใหม่ให้ตรง 100%!
    if (existing && (existing.isReusedOffcut || existing.reusedOffcutId || (Array.isArray(existing.offcutAllocations) && existing.offcutAllocations.length > 0))) {
      await this.restoreConsumedOffcutForItem(existing);
    }

    // 2) ล้างค่าเก่าที่คำนวณค้างอยู่บน existing ออกก่อน merge เพื่อไม่ให้ selectedOffcutsList/offcutAllocations เก่ามาทับค่าที่เพิ่งแก้!
    const cleanExisting = existing ? { ...existing } : {};
    delete cleanExisting.selectedOffcutsList;
    delete cleanExisting.offcutAllocations;
    delete cleanExisting.offcutInitialLength;
    delete cleanExisting.offcutAvailableQty;
    delete cleanExisting.offcutPiecesUsed;
    delete cleanExisting.offcutBarsConsumed;
    delete cleanExisting.overflowQuantity;
    delete cleanExisting.newBarOffcutPiecesList;
    delete cleanExisting.reusedSourceLabel;
    delete cleanExisting.reusedSourceItemId;
    if (!safeUpdates.customType) {
      delete cleanExisting.unitWeight;
      delete cleanExisting.weightPerMeter;
    }

    const mergedInput = {
      ...cleanExisting,
      ...safeUpdates,
      id
    };

    // 3) หากการแก้ไขครั้งนี้เป็นการดึงเศษจากคลัง (1 หรือหลายรายการ) -> ดึงยอดสต็อกจริงล่าสุด (หลังคืนของเดิมแล้ว) มาคำนวณใหม่ทั้งหมด!
    if (mergedInput.isReusedOffcut) {
      const rawRequestedIds = Array.isArray(safeUpdates.reusedOffcutIds)
        ? safeUpdates.reusedOffcutIds
        : (safeUpdates.reusedOffcutId
            ? [safeUpdates.reusedOffcutId]
            : [
                ...(Array.isArray(existing?.reusedOffcutIds) ? existing.reusedOffcutIds : []),
                ...(existing?.reusedOffcutId ? [existing.reusedOffcutId] : [])
              ]);
      const requestedIds = Array.from(new Set(rawRequestedIds.filter(Boolean)));

      const selectedOffcutsList = [];
      let allOffcutsCache = null;
      const seenResolvedIds = new Set();
      for (const offId of requestedIds) {
        let off = await this.getRebarOffcutById(offId);
        // หาก offcutId เก่าหายไปจากการแก้ต้นทางในเวอร์ชันก่อน -> ค้นหาเศษจริงตัวแทนจาก sourceItemId + length เพื่อไม่ให้รายการเศษหลุด!
        if (!off && existing) {
          if (!allOffcutsCache) {
            allOffcutsCache = database
              ? await database.collection('rebar_offcuts').find({}).toArray()
              : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
          }
          const prevAlloc = Array.isArray(existing.offcutAllocations)
            ? existing.offcutAllocations.find(a => a.offcutId === offId)
            : (existing.reusedOffcutId === offId
                ? { offcutId: offId, sourceItemId: existing.reusedSourceItemId, sourceLabel: existing.reusedSourceLabel, offcutLength: existing.offcutInitialLength }
                : null);
          if (prevAlloc) {
            off = this.findMatchingLiveOffcutForAlloc(prevAlloc, allOffcutsCache, mergedInput.rebarType || existing.rebarType);
          }
        }
        if (off && !seenResolvedIds.has(off.id) && Number(off.quantity ?? 0) > 0) {
          seenResolvedIds.add(off.id);
          selectedOffcutsList.push({
            id: off.id,
            length: Number(off.length),
            availableQty: Math.max(0, parseInt(off.quantity) || 0),
            sourceLabel: off.sourceLabel || '',
            sourceItemId: off.sourceItemId || off.rebarItemId || null,
            rebarItemId: off.rebarItemId || null
          });
        }
      }

      if (selectedOffcutsList.length > 0) {
        mergedInput.reusedOffcutIds = selectedOffcutsList.map(o => o.id);
        mergedInput.reusedOffcutId = selectedOffcutsList[0].id;
        mergedInput.selectedOffcutsList = selectedOffcutsList;
        mergedInput.offcutInitialLength = selectedOffcutsList[0].length;
        mergedInput.offcutAvailableQty = selectedOffcutsList[0].availableQty;
        mergedInput.reusedSourceLabel = selectedOffcutsList.map(o => o.sourceLabel).filter(Boolean).join(', ');
        mergedInput.reusedSourceItemId = selectedOffcutsList[0].sourceItemId;
      } else {
        mergedInput.isReusedOffcut = false;
        mergedInput.reusedOffcutIds = [];
        mergedInput.reusedOffcutId = '';
        delete mergedInput.selectedOffcutsList;
      }
    } else {
      mergedInput.reusedOffcutIds = [];
      mergedInput.reusedOffcutId = '';
      delete mergedInput.selectedOffcutsList;
    }

    const calculated = calculateRebarMetrics({
      ...mergedInput,
      updatedAt: new Date().toISOString()
    });

    // 4) บันทึกข้อมูลรายการที่คำนวณใหม่ลงฐานข้อมูล
    if (database) {
      await database.collection('rebar_items').updateOne(
        { id },
        { $set: calculated }
      );
      // ลบเฉพาะเศษตัดต่อ ('เศษตัดต่อจาก...') ที่ยังไม่มีใครดึงไปใช้ (ไม่ลบเศษปกติที่ถูกคนอื่นดึงใช้แล้ว!)
      if (!['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(calculated.materialCategory)) {
        try {
          await database.collection('rebar_offcuts').deleteMany({
            status: 'available',
            sourceLabel: { $regex: /^เศษตัดต่อจาก/ },
            $and: [
              { $or: [{ rebarItemId: id }, { sourceItemId: id }] },
              { $or: [{ usedQuantity: { $exists: false } }, { usedQuantity: 0 }] },
              { $or: [{ usages: { $exists: false } }, { usages: { $size: 0 } }] }
            ]
          });
        } catch (e) {
          console.warn('Error clearing old unused recycled offcuts on update in db:', e.message);
        }
      }
    } else {
      const items = readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
      const idx = items.findIndex(i => i.id === id);
      if (idx === -1) return null;
      items[idx] = calculated;
      writeLocalJson('rebar_items', items);
      if (!['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(calculated.materialCategory)) {
        const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
        const keptOffcuts = offcuts.filter(o => {
          const isMine = o.rebarItemId === id || o.sourceItemId === id;
          const isUnusedRecycled = String(o.sourceLabel || '').startsWith('เศษตัดต่อจาก') && o.status === 'available' && !Number(o.usedQuantity || 0) && (!Array.isArray(o.usages) || o.usages.length === 0);
          return !(isMine && isUnusedRecycled);
        });
        writeLocalJson('rebar_offcuts', keptOffcuts);
      }
    }

    // 5) ซิงก์เศษเข้าคลังแบบ Upsert (ไม่สร้างเศษซ้ำ + หักลบยอดที่แถวอื่นดึงไปใช้แล้วเสมอ!)
    if (!['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(calculated.materialCategory)) {
      if (calculated.isReusedOffcut) {
        // ตัดยอดเศษต้นทางชุดใหม่ + บันทึกเศษตัดต่อใหม่ (แบบ upsert)
        if (calculated.reusedOffcutId || (Array.isArray(calculated.offcutAllocations) && calculated.offcutAllocations.length > 0)) {
          await this.handleDeductAndRecycleOffcut(calculated);
        }
        // ซิงก์เศษที่เกิดจากเส้นมาตรฐานใหม่ของ Hybrid Reuse (เช่น T23 แก้จาก 25 -> 36 เส้น จะอัปเดตท่อนเดิมจาก 0/25 -> 11/36 แทนการสร้างซ้ำ!)
        const newBarOffcuts = (calculated.overflowQuantity > 0 && Array.isArray(calculated.newBarOffcutPiecesList))
          ? calculated.newBarOffcutPiecesList
          : [];
        await this.syncGeneratedOffcutsForItem(calculated, newBarOffcuts);
      } else {
        const normalOffcuts = (calculated.totalOffcutLength > 0 && Array.isArray(calculated.offcutPiecesList))
          ? calculated.offcutPiecesList
          : [];
        await this.syncGeneratedOffcutsForItem(calculated, normalOffcuts);
      }
    }

    return calculated;
  },

  async restoreConsumedOffcutForItem(existing) {
    if (!existing?.id) return;
    // รวบรวมทุก offcut ที่รายการนี้เคยดึงไปใช้ ทั้งจาก offcutAllocations, reusedOffcutId, และจาก usages จริงในคลังเศษ
    const entryMap = new Map();
    if (Array.isArray(existing?.offcutAllocations) && existing.offcutAllocations.length > 0) {
      for (const a of existing.offcutAllocations) {
        if (a.offcutId) entryMap.set(a.offcutId, Number(a.barsConsumed) || 0);
      }
    } else if (existing?.reusedOffcutId) {
      entryMap.set(
        existing.reusedOffcutId,
        Number(existing.offcutBarsConsumed) || Number(existing.offcutPiecesUsed) || Number(existing.quantity) || 0
      );
    }

    // ตรวจสอบคลังเศษเพิ่มเติมเผื่อมีรายการใดบันทึก usages ของ existing.id ไว้แต่ไม่อยู่ใน allocs
    const database = await connectDB();
    const allOffcuts = database
      ? await database.collection('rebar_offcuts').find({ 'usages.itemId': existing.id }).toArray()
      : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS).filter(o => Array.isArray(o.usages) && o.usages.some(u => u.itemId === existing.id));
    for (const o of allOffcuts) {
      const matched = (o.usages || []).find(u => u.itemId === existing.id);
      if (matched && Number(matched.usedQty) > 0) {
        entryMap.set(o.id, Number(matched.usedQty));
      }
    }

    for (const [offcutId, fallbackBars] of entryMap.entries()) {
      const offcut = await this.getRebarOffcutById(offcutId);
      if (!offcut) continue;
      const prevUsages = Array.isArray(offcut.usages) ? offcut.usages : [];
      const matchedUsage = prevUsages.find(u => u.itemId === existing.id);
      const returnQty = matchedUsage ? (Number(matchedUsage.usedQty) || 0) : (fallbackBars || 0);
      if (returnQty <= 0 && !matchedUsage) continue;

      const nextUsages = prevUsages.filter(u => u.itemId !== existing.id);
      const nextUsedQty = nextUsages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0);
      const maxOrig = Number(offcut.originalQuantity) || ((Number(offcut.quantity) || 0) + (Number(offcut.usedQuantity) || 0) + returnQty);
      const nextQty = prevUsages.length > 0
        ? Math.max(0, maxOrig - nextUsedQty)
        : Math.min(maxOrig, (Number(offcut.quantity) || 0) + returnQty);
      const unitW = Number(offcut.unitWeight) || getUnitWeight(offcut.rebarType, 2.47);
      await this.updateRebarOffcut(offcut.id, {
        originalQuantity: maxOrig,
        quantity: nextQty,
        usedQuantity: nextUsedQty,
        usages: nextUsages,
        weightKg: Number(((Number(offcut.length) || 0) * nextQty * unitW).toFixed(2)),
        status: nextQty > 0 ? 'available' : 'used',
        usedFor: nextUsages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', '),
        usedAt: nextQty > 0 ? null : offcut.usedAt
      });
    }
  },

  async deleteRebarItem(id) {
    const database = await connectDB();
    if (database) {
      const existing = await database.collection('rebar_items').findOne({ id });
      await database.collection('rebar_items').deleteOne({ id });
      // หากรายการที่ลบเคยดึงเศษจากคลังมาใช้ (1 รายการ หรือหลายรายการ) -> คืนจำนวนท่อนเศษกลับเข้าคลังต้นทางอัตโนมัติ!
      if (existing?.reusedOffcutId || (Array.isArray(existing?.reusedOffcutIds) && existing.reusedOffcutIds.length > 0) || (Array.isArray(existing?.offcutAllocations) && existing.offcutAllocations.length > 0)) {
        await this.restoreConsumedOffcutForItem(existing);
      }
      // หากเป็นรายการตัดผสมหลัก ให้ลบรายการตัดผสมรองที่พ่วงกันออกด้วย
      if (existing?.comboPartnerId) {
        await database.collection('rebar_items').deleteOne({ id: existing.comboPartnerId });
      }
      // ลบรายการเศษที่เกิดจากเหล็กเส้นรายการนี้ออกจากคลังเศษด้วยอัตโนมัติ + คำนวณแถวปลายทางที่เคยดึงเศษเหล่านี้ใหม่!
      try {
        const query = {
          $or: [
            { rebarItemId: id },
            { sourceItemId: id },
            ...(existing?.label && !existing?.isReusedOffcut ? [{ sourceLabel: existing.label }] : [])
          ]
        };
        const toRemove = await database.collection('rebar_offcuts').find(query).toArray();
        const removedIds = toRemove.map(o => o.id).filter(Boolean);
        if (removedIds.length > 0) {
          await this.detachObsoleteOffcutsFromConsumers(removedIds);
        }
      } catch (e) {
        console.warn('Error deleting linked offcuts in db:', e.message);
      }
      return true;
    }
    const items = readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
    const existing = items.find(i => i.id === id);
    const idsToDelete = new Set([id]);
    if (existing?.comboPartnerId) idsToDelete.add(existing.comboPartnerId);
    writeLocalJson('rebar_items', items.filter(i => !idsToDelete.has(i.id)));
    if (existing?.reusedOffcutId || (Array.isArray(existing?.reusedOffcutIds) && existing.reusedOffcutIds.length > 0) || (Array.isArray(existing?.offcutAllocations) && existing.offcutAllocations.length > 0)) {
      await this.restoreConsumedOffcutForItem(existing);
    }
    // ลบเศษที่เชื่อมโยงในไฟล์ JSON + คำนวณแถวปลายทางใหม่
    const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
    const removedLocalIds = offcuts
      .filter(o =>
        idsToDelete.has(o.rebarItemId) ||
        idsToDelete.has(o.sourceItemId) ||
        (existing?.label && !existing?.isReusedOffcut && o.sourceLabel === existing.label)
      )
      .map(o => o.id);
    if (removedLocalIds.length > 0) {
      await this.detachObsoleteOffcutsFromConsumers(removedLocalIds);
    }
    return true;
  },

  async bulkSyncRebar(items) {
    if (!Array.isArray(items)) return [];
    const calculatedItems = items.map((it, idx) => calculateRebarMetrics({
      ...it,
      id: it.id || `rebar-${Date.now()}-${idx}`
    }));

    const database = await connectDB();
    if (database) {
      await database.collection('rebar_items').deleteMany({});
      if (calculatedItems.length > 0) {
        await database.collection('rebar_items').insertMany(calculatedItems);
      }
      return calculatedItems;
    }
    writeLocalJson('rebar_items', calculatedItems);
    return calculatedItems;
  },

  // --- Rebar Offcuts Inventory (คลังเศษเหล็กสะสม & การนำเศษกลับมาใช้) ---
  _syncOffcutsPromise: null,

  async getRebarOffcuts() {
    if (this._syncOffcutsPromise) {
      return await this._syncOffcutsPromise;
    }
    const run = this._getAndSyncRebarOffcuts();
    this._syncOffcutsPromise = run;
    try {
      return await run;
    } finally {
      if (this._syncOffcutsPromise === run) {
        this._syncOffcutsPromise = null;
      }
    }
  },

  async _getAndSyncRebarOffcuts() {
    const database = await connectDB();
    let offcuts = database
      ? await database.collection('rebar_offcuts').find({}).sort({ createdAt: -1 }).toArray()
      : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);

    // ระบบตรวจจับ-ซ่อมลิงก์ที่หลุด (PASS 0) + รวมเศษซ้ำ (PASS 1) + ซิงก์จำนวนท่อนจริงทั้งเศษปกติและเศษตัดต่อ (PASS 2)
    try {
      const items = database
        ? await database.collection('rebar_items').find({}).toArray()
        : readLocalJson('rebar_items', DEFAULT_REBAR_ITEMS);
      const itemById = new Map(items.map(it => [it.id, it]));
      const offcutById = new Map(offcuts.map(o => [o.id, o]));

      // PASS 0: ตรวจและซ่อม offcutId ที่หลุดใน rebar_items (เช่น เคส T28 ชี้ไปที่ T25 1m ID เก่าที่ถูกลบตอนแก้ไขก่อนหน้า)
      let localItemsRepaired = false;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it?.isReusedOffcut) continue;
        let itemChanged = false;
        const remapTable = new Map();
        const patch = {};

        if (Array.isArray(it.offcutAllocations) && it.offcutAllocations.length > 0) {
          const nextAllocs = it.offcutAllocations.map(a => {
            if (a.offcutId && !offcutById.has(a.offcutId)) {
              const replacement = this.findMatchingLiveOffcutForAlloc(a, offcuts, it.rebarType);
              if (replacement) {
                remapTable.set(a.offcutId, replacement.id);
                itemChanged = true;
                return {
                  ...a,
                  offcutId: replacement.id,
                  sourceItemId: replacement.sourceItemId || replacement.rebarItemId || a.sourceItemId || null,
                  sourceLabel: replacement.sourceLabel || a.sourceLabel
                };
              }
            }
            return a;
          });
          if (itemChanged) {
            patch.offcutAllocations = nextAllocs;
          }
        } else if (it.reusedOffcutId && !offcutById.has(it.reusedOffcutId)) {
          const replacement = this.findMatchingLiveOffcutForAlloc({
            offcutId: it.reusedOffcutId,
            sourceItemId: it.reusedSourceItemId,
            sourceLabel: it.reusedSourceLabel,
            offcutLength: it.offcutInitialLength
          }, offcuts, it.rebarType);
          if (replacement) {
            remapTable.set(it.reusedOffcutId, replacement.id);
            patch.reusedOffcutId = replacement.id;
            patch.reusedOffcutIds = [replacement.id];
            itemChanged = true;
          }
        }

        if (remapTable.size > 0) {
          if (it.reusedOffcutId && remapTable.has(it.reusedOffcutId)) {
            patch.reusedOffcutId = remapTable.get(it.reusedOffcutId);
          }
          if (Array.isArray(it.reusedOffcutIds) && it.reusedOffcutIds.length > 0) {
            patch.reusedOffcutIds = Array.from(new Set(
              it.reusedOffcutIds.map(oid => remapTable.get(oid) || oid).filter(Boolean)
            ));
          } else if (patch.offcutAllocations) {
            patch.reusedOffcutIds = Array.from(new Set(patch.offcutAllocations.map(a => a.offcutId).filter(Boolean)));
          }
        }

        if (itemChanged) {
          items[i] = { ...it, ...patch };
          itemById.set(it.id, items[i]);
          if (database) {
            await database.collection('rebar_items').updateOne({ id: it.id }, { $set: patch });
          } else {
            localItemsRepaired = true;
          }
        }
      }
      if (localItemsRepaired && !database) {
        writeLocalJson('rebar_items', items);
      }

      // รวบรวมการใช้งานจริงจาก rebar_items (source of truth) แยกตาม offcutId
      const liveUsageMapByOffcutId = new Map(); // offcutId -> Map<consumerItemId, usageObj>
      const recordLiveConsumer = (offId, consumerItem, bars, pcs) => {
        if (!offId || !consumerItem || bars <= 0) return;
        if (!liveUsageMapByOffcutId.has(offId)) liveUsageMapByOffcutId.set(offId, new Map());
        const existingU = liveUsageMapByOffcutId.get(offId).get(consumerItem.id);
        liveUsageMapByOffcutId.get(offId).set(consumerItem.id, {
          itemId: consumerItem.id,
          itemLabel: consumerItem.label || consumerItem.member || 'รายการดึงเศษ',
          group: consumerItem.group || '',
          usedQty: (existingU ? existingU.usedQty : 0) + bars,
          cutPieces: (existingU ? existingU.cutPieces : 0) + (pcs || bars),
          cutLength: Number(consumerItem.cutLength) || 0,
          usedAt: consumerItem.updatedAt || new Date().toISOString()
        });
      };
      for (const it of items) {
        if (Array.isArray(it.offcutAllocations) && it.offcutAllocations.length > 0) {
          for (const a of it.offcutAllocations) {
            recordLiveConsumer(a.offcutId, it, Number(a.barsConsumed) || 0, Number(a.piecesProduced) || 0);
          }
        } else if (it.reusedOffcutId) {
          recordLiveConsumer(
            it.reusedOffcutId,
            it,
            Number(it.offcutBarsConsumed) || Number(it.offcutPiecesUsed) || Number(it.quantity) || 0,
            Number(it.offcutPiecesUsed) || Number(it.quantity) || 0
          );
        }
      }

      const getExpectedQtyFromItem = (srcItem, len, isRecycled, offcutLabel = '') => {
        if (!srcItem) return 0;
        if (isRecycled) {
          if (Array.isArray(srcItem.offcutAllocations) && srcItem.offcutAllocations.length > 0) {
            let sum = 0;
            for (const a of srcItem.offcutAllocations) {
              const expectedLbl = `เศษตัดต่อจาก ${a.sourceLabel || srcItem.label} (${a.offcutLength}m -> ${srcItem.cutLength}m)`;
              if (offcutLabel && expectedLbl !== offcutLabel) continue;
              if (Array.isArray(a.leftoverPieces)) {
                for (const lp of a.leftoverPieces) {
                  if (Math.abs(Number(lp.length) - Number(len)) < 0.02) {
                    sum += Number(lp.quantity || 0);
                  }
                }
              }
            }
            if (sum > 0) return sum;
          }
          return 0;
        }
        const list = srcItem.isReusedOffcut
          ? (Array.isArray(srcItem.newBarOffcutPiecesList)
              ? srcItem.newBarOffcutPiecesList
              : [])
          : (Array.isArray(srcItem.offcutPiecesList) ? srcItem.offcutPiecesList : []);
        if (list.length > 0) {
          const matched = list.find(p => Math.abs(Number(p.length) - Number(len)) < 0.02);
          return matched ? Number(matched.quantity) : 0;
        }
        return !srcItem.isReusedOffcut ? Number(srcItem.offcutQuantity || 0) : 0;
      };

      // PASS 1: ตรวจและรวมรายการเศษซ้ำที่มี (sourceItemId, length) เดียวกัน (เช่น T20, T21, T23, T24)
      const dupGroups = new Map();
      for (const off of offcuts) {
        const srcItem = itemById.get(off.rebarItemId) || itemById.get(off.sourceItemId);
        if (!srcItem) continue;
        const isRecycled = String(off.sourceLabel || '').startsWith('เศษตัดต่อจาก');
        const key = isRecycled
          ? `${srcItem.id}::R::${String(off.sourceLabel || '').trim()}::${Number(off.length).toFixed(2)}`
          : `${srcItem.id}::N::${Number(off.length).toFixed(2)}`;
        if (!dupGroups.has(key)) dupGroups.set(key, { srcItem, isRecycled, list: [] });
        dupGroups.get(key).list.push(off);
      }

      let anyDeduped = false;
      for (const { srcItem, isRecycled, list } of dupGroups.values()) {
        if (list.length <= 1) continue;

        // เลือกตัวหลักที่มี live consumer ชี้อยู่ เพื่อไม่ให้ลิงก์ปลายทางขาด
        const scored = [...list].sort((a, b) => {
          const aLive = liveUsageMapByOffcutId.get(a.id)?.size || 0;
          const bLive = liveUsageMapByOffcutId.get(b.id)?.size || 0;
          if (bLive !== aLive) return bLive - aLive;
          const aUsed = Number(a.usedQuantity || 0) + (Array.isArray(a.usages) ? a.usages.length : 0);
          const bUsed = Number(b.usedQuantity || 0) + (Array.isArray(b.usages) ? b.usages.length : 0);
          if (bUsed !== aUsed) return bUsed - aUsed;
          return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
        });

        const canonical = scored[0];
        const duplicates = scored.slice(1);

        // รวม live usages จากทุกตัวในกลุ่ม (กรองเฉพาะ consumer ที่ยังมีตัวตนอยู่ใน items)
        const mergedUsageMap = new Map();
        for (const rec of scored) {
          const liveMap = liveUsageMapByOffcutId.get(rec.id);
          if (liveMap) {
            for (const [cid, u] of liveMap.entries()) mergedUsageMap.set(cid, u);
          }
          if (Array.isArray(rec.usages)) {
            for (const u of rec.usages) {
              if (u?.itemId && itemById.has(u.itemId) && !mergedUsageMap.has(u.itemId)) {
                mergedUsageMap.set(u.itemId, u);
              }
            }
          }
        }
        const mergedUsages = Array.from(mergedUsageMap.values());
        const totalUsed = mergedUsages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0);
        const expectedOrig = getExpectedQtyFromItem(srcItem, canonical.length, isRecycled, canonical.sourceLabel)
          || Math.max(...scored.map(r => Number(r.originalQuantity || r.quantity || 0)), totalUsed);
        const nextQty = Math.max(0, expectedOrig - totalUsed);
        const nextStatus = nextQty > 0 ? 'available' : 'used';
        const unitW = Number(canonical.unitWeight) || getUnitWeight(canonical.rebarType, 2.47);

        await this.updateRebarOffcut(canonical.id, {
          sourceLabel: isRecycled ? canonical.sourceLabel : (srcItem.label || canonical.sourceLabel),
          group: srcItem.group || canonical.group || '',
          sourceItemId: srcItem.id,
          rebarItemId: srcItem.id,
          originalQuantity: expectedOrig,
          usedQuantity: totalUsed,
          quantity: nextQty,
          usages: mergedUsages,
          weightKg: Number(((Number(canonical.length) || 0) * nextQty * unitW).toFixed(2)),
          status: nextStatus,
          usedFor: mergedUsages.length > 0
            ? mergedUsages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', ')
            : (canonical.usedFor || ''),
          usedAt: nextQty > 0 ? null : (canonical.usedAt || new Date().toISOString())
        });

        for (const dup of duplicates) {
          await this.remapAndDeleteDuplicateOffcut(dup.id, canonical.id);
        }
        anyDeduped = true;
      }

      if (anyDeduped) {
        offcuts = database
          ? await database.collection('rebar_offcuts').find({}).sort({ createdAt: -1 }).toArray()
          : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
      }

      // PASS 2: ตรวจความสอดคล้องของแต่ละรายการเดี่ยว (ทั้งเศษปกติและเศษตัดต่อ + ล้างเศษผีที่ต้นทางเลิกผลิตแล้วออกจากแถวปลายทาง!)
      let localMutated = false;
      const obsoleteIdsToDelete = new Set();
      const phantomOffcutsToCascade = [];
      const overConsumedOffcutIds = [];
      for (let i = 0; i < offcuts.length; i++) {
        const off = offcuts[i];
        if (off.manuallyClosed && off.status === 'used') continue;
        const srcItem = itemById.get(off.rebarItemId) || itemById.get(off.sourceItemId);
        const isRecycled = String(off.sourceLabel || '').startsWith('เศษตัดต่อจาก');
        if (!srcItem) continue;

        const liveMap = liveUsageMapByOffcutId.get(off.id);
        const liveUsages = liveMap ? Array.from(liveMap.values()) : [];
        const liveConsumedBars = liveUsages.reduce((s, u) => s + (Number(u.usedQty) || 0), 0);

        const rawExpectedQty = getExpectedQtyFromItem(srcItem, off.length, isRecycled, off.sourceLabel);
        // ถ้าเป็นเศษปกติที่ต้นทางเลิกผลิตความยาวนี้แล้ว (rawExpectedQty === 0) เช่น T27 ไม่ผลิตท่อน 4.8ม. แล้ว:
        if (!isRecycled && rawExpectedQty <= 0) {
          if (liveConsumedBars === 0 && !off.manuallyClosed) {
            obsoleteIdsToDelete.add(off.id);
            if (database) {
              await database.collection('rebar_offcuts').deleteOne({ id: off.id });
            } else {
              localMutated = true;
            }
          } else if (liveConsumedBars > 0 && !off.manuallyClosed) {
            // มีแถวปลายทาง (เช่น T28) ยังถือเศษผีที่ไม่มีอยู่จริงแล้ว -> ส่งเข้าคิวลบเศษผี + คำนวณแถวปลายทางใหม่!
            phantomOffcutsToCascade.push(off.id);
          }
          continue;
        }

        const expectedQty = rawExpectedQty > 0
          ? rawExpectedQty
          : Math.max(Number(off.originalQuantity) || 0, Number(off.quantity) || 0, liveConsumedBars);
        if (expectedQty <= 0) continue;

        if (!isRecycled && liveConsumedBars > expectedQty) {
          overConsumedOffcutIds.push(off.id);
        }

        const curQty = Number(off.quantity ?? 0);
        const expectedNextQty = Math.max(0, expectedQty - liveConsumedBars);
        const expectedStatus = expectedNextQty > 0 ? 'available' : 'used';
        const storedUsages = Array.isArray(off.usages) ? off.usages : [];
        const hasDeadUsages = storedUsages.some(u => u?.itemId && !itemById.has(u.itemId));
        const hasNoUsages = storedUsages.length === 0 && liveConsumedBars === 0;
        const isBrokenAvailableZero = off.status === 'available' && curQty <= 0;
        const isStaleQtyMismatch = off.status === 'available' && hasNoUsages && !off.usedFor && curQty !== expectedQty;
        const isConsumedMismatch = liveConsumedBars > 0 && (
          curQty !== expectedNextQty ||
          Number(off.originalQuantity) !== expectedQty ||
          Number(off.usedQuantity || 0) !== liveConsumedBars ||
          storedUsages.length !== liveUsages.length ||
          off.status !== expectedStatus
        );

        if (isBrokenAvailableZero || isStaleQtyMismatch || isConsumedMismatch || hasDeadUsages || !off.originalQuantity || !off.sourceItemId) {
          const shouldRecomputeStock = isBrokenAvailableZero || isStaleQtyMismatch || isConsumedMismatch || hasDeadUsages;
          const nextQty = shouldRecomputeStock ? expectedNextQty : curQty;
          const nextStatus = shouldRecomputeStock ? expectedStatus : off.status;
          const unitW = Number(off.unitWeight) || getUnitWeight(off.rebarType, 2.47);
          const patch = {
            originalQuantity: expectedQty,
            sourceItemId: srcItem.id,
            rebarItemId: srcItem.id,
            quantity: nextQty,
            ...(shouldRecomputeStock
              ? {
                  usedQuantity: liveConsumedBars,
                  usages: liveUsages,
                  usedFor: liveUsages.length > 0
                    ? liveUsages.map(u => `${u.itemLabel} (${u.usedQty} ท่อน)`).join(', ')
                    : (liveConsumedBars === 0 && hasDeadUsages ? '' : (off.usedFor || ''))
                }
              : {}),
            weightKg: Number(((Number(off.length) || 0) * nextQty * unitW).toFixed(2)),
            status: nextStatus,
            ...(shouldRecomputeStock ? { usedAt: nextQty > 0 ? null : (off.usedAt || new Date().toISOString()) } : {})
          };
          offcuts[i] = { ...off, ...patch };
          if (database) {
            await database.collection('rebar_offcuts').updateOne({ id: off.id }, { $set: patch });
          } else {
            localMutated = true;
          }
        }
      }
      if (obsoleteIdsToDelete.size > 0) {
        offcuts = offcuts.filter(o => !obsoleteIdsToDelete.has(o.id));
      }
      if (localMutated && !database) {
        writeLocalJson('rebar_offcuts', offcuts);
      }

      // หากพบเศษผีที่ต้นทางเลิกผลิตแล้วหรือถูกใช้เกินยอดจริง -> ล้างเศษผีและคำนวณแถวปลายทางใหม่ทันที!
      let didCascade = false;
      if (phantomOffcutsToCascade.length > 0) {
        await this.detachObsoleteOffcutsFromConsumers(phantomOffcutsToCascade);
        didCascade = true;
      }
      if (overConsumedOffcutIds.length > 0) {
        for (const oid of overConsumedOffcutIds) {
          await this.rebalanceOverConsumedOffcut(oid);
        }
        didCascade = true;
      }
      if (didCascade) {
        offcuts = database
          ? await database.collection('rebar_offcuts').find({}).sort({ createdAt: -1 }).toArray()
          : readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
      }
    } catch (err) {
      console.warn('Auto-sync offcuts skipped:', err.message);
    }

    return offcuts;
  },

  async createRebarOffcut(data) {
    const offcutLength = Number(data.length) || 1.0;
    const qty = Math.max(1, parseInt(data.quantity) || 1);
    const rebarType = (data.rebarType || data.barType || 'DB20').toUpperCase().trim();
    const unitWeight = Number(data.unitWeight) || REBAR_UNIT_WEIGHTS[rebarType] || getUnitWeight(rebarType, 2.47);
    const weightKg = Number((offcutLength * qty * unitWeight).toFixed(2));

    const newOffcut = {
      id: `offcut-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sourceLabel: data.sourceLabel || 'เศษจากการตัดเหล็ก',
      group: data.group || '',
      rebarType,
      barType: rebarType,
      length: offcutLength,
      quantity: qty,
      originalQuantity: Math.max(qty, parseInt(data.originalQuantity) || qty),
      usedQuantity: 0,
      usages: Array.isArray(data.usages) ? data.usages : [],
      unitWeight,
      weightKg,
      status: data.status || 'available', // available | used
      usedFor: data.usedFor || '',
      usedAt: data.status === 'used' ? new Date().toISOString() : null,
      rebarItemId: data.rebarItemId || null,
      sourceItemId: data.sourceItemId || data.rebarItemId || null,
      reservedIntent: Boolean(data.reservedIntent),
      createdAt: new Date().toISOString()
    };

    const database = await connectDB();
    if (database) {
      await database.collection('rebar_offcuts').insertOne(newOffcut);
      return newOffcut;
    }
    const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
    offcuts.unshift(newOffcut);
    writeLocalJson('rebar_offcuts', offcuts);
    return newOffcut;
  },

  async updateRebarOffcut(id, updates) {
    const { _id, ...safeUpdates } = updates;
    const existing = await this.getRebarOffcutById(id);

    // หากกด "กู้คืน" กลับเป็น available ขณะที่ quantity เป็น 0 -> คืนจำนวนท่อนเดิม (originalQuantity) ให้อัตโนมัติ!
    if (existing && safeUpdates.status === 'available' && safeUpdates.quantity === undefined && Number(existing.quantity ?? 0) <= 0) {
      let restoreQty = Number(existing.originalQuantity) || 0;
      if (restoreQty <= 0 && (existing.rebarItemId || existing.sourceItemId)) {
        const items = await this.getRebarItems();
        const src = items.find(it => it.id === existing.rebarItemId || it.id === existing.sourceItemId);
        if (src) {
          const matched = Array.isArray(src.offcutPiecesList)
            ? src.offcutPiecesList.find(p => Math.abs(Number(p.length) - Number(existing.length)) < 0.02)
            : null;
          restoreQty = matched ? Number(matched.quantity) : Number(src.offcutQuantity || 1);
        }
      }
      restoreQty = Math.max(1, restoreQty);
      const unitW = Number(existing.unitWeight) || getUnitWeight(existing.rebarType, 2.47);
      safeUpdates.quantity = restoreQty;
      safeUpdates.originalQuantity = restoreQty;
      safeUpdates.usedQuantity = 0;
      safeUpdates.usages = [];
      safeUpdates.usedFor = '';
      safeUpdates.manuallyClosed = false;
      safeUpdates.weightKg = Number(((Number(existing.length) || 0) * restoreQty * unitW).toFixed(2));
    } else if (safeUpdates.status === 'available') {
      safeUpdates.manuallyClosed = false;
    }

    const database = await connectDB();
    if (database) {
      await database.collection('rebar_offcuts').updateOne(
        { id },
        { $set: { ...safeUpdates, updatedAt: new Date() } }
      );
      return await database.collection('rebar_offcuts').findOne({ id });
    }
    const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
    const idx = offcuts.findIndex(o => o.id === id);
    if (idx !== -1) {
      offcuts[idx] = { ...offcuts[idx], ...safeUpdates, updatedAt: new Date().toISOString() };
      writeLocalJson('rebar_offcuts', offcuts);
      return offcuts[idx];
    }
    return null;
  },

  async markOffcutUsed(id, usedFor) {
    const existing = await this.getRebarOffcutById(id);
    const database = await connectDB();
    const origQty = existing ? Math.max(Number(existing.originalQuantity) || 0, Number(existing.quantity) || 1) : 1;
    const updateObj = {
      originalQuantity: origQty,
      quantity: 0,
      usedQuantity: origQty,
      weightKg: 0,
      status: 'used',
      manuallyClosed: true,
      usedFor: usedFor || 'นำไปใช้ในงานก่อสร้างแล้ว',
      usedAt: new Date().toISOString()
    };
    if (database) {
      await database.collection('rebar_offcuts').updateOne({ id }, { $set: updateObj });
      return true;
    }
    const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
    const item = offcuts.find(o => o.id === id);
    if (item) {
      Object.assign(item, updateObj);
      writeLocalJson('rebar_offcuts', offcuts);
      return true;
    }
    return false;
  },

  async deleteRebarOffcut(id) {
    const database = await connectDB();
    if (database) {
      await database.collection('rebar_offcuts').deleteOne({ id });
      return true;
    }
    const offcuts = readLocalJson('rebar_offcuts', DEFAULT_REBAR_OFFCUTS);
    writeLocalJson('rebar_offcuts', offcuts.filter(o => o.id !== id));
    return true;
  },

  async getRebarSummary() {
    // รัน getRebarOffcuts ก่อน getRebarItems เพื่อให้ PASS 0 ซ่อมลิงก์ offcutId ที่หลุดเรียบร้อยก่อนเสมอ
    const offcuts = await this.getRebarOffcuts();
    const items = await this.getRebarItems();

    let totalStandardBars = 0;
    let totalCutMeters = 0;
    let totalScrapMeters = 0;
    let totalWeightKg = 0;
    let totalOrderMeters = 0;
    let totalOrderWeightKg = 0;

    items.forEach(it => {
      totalStandardBars += (Number(it.standardBarsNeeded) || Number(it.barsNeeded) || 0);
      totalCutMeters += (Number(it.totalCutLength) || 0);
      totalScrapMeters += (Number(it.totalScrapLength) || Number(it.totalOffcutLength) || 0);
      totalWeightKg += (Number(it.totalWeightKg) || Number(it.weightKg) || 0);
      totalOrderMeters += (Number(it.totalStandardLength) || Number(it.totalMaterialLength) || 0);
      totalOrderWeightKg += (Number(it.totalOrderWeightKg) || 0);
    });

    // เศษเหล็กคงเหลือสะสมในคลัง (เฉพาะที่ status === 'available')
    const availableOffcuts = offcuts.filter(o => o.status === 'available');
    const usedOffcuts = offcuts.filter(o => o.status === 'used');
    const totalAvailableScrapMeters = availableOffcuts.reduce((sum, o) => sum + ((Number(o.length) || 0) * (Number(o.quantity) || 1)), 0);
    const totalAvailableScrapWeightKg = availableOffcuts.reduce((sum, o) => sum + (Number(o.weightKg) || 0), 0);

    const averageWastePercent = totalOrderMeters > 0 
      ? Number(((totalScrapMeters / totalOrderMeters) * 100).toFixed(1)) 
      : 0;

    return {
      totalItemsCount: items.length,
      // ทั้งสองรูปแบบเพื่อให้เข้ากันได้ทั้งหน้าเว็บและ CAD
      totalStandardBars,
      barsNeeded: totalStandardBars,
      totalCutLength: Number(totalCutMeters.toFixed(2)),
      totalCutMeters: Number(totalCutMeters.toFixed(2)),
      totalScrapLength: Number(totalScrapMeters.toFixed(2)),
      totalOffcutMeters: Number(totalScrapMeters.toFixed(2)),
      totalAvailableScrapMeters: Number(totalAvailableScrapMeters.toFixed(2)),
      totalAvailableScrapPieces: availableOffcuts.length,
      totalReusedScrapPieces: usedOffcuts.length,
      totalAvailableScrapWeightKg: Number(totalAvailableScrapWeightKg.toFixed(2)),
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      totalWeightTons: Number((totalWeightKg / 1000).toFixed(3)),
      totalOrderWeightKg: Number(totalOrderWeightKg.toFixed(2)),
      totalOrderWeightTons: Number((totalOrderWeightKg / 1000).toFixed(3)),
      averageScrapPercent: averageWastePercent,
      averageWastePercent
    };
  },

  // --- AI AutoCAD Live Drawing Jobs (PDF/Image -> AutoCAD 2022 Live) ---
  async getCadAiJobs() {
    const database = await connectDB();
    if (database) {
      return await database.collection('cad_ai_jobs').find({}).sort({ updatedAt: -1, createdAt: -1 }).limit(20).toArray();
    }
    return readLocalJson('cad_ai_jobs', []).slice(0, 20);
  },

  async getCadAiJobById(id) {
    const database = await connectDB();
    if (database) {
      return await database.collection('cad_ai_jobs').findOne({ id });
    }
    const jobs = readLocalJson('cad_ai_jobs', []);
    return jobs.find(j => j.id === id) || null;
  },

  async getLatestLiveCadJob() {
    const jobs = await this.getCadAiJobs();
    if (!jobs || jobs.length === 0) return null;
    const queued = jobs.find(j => j.status === 'queued');
    return queued || jobs[0];
  },

  async createCadAiJob(jobData) {
    const now = new Date().toISOString();
    const newJob = {
      id: jobData.id || `cad-${Date.now()}`,
      title: jobData.title || 'แบบ CAD 2D ใหม่',
      summary: jobData.summary || '',
      category: jobData.category || 'auto',
      scale: jobData.scale || '1:50',
      units: jobData.units || 'mm',
      engine: jobData.engine || 'parametric-ai',
      instructions: jobData.instructions || '',
      sourceFileName: jobData.sourceFileName || '',
      sourceFileType: jobData.sourceFileType || '',
      sourcePreview: jobData.sourcePreview || '',
      hasPdf: Boolean(jobData.hasPdf),
      hasVectorPdf: jobData.hasVectorPdf !== undefined ? Boolean(jobData.hasVectorPdf) : Boolean(jobData.hasPdf),
      hasRasterImage: Boolean(jobData.hasRasterImage),
      imageRotation: Number(jobData.imageRotation) || 0,
      pdfPage: Number(jobData.pdfPage) || 1,
      layers: jobData.layers || [],
      entities: jobData.entities || [],
      status: jobData.status || 'queued', // queued | ready | drawn
      livePushId: Date.now(),
      createdAt: now,
      updatedAt: now
    };
    const database = await connectDB();
    if (database) {
      await database.collection('cad_ai_jobs').insertOne(newJob);
      return newJob;
    }
    const jobs = readLocalJson('cad_ai_jobs', []);
    jobs.unshift(newJob);
    writeLocalJson('cad_ai_jobs', jobs.slice(0, 50));
    return newJob;
  },

  async saveCadAiSourceFile(jobId, { fileName, mimeType, base64Data, buffer }) {
    if (!jobId || (!base64Data && !buffer)) return false;
    let rawBuf = buffer;
    if (!rawBuf && base64Data) {
      const cleanB64 = String(base64Data).replace(/^data:[^;]+;base64,/, '');
      rawBuf = Buffer.from(cleanB64, 'base64');
    }
    // Keep safely within MongoDB 16MB BSON doc limit (~14MB raw binary PDF)
    if (!rawBuf || rawBuf.length > 14 * 1024 * 1024) return false;
    const record = {
      jobId,
      fileName: fileName || `${jobId}.pdf`,
      mimeType: mimeType || 'application/pdf',
      binaryData: rawBuf,
      createdAt: new Date().toISOString()
    };
    const database = await connectDB();
    if (database) {
      await database.collection('cad_ai_files').updateOne(
        { jobId },
        { $set: record },
        { upsert: true }
      );
      return true;
    }
    const dir = path.join(DATA_DIR, 'cad_ai_files');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${jobId}.pdf`), rawBuf);
    return true;
  },

  async getCadAiSourceFile(jobId) {
    if (!jobId) return null;
    const database = await connectDB();
    if (database) {
      const doc = await database.collection('cad_ai_files').findOne({ jobId });
      if (doc && doc.binaryData) {
        const outBuf = Buffer.isBuffer(doc.binaryData)
          ? doc.binaryData
          : (doc.binaryData.buffer ? Buffer.from(doc.binaryData.buffer) : Buffer.from(doc.binaryData));
        return {
          fileName: doc.fileName || `${jobId}.pdf`,
          mimeType: doc.mimeType || 'application/pdf',
          buffer: outBuf
        };
      }
      if (doc && doc.base64Data) {
        return {
          fileName: doc.fileName || `${jobId}.pdf`,
          mimeType: doc.mimeType || 'application/pdf',
          buffer: Buffer.from(doc.base64Data, 'base64')
        };
      }
    }
    const localPath = path.join(DATA_DIR, 'cad_ai_files', `${jobId}.pdf`);
    if (fs.existsSync(localPath)) {
      return {
        fileName: `${jobId}.pdf`,
        mimeType: 'application/pdf',
        buffer: fs.readFileSync(localPath)
      };
    }
    return null;
  },

  async updateCadAiJob(id, updates) {
    const { _id, ...safeUpdates } = updates;
    const now = new Date().toISOString();
    const payload = { ...safeUpdates, updatedAt: now };
    const database = await connectDB();
    if (database) {
      await database.collection('cad_ai_jobs').updateOne({ id }, { $set: payload });
      return await database.collection('cad_ai_jobs').findOne({ id });
    }
    const jobs = readLocalJson('cad_ai_jobs', []);
    const idx = jobs.findIndex(j => j.id === id);
    if (idx !== -1) {
      jobs[idx] = { ...jobs[idx], ...payload };
      writeLocalJson('cad_ai_jobs', jobs);
      return jobs[idx];
    }
    return null;
  },

  async deleteCadAiJob(id) {
    const database = await connectDB();
    if (database) {
      await database.collection('cad_ai_jobs').deleteOne({ id });
      await database.collection('cad_ai_files').deleteOne({ jobId: id }).catch(() => {});
      return true;
    }
    const jobs = readLocalJson('cad_ai_jobs', []);
    writeLocalJson('cad_ai_jobs', jobs.filter(j => j.id !== id));
    const localPath = path.join(DATA_DIR, 'cad_ai_files', `${id}.pdf`);
    if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
    return true;
  },

  // --- Storage / DB Status ---
  async getDBStatus() {
    const database = await connectDB();
    if (database) {
      try {
        const stats = await database.stats();
        const counts = {
          projects: await database.collection('projects').countDocuments(),
          messages: await database.collection('messages').countDocuments(),
          rebar: await database.collection('rebar_items').countDocuments(),
          offcuts: await database.collection('rebar_offcuts').countDocuments(),
          sitelogs: await database.collection('site_logs').countDocuments()
        };
        return {
          connected: true,
          mode: 'MongoDB Atlas Cloud',
          database: {
            status: 'Online (เชื่อมต่อสำเร็จ)',
            type: 'MongoDB Atlas Cloud (Tier M0 Free 512MB)',
            name: process.env.DB_NAME || 'yutthakan_portfolio',
            counts
          },
          storageUsedBytes: stats.dataSize || 0,
          storageAllocatedBytes: stats.storageSize || 0,
          storageLimitBytes: 512 * 1024 * 1024,
          collections: stats.collections
        };
      } catch (e) {
        return {
          connected: true,
          mode: 'MongoDB Atlas Cloud',
          database: {
            status: 'Online',
            type: 'MongoDB Atlas Cloud',
            name: process.env.DB_NAME || 'yutthakan_portfolio'
          },
          storageUsedBytes: 0,
          storageLimitBytes: 512 * 1024 * 1024
        };
      }
    }
    return {
      connected: false,
      mode: 'Local JSON Storage (พร้อมต่อขึ้น MongoDB Atlas)',
      database: {
        status: 'Online (Local Storage)',
        type: 'Local High-Speed JSON Database',
        name: 'yutthakan_portfolio_local',
        counts: {
          projects: readLocalJson('projects', []).length,
          messages: readLocalJson('messages', []).length,
          rebar: readLocalJson('rebar_items', []).length,
          offcuts: readLocalJson('rebar_offcuts', []).length
        }
      },
      storageUsedBytes: 1024 * 50,
      storageLimitBytes: 512 * 1024 * 1024
    };
  }
};
