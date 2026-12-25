import React, { useState, useEffect } from 'react';
import { 
  X, Plus, Edit2, Trash2, Upload, Database, HardDrive, 
  Download, MessageSquare, Image as ImageIcon, CheckCircle, 
  AlertCircle, RefreshCw, Layers, User, Phone, MessageCircle, 
  ExternalLink, FileCode2, Sparkles, Check, ArrowUpRight,
  Lock, KeyRound, Copy, Eye, EyeOff, ShieldCheck, MapPin, 
  Navigation, Calendar, Clock, Ruler, ClipboardList, CheckCheck,
  Tag, Settings as SettingsIcon, ShieldAlert, FolderPlus, Bell,
  FileSpreadsheet, PhoneCall, ZoomIn, Boxes, Wrench, Send,
  Recycle, CheckSquare, History, Archive, Compass, Calculator
} from 'lucide-react';
import CadAiStudio from './CadAiStudio.jsx';
import EccentricPileCalculator from './EccentricPileCalculator.jsx';
import { api } from '../utils/api.js';
import { compressUltraCompact, formatBytes } from '../utils/compressor.js';
import { 
  REBAR_STANDARDS, H_BEAM_STANDARDS, I_BEAM_STANDARDS, WF_STANDARDS,
  BOX_STANDARDS, C_CHANNEL_STANDARDS, ROUND_PIPE_STANDARDS,
  PVC_85_STANDARDS, PVC_135_STANDARDS, PVC_FITTING_TYPES, PVC_PIPE_SIZES,
  UNIT_WEIGHT_LOOKUP, getUnitWeight, CONCRETE_STRENGTHS,
  WALL_BRICK_TYPES, WALL_PLASTER_TYPES, WALL_PAINT_TYPES, calculateWallFinishTakeoff,
  CEILING_TYPES, calculateCeilingTakeoff,
  AREA_WORK_TYPES, calculateAreaSqmTakeoff, sumOpeningItemsArea
} from '../utils/steelStandards.js';

// ตารางมาตรฐานเหล็กโครงสร้างรูปพรรณรีดร้อน H-BEAMS (มอก. 1227-2558 / TIS STANDARD)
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

// มาตรฐานน้ำหนักเหล็กเส้นเสริมคอนกรีต (มอก. 24-2559) และเหล็กรูปพรรณรีดร้อน/เหล็กบีม H-BEAMS (มอก. 1227-2558) กก./ม.
const REBAR_WEIGHTS = { ...UNIT_WEIGHT_LOOKUP,
  // เหล็กเส้นกลม (Round Bar)
  RB6: 0.222,
  RB9: 0.499,
  RB10: 0.617,
  RB12: 0.888,
  RB15: 1.387,
  RB19: 2.226,
  RB25: 3.853,
  // เหล็กข้ออ้อย (Deformed Bar)
  DB10: 0.617,
  DB12: 0.888,
  DB16: 1.580,
  DB20: 2.470,
  DB25: 3.850,
  DB28: 4.830,
  DB32: 6.310,
  DB36: 7.990,
  DB40: 9.865,
  // เหล็กโครงสร้างรูปพรรณรีดร้อน H-BEAMS (มอก. 1227-2558 ตามตารางมาตรฐานสากล)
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
  HB100: 17.2,
  HB125: 23.8,
  HB150: 31.5,
  HB175: 40.2,
  HB200: 49.9,
  HB250: 72.4,
  HB300: 94.0,
  HB350: 137.0,
  IB100: 14.0,
  IB125: 17.5,
  IB150: 21.1,
  IB175: 24.2,
  IB200: 26.0,
  IB250: 38.3,
  WF100: 14.0,
  WF150: 14.0,
  WF200: 21.3,
  WF250: 29.6
};

// ลำดับการเรียงขนาดเหล็กจากเล็กไปหามาก (ข้อกำหนด 9)
const getRebarSortRank = (barType) => {
  if (!barType) return 999;
  const t = String(barType).toUpperCase().trim();
  if (t.startsWith('RB')) {
    const n = parseFloat(t.replace('RB', '')) || 0;
    return n;
  }
  if (t.startsWith('DB')) {
    const n = parseFloat(t.replace('DB', '')) || 0;
    return 100 + n;
  }
  if (t.startsWith('H-') || t.startsWith('HB') || t.startsWith('H')) {
    const m = t.match(/\d+/);
    const n = m ? parseInt(m[0], 10) : 0;
    return 2000 + n;
  }
  if (t.startsWith('IB') || t.startsWith('I-') || t.startsWith('I')) {
    const m = t.match(/\d+/);
    const n = m ? parseInt(m[0], 10) : 0;
    return 1000 + n;
  }
  if (t.startsWith('WF')) {
    const m = t.match(/\d+/);
    const n = m ? parseInt(m[0], 10) : 0;
    return 3000 + n;
  }
  if (t.includes('เพลท') || t.startsWith('PL')) return 4000;
  if (t.includes('กล่อง') || t.includes('SHS') || t.includes('RHS')) return 6000;
  if (t.includes('C-') || t.includes('ตัวซี') || t.startsWith('C ')) return 7000;
  if (t.includes('ท่อกลม') || t.startsWith('PIPE')) return 8000;
  if (t.includes('PVC')) return 9000;
  return 5000;
};

export default function AdminPanel({ isOpen, onClose, onRefreshData, onForceRelogin, initialTab = 'projects' }) {
  // จดจำแท็บและซับแท็บเมื่อรีโหลดหน้าเว็บ (ข้อกำหนด 14, 15)
  const [activeTab, setActiveTab] = useState(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    if (hash && hash.startsWith('#admin-')) {
      return hash.replace('#admin-', '');
    }
    return (typeof localStorage !== 'undefined' && localStorage.getItem('yutthakan_admin_tab')) || initialTab || 'rebar';
  }); 

  // Sub-tab inside Rebar: 'bbs' or 'offcuts'
  const [rebarSubTab, setRebarSubTab] = useState(() => {
    return (typeof localStorage !== 'undefined' && localStorage.getItem('yutthakan_rebar_subtab')) || 'bbs';
  }); 
  const [offcutFilter, setOffcutFilter] = useState('available'); // 'usable' | 'scrap' | 'available' | 'used' | 'all'
  const [minUsableOffcutLength, setMinUsableOffcutLength] = useState(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? Number(localStorage.getItem('rebar_min_usable_offcut')) : NaN;
      return !isNaN(saved) && saved >= 0.3 ? saved : 1.5;
    } catch {
      return 1.5;
    }
  });
  const updateMinUsableOffcutLength = (val) => {
    const num = Math.max(0.3, Math.min(9.9, Number(val) || 1.5));
    setMinUsableOffcutLength(num);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('rebar_min_usable_offcut', String(num));
    } catch {}
  };

  // ฟิลเตอร์กลุ่ม/หมวด และขนาดเหล็กสำหรับตารางสรุป (ข้อกำหนด 9, 10, 11, 12)
  const [selectedRebarGroup, setSelectedRebarGroup] = useState('ทั้งหมด');
  const [selectedRebarSize, setSelectedRebarSize] = useState('ทั้งหมด');
  const [lengthViewFilter, setLengthViewFilter] = useState('all'); // 'all', '10', '12'
  const [summaryTabFilter, setSummaryTabFilter] = useState('all'); // 'all', 'rebar', 'concrete', 'beam', 'plate', 'box_c_pipe', 'pvc'
  const [showPerGroupBreakdown, setShowPerGroupBreakdown] = useState(false);

  // ระบบจัดเรียง & ค้นหาตาราง BBS และตารางคลังเศษ (จำค่าไว้ใน localStorage)
  const [bbsSortBy, setBbsSortBy] = useState(() => {
    try { return (typeof localStorage !== 'undefined' && localStorage.getItem('rebar_bbs_sort_by')) || 'size'; } catch { return 'size'; }
  });
  const [bbsSortDir, setBbsSortDir] = useState(() => {
    try { return (typeof localStorage !== 'undefined' && localStorage.getItem('rebar_bbs_sort_dir')) || 'asc'; } catch { return 'asc'; }
  });
  const [bbsSearchQuery, setBbsSearchQuery] = useState('');

  const [offcutSortBy, setOffcutSortBy] = useState(() => {
    try { return (typeof localStorage !== 'undefined' && localStorage.getItem('rebar_offcut_sort_by')) || 'length'; } catch { return 'length'; }
  });
  const [offcutSortDir, setOffcutSortDir] = useState(() => {
    try { return (typeof localStorage !== 'undefined' && localStorage.getItem('rebar_offcut_sort_dir')) || 'desc'; } catch { return 'desc'; }
  });

  const handleToggleBbsSort = (field, defaultDir = 'asc') => {
    const nextDir = bbsSortBy === field ? (bbsSortDir === 'asc' ? 'desc' : 'asc') : defaultDir;
    setBbsSortBy(field);
    setBbsSortDir(nextDir);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('rebar_bbs_sort_by', field);
        localStorage.setItem('rebar_bbs_sort_dir', nextDir);
      }
    } catch {}
  };

  const handleToggleOffcutSort = (field, defaultDir = 'desc') => {
    const nextDir = offcutSortBy === field ? (offcutSortDir === 'asc' ? 'desc' : 'asc') : defaultDir;
    setOffcutSortBy(field);
    setOffcutSortDir(nextDir);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('rebar_offcut_sort_by', field);
        localStorage.setItem('rebar_offcut_sort_dir', nextDir);
      }
    } catch {}
  };

  // เรียงชื่อภาษาไทย+ตัวเลขแบบธรรมชาติ (เช่น T1, T2, ..., T9, T10, T15 ไม่ให้ T10 แซง T2)
  const compareNaturalThai = (a, b) =>
    String(a || '').trim().localeCompare(String(b || '').trim(), 'th', { numeric: true, sensitivity: 'base' });

  // ดึงเวลาสร้างจริงของรายการ (รองรับทั้ง createdAt, timestamp ใน id เช่น item-1796..., และ updatedAt)
  const getRecordTimestamp = (rec) => {
    if (!rec) return 0;
    if (rec.createdAt) {
      const t = Date.parse(rec.createdAt);
      if (!isNaN(t)) return t;
    }
    const idMatch = String(rec.id || '').match(/(\d{12,14})/);
    if (idMatch) return Number(idMatch[1]);
    if (rec.updatedAt) {
      const t = Date.parse(rec.updatedAt);
      if (!isNaN(t)) return t;
    }
    return 0;
  };

  // รายการปุ่มเรียงลำดับที่เหมาะสมกับแต่ละหมวดงาน (ใช้ร่วมกันทั้งหน้าเว็บและส่งออก Excel)
  const getSortOptionsForCategory = (cat) => {
    if (cat === 'area_sqm') {
      return [
        { id: 'name', label: '🔤 ชื่อรายการ', defaultDir: 'asc', ascTxt: 'ก→ฮ / 1→9', descTxt: 'ฮ→ก / 9→1' },
        { id: 'group', label: '🏷️ หมวดงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
        { id: 'workType', label: '📐 ประเภทงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'grossArea', label: '📏 พื้นที่เต็ม', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'openingArea', label: '🚪 หักช่องเปิด', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'netArea', label: '🔹 พื้นที่สุทธิ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'totalArea', label: '✅ รวมเผื่อ BOQ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
      ];
    }
    if (cat === 'ceiling') {
      return [
        { id: 'name', label: '🔤 ชื่อห้อง/ฝ้า', defaultDir: 'asc', ascTxt: 'ก→ฮ / 1→9', descTxt: 'ฮ→ก / 9→1' },
        { id: 'group', label: '🏷️ หมวดงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
        { id: 'ceilingType', label: '🏠 ชนิดฝ้า', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'netArea', label: '📐 พื้นที่สุทธิ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'openingArea', label: '🚪 หักช่องเปิด', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'boardQty', label: '🧩 แผ่นฝ้า', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'frameBars', label: '📏 โครงคร่าว', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'paintGallons', label: '🎨 สีทาฝ้า', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
      ];
    }
    if (cat === 'wall_finish') {
      return [
        { id: 'name', label: '🔤 ชื่อผนัง', defaultDir: 'asc', ascTxt: 'ก→ฮ / 1→9', descTxt: 'ฮ→ก / 9→1' },
        { id: 'group', label: '🏷️ หมวดงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
        { id: 'netArea', label: '📐 พื้นที่สุทธิ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'openingArea', label: '🚪 หักช่องเปิด', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'brickQty', label: '🧱 จำนวนอิฐ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'plasterBags', label: '🪣 ปูนฉาบ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'paintGallons', label: '🎨 ปริมาณสี', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
      ];
    }
    if (cat === 'concrete') {
      return [
        { id: 'name', label: '🔤 ชื่อชิ้นส่วน', defaultDir: 'asc', ascTxt: 'ก→ฮ / 1→9', descTxt: 'ฮ→ก / 9→1' },
        { id: 'group', label: '🏷️ หมวดงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
        { id: 'strength', label: '🧱 กำลังอัด', defaultDir: 'asc', ascTxt: 'ต่ำ→สูง', descTxt: 'สูง→ต่ำ' },
        { id: 'quantity', label: '📍 จำนวนจุด', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'netVolume', label: '📐 ปริมาตรสุทธิ', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'totalVolume', label: '🚛 รวมสั่ง (คิว)', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
      ];
    }
    if (cat === 'plate') {
      return [
        { id: 'name', label: '🔤 ชื่อชิ้นส่วน', defaultDir: 'asc', ascTxt: 'ก→ฮ / 1→9', descTxt: 'ฮ→ก / 9→1' },
        { id: 'group', label: '🏷️ หมวดงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
        { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
        { id: 'size', label: '⬛ ขนาดเพลท', defaultDir: 'asc', ascTxt: 'เล็ก→ใหญ่', descTxt: 'ใหญ่→เล็ก' },
        { id: 'quantity', label: '📦 จำนวนแผ่น', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'jbolts', label: '🔩 J-Bolt', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
        { id: 'weight', label: '⚖️ น้ำหนักรวม', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
      ];
    }
    return [
      { id: 'size', label: '📐 ขนาด/สเปก', defaultDir: 'asc', ascTxt: 'เล็ก→ใหญ่', descTxt: 'ใหญ่→เล็ก' },
      { id: 'name', label: '🔤 ชื่อ', defaultDir: 'asc', ascTxt: 'ก→ฮ / T1→T15', descTxt: 'ฮ→ก / T15→T1' },
      { id: 'group', label: '🏷️ หมวดงาน', defaultDir: 'asc', ascTxt: 'ก→ฮ', descTxt: 'ฮ→ก' },
      { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
      { id: 'cutLength', label: '📏 ความยาวตัด', defaultDir: 'desc', ascTxt: 'สั้น→ยาว', descTxt: 'ยาว→สั้น' },
      { id: 'offcutLength', label: '♻️ ความยาวเศษ', defaultDir: 'desc', ascTxt: 'สั้น→ยาว', descTxt: 'ยาว→สั้น' },
      { id: 'bars', label: '📊 เส้นที่ใช้', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
      { id: 'weight', label: '⚖️ น้ำหนัก', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
    ];
  };

  const sortScopedItems = (list, cat, sortBy, sortDir) => {
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortBy === 'name') {
        diff = compareNaturalThai(a.label || a.member, b.label || b.member);
      } else if (sortBy === 'group') {
        diff = compareNaturalThai(a.group || a.category, b.group || b.category);
      } else if (sortBy === 'time') {
        diff = getRecordTimestamp(a) - getRecordTimestamp(b);
      } else if (sortBy === 'quantity') {
        diff = (Number(a.quantity) || 0) - (Number(b.quantity) || 0);
      } else if (cat === 'area_sqm') {
        const ca = calculateAreaSqmTakeoff(a);
        const cb = calculateAreaSqmTakeoff(b);
        if (sortBy === 'workType') diff = compareNaturalThai(ca.areaWorkShortLabel, cb.areaWorkShortLabel);
        else if (sortBy === 'grossArea') diff = ca.grossAreaSqm - cb.grossAreaSqm;
        else if (sortBy === 'openingArea') diff = ca.totalDeductAreaSqm - cb.totalDeductAreaSqm;
        else if (sortBy === 'netArea') diff = ca.netAreaSqm - cb.netAreaSqm;
        else if (sortBy === 'totalArea') diff = ca.totalAreaSqm - cb.totalAreaSqm;
        else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
      } else if (cat === 'ceiling') {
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
      } else if (cat === 'wall_finish') {
        const ca = calculateWallFinishTakeoff(a);
        const cb = calculateWallFinishTakeoff(b);
        if (sortBy === 'netArea') diff = ca.netWallAreaSqm - cb.netWallAreaSqm;
        else if (sortBy === 'openingArea') diff = ca.openingAreaSqm - cb.openingAreaSqm;
        else if (sortBy === 'brickQty') diff = (ca.includeBrick ? ca.brickQty : 0) - (cb.includeBrick ? cb.brickQty : 0);
        else if (sortBy === 'plasterBags') diff = (ca.includePlaster ? ca.plasterCementBags : 0) - (cb.includePlaster ? cb.plasterCementBags : 0);
        else if (sortBy === 'paintGallons') diff = (ca.includePaint ? ca.totalPaintGallons : 0) - (cb.includePaint ? cb.totalPaintGallons : 0);
        else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
      } else if (cat === 'concrete') {
        if (sortBy === 'strength') diff = compareNaturalThai(a.concreteStrength || a.rebarType, b.concreteStrength || b.rebarType);
        else if (sortBy === 'netVolume') diff = (Number(a.netVolume) || 0) - (Number(b.netVolume) || 0);
        else if (sortBy === 'totalVolume') diff = (Number(a.totalVolume) || 0) - (Number(b.totalVolume) || 0);
        else diff = compareNaturalThai(a.label || a.member, b.label || b.member);
      } else if (cat === 'plate') {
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

  // ดึงความยาวเศษยาวที่สุดของรายการสำหรับเรียง "เศษยาว→สั้น / สั้น→ยาว"
  const getItemMaxOffcutLength = (item) => {
    if (Array.isArray(item?.offcutPiecesList) && item.offcutPiecesList.length > 0) {
      return Math.max(...item.offcutPiecesList.map(o => Number(o.length) || 0));
    }
    return Number(item?.offcutPerBar) || 0;
  };

  // ไฮไลต์ไฟชี้ตำแหน่งแถวในตาราง BBS พร้อมกระพริบก่อนหายไปอัตโนมัติ (ข้อ 5)
  const [highlightedRowId, setHighlightedRowId] = useState(null);
  const [highlightPhase, setHighlightPhase] = useState('idle'); // 'idle' | 'solid' | 'blinking'
  const highlightTimersRef = React.useRef([]);

  const jumpToBbsRow = (targetItemId) => {
    if (!targetItemId) return;
    highlightTimersRef.current.forEach(t => clearTimeout(t));
    highlightTimersRef.current = [];

    const targetItem = rebarItems.find(it => it.id === targetItemId);
    if (!targetItem) {
      showFeedback('info', 'ไม่พบแถวปลายทางในตาราง (อาจถูกลบออกไปแล้ว)');
      return;
    }

    if (rebarSubTab !== 'bbs') setRebarSubTab('bbs');
    // หากแถวปลายทางถูกซ่อนด้วยฟิลเตอร์อยู่ ให้เคลียร์ฟิลเตอร์อัตโนมัติเพื่อให้เลื่อนไปชี้ได้ทันที
    const itemGrp = targetItem.group || targetItem.category || 'งานโครงสร้างทั่วไป';
    const itemSz = (targetItem.rebarType || targetItem.barType || '').toUpperCase();
    const needResetFilter =
      (selectedRebarGroup !== 'ทั้งหมด' && selectedRebarGroup !== itemGrp) ||
      (selectedRebarSize !== 'ทั้งหมด' && selectedRebarSize !== itemSz) ||
      Boolean(bbsSearchQuery.trim());
    if (needResetFilter) {
      setSelectedRebarGroup('ทั้งหมด');
      setSelectedRebarSize('ทั้งหมด');
      setBbsSearchQuery('');
    }

    const triggerHighlight = () => {
      const el = document.getElementById(`bbs-row-${targetItemId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setHighlightedRowId(targetItemId);
      setHighlightPhase('solid');

      // แสดงไฟนิ่งชัดเจน 2.2 วินาที แล้วกระพริบเตือน 3 รอบก่อนจางหายไปอัตโนมัติ
      const tBlink = setTimeout(() => {
        setHighlightPhase('blinking');
      }, 2200);
      const tClear = setTimeout(() => {
        setHighlightedRowId(null);
        setHighlightPhase('idle');
      }, 4150);
      highlightTimersRef.current.push(tBlink, tClear);
    };

    const tStart = setTimeout(triggerHighlight, needResetFilter || rebarSubTab !== 'bbs' ? 120 : 20);
    highlightTimersRef.current.push(tStart);
  };

  // ซิงก์แท็บปัจจุบันลง localStorage และ URL hash ทันทีที่เปลี่ยนแท็บ
  useEffect(() => {
    if (activeTab) {
      localStorage.setItem('yutthakan_admin_tab', activeTab);
      if (window.location.hash !== `#admin-${activeTab}`) {
        window.location.hash = `#admin-${activeTab}`;
      }
    }
  }, [activeTab]);

  useEffect(() => {
    if (rebarSubTab) {
      localStorage.setItem('yutthakan_rebar_subtab', rebarSubTab);
    }
  }, [rebarSubTab]);

  useEffect(() => {
    if (initialTab && initialTab !== activeTab && !window.location.hash.startsWith('#admin-')) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Data states
  const [projects, setProjects] = useState([]);
  const [profile, setProfile] = useState(null);
  const [messages, setMessages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [siteLogs, setSiteLogs] = useState([]);
  const [systemStatus, setSystemStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Rebar Cut List & Offcut Inventory State (Requirements 4, 5, 7, 8, 9)
  const [rebarItems, setRebarItems] = useState([]);
  const [rebarOffcuts, setRebarOffcuts] = useState([]);
  const [rebarSummary, setRebarSummary] = useState(null);
  const [rebarLoading, setRebarLoading] = useState(false);
  const [rebarAutoSync, setRebarAutoSync] = useState(false);
  const [isRebarEditorOpen, setIsRebarEditorOpen] = useState(false);
  const [editingRebarItem, setEditingRebarItem] = useState(null);
  const [rebarForm, setRebarForm] = useState({
    group: 'งานโครงสร้างทั่วไป',
    label: '',
    materialCategory: 'rebar', // 'rebar', 'concrete', 'beam', 'plate', 'box_c_pipe', 'pvc', 'wall_finish', 'ceiling', 'area_sqm'
    concreteWidth: 0.50,
    concreteLength: 4.00,
    concreteDepth: 0.50,
    concreteStrength: '240 ksc',
    concreteWastePercent: 5.0,
    // รายการหักช่องเปิดประตู/หน้าต่างแบบ กว้าง x สูง x จำนวน (ใช้ร่วมกันได้ทั้ง ผนัง/ฝ้า/ตร.ม.)
    openingItems: [],
    // งานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (wall_finish)
    wallLength: 4.0,
    wallHeight: 3.0,
    openingAreaSqm: 0,
    includeBrick: true,
    brickType: 'aac_7_5',
    brickWastePercent: 5,
    includePlaster: true,
    plasterType: 'plaster_aac',
    plasterSides: 2,
    plasterThicknessCm: 1.0,
    plasterWastePercent: 5,
    includePaint: true,
    paintType: 'acrylic_interior',
    paintSides: 2,
    primerCoats: 1,
    topCoats: 2,
    paintWastePercent: 5,
    // งานฝ้าเพดาน (ceiling)
    ceilingWidth: 4.0,
    ceilingLength: 4.0,
    ceilingType: 'gypsum_9mm_smooth',
    ceilingWastePercent: 5,
    includeCeilingPaint: true,
    ceilingPrimerCoats: 1,
    ceilingPaintCoats: 2,
    // งานคิดเป็นตารางเมตร (area_sqm)
    areaWorkType: 'wall_sqm',
    areaWidth: 4.0,
    areaHeight: 3.0,
    areaSides: 1,
    areaWastePercent: 0,
    rebarType: 'DB20',
    standardLength: 12,
    cutLength: 6.0,
    quantity: 1,
    usedFor: '',
    note: '',
    isReusedOffcut: false,
    reusedOffcutId: '',
    reusedOffcutIds: [],
    useCustomPiecesPerBar: false,
    customPiecesPerBar: 1,
    // 1D Combo Nesting (ตัดผสม 2 ความยาวในเส้นเดียวจากเศษที่ตั้งใจเหลือไว้)
    enableComboCut: false,
    comboGroup: '',
    comboLabel: '',
    comboCutLength: 0,
    comboNote: '',
    // Category specific
    subCategory: 'H-Beam',
    customType: false,
    customSize: '',
    customWeight: '',
    plateWidth: 300,
    plateLength: 300,
    plateThickness: 6,
    plateWeightKg: 4.24,
    jboltSize: 'DB16',
    jboltLength: 0.40,
    jboltQtyPerPlate: 4,
    nutQtyPerPlate: 4,
    washerQtyPerPlate: 4,
    pvcType: 'pipe',
    fittingName: 'ข้อต่อตรง',
    fittingSize: '2"'
  });

  // Project Editor State
  const [editingProject, setEditingProject] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [compressing, setCompressing] = useState(false);

  // Category Editor State
  const [newCategoryName, setNewCategoryName] = useState('');

  // Message Detail & Lightbox State
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState(null);

  // Private Vault State (PIN: 0966390496)
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [vaultPinInput, setVaultPinInput] = useState('');
  const [showVaultPin, setShowVaultPin] = useState(false);
  const [vaultPinError, setVaultPinError] = useState('');
  const [vaultSessionExpired, setVaultSessionExpired] = useState(false);
  const [vaultItems, setVaultItems] = useState([]);
  const [newVaultItem, setNewVaultItem] = useState({ label: '', emailOrId: '', note: '' });
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [newPinValue, setNewPinValue] = useState('');
  const [copyFeedback, setCopyFeedback] = useState(null);

  // Site Log Editor State
  const [editingSiteLog, setEditingSiteLog] = useState(null);
  const [isSiteLogEditorOpen, setIsSiteLogEditorOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Load Data on Open
  useEffect(() => {
    if (isOpen) {
      loadAllData();
    }
  }, [isOpen]);

  // Real-Time Polling for Rebar Sync (Every 15s when enabled and tab is visible — ประหยัด Bandwidth 90%+)
  useEffect(() => {
    if (!isOpen || activeTab !== 'rebar' || !rebarAutoSync) return;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadRebarData(false);
    }, 15000);
    return () => clearInterval(interval);
  }, [isOpen, activeTab, rebarAutoSync]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [projs, prof, msgs, cats, logs, sys] = await Promise.all([
        api.getProjects().catch(() => []),
        api.getProfile().catch(() => null),
        api.getMessages().catch(() => []),
        api.getCategories().catch(() => []),
        api.getSiteLogs(true).catch(() => []),
        api.getSystemStatus().catch(() => null)
      ]);
      setProjects(projs || []);
      if (prof) setProfile(prof);
      setMessages(msgs || []);
      setCategories(cats || []);
      setSiteLogs(logs || []);
      setSystemStatus(sys);
      loadRebarData(false);
    } catch (err) {
      showFeedback('error', 'โหลดข้อมูลไม่สำเร็จ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadRebarData = async (showSpinner = true) => {
    if (showSpinner) setRebarLoading(true);
    try {
      const [items, offcuts, summary] = await Promise.all([
        api.getRebarItems().catch(() => []),
        api.getRebarOffcuts().catch(() => []),
        api.getRebarSummary().catch(() => null)
      ]);
      setRebarItems(items || []);
      setRebarOffcuts(offcuts || []);
      setRebarSummary(summary);
    } catch (err) {
      console.error('Failed to load rebar:', err);
    } finally {
      if (showSpinner) setRebarLoading(false);
    }
  };

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // ========================================================
  // REBAR & OFFCUT HANDLERS (Requirements 4, 5, 7, 8, 9)
  // Added UI state for grouping and offcut type filtering
  const [groupByBase, setGroupByBase] = useState('all'); // 'all', 'foundation', 'column', etc.
  const [offcutFilterType, setOffcutFilterType] = useState(''); // e.g., 'DB20'

  // รายการที่แสดงตรงตามหมวดที่กำลังคลิกดู (ข้อ 3: ดูฝ้าก็เห็นฝ้า ดูตร.ม.ก็เห็นตร.ม. ไม่ปนรายการเหล็ก!)
  const activeTabItems = React.useMemo(() => {
    if (summaryTabFilter === 'all') return rebarItems;
    return rebarItems.filter(it => (it.materialCategory || 'rebar') === summaryTabFilter);
  }, [rebarItems, summaryTabFilter]);

  // รายชื่อกลุ่ม/หมวดทั้งหมดที่มีในหมวดที่กำลังเปิดดู
  const availableRebarGroups = React.useMemo(() => {
    const groups = new Set();
    activeTabItems.forEach(item => {
      const g = (item.group || item.category || '').trim();
      if (g) groups.add(g);
    });
    return Array.from(groups);
  }, [activeTabItems]);

  // รายชื่อขนาดเหล็ก/ชนิดวัสดุในหมวดที่กำลังเปิดดู
  const availableRebarSizes = React.useMemo(() => {
    const sizes = new Set();
    activeTabItems.forEach(item => {
      const s = (item.rebarType || item.barType || '').toUpperCase().trim();
      if (s) sizes.add(s);
    });
    return Array.from(sizes).sort((a, b) => getRebarSortRank(a) - getRebarSortRank(b));
  }, [activeTabItems]);

  // Helper แยกรหัสเบอร์ NO แบบแม่นยำ (แยก NO.9 ออกจาก NO.99 ได้ 100%)
  const extractNoCode = (groupText = '') => {
    const m = String(groupText || '').match(/(?:^|\s)(NO\.?\s*[A-Za-z0-9_-]+)\s*$/i);
    if (!m) return '';
    return m[1].replace(/^NO\.?\s*/i, 'NO.').toUpperCase();
  };

  const CATEGORY_DISPLAY_NAMES = {
    all: 'ทุกหมวดวัสดุ',
    rebar: 'เหล็กเส้น',
    concrete: 'ปูนคอนกรีต',
    wall_finish: 'ผนังก่อ-ฉาบ-ทาสี',
    ceiling: 'ฝ้าเพดาน',
    area_sqm: 'คิดเป็นตารางเมตร',
    beam: 'เหล็กบีม',
    plate: 'เหล็กเพลท',
    box_c_pipe: 'เหล็กรูปพรรณ',
    pvc: 'ท่อ PVC'
  };

  const getDefaultGroupForCategory = (cat) => {
    const firstExisting = rebarItems.find(it => (it.materialCategory || 'rebar') === cat);
    if (firstExisting?.group || firstExisting?.category) {
      return (firstExisting.group || firstExisting.category).trim();
    }
    if (cat === 'ceiling') return 'งานฝ้าเพดาน NO.8';
    if (cat === 'wall_finish') return 'งานผนังก่อ-ฉาบ-ทาสี NO.7';
    if (cat === 'area_sqm') return 'งานคิดเป็นตารางเมตร NO.9';
    if (cat === 'concrete') return 'งานคอนกรีต NO.1';
    if (cat === 'pvc') return 'งานสุขาภิบาล/ท่อ NO.6';
    if (cat === 'beam' || cat === 'plate' || cat === 'box_c_pipe') return 'งานโครงสร้างเหล็ก NO.5';
    return 'งานเสา NO.2';
  };

  // แผนที่เบอร์ NO -> ชื่อหมวดเต็ม แยกอิสระตาม materialCategory ที่กำลังเลือกในฟอร์ม (ข้อ 4!)
  const activeFormCategory = rebarForm.materialCategory || 'rebar';
  const categoryNoGroupMap = React.useMemo(() => {
    const map = new Map();
    rebarItems.forEach((it) => {
      if ((it.materialCategory || 'rebar') !== activeFormCategory) return;
      const g = (it.group || it.category || '').trim();
      const code = extractNoCode(g);
      if (code && !map.has(code)) {
        map.set(code, g);
      }
    });
    return map;
  }, [rebarItems, activeFormCategory]);

  const applyNoCodeToFormGroup = (rawInput) => {
    const trimmed = String(rawInput || '').trim();
    const curGroup = rebarForm.group || '';
    const m = curGroup.match(/(?:^|\s)NO\.?\s*[A-Za-z0-9_-]*\s*$/i);
    const base = m ? curGroup.slice(0, m.index).trim() : curGroup.trim();
    if (!trimmed) {
      setRebarForm({ ...rebarForm, group: base });
      return;
    }
    const formatted = /^NO\.?/i.test(trimmed)
      ? trimmed.replace(/^NO\.?\s*/i, 'NO.').toUpperCase()
      : `NO.${trimmed.toUpperCase()}`;
    const matchedInCategory = categoryNoGroupMap.get(formatted);
    if (matchedInCategory) {
      setRebarForm({ ...rebarForm, group: matchedInCategory });
    } else {
      setRebarForm({ ...rebarForm, group: base ? `${base} ${formatted}` : formatted });
    }
  };

  const buildDefaultFormForCategory = (cat = 'rebar') => {
    const targetCat = cat === 'all' ? 'rebar' : cat;
    let defaultType = 'DB20';
    let defaultStdLen = 12;
    let defaultSub = 'H-Beam';
    if (targetCat === 'concrete') {
      defaultType = '240 ksc';
      defaultStdLen = 0;
    } else if (targetCat === 'wall_finish') {
      defaultType = 'อิฐมวลเบา 7.5 ซม. + ฉาบ2ด้าน + สี2ด้าน';
      defaultStdLen = 0;
    } else if (targetCat === 'ceiling') {
      defaultType = 'ฝ้าฉาบเรียบ 9มม. + ทาสี';
      defaultStdLen = 0;
    } else if (targetCat === 'area_sqm') {
      defaultType = 'ผนัง (ตร.ม.)';
      defaultStdLen = 0;
    } else if (targetCat === 'beam') {
      defaultType = 'H 100x50x5x7 mm.';
      defaultStdLen = 6;
      defaultSub = 'H-Beam';
    } else if (targetCat === 'plate') {
      defaultType = 'เพลท 300x300x6mm';
      defaultStdLen = 0;
    } else if (targetCat === 'box_c_pipe') {
      const firstShs = BOX_STANDARDS.find(b => b.subType === 'SHS') || BOX_STANDARDS[0];
      defaultType = firstShs?.label || firstShs?.size || 'SHS 50x50x2.3 mm.';
      defaultStdLen = 6;
      defaultSub = 'SHS';
    } else if (targetCat === 'pvc') {
      const defPvc = PVC_85_STANDARDS[5] || PVC_85_STANDARDS[0];
      defaultType = defPvc?.label || defPvc?.size || 'ท่อPVC 2" (OD 60mm. หนา 2.9mm.) คลาส 8.5';
      defaultStdLen = 4;
      defaultSub = 'pipe_85';
    }
    return {
      group: getDefaultGroupForCategory(targetCat),
      label: '',
      materialCategory: targetCat,
      rebarType: defaultType,
      standardLength: defaultStdLen,
      cutLength: 6.0,
      quantity: 1,
      usedFor: '',
      note: '',
      isReusedOffcut: false,
      reusedOffcutId: '',
      reusedOffcutIds: [],
      useCustomPiecesPerBar: false,
      customPiecesPerBar: 1,
      enableComboCut: false,
      comboGroup: '',
      comboLabel: '',
      comboCutLength: 0,
      comboNote: '',
      subCategory: defaultSub,
      customType: false,
      customSize: '',
      customWeight: '',
      plateWidth: 300,
      plateLength: 300,
      plateThickness: 6,
      plateWeightKg: 4.24,
      jboltSize: 'DB16',
      jboltLength: 0.40,
      jboltQtyPerPlate: 4,
      nutQtyPerPlate: 4,
      washerQtyPerPlate: 4,
      pvcType: 'pipe',
      fittingName: 'ข้อต่อตรง',
      fittingSize: '2"',
      concreteWidth: 0.50,
      concreteLength: 4.00,
      concreteDepth: 0.50,
      concreteStrength: '240 ksc',
      concreteWastePercent: 5.0,
      openingItems: [],
      wallLength: 4.0,
      wallHeight: 3.0,
      openingAreaSqm: 0,
      includeBrick: true,
      brickType: 'aac_7_5',
      brickWastePercent: 5,
      includePlaster: true,
      plasterType: 'plaster_aac',
      plasterSides: 2,
      plasterThicknessCm: 1.0,
      plasterWastePercent: 5,
      includePaint: true,
      paintType: 'acrylic_interior',
      paintSides: 2,
      primerCoats: 1,
      topCoats: 2,
      paintWastePercent: 5,
      ceilingWidth: 4.0,
      ceilingLength: 4.0,
      ceilingType: 'gypsum_9mm_smooth',
      ceilingWastePercent: 5,
      includeCeilingPaint: true,
      ceilingPrimerCoats: 1,
      ceilingPaintCoats: 2,
      areaWorkType: 'wall_sqm',
      areaWidth: 4.0,
      areaHeight: 3.0,
      areaSides: 1,
      areaWastePercent: 0
    };
  };

  const openEditRebarItem = (item) => {
    const groupName = item.group || item.category || 'งานโครงสร้างทั่วไป';
    const label = item.label || item.member || 'ชิ้นส่วน';
    const barType = item.rebarType || item.barType || 'DB20';
    const stdLen = item.standardLength || 12;
    const cutLen = item.cutLength || 0;
    const savedOpenings = Array.isArray(item.openingItems) ? item.openingItems : [];
    setEditingRebarItem(item);
    setRebarForm({
      ...buildDefaultFormForCategory(item.materialCategory || 'rebar'),
      group: groupName,
      label,
      materialCategory: item.materialCategory || 'rebar',
      rebarType: barType,
      standardLength: stdLen,
      cutLength: cutLen,
      quantity: item.quantity || 1,
      usedFor: item.usedFor || '',
      note: item.note || '',
      isReusedOffcut: Boolean(item.isReusedOffcut),
      reusedOffcutId: item.reusedOffcutId || item.offcutAllocations?.[0]?.offcutId || '',
      reusedOffcutIds: Array.from(new Set([
        ...(Array.isArray(item.offcutAllocations) ? item.offcutAllocations.map(a => a.offcutId) : []),
        ...(Array.isArray(item.reusedOffcutIds) ? item.reusedOffcutIds : []),
        ...(item.reusedOffcutId ? [item.reusedOffcutId] : [])
      ].filter(Boolean))),
      useCustomPiecesPerBar: Boolean(item.useCustomPiecesPerBar),
      customPiecesPerBar: Number(item.customPiecesPerBar) || Number(item.piecesPerBar) || Number(item.piecesPerStandardBar) || 1,
      subCategory: item.subCategory || 'H-Beam',
      customType: Boolean(item.customType),
      customSize: item.customSize || '',
      customWeight: item.customWeight || '',
      plateWidth: item.plateWidth || 300,
      plateLength: item.plateLength || 300,
      plateThickness: item.plateThickness || 6,
      plateWeightKg: item.plateWeightKg || 4.24,
      jboltSize: item.jboltSize || 'DB16',
      jboltLength: item.jboltLength || 0.40,
      jboltQtyPerPlate: item.jboltQtyPerPlate || 4,
      nutQtyPerPlate: item.nutQtyPerPlate || 4,
      washerQtyPerPlate: item.washerQtyPerPlate || 4,
      pvcType: item.pvcType || 'pipe',
      fittingName: item.fittingName || 'ข้อต่อตรง',
      fittingSize: item.fittingSize || '2"',
      concreteWidth: item.concreteWidth || 0.50,
      concreteLength: item.concreteLength || 4.00,
      concreteDepth: item.concreteDepth || item.concreteHeight || 0.50,
      concreteStrength: item.concreteStrength || '240 ksc',
      concreteWastePercent: item.concreteWastePercent !== undefined ? item.concreteWastePercent : (item.wastePercent !== undefined ? item.wastePercent : 5.0),
      openingItems: savedOpenings,
      openingAreaSqm: item.openingAreaSqm || 0,
      wallLength: item.wallLength || 4.0,
      wallHeight: item.wallHeight || 3.0,
      includeBrick: item.includeBrick !== undefined ? Boolean(item.includeBrick) : true,
      brickType: item.brickType || 'aac_7_5',
      brickWastePercent: item.brickWastePercent !== undefined ? item.brickWastePercent : 5,
      includePlaster: item.includePlaster !== undefined ? Boolean(item.includePlaster) : true,
      plasterType: item.plasterType || 'plaster_aac',
      plasterSides: item.plasterSides || 2,
      plasterThicknessCm: item.plasterThicknessCm || 1.0,
      plasterWastePercent: item.plasterWastePercent !== undefined ? item.plasterWastePercent : 5,
      includePaint: item.includePaint !== undefined ? Boolean(item.includePaint) : true,
      paintType: item.paintType || 'acrylic_interior',
      paintSides: item.paintSides || 2,
      primerCoats: item.primerCoats !== undefined ? item.primerCoats : 1,
      topCoats: item.topCoats !== undefined ? item.topCoats : 2,
      paintWastePercent: item.paintWastePercent !== undefined ? item.paintWastePercent : 5,
      ceilingWidth: item.ceilingWidth || 4.0,
      ceilingLength: item.ceilingLength || 4.0,
      ceilingType: item.ceilingType || 'gypsum_9mm_smooth',
      ceilingWastePercent: item.ceilingWastePercent !== undefined ? item.ceilingWastePercent : 5,
      includeCeilingPaint: item.includeCeilingPaint !== undefined ? Boolean(item.includeCeilingPaint) : true,
      ceilingPrimerCoats: item.ceilingPrimerCoats !== undefined ? item.ceilingPrimerCoats : 1,
      ceilingPaintCoats: item.ceilingPaintCoats !== undefined ? item.ceilingPaintCoats : 2,
      areaWorkType: item.areaWorkType || 'wall_sqm',
      areaWidth: item.areaWidth || 4.0,
      areaHeight: item.areaHeight || 3.0,
      areaSides: item.areaSides || 1,
      areaWastePercent: item.areaWastePercent !== undefined ? item.areaWastePercent : 0
    });
    setIsRebarEditorOpen(true);
  };

  // ตารางกรอกช่องเปิด ประตู-หน้าต่าง หักออก กว้าง × สูง × จำนวน (ใช้ร่วมกันใน ผนัง / ฝ้า / ตร.ม.)
  const handleUpdateOpeningItems = (nextList) => {
    const totalArea = sumOpeningItemsArea(nextList, 0);
    setRebarForm(prev => ({
      ...prev,
      openingItems: nextList,
      openingAreaSqm: totalArea
    }));
  };

  const renderOpeningsEditor = (titleText = '🚪 รายการหักช่องเปิดประตู / หน้าต่าง (กว้าง × สูง × จำนวน)') => {
    const list = Array.isArray(rebarForm.openingItems) ? rebarForm.openingItems : [];
    const totalDeduct = sumOpeningItemsArea(list, rebarForm.openingAreaSqm);
    const addOpeningRow = (kind, label, width, height) => {
      const nextIdx = list.length + 1;
      handleUpdateOpeningItems([
        ...list,
        { id: `op-${Date.now()}-${nextIdx}`, kind, label, width, height, qty: 1 }
      ]);
    };
    const updateRow = (idx, field, val) => {
      const next = list.map((row, i) => i === idx ? { ...row, [field]: val } : row);
      handleUpdateOpeningItems(next);
    };
    const removeRow = (idx) => {
      const next = list.filter((_, i) => i !== idx);
      handleUpdateOpeningItems(next);
    };
    return (
      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/70 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-rose-800 dark:text-rose-300">{titleText}</span>
          <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400">
            หักออกรวม: -{totalDeduct.toFixed(2)} ตร.ม.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <button
            type="button"
            onClick={() => addOpeningRow('door', `ประตู D${list.filter(x => x.kind === 'door').length + 1}`, 0.80, 2.00)}
            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold"
          >
            + ประตู 0.8×2.0
          </button>
          <button
            type="button"
            onClick={() => addOpeningRow('door', `ประตู D${list.filter(x => x.kind === 'door').length + 1}`, 0.90, 2.00)}
            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold"
          >
            + ประตู 0.9×2.0
          </button>
          <button
            type="button"
            onClick={() => addOpeningRow('window', `หน้าต่าง W${list.filter(x => x.kind === 'window').length + 1}`, 1.20, 1.10)}
            className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-bold"
          >
            + หน้าต่าง 1.2×1.1
          </button>
          <button
            type="button"
            onClick={() => addOpeningRow('window', `หน้าต่าง W${list.filter(x => x.kind === 'window').length + 1}`, 1.50, 1.20)}
            className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-bold"
          >
            + หน้าต่าง 1.5×1.2
          </button>
          <button
            type="button"
            onClick={() => addOpeningRow('opening', `ช่องเปิด #${list.length + 1}`, 1.00, 1.00)}
            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold"
          >
            + ช่องเปิดกำหนดเอง
          </button>
          {list.length > 0 && (
            <button
              type="button"
              onClick={() => handleUpdateOpeningItems([])}
              className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold ml-auto"
            >
              ล้างทั้งหมด
            </button>
          )}
        </div>

        {list.length > 0 ? (
          <div className="space-y-1.5 pt-1">
            <div className="grid grid-cols-12 gap-1.5 text-[10px] font-bold text-slate-500 px-1">
              <div className="col-span-4">ชื่อประตู / หน้าต่าง</div>
              <div className="col-span-2 text-center">กว้าง (ม.)</div>
              <div className="col-span-2 text-center">สูง (ม.)</div>
              <div className="col-span-2 text-center">จำนวน</div>
              <div className="col-span-2 text-right">หัก (ตร.ม.)</div>
            </div>
            {list.map((op, idx) => {
              const rowArea = Number(((Number(op.width) || 0) * (Number(op.height) || 0) * (parseInt(op.qty) || 0)).toFixed(2));
              return (
                <div key={op.id || idx} className="grid grid-cols-12 gap-1.5 items-center bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <input
                    type="text"
                    value={op.label || ''}
                    onChange={(e) => updateRow(idx, 'label', e.target.value)}
                    placeholder="ประตู/หน้าต่าง"
                    className="col-span-4 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={op.width ?? ''}
                    onChange={(e) => updateRow(idx, 'width', Number(e.target.value))}
                    className="col-span-2 px-1.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-center"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={op.height ?? ''}
                    onChange={(e) => updateRow(idx, 'height', Number(e.target.value))}
                    className="col-span-2 px-1.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-center"
                  />
                  <input
                    type="number"
                    min="1"
                    value={op.qty ?? 1}
                    onChange={(e) => updateRow(idx, 'qty', Math.max(0, parseInt(e.target.value) || 0))}
                    className="col-span-2 px-1.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-center"
                  />
                  <div className="col-span-2 flex items-center justify-end gap-1">
                    <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400">-{rowArea}</span>
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                      title="ลบช่องเปิดนี้"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 pt-0.5">
            <span>ยังไม่ได้เพิ่มประตู/หน้าต่างหักออก (กดปุ่มด้านบนเพื่อเพิ่มเป็น กว้าง × สูง × จำนวน หรือใส่พื้นที่รวมเองได้)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={rebarForm.openingAreaSqm ?? 0}
              onChange={(e) => setRebarForm({ ...rebarForm, openingAreaSqm: Math.max(0, Number(e.target.value)) })}
              className="w-20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-center text-rose-600 shrink-0"
              title="กรอกพื้นที่หักออกรวมโดยตรง (ตร.ม.)"
            />
          </div>
        )}
      </div>
    );
  };

  // ฟังก์ชันคำนวณสรุปการสั่งเหล็กมาตรฐานแยกขนาด 6m / 10m / 12m และน้ำหนัก (ข้อกำหนด 9, 10, 11, 12)
  const calculateRebarSizeBreakdown = React.useCallback((items) => {
    const map = {};
    items.forEach(item => {
      const type = (item.rebarType || item.barType || 'DB20').toUpperCase().trim();
      const stdLen = Number(item.standardLength) || 12;
      const cutLen = Number(item.cutLength) || 0;
      const qty = Number(item.quantity) || 1;
      const unitWeight = REBAR_WEIGHTS[type] || 2.47;
      const rawBars = item.standardBarsNeeded !== undefined ? Number(item.standardBarsNeeded) : (Number(item.barsNeeded) || 0);
      const isNoNewBar = Boolean(item.isComboSecondary || (item.isReusedOffcut && !(rawBars > 0)));
      const barsNeeded = isNoNewBar ? 0 : rawBars;
      const cutMeters = cutLen * qty;
      const cutWeightKg = cutMeters * unitWeight;

      if (!map[type]) {
        map[type] = {
          type,
          bars6m: 0,
          bars10m: 0,
          bars12m: 0,
          barsOther: 0,
          totalBars: 0,
          totalCutMeters: 0,
          totalCutWeightKg: 0,
          unitWeight
        };
      }

      if (!isNoNewBar) {
        if (stdLen === 6) map[type].bars6m += barsNeeded;
        else if (stdLen === 10) map[type].bars10m += barsNeeded;
        else if (stdLen === 12) map[type].bars12m += barsNeeded;
        else map[type].barsOther += barsNeeded;
        map[type].totalBars += barsNeeded;
      }

      map[type].totalCutMeters += cutMeters;
      map[type].totalCutWeightKg += cutWeightKg;
    });

    const rows = Object.values(map).sort((a, b) => getRebarSortRank(a.type) - getRebarSortRank(b.type));

    const grand = rows.reduce((acc, r) => ({
      bars6m: acc.bars6m + r.bars6m,
      bars10m: acc.bars10m + r.bars10m,
      bars12m: acc.bars12m + r.bars12m,
      barsOther: acc.barsOther + r.barsOther,
      totalBars: acc.totalBars + r.totalBars,
      totalCutMeters: acc.totalCutMeters + r.totalCutMeters,
      totalCutWeightKg: acc.totalCutWeightKg + r.totalCutWeightKg
    }), { bars6m: 0, bars10m: 0, bars12m: 0, barsOther: 0, totalBars: 0, totalCutMeters: 0, totalCutWeightKg: 0 });

    return { rows, grand };
  }, []);

  // สรุปยอดรวมทั้งหมดทั้งโครงการ (Grand Total - ข้อกำหนด 12)
  const allProjectRebarSummary = React.useMemo(() => {
    return calculateRebarSizeBreakdown(rebarItems);
  }, [rebarItems, calculateRebarSizeBreakdown]);

  // สรุปเฉพาะหมวดที่เลือก (ข้อกำหนด 11)
  const filteredCategorySummary = React.useMemo(() => {
    let list = rebarItems;
    if (selectedRebarGroup !== 'ทั้งหมด') {
      list = list.filter(item => (item.group || item.category || 'งานโครงสร้างทั่วไป') === selectedRebarGroup);
    }
    if (selectedRebarSize !== 'ทั้งหมด') {
      list = list.filter(item => (item.rebarType || item.barType || '').toUpperCase() === selectedRebarSize);
    }
    return calculateRebarSizeBreakdown(list);
  }, [rebarItems, selectedRebarGroup, selectedRebarSize, calculateRebarSizeBreakdown]);

  // สรุปแยกแต่ละหมวดหมู่วัสดุอย่างเป็นสัดส่วน ไม่รวมปนกัน (รองรับการกรองตามหมวดงานที่เลือกด้วย!)
  const categorySummaries = React.useMemo(() => {
    const groupScopedItems = selectedRebarGroup === 'ทั้งหมด'
      ? rebarItems
      : rebarItems.filter(it => (it.group || it.category || 'งานโครงสร้างทั่วไป') === selectedRebarGroup);

    // 1. งานเหล็กเส้น
    const rebarList = groupScopedItems.filter(it => (it.materialCategory || 'rebar') === 'rebar');
    const rebarSummary = calculateRebarSizeBreakdown(rebarList);

    // 2. งานปูนคอนกรีต
    const concreteList = groupScopedItems.filter(it => it.materialCategory === 'concrete');
    const concreteMap = {};
    concreteList.forEach(it => {
      const key = it.concreteStrength || it.rebarType || '240 ksc';
      if (!concreteMap[key]) {
        concreteMap[key] = {
          strength: key,
          count: 0,
          netVolume: 0,
          wasteVolume: 0,
          totalVolume: 0,
          totalWeightKg: 0
        };
      }
      concreteMap[key].count += (it.quantity || 1);
      concreteMap[key].netVolume += (it.netVolume || 0);
      concreteMap[key].wasteVolume += (it.wasteVolume || 0);
      concreteMap[key].totalVolume += (it.totalVolume || 0);
      concreteMap[key].totalWeightKg += (it.totalWeightKg || 0);
    });
    const concreteRows = Object.values(concreteMap);
    const concreteGrand = concreteRows.reduce((acc, r) => ({
      count: acc.count + r.count,
      netVolume: Number((acc.netVolume + r.netVolume).toFixed(3)),
      wasteVolume: Number((acc.wasteVolume + r.wasteVolume).toFixed(3)),
      totalVolume: Number((acc.totalVolume + r.totalVolume).toFixed(3)),
      totalWeightKg: Number((acc.totalWeightKg + r.totalWeightKg).toFixed(2))
    }), { count: 0, netVolume: 0, wasteVolume: 0, totalVolume: 0, totalWeightKg: 0 });

    // 3. งานเหล็กบีม
    const beamList = groupScopedItems.filter(it => it.materialCategory === 'beam');
    const beamMap = {};
    beamList.forEach(it => {
      const key = it.rebarType || it.barType || 'H-Beam';
      if (!beamMap[key]) {
        beamMap[key] = { size: key, bars6m: 0, bars9m: 0, bars12m: 0, totalBars: 0, totalMeters: 0, totalWeightKg: 0 };
      }
      const bars = it.barsNeeded || 0;
      const std = Number(it.standardLength) || 6;
      if (std === 6) beamMap[key].bars6m += bars;
      else if (std === 9) beamMap[key].bars9m += bars;
      else beamMap[key].bars12m += bars;
      beamMap[key].totalBars += bars;
      beamMap[key].totalMeters += (it.totalCutLength || 0);
      beamMap[key].totalWeightKg += (it.totalWeightKg || 0);
    });
    const beamRows = Object.values(beamMap);
    const beamGrand = beamRows.reduce((acc, r) => ({
      totalBars: acc.totalBars + r.totalBars,
      totalMeters: Number((acc.totalMeters + r.totalMeters).toFixed(2)),
      totalWeightKg: Number((acc.totalWeightKg + r.totalWeightKg).toFixed(2))
    }), { totalBars: 0, totalMeters: 0, totalWeightKg: 0 });

    // 4. งานเหล็กเพลท & J-Bolt
    const plateList = groupScopedItems.filter(it => it.materialCategory === 'plate');
    const plateMap = {};
    plateList.forEach(it => {
      const key = it.rebarType || `${it.plateWidth}x${it.plateLength}x${it.plateThickness}mm`;
      if (!plateMap[key]) {
        plateMap[key] = {
          size: key,
          quantity: 0,
          plateWeightKg: 0,
          jboltSpec: `${it.jboltSize || 'DB16'} ยาว ${it.jboltLength || 0.4}m`,
          totalJBolts: 0,
          totalJBoltWeightKg: 0,
          totalNuts: 0,
          totalWashers: 0,
          totalWeightKg: 0
        };
      }
      plateMap[key].quantity += (it.quantity || 1);
      plateMap[key].plateWeightKg += (it.totalPlateWeightKg || 0);
      plateMap[key].totalJBolts += (it.totalJBolts || 0);
      plateMap[key].totalJBoltWeightKg += (it.totalJBoltWeightKg || 0);
      plateMap[key].totalNuts += (it.totalNuts || 0);
      plateMap[key].totalWashers += (it.totalWashers || 0);
      plateMap[key].totalWeightKg += (it.totalWeightKg || 0);
    });
    const plateRows = Object.values(plateMap);
    const plateGrand = plateRows.reduce((acc, r) => ({
      quantity: acc.quantity + r.quantity,
      plateWeightKg: Number((acc.plateWeightKg + r.plateWeightKg).toFixed(2)),
      totalJBolts: acc.totalJBolts + r.totalJBolts,
      totalJBoltWeightKg: Number((acc.totalJBoltWeightKg + r.totalJBoltWeightKg).toFixed(2)),
      totalNuts: acc.totalNuts + r.totalNuts,
      totalWashers: acc.totalWashers + r.totalWashers,
      totalWeightKg: Number((acc.totalWeightKg + r.totalWeightKg).toFixed(2))
    }), { quantity: 0, plateWeightKg: 0, totalJBolts: 0, totalJBoltWeightKg: 0, totalNuts: 0, totalWashers: 0, totalWeightKg: 0 });

    // 5. งานเหล็กรูปพรรณ (กล่อง/C/ท่อ)
    const boxList = groupScopedItems.filter(it => it.materialCategory === 'box_c_pipe');
    const boxMap = {};
    boxList.forEach(it => {
      const key = it.rebarType || 'เหล็กรูปพรรณ';
      if (!boxMap[key]) {
        boxMap[key] = { size: key, totalBars: 0, totalMeters: 0, totalWeightKg: 0 };
      }
      boxMap[key].totalBars += (it.barsNeeded || 0);
      boxMap[key].totalMeters += (it.totalCutLength || 0);
      boxMap[key].totalWeightKg += (it.totalWeightKg || 0);
    });
    const boxRows = Object.values(boxMap);
    const boxGrand = boxRows.reduce((acc, r) => ({
      totalBars: acc.totalBars + r.totalBars,
      totalMeters: Number((acc.totalMeters + r.totalMeters).toFixed(2)),
      totalWeightKg: Number((acc.totalWeightKg + r.totalWeightKg).toFixed(2))
    }), { totalBars: 0, totalMeters: 0, totalWeightKg: 0 });

    // 6. งานท่อ PVC & ข้อต่อ
    const pvcList = groupScopedItems.filter(it => it.materialCategory === 'pvc');
    const pvcMap = {};
    pvcList.forEach(it => {
      const key = it.rebarType || 'ท่อ PVC';
      const isFit = it.pvcType === 'fitting' || it.pvcType === 'valve';
      if (!pvcMap[key]) {
        pvcMap[key] = { name: key, isFitting: isFit, bars4m: 0, pieces: 0, totalMeters: 0, totalWeightKg: 0 };
      }
      if (isFit) {
        pvcMap[key].pieces += (it.quantity || 1);
      } else {
        pvcMap[key].bars4m += (it.barsNeeded || 0);
        pvcMap[key].totalMeters += (it.totalCutLength || 0);
        pvcMap[key].totalWeightKg += (it.totalWeightKg || 0);
      }
    });
    const pvcRows = Object.values(pvcMap);

    // 7. งานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (Wall Masonry / Plaster / Paint)
    const wallList = groupScopedItems.filter(it => it.materialCategory === 'wall_finish');
    const brickMap = {};
    const plasterMap = {};
    const paintMap = {};
    const wallGrand = {
      itemCount: wallList.length,
      netWallAreaSqm: 0,
      totalBrickAreaSqm: 0,
      totalBrickQty: 0,
      totalMortarBags: 0,
      totalMortarSandCum: 0,
      totalWallDeadLoadKg: 0,
      totalPlasterAreaSqm: 0,
      totalPlasterBags: 0,
      totalPlasterSandCum: 0,
      totalPaintAreaSqm: 0,
      totalPrimerGallons: 0,
      totalTopGallons: 0,
      totalPaintGallons: 0,
      totalPaintBuckets: 0
    };
    wallList.forEach(it => {
      const wf = calculateWallFinishTakeoff(it);
      wallGrand.netWallAreaSqm = Number((wallGrand.netWallAreaSqm + wf.netWallAreaSqm).toFixed(2));
      if (wf.includeBrick && wf.brickAreaSqm > 0) {
        if (!brickMap[wf.brickType]) {
          brickMap[wf.brickType] = {
            type: wf.brickType,
            label: wf.brickLabel,
            shortLabel: wf.brickShortLabel,
            unit: wf.brickUnit,
            mortarLabel: wf.mortarLabel,
            areaSqm: 0,
            qty: 0,
            mortarBags: 0,
            sandCum: 0,
            deadLoadKg: 0
          };
        }
        brickMap[wf.brickType].areaSqm = Number((brickMap[wf.brickType].areaSqm + wf.brickAreaSqm).toFixed(2));
        brickMap[wf.brickType].qty += wf.brickQty;
        brickMap[wf.brickType].mortarBags = Number((brickMap[wf.brickType].mortarBags + wf.mortarCementBags).toFixed(2));
        brickMap[wf.brickType].sandCum = Number((brickMap[wf.brickType].sandCum + wf.mortarSandCum).toFixed(3));
        brickMap[wf.brickType].deadLoadKg = Number((brickMap[wf.brickType].deadLoadKg + wf.wallDeadLoadKg).toFixed(1));
        wallGrand.totalBrickAreaSqm = Number((wallGrand.totalBrickAreaSqm + wf.brickAreaSqm).toFixed(2));
        wallGrand.totalBrickQty += wf.brickQty;
        wallGrand.totalMortarBags = Number((wallGrand.totalMortarBags + wf.mortarCementBags).toFixed(2));
        wallGrand.totalMortarSandCum = Number((wallGrand.totalMortarSandCum + wf.mortarSandCum).toFixed(3));
        wallGrand.totalWallDeadLoadKg = Number((wallGrand.totalWallDeadLoadKg + wf.wallDeadLoadKg).toFixed(1));
      }
      if (wf.includePlaster && wf.plasterAreaSqm > 0) {
        if (!plasterMap[wf.plasterType]) {
          plasterMap[wf.plasterType] = {
            type: wf.plasterType,
            label: wf.plasterLabel,
            shortLabel: wf.plasterShortLabel,
            bagWeightKg: wf.plasterBagWeightKg,
            areaSqm: 0,
            cementBags: 0,
            sandCum: 0
          };
        }
        plasterMap[wf.plasterType].areaSqm = Number((plasterMap[wf.plasterType].areaSqm + wf.plasterAreaSqm).toFixed(2));
        plasterMap[wf.plasterType].cementBags = Number((plasterMap[wf.plasterType].cementBags + wf.plasterCementBags).toFixed(2));
        plasterMap[wf.plasterType].sandCum = Number((plasterMap[wf.plasterType].sandCum + wf.plasterSandCum).toFixed(3));
        wallGrand.totalPlasterAreaSqm = Number((wallGrand.totalPlasterAreaSqm + wf.plasterAreaSqm).toFixed(2));
        wallGrand.totalPlasterBags = Number((wallGrand.totalPlasterBags + wf.plasterCementBags).toFixed(2));
        wallGrand.totalPlasterSandCum = Number((wallGrand.totalPlasterSandCum + wf.plasterSandCum).toFixed(3));
      }
      if (wf.includePaint && wf.paintAreaSqm > 0) {
        if (!paintMap[wf.paintType]) {
          paintMap[wf.paintType] = {
            type: wf.paintType,
            label: wf.paintLabel,
            shortLabel: wf.paintShortLabel,
            areaSqm: 0,
            primerGallons: 0,
            topGallons: 0,
            totalGallons: 0,
            primerBuckets: 0,
            topBuckets: 0,
            totalBuckets: 0
          };
        }
        paintMap[wf.paintType].areaSqm = Number((paintMap[wf.paintType].areaSqm + wf.paintAreaSqm).toFixed(2));
        paintMap[wf.paintType].primerGallons = Number((paintMap[wf.paintType].primerGallons + wf.primerGallons).toFixed(2));
        paintMap[wf.paintType].topGallons = Number((paintMap[wf.paintType].topGallons + wf.topCoatGallons).toFixed(2));
        paintMap[wf.paintType].totalGallons = Number((paintMap[wf.paintType].totalGallons + wf.totalPaintGallons).toFixed(2));
        paintMap[wf.paintType].primerBuckets = Number((paintMap[wf.paintType].primerGallons / 5).toFixed(2));
        paintMap[wf.paintType].topBuckets = Number((paintMap[wf.paintType].topGallons / 5).toFixed(2));
        paintMap[wf.paintType].totalBuckets = Number((paintMap[wf.paintType].totalGallons / 5).toFixed(2));
        wallGrand.totalPaintAreaSqm = Number((wallGrand.totalPaintAreaSqm + wf.paintAreaSqm).toFixed(2));
        wallGrand.totalPrimerGallons = Number((wallGrand.totalPrimerGallons + wf.primerGallons).toFixed(2));
        wallGrand.totalTopGallons = Number((wallGrand.totalTopGallons + wf.topCoatGallons).toFixed(2));
        wallGrand.totalPaintGallons = Number((wallGrand.totalPaintGallons + wf.totalPaintGallons).toFixed(2));
        wallGrand.totalPaintBuckets = Number((wallGrand.totalPaintGallons / 5).toFixed(2));
      }
    });

    // 8. งานฝ้าเพดาน (Ceiling)
    const ceilingList = groupScopedItems.filter(it => it.materialCategory === 'ceiling');
    const ceilingMap = {};
    const ceilingGrand = {
      itemCount: ceilingList.length,
      netAreaSqm: 0,
      totalAreaWithWaste: 0,
      boardQty: 0,
      frameBars: 0,
      wallAngleBars: 0,
      screwQty: 0,
      compoundKg: 0,
      paintGallons: 0,
      paintBuckets: 0
    };
    ceilingList.forEach(it => {
      const cf = calculateCeilingTakeoff(it);
      if (!ceilingMap[cf.ceilingType]) {
        ceilingMap[cf.ceilingType] = {
          type: cf.ceilingType,
          label: cf.ceilingLabel,
          shortLabel: cf.ceilingShortLabel,
          boardUnit: cf.boardUnit,
          frameLabel: cf.frameLabel,
          wallAngleLabel: cf.wallAngleLabel,
          netAreaSqm: 0,
          boardQty: 0,
          frameBars: 0,
          wallAngleBars: 0,
          screwQty: 0,
          compoundKg: 0,
          paintGallons: 0
        };
      }
      ceilingMap[cf.ceilingType].netAreaSqm = Number((ceilingMap[cf.ceilingType].netAreaSqm + cf.netCeilingAreaSqm).toFixed(2));
      ceilingMap[cf.ceilingType].boardQty += cf.boardQty;
      ceilingMap[cf.ceilingType].frameBars += cf.frameBars;
      ceilingMap[cf.ceilingType].wallAngleBars += cf.wallAngleBars;
      ceilingMap[cf.ceilingType].screwQty += cf.screwQty;
      ceilingMap[cf.ceilingType].compoundKg = Number((ceilingMap[cf.ceilingType].compoundKg + cf.compoundKg).toFixed(2));
      ceilingMap[cf.ceilingType].paintGallons = Number((ceilingMap[cf.ceilingType].paintGallons + (cf.includeCeilingPaint ? cf.ceilingTotalPaintGallons : 0)).toFixed(2));
      ceilingGrand.netAreaSqm = Number((ceilingGrand.netAreaSqm + cf.netCeilingAreaSqm).toFixed(2));
      ceilingGrand.totalAreaWithWaste = Number((ceilingGrand.totalAreaWithWaste + cf.totalCeilingAreaWithWaste).toFixed(2));
      ceilingGrand.boardQty += cf.boardQty;
      ceilingGrand.frameBars += cf.frameBars;
      ceilingGrand.wallAngleBars += cf.wallAngleBars;
      ceilingGrand.screwQty += cf.screwQty;
      ceilingGrand.compoundKg = Number((ceilingGrand.compoundKg + cf.compoundKg).toFixed(2));
      ceilingGrand.paintGallons = Number((ceilingGrand.paintGallons + (cf.includeCeilingPaint ? cf.ceilingTotalPaintGallons : 0)).toFixed(2));
      ceilingGrand.paintBuckets = Number((ceilingGrand.paintGallons / 5).toFixed(2));
    });

    // 9. งานคิดเป็นตารางเมตร (Area Sqm)
    const areaList = groupScopedItems.filter(it => it.materialCategory === 'area_sqm');
    const areaMap = {};
    const areaGrand = {
      itemCount: areaList.length,
      grossAreaSqm: 0,
      deductAreaSqm: 0,
      netAreaSqm: 0,
      totalAreaSqm: 0
    };
    areaList.forEach(it => {
      const af = calculateAreaSqmTakeoff(it);
      if (!areaMap[af.areaWorkType]) {
        areaMap[af.areaWorkType] = {
          type: af.areaWorkType,
          label: af.areaWorkLabel,
          shortLabel: af.areaWorkShortLabel,
          count: 0,
          grossAreaSqm: 0,
          deductAreaSqm: 0,
          netAreaSqm: 0,
          totalAreaSqm: 0
        };
      }
      areaMap[af.areaWorkType].count += 1;
      areaMap[af.areaWorkType].grossAreaSqm = Number((areaMap[af.areaWorkType].grossAreaSqm + af.grossAreaSqm).toFixed(2));
      areaMap[af.areaWorkType].deductAreaSqm = Number((areaMap[af.areaWorkType].deductAreaSqm + af.totalDeductAreaSqm).toFixed(2));
      areaMap[af.areaWorkType].netAreaSqm = Number((areaMap[af.areaWorkType].netAreaSqm + af.netAreaSqm).toFixed(2));
      areaMap[af.areaWorkType].totalAreaSqm = Number((areaMap[af.areaWorkType].totalAreaSqm + af.totalAreaSqm).toFixed(2));
      areaGrand.grossAreaSqm = Number((areaGrand.grossAreaSqm + af.grossAreaSqm).toFixed(2));
      areaGrand.deductAreaSqm = Number((areaGrand.deductAreaSqm + af.totalDeductAreaSqm).toFixed(2));
      areaGrand.netAreaSqm = Number((areaGrand.netAreaSqm + af.netAreaSqm).toFixed(2));
      areaGrand.totalAreaSqm = Number((areaGrand.totalAreaSqm + af.totalAreaSqm).toFixed(2));
    });

    return {
      rebar: rebarSummary,
      concrete: { rows: concreteRows, grand: concreteGrand },
      beam: { rows: beamRows, grand: beamGrand },
      plate: { rows: plateRows, grand: plateGrand },
      box: { rows: boxRows, grand: boxGrand },
      pvc: { rows: pvcRows },
      wallFinish: {
        items: wallList,
        brickRows: Object.values(brickMap),
        plasterRows: Object.values(plasterMap),
        paintRows: Object.values(paintMap),
        grand: wallGrand
      },
      ceiling: {
        items: ceilingList,
        rows: Object.values(ceilingMap),
        grand: ceilingGrand
      },
      areaSqm: {
        items: areaList,
        rows: Object.values(areaMap),
        grand: areaGrand
      }
    };
  }, [rebarItems, selectedRebarGroup, calculateRebarSizeBreakdown]);

  // ========================================================
  const calculateRebarMetrics = (stdLen, cutLen, qty, type, isReused, offcutInitialLen, formExtra = {}) => {
    const category = formExtra.materialCategory || 'rebar';
    const count = Number(qty) || 1;

    // 0. หมวดงานปูนคอนกรีต (Concrete Takeoff)
    if (category === 'concrete') {
      const cW = Number(formExtra.concreteWidth) || 0.50;
      const cL = Number(formExtra.concreteLength) || 4.00;
      const cD = Number(formExtra.concreteDepth || formExtra.concreteHeight) || 0.50;
      const wastePct = Number(formExtra.concreteWastePercent !== undefined ? formExtra.concreteWastePercent : 5.0);
      const netVol = Number((cW * cL * cD * count).toFixed(3));
      const wasteVol = Number((netVol * (wastePct / 100)).toFixed(3));
      const totalVol = Number((netVol + wasteVol).toFixed(3));
      const totalWeight = Number((totalVol * 2400).toFixed(2));

      return {
        isConcrete: true,
        piecesPerBar: 0,
        standardBarsNeeded: 0,
        offcutPerBar: 0,
        offcutQuantity: 0,
        totalCutLength: 0,
        totalStandardLength: 0,
        totalScrapLength: 0,
        scrapPercent: wastePct,
        wastePercent: wastePct,
        netVolume: netVol,
        wasteVolume: wasteVol,
        totalVolume: totalVol,
        unitWeight: 2400,
        totalWeightKg: totalWeight,
        totalBarWeightKg: totalWeight
      };
    }

    // 0.5 หมวดงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (Wall Masonry / Plaster / Paint)
    if (category === 'wall_finish') {
      const wf = calculateWallFinishTakeoff({ ...formExtra, quantity: count });
      return {
        isWallFinish: true,
        ...wf,
        piecesPerBar: 0,
        standardBarsNeeded: 0,
        offcutPerBar: 0,
        offcutQuantity: 0,
        totalCutLength: 0,
        totalStandardLength: 0,
        totalScrapLength: 0,
        scrapPercent: 0,
        unitWeight: 0,
        totalWeightKg: 0,
        totalBarWeightKg: 0
      };
    }

    // 0.6 หมวดงานฝ้าเพดาน (Ceiling)
    if (category === 'ceiling') {
      const cf = calculateCeilingTakeoff({ ...formExtra, quantity: count });
      return {
        isCeiling: true,
        ...cf,
        piecesPerBar: 0,
        standardBarsNeeded: 0,
        offcutPerBar: 0,
        offcutQuantity: 0,
        totalCutLength: 0,
        totalStandardLength: 0,
        totalScrapLength: 0,
        scrapPercent: 0,
        unitWeight: 0,
        totalWeightKg: 0,
        totalBarWeightKg: 0
      };
    }

    // 0.7 หมวดงานคิดเป็นตารางเมตร (Area Sqm)
    if (category === 'area_sqm') {
      const af = calculateAreaSqmTakeoff({ ...formExtra, quantity: count });
      return {
        isAreaSqm: true,
        ...af,
        piecesPerBar: 0,
        standardBarsNeeded: 0,
        offcutPerBar: 0,
        offcutQuantity: 0,
        totalCutLength: 0,
        totalStandardLength: 0,
        totalScrapLength: 0,
        scrapPercent: 0,
        unitWeight: 0,
        totalWeightKg: 0,
        totalBarWeightKg: 0
      };
    }

    // 1. หมวดงานเหล็กเพลท
    if (category === 'plate') {
      const plateWidth = Number(formExtra.plateWidth) || 300;
      const plateLength = Number(formExtra.plateLength) || 300;
      const plateThickness = Number(formExtra.plateThickness) || 6;
      const autoPlateWeight = Number(((plateWidth / 1000) * (plateLength / 1000) * plateThickness * 7.85).toFixed(2));
      const plateWeightKg = Number(formExtra.plateWeightKg) || autoPlateWeight;
      const totalPlateWeightKg = Number((plateWeightKg * count).toFixed(2));

      const jboltSize = formExtra.jboltSize || 'DB16';
      const jboltLength = Number(formExtra.jboltLength) || 0.40;
      const jboltQtyPerPlate = parseInt(formExtra.jboltQtyPerPlate) || 4;
      const totalJBolts = jboltQtyPerPlate * count;
      const jboltUnitWeight = getUnitWeight(jboltSize, 1.58);
      const totalJBoltWeightKg = Number((totalJBolts * jboltLength * jboltUnitWeight).toFixed(2));

      const nutQtyPerPlate = parseInt(formExtra.nutQtyPerPlate) || 4;
      const washerQtyPerPlate = parseInt(formExtra.washerQtyPerPlate) || 4;
      const totalWeightKg = Number((totalPlateWeightKg + totalJBoltWeightKg).toFixed(2));

      return {
        isPlate: true,
        piecesPerBar: 0,
        standardBarsNeeded: 0,
        offcutPerBar: 0,
        totalCutLength: 0,
        totalStandardLength: 0,
        totalScrapLength: 0,
        scrapPercent: 0,
        unitWeight: plateWeightKg,
        plateWeightKg,
        totalPlateWeightKg,
        totalJBolts,
        totalJBoltWeightKg,
        totalNuts: nutQtyPerPlate * count,
        totalWashers: washerQtyPerPlate * count,
        totalWeightKg,
        totalBarWeightKg: totalWeightKg
      };
    }

    // 2. หมวดงานข้อต่อ/วาล์ว PVC
    if (category === 'pvc' && (formExtra.pvcType === 'fitting' || formExtra.pvcType === 'valve')) {
      return {
        isFitting: true,
        piecesPerBar: 0,
        standardBarsNeeded: 0,
        offcutPerBar: 0,
        totalCutLength: 0,
        totalStandardLength: 0,
        totalScrapLength: 0,
        scrapPercent: 0,
        unitWeight: 0,
        totalWeightKg: 0,
        totalBarWeightKg: 0
      };
    }

    // 3. หมวดตัดเป็นท่อน (เหล็กเส้น, เหล็กบีม, กล่อง/ตัวซี/ท่อกลม, ท่อ PVC)
    const sLen = Number(stdLen) || (category === 'pvc' ? 4 : (category === 'box_c_pipe' ? 6 : 12));
    const cLen = Number(cutLen) || 1;
    const unitWeight = formExtra.customType && Number(formExtra.customWeight) 
      ? Number(formExtra.customWeight) 
      : (getUnitWeight(type, 2.47));
    const totalCutLength = Number((cLen * count).toFixed(2));

    if (isReused) {
      const mergedMap = new Map();
      const newBarOffcutList = [];
      const addRem = (len, cnt, targetList = null) => {
        const rounded = Number(Math.max(0, len).toFixed(2));
        if (rounded >= 0.1 && cnt > 0) {
          mergedMap.set(rounded, (mergedMap.get(rounded) || 0) + cnt);
          if (targetList) targetList.push({ length: rounded, quantity: cnt });
        }
      };

      const rawSources = (Array.isArray(formExtra.selectedOffcutsList) && formExtra.selectedOffcutsList.length > 0)
        ? formExtra.selectedOffcutsList
        : [{
            id: formExtra.reusedOffcutId || 'offcut-single',
            length: Number(offcutInitialLen) || cLen,
            availableQty: formExtra.offcutAvailableQty !== undefined && formExtra.offcutAvailableQty !== null
              ? Math.max(0, parseInt(formExtra.offcutAvailableQty) || 0)
              : count,
            sourceLabel: ''
          }];

      let remainingNeeded = count;
      let offcutPiecesUsed = 0;
      let offcutBarsConsumed = 0;
      let totalOffcutMat = 0;
      let firstPcsPerOffBar = 1;
      const offcutAllocations = [];

      for (const src of rawSources) {
        const offLen = Number(src.length) || 0;
        const availBars = Math.max(0, parseInt(src.availableQty ?? src.quantity ?? 0) || 0);
        if (offLen + 1e-9 < cLen || availBars <= 0) continue;

        const pcsPerOffBar = Math.max(1, Math.floor((offLen / cLen) + 1e-9));
        if (offcutAllocations.length === 0) firstPcsPerOffBar = pcsPerOffBar;

        const maxPcs = availBars * pcsPerOffBar;
        const piecesFromThis = remainingNeeded > 0 ? Math.min(remainingNeeded, maxPcs) : 0;
        const barsConsumedFromThis = piecesFromThis > 0 ? Math.ceil(piecesFromThis / pcsPerOffBar) : 0;

        if (piecesFromThis > 0) {
          if (piecesFromThis % pcsPerOffBar === 0) {
            addRem(offLen - (pcsPerOffBar * cLen), barsConsumedFromThis);
          } else {
            const fullOff = barsConsumedFromThis - 1;
            addRem(offLen - (pcsPerOffBar * cLen), fullOff);
            const lastOffPcs = piecesFromThis - (fullOff * pcsPerOffBar);
            addRem(offLen - (lastOffPcs * cLen), 1);
          }
          remainingNeeded -= piecesFromThis;
          offcutPiecesUsed += piecesFromThis;
          offcutBarsConsumed += barsConsumedFromThis;
          totalOffcutMat = Number((totalOffcutMat + (offLen * barsConsumedFromThis)).toFixed(2));
        }

        offcutAllocations.push({
          offcutId: src.id,
          sourceLabel: src.sourceLabel || 'คลังเศษ',
          offcutLength: offLen,
          availableQty: availBars,
          piecesPerOffcutBar: pcsPerOffBar,
          barsConsumed: barsConsumedFromThis,
          piecesProduced: piecesFromThis
        });
      }

      const overflowQuantity = Math.max(0, remainingNeeded);

      const maxPiecesPerBar = Math.max(1, Math.floor((sLen / cLen) + 1e-9));
      const useCustomPiecesPerBar = Boolean(formExtra.useCustomPiecesPerBar);
      const requestedCustomPieces = Math.floor(Number(formExtra.customPiecesPerBar) || 0);
      const P_new = (useCustomPiecesPerBar && requestedCustomPieces >= 1)
        ? Math.min(maxPiecesPerBar, requestedCustomPieces)
        : maxPiecesPerBar;

      let standardBarsNeeded = 0;
      if (overflowQuantity > 0) {
        standardBarsNeeded = Math.ceil(overflowQuantity / P_new);
        if (overflowQuantity % P_new === 0) {
          addRem(sLen - (P_new * cLen), standardBarsNeeded, newBarOffcutList);
        } else {
          const fullBars = standardBarsNeeded - 1;
          addRem(sLen - (P_new * cLen), fullBars, newBarOffcutList);
          const lastPcs = overflowQuantity - (fullBars * P_new);
          addRem(sLen - (lastPcs * cLen), 1, newBarOffcutList);
        }
      }

      const offcutPiecesList = Array.from(mergedMap.entries()).map(([length, quantity]) => ({ length, quantity }));
      const offcutQuantity = offcutPiecesList.reduce((acc, o) => acc + o.quantity, 0);
      const offcutPerBar = offcutPiecesList.length > 0 ? offcutPiecesList[0].length : 0;
      let offcutDisplay = '0 ม. (พอดีเป๊ะ!)';
      if (offcutPiecesList.length === 1) {
        offcutDisplay = `${offcutPiecesList[0].length} ม. (${offcutPiecesList[0].quantity} ท่อน)`;
      } else if (offcutPiecesList.length > 1) {
        offcutDisplay = offcutPiecesList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');
      }
      const newBarOffcutDisplay = newBarOffcutList.length === 0
        ? '0 ม.'
        : newBarOffcutList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');

      const totalOrderMat = Number((standardBarsNeeded * sLen).toFixed(2));
      const totalMat = Number((totalOffcutMat + totalOrderMat).toFixed(2));
      const totalRem = Number(offcutPiecesList.reduce((acc, o) => acc + (o.length * o.quantity), 0).toFixed(2));

      return {
        piecesPerBar: overflowQuantity > 0 ? P_new : firstPcsPerOffBar,
        maxPiecesPerBar,
        useCustomPiecesPerBar: Boolean(useCustomPiecesPerBar && overflowQuantity > 0),
        customPiecesPerBar: P_new,
        standardBarsNeeded,
        offcutPiecesUsed,
        offcutBarsConsumed,
        overflowQuantity,
        offcutAllocations,
        newBarOffcutList,
        newBarOffcutDisplay,
        offcutPerBar,
        offcutQuantity,
        offcutPiecesList,
        offcutDisplay,
        totalCutLength,
        totalStandardLength: totalOrderMat,
        totalScrapLength: totalRem,
        scrapPercent: totalMat > 0 ? Number(((totalRem / totalMat) * 100).toFixed(1)) : 0,
        unitWeight,
        totalWeightKg: Number((totalCutLength * unitWeight).toFixed(2)),
        totalBarWeightKg: Number((totalOrderMat * unitWeight).toFixed(2))
      };
    }

    const maxPiecesPerBar = Math.max(1, Math.floor((sLen / cLen) + 1e-9));
    const useCustomPiecesPerBar = Boolean(formExtra.useCustomPiecesPerBar);
    const requestedCustomPieces = Math.floor(Number(formExtra.customPiecesPerBar) || 0);
    const P = (useCustomPiecesPerBar && requestedCustomPieces >= 1)
      ? Math.min(maxPiecesPerBar, requestedCustomPieces)
      : maxPiecesPerBar;
    const standardBarsNeeded = Math.ceil(count / P);
    const totalStandardLength = Number((standardBarsNeeded * sLen).toFixed(2));
    const totalScrapLength = Number(Math.max(0, totalStandardLength - totalCutLength).toFixed(2));
    const scrapPercent = totalStandardLength > 0 ? ((totalScrapLength / totalStandardLength) * 100) : 0;

    const offcutPiecesList = [];
    let offcutPerBar = 0;
    if (count % P === 0) {
      const rFull = Number((sLen - (P * cLen)).toFixed(2));
      if (rFull > 0.05) {
        offcutPiecesList.push({ length: rFull, quantity: standardBarsNeeded });
      }
      offcutPerBar = rFull;
    } else {
      const fullBars = standardBarsNeeded - 1;
      const rFull = Number((sLen - (P * cLen)).toFixed(2));
      if (rFull > 0.05 && fullBars > 0) {
        offcutPiecesList.push({ length: rFull, quantity: fullBars });
      }
      const lastBarPieces = count - (fullBars * P);
      const rLast = Number((sLen - (lastBarPieces * cLen)).toFixed(2));
      if (rLast > 0.05) {
        offcutPiecesList.push({ length: rLast, quantity: 1 });
      }
      offcutPerBar = rFull > 0.05 ? rFull : rLast;
    }

    const offcutQuantity = offcutPiecesList.reduce((acc, o) => acc + o.quantity, 0);
    let offcutDisplay = '0 ม.';
    if (offcutPiecesList.length === 1) {
      offcutDisplay = `${offcutPiecesList[0].length} ม. (${offcutPiecesList[0].quantity} ท่อน)`;
    } else if (offcutPiecesList.length > 1) {
      offcutDisplay = offcutPiecesList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');
    }

    const totalWeightKg = totalCutLength * unitWeight;
    const totalBarWeightKg = totalStandardLength * unitWeight;

    return {
      piecesPerBar: P,
      maxPiecesPerBar,
      useCustomPiecesPerBar,
      customPiecesPerBar: P,
      standardBarsNeeded,
      offcutPerBar: Number(offcutPerBar.toFixed(2)),
      offcutQuantity,
      offcutPiecesList,
      offcutDisplay,
      totalCutLength: Number(totalCutLength.toFixed(2)),
      totalStandardLength: Number(totalStandardLength.toFixed(2)),
      totalScrapLength: Number(totalScrapLength.toFixed(2)),
      scrapPercent: Number(scrapPercent.toFixed(1)),
      unitWeight,
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      totalBarWeightKg: Number(totalBarWeightKg.toFixed(2))
    };
  };

  const handleSaveRebar = async (e) => {
    e.preventDefault();
    const isPlate = rebarForm.materialCategory === 'plate';
    const isConcrete = rebarForm.materialCategory === 'concrete';
    const isWallFinish = rebarForm.materialCategory === 'wall_finish';
    const isCeiling = rebarForm.materialCategory === 'ceiling';
    const isAreaSqm = rebarForm.materialCategory === 'area_sqm';
    const isFitting = rebarForm.materialCategory === 'pvc' && (rebarForm.pvcType === 'fitting' || rebarForm.pvcType === 'valve');

    if (isWallFinish) {
      if (!rebarForm.wallLength || Number(rebarForm.wallLength) <= 0 || !rebarForm.wallHeight || Number(rebarForm.wallHeight) <= 0) {
        showFeedback('error', 'กรุณาระบุความยาวและความสูงผนังให้ถูกต้อง');
        return;
      }
      if (!rebarForm.includeBrick && !rebarForm.includePlaster && !rebarForm.includePaint) {
        showFeedback('error', 'กรุณาติ๊กเลือกอย่างน้อย 1 งาน (งานก่อผนัง / งานฉาบปูน / งานทาสี)');
        return;
      }
    }
    if (isCeiling && (!rebarForm.ceilingWidth || Number(rebarForm.ceilingWidth) <= 0 || !rebarForm.ceilingLength || Number(rebarForm.ceilingLength) <= 0)) {
      showFeedback('error', 'กรุณาระบุความกว้างและความยาวฝ้าเพดานให้ถูกต้อง');
      return;
    }
    if (isAreaSqm && (!rebarForm.areaWidth || Number(rebarForm.areaWidth) <= 0 || !rebarForm.areaHeight || Number(rebarForm.areaHeight) <= 0)) {
      showFeedback('error', 'กรุณาระบุความกว้างและความสูง/ยาวพื้นที่ให้ถูกต้อง');
      return;
    }
    if (!isPlate && !isConcrete && !isWallFinish && !isCeiling && !isAreaSqm && !isFitting && (!rebarForm.cutLength || rebarForm.cutLength <= 0)) {
      showFeedback('error', 'กรุณาระบุความยาวที่ตัดใช้ให้ถูกต้อง');
      return;
    }
    if (!rebarForm.quantity || rebarForm.quantity <= 0) {
      showFeedback('error', 'กรุณาระบุจำนวนชิ้น/ท่อนให้ถูกต้อง');
      return;
    }
    if (rebarForm.enableComboCut && !rebarForm.isReusedOffcut && !editingRebarItem) {
      if (!rebarForm.comboCutLength || Number(rebarForm.comboCutLength) <= 0) {
        showFeedback('error', 'กรุณาระบุความยาวตัดของรายการที่ 2 (โหมดตัดผสม)');
        return;
      }
      if (!comboPreview || comboPreview.comboTotalQty <= 0) {
        showFeedback('error', 'ความยาวรายการที่ 2 ยาวเกินกว่าเศษที่เหลือต่อเส้น กรุณาปรับความยาวใหม่');
        return;
      }
    }
    try {
      const activeSelectedIds = selectedOffcuts.map(o => o.id);
      const payload = {
        ...rebarForm,
        ...(rebarForm.isReusedOffcut && activeSelectedIds.length > 0 ? {
          reusedOffcutIds: activeSelectedIds,
          reusedOffcutId: activeSelectedIds[0] || '',
          offcutInitialLength: Number(selectedOffcuts[0].length),
          offcutAvailableQty: Math.max(0, parseInt(selectedOffcuts[0].quantity ?? 0) || 0)
        } : {
          isReusedOffcut: false,
          reusedOffcutIds: [],
          reusedOffcutId: ''
        }),
        ...(rebarForm.enableComboCut && !editingRebarItem ? {
          comboGroup: rebarForm.comboGroup || rebarForm.group,
          comboLabel: rebarForm.comboLabel || `ตัดผสมจาก ${rebarForm.label || rebarForm.rebarType} (${rebarForm.comboCutLength} ม.)`
        } : {})
      };
      if (editingRebarItem) {
        await api.updateRebarItem(editingRebarItem.id, payload);
        showFeedback('success', 'แก้ไขรายการวัสดุเรียบร้อย และซิงก์ระบบสำเร็จ');
      } else {
        await api.createRebarItem(payload);
        if (rebarForm.enableComboCut && comboPreview) {
          showFeedback('success', `บันทึกแบบตัดผสม 2 รายการสำเร็จ! ประหยัดเหล็กใหม่ได้ทันที ${comboPreview.savedStandardBars} เส้น (${comboPreview.savedWeightKg} กก.)`);
        } else {
          showFeedback('success', 'เพิ่มรายการวัสดุเรียบร้อย และระบบบันทึกข้อมูลอัตโนมัติ');
        }
      }
      setIsRebarEditorOpen(false);
      setEditingRebarItem(null);
      setRebarForm(buildDefaultFormForCategory(summaryTabFilter === 'all' ? 'rebar' : summaryTabFilter));
      loadRebarData();
    } catch (err) {
      showFeedback('error', 'บันทึกรายการไม่สำเร็จ: ' + err.message);
    }
  };

  // ลบรายการเหล็กโดยไม่ออกจากหน้านั้นหรือรีเซ็ตแท็บ (ข้อกำหนด 14) และลบเศษเหล็กที่เชื่อมโยงอัตโนมัติ
  const handleDeleteRebar = async (id, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบรายการถอดเหล็กนี้? (เศษเหล็กที่เชื่อมโยงจะถูกลบออกจากคลังเศษด้วย)')) return;
    try {
      const target = rebarItems.find(it => it.id === id);
      await api.deleteRebarItem(id);
      showFeedback('success', 'ลบรายการและเศษเหล็กที่เชื่อมโยงเรียบร้อย');
      setRebarItems(prev => prev.filter(it => it.id !== id && it.id !== target?.comboPartnerId));
      if (target) {
        setRebarOffcuts(prev => prev.filter(o => o.rebarItemId !== id && o.sourceItemId !== id && (target.isReusedOffcut || !target.label || o.sourceLabel !== target.label)));
      }
      await loadRebarData(false);
    } catch (err) {
      showFeedback('error', 'ลบไม่สำเร็จ: ' + err.message);
    }
  };

  // Offcut destination note update
  const handleUpdateOffcutNote = async (id, usedForText) => {
    try {
      await api.updateRebarOffcut(id, { usedFor: usedForText });
      showFeedback('success', 'บันทึกสถานที่นำเศษไปใช้เรียบร้อย');
      loadRebarData(false);
    } catch (err) {
      showFeedback('error', 'บันทึกไม่สำเร็จ: ' + err.message);
    }
  };

  // Mark offcut as used (cuts it out of available inventory - Requirement 9)
  const handleMarkOffcutUsed = async (offcut) => {
    const dest = window.prompt(
      `คุณต้องการนำเศษเหล็ก ${offcut.rebarType || offcut.barType} ยาว ${offcut.length} ม. ไปใช้ที่ไหน?`,
      offcut.usedFor || 'นำไปเสริมโครงสร้าง'
    );
    if (dest === null) return;
    try {
      await api.markOffcutUsed(offcut.id, dest);
      showFeedback('success', 'ตัดยอดเศษเหล็กออกจากคลังคงเหลือเรียบร้อย!');
      loadRebarData(false);
    } catch (err) {
      showFeedback('error', 'อัปเดตไม่สำเร็จ: ' + err.message);
    }
  };

  // Restore offcut back to available
  const handleRestoreOffcut = async (id) => {
    try {
      await api.updateRebarOffcut(id, { status: 'available', usedAt: null });
      showFeedback('success', 'กู้คืนเศษเหล็กกลับเข้าคลังคงเหลือแล้ว');
      loadRebarData(false);
    } catch (err) {
      showFeedback('error', 'กู้คืนไม่สำเร็จ: ' + err.message);
    }
  };

  // ========================================================
  // VAULT HANDLERS (PIN Lock: 0966390496)
  // ========================================================
  const handleUnlockVault = async (e) => {
    e.preventDefault();
    setVaultPinError('');
    setVaultSessionExpired(false);
    try {
      const res = await api.verifyVaultPin(vaultPinInput);
      if (!res.success) {
        setVaultPinError('รหัส PIN ไม่ถูกต้อง (กรุณากรอกรหัส 0966390496)');
        return;
      }
      setVaultItems(res.items || []);
      setVaultUnlocked(true);
      setVaultPinInput('');
    } catch (err) {
      const msg = String(err?.message || '');
      const isAuthErr =
        err?.code === 'SESSION_EXPIRED' ||
        err?.code === 'AUTH_REQUIRED' ||
        msg.includes('เซสชันหมดอายุ') ||
        msg.includes('กรุณาเข้าสู่ระบบ');
      if (isAuthErr) {
        setVaultSessionExpired(true);
        setVaultPinError('เซสชันล็อกอินแอดมินหมดอายุหรือไม่ตรงกับเซิร์ฟเวอร์ — กรุณากดปุ่มด้านล่างเพื่อล็อกอินใหม่ครับ');
      } else if (err?.code === 'INVALID_PIN' || msg.includes('PIN ไม่ถูกต้อง')) {
        setVaultPinError('รหัส PIN ไม่ถูกต้อง (เช็กภาษาแป้นพิมพ์ให้เป็น ENG แล้วกรอก 0966390496 หรือกดรูปตาเพื่อตรวจตัวเลข)');
      } else {
        setVaultPinError(msg || 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
      }
    }
  };

  const handleAddVaultItem = async (e) => {
    e.preventDefault();
    if (!newVaultItem.emailOrId) return;
    try {
      const updated = await api.addVaultItem(newVaultItem);
      setVaultItems(updated);
      setNewVaultItem({ label: '', emailOrId: '', note: '' });
      showFeedback('success', 'บันทึกข้อมูลส่วนตัวเรียบร้อย');
    } catch (err) {
      showFeedback('error', 'บันทึกไม่สำเร็จ: ' + err.message);
    }
  };

  const handleDeleteVaultItem = async (id) => {
    if (!window.confirm('คุณต้องการลบรายการนี้ใช่หรือไม่?')) return;
    try {
      const updated = await api.deleteVaultItem(id);
      setVaultItems(updated);
      showFeedback('success', 'ลบรายการเรียบร้อย');
    } catch (err) {
      showFeedback('error', 'ลบไม่สำเร็จ: ' + err.message);
    }
  };

  const handleChangePin = async (e) => {
    e.preventDefault();
    if (newPinValue.length < 4) {
      showFeedback('error', 'รหัส PIN ต้องมีความยาวอย่างน้อย 4 ตัวอักษร');
      return;
    }
    try {
      await api.changeVaultPin(newPinValue);
      showFeedback('success', 'เปลี่ยนรหัส PIN ห้องส่วนตัวสำเร็จ');
      setIsChangePinOpen(false);
      setNewPinValue('');
    } catch (err) {
      showFeedback('error', 'เปลี่ยน PIN ไม่สำเร็จ: ' + err.message);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(id);
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  // ========================================================
  // SITE LOG HANDLERS (Fix Image Display & Upload)
  // ========================================================
  const handleGetCurrentGPS = () => {
    if (!navigator.geolocation) {
      alert('เบราว์เซอร์ของคุณไม่รองรับการดึงพิกัด GPS');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const gpsStr = `${lat}, ${lng}`;
        const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
        setEditingSiteLog(prev => ({
          ...prev,
          gpsLocation: gpsStr,
          mapUrl: mapUrl
        }));
      },
      (err) => {
        setGpsLoading(false);
        alert('ไม่สามารถดึงตำแหน่ง GPS ได้: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveSiteLog = async (e) => {
    e.preventDefault();
    try {
      if (editingSiteLog.id) {
        await api.updateSiteLog(editingSiteLog.id, editingSiteLog);
        showFeedback('success', 'แก้ไขบันทึกตรวจงานเรียบร้อย');
      } else {
        await api.createSiteLog(editingSiteLog);
        showFeedback('success', 'เพิ่มบันทึกตรวจงานเรียบร้อย');
      }
      setIsSiteLogEditorOpen(false);
      setEditingSiteLog(null);
      const updated = await api.getSiteLogs(true);
      setSiteLogs(updated);
      onRefreshData();
    } catch (err) {
      showFeedback('error', 'บันทึกไม่สำเร็จ: ' + err.message);
    }
  };

  const handleDeleteSiteLog = async (id) => {
    if (!window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบบันทึกตรวจงานนี้?')) return;
    try {
      await api.deleteSiteLog(id);
      showFeedback('success', 'ลบบันทึกตรวจงานแล้ว');
      const updated = await api.getSiteLogs(true);
      setSiteLogs(updated);
      onRefreshData();
    } catch (err) {
      showFeedback('error', 'ลบไม่สำเร็จ: ' + err.message);
    }
  };

  const handleRespondFeedback = async (logId, fbIndex, currentApproved) => {
    try {
      await api.respondFeedback(logId, fbIndex, {
        approved: !currentApproved,
        actionStatus: !currentApproved ? 'in_progress' : 'pending',
        targetDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
      });
      showFeedback('success', 'อัปเดตการรับเรื่องและสถานะเรียบร้อย');
      const updated = await api.getSiteLogs(true);
      setSiteLogs(updated);
      onRefreshData();
    } catch (err) {
      showFeedback('error', 'อัปเดตไม่สำเร็จ: ' + err.message);
    }
  };

  // Helper to ensure image src is always a valid string
  const getImgSrc = (img) => {
    if (!img) return '';
    if (typeof img === 'string') return img;
    if (typeof img === 'object' && img.dataUrl) return img.dataUrl;
    return '';
  };

  // ========================================================
  // SETTINGS & PROFILE HANDLERS
  // ========================================================
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const updated = await api.updateProfile(profile);
      setProfile(updated);
      showFeedback('success', 'บันทึกข้อมูลโปรไฟล์และการตั้งค่าเรียบร้อยแล้ว');
      onRefreshData();
    } catch (err) {
      showFeedback('error', 'บันทึกไม่สำเร็จ: ' + err.message);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showFeedback('info', 'กำลังบีบอัดรูปภาพให้เล็กที่สุดแต่คมชัด...');
      const dataUrl = await compressUltraCompact(file, 400, 400, 0.85);
      setProfile({ ...profile, avatar: dataUrl });
      showFeedback('success', 'บีบอัดรูปโปรไฟล์พร้อมบันทึกแล้ว');
    } catch (err) {
      showFeedback('error', 'บีบอัดรูปไม่สำเร็จ: ' + err.message);
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showFeedback('info', 'กำลังบีบอัดภาพปกให้เล็กที่สุดแต่คมชัด...');
      const dataUrl = await compressUltraCompact(file, 1600, 600, 0.82);
      setProfile({ ...profile, cover: dataUrl, coverImage: dataUrl });
      showFeedback('success', 'บีบอัดภาพปกพร้อมบันทึกแล้ว');
    } catch (err) {
      showFeedback('error', 'บีบอัดรูปไม่สำเร็จ: ' + err.message);
    }
  };

  // หากกำลังเปิดโหมด "แก้ไขรายการเดิม" ให้คืนจำนวนท่อนเศษที่รายการนี้ถือครองอยู่กลับมาในสต็อกชั่วคราว (และกันไม่ให้เลือกเศษของตัวเอง)
  const effectiveModalOffcuts = (() => {
    if (!editingRebarItem) return rebarOffcuts;
    const editId = editingRebarItem.id;
    return rebarOffcuts
      .filter(o => o.rebarItemId !== editId && o.sourceItemId !== editId)
      .map(o => {
        const usageRec = Array.isArray(o.usages) ? o.usages.find(u => u.itemId === editId) : null;
        const allocRec = Array.isArray(editingRebarItem.offcutAllocations)
          ? editingRebarItem.offcutAllocations.find(a => a.offcutId === o.id)
          : null;
        const heldQty = usageRec
          ? (Number(usageRec.usedQty) || 0)
          : (allocRec
              ? (Number(allocRec.barsConsumed) || 0)
              : (editingRebarItem.reusedOffcutId === o.id
                  ? (Number(editingRebarItem.offcutBarsConsumed || editingRebarItem.offcutPiecesUsed || 0))
                  : 0));
        if (heldQty > 0) {
          const rawRestored = Number(o.quantity ?? 0) + heldQty;
          const origCap = Number(o.originalQuantity) || rawRestored;
          const restoredQty = Math.min(origCap, rawRestored);
          return { ...o, quantity: restoredQty, status: restoredQty > 0 ? 'available' : 'used' };
        }
        return o;
      });
  })();

  // Available offcuts for reuse dropdown & Multi-Offcut Stacking (เรียงเศษที่เหลือเศษต่อท่อนน้อยที่สุดขึ้นก่อน เช่น 2.70ม.÷1.35=2 ท่อน เศษ 0!)
  const normalizedFormType = (rebarForm.rebarType || '').toUpperCase().trim();
  const targetCutLengthNum = Number(rebarForm.cutLength) || 0;
  const getOffcutFitRemainder = (offLen, cutLen) => {
    if (!cutLen || cutLen <= 0 || offLen + 1e-9 < cutLen) return 9999;
    const pcs = Math.max(1, Math.floor((offLen / cutLen) + 1e-9));
    return Number(Math.max(0, offLen - (pcs * cutLen)).toFixed(2));
  };
  const allAvailableOffcutsForType = effectiveModalOffcuts
    .filter((o) => {
      if (o.status !== 'available') return false;
      const oType = (o.rebarType || o.barType || '').toUpperCase().trim();
      const oQty = Number(o.quantity ?? 0);
      return oType === normalizedFormType && oQty > 0;
    })
    .sort((a, b) => {
      const aLen = Number(a.length) || 0;
      const bLen = Number(b.length) || 0;
      const aFits = targetCutLengthNum > 0 && aLen + 1e-9 >= targetCutLengthNum;
      const bFits = targetCutLengthNum > 0 && bLen + 1e-9 >= targetCutLengthNum;
      if (aFits !== bFits) return aFits ? -1 : 1;
      if (aFits) {
        const remDiff = getOffcutFitRemainder(aLen, targetCutLengthNum) - getOffcutFitRemainder(bLen, targetCutLengthNum);
        if (Math.abs(remDiff) > 0.005) return remDiff;
        const aPcs = Math.max(1, Math.floor((aLen / targetCutLengthNum) + 1e-9)) * Number(a.quantity ?? 0);
        const bPcs = Math.max(1, Math.floor((bLen / targetCutLengthNum) + 1e-9)) * Number(b.quantity ?? 0);
        return bPcs - aPcs;
      }
      return bLen - aLen;
    });
  const availableOffcutsForType = allAvailableOffcutsForType.filter(
    o => Number(o.length) + 1e-9 >= targetCutLengthNum
  );

  // รายการเศษที่เลือกไว้แล้ว (รองรับเลือกหลายรายการสะสมพร้อมกัน Multi-Offcut Stacking!)
  const selectedOffcutIds = Array.from(new Set([
    ...(Array.isArray(rebarForm.reusedOffcutIds) ? rebarForm.reusedOffcutIds : []),
    ...(rebarForm.reusedOffcutId ? [rebarForm.reusedOffcutId] : [])
  ].filter(Boolean)));
  const selectedOffcutIdSet = new Set(selectedOffcutIds);
  const selectedOffcuts = selectedOffcutIds
    .map(id => effectiveModalOffcuts.find(o => o.id === id))
    .filter(o => o && o.status === 'available' && Number(o.quantity ?? 0) > 0);
  const selectedOffcut = selectedOffcuts[0] || null;
  const remainingMatchingOffcuts = availableOffcutsForType.filter(o => !selectedOffcutIdSet.has(o.id));
  const remainingAllOffcutsForDropdown = allAvailableOffcutsForType.filter(o => !selectedOffcutIdSet.has(o.id));

  const currentCalc = calculateRebarMetrics(
    rebarForm.standardLength,
    rebarForm.cutLength,
    rebarForm.quantity,
    rebarForm.rebarType,
    rebarForm.isReusedOffcut && selectedOffcuts.length > 0,
    selectedOffcut?.length,
    {
      ...rebarForm,
      offcutAvailableQty: selectedOffcut ? Math.max(0, parseInt(selectedOffcut.quantity ?? 0) || 0) : undefined,
      selectedOffcutsList: selectedOffcuts.map(o => ({
        id: o.id,
        length: Number(o.length),
        availableQty: Math.max(0, parseInt(o.quantity ?? 0) || 0),
        sourceLabel: o.sourceLabel || 'คลังเศษ',
        sourceItemId: o.sourceItemId || o.rebarItemId || null
      }))
    }
  );

  // เพิ่มเศษเข้ากองที่เลือกไว้ (Multi-Offcut Stacking)
  const handleAddOffcutToStack = (offcut) => {
    if (!offcut) return;
    const nextIds = Array.from(new Set([...selectedOffcutIds, offcut.id]));
    const nextCut = Number(rebarForm.cutLength) > Number(offcut.length)
      ? Number(offcut.length)
      : rebarForm.cutLength;
    setRebarForm({
      ...rebarForm,
      isReusedOffcut: true,
      reusedOffcutId: nextIds[0] || '',
      reusedOffcutIds: nextIds,
      cutLength: nextCut,
      useCustomPiecesPerBar: false,
      enableComboCut: false
    });
  };

  // ลบเศษ 1 รายการออกจากกองที่เลือกไว้
  const handleRemoveOffcutFromStack = (offcutId) => {
    const nextIds = selectedOffcutIds.filter(id => id !== offcutId);
    setRebarForm({
      ...rebarForm,
      isReusedOffcut: nextIds.length > 0,
      reusedOffcutId: nextIds[0] || '',
      reusedOffcutIds: nextIds
    });
  };

  // ปุ่มลัด 1 คลิก: เลือกเศษในคลังที่เหลือเศษน้อยที่สุดอัตโนมัติจนครบจำนวนที่ต้องการตัด!
  const handleAutoFillOffcuts = () => {
    const cLen = Number(rebarForm.cutLength) || 0;
    const totalNeed = Math.max(1, parseInt(rebarForm.quantity) || 1);
    if (cLen <= 0 || availableOffcutsForType.length === 0) return;

    const nextIds = [...selectedOffcutIds];
    let covered = 0;
    for (const o of selectedOffcuts) {
      const oLen = Number(o.length) || 0;
      if (oLen + 1e-9 >= cLen) {
        covered += Math.max(1, Math.floor((oLen / cLen) + 1e-9)) * Number(o.quantity ?? 0);
      }
    }
    for (const o of remainingMatchingOffcuts) {
      if (covered >= totalNeed) break;
      const oLen = Number(o.length) || 0;
      const pcs = Math.max(1, Math.floor((oLen / cLen) + 1e-9)) * Number(o.quantity ?? 0);
      if (pcs > 0) {
        nextIds.push(o.id);
        covered += pcs;
      }
    }
    if (nextIds.length > 0) {
      setRebarForm({
        ...rebarForm,
        isReusedOffcut: true,
        reusedOffcutId: nextIds[0],
        reusedOffcutIds: nextIds,
        useCustomPiecesPerBar: false,
        enableComboCut: false
      });
      showFeedback('success', covered >= totalNeed
        ? `เลือกเศษอัตโนมัติ ${nextIds.length} รายการ ครบ ${totalNeed} ท่อนแล้ว (ไม่ต้องเปิดเส้นใหม่!)`
        : `เลือกเศษครบทั้ง ${nextIds.length} รายการ (ได้ ${covered}/${totalNeed} ท่อน • ส่วนที่เหลืออีก ${totalNeed - covered} ท่อนเปิดเส้นใหม่อัตโนมัติ)`);
    }
  };

  // คำนวณ Live Preview สำหรับโหมดตัดผสม 2 ความยาวในเส้นเดียว (1D Combo Nesting)
  const comboPreview = (() => {
    if (!rebarForm.enableComboCut || rebarForm.isReusedOffcut || editingRebarItem) return null;
    if (['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(rebarForm.materialCategory)) return null;
    if (rebarForm.materialCategory === 'pvc' && rebarForm.subCategory === 'fitting') return null;
    const sLen = Number(rebarForm.standardLength) || 12;
    const cLen = Number(rebarForm.cutLength) || 0;
    const comboLen = Number(rebarForm.comboCutLength) || 0;
    if (cLen <= 0 || comboLen <= 0.05 || comboLen >= sLen) return null;

    const P = Math.max(1, currentCalc.piecesPerBar || 1);
    const qty = Math.max(1, parseInt(rebarForm.quantity) || 1);
    const barsNeeded = Math.max(1, currentCalc.standardBarsNeeded || 1);
    const hasPartialLast = qty % P !== 0;
    const fullBars = hasPartialLast ? (barsNeeded - 1) : barsNeeded;
    const rFull = Number(Math.max(0, sLen - (P * cLen)).toFixed(2));
    const comboPFull = rFull + 1e-9 >= comboLen ? Math.floor((rFull / comboLen) + 1e-9) : 0;
    const finalRFull = Number(Math.max(0, rFull - (comboPFull * comboLen)).toFixed(2));

    let comboPLast = 0;
    let finalRLast = 0;
    if (hasPartialLast) {
      const lastPieces = qty - (fullBars * P);
      const rLast = Number(Math.max(0, sLen - (lastPieces * cLen)).toFixed(2));
      comboPLast = rLast + 1e-9 >= comboLen ? Math.floor((rLast / comboLen) + 1e-9) : 0;
      finalRLast = Number(Math.max(0, rLast - (comboPLast * comboLen)).toFixed(2));
    }

    const comboTotalQty = (fullBars * comboPFull) + (hasPartialLast ? comboPLast : 0);
    if (comboTotalQty <= 0) return null;

    const finalMap = new Map();
    const pushRem = (len, cnt) => {
      if (len > 0.05 && cnt > 0) {
        const k = Number(len.toFixed(2));
        finalMap.set(k, (finalMap.get(k) || 0) + cnt);
      }
    };
    pushRem(finalRFull, fullBars);
    if (hasPartialLast) pushRem(finalRLast, 1);

    const finalOffcutList = Array.from(finalMap.entries()).map(([length, quantity]) => ({ length, quantity }));
    const finalOffcutQty = finalOffcutList.reduce((acc, o) => acc + o.quantity, 0);
    const finalOffcutMeters = Number(finalOffcutList.reduce((acc, o) => acc + (o.length * o.quantity), 0).toFixed(2));
    const finalOffcutDisplay = finalOffcutList.length === 0
      ? '0 ม. (เศษ 0%!)'
      : finalOffcutList.map(o => `${o.length} ม. (${o.quantity} ท่อน)`).join(' + ');

    const unitW = currentCalc.unitWeight || 2.47;
    const comboCutMeters = Number((comboLen * comboTotalQty).toFixed(2));
    const comboWeightKg = Number((comboCutMeters * unitW).toFixed(2));
    const standaloneMaxP = Math.max(1, Math.floor((sLen / comboLen) + 1e-9));
    const savedStandardBars = Math.ceil(comboTotalQty / standaloneMaxP);
    const savedWeightKg = Number((savedStandardBars * sLen * unitW).toFixed(2));
    const totalMatMeters = barsNeeded * sLen;
    const finalWastePercent = totalMatMeters > 0 ? Number(((finalOffcutMeters / totalMatMeters) * 100).toFixed(1)) : 0;

    return {
      comboLen,
      comboPFull,
      comboPLast,
      comboPerBar: comboPFull || comboPLast,
      comboTotalQty,
      comboCutMeters,
      comboWeightKg,
      finalRFull,
      finalRLast,
      finalOffcutList,
      finalOffcutQty,
      finalOffcutMeters,
      finalOffcutDisplay,
      finalWastePercent,
      savedStandardBars,
      savedWeightKg,
      combinedWeightKg: Number(((currentCalc.totalWeightKg || 0) + comboWeightKg).toFixed(2))
    };
  })();

  // เปิดหน้าต่างถอดวัสดุโดยเลือกใช้เศษเหล็กท่อนนี้จากคลังทันที (1 คลิก — รองรับทั้งจากแท็บคลังเศษและจากวงกลมสีเขียวในตาราง BBS)
  const handleStartUseOffcut = (offcut, sourceItem = null) => {
    if (!offcut) return;
    const oType = (offcut.rebarType || offcut.barType || sourceItem?.rebarType || 'DB20').trim();
    const isRebarType = /^(RB|DB)\d+/i.test(oType);
    const isBeamType = /^(H|I|WF)[-\s]/i.test(oType);
    const isPvcType = /PVC|ท่อ|ชั้น/i.test(oType);
    const detectedCategory = sourceItem?.materialCategory || (isRebarType ? 'rebar' : (isBeamType ? 'beam' : (isPvcType ? 'pvc' : 'box_c_pipe')));
    const availQty = Math.max(1, parseInt(offcut.quantity ?? 0) || 1);
    const srcLabel = sourceItem?.label || offcut.sourceLabel || 'คลังเศษ';
    setEditingRebarItem(null);
    setRebarForm({
      ...rebarForm,
      group: sourceItem?.group || offcut.group || availableRebarGroups[0] || 'งานเสา',
      label: '',
      materialCategory: detectedCategory,
      rebarType: oType,
      standardLength: Number(sourceItem?.standardLength) || (detectedCategory === 'pvc' ? 4 : (detectedCategory === 'box_c_pipe' ? 6 : 12)),
      cutLength: Number(offcut.length) || 1.0,
      quantity: availQty,
      usedFor: `ดึงเศษจาก ${srcLabel}`,
      note: '',
      isReusedOffcut: true,
      reusedOffcutId: offcut.id,
      reusedOffcutIds: [offcut.id],
      useCustomPiecesPerBar: false,
      customPiecesPerBar: 1,
      enableComboCut: false,
      comboGroup: '',
      comboLabel: '',
      comboCutLength: 0,
      comboNote: ''
    });
    setIsRebarEditorOpen(true);
  };

  // ฟังก์ชันลบรายการเศษเหล็กออกจากคลัง (ข้อกำหนด 6)
  const handleDeleteOffcut = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('คุณต้องการลบรายการเศษเหล็กนี้ออกจากระบบใช่หรือไม่?')) return;
    try {
      await api.deleteRebarOffcut(id);
      showFeedback('success', 'ลบรายการเศษเหล็กออกจากระบบเรียบร้อย');
      loadRebarData();
    } catch (err) {
      showFeedback('error', 'ลบเศษเหล็กไม่สำเร็จ: ' + err.message);
    }
  };

  // แยกหมวดคลังเศษ: เศษยาวพร้อมใช้ (>= minUsableOffcutLength) vs เศษสั้น/เศษทิ้ง (< minUsableOffcutLength)
  const availableOffcutsAll = rebarOffcuts.filter(o => o.status === 'available');
  const usableOffcutsList = availableOffcutsAll.filter(o => Number(o.length) >= minUsableOffcutLength);
  const shortScrapOffcutsList = availableOffcutsAll.filter(o => Number(o.length) < minUsableOffcutLength);
  const usedOffcutsList = rebarOffcuts.filter(o => o.status === 'used');
  const sumOffcutPieces = (list) => list.reduce((s, o) => s + (o.status === 'used' ? (Number(o.usedQuantity || o.originalQuantity || o.quantity) || 1) : Number(o.quantity ?? 0)), 0);
  const sumOffcutMeters = (list) => Number(list.reduce((s, o) => s + ((Number(o.length) || 0) * (o.status === 'used' ? (Number(o.usedQuantity || o.originalQuantity || o.quantity) || 1) : Number(o.quantity ?? 0))), 0).toFixed(2));
  const sumOffcutWeight = (list) => Number(list.reduce((s, o) => s + (Number(o.weightKg) || 0), 0).toFixed(2));
  const availableOffcutTypes = Array.from(new Set(rebarOffcuts.map(o => (o.rebarType || o.barType || '').toUpperCase().trim()).filter(Boolean)))
    .sort((a, b) => getRebarSortRank(a) - getRebarSortRank(b));

  const filteredOffcuts = rebarOffcuts
    .filter((o) => {
      const matchStatus =
        offcutFilter === 'all' ? true :
        offcutFilter === 'usable' ? (o.status === 'available' && Number(o.length) >= minUsableOffcutLength) :
        offcutFilter === 'scrap' ? (o.status === 'available' && Number(o.length) < minUsableOffcutLength) :
        o.status === offcutFilter;
      const matchType = !offcutFilterType || (o.rebarType || o.barType || '').toUpperCase().trim() === offcutFilterType;
      return matchStatus && matchType;
    })
    .sort((a, b) => {
      const mul = offcutSortDir === 'asc' ? 1 : -1;
      let diff = 0;
      if (offcutSortBy === 'length') {
        diff = (Number(a.length) || 0) - (Number(b.length) || 0);
      } else if (offcutSortBy === 'time') {
        diff = getRecordTimestamp(a) - getRecordTimestamp(b);
      } else if (offcutSortBy === 'name') {
        diff = compareNaturalThai(a.sourceLabel, b.sourceLabel);
      } else if (offcutSortBy === 'size') {
        diff = getRebarSortRank(a.rebarType || a.barType) - getRebarSortRank(b.rebarType || b.barType);
      } else if (offcutSortBy === 'quantity') {
        const qa = a.status === 'used' ? (Number(a.usedQuantity || a.originalQuantity) || 0) : Number(a.quantity ?? 0);
        const qb = b.status === 'used' ? (Number(b.usedQuantity || b.originalQuantity) || 0) : Number(b.quantity ?? 0);
        diff = qa - qb;
      } else if (offcutSortBy === 'weight') {
        diff = (Number(a.weightKg) || 0) - (Number(b.weightKg) || 0);
      }
      if (diff !== 0) return diff * mul;
      return compareNaturalThai(a.sourceLabel, b.sourceLabel);
    });
  const unreadMessagesCount = messages.filter(m => m.status === 'unread').length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden transition-colors">
        
        {/* Top Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>ระบบจัดการหลังบ้าน (Admin Back-Office)</span>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/40">
                  ยุทธการ คำกลอน
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                จัดการผลงาน ถอดเหล็กเส้น คลังเศษเหล็ก ตรวจหน้างาน และข้อความจ้างงาน
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert Toast */}
        {feedback && (
          <div className={`px-6 py-2.5 text-xs font-medium flex items-center justify-between ${
            feedback.type === 'error' ? 'bg-rose-500 text-white' :
            feedback.type === 'info' ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'
          }`}>
            <span>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} className="opacity-80 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none py-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('projects')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'projects'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" /> ผลงาน ({projects.length})
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'categories'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Tag className="w-4 h-4" /> หมวดหมู่ ({categories.length})
          </button>

          {/* Rebar & Offcuts Main Tab */}
          <button
            onClick={() => setActiveTab('rebar')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'rebar'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <Boxes className="w-4 h-4 text-amber-500" /> ถอดเหล็กเส้น & คลังเศษ ({rebarItems.length})
          </button>

          {/* AI AutoCAD Live Drawing Studio Tab */}
          <button
            onClick={() => setActiveTab('cad_ai')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'cad_ai'
                ? 'bg-gradient-to-r from-indigo-600 to-emerald-600 text-white shadow-sm font-bold'
                : 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 font-bold border border-indigo-200/70 dark:border-indigo-800/50'
            }`}
          >
            <Compass className="w-4 h-4" /> AI เขียนแบบ AutoCAD สด
            <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black">LIVE</span>
          </button>

          {/* Eccentric Pile Cap & Strap Beam Calculation Tab */}
          <button
            onClick={() => setActiveTab('eccentric_pile')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'eccentric_pile'
                ? 'bg-gradient-to-r from-amber-600 to-emerald-600 text-white shadow-sm font-bold'
                : 'text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 font-bold border border-amber-200/80 dark:border-amber-800/50'
            }`}
          >
            <Calculator className="w-4 h-4" /> คำนวณเยื้องศูนย์
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[9px] font-black">NEW</span>
          </button>

          <button
            onClick={() => setActiveTab('sitelogs')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'sitelogs'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-4 h-4" /> บันทึกตรวจงาน ({siteLogs.length})
          </button>

          <button
            onClick={() => setActiveTab('vault')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'vault'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Lock className="w-4 h-4" /> ข้อมูลส่วนตัว (PIN)
          </button>

          <button
            onClick={() => setActiveTab('messages')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors relative ${
              activeTab === 'messages'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> ข้อความจ้างงาน
            {unreadMessagesCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold">
                {unreadMessagesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'settings'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <SettingsIcon className="w-4 h-4" /> ตั้งค่าโปรไฟล์ & ระบบ
          </button>

          <button
            onClick={() => setActiveTab('system')}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'system'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Database className="w-4 h-4" /> สถานะระบบ & Database
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">

          {/* ========================================================
              TAB: REBAR CUT LIST & OFFCUT INVENTORY
             ======================================================== */}
          {activeTab === 'rebar' && (
            <div className="space-y-6">
              
              {/* Header & Sub-Tab Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Boxes className="w-5 h-5 text-emerald-500" />
                    <span>งานถอดเหล็กเส้น (BBS) & ระบบคลังเศษเหล็กนำกลับมาใช้</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    คำนวณเส้นเต็ม เศษเหลือ นำเศษกลับมาใช้ ระบุปลายทาง และซิงก์ AutoCAD/SketchUp สองทิศทาง
                  </p>
                </div>
                
                {/* Sub-tab Pill Switcher */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-200 dark:bg-slate-800 rounded-2xl">
                  <button
                    onClick={() => setRebarSubTab('bbs')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      rebarSubTab === 'bbs'
                        ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    1. ตารางตัดเหล็กเส้น (BBS)
                  </button>
                  <button
                    onClick={() => setRebarSubTab('offcuts')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      rebarSubTab === 'offcuts'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Recycle className="w-3.5 h-3.5" />
                    <span>2. คลังเศษเหล็กสะสม ({rebarOffcuts.filter(o => o.status === 'available').length})</span>
                  </button>
                  <button
                    onClick={() => setRebarSubTab('guide')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      rebarSubTab === 'guide'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>3. วิธีใช้งานใน CAD & SketchUp</span>
                  </button>
                </div>
              </div>

              {/* Sub-Tab 1: BBS Cut List */}
              {rebarSubTab === 'bbs' && (
                <div className="space-y-6">
                  {/* Summary Metric Cards — เปลี่ยนตัวเลขสรุปอัตโนมัติตามหมวดงานและกลุ่มที่เลือก */}
                  {(() => {
                    if (summaryTabFilter === 'area_sqm') {
                      const g = categorySummaries.areaSqm.grand;
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">รายการงาน ตร.ม.</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                              {g.itemCount} <span className="text-xs font-normal text-slate-500">รายการ</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">พื้นที่เต็มรวม</div>
                            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
                              {g.grossAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">หักช่องเปิดรวม</div>
                            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                              -{g.deductAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">พื้นที่สุทธิรวม</div>
                            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                              {g.netAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 shadow-sm col-span-2 sm:col-span-1">
                            <div className="text-[11px] font-semibold text-slate-500">รวมเผื่อสั่ง / BOQ</div>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                              {g.totalAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    if (summaryTabFilter === 'ceiling') {
                      const g = categorySummaries.ceiling.grand;
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-teal-200 dark:border-teal-900/60 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">พื้นที่ฝ้าสุทธิรวม</div>
                            <div className="text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                              {g.netAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">แผ่นฝ้าที่ต้องสั่ง</div>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                              {g.boardQty.toLocaleString()} <span className="text-xs font-normal text-slate-500">แผ่น/เส้น</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">โครงคร่าวหลัก</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                              {g.frameBars.toLocaleString()} <span className="text-xs font-normal text-slate-500">เส้น</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">ฉากริม / สกรู</div>
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                              {g.wallAngleBars.toLocaleString()} <span className="text-xs font-normal text-slate-500">เส้น</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm col-span-2 sm:col-span-1">
                            <div className="text-[11px] font-semibold text-slate-500">สีทาฝ้ารวม</div>
                            <div className="text-2xl font-bold text-violet-600 dark:text-violet-400 mt-1">
                              {g.paintGallons.toFixed(1)} <span className="text-xs font-normal text-slate-500">ก.ล. ({g.paintBuckets.toFixed(1)} ถัง)</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    if (summaryTabFilter === 'wall_finish') {
                      const g = categorySummaries.wallFinish.grand;
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">พื้นที่ผนังสุทธิ</div>
                            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                              {g.netWallAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">จำนวนอิฐสั่งซื้อ</div>
                            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
                              {g.totalBrickQty.toLocaleString()} <span className="text-xs font-normal text-slate-500">ก้อน/แผ่น</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">ปูนก่อ + ปูนฉาบ</div>
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                              {Math.ceil(g.totalMortarBags + g.totalPlasterBags).toLocaleString()} <span className="text-xs font-normal text-slate-500">ถุง</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">พื้นที่ทาสีรวม</div>
                            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
                              {g.totalPaintAreaSqm.toFixed(2)} <span className="text-xs font-normal text-slate-500">ตร.ม.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm col-span-2 sm:col-span-1">
                            <div className="text-[11px] font-semibold text-slate-500">ปริมาณสีรวม</div>
                            <div className="text-2xl font-bold text-violet-600 dark:text-violet-400 mt-1">
                              {g.totalPaintGallons.toFixed(1)} <span className="text-xs font-normal text-slate-500">ก.ล. ({g.totalPaintBuckets.toFixed(1)} ถัง)</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    if (summaryTabFilter === 'concrete') {
                      const g = categorySummaries.concrete.grand;
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">จำนวนชิ้นส่วนคอนกรีต</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                              {g.count.toLocaleString()} <span className="text-xs font-normal text-slate-500">จุด</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">ปริมาตรสุทธิ</div>
                            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
                              {g.netVolume.toFixed(2)} <span className="text-xs font-normal text-slate-500">คิว</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">เผื่อเทรวม</div>
                            <div className="text-2xl font-bold text-slate-600 dark:text-slate-300 mt-1">
                              +{g.wasteVolume.toFixed(2)} <span className="text-xs font-normal text-slate-500">คิว</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">ปริมาตรรวมสั่งซื้อ</div>
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                              {g.totalVolume.toFixed(2)} <span className="text-xs font-normal text-slate-500">คิว</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm col-span-2 sm:col-span-1">
                            <div className="text-[11px] font-semibold text-slate-500">น้ำหนักประมาณการ</div>
                            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                              {(g.totalWeightKg / 1000).toFixed(2)} <span className="text-xs font-normal text-slate-500">ตัน</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    if (summaryTabFilter === 'plate') {
                      const g = categorySummaries.plate.grand;
                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-purple-200 dark:border-purple-900/60 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">จำนวนเพลทรวม</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                              {g.quantity.toLocaleString()} <span className="text-xs font-normal text-slate-500">แผ่น</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">น้ำหนักเพลทรวม</div>
                            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
                              {g.plateWeightKg.toFixed(2)} <span className="text-xs font-normal text-slate-500">กก.</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">J-Bolt รวม</div>
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                              {g.totalJBolts.toLocaleString()} <span className="text-xs font-normal text-slate-500">ชุด</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <div className="text-[11px] font-semibold text-slate-500">น็อต / แหวน</div>
                            <div className="text-2xl font-bold text-slate-700 dark:text-slate-200 mt-1">
                              {g.totalNuts.toLocaleString()} <span className="text-xs font-normal text-slate-500">/ {g.totalWashers.toLocaleString()}</span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-purple-200 dark:border-purple-900/60 shadow-sm col-span-2 sm:col-span-1">
                            <div className="text-[11px] font-semibold text-slate-500">น้ำหนักรวมทั้งสิ้น</div>
                            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                              {g.totalWeightKg.toFixed(2)} <span className="text-xs font-normal text-slate-500">กก.</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    // Default: Steel / Linear / All KPI cards
                    const scopedLinear = activeTabItems.filter(it =>
                      selectedRebarGroup === 'ทั้งหมด' || (it.group || it.category || 'งานโครงสร้างทั่วไป') === selectedRebarGroup
                    );
                    const useScopedKpi = summaryTabFilter !== 'all' || selectedRebarGroup !== 'ทั้งหมด';
                    const kpiBarsVal = useScopedKpi
                      ? scopedLinear.reduce((acc, it) => {
                          const rawB = it.standardBarsNeeded !== undefined ? Number(it.standardBarsNeeded) : (Number(it.barsNeeded) || 0);
                          return acc + (it.isComboSecondary || (it.isReusedOffcut && !(rawB > 0)) ? 0 : rawB);
                        }, 0)
                      : (rebarSummary?.totalStandardBars || rebarSummary?.barsNeeded || 0);
                    const kpiCutVal = useScopedKpi
                      ? Number(scopedLinear.reduce((acc, it) => acc + (Number(it.totalCutLength) || 0), 0).toFixed(2))
                      : (rebarSummary?.totalCutLength || rebarSummary?.totalCutMeters || 0);
                    const kpiScrapVal = useScopedKpi
                      ? Number(scopedLinear.reduce((acc, it) => acc + (Number(it.totalScrapLength) || 0), 0).toFixed(2))
                      : (rebarSummary?.totalScrapLength || rebarSummary?.totalOffcutMeters || 0);
                    const kpiOffcutPcsVal = (useScopedKpi ? scopedLinear : rebarItems).reduce((acc, itm) => {
                      const ob = itm.offcutPerBar || 0;
                      if (ob <= 0 || itm.isReusedOffcut) return acc;
                      const pcs = itm.piecesPerBar || itm.piecesPerStandardBar || 1;
                      const bn = itm.standardBarsNeeded !== undefined ? itm.standardBarsNeeded : (itm.barsNeeded || 0);
                      const q = itm.offcutQuantity !== undefined && itm.offcutQuantity !== null ? Number(itm.offcutQuantity) : (pcs > 1 ? Math.max(1, Math.floor(bn / pcs)) : bn);
                      return acc + (q || 0);
                    }, 0);
                    const kpiTonsVal = useScopedKpi
                      ? (scopedLinear.reduce((acc, it) => acc + (Number(it.totalWeightKg !== undefined ? it.totalWeightKg : (it.weightKg || 0))), 0) / 1000).toFixed(3)
                      : (rebarSummary?.totalWeightTons || (rebarSummary?.totalWeightKg ? (rebarSummary.totalWeightKg / 1000).toFixed(2) : 0));
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                          <div className="text-[11px] font-semibold text-slate-500">เหล็กมาตรฐานที่ต้องสั่ง</div>
                          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            {kpiBarsVal} <span className="text-xs font-normal text-slate-500">เส้น</span>
                          </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                          <div className="text-[11px] font-semibold text-slate-500">ความยาวตัดใช้จริง</div>
                          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                            {kpiCutVal} <span className="text-xs font-normal text-slate-500">ม.</span>
                          </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                          <div className="text-[11px] font-semibold text-slate-500">เศษเหล็กคงเหลือรวม</div>
                          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                            {kpiScrapVal} <span className="text-xs font-normal text-slate-500">ม.</span>
                          </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                          <div className="text-[11px] font-semibold text-slate-500">จำนวนท่อนเศษคงเหลือ</div>
                          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                            {kpiOffcutPcsVal} <span className="text-xs font-normal text-slate-500">ท่อน</span>
                          </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm col-span-2 sm:col-span-1">
                          <div className="text-[11px] font-semibold text-slate-500">น้ำหนักเหล็กตัดใช้</div>
                          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                            {kpiTonsVal} <span className="text-xs font-normal text-slate-500">ตัน</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Actions & Integration Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRebarItem(null);
                          setRebarForm(buildDefaultFormForCategory(summaryTabFilter === 'all' ? 'rebar' : summaryTabFilter));
                          setIsRebarEditorOpen(true);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                      >
                        <Plus className="w-4 h-4" />
                        {summaryTabFilter === 'all'
                          ? 'เพิ่มรายการถอดวัสดุ (BBS)'
                          : `เพิ่มรายการ${CATEGORY_DISPLAY_NAMES[summaryTabFilter] || ''}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadRebarData(true)}
                        className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${rebarLoading ? 'animate-spin' : ''}`} /> ซิงก์ทันที
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={api.getAutoCADPluginUrl()}
                        download="rebar_sync.lsp"
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow"
                      >
                        <Download className="w-3.5 h-3.5" /> โหลดปลั๊กอิน AutoCAD (.lsp)
                      </a>
                      <a
                        href={api.getSketchUpPluginUrl()}
                        download="rebar_live_sync.rb"
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow"
                      >
                        <Download className="w-3.5 h-3.5" /> โหลดปลั๊กอิน SketchUp (.rb)
                      </a>
                      <a
                        href={(() => {
                          const sortOpts = getSortOptionsForCategory(summaryTabFilter);
                          const effectiveSortBy = sortOpts.some(o => o.id === bbsSortBy) ? bbsSortBy : sortOpts[0].id;
                          return api.getRebarXlsxUrl({
                            category: summaryTabFilter,
                            sortBy: effectiveSortBy,
                            sortDir: bbsSortDir,
                            group: selectedRebarGroup,
                            size: selectedRebarSize,
                            minUsable: minUsableOffcutLength
                          });
                        })()}
                        download
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow"
                        title={`ส่งออก Excel หมวด${CATEGORY_DISPLAY_NAMES[summaryTabFilter] || 'ทั้งหมด'} แบบมีสี/กรอบ/สูตร ตรงตามการเรียงและตัวกรองที่เลือก`}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        {summaryTabFilter === 'all'
                          ? 'ส่งออก Excel รวมทุกหมวด (.xlsx)'
                          : `ส่งออก Excel ${CATEGORY_DISPLAY_NAMES[summaryTabFilter]} (.xlsx)`}
                      </a>
                      {summaryTabFilter !== 'all' && (
                        <a
                          href={api.getRebarXlsxUrl({
                            category: 'all',
                            sortBy: 'size',
                            sortDir: 'asc',
                            minUsable: minUsableOffcutLength
                          })}
                          download
                          className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow"
                          title="ส่งออกไฟล์ Excel Master BOQ รวมทุกหมวดงานแยกชีทในไฟล์เดียว"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> รวมทุกหมวด
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Filter Pills Bar: กลุ่ม/หมวดหมู่ & ขนาดเหล็ก (ข้อกำหนด 9, 11) */}
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          🏗️ กรองตามกลุ่ม/หมวด:
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedRebarGroup('ทั้งหมด')}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                            selectedRebarGroup === 'ทั้งหมด'
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          ทั้งหมด ({activeTabItems.length})
                        </button>
                        {availableRebarGroups.map(grp => (
                          <button
                            key={grp}
                            type="button"
                            onClick={() => setSelectedRebarGroup(grp)}
                            className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                              selectedRebarGroup === grp
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {grp}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPerGroupBreakdown(!showPerGroupBreakdown)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all ${
                            showPerGroupBreakdown
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {showPerGroupBreakdown ? '📊 แสดงสรุปแบบรวม' : '📑 สรุปแยกรายหมวดหมู่ (ข้อ 11)'}
                        </button>
                      </div>
                    </div>

                    {!['wall_finish', 'ceiling', 'area_sqm', 'concrete', 'plate'].includes(summaryTabFilter) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        📏 กรองตามขนาดเหล็ก (เรียงเล็กไปใหญ่):
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedRebarSize('ทั้งหมด')}
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-medium ${
                          selectedRebarSize === 'ทั้งหมด'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        ทุกขนาด
                      </button>
                      {availableRebarSizes.map(sz => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedRebarSize(sz)}
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-medium ${
                            selectedRebarSize === sz
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                    )}
                  </div>

                  {/* ========================================================
                      งานสรุปแยกแต่ละหมวดหมู่วัสดุ ไม่รวมกัน (ข้อกำหนด 2 & 3)
                     ======================================================== */}
                  <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <span className="text-xs font-bold px-2 text-slate-700 dark:text-slate-300">
                      📑 เลือกดูหมวดงาน:
                    </span>
                    {[
                      { id: 'all', label: 'ดูทุกหมวดแยกตาราง' },
                      { id: 'rebar', icon: '🔩', label: 'เหล็กเส้น' },
                      { id: 'concrete', icon: '🧱', label: 'ปูนคอนกรีต' },
                      { id: 'wall_finish', icon: '🎨', label: 'ก่อ-ฉาบ-ทาสี' },
                      { id: 'ceiling', icon: '🏠', label: 'ฝ้าเพดาน' },
                      { id: 'area_sqm', icon: '📐', label: 'คิดเป็น ตร.ม.' },
                      { id: 'beam', icon: '🏗️', label: 'เหล็กบีม' },
                      { id: 'plate', icon: '⬛', label: 'เหล็กเพลท & J-Bolt' },
                      { id: 'box_c_pipe', icon: '📦', label: 'กล่อง/C/ท่อ' },
                      { id: 'pvc', icon: '💧', label: 'ท่อ PVC & ข้อต่อ' }
                    ].map(tab => {
                      const tabCnt = tab.id === 'all'
                        ? rebarItems.length
                        : rebarItems.filter(it => (it.materialCategory || 'rebar') === tab.id).length;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setSummaryTabFilter(tab.id);
                            setSelectedRebarGroup('ทั้งหมด');
                            setSelectedRebarSize('ทั้งหมด');
                            const nextOpts = getSortOptionsForCategory(tab.id);
                            if (!nextOpts.some(o => o.id === bbsSortBy)) {
                              setBbsSortBy(nextOpts[0].id);
                              setBbsSortDir(nextOpts[0].defaultDir || 'asc');
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                            summaryTabFilter === tab.id
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {tab.icon && <span>{tab.icon}</span>}
                          <span>{tab.label}</span>
                          {tabCnt > 0 && (
                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${summaryTabFilter === tab.id ? 'bg-white/25 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                              {tabCnt}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* 1. สรุปหมวดงานเหล็กเส้น (มอก.) */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'rebar') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gradient-to-r from-emerald-500/10 to-teal-500/10">
                        <div>
                          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>🔩 ตารางสรุปงานเหล็กเส้นมาตรฐาน (มอก. 24-2559 / 20-2559):</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                              {selectedRebarGroup === 'ทั้งหมด' ? 'ทุกหมวด' : `หมวด ${selectedRebarGroup}`}
                            </span>
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            แสดงจำนวนเส้นมาตรฐานที่ต้องสั่ง แยกตามสเปก 10m และ 12m (เรียงจากเล็กไปหามาก)
                          </p>
                        </div>
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
                          <span className="text-[11px] px-2 font-bold text-slate-500">ดูสเปก:</span>
                          <button
                            type="button"
                            onClick={() => setLengthViewFilter('all')}
                            className={`px-2.5 py-1 rounded-lg font-bold ${lengthViewFilter === 'all' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
                          >
                            ทั้งหมด (10m, 12m)
                          </button>
                          <button
                            type="button"
                            onClick={() => setLengthViewFilter('10')}
                            className={`px-2.5 py-1 rounded-lg font-bold ${lengthViewFilter === '10' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
                          >
                            เฉพาะ 10m
                          </button>
                          <button
                            type="button"
                            onClick={() => setLengthViewFilter('12')}
                            className={`px-2.5 py-1 rounded-lg font-bold ${lengthViewFilter === '12' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
                          >
                            เฉพาะ 12m
                          </button>
                        </div>
                      </div>

                      {categorySummaries.rebar.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการเหล็กเส้นในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 uppercase tracking-wider font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-3">ขนาดเหล็ก (มอก.)</th>
                                {(lengthViewFilter === 'all' || lengthViewFilter === '10') && (
                                  <th className="p-3 text-right text-blue-700 dark:text-blue-400">เส้น (10 ม.)</th>
                                )}
                                {(lengthViewFilter === 'all' || lengthViewFilter === '12') && (
                                  <th className="p-3 text-right text-indigo-700 dark:text-indigo-400">เส้น (12 ม.)</th>
                                )}
                                <th className="p-3 text-right font-black text-slate-900 dark:text-white">รวมจำนวนเส้น</th>
                                <th className="p-3 text-right">ความยาวตัดจริง (ม.)</th>
                                <th className="p-3 text-right">น้ำหนักรวม (กก.)</th>
                                <th className="p-3 text-right text-indigo-600 dark:text-indigo-400">น้ำหนักรวม (ตัน)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.rebar.rows.map(row => (
                                <tr key={row.type} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-3 font-bold text-slate-900 dark:text-white">
                                    <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-extrabold border border-amber-200 dark:border-amber-800/60">
                                      {row.type}
                                    </span>
                                  </td>
                                  {(lengthViewFilter === 'all' || lengthViewFilter === '10') && (
                                    <td className="p-3 text-right font-semibold text-blue-600 dark:text-blue-400">
                                      {row.bars10m > 0 ? `${row.bars10m} เส้น` : '-'}
                                    </td>
                                  )}
                                  {(lengthViewFilter === 'all' || lengthViewFilter === '12') && (
                                    <td className="p-3 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                                      {row.bars12m > 0 ? `${row.bars12m} เส้น` : '-'}
                                    </td>
                                  )}
                                  <td className="p-3 text-right font-black text-slate-900 dark:text-white text-sm">
                                    {row.totalBars} เส้น
                                  </td>
                                  <td className="p-3 text-right text-slate-700 dark:text-slate-300">
                                    {row.totalCutMeters.toFixed(2)} ม.
                                  </td>
                                  <td className="p-3 text-right font-semibold text-slate-900 dark:text-white">
                                    {row.totalCutWeightKg.toFixed(2)} กก.
                                  </td>
                                  <td className="p-3 text-right font-bold text-indigo-600 dark:text-indigo-400">
                                    {(row.totalCutWeightKg / 1000).toFixed(3)} ตัน
                                  </td>
                                </tr>
                              ))}
                              <tr className="bg-slate-100/80 dark:bg-slate-800/70 font-black text-slate-900 dark:text-white border-t-2 border-slate-300 dark:border-slate-700">
                                <td className="p-3">รวมเหล็กเส้นทั้งหมด</td>
                                {(lengthViewFilter === 'all' || lengthViewFilter === '10') && (
                                  <td className="p-3 text-right text-blue-600 dark:text-blue-400">
                                    {categorySummaries.rebar.grand.bars10m} เส้น
                                  </td>
                                )}
                                {(lengthViewFilter === 'all' || lengthViewFilter === '12') && (
                                  <td className="p-3 text-right text-indigo-600 dark:text-indigo-400">
                                    {categorySummaries.rebar.grand.bars12m} เส้น
                                  </td>
                                )}
                                <td className="p-3 text-right text-sm">
                                  {categorySummaries.rebar.grand.totalBars} เส้น
                                </td>
                                <td className="p-3 text-right">
                                  {categorySummaries.rebar.grand.totalCutMeters.toFixed(2)} ม.
                                </td>
                                <td className="p-3 text-right">
                                  {categorySummaries.rebar.grand.totalCutWeightKg.toFixed(2)} กก.
                                </td>
                                <td className="p-3 text-right text-indigo-600 dark:text-indigo-400">
                                  {(categorySummaries.rebar.grand.totalCutWeightKg / 1000).toFixed(3)} ตัน
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2. สรุปหมวดงานปูนคอนกรีต */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'concrete') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-amber-500/10 to-orange-500/10">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>🧱 ตารางสรุปงานปูนคอนกรีต (ปริมาตรคิว m³):</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          สรุปยอดสั่งปูนคอนกรีตผสมเสร็จ แยกตามระดับกำลังอัด (Strength ksc)
                        </p>
                      </div>
                      {categorySummaries.concrete.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการปูนคอนกรีตในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-3">กำลังอัดคอนกรีต (Strength)</th>
                                <th className="p-3 text-right">จำนวนชิ้นส่วน</th>
                                <th className="p-3 text-right">ปริมาตรสุทธิ (คิว)</th>
                                <th className="p-3 text-right">เผื่อเทรวม (คิว)</th>
                                <th className="p-3 text-right font-black text-amber-600 dark:text-amber-400">ปริมาตรรวมสั่ง (คิว)</th>
                                <th className="p-3 text-right">น้ำหนักประมาณการ (ตัน)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.concrete.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-3 font-bold text-slate-900 dark:text-white">
                                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                                      {row.strength}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right">{row.count} จุด/ชิ้น</td>
                                  <td className="p-3 text-right">{row.netVolume.toFixed(2)} คิว</td>
                                  <td className="p-3 text-right text-slate-500">+{row.wasteVolume.toFixed(2)} คิว</td>
                                  <td className="p-3 text-right font-black text-amber-600 dark:text-amber-400 text-sm">
                                    {row.totalVolume.toFixed(2)} คิว
                                  </td>
                                  <td className="p-3 text-right font-bold text-slate-700 dark:text-slate-300">
                                    {(row.totalWeightKg / 1000).toFixed(3)} ตัน
                                  </td>
                                </tr>
                              ))}
                              <tr className="bg-amber-50/80 dark:bg-amber-950/40 font-black text-slate-900 dark:text-white border-t-2 border-amber-300 dark:border-amber-700">
                                <td className="p-3">รวมปูนคอนกรีตทั้งหมด</td>
                                <td className="p-3 text-right">{categorySummaries.concrete.grand.count} จุด/ชิ้น</td>
                                <td className="p-3 text-right">{categorySummaries.concrete.grand.netVolume.toFixed(2)} คิว</td>
                                <td className="p-3 text-right">+{categorySummaries.concrete.grand.wasteVolume.toFixed(2)} คิว</td>
                                <td className="p-3 text-right text-amber-700 dark:text-amber-300 text-sm">
                                  {categorySummaries.concrete.grand.totalVolume.toFixed(2)} คิว
                                </td>
                                <td className="p-3 text-right">
                                  {(categorySummaries.concrete.grand.totalWeightKg / 1000).toFixed(3)} ตัน
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. สรุปหมวดงานเหล็กบีม */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'beam') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-500/10 to-indigo-500/10">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>🏗️ ตารางสรุปงานเหล็กบีม (H-Beam / I-Beam / WF):</span>
                        </h4>
                      </div>
                      {categorySummaries.beam.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการเหล็กบีมในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-3">ขนาดเหล็กบีม</th>
                                <th className="p-3 text-right">ท่อน (6 ม.)</th>
                                <th className="p-3 text-right">ท่อน (9 ม.)</th>
                                <th className="p-3 text-right">ท่อน (12 ม.)</th>
                                <th className="p-3 text-right font-black text-blue-600">รวมจำนวนท่อน</th>
                                <th className="p-3 text-right">ความยาวรวม (ม.)</th>
                                <th className="p-3 text-right">น้ำหนักรวม (กก.)</th>
                                <th className="p-3 text-right font-bold text-blue-600">น้ำหนักรวม (ตัน)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.beam.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-3 font-bold text-slate-900 dark:text-white">{row.size}</td>
                                  <td className="p-3 text-right">{row.bars6m > 0 ? `${row.bars6m} ท่อน` : '-'}</td>
                                  <td className="p-3 text-right">{row.bars9m > 0 ? `${row.bars9m} ท่อน` : '-'}</td>
                                  <td className="p-3 text-right">{row.bars12m > 0 ? `${row.bars12m} ท่อน` : '-'}</td>
                                  <td className="p-3 text-right font-black text-blue-600">{row.totalBars} ท่อน</td>
                                  <td className="p-3 text-right">{row.totalMeters.toFixed(2)} ม.</td>
                                  <td className="p-3 text-right">{row.totalWeightKg.toFixed(2)} กก.</td>
                                  <td className="p-3 text-right font-bold text-blue-600">{(row.totalWeightKg / 1000).toFixed(3)} ตัน</td>
                                </tr>
                              ))}
                              <tr className="bg-blue-50/80 dark:bg-blue-950/40 font-black text-slate-900 dark:text-white border-t-2 border-blue-300 dark:border-blue-700">
                                <td className="p-3">รวมเหล็กบีมทั้งหมด</td>
                                <td className="p-3 text-right">-</td>
                                <td className="p-3 text-right">-</td>
                                <td className="p-3 text-right">-</td>
                                <td className="p-3 text-right text-blue-700 dark:text-blue-300">{categorySummaries.beam.grand.totalBars} ท่อน</td>
                                <td className="p-3 text-right">{categorySummaries.beam.grand.totalMeters.toFixed(2)} ม.</td>
                                <td className="p-3 text-right">{categorySummaries.beam.grand.totalWeightKg.toFixed(2)} กก.</td>
                                <td className="p-3 text-right">{(categorySummaries.beam.grand.totalWeightKg / 1000).toFixed(3)} ตัน</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 4. สรุปหมวดงานเหล็กเพลท & J-Bolt */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'plate') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-purple-500/10 to-indigo-500/10">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>⬛ ตารางสรุปงานเหล็กเพลท & J-Bolt:</span>
                        </h4>
                      </div>
                      {categorySummaries.plate.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการเหล็กเพลทในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-3">ขนาดเพลท</th>
                                <th className="p-3 text-right">จำนวนแผ่น</th>
                                <th className="p-3 text-right">น้ำหนักเพลท (กก.)</th>
                                <th className="p-3">สเปก J-Bolt</th>
                                <th className="p-3 text-right">J-Bolt (ชุด)</th>
                                <th className="p-3 text-right">น้ำหนัก J-Bolt (กก.)</th>
                                <th className="p-3 text-right">น็อต/แหวน (ตัว)</th>
                                <th className="p-3 text-right font-black text-purple-600">น้ำหนักรวมทั้งสิ้น (กก.)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.plate.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-3 font-bold text-slate-900 dark:text-white">{row.size}</td>
                                  <td className="p-3 text-right font-bold">{row.quantity} แผ่น</td>
                                  <td className="p-3 text-right">{row.plateWeightKg.toFixed(2)} กก.</td>
                                  <td className="p-3">{row.jboltSpec}</td>
                                  <td className="p-3 text-right">{row.totalJBolts} ชุด</td>
                                  <td className="p-3 text-right">{row.totalJBoltWeightKg.toFixed(2)} กก.</td>
                                  <td className="p-3 text-right">{row.totalNuts} / {row.totalWashers}</td>
                                  <td className="p-3 text-right font-black text-purple-600">{row.totalWeightKg.toFixed(2)} กก.</td>
                                </tr>
                              ))}
                              <tr className="bg-purple-50/80 dark:bg-purple-950/40 font-black text-slate-900 dark:text-white border-t-2 border-purple-300 dark:border-purple-700">
                                <td className="p-3">รวมเพลท & J-Bolt ทั้งหมด</td>
                                <td className="p-3 text-right">{categorySummaries.plate.grand.quantity} แผ่น</td>
                                <td className="p-3 text-right">{categorySummaries.plate.grand.plateWeightKg.toFixed(2)} กก.</td>
                                <td className="p-3">-</td>
                                <td className="p-3 text-right">{categorySummaries.plate.grand.totalJBolts} ชุด</td>
                                <td className="p-3 text-right">{categorySummaries.plate.grand.totalJBoltWeightKg.toFixed(2)} กก.</td>
                                <td className="p-3 text-right">{categorySummaries.plate.grand.totalNuts} / {categorySummaries.plate.grand.totalWashers}</td>
                                <td className="p-3 text-right text-purple-700 dark:text-purple-300">{categorySummaries.plate.grand.totalWeightKg.toFixed(2)} กก.</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 5. สรุปหมวดงานเหล็กรูปพรรณ (กล่อง/C/ท่อ) */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'box_c_pipe') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-orange-500/10 to-amber-500/10">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>📦 ตารางสรุปงานเหล็กรูปพรรณ (เหล็กกล่อง, ตัวซี C, ท่อกลม):</span>
                        </h4>
                      </div>
                      {categorySummaries.box.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการเหล็กรูปพรรณในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-3">ชนิด / ขนาดเหล็ก</th>
                                <th className="p-3 text-right">จำนวนท่อน (6 ม.)</th>
                                <th className="p-3 text-right">ความยาวรวม (ม.)</th>
                                <th className="p-3 text-right">น้ำหนักรวม (กก.)</th>
                                <th className="p-3 text-right font-black text-orange-600">น้ำหนักรวม (ตัน)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.box.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-3 font-bold text-slate-900 dark:text-white">{row.size}</td>
                                  <td className="p-3 text-right font-black text-orange-600">{row.totalBars} ท่อน</td>
                                  <td className="p-3 text-right">{row.totalMeters.toFixed(2)} ม.</td>
                                  <td className="p-3 text-right">{row.totalWeightKg.toFixed(2)} กก.</td>
                                  <td className="p-3 text-right font-bold text-orange-600">{(row.totalWeightKg / 1000).toFixed(3)} ตัน</td>
                                </tr>
                              ))}
                              <tr className="bg-orange-50/80 dark:bg-orange-950/40 font-black text-slate-900 dark:text-white border-t-2 border-orange-300 dark:border-orange-700">
                                <td className="p-3">รวมเหล็กรูปพรรณทั้งหมด</td>
                                <td className="p-3 text-right text-orange-700 dark:text-orange-300">{categorySummaries.box.grand.totalBars} ท่อน</td>
                                <td className="p-3 text-right">{categorySummaries.box.grand.totalMeters.toFixed(2)} ม.</td>
                                <td className="p-3 text-right">{categorySummaries.box.grand.totalWeightKg.toFixed(2)} กก.</td>
                                <td className="p-3 text-right">{(categorySummaries.box.grand.totalWeightKg / 1000).toFixed(3)} ตัน</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 6. สรุปหมวดงานท่อ PVC & ข้อต่อ */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'pvc') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>💧 ตารางสรุปงานท่อ PVC และอุปกรณ์ข้อต่อ/วาล์ว:</span>
                        </h4>
                      </div>
                      {categorySummaries.pvc.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการท่อ PVC ในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-3">ชนิด / ขนาด</th>
                                <th className="p-3 text-right">จำนวนท่อน (4 ม.)</th>
                                <th className="p-3 text-right">จำนวนอุปกรณ์ (ชิ้น/ตัว)</th>
                                <th className="p-3 text-right">ความยาวรวม (ม.)</th>
                                <th className="p-3 text-right">น้ำหนักรวม (กก.)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.pvc.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-3 font-bold text-slate-900 dark:text-white">{row.name}</td>
                                  <td className="p-3 text-right">{row.isFitting ? '-' : `${row.bars4m} ท่อน`}</td>
                                  <td className="p-3 text-right font-bold text-cyan-600">{row.isFitting ? `${row.pieces} ตัว` : '-'}</td>
                                  <td className="p-3 text-right">{row.isFitting ? '-' : `${row.totalMeters.toFixed(2)} ม.`}</td>
                                  <td className="p-3 text-right">{row.isFitting ? '-' : `${row.totalWeightKg.toFixed(2)} กก.`}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 7. สรุปหมวดงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'wall_finish') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-violet-500/10 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>🧱🎨 ตารางสรุปงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (BOQ สถาปัตย์):</span>
                            {selectedRebarGroup !== 'ทั้งหมด' && (
                              <span className="text-rose-600 dark:text-rose-400 font-extrabold">หมวด {selectedRebarGroup}</span>
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            สรุปยอดสั่งซื้ออิฐ ปูนก่อ ปูนฉาบ ทราย สีรองพื้น และสีทับหน้า แยกตามชนิดวัสดุ (รวมเผื่อเสียหายแล้ว)
                          </p>
                        </div>
                        {categorySummaries.wallFinish.grand.itemCount > 0 && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                            <span className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200">
                              📐 ผนังสุทธิ {categorySummaries.wallFinish.grand.netWallAreaSqm.toFixed(2)} ตร.ม.
                            </span>
                            {categorySummaries.wallFinish.grand.totalBrickQty > 0 && (
                              <span className="px-2.5 py-1 rounded-lg bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-200">
                                🧱 อิฐรวม {categorySummaries.wallFinish.grand.totalBrickQty.toLocaleString()} ก้อน/แผ่น
                              </span>
                            )}
                            {categorySummaries.wallFinish.grand.totalPlasterAreaSqm > 0 && (
                              <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200">
                                🪣 ฉาบรวม {categorySummaries.wallFinish.grand.totalPlasterAreaSqm.toFixed(2)} ตร.ม. ({Math.ceil(categorySummaries.wallFinish.grand.totalPlasterBags)} ถุง)
                              </span>
                            )}
                            {categorySummaries.wallFinish.grand.totalPaintAreaSqm > 0 && (
                              <span className="px-2.5 py-1 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-200">
                                🎨 ทาสีรวม {categorySummaries.wallFinish.grand.totalPaintAreaSqm.toFixed(2)} ตร.ม. ({categorySummaries.wallFinish.grand.totalPaintGallons.toFixed(1)} ก.ล. / {categorySummaries.wallFinish.grand.totalPaintBuckets.toFixed(1)} ถัง)
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {categorySummaries.wallFinish.grand.itemCount === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการผนังก่ออิฐ-งานฉาบ-ทาสีในระบบ</div>
                      ) : (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                          {/* 7.1 สรุปงานก่ออิฐ */}
                          {categorySummaries.wallFinish.brickRows.length > 0 && (
                            <div className="overflow-x-auto">
                              <div className="px-3 py-1.5 bg-orange-50/70 dark:bg-orange-950/30 text-[11px] font-bold text-orange-800 dark:text-orange-300">
                                🧱 1. สรุปงานก่อผนัง (อิฐ + ปูนก่อ + ทรายหยาบ)
                              </div>
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                                  <tr>
                                    <th className="p-2.5">ชนิดอิฐ / ผนัง</th>
                                    <th className="p-2.5 text-right">พื้นที่ก่อ (ตร.ม.)</th>
                                    <th className="p-2.5 text-right text-orange-600 dark:text-orange-400">จำนวนสั่งซื้อ (รวมเผื่อ)</th>
                                    <th className="p-2.5 text-right">ปูนก่อ (ถุง 50 กก.)</th>
                                    <th className="p-2.5 text-right">ทรายหยาบ (คิว)</th>
                                    <th className="p-2.5 text-right">น้ำหนักผนัง (ตัน)</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                                  {categorySummaries.wallFinish.brickRows.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                                        {row.label}
                                        <span className="block text-[10px] font-normal text-slate-400">{row.mortarLabel}</span>
                                      </td>
                                      <td className="p-2.5 text-right">{row.areaSqm.toFixed(2)} ตร.ม.</td>
                                      <td className="p-2.5 text-right font-black text-orange-600 dark:text-orange-400">
                                        {row.qty.toLocaleString()} {row.unit}
                                      </td>
                                      <td className="p-2.5 text-right font-semibold">
                                        {row.mortarBags > 0 ? `${row.mortarBags.toFixed(1)} ถุง (สั่ง ${Math.ceil(row.mortarBags)} ถุง)` : '-'}
                                      </td>
                                      <td className="p-2.5 text-right">{row.sandCum > 0 ? `${row.sandCum.toFixed(2)} คิว` : '-'}</td>
                                      <td className="p-2.5 text-right text-slate-500">{(row.deadLoadKg / 1000).toFixed(2)} ตัน</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {/* 7.2 สรุปงานฉาบปูน */}
                          {categorySummaries.wallFinish.plasterRows.length > 0 && (
                            <div className="overflow-x-auto">
                              <div className="px-3 py-1.5 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                                🪣 2. สรุปงานฉาบปูน (ปูนฉาบ + ทรายละเอียด)
                              </div>
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                                  <tr>
                                    <th className="p-2.5">ชนิดปูนฉาบ</th>
                                    <th className="p-2.5 text-right">พื้นที่ฉาบรวม (ตร.ม.)</th>
                                    <th className="p-2.5 text-right text-amber-600 dark:text-amber-400">ปูนฉาบที่ต้องใช้ (ถุง)</th>
                                    <th className="p-2.5 text-right">ทรายละเอียด (คิว)</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                                  {categorySummaries.wallFinish.plasterRows.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-2.5 font-bold text-slate-900 dark:text-white">{row.label}</td>
                                      <td className="p-2.5 text-right">{row.areaSqm.toFixed(2)} ตร.ม.</td>
                                      <td className="p-2.5 text-right font-black text-amber-600 dark:text-amber-400">
                                        {row.cementBags.toFixed(1)} ถุง (สั่ง {Math.ceil(row.cementBags)} ถุง)
                                      </td>
                                      <td className="p-2.5 text-right">{row.sandCum > 0 ? `${row.sandCum.toFixed(2)} คิว` : '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {/* 7.3 สรุปงานทาสี */}
                          {categorySummaries.wallFinish.paintRows.length > 0 && (
                            <div className="overflow-x-auto">
                              <div className="px-3 py-1.5 bg-violet-50/70 dark:bg-violet-950/30 text-[11px] font-bold text-violet-800 dark:text-violet-300">
                                🎨 3. สรุปงานทาสี (สีรองพื้น + สีทับหน้า — 1 ถังใหญ่ = 5 แกลลอน)
                              </div>
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                                  <tr>
                                    <th className="p-2.5">ชนิดสีทาผนัง</th>
                                    <th className="p-2.5 text-right">พื้นที่ทาสีรวม (ตร.ม.)</th>
                                    <th className="p-2.5 text-right">สีรองพื้น (แกลลอน / ถัง)</th>
                                    <th className="p-2.5 text-right">สีทับหน้า (แกลลอน / ถัง)</th>
                                    <th className="p-2.5 text-right text-violet-600 dark:text-violet-400">รวมสีทั้งหมด</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                                  {categorySummaries.wallFinish.paintRows.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-2.5 font-bold text-slate-900 dark:text-white">{row.label}</td>
                                      <td className="p-2.5 text-right">{row.areaSqm.toFixed(2)} ตร.ม.</td>
                                      <td className="p-2.5 text-right">
                                        {row.primerGallons > 0 ? `${row.primerGallons.toFixed(2)} ก.ล. (${row.primerBuckets.toFixed(2)} ถัง)` : '-'}
                                      </td>
                                      <td className="p-2.5 text-right">
                                        {row.topGallons > 0 ? `${row.topGallons.toFixed(2)} ก.ล. (${row.topBuckets.toFixed(2)} ถัง)` : '-'}
                                      </td>
                                      <td className="p-2.5 text-right font-black text-violet-600 dark:text-violet-400">
                                        {row.totalGallons.toFixed(2)} ก.ล. ({row.totalBuckets.toFixed(2)} ถัง 5 ก.ล.)
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 8. สรุปหมวดงานฝ้าเพดาน */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'ceiling') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-teal-500/10 to-cyan-500/10 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>🏠 ตารางสรุปงานฝ้าเพดาน (พื้นที่ ตร.ม. & รายการสั่งซื้อวัสดุ):</span>
                            {selectedRebarGroup !== 'ทั้งหมด' && (
                              <span className="text-teal-600 dark:text-teal-400 font-extrabold">หมวด {selectedRebarGroup}</span>
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            สรุปพื้นที่ฝ้า แผ่นฝ้า โครงคร่าว ซีลายน์/ทีบาร์ ฉากริม สกรู และสีทาฝ้า (รวมเผื่อตัดเศษ)
                          </p>
                        </div>
                        {categorySummaries.ceiling.grand.itemCount > 0 && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                            <span className="px-2.5 py-1 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200">
                              📐 พื้นที่ฝ้าสุทธิ {categorySummaries.ceiling.grand.netAreaSqm.toFixed(2)} ตร.ม.
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-200">
                              🧩 แผ่นฝ้ารวม {categorySummaries.ceiling.grand.boardQty.toLocaleString()} แผ่น/เส้น
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                              📏 โครงคร่าว {categorySummaries.ceiling.grand.frameBars.toLocaleString()} เส้น
                            </span>
                            {categorySummaries.ceiling.grand.paintGallons > 0 && (
                              <span className="px-2.5 py-1 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-200">
                                🎨 สีฝ้า {categorySummaries.ceiling.grand.paintGallons.toFixed(1)} ก.ล. ({categorySummaries.ceiling.grand.paintBuckets.toFixed(1)} ถัง)
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      {categorySummaries.ceiling.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการฝ้าเพดานในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-2.5">ชนิดฝ้าเพดาน</th>
                                <th className="p-2.5 text-right">พื้นที่สุทธิ (ตร.ม.)</th>
                                <th className="p-2.5 text-right text-teal-600 dark:text-teal-400">แผ่นฝ้า (แผ่น/เส้น)</th>
                                <th className="p-2.5 text-right">โครงคร่าว (เส้น)</th>
                                <th className="p-2.5 text-right">ฉากริม (เส้น)</th>
                                <th className="p-2.5 text-right">สกรู (ตัว)</th>
                                <th className="p-2.5 text-right">สีทาฝ้า (ก.ล.)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.ceiling.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                                    {row.label}
                                    <span className="block text-[10px] font-normal text-slate-400">{row.frameLabel} • {row.wallAngleLabel}</span>
                                  </td>
                                  <td className="p-2.5 text-right font-bold">{row.netAreaSqm.toFixed(2)} ตร.ม.</td>
                                  <td className="p-2.5 text-right font-black text-teal-600 dark:text-teal-400">{row.boardQty.toLocaleString()} {row.boardUnit}</td>
                                  <td className="p-2.5 text-right">{row.frameBars.toLocaleString()} เส้น</td>
                                  <td className="p-2.5 text-right">{row.wallAngleBars.toLocaleString()} เส้น</td>
                                  <td className="p-2.5 text-right">{row.screwQty.toLocaleString()} ตัว</td>
                                  <td className="p-2.5 text-right text-violet-600 dark:text-violet-400 font-semibold">
                                    {row.paintGallons > 0 ? `${row.paintGallons.toFixed(2)} ก.ล.` : '-'}
                                  </td>
                                </tr>
                              ))}
                              <tr className="bg-teal-50/80 dark:bg-teal-950/40 font-black text-slate-900 dark:text-white border-t-2 border-teal-300 dark:border-teal-700">
                                <td className="p-2.5">รวมงานฝ้าเพดานทั้งหมด</td>
                                <td className="p-2.5 text-right">{categorySummaries.ceiling.grand.netAreaSqm.toFixed(2)} ตร.ม.</td>
                                <td className="p-2.5 text-right text-teal-700 dark:text-teal-300">{categorySummaries.ceiling.grand.boardQty.toLocaleString()} แผ่น/เส้น</td>
                                <td className="p-2.5 text-right">{categorySummaries.ceiling.grand.frameBars.toLocaleString()} เส้น</td>
                                <td className="p-2.5 text-right">{categorySummaries.ceiling.grand.wallAngleBars.toLocaleString()} เส้น</td>
                                <td className="p-2.5 text-right">{categorySummaries.ceiling.grand.screwQty.toLocaleString()} ตัว</td>
                                <td className="p-2.5 text-right text-violet-700 dark:text-violet-300">
                                  {categorySummaries.ceiling.grand.paintGallons > 0 ? `${categorySummaries.ceiling.grand.paintGallons.toFixed(2)} ก.ล.` : '-'}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 9. สรุปหมวดงานคิดเป็นตารางเมตร (ผนัง / ฝ้า / ทาสี / พื้น) */}
                  {(summaryTabFilter === 'all' || summaryTabFilter === 'area_sqm') && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-indigo-500/10 to-sky-500/10 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>📐 ตารางสรุปงานคิดเป็นตารางเมตร (ผนัง / ฝ้า / ทาสี / พื้น):</span>
                            {selectedRebarGroup !== 'ทั้งหมด' && (
                              <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">หมวด {selectedRebarGroup}</span>
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            สรุปพื้นที่เต็ม หักช่องเปิดประตู-หน้าต่าง พื้นที่สุทธิ และพื้นที่รวมเผื่อ BOQ แยกตามประเภทงาน
                          </p>
                        </div>
                        {categorySummaries.areaSqm.grand.itemCount > 0 && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                            <span className="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200">
                              📐 พื้นที่สุทธิรวม {categorySummaries.areaSqm.grand.netAreaSqm.toFixed(2)} ตร.ม.
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
                              ✅ รวมเผื่อ BOQ {categorySummaries.areaSqm.grand.totalAreaSqm.toFixed(2)} ตร.ม.
                            </span>
                          </div>
                        )}
                      </div>
                      {categorySummaries.areaSqm.rows.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">ไม่มีรายการคิดเป็นตารางเมตรในระบบ</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                              <tr>
                                <th className="p-2.5">ประเภทงาน (ตร.ม.)</th>
                                <th className="p-2.5 text-right">จำนวนรายการ</th>
                                <th className="p-2.5 text-right">พื้นที่เต็ม (ตร.ม.)</th>
                                <th className="p-2.5 text-right text-rose-600">หักช่องเปิด (ตร.ม.)</th>
                                <th className="p-2.5 text-right font-bold text-indigo-600 dark:text-indigo-400">พื้นที่สุทธิ (ตร.ม.)</th>
                                <th className="p-2.5 text-right font-black text-emerald-600 dark:text-emerald-400">รวมเผื่อ BOQ (ตร.ม.)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {categorySummaries.areaSqm.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="p-2.5 font-bold text-slate-900 dark:text-white">{row.label}</td>
                                  <td className="p-2.5 text-right">{row.count} รายการ</td>
                                  <td className="p-2.5 text-right">{row.grossAreaSqm.toFixed(2)} ตร.ม.</td>
                                  <td className="p-2.5 text-right text-rose-500">{row.deductAreaSqm > 0 ? `-${row.deductAreaSqm.toFixed(2)} ตร.ม.` : '-'}</td>
                                  <td className="p-2.5 text-right font-bold text-indigo-600 dark:text-indigo-400">{row.netAreaSqm.toFixed(2)} ตร.ม.</td>
                                  <td className="p-2.5 text-right font-black text-emerald-600 dark:text-emerald-400">{row.totalAreaSqm.toFixed(2)} ตร.ม.</td>
                                </tr>
                              ))}
                              <tr className="bg-indigo-50/80 dark:bg-indigo-950/40 font-black text-slate-900 dark:text-white border-t-2 border-indigo-300 dark:border-indigo-700">
                                <td className="p-2.5">รวมพื้นที่ทั้งหมด</td>
                                <td className="p-2.5 text-right">{categorySummaries.areaSqm.grand.itemCount} รายการ</td>
                                <td className="p-2.5 text-right">{categorySummaries.areaSqm.grand.grossAreaSqm.toFixed(2)} ตร.ม.</td>
                                <td className="p-2.5 text-right text-rose-600">{categorySummaries.areaSqm.grand.deductAreaSqm > 0 ? `-${categorySummaries.areaSqm.grand.deductAreaSqm.toFixed(2)} ตร.ม.` : '-'}</td>
                                <td className="p-2.5 text-right text-indigo-700 dark:text-indigo-300">{categorySummaries.areaSqm.grand.netAreaSqm.toFixed(2)} ตร.ม.</td>
                                <td className="p-2.5 text-right text-emerald-700 dark:text-emerald-300">{categorySummaries.areaSqm.grand.totalAreaSqm.toFixed(2)} ตร.ม.</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ========================================================
                      ตารางรายการถอดวัสดุ — เปลี่ยนตารางและคอลัมน์อัตโนมัติตามหมวดที่คลิกเลือกดู (ข้อ 3!)
                     ======================================================== */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                            {summaryTabFilter === 'ceiling'
                              ? `🏠 รายการถอดปริมาณงานฝ้าเพดาน (${activeTabItems.length} รายการ)`
                              : summaryTabFilter === 'wall_finish'
                                ? `🧱🎨 รายการถอดปริมาณงานผนังก่ออิฐ-ฉาบปูน-ทาสี (${activeTabItems.length} รายการ)`
                                : summaryTabFilter === 'area_sqm'
                                  ? `📐 รายการถอดปริมาณงานคิดเป็นตารางเมตร (${activeTabItems.length} รายการ)`
                                  : summaryTabFilter === 'concrete'
                                    ? `🧱 รายการถอดปริมาณงานปูนคอนกรีต (${activeTabItems.length} รายการ)`
                                    : summaryTabFilter === 'all'
                                      ? `ตารางถอดวัสดุทั้งหมดและคำนวณเศษคงเหลือ (${activeTabItems.length} รายการ)`
                                      : `รายการถอดวัสดุหมวด${CATEGORY_DISPLAY_NAMES[summaryTabFilter] || ''} (${activeTabItems.length} รายการ)`}
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            {['ceiling', 'wall_finish', 'area_sqm', 'concrete', 'plate'].includes(summaryTabFilter)
                              ? `แสดงเฉพาะรายการในหมวด${CATEGORY_DISPLAY_NAMES[summaryTabFilter]} — กดปุ่มเรียงด้านล่างหรือคลิกที่หัวคอลัมน์เพื่อจัดเรียงได้ทันที (ส่งออก Excel จะเรียงตามหน้าจอนี้)`
                              : 'กดปุ่มด้านล่างหรือคลิกที่หัวคอลัมน์เพื่อสลับลำดับการเรียงได้ทันที (รองรับเรียงเลขธรรมชาติ T1 → T2 → T10 → T15)'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <input
                            type="text"
                            value={bbsSearchQuery}
                            onChange={(e) => setBbsSearchQuery(e.target.value)}
                            placeholder="🔍 ค้นหาชื่อ/รหัส เช่น T5, ผนัง..."
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-48 sm:w-56"
                          />
                          <label
                            className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer"
                            title="เปิดเฉพาะตอนซิงก์สดจาก AutoCAD/SketchUp (หยุดอัตโนมัติเมื่อพับแท็บ เพื่อประหยัด Bandwidth)"
                          >
                            <input
                              type="checkbox"
                              checked={rebarAutoSync}
                              onChange={(e) => setRebarAutoSync(e.target.checked)}
                              className="rounded text-emerald-600 w-3.5 h-3.5"
                            />
                            <span>Auto-Sync 15s</span>
                          </label>
                        </div>
                      </div>

                      {/* แถบปุ่มเลือกการเรียงลำดับตาราง — ใช้ได้ทุกหมวดงาน! */}
                      {(() => {
                        const sortOpts = getSortOptionsForCategory(summaryTabFilter);
                        const activeSortKey = sortOpts.some(o => o.id === bbsSortBy) ? bbsSortBy : sortOpts[0].id;
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-slate-500 mr-0.5">เรียงตาม:</span>
                              {sortOpts.map((opt) => {
                                const isActive = activeSortKey === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => handleToggleBbsSort(opt.id, opt.defaultDir)}
                                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1 ${
                                      isActive
                                        ? 'bg-emerald-600 text-white shadow-sm'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {isActive && (
                                      <span className="px-1 py-0.2 rounded bg-white/20 text-[9px]">
                                        {bbsSortDir === 'asc' ? `▲ ${opt.ascTxt}` : `▼ ${opt.descTxt}`}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleBbsSort(activeSortKey, bbsSortDir)}
                              className="px-2.5 py-1 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                              title="สลับทิศทางการเรียง (น้อย→มาก / มาก→น้อย)"
                            >
                              {bbsSortDir === 'asc' ? '⬆️ สลับเป็น มาก→น้อย / ยาว→สั้น' : '⬇️ สลับเป็น น้อย→มาก / สั้น→ยาว'}
                            </button>
                          </div>
                        );
                      })()}
                    </div>

                    {activeTabItems.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-xs space-y-2">
                        <div>
                          ยังไม่มีรายการในหมวด <b>{CATEGORY_DISPLAY_NAMES[summaryTabFilter] || 'นี้'}</b>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRebarItem(null);
                            setRebarForm(buildDefaultFormForCategory(summaryTabFilter === 'all' ? 'rebar' : summaryTabFilter));
                            setIsRebarEditorOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          เพิ่มรายการ{summaryTabFilter === 'all' ? 'ถอดวัสดุใหม่' : CATEGORY_DISPLAY_NAMES[summaryTabFilter]}เลย
                        </button>
                      </div>
                    ) : ['ceiling', 'wall_finish', 'area_sqm', 'concrete', 'plate'].includes(summaryTabFilter) ? (
                      (() => {
                        const sortOpts = getSortOptionsForCategory(summaryTabFilter);
                        const activeSortKey = sortOpts.some(o => o.id === bbsSortBy) ? bbsSortBy : sortOpts[0].id;
                        const filteredScoped = activeTabItems.filter(item => {
                          const matchGrp = selectedRebarGroup === 'ทั้งหมด' || (item.group || item.category || 'งานโครงสร้างทั่วไป') === selectedRebarGroup;
                          const q = bbsSearchQuery.trim().toLowerCase();
                          const matchSearch = !q ||
                            String(item.label || item.member || '').toLowerCase().includes(q) ||
                            String(item.group || item.category || '').toLowerCase().includes(q) ||
                            String(item.rebarType || item.barType || '').toLowerCase().includes(q) ||
                            String(item.usedFor || item.note || '').toLowerCase().includes(q);
                          return matchGrp && matchSearch;
                        });
                        const scopedRows = sortScopedItems(filteredScoped, summaryTabFilter, activeSortKey, bbsSortDir);

                        if (summaryTabFilter === 'ceiling') {
                          const cfList = scopedRows.map(item => ({ item, cf: calculateCeilingTakeoff(item) }));
                          const subQty = cfList.reduce((s, x) => s + x.cf.quantity, 0);
                          const subOpen = cfList.reduce((s, x) => s + x.cf.openingAreaSqm, 0);
                          const subNet = cfList.reduce((s, x) => s + x.cf.netCeilingAreaSqm, 0);
                          const subBoards = cfList.reduce((s, x) => s + x.cf.boardQty, 0);
                          const subFrames = cfList.reduce((s, x) => s + x.cf.frameBars, 0);
                          const subPaint = cfList.reduce((s, x) => s + (x.cf.includeCeilingPaint ? x.cf.ceilingTotalPaintGallons : 0), 0);
                          return (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                                  <tr>
                                    <th onClick={() => handleToggleBbsSort('name', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      หมวด / ชื่อห้อง-แนวฝ้า {activeSortKey === 'name' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('ceilingType', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      ชนิดฝ้าเพดาน {activeSortKey === 'ceilingType' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-center">ขนาด (ก×ย ม.)</th>
                                    <th onClick={() => handleToggleBbsSort('quantity', 'desc')} className="p-3 text-right cursor-pointer hover:text-emerald-600">
                                      จำนวน {activeSortKey === 'quantity' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('openingArea', 'desc')} className="p-3 text-right cursor-pointer hover:text-emerald-600">
                                      หักช่องเปิด {activeSortKey === 'openingArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('netArea', 'desc')} className="p-3 text-right font-bold text-teal-600 cursor-pointer hover:opacity-80">
                                      พื้นที่สุทธิ (ตร.ม.) {activeSortKey === 'netArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('boardQty', 'desc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      วัสดุสั่งซื้อ (รวมเผื่อ) {activeSortKey === 'boardQty' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-center">จัดการ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                  {cfList.map(({ item, cf }) => (
                                    <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                        <span className="inline-block px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 text-[10px] font-bold mr-1.5">
                                          {item.group || 'งานฝ้าเพดาน'}
                                        </span>
                                        <span>{item.label || item.member}</span>
                                        {(item.usedFor || item.note) && <span className="block text-[10px] font-normal text-slate-400 mt-0.5">{item.usedFor || item.note}</span>}
                                      </td>
                                      <td className="p-3 font-bold text-teal-700 dark:text-teal-300">{cf.ceilingShortLabel}</td>
                                      <td className="p-3 text-center font-semibold">{cf.ceilingWidth} × {cf.ceilingLength} ม.</td>
                                      <td className="p-3 text-right">{cf.quantity} ห้อง</td>
                                      <td className="p-3 text-right text-rose-500">
                                        {cf.openingAreaSqm > 0 ? `-${cf.openingAreaSqm} ตร.ม.` : '-'}
                                        {cf.openingItems.length > 0 && (
                                          <span className="block text-[10px] text-slate-400">{cf.openingItems.map(o => `${o.label} (${o.width}×${o.height}×${o.qty})`).join(', ')}</span>
                                        )}
                                      </td>
                                      <td className="p-3 text-right font-black text-teal-600 dark:text-teal-400 text-sm">{cf.netCeilingAreaSqm} ตร.ม.</td>
                                      <td className="p-3 text-[11px] leading-snug">
                                        <div>🧩 <b>{cf.boardQty.toLocaleString()} {cf.boardUnit}</b> • โครงคร่าว <b>{cf.frameBars} เส้น</b> • ฉากริม <b>{cf.wallAngleBars} เส้น</b></div>
                                        <div className="text-slate-500">
                                          สกรู {cf.screwQty.toLocaleString()} ตัว
                                          {cf.compoundKg > 0 ? ` • ปูนฉาบรอยต่อ ${cf.compoundKg} กก.` : ''}
                                          {cf.includeCeilingPaint && cf.ceilingTotalPaintGallons > 0 ? ` • 🎨 สีฝ้า ${cf.ceilingTotalPaintGallons} ก.ล. (${cf.ceilingTotalPaintBuckets} ถัง)` : ''}
                                        </div>
                                      </td>
                                      <td className="p-3 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                          <button type="button" onClick={() => openEditRebarItem(item)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300" title="แก้ไข"><Edit2 className="w-3.5 h-3.5" /></button>
                                          <button type="button" onClick={(e) => handleDeleteRebar(item.id, e)} className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500" title="ลบ"><Trash2 className="w-3.5 h-3.5" /></button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                {cfList.length > 0 && (
                                  <tfoot>
                                    <tr className="bg-teal-50/80 dark:bg-teal-950/40 font-black text-slate-900 dark:text-white border-t-2 border-teal-300 dark:border-teal-700">
                                      <td colSpan={3} className="p-3 text-right">รวมที่แสดงอยู่ ({cfList.length} รายการ)</td>
                                      <td className="p-3 text-right">{subQty.toLocaleString()} ห้อง</td>
                                      <td className="p-3 text-right text-rose-600">{subOpen > 0 ? `-${subOpen.toFixed(2)} ตร.ม.` : '-'}</td>
                                      <td className="p-3 text-right text-teal-700 dark:text-teal-300 text-sm">{subNet.toFixed(2)} ตร.ม.</td>
                                      <td className="p-3 text-[11px]">
                                        แผ่นฝ้า <b>{subBoards.toLocaleString()}</b> • โครงคร่าว <b>{subFrames.toLocaleString()} เส้น</b>
                                        {subPaint > 0 ? ` • สี ${subPaint.toFixed(1)} ก.ล.` : ''}
                                      </td>
                                      <td className="p-3" />
                                    </tr>
                                  </tfoot>
                                )}
                              </table>
                            </div>
                          );
                        }

                        if (summaryTabFilter === 'wall_finish') {
                          const wfList = scopedRows.map(item => ({ item, wf: calculateWallFinishTakeoff(item) }));
                          const subNet = wfList.reduce((s, x) => s + x.wf.netWallAreaSqm, 0);
                          const subOpen = wfList.reduce((s, x) => s + x.wf.openingAreaSqm, 0);
                          const subBrick = wfList.reduce((s, x) => s + (x.wf.includeBrick ? x.wf.brickQty : 0), 0);
                          const subPlasterBags = wfList.reduce((s, x) => s + (x.wf.includePlaster ? x.wf.plasterCementBags : 0), 0);
                          const subPaintGal = wfList.reduce((s, x) => s + (x.wf.includePaint ? x.wf.totalPaintGallons : 0), 0);
                          return (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                                  <tr>
                                    <th onClick={() => handleToggleBbsSort('name', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      หมวด / ชื่อผนัง {activeSortKey === 'name' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('openingArea', 'desc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      ขนาด & ช่องเปิดที่หัก {activeSortKey === 'openingArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('netArea', 'desc')} className="p-3 text-right font-bold text-rose-600 cursor-pointer hover:opacity-80">
                                      พื้นที่สุทธิ (ตร.ม.) {activeSortKey === 'netArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('brickQty', 'desc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      🧱 งานก่อผนัง {activeSortKey === 'brickQty' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('plasterBags', 'desc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      🪣 งานฉาบปูน {activeSortKey === 'plasterBags' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('paintGallons', 'desc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      🎨 งานทาสี {activeSortKey === 'paintGallons' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-center">จัดการ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                  {wfList.map(({ item, wf }) => (
                                    <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                        <span className="inline-block px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[10px] font-bold mr-1.5">
                                          {item.group || 'งานผนัง'}
                                        </span>
                                        <span>{item.label || item.member}</span>
                                        {(item.usedFor || item.note) && <span className="block text-[10px] font-normal text-slate-400 mt-0.5">{item.usedFor || item.note}</span>}
                                      </td>
                                      <td className="p-3 text-[11px]">
                                        <div className="font-semibold">{wf.wallLength} × {wf.wallHeight} ม. ({wf.quantity} แผง = {wf.grossWallAreaSqm} ตร.ม.)</div>
                                        {wf.openingAreaSqm > 0 && (
                                          <div className="text-[10px] text-rose-500">
                                            หัก -{wf.openingAreaSqm} ตร.ม.
                                            {wf.openingItems.length > 0 ? `: ${wf.openingItems.map(o => `${o.label} ${o.width}×${o.height}×${o.qty}`).join(', ')}` : ''}
                                          </div>
                                        )}
                                      </td>
                                      <td className="p-3 text-right font-black text-rose-600 dark:text-rose-400 text-sm">{wf.netWallAreaSqm} ตร.ม.</td>
                                      <td className="p-3 text-[11px]">
                                        {wf.includeBrick ? (
                                          <>
                                            <div className="font-bold text-orange-700 dark:text-orange-300">{wf.brickShortLabel}: {wf.brickQty.toLocaleString()} {wf.brickUnit}</div>
                                            <div className="text-[10px] text-slate-500">
                                              {wf.mortarCementBags > 0 ? `ปูนก่อ ${wf.mortarCementBags} ถุง` : 'ไม่ใช้ปูนก่อ'}
                                              {wf.mortarSandCum > 0 ? ` • ทราย ${wf.mortarSandCum} คิว` : ''}
                                            </div>
                                          </>
                                        ) : <span className="text-slate-400">-</span>}
                                      </td>
                                      <td className="p-3 text-[11px]">
                                        {wf.includePlaster ? (
                                          <>
                                            <div className="font-bold text-amber-700 dark:text-amber-300">{wf.plasterAreaSqm} ตร.ม. ({wf.plasterSides} ด้าน)</div>
                                            <div className="text-[10px] text-slate-500">{wf.plasterShortLabel}: {wf.plasterCementBags} ถุง{wf.plasterSandCum > 0 ? ` • ทราย ${wf.plasterSandCum} คิว` : ''}</div>
                                          </>
                                        ) : <span className="text-slate-400">-</span>}
                                      </td>
                                      <td className="p-3 text-[11px]">
                                        {wf.includePaint ? (
                                          <>
                                            <div className="font-bold text-violet-700 dark:text-violet-300">{wf.paintAreaSqm} ตร.ม. ({wf.paintSides} ด้าน)</div>
                                            <div className="text-[10px] text-slate-500">รวม {wf.totalPaintGallons} ก.ล. ({wf.totalPaintBuckets5Gal} ถัง)</div>
                                          </>
                                        ) : <span className="text-slate-400">-</span>}
                                      </td>
                                      <td className="p-3 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                          <button type="button" onClick={() => openEditRebarItem(item)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300" title="แก้ไข"><Edit2 className="w-3.5 h-3.5" /></button>
                                          <button type="button" onClick={(e) => handleDeleteRebar(item.id, e)} className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500" title="ลบ"><Trash2 className="w-3.5 h-3.5" /></button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                {wfList.length > 0 && (
                                  <tfoot>
                                    <tr className="bg-rose-50/80 dark:bg-rose-950/40 font-black text-slate-900 dark:text-white border-t-2 border-rose-300 dark:border-rose-700">
                                      <td className="p-3 text-right">รวมที่แสดงอยู่ ({wfList.length} ผนัง)</td>
                                      <td className="p-3 text-rose-600 text-[11px]">{subOpen > 0 ? `หักช่องเปิดรวม -${subOpen.toFixed(2)} ตร.ม.` : '-'}</td>
                                      <td className="p-3 text-right text-rose-700 dark:text-rose-300 text-sm">{subNet.toFixed(2)} ตร.ม.</td>
                                      <td className="p-3 text-[11px] text-orange-700 dark:text-orange-300">{subBrick > 0 ? `อิฐ ${subBrick.toLocaleString()}` : '-'}</td>
                                      <td className="p-3 text-[11px] text-amber-700 dark:text-amber-300">{subPlasterBags > 0 ? `ปูนฉาบ ${Math.ceil(subPlasterBags)} ถุง` : '-'}</td>
                                      <td className="p-3 text-[11px] text-violet-700 dark:text-violet-300">{subPaintGal > 0 ? `สี ${subPaintGal.toFixed(1)} ก.ล.` : '-'}</td>
                                      <td className="p-3" />
                                    </tr>
                                  </tfoot>
                                )}
                              </table>
                            </div>
                          );
                        }

                        if (summaryTabFilter === 'area_sqm') {
                          const afList = scopedRows.map(item => ({ item, af: calculateAreaSqmTakeoff(item) }));
                          const subGross = afList.reduce((s, x) => s + x.af.grossAreaSqm, 0);
                          const subDeduct = afList.reduce((s, x) => s + x.af.totalDeductAreaSqm, 0);
                          const subNet = afList.reduce((s, x) => s + x.af.netAreaSqm, 0);
                          const subTotal = afList.reduce((s, x) => s + x.af.totalAreaSqm, 0);
                          return (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                                  <tr>
                                    <th onClick={() => handleToggleBbsSort('name', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      หมวด / ชื่อรายการ {activeSortKey === 'name' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('workType', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      ประเภทงาน {activeSortKey === 'workType' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-center">ขนาด (ก×ส ม.)</th>
                                    <th className="p-3 text-center">จำนวน × ด้าน</th>
                                    <th onClick={() => handleToggleBbsSort('grossArea', 'desc')} className="p-3 text-right cursor-pointer hover:text-emerald-600">
                                      พื้นที่เต็ม {activeSortKey === 'grossArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('openingArea', 'desc')} className="p-3 text-right text-rose-600 cursor-pointer hover:opacity-80">
                                      หักช่องเปิด {activeSortKey === 'openingArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('netArea', 'desc')} className="p-3 text-right font-bold text-indigo-600 cursor-pointer hover:opacity-80">
                                      พื้นที่สุทธิ (ตร.ม.) {activeSortKey === 'netArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('totalArea', 'desc')} className="p-3 text-right font-black text-emerald-600 cursor-pointer hover:opacity-80">
                                      รวมเผื่อ BOQ (ตร.ม.) {activeSortKey === 'totalArea' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-center">จัดการ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                  {afList.map(({ item, af }) => (
                                    <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                        <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold mr-1.5">
                                          {item.group || 'งานตารางเมตร'}
                                        </span>
                                        <span>{item.label || item.member}</span>
                                        {(item.usedFor || item.note) && <span className="block text-[10px] font-normal text-slate-400 mt-0.5">{item.usedFor || item.note}</span>}
                                      </td>
                                      <td className="p-3 font-bold text-indigo-700 dark:text-indigo-300">{af.areaWorkShortLabel}</td>
                                      <td className="p-3 text-center font-semibold">{af.areaWidth} × {af.areaHeight} ม.</td>
                                      <td className="p-3 text-center">{af.quantity} × {af.areaSides} ด้าน</td>
                                      <td className="p-3 text-right">{af.grossAreaSqm} ตร.ม.</td>
                                      <td className="p-3 text-right text-rose-500">
                                        {af.totalDeductAreaSqm > 0 ? `-${af.totalDeductAreaSqm} ตร.ม.` : '-'}
                                        {af.openingItems.length > 0 && (
                                          <span className="block text-[10px] text-slate-400">{af.openingItems.map(o => `${o.label} ${o.width}×${o.height}×${o.qty}`).join(', ')}</span>
                                        )}
                                      </td>
                                      <td className="p-3 text-right font-bold text-indigo-600 dark:text-indigo-400">{af.netAreaSqm} ตร.ม.</td>
                                      <td className="p-3 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm">
                                        {af.totalAreaSqm} ตร.ม.
                                        {af.areaWastePercent > 0 && <span className="block text-[10px] font-normal text-slate-400">เผื่อ {af.areaWastePercent}%</span>}
                                      </td>
                                      <td className="p-3 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                          <button type="button" onClick={() => openEditRebarItem(item)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300" title="แก้ไข"><Edit2 className="w-3.5 h-3.5" /></button>
                                          <button type="button" onClick={(e) => handleDeleteRebar(item.id, e)} className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500" title="ลบ"><Trash2 className="w-3.5 h-3.5" /></button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                {afList.length > 0 && (
                                  <tfoot>
                                    <tr className="bg-indigo-50/80 dark:bg-indigo-950/40 font-black text-slate-900 dark:text-white border-t-2 border-indigo-300 dark:border-indigo-700">
                                      <td colSpan={4} className="p-3 text-right">รวมที่แสดงอยู่ ({afList.length} รายการ)</td>
                                      <td className="p-3 text-right">{subGross.toFixed(2)} ตร.ม.</td>
                                      <td className="p-3 text-right text-rose-600">{subDeduct > 0 ? `-${subDeduct.toFixed(2)} ตร.ม.` : '-'}</td>
                                      <td className="p-3 text-right text-indigo-700 dark:text-indigo-300">{subNet.toFixed(2)} ตร.ม.</td>
                                      <td className="p-3 text-right text-emerald-700 dark:text-emerald-300 text-sm">{subTotal.toFixed(2)} ตร.ม.</td>
                                      <td className="p-3" />
                                    </tr>
                                  </tfoot>
                                )}
                              </table>
                            </div>
                          );
                        }

                        if (summaryTabFilter === 'plate') {
                          const subQty = scopedRows.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
                          const subPlateKg = scopedRows.reduce((s, it) => s + (Number(it.totalPlateWeightKg) || 0), 0);
                          const subJBolts = scopedRows.reduce((s, it) => s + (Number(it.totalJBolts) || 0), 0);
                          const subTotalKg = scopedRows.reduce((s, it) => s + (Number(it.totalWeightKg) || 0), 0);
                          return (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                                  <tr>
                                    <th onClick={() => handleToggleBbsSort('name', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      หมวด / ชื่อชิ้นส่วน {activeSortKey === 'name' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('size', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      ขนาดเพลท {activeSortKey === 'size' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('quantity', 'desc')} className="p-3 text-right cursor-pointer hover:text-emerald-600">
                                      จำนวน {activeSortKey === 'quantity' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-right">นน.เพลทรวม</th>
                                    <th onClick={() => handleToggleBbsSort('jbolts', 'desc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                      J-Bolt / น็อต-แหวน {activeSortKey === 'jbolts' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th onClick={() => handleToggleBbsSort('weight', 'desc')} className="p-3 text-right font-black text-purple-600 cursor-pointer hover:opacity-80">
                                      น้ำหนักรวม (กก.) {activeSortKey === 'weight' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                    </th>
                                    <th className="p-3 text-center">จัดการ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                  {scopedRows.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                        <span className="inline-block px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold mr-1.5">
                                          {item.group || 'งานโครงสร้างเหล็ก'}
                                        </span>
                                        <span>{item.label || item.member}</span>
                                      </td>
                                      <td className="p-3 font-bold text-purple-700 dark:text-purple-300">
                                        {item.rebarType || `${item.plateWidth}x${item.plateLength}x${item.plateThickness}mm`}
                                      </td>
                                      <td className="p-3 text-right font-semibold">{item.quantity || 1} แผ่น</td>
                                      <td className="p-3 text-right">{(Number(item.totalPlateWeightKg) || 0).toFixed(2)} กก.</td>
                                      <td className="p-3 text-[11px]">
                                        <div className="font-semibold">{item.jboltSize || 'DB16'} ยาว {item.jboltLength || 0.4}ม. × <b>{item.totalJBolts || 0} ชุด</b></div>
                                        <div className="text-[10px] text-slate-500">น็อต {item.totalNuts || 0} / แหวน {item.totalWashers || 0} ตัว</div>
                                      </td>
                                      <td className="p-3 text-right font-black text-purple-600 dark:text-purple-400 text-sm">
                                        {(Number(item.totalWeightKg) || 0).toFixed(2)} กก.
                                      </td>
                                      <td className="p-3 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                          <button type="button" onClick={() => openEditRebarItem(item)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300" title="แก้ไข"><Edit2 className="w-3.5 h-3.5" /></button>
                                          <button type="button" onClick={(e) => handleDeleteRebar(item.id, e)} className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500" title="ลบ"><Trash2 className="w-3.5 h-3.5" /></button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                {scopedRows.length > 0 && (
                                  <tfoot>
                                    <tr className="bg-purple-50/80 dark:bg-purple-950/40 font-black text-slate-900 dark:text-white border-t-2 border-purple-300 dark:border-purple-700">
                                      <td colSpan={2} className="p-3 text-right">รวมที่แสดงอยู่ ({scopedRows.length} รายการ)</td>
                                      <td className="p-3 text-right">{subQty.toLocaleString()} แผ่น</td>
                                      <td className="p-3 text-right">{subPlateKg.toFixed(2)} กก.</td>
                                      <td className="p-3 text-[11px]">J-Bolt รวม {subJBolts.toLocaleString()} ชุด</td>
                                      <td className="p-3 text-right text-purple-700 dark:text-purple-300 text-sm">{subTotalKg.toFixed(2)} กก.</td>
                                      <td className="p-3" />
                                    </tr>
                                  </tfoot>
                                )}
                              </table>
                            </div>
                          );
                        }

                        // concrete table
                        const subPts = scopedRows.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
                        const subNetV = scopedRows.reduce((s, it) => s + (Number(it.netVolume) || 0), 0);
                        const subWasteV = scopedRows.reduce((s, it) => s + (Number(it.wasteVolume) || 0), 0);
                        const subTotV = scopedRows.reduce((s, it) => s + (Number(it.totalVolume) || 0), 0);
                        return (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                                <tr>
                                  <th onClick={() => handleToggleBbsSort('name', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                    หมวด / ชิ้นส่วนคอนกรีต {activeSortKey === 'name' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                  </th>
                                  <th onClick={() => handleToggleBbsSort('strength', 'asc')} className="p-3 cursor-pointer hover:text-emerald-600">
                                    กำลังอัด {activeSortKey === 'strength' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                  </th>
                                  <th className="p-3 text-center">ขนาด (ก×ย×ล ม.)</th>
                                  <th onClick={() => handleToggleBbsSort('quantity', 'desc')} className="p-3 text-right cursor-pointer hover:text-emerald-600">
                                    จำนวน {activeSortKey === 'quantity' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                  </th>
                                  <th onClick={() => handleToggleBbsSort('netVolume', 'desc')} className="p-3 text-right cursor-pointer hover:text-emerald-600">
                                    ปริมาตรสุทธิ {activeSortKey === 'netVolume' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                  </th>
                                  <th className="p-3 text-right">เผื่อเท</th>
                                  <th onClick={() => handleToggleBbsSort('totalVolume', 'desc')} className="p-3 text-right font-black text-amber-600 cursor-pointer hover:opacity-80">
                                    รวมสั่ง (คิว) {activeSortKey === 'totalVolume' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                                  </th>
                                  <th className="p-3 text-center">จัดการ</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {scopedRows.map((item) => (
                                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                    <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold mr-1.5">
                                        {item.group || 'งานคอนกรีต'}
                                      </span>
                                      <span>{item.label || item.member}</span>
                                    </td>
                                    <td className="p-3 font-bold text-amber-700 dark:text-amber-300">{item.concreteStrength || item.rebarType}</td>
                                    <td className="p-3 text-center">{item.concreteWidth} × {item.concreteLength} × {item.concreteDepth} ม.</td>
                                    <td className="p-3 text-right">{item.quantity} จุด</td>
                                    <td className="p-3 text-right">{item.netVolume} คิว</td>
                                    <td className="p-3 text-right text-slate-500">+{item.wasteVolume} คิว ({item.wastePercent}%)</td>
                                    <td className="p-3 text-right font-black text-amber-600 dark:text-amber-400 text-sm">{item.totalVolume} คิว</td>
                                    <td className="p-3 text-center">
                                      <div className="flex items-center justify-center gap-1">
                                        <button type="button" onClick={() => openEditRebarItem(item)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300" title="แก้ไข"><Edit2 className="w-3.5 h-3.5" /></button>
                                        <button type="button" onClick={(e) => handleDeleteRebar(item.id, e)} className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500" title="ลบ"><Trash2 className="w-3.5 h-3.5" /></button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              {scopedRows.length > 0 && (
                                <tfoot>
                                  <tr className="bg-amber-50/80 dark:bg-amber-950/40 font-black text-slate-900 dark:text-white border-t-2 border-amber-300 dark:border-amber-700">
                                    <td colSpan={3} className="p-3 text-right">รวมที่แสดงอยู่ ({scopedRows.length} รายการ)</td>
                                    <td className="p-3 text-right">{subPts.toLocaleString()} จุด</td>
                                    <td className="p-3 text-right">{subNetV.toFixed(2)} คิว</td>
                                    <td className="p-3 text-right text-slate-600">+{subWasteV.toFixed(2)} คิว</td>
                                    <td className="p-3 text-right text-amber-700 dark:text-amber-300 text-sm">{subTotV.toFixed(2)} คิว</td>
                                    <td className="p-3" />
                                  </tr>
                                </tfoot>
                              )}
                            </table>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                            <tr>
                              <th
                                onClick={() => handleToggleBbsSort('name', 'asc')}
                                className="p-3 cursor-pointer hover:text-emerald-600 transition-colors"
                                title="คลิกเพื่อเรียงตามชื่อ (ก-ฮ / T1-T15)"
                              >
                                หมวด / ตำแหน่ง {bbsSortBy === 'name' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleBbsSort('size', 'asc')}
                                className="p-3 cursor-pointer hover:text-emerald-600 transition-colors"
                                title="คลิกเพื่อเรียงตามขนาดเหล็ก"
                              >
                                ชนิดเหล็ก {bbsSortBy === 'size' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th className="p-3">สเปกความยาว</th>
                              <th
                                onClick={() => handleToggleBbsSort('cutLength', 'desc')}
                                className="p-3 text-right cursor-pointer hover:text-emerald-600 transition-colors whitespace-nowrap"
                                title="คลิกเพื่อเรียงตามความยาวตัด (ยาว↔สั้น)"
                              >
                                ตัดใช้ (ม.) {bbsSortBy === 'cutLength' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleBbsSort('quantity', 'desc')}
                                className="p-3 text-right cursor-pointer hover:text-emerald-600 transition-colors whitespace-nowrap"
                                title="คลิกเพื่อเรียงตามจำนวนชิ้น"
                              >
                                จำนวนชิ้น {bbsSortBy === 'quantity' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleBbsSort('bars', 'desc')}
                                className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer hover:opacity-80 whitespace-nowrap"
                                title="คลิกเพื่อเรียงตามจำนวนเส้นเต็มที่ใช้"
                              >
                                เส้นเต็มที่ใช้ {bbsSortBy === 'bars' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleBbsSort('offcutLength', 'desc')}
                                className="p-3 text-right font-bold text-amber-600 dark:text-amber-400 cursor-pointer hover:opacity-80 whitespace-nowrap"
                                title="คลิกเพื่อเรียงตามความยาวเศษเหลือ (ยาว↔สั้น)"
                              >
                                เศษเหลือ/เส้น (ม.) {bbsSortBy === 'offcutLength' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th className="p-3 text-right font-bold text-amber-600 dark:text-amber-400">ท่อนเศษ</th>
                              <th
                                onClick={() => handleToggleBbsSort('weight', 'desc')}
                                className="p-3 text-right cursor-pointer hover:text-emerald-600 transition-colors whitespace-nowrap"
                                title="คลิกเพื่อเรียงตามน้ำหนักรวม"
                              >
                                น้ำหนักรวม (กก.) {bbsSortBy === 'weight' && (bbsSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th className="p-3 text-center">ผังตัด</th>
                              <th className="p-3 text-center">จัดการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {sortScopedItems(
                              activeTabItems.filter(item => {
                                const matchGrp = selectedRebarGroup === 'ทั้งหมด' || (item.group || item.category || 'งานโครงสร้างทั่วไป') === selectedRebarGroup;
                                const matchSz = selectedRebarSize === 'ทั้งหมด' || (item.rebarType || item.barType || '').toUpperCase() === selectedRebarSize;
                                const q = bbsSearchQuery.trim().toLowerCase();
                                const matchSearch = !q ||
                                  String(item.label || item.member || '').toLowerCase().includes(q) ||
                                  String(item.group || item.category || '').toLowerCase().includes(q) ||
                                  String(item.rebarType || item.barType || '').toLowerCase().includes(q) ||
                                  String(item.usedFor || item.note || '').toLowerCase().includes(q);
                                return matchGrp && matchSz && matchSearch;
                              }),
                              summaryTabFilter,
                              bbsSortBy,
                              bbsSortDir
                            )
                              .map((item) => {
                                const stdLen = item.standardLength || 12;
                                const cutLen = item.cutLength || 0;
                                const diagramBaseLen = (item.isReusedOffcut && !(item.overflowQuantity > 0))
                                  ? (Number(item.offcutAllocations?.[0]?.offcutLength || item.offcutInitialLength) || stdLen)
                                  : stdLen;
                                const cutPercent = diagramBaseLen > 0 ? Math.min(100, (cutLen / diagramBaseLen) * 100) : 0;
                                const pieces = item.piecesPerBar || item.piecesPerStandardBar || 1;
                                const barsNeeded = item.standardBarsNeeded !== undefined ? item.standardBarsNeeded : (item.barsNeeded || 0);
                                const offcutPerBar = item.offcutPerBar || 0;
                                const scrapPercent = item.scrapPercent !== undefined ? item.scrapPercent : (item.wastePercent || 0);
                                const weightKg = item.totalWeightKg !== undefined ? item.totalWeightKg : (item.weightKg || 0);
                                const barType = item.rebarType || item.barType || 'DB20';
                                const label = item.label || item.member || 'ชิ้นส่วน';
                                const groupName = item.group || item.category || 'งานโครงสร้างทั่วไป';

                                // ค้นหาเศษในคลังที่เชื่อมโยงกับแถวนี้ เพื่อแสดงวงกลม 🟢/🔴 (ข้อ 3-4) และกล่องปลายทางที่ดึงเศษไปใช้ (ข้อ 5)
                                const linkedOffcutsById = rebarOffcuts.filter(o => o.rebarItemId === item.id || o.sourceItemId === item.id);
                                const linkedOffcuts = linkedOffcutsById.length > 0
                                  ? linkedOffcutsById
                                  : (!item.isReusedOffcut
                                      ? rebarOffcuts.filter(o =>
                                          (o.sourceLabel || '').trim() === (label || '').trim() &&
                                          (o.rebarType || o.barType || '').toUpperCase().trim() === barType.toUpperCase().trim()
                                        )
                                      : []);
                                const linkedOffcutIdSet = new Set(linkedOffcuts.map(o => o.id));
                                const availableLinkedOffcuts = linkedOffcuts
                                  .filter(o => o.status === 'available' && Number(o.quantity ?? 0) > 0)
                                  .sort((a, b) => Number(b.length) - Number(a.length));
                                const totalAvailOffcutQty = availableLinkedOffcuts.reduce((s, o) => s + Number(o.quantity ?? 0), 0);
                                const isOffcutAvailable = availableLinkedOffcuts.length > 0 && totalAvailOffcutQty > 0;
                                const isOffcutDepleted = linkedOffcuts.length > 0 && totalAvailOffcutQty === 0;
                                const bestAvailOffcut = availableLinkedOffcuts[0] || null;

                                // รายการปลายทางที่ดึงเศษจากแถวนี้ไปใช้ (จับคู่ทั้ง offcutId และ sourceItemId เพื่อไม่มีวันตกหล่น + แสดงความยาวเมื่อมีหลายความยาว)
                                const hasMultipleOffcutLengths = new Set(linkedOffcuts.map(o => Number(o.length).toFixed(2))).size > 1;
                                const offcutBreakdownTooltip = linkedOffcuts
                                  .map(o => {
                                    const origQ = Number(o.originalQuantity || o.quantity || 0);
                                    const availQ = o.status === 'available' ? Number(o.quantity ?? 0) : 0;
                                    return `${o.length} ม.: ${availQ > 0 ? `เหลือ ${availQ}/${origQ}` : `ใช้หมด 0/${origQ}`} ท่อน`;
                                  })
                                  .join(' • ');
                                const consumerMap = new Map();
                                rebarItems.forEach((consumer) => {
                                  if (consumer.id === item.id) return;
                                  if (Array.isArray(consumer.offcutAllocations) && consumer.offcutAllocations.length > 0) {
                                    const matchedAllocs = consumer.offcutAllocations.filter(a =>
                                      Number(a.barsConsumed) > 0 && (
                                        (a.offcutId && linkedOffcutIdSet.has(a.offcutId)) ||
                                        (a.sourceItemId && a.sourceItemId === item.id)
                                      )
                                    );
                                    if (matchedAllocs.length > 0) {
                                      const usedFromRow = matchedAllocs.reduce((s, a) => s + (Number(a.barsConsumed) || 0), 0);
                                      const detailBadge = hasMultipleOffcutLengths
                                        ? matchedAllocs.filter(a => Number(a.barsConsumed) > 0).map(a => `${a.offcutLength}ม.×${a.barsConsumed}`).join(', ')
                                        : '';
                                      consumerMap.set(consumer.id, {
                                        itemId: consumer.id,
                                        label: consumer.label || consumer.member || 'รายการที่ดึงเศษไปใช้',
                                        usedQty: usedFromRow,
                                        detailBadge
                                      });
                                    }
                                  } else if (consumer.reusedOffcutId && (linkedOffcutIdSet.has(consumer.reusedOffcutId) || consumer.reusedSourceItemId === item.id)) {
                                    consumerMap.set(consumer.id, {
                                      itemId: consumer.id,
                                      label: consumer.label || consumer.member || 'รายการที่ดึงเศษไปใช้',
                                      usedQty: Number(consumer.offcutBarsConsumed || consumer.offcutPiecesUsed || consumer.quantity || 0),
                                      detailBadge: ''
                                    });
                                  }
                                });
                                const usageFallbackMap = new Map();
                                linkedOffcuts.forEach((o) => {
                                  if (Array.isArray(o.usages)) {
                                    o.usages.forEach((u) => {
                                      if (u.itemId && !consumerMap.has(u.itemId)) {
                                        const liveConsumer = rebarItems.find(it => it.id === u.itemId);
                                        if (liveConsumer) {
                                          const prev = usageFallbackMap.get(u.itemId) || {
                                            itemId: u.itemId,
                                            label: liveConsumer.label || u.itemLabel || 'รายการที่ดึงเศษไปใช้',
                                            usedQty: 0,
                                            parts: []
                                          };
                                          prev.usedQty += Number(u.usedQty || 0);
                                          prev.parts.push(`${o.length}ม.×${u.usedQty}`);
                                          usageFallbackMap.set(u.itemId, prev);
                                        }
                                      }
                                    });
                                  }
                                });
                                usageFallbackMap.forEach((v, uid) => {
                                  consumerMap.set(uid, {
                                    itemId: v.itemId,
                                    label: v.label,
                                    usedQty: v.usedQty,
                                    detailBadge: hasMultipleOffcutLengths ? v.parts.join(', ') : ''
                                  });
                                });
                                const consumerLinks = Array.from(consumerMap.values());
                                const manualUsedDest = consumerLinks.length === 0
                                  ? linkedOffcuts.map(o => (o.usedFor || '').trim()).filter(Boolean).join(', ')
                                  : '';
                                const sourceOffcutForConsumer = item.isReusedOffcut && item.reusedOffcutId
                                  ? rebarOffcuts.find(o => o.id === item.reusedOffcutId)
                                  : null;
                                const resolvedSourceItemId = item.reusedSourceItemId || sourceOffcutForConsumer?.sourceItemId || sourceOffcutForConsumer?.rebarItemId || null;
                                const resolvedSourceLabel = item.reusedSourceLabel || sourceOffcutForConsumer?.sourceLabel || '';

                                const isRowHighlighted = highlightedRowId === item.id;

                                return (
                                  <tr
                                    key={item.id}
                                    id={`bbs-row-${item.id}`}
                                    className={`transition-colors ${
                                      isRowHighlighted
                                        ? (highlightPhase === 'blinking' ? 'bbs-row-blink-fade' : 'bbs-row-spotlight')
                                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                                    }`}
                                  >
                                    <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                                          {groupName}
                                        </span>
                                        {item.materialCategory === 'plate' && (
                                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 text-[10px] font-bold">
                                            เหล็กเพลท
                                          </span>
                                        )}
                                        {item.materialCategory === 'beam' && (
                                          <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-bold">
                                            เหล็กบีม
                                          </span>
                                        )}
                                        {item.materialCategory === 'box_c_pipe' && (
                                          <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300 text-[10px] font-bold">
                                            เหล็กรูปพรรณ
                                          </span>
                                        )}
                                        {item.materialCategory === 'pvc' && (
                                          <span className="px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300 text-[10px] font-bold">
                                            ท่อ PVC
                                          </span>
                                        )}
                                        {item.materialCategory === 'concrete' && (
                                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold">
                                            🧱 ปูนคอนกรีต
                                          </span>
                                        )}
                                        {item.materialCategory === 'wall_finish' && (
                                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold">
                                            🎨 ก่อ-ฉาบ-ทาสี
                                          </span>
                                        )}
                                        {item.materialCategory === 'ceiling' && (
                                          <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300 text-[10px] font-bold">
                                            🏠 ฝ้าเพดาน
                                          </span>
                                        )}
                                        {item.materialCategory === 'area_sqm' && (
                                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-[10px] font-bold">
                                            📐 คิดเป็น ตร.ม.
                                          </span>
                                        )}
                                        {item.isReusedOffcut && (
                                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                            {item.overflowQuantity > 0
                                              ? `♻️ ดึงเศษ ${item.offcutPiecesUsed} + ใหม่ ${item.overflowQuantity}`
                                              : '♻️ ดึงเศษมาใช้'}
                                          </span>
                                        )}
                                        {item.isComboPrimary && (
                                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                                            🔗 ตัดผสมหลัก ({item.comboSummary})
                                          </span>
                                        )}
                                        {item.isComboSecondary && (
                                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                                            🔗 ตัดผสมร่วมกับ {item.comboSourceLabel}
                                          </span>
                                        )}
                                        {item.useCustomPiecesPerBar && !item.isReusedOffcut && !item.isComboPrimary && (
                                          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                                            ✂️ กำหนดตัด {pieces} ท่อน/เส้น (เก็บเศษ)
                                          </span>
                                        )}
                                        <span>{label}</span>
                                      </div>
                                      {(item.usedFor || item.note) && (
                                        <span className="block text-[10px] font-normal text-slate-400 mt-0.5">
                                          {item.usedFor || item.note}
                                        </span>
                                      )}
                                      {item.isReusedOffcut && Array.isArray(item.offcutAllocations) && item.offcutAllocations.length > 0 ? (
                                        <div className="mt-1 flex items-center gap-1 flex-wrap">
                                          {item.offcutAllocations.filter(a => a.barsConsumed > 0).map((alloc, aIdx) => {
                                            const srcOff = rebarOffcuts.find(o => o.id === alloc.offcutId);
                                            const srcItemId = alloc.sourceItemId || srcOff?.sourceItemId || srcOff?.rebarItemId || null;
                                            const srcLbl = alloc.sourceLabel || srcOff?.sourceLabel || 'คลังเศษ';
                                            return srcItemId ? (
                                              <button
                                                key={`${alloc.offcutId}-${aIdx}`}
                                                type="button"
                                                onClick={() => jumpToBbsRow(srcItemId)}
                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white text-[10px] font-semibold transition-colors"
                                                title={`คลิกเพื่อชี้ตำแหน่งแถวต้นทาง "${srcLbl}" (ดึงมา ${alloc.barsConsumed} ท่อน -> ${alloc.piecesProduced} ชิ้น)`}
                                              >
                                                ← จากเศษ: {srcLbl} ({alloc.barsConsumed})
                                              </button>
                                            ) : (
                                              <span
                                                key={`${alloc.offcutId}-${aIdx}`}
                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold"
                                              >
                                                ← จากเศษ: {srcLbl} ({alloc.barsConsumed})
                                              </span>
                                            );
                                          })}
                                        </div>
                                      ) : item.isReusedOffcut && resolvedSourceItemId && resolvedSourceLabel ? (
                                        <button
                                          type="button"
                                          onClick={() => jumpToBbsRow(resolvedSourceItemId)}
                                          className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white text-[10px] font-semibold transition-colors"
                                          title={`คลิกเพื่อชี้ตำแหน่งแถวต้นทาง "${resolvedSourceLabel}"`}
                                        >
                                          ← จากเศษ: {resolvedSourceLabel}
                                        </button>
                                      ) : null}
                                      {item.materialCategory === 'plate' && (
                                        <div className="text-[10px] text-purple-600 dark:text-purple-400 mt-1">
                                          🔩 J-Bolt: {item.jboltSize || 'DB16'} ({item.totalJBolts || (item.quantity * (item.jboltQtyPerPlate || 4))} ตัว) | น็อต {item.totalNuts || (item.quantity * 4)} ตัว | แหวน {item.totalWashers || (item.quantity * 4)} ตัว
                                        </div>
                                      )}
                                      {item.materialCategory === 'wall_finish' && (
                                        <div className="text-[10px] text-rose-600 dark:text-rose-400 mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                                          {item.includeBrick && item.brickQty > 0 && (
                                            <span>🧱 {item.brickShortLabel || 'อิฐ'}: <b>{Number(item.brickQty).toLocaleString()} {item.brickUnit || 'ก้อน'}</b>{item.mortarCementBags > 0 ? ` • ปูนก่อ ${item.mortarCementBags} ถุง` : ''}</span>
                                          )}
                                          {item.includePlaster && item.plasterAreaSqm > 0 && (
                                            <span>🪣 ฉาบ {item.plasterSides || 2} ด้าน: <b>{item.plasterAreaSqm} ตร.ม.</b> ({item.plasterCementBags} ถุง)</span>
                                          )}
                                          {item.includePaint && item.paintAreaSqm > 0 && (
                                            <span>🎨 ทาสี {item.paintSides || 2} ด้าน: <b>{item.paintAreaSqm} ตร.ม.</b> ({item.totalPaintGallons} ก.ล.)</span>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3">
                                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800/40">
                                        {barType}
                                      </span>
                                    </td>
                                    <td className="p-3 text-slate-500">
                                      {item.materialCategory === 'plate' ? (
                                        `เพลท ${item.plateWidth || 300}x${item.plateLength || 300}x${item.plateThickness || 6}mm`
                                      ) : item.materialCategory === 'concrete' ? (
                                        `กว้าง ${item.concreteWidth}×ยาว ${item.concreteLength}×หนา ${item.concreteDepth} ม.`
                                      ) : item.materialCategory === 'wall_finish' ? (
                                        <div className="text-[11px] leading-snug">
                                          <div className="font-semibold text-slate-700 dark:text-slate-200">
                                            ผนัง {item.wallLength || 4}×{item.wallHeight || 3} ม.
                                          </div>
                                          {Number(item.openingAreaSqm) > 0 && (
                                            <div className="text-[10px] text-rose-500">หักช่องเปิด -{item.openingAreaSqm} ตร.ม.</div>
                                          )}
                                        </div>
                                      ) : item.materialCategory === 'ceiling' ? (
                                        <div className="text-[11px] leading-snug">
                                          <div className="font-semibold text-teal-700 dark:text-teal-300">
                                            ฝ้า {item.ceilingWidth || 4}×{item.ceilingLength || 4} ม.
                                          </div>
                                          {Number(item.openingAreaSqm) > 0 && (
                                            <div className="text-[10px] text-rose-500">หักช่องเปิด -{item.openingAreaSqm} ตร.ม.</div>
                                          )}
                                        </div>
                                      ) : item.materialCategory === 'area_sqm' ? (
                                        <div className="text-[11px] leading-snug">
                                          <div className="font-semibold text-indigo-700 dark:text-indigo-300">
                                            {item.areaWidth || 4}×{item.areaHeight || 3} ม.{Number(item.areaSides) > 1 ? ` (${item.areaSides} ด้าน)` : ''}
                                          </div>
                                          {Number(item.totalDeductAreaSqm || item.openingAreaSqm) > 0 && (
                                            <div className="text-[10px] text-rose-500">หักช่องเปิด -{item.totalDeductAreaSqm || item.openingAreaSqm} ตร.ม.</div>
                                          )}
                                        </div>
                                      ) : item.materialCategory === 'pvc' && (item.pvcType === 'fitting' || item.pvcType === 'valve') ? (
                                        `ข้อต่อ ${item.fittingSize || '2"'}`
                                      ) : item.isReusedOffcut ? (
                                        (() => {
                                          const srcCount = Array.isArray(item.offcutAllocations)
                                            ? item.offcutAllocations.filter(a => a.barsConsumed > 0).length
                                            : 1;
                                          return item.overflowQuantity > 0 ? (
                                            <div className="text-[11px] leading-snug">
                                              <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                                เศษสต็อก{srcCount > 1 ? ` ${srcCount} กอง` : ''} ({item.offcutPiecesUsed} ชิ้น)
                                              </div>
                                              <div className="text-slate-500">+ เส้นมาตรฐาน {stdLen}m ({item.overflowQuantity} ชิ้น)</div>
                                            </div>
                                          ) : (
                                            <span>จากเศษสต็อก{srcCount > 1 ? ` (${srcCount} กอง)` : ''}</span>
                                          );
                                        })()
                                      ) : item.isComboSecondary ? (
                                        <span className="text-indigo-600 dark:text-indigo-400 font-semibold">ตัดผสมเส้น {stdLen}m</span>
                                      ) : (
                                        `เส้นมาตรฐาน ${stdLen}m`
                                      )}
                                    </td>
                                    <td className="p-3 text-right font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                      {item.materialCategory === 'wall_finish'
                                        ? `${item.netWallAreaSqm || 0} ตร.ม.`
                                        : item.materialCategory === 'ceiling'
                                          ? `${item.netCeilingAreaSqm || 0} ตร.ม.`
                                          : item.materialCategory === 'area_sqm'
                                            ? `${item.totalAreaSqm || item.netAreaSqm || 0} ตร.ม.`
                                            : item.materialCategory === 'concrete'
                                              ? `${item.totalVolume || 0} คิว`
                                              : item.materialCategory === 'plate' || (item.materialCategory === 'pvc' && (item.pvcType === 'fitting' || item.pvcType === 'valve'))
                                                ? '-'
                                                : `${cutLen} ม.`}
                                    </td>
                                    <td className="p-3 text-right font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                      {item.quantity} {item.materialCategory === 'plate' ? 'แผ่น' : item.materialCategory === 'wall_finish' ? 'แผง' : item.materialCategory === 'ceiling' ? 'ห้อง' : item.materialCategory === 'area_sqm' ? 'ด้าน' : item.materialCategory === 'concrete' ? 'จุด' : 'ชิ้น'}
                                    </td>
                                    <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 text-sm whitespace-nowrap">
                                      {['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(item.materialCategory) || (item.materialCategory === 'pvc' && (item.pvcType === 'fitting' || item.pvcType === 'valve')) ? '-' : item.isComboSecondary ? (
                                        <span className="text-indigo-600 dark:text-indigo-400 text-xs font-bold">0 <span className="text-[10px] font-normal">เส้น (ร่วมเส้น)</span></span>
                                      ) : (
                                        <>{barsNeeded} <span className="text-[10px] font-normal text-slate-400">เส้น</span></>
                                      )}
                                    </td>
                                    <td className="p-3 text-right font-bold text-amber-600 dark:text-amber-400 text-xs align-middle">
                                      {['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(item.materialCategory) || (item.materialCategory === 'pvc' && (item.pvcType === 'fitting' || item.pvcType === 'valve')) ? '-' : (
                                        <div className="flex flex-col items-end gap-1">
                                          {/* แถวบน: ตัวเลขเศษเหลือ + วงกลมสีเขียว/สีแดงข้างหลังไม่ทับตัวเลข (ข้อ 3 & ข้อ 4) */}
                                          <div className="inline-flex items-center justify-end gap-2">
                                            <span className="whitespace-nowrap">
                                              {item.offcutDisplay || (offcutPerBar > 0 ? `${offcutPerBar} ม.` : '0 ม.')}
                                            </span>
                                            {isOffcutAvailable && bestAvailOffcut ? (
                                              <button
                                                type="button"
                                                onClick={() => handleStartUseOffcut(bestAvailOffcut, item)}
                                                className="w-4 h-4 rounded-full bg-emerald-500 hover:bg-emerald-400 ring-2 ring-emerald-200 dark:ring-emerald-900 shadow-sm hover:scale-125 transition-transform shrink-0 cursor-pointer"
                                                title={`🟢 เศษยังเหลือพร้อมใช้ ${totalAvailOffcutQty} ท่อน${offcutBreakdownTooltip ? ` (${offcutBreakdownTooltip})` : ''} — คลิกเพื่อดึงเศษจาก "${label}" ไปเพิ่มรายการถอดวัสดุทันที!`}
                                                aria-label={`ดึงเศษจาก ${label} ไปใช้งาน`}
                                              />
                                            ) : isOffcutDepleted ? (
                                              <span
                                                className="w-4 h-4 rounded-full bg-rose-500 ring-2 ring-rose-200 dark:ring-rose-900 shadow-sm shrink-0 inline-block"
                                                title={`🔴 เศษจาก "${label}" ถูกนำไปใช้หมดแล้ว${offcutBreakdownTooltip ? ` (${offcutBreakdownTooltip})` : ''}`}
                                              />
                                            ) : null}
                                          </div>

                                          {/* แถวล่าง: กล่องสี่เหลี่ยมชื่อแถวที่ดึงเศษไปใช้ — กดแล้วเลื่อนไปแถวนั้นพร้อมไฟกระพริบ (ข้อ 5) */}
                                          {consumerLinks.length > 0 && (
                                            <div className="flex flex-col items-end gap-1 max-w-[220px]">
                                              {consumerLinks.map((cLink) => (
                                                <button
                                                  key={cLink.itemId}
                                                  type="button"
                                                  onClick={() => jumpToBbsRow(cLink.itemId)}
                                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-[10px] font-bold shadow-sm transition-all max-w-full truncate cursor-pointer"
                                                  title={`คลิกเพื่อแสดงไฟชี้ตำแหน่งแถว "${cLink.label}" (ใช้ไป ${cLink.detailBadge || `${cLink.usedQty} ท่อน`})`}
                                                >
                                                  <span className="shrink-0">↪</span>
                                                  <span className="truncate">{cLink.label}</span>
                                                  {cLink.usedQty > 0 && (
                                                    <span className="shrink-0 opacity-85">({cLink.detailBadge || cLink.usedQty})</span>
                                                  )}
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                          {consumerLinks.length === 0 && manualUsedDest && (
                                            <div
                                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold max-w-[170px] truncate"
                                              title={`นำไปใช้ที่: ${manualUsedDest}`}
                                            >
                                              <span className="shrink-0">↪</span>
                                              <span className="truncate">{manualUsedDest}</span>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-3 text-right font-bold whitespace-nowrap">
                                      {['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(item.materialCategory) || (item.materialCategory === 'pvc' && (item.pvcType === 'fitting' || item.pvcType === 'valve')) ? (
                                        <span className="text-slate-400 font-normal">-</span>
                                      ) : (() => {
                                        const offcutPieces = item.offcutQuantity !== undefined && item.offcutQuantity !== null && item.offcutQuantity !== ''
                                          ? Number(item.offcutQuantity)
                                          : (item.offcutPiecesList && item.offcutPiecesList.length > 0)
                                            ? item.offcutPiecesList.reduce((acc, o) => acc + o.quantity, 0)
                                            : ((offcutPerBar > 0 && !item.isReusedOffcut)
                                                ? (pieces > 1 ? Math.max(1, Math.floor(barsNeeded / pieces)) : barsNeeded)
                                                : 0);
                                        if (offcutPieces <= 0) {
                                          return <span className="text-slate-400 font-normal">-</span>;
                                        }
                                        if (isOffcutDepleted) {
                                          return (
                                            <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60" title={`ใช้หมดแล้วจากเดิม ${offcutPieces} ท่อน`}>
                                              ใช้หมด (0/{offcutPieces})
                                            </span>
                                          );
                                        }
                                        if (linkedOffcuts.length > 0 && totalAvailOffcutQty < offcutPieces) {
                                          return (
                                            <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60" title={`เหลือพร้อมใช้ ${totalAvailOffcutQty} จากทั้งหมด ${offcutPieces} ท่อน${offcutBreakdownTooltip ? ` (${offcutBreakdownTooltip})` : ''}`}>
                                              เหลือ {totalAvailOffcutQty}/{offcutPieces} ท่อน
                                            </span>
                                          );
                                        }
                                        return (
                                          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
                                            {offcutPieces} ท่อน
                                          </span>
                                        );
                                      })()}
                                    </td>
                                    <td className="p-3 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                                      {item.materialCategory === 'wall_finish' ? (
                                        <span className="text-rose-600 dark:text-rose-400 text-[11px]" title="น้ำหนักบรรทุกคงที่ของผนัง (ไม่นับรวมในยอดเหล็ก)">
                                          {item.wallDeadLoadKg > 0 ? `${(item.wallDeadLoadKg / 1000).toFixed(2)} ตัน (ผนัง)` : '-'}
                                        </span>
                                      ) : item.materialCategory === 'ceiling' || item.materialCategory === 'area_sqm' ? (
                                        <span className="text-slate-400">-</span>
                                      ) : `${weightKg} กก.`}
                                    </td>
                                    <td className="p-3 text-center min-w-[130px]">
                                      {item.materialCategory === 'plate' ? (
                                        <div className="text-[10px] text-purple-600 dark:text-purple-400">
                                          รวมเพลท {((item.plateWeightKg || 4.24) * item.quantity).toFixed(2)} กก.
                                        </div>
                                      ) : item.materialCategory === 'concrete' ? (
                                        <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                          รวมสั่ง {item.totalVolume || 0} คิว ({item.concreteStrength || '240 ksc'})
                                        </div>
                                      ) : item.materialCategory === 'wall_finish' ? (
                                        <div className="text-[10px] leading-tight text-left space-y-0.5 bg-rose-50/60 dark:bg-rose-950/30 px-2 py-1 rounded-lg border border-rose-200/70 dark:border-rose-800/50">
                                          {item.includeBrick && <div className="text-orange-700 dark:text-orange-300 font-bold">🧱 {Number(item.brickQty || 0).toLocaleString()} {item.brickUnit || 'ก้อน'}</div>}
                                          {item.includePlaster && <div className="text-amber-700 dark:text-amber-300 font-semibold">🪣 ฉาบ {item.plasterCementBags || 0} ถุง</div>}
                                          {item.includePaint && <div className="text-violet-700 dark:text-violet-300 font-semibold">🎨 สี {item.totalPaintGallons || 0} ก.ล.</div>}
                                        </div>
                                      ) : item.materialCategory === 'ceiling' ? (
                                        <div className="text-[10px] leading-tight text-left space-y-0.5 bg-teal-50/60 dark:bg-teal-950/30 px-2 py-1 rounded-lg border border-teal-200/70 dark:border-teal-800/50">
                                          <div className="text-teal-700 dark:text-teal-300 font-bold">🏠 {Number(item.boardQty || 0).toLocaleString()} {item.boardUnit || 'แผ่น'}</div>
                                          <div className="text-slate-600 dark:text-slate-300">โครง {item.frameBars || 0} เส้น</div>
                                        </div>
                                      ) : item.materialCategory === 'area_sqm' ? (
                                        <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                          📐 สุทธิ {item.netAreaSqm || 0} ตร.ม.
                                        </div>
                                      ) : item.materialCategory === 'pvc' && (item.pvcType === 'fitting' || item.pvcType === 'valve') ? (
                                        <span className="text-[10px] text-cyan-600">อุปกรณ์ข้อต่อ/วาล์ว</span>
                                      ) : item.isComboSecondary ? (
                                        <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold border border-indigo-200 dark:border-indigo-800/60">
                                          🔗 ตัดผสม {pieces} ท่อน/เส้น
                                        </span>
                                      ) : (
                                        <>
                                          <div className="w-full bg-slate-200 dark:bg-slate-700 h-3 rounded-full overflow-hidden flex" title={item.isComboPrimary ? `ตัดผสม ${item.comboSummary}, เศษสุทธิ ${offcutPerBar}m` : `ตัด ${pieces} ชิ้น ชิ้นละ ${cutLen}m, เศษเหลือ ${offcutPerBar}m`}>
                                            {Array.from({ length: Math.min(pieces, 15) }).map((_, pIdx) => (
                                              <div
                                                key={pIdx}
                                                style={{ width: `${cutPercent}%` }}
                                                className="bg-emerald-500 border-r border-slate-950/20"
                                              />
                                            ))}
                                            {item.isComboPrimary && item.comboCutLength > 0 && Array.from({ length: Math.min(item.comboPiecesPerBar || 1, 15) }).map((_, cIdx) => (
                                              <div
                                                key={`c-${cIdx}`}
                                                style={{ width: `${Math.min(100, (item.comboCutLength / stdLen) * 100)}%` }}
                                                className="bg-indigo-500 border-r border-slate-950/20"
                                              />
                                            ))}
                                            {offcutPerBar > 0 && (
                                              <div className="bg-amber-400 flex-1" />
                                            )}
                                          </div>
                                          <span className="text-[9px] text-slate-400 mt-0.5 block">
                                            {item.isComboPrimary ? (
                                              <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                                                🔗 ตัดผสม {item.comboSummary}
                                              </span>
                                            ) : item.useCustomPiecesPerBar && !item.isReusedOffcut ? (
                                              <span className="text-amber-600 dark:text-amber-400 font-bold">
                                                ✂️ กำหนดตัด {pieces} ท่อน/เส้น (เก็บเศษ)
                                              </span>
                                            ) : (
                                              <>ตัดได้ {pieces} ท่อน/เส้น</>
                                            )}
                                          </span>
                                        </>
                                      )}
                                    </td>
                                    <td className="p-3 text-center">
                                      <div className="flex items-center justify-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => openEditRebarItem(item)}
                                          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                                          title="แก้ไข"
                                        >
                                          <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => handleDeleteRebar(item.id, e)}
                                          className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500"
                                          title="ลบ (ไม่ออกจากหน้า)"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-Tab 2: Offcut Rebar Inventory (Requirements 4, 5, 7, 8, 9 + Min Usable Threshold) */}
              {rebarSubTab === 'offcuts' && (
                <div className="space-y-4">
                  {/* Offcut Summary Cards (แยกเศษยาวพร้อมใช้ vs เศษสั้น/เศษทิ้ง ชัดเจน) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 shadow-sm">
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        ✅ เศษยาวพร้อมใช้ (≥ {minUsableOffcutLength} ม.)
                      </div>
                      <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                        {sumOffcutPieces(usableOffcutsList)} <span className="text-xs font-normal text-slate-500">ท่อน</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        ยาวรวม {sumOffcutMeters(usableOffcutsList)} ม. • {sumOffcutWeight(usableOffcutsList)} กก.
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 shadow-sm">
                      <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                        🗑️ เศษสั้น / เศษทิ้ง (&lt; {minUsableOffcutLength} ม.)
                      </div>
                      <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                        {sumOffcutPieces(shortScrapOffcutsList)} <span className="text-xs font-normal text-slate-500">ท่อน</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        ยาวรวม {sumOffcutMeters(shortScrapOffcutsList)} ม. • {sumOffcutWeight(shortScrapOffcutsList)} กก.
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                      <div className="text-[11px] font-semibold text-slate-500">เศษคงเหลือรวมทั้งหมด</div>
                      <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                        {rebarSummary?.totalAvailableScrapWeightKg || sumOffcutWeight(availableOffcutsAll)} <span className="text-xs font-normal text-slate-500">กก.</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {sumOffcutPieces(availableOffcutsAll)} ท่อน ({rebarSummary?.totalAvailableScrapMeters || sumOffcutMeters(availableOffcutsAll)} ม.)
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                      <div className="text-[11px] font-semibold text-slate-500">เศษที่นำกลับมาใช้แล้ว</div>
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                        {sumOffcutPieces(usedOffcutsList)} <span className="text-xs font-normal text-slate-500">ท่อน</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        ประหยัดแล้ว {sumOffcutWeight(usedOffcutsList)} กก. ({usedOffcutsList.length} รายการ)
                      </div>
                    </div>
                  </div>

                  {/* แถบตั้งเกณฑ์ "ความยาวเศษขั้นต่ำที่เก็บเป็นเศษพร้อมใช้" (Min Usable Offcut Threshold) */}
                  <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        📏 เกณฑ์แยกเศษยาวพร้อมใช้ (Min Usable Offcut):
                      </span>
                      <div className="flex items-center gap-1">
                        {[1.0, 1.5, 2.0, 3.0].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateMinUsableOffcutLength(preset)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                              Math.abs(minUsableOffcutLength - preset) < 0.01
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            ≥ {preset.toFixed(1)} ม.
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <span>กำหนดเอง:</span>
                        <input
                          type="number"
                          step="0.1"
                          min="0.3"
                          max="9.9"
                          value={minUsableOffcutLength}
                          onChange={(e) => updateMinUsableOffcutLength(e.target.value)}
                          className="w-16 px-2 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center"
                        />
                        <span>ม.</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      เศษ ≥ {minUsableOffcutLength} ม. = เศษยาวพร้อมใช้ • สั้นกว่า = เศษทิ้ง (Scrap)
                    </span>
                  </div>

                  {/* Filter controls */}
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOffcutFilter('usable')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            offcutFilter === 'usable'
                              ? 'bg-emerald-600 text-white shadow'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50'
                          }`}
                        >
                          ✅ เศษยาวพร้อมใช้ ≥{minUsableOffcutLength}ม. ({sumOffcutPieces(usableOffcutsList)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOffcutFilter('scrap')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            offcutFilter === 'scrap'
                              ? 'bg-rose-600 text-white shadow'
                              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50'
                          }`}
                        >
                          🗑️ เศษสั้น/เศษทิ้ง &lt;{minUsableOffcutLength}ม. ({sumOffcutPieces(shortScrapOffcutsList)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOffcutFilter('available')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            offcutFilter === 'available'
                              ? 'bg-amber-500 text-white shadow'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          ⚡ เหลืออยู่ทั้งหมด ({sumOffcutPieces(availableOffcutsAll)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOffcutFilter('used')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            offcutFilter === 'used'
                              ? 'bg-blue-600 text-white shadow'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          ✔️ นำไปใช้แล้ว ({usedOffcutsList.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOffcutFilter('all')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                            offcutFilter === 'all'
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          ทั้งหมด ({rebarOffcuts.length})
                        </button>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <a
                          href={api.getOffcutsXlsxUrl({
                            filter: offcutFilter,
                            type: offcutFilterType,
                            minUsable: minUsableOffcutLength,
                            sortBy: offcutSortBy,
                            sortDir: offcutSortDir
                          })}
                          download
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow"
                          title="ส่งออกรายงานคลังเศษเหล็กเป็น Excel (.xlsx) ตามตัวกรองและการเรียงลำดับที่แสดงอยู่"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> ส่งออก Excel คลังเศษ (.xlsx)
                        </a>
                        <button
                          type="button"
                          onClick={() => loadRebarData(true)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${rebarLoading ? 'animate-spin' : ''}`} /> รีเฟรชคลัง
                        </button>
                      </div>
                    </div>

                    {/* กรองตามชนิด/ขนาดเหล็กในคลังเศษ */}
                    {availableOffcutTypes.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[11px] font-semibold text-slate-500 mr-1">กรองขนาดเหล็ก:</span>
                        <button
                          type="button"
                          onClick={() => setOffcutFilterType('')}
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                            !offcutFilterType
                              ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          ทุกขนาด
                        </button>
                        {availableOffcutTypes.map((tp) => (
                          <button
                            key={tp}
                            type="button"
                            onClick={() => setOffcutFilterType(tp)}
                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                              offcutFilterType === tp
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-100 dark:hover:bg-amber-950/50'
                            }`}
                          >
                            {tp}
                          </button>
                        ))}
                      </div>
                    )}
                    {/* แถบเรียงลำดับตารางคลังเศษเหล็ก */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500 mr-0.5">เรียงคลังเศษตาม:</span>
                        {[
                          { id: 'length', label: '📏 ความยาวเศษ', defaultDir: 'desc', ascTxt: 'สั้น→ยาว', descTxt: 'ยาว→สั้น' },
                          { id: 'time', label: '🕒 เวลา', defaultDir: 'desc', ascTxt: 'เก่า→ใหม่', descTxt: 'ใหม่→เก่า' },
                          { id: 'name', label: '🔤 ชื่อที่มา', defaultDir: 'asc', ascTxt: 'ก→ฮ / T1→T15', descTxt: 'ฮ→ก / T15→T1' },
                          { id: 'size', label: '📐 ขนาดเหล็ก', defaultDir: 'asc', ascTxt: 'เล็ก→ใหญ่', descTxt: 'ใหญ่→เล็ก' },
                          { id: 'quantity', label: '🔢 จำนวนท่อน', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' },
                          { id: 'weight', label: '⚖️ น้ำหนัก', defaultDir: 'desc', ascTxt: 'น้อย→มาก', descTxt: 'มาก→น้อย' }
                        ].map((opt) => {
                          const isActive = offcutSortBy === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleToggleOffcutSort(opt.id, opt.defaultDir)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1 ${
                                isActive
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {isActive && (
                                <span className="px-1 py-0.2 rounded bg-white/20 text-[9px]">
                                  {offcutSortDir === 'asc' ? `▲ ${opt.ascTxt}` : `▼ ${opt.descTxt}`}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Offcuts Table */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    {filteredOffcuts.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-xs">
                        {offcutFilter === 'usable'
                          ? `ไม่มีเศษยาวพร้อมใช้ (≥ ${minUsableOffcutLength} ม.) ในหมวดที่เลือก`
                          : offcutFilter === 'scrap'
                            ? `ไม่มีเศษสั้น/เศษทิ้ง (< ${minUsableOffcutLength} ม.) — เศษที่มีอยู่ยาวพร้อมใช้งานทุกท่อน!`
                            : offcutFilter === 'available'
                              ? 'ไม่มีเศษเหล็กคงเหลือในสต็อก (เศษทั้งหมดถูกนำไปใช้เรียบร้อยแล้ว)'
                              : 'ไม่มีรายการเศษเหล็กในหมวดหมู่นี้'}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
                            <tr>
                              <th
                                onClick={() => handleToggleOffcutSort('name', 'asc')}
                                className="p-3 cursor-pointer hover:text-amber-600 transition-colors"
                              >
                                แหล่งที่มา {offcutSortBy === 'name' && (offcutSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleOffcutSort('size', 'asc')}
                                className="p-3 cursor-pointer hover:text-amber-600 transition-colors"
                              >
                                ชนิดเหล็ก {offcutSortBy === 'size' && (offcutSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleOffcutSort('length', 'desc')}
                                className="p-3 text-right font-bold text-amber-600 dark:text-amber-400 cursor-pointer hover:opacity-80 whitespace-nowrap"
                              >
                                ความยาวเศษ (ม.) {offcutSortBy === 'length' && (offcutSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleOffcutSort('quantity', 'desc')}
                                className="p-3 text-right cursor-pointer hover:text-amber-600 transition-colors whitespace-nowrap"
                              >
                                จำนวน {offcutSortBy === 'quantity' && (offcutSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th
                                onClick={() => handleToggleOffcutSort('weight', 'desc')}
                                className="p-3 text-right cursor-pointer hover:text-amber-600 transition-colors whitespace-nowrap"
                              >
                                น้ำหนักเศษ (กก.) {offcutSortBy === 'weight' && (offcutSortDir === 'asc' ? '▲' : '▼')}
                              </th>
                              <th className="p-3">ประเภท / สถานะ</th>
                              <th className="p-3 min-w-[200px]">เศษนำไปใช้ที่ไหน (ระบุเองได้)</th>
                              <th className="p-3 text-center">จัดการตัดยอด</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredOffcuts.map((offcut) => {
                              const isUsableLen = Number(offcut.length) >= minUsableOffcutLength;
                              return (
                                <tr key={offcut.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                  <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span>{offcut.sourceLabel}</span>
                                      {offcut.reservedIntent && (
                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[9px] font-bold border border-amber-300 dark:border-amber-700/60">
                                          🎯 จงใจเหลือเก็บไว้ใช้
                                        </span>
                                      )}
                                    </div>
                                    <span className="block text-[10px] font-normal text-slate-400">
                                      {offcut.group ? `${offcut.group} • ` : ''}{offcut.createdAt?.split('T')[0]}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200">
                                      {offcut.rebarType || offcut.barType}
                                    </span>
                                  </td>
                                  <td className={`p-3 text-right font-bold text-sm ${isUsableLen ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>
                                    {offcut.length} ม.
                                  </td>
                                  <td className="p-3 text-right font-semibold whitespace-nowrap">
                                    {offcut.status === 'used' ? (
                                      <span className="text-slate-500">
                                        {Number(offcut.usedQuantity || offcut.originalQuantity || offcut.quantity || 0)} ท่อน (ใช้หมด)
                                      </span>
                                    ) : offcut.originalQuantity && Number(offcut.quantity ?? 0) < Number(offcut.originalQuantity) ? (
                                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                        {Number(offcut.quantity ?? 0)}/{offcut.originalQuantity} ท่อน
                                      </span>
                                    ) : (
                                      <span>{Number(offcut.quantity ?? 0)} ท่อน</span>
                                    )}
                                  </td>
                                  <td className="p-3 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                                    {offcut.weightKg} กก.
                                  </td>
                                  <td className="p-3">
                                    {offcut.status === 'available' ? (
                                      <div className="flex flex-col gap-1 items-start">
                                        {isUsableLen ? (
                                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-[10px]">
                                            ♻️ เศษยาวพร้อมใช้
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-bold text-[10px]">
                                            🗑️ เศษสั้น/เศษทิ้ง
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-semibold text-[10px]">
                                        ✔️ นำไปใช้แล้ว
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        key={`${offcut.id}-${offcut.usedFor || ''}`}
                                        type="text"
                                        defaultValue={offcut.usedFor || ''}
                                        placeholder="เช่น นำไปเสริมคาน B2"
                                        onBlur={(e) => {
                                          if (e.target.value.trim() !== (offcut.usedFor || '').trim()) {
                                            handleUpdateOffcutNote(offcut.id, e.target.value);
                                          }
                                        }}
                                        className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                                      />
                                    </div>
                                  </td>
                                  <td className="p-3 text-center">
                                    {offcut.status === 'available' ? (
                                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={() => handleStartUseOffcut(offcut)}
                                          className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold shadow-sm"
                                          title="เปิดหน้าถอดเหล็กโดยดึงเศษท่อนนี้ไปตัดใช้ทันที"
                                        >
                                          ⚡ ตัดใช้เศษนี้
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleMarkOffcutUsed(offcut)}
                                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm"
                                        >
                                          <CheckSquare className="w-3.5 h-3.5" />
                                          <span>ตัดยอด</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => handleDeleteOffcut(offcut.id, e)}
                                          className="p-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 transition-colors"
                                          title="ลบรายการเศษนี้"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleRestoreOffcut(offcut.id)}
                                          className="px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-600 dark:text-slate-300 text-[10px] font-medium"
                                        >
                                          กู้คืน
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => handleDeleteOffcut(offcut.id, e)}
                                          className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 text-[10px] font-medium flex items-center gap-1"
                                          title="ลบรายการนี้"
                                        >
                                          <Trash2 className="w-3 h-3" /> ลบ
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

              {/* Sub-Tab 3: คู่มือและวิธีการนำไปใช้ใน AutoCAD และ SketchUp (ข้อกำหนด 2) */}
              {rebarSubTab === 'guide' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  
                  {/* Banner Header */}
                  <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-6 rounded-3xl border border-indigo-800/40 shadow-xl relative overflow-hidden">
                    <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-indigo-500/10 to-transparent pointer-events-none" />
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30 mb-2">
                          <Sparkles className="w-3.5 h-3.5" /> คู่มือการเชื่อมต่อ Real-Time 2 ทิศทาง
                        </div>
                        <h3 className="text-xl font-black text-white">
                          วิธีนำระบบถอดเหล็กเส้น (BBS) & เหล็กบีม ไปใช้ใน AutoCAD และ SketchUp
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                          เชื่อมต่อโปรแกรมเขียนแบบ AutoCAD (.dwg) และโปรแกรม 3D SketchUp (.skp) เข้ากับฐานข้อมูลบนคลาวด์ ซิงก์ข้อมูลสองทิศทางแบบอัตโนมัติภายใน 5 วินาที
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={api.getAutoCADPluginUrl()}
                          download="rebar_sync.lsp"
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg transition-all"
                        >
                          <Download className="w-4 h-4" /> โหลดปลั๊กอิน AutoCAD (.lsp)
                        </a>
                        <a
                          href={api.getSketchUpPluginUrl()}
                          download="rebar_live_sync.rb"
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg transition-all"
                        >
                          <Download className="w-4 h-4" /> โหลดปลั๊กอิน SketchUp (.rb)
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Section 1: AutoCAD Integration (AutoLISP) */}
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                    <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center font-black text-xl shadow-inner">
                        CAD
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>1. วิธีใช้งานใน AutoCAD (AutoLISP: rebar_sync.lsp)</span>
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold">
                            รองรับ 10 คำสั่งแยกหมวดชัดเจน
                          </span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          ส่งข้อมูลถอดแบบจาก AutoCAD ขึ้น Cloud Database Real-Time 2 ทิศทาง และสั่งวาดตาราง BBS ลงใน Drawing อัตโนมัติ
                        </p>
                      </div>
                    </div>

                    {/* Step 1: APPLOAD */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] flex items-center justify-center font-bold">1</span>
                        <span>ขั้นตอนการติดตั้งและโหลดปลั๊กอินเข้า AutoCAD:</span>
                      </div>
                      <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pl-1 leading-relaxed">
                        <li>กดปุ่มสีแดง <b>"โหลดปลั๊กอิน AutoCAD (.lsp)"</b> ด้านบนเพื่อดาวน์โหลดไฟล์ <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono font-bold text-rose-600">rebar_sync.lsp</code></li>
                        <li>เปิดโปรแกรม AutoCAD แล้วพิมพ์คำสั่ง <kbd className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 rounded font-mono font-bold text-slate-900 dark:text-white">APPLOAD</kbd> แล้วกด Enter</li>
                        <li>เลือกไฟล์ <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono">rebar_sync.lsp</code> แล้วกดปุ่ม <b>Load</b> (แนะนำ: ลากไฟล์เข้าใส่ไอคอนกระเป๋า <b>Startup Suite</b> เพื่อให้โหลดอัตโนมัติทุกครั้งที่เปิด AutoCAD)</li>
                        <li>ที่หน้าต่าง Command Line จะขึ้นข้อความยืนยัน: <span className="text-emerald-600 dark:text-emerald-400 font-bold">[สำเร็จ] โหลดปลั๊กอิน Yutthakan Rebar Sync เรียบร้อย!</span></li>
                      </ol>
                    </div>

                    {/* Step 2: Individual Commands */}
                    <div className="space-y-3">
                      <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] flex items-center justify-center font-bold">2</span>
                        <span>คำสั่งถอดแบบแยกตามหมวดวัสดุ (พิมพ์สั่งการได้โดยตรง):</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* SYNC_REBAR */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-900/50">
                              SYNC_REBAR (หรือ REBAR_SYNC)
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">🔩 งานเหล็กเส้น (มอก.)</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            <b>วิธีใช้:</b> พิมพ์คำสั่งแล้วทำตาม 5 ขั้นตอน (ซิงก์ตรงกับระบบเว็บ):
                          </p>
                          <ul className="text-[11px] text-slate-500 space-y-1 list-disc list-inside">
                            <li><b>ขั้นตอนที่ 1/5: เลือกกลุ่ม / หมวดงาน:</b> กด [1-N] หรือพิมพ์เลข NO เช่น 100 เพื่อล็อคเข้า "งานเสา NO.100" ในระบบเว็บ หรือกด 0 พิมพ์ใหม่</li>
                            <li><b>ขั้นตอนที่ 2/5: ระบุชื่อส่วนโครงสร้าง:</b> พิมพ์ชื่อชิ้นส่วนได้โดยตรง เช่น เสา C1, คาน B2 หรือกด Enter เพื่อใช้ชื่อเดิม (ไม่มีเบอร์กดและไม่บังคับ NO)</li>
                            <li><b>ขั้นตอนที่ 3/5: เลือกขนาดเหล็กเส้น:</b> พิมพ์หมายเลข [1-11], พิมพ์ขนาดเช่น DB20 หรือกด 99 ดึงเศษสต็อก</li>
                            <li><b>ขั้นตอนที่ 4/5: ความยาวมาตรฐานที่นำมาตัด:</b> เลือกความยาวมาตรฐาน [1]=10.0m หรือ [2]=12.0m</li>
                            <li><b>ขั้นตอนที่ 5/5: ระบุความยาวตัดใช้จริง และจำนวนท่อน:</b> ระบุความยาวตัดใช้จริง (ม.) และจำนวนท่อนที่ต้องการตัด คำนวณเศษจริงแยกตามท่อน</li>
                          </ul>
                        </div>

                        {/* SYNC_CONCRETE */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-900/50">
                              SYNC_CONCRETE
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">🧱 งานปูนคอนกรีต</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            <b>วิธีใช้:</b> คิดปริมาณปูนคอนกรีตผสมเสร็จ (คิว m³):
                          </p>
                          <ul className="text-[11px] text-slate-500 space-y-0.5 list-disc list-inside">
                            <li>เลือกกำลังอัด (240, 280, 300, 350, 400 ksc หรือพิมพ์เอง)</li>
                            <li>ระบุ กว้าง (ม.) &times; ยาว (ม.) &times; ลึก/หนา/สูง (ม.)</li>
                            <li>ระบุจำนวนชิ้นส่วน (จุด / ฐาน / ต้น)</li>
                            <li>ระบุ % เผื่อเท Slump Loss (ค่าเริ่มต้น 5.0%)</li>
                            <li>ระบบคำนวณปริมาตรสุทธิและปริมาตรรวมสั่งส่งขึ้นเว็บทันที</li>
                          </ul>
                        </div>

                        {/* SYNC_BEAM */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-lg border border-blue-200 dark:border-blue-900/50">
                              SYNC_BEAM
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">🏗️ งานเหล็กบีม</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            <b>วิธีใช้:</b> ถอดเหล็กโครงสร้าง H-Beam, I-Beam, Wide Flange:
                          </p>
                          <ul className="text-[11px] text-slate-500 space-y-0.5 list-disc list-inside">
                            <li>เลือกขนาดมาตรฐานจากรายการ (เช่น H 150x150x7x10 mm.) หรือพิมพ์ขนาดเอง</li>
                            <li>เลือกความยาวมาตรฐานบีม (6m, 9m, 12m)</li>
                            <li>ระบุความยาวที่ตัดใช้งานจริง และจำนวนท่อนที่ต้องการตัด</li>
                          </ul>
                        </div>

                        {/* SYNC_PLATE */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-xs text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-lg border border-purple-200 dark:border-purple-900/50">
                              SYNC_PLATE
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">⬛ งานเหล็กเพลท & J-Bolt</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            <b>วิธีใช้:</b> ถอดแผ่นเพลทหัวเสา/ฐานราก พร้อมอุปกรณ์ยึด:
                          </p>
                          <ul className="text-[11px] text-slate-500 space-y-0.5 list-disc list-inside">
                            <li>ระบุ กว้าง &times; ยาว &times; หนา (มม.) และจำนวนแผ่น</li>
                            <li>ระบุสเปก J-Bolt (ขนาด, ความยาว, จำนวนต่อแผ่น) และน็อต/แหวน</li>
                            <li>ระบบคำนวณน้ำหนักเหล็กแผ่นและน้ำหนัก J-Bolt รวมให้อัตโนมัติ</li>
                          </ul>
                        </div>

                        {/* SYNC_BOX & LIPC & PIPE */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/60 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-900/50">
                              SYNC_BOX / SYNC_LIPC / SYNC_PIPE
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">📦 งานเหล็กรูปพรรณ</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            <b>วิธีใช้:</b> ถอดเหล็กกล่อง, ตัวซี C, และท่อกลม:
                          </p>
                          <ul className="text-[11px] text-slate-500 space-y-0.5 list-disc list-inside">
                            <li><code className="text-orange-600 font-bold">SYNC_BOX</code>: เหล็กกล่องสี่เหลี่ยมจัตุรัสและผืนผ้า (SHS/RHS)</li>
                            <li><code className="text-orange-600 font-bold">SYNC_LIPC</code>: เหล็กตัวซีสำหรับงานแปหลังคาและโครงผนัง</li>
                            <li><code className="text-orange-600 font-bold">SYNC_PIPE</code>: ท่อเหล็กกลมโครงสร้าง</li>
                          </ul>
                        </div>

                        {/* SYNC_PVC */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-black text-xs text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60 px-2 py-0.5 rounded-lg border border-cyan-200 dark:border-cyan-900/50">
                              SYNC_PVC
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">💧 งานท่อ PVC & ข้อต่อ</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            <b>วิธีใช้:</b> ถอดท่อประปา/สุขาภิบาล และอุปกรณ์:
                          </p>
                          <ul className="text-[11px] text-slate-500 space-y-0.5 list-disc list-inside">
                            <li>เลือกขนาดท่อ PVC ชั้น 8.5 หรือชั้น 13.5 (ความยาวมาตรฐาน 4.0 ม.)</li>
                            <li>หรือเลือกหมวดข้อต่อ/วาล์ว (ระบุประเภท เช่น ข้อต่อตรง ข้องอ 90 สามทาง และขนาด)</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 3: Drawing & Utility Commands */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-black text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-lg">
                            REBAR_DRAW
                          </span>
                          <span className="text-[10px] font-bold text-emerald-600">📊 วาดตาราง BBS ลงในแบบ CAD</span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          <b>วิธีใช้:</b> พิมพ์คำสั่ง <kbd className="font-mono font-bold bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-emerald-300">REBAR_DRAW</kbd> แล้วคลิกเมาส์ 1 ครั้งที่จุดที่ต้องการวางตารางใน Drawing:
                        </p>
                        <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-0.5 list-disc list-inside">
                          <li>AutoCAD จะดึงข้อมูลล่าสุดจาก Cloud มาวาดตาราง Bar Bending Schedule ให้ทันที</li>
                          <li>วาดเส้นกรอบตาราง (Grid Lines) สวยงาม พร้อมคอลัมน์ชื่อชิ้นส่วน ขนาดเหล็ก ความยาวตัด จำนวน เส้นเต็ม เศษเหลือ และน้ำหนักรวม</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          ⚙️ คำสั่งช่วยเหลือและจัดการระบบใน AutoCAD:
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                            <code className="font-bold text-rose-600 font-mono">SYNC_MENU</code>
                            <span className="text-slate-500 text-[11px]">เปิดเมนูรวมเลือกหมวดงาน (1-9)</span>
                          </div>
                          <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                            <code className="font-bold text-rose-600 font-mono">REBAR_OFFCUTS</code>
                            <span className="text-slate-500 text-[11px]">เช็ครายการเศษเหล็กคงเหลือในสต็อก</span>
                          </div>
                          <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                            <code className="font-bold text-rose-600 font-mono">REBAR_WEB</code>
                            <span className="text-slate-500 text-[11px]">เปิดหน้าต่าง Web Browser จัดการระบบทันที</span>
                          </div>
                          <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                            <code className="font-bold text-rose-600 font-mono">REBAR_HELP</code>
                            <span className="text-slate-500 text-[11px]">แสดงคำแนะนำการใช้คำสั่งทั้งหมด</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: SketchUp Integration */}
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                    <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center font-black text-xl shadow-inner">
                        SKP
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>2. วิธีใช้งานใน SketchUp (Ruby Plugin: rebar_live_sync.rb)</span>
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-bold">
                            Live Sync สองทิศทาง
                          </span>
                        </h4>
                        <p className="text-xs text-slate-500">
                          เปิดหน้าต่าง Live Sync ควบคุมในตัว, สั่งสร้างโมเดล 3D เหล็กเส้นจริงลงโมเดล และคิดปริมาตรคอนกรีตจากชิ้นงาน 3D
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      {/* Installation */}
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center font-bold">1</span>
                          <span>ขั้นตอนการติดตั้งปลั๊กอินเข้า SketchUp:</span>
                        </div>
                        <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pl-1 leading-relaxed">
                          <li>กดปุ่มสีฟ้า <b>"โหลดปลั๊กอิน SketchUp (.rb)"</b> ด้านบน</li>
                          <li>นำไฟล์ <code className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono font-bold text-blue-600">rebar_live_sync.rb</code> ไปวางในโฟลเดอร์ Plugins:
                            <div className="mt-1 p-2 rounded-xl bg-slate-200 dark:bg-slate-950 font-mono text-[10px] select-all break-all text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-800">
                              %APPDATA%\SketchUp\SketchUp 2024\SketchUp\Plugins
                            </div>
                          </li>
                          <li>หรือเปิดโปรแกรม SketchUp ไปที่เมนู <b>Window &rarr; Ruby Console</b> แล้วพิมพ์คำสั่ง:
                            <div className="mt-1 p-2 rounded-xl bg-slate-200 dark:bg-slate-950 font-mono text-[11px] text-blue-600 dark:text-blue-400 border border-slate-300 dark:border-slate-800">
                              load 'rebar_live_sync.rb'
                            </div>
                          </li>
                        </ol>
                      </div>

                      {/* Commands in SketchUp */}
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                        <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center font-bold">2</span>
                          <span>เมนูคำสั่งและการใช้งานใน SketchUp (Extensions &rarr; ถอดเหล็กเส้น & Live Sync):</span>
                        </div>
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pl-1 leading-relaxed">
                          <li className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80">
                            <b className="text-blue-600 dark:text-blue-400 block mb-0.5">1. เปิดหน้าต่าง Live Sync BBS:</b>
                            เปิดหน้าต่างจัดการถอดแบบใน SketchUp สามารถดูตารางสรุป เพิ่ม/แก้ไขรายการ และดูเศษคงเหลือได้ทันที
                          </li>
                          <li className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80">
                            <b className="text-blue-600 dark:text-blue-400 block mb-0.5">2. สร้างโมเดล 3D เหล็กเส้น & บีมจริง (Generate 3D Steel):</b>
                            ดึงข้อมูล BBS มาวาดเป็น 3D Solid Cylinder ขนาดเส้นผ่าศูนย์กลางตาม มอก. จริง (เช่น DB12 = 12mm, DB20 = 20mm) และความยาวจริงลงในโมเดล 3D ช่วยตรวจสอบระยะทาบและตำแหน่งเหล็ก
                          </li>
                          <li className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80">
                            <b className="text-blue-600 dark:text-blue-400 block mb-0.5">3. คิดปริมาตรคอนกรีตจากชิ้นงาน 3D (Concrete Volume from Selected):</b>
                            คลิกเลือกวัตถุ 3D Solid / Group (เช่น ฐานราก, เสา, คาน) ปลั๊กอินจะอ่านปริมาตรจริงเป็นลูกบาศก์เมตร (คิว m³) เผื่อเท 5% และส่งบันทึกเข้าสู่ระบบคลาวด์ให้อัตโนมัติ
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>

                </div>
              )}

          {/* ========================================================
              TAB: PROJECTS
             ======================================================== */}
          {activeTab === 'projects' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">จัดการแฟ้มผลงาน</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">เพิ่ม ลบ แก้ไข ผลงาน และแนบไฟล์ CAD / SketchUp</p>
                </div>
                <button
                  onClick={() => {
                    setEditingProject({
                      title: '',
                      category: categories[0] || 'บ้านพักอาศัย',
                      year: new Date().getFullYear() + 543,
                      description: '',
                      location: '',
                      images: [],
                      software: ['AutoCAD', 'SketchUp'],
                      highlights: [],
                      fileLinks: []
                    });
                    setIsEditorOpen(true);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                >
                  <Plus className="w-4 h-4" /> เพิ่มผลงานใหม่
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                  ยังไม่มีผลงานในระบบ กดปุ่ม "เพิ่มผลงานใหม่" เพื่อเริ่มต้น
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {projects.map((proj) => (
                    <div key={proj.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col group">
                      <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                        {proj.images?.[0] ? (
                          <img src={getImgSrc(proj.images[0])} alt={proj.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">ไม่มีรูปภาพ</div>
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-950/70 text-white text-[10px] backdrop-blur-sm">
                          {proj.category}
                        </span>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{proj.title}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{proj.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-[11px] text-slate-400">{proj.year}</span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingProject({ ...proj });
                                setIsEditorOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="แก้ไข"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบผลงานนี้?')) {
                                  await api.deleteProject(proj.id);
                                  showFeedback('success', 'ลบผลงานเรียบร้อย');
                                  loadAllData();
                                }
                              }}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="ลบ"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              TAB: CATEGORIES
             ======================================================== */}
          {activeTab === 'categories' && (
            <div className="space-y-6 max-w-3xl">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">จัดการหมวดหมู่ผลงาน</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">เพิ่มหรือลบหมวดหมู่ผลงานตามต้องการ</p>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!newCategoryName.trim()) return;
                try {
                  const updated = await api.createCategory(newCategoryName.trim());
                  setCategories(updated);
                  setNewCategoryName('');
                  showFeedback('success', 'เพิ่มหมวดหมู่ผลงานใหม่แล้ว');
                  onRefreshData();
                } catch (err) {
                  showFeedback('error', 'เพิ่มหมวดหมู่ไม่สำเร็จ: ' + err.message);
                }
              }} className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="พิมพ์ชื่อหมวดหมู่ใหม่ เช่น อาคารพาณิชย์, ตกแต่งภายใน..."
                  className="flex-1 px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4" /> เพิ่มหมวดหมู่
                </button>
              </form>

              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  หมวดหมู่ทั้งหมดในระบบ ({categories.length} หมวด)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs border border-slate-200 dark:border-slate-700"
                    >
                      <Tag className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="font-medium">{cat}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (window.confirm(`คุณต้องการลบหมวดหมู่ "${cat}" ใช่หรือไม่?`)) {
                            const updated = await api.deleteCategory(cat);
                            setCategories(updated);
                            showFeedback('success', 'ลบหมวดหมู่เรียบร้อยแล้ว');
                            onRefreshData();
                          }
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB: AI AUTOCAD LIVE DRAWING STUDIO (PDF/Image -> CAD)
             ======================================================== */}
          {activeTab === 'cad_ai' && (
            <CadAiStudio showFeedback={showFeedback} />
          )}

          {/* ========================================================
              TAB: ECCENTRIC PILE CAP & STRAP BEAM CALCULATOR
             ======================================================== */}
          {activeTab === 'eccentric_pile' && (
            <EccentricPileCalculator showFeedback={showFeedback} />
          )}

          {/* ========================================================
              TAB: SITE LOGS (Fix image display & upload)
             ======================================================== */}
          {activeTab === 'sitelogs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">ระบบบันทึกตรวจงานก่อสร้าง (Daily Site Logs)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">ลงรูปภาพ วันที่ เวลา พิกัด GPS ขนาด และให้ผู้เข้าชมส่งข้อเสนอแนะ</p>
                </div>
                <button
                  onClick={() => {
                    setEditingSiteLog({
                      title: '',
                      category: 'งานโครงสร้าง',
                      workDate: new Date().toISOString().split('T')[0],
                      workTime: new Date().toTimeString().slice(0, 5),
                      locationName: 'ไซต์งานหลัก',
                      gpsLocation: '',
                      mapUrl: '',
                      dimensions: { width: '', length: '', thickness: '', unit: 'เมตร' },
                      workType: 'รอยร้าว',
                      description: '',
                      actionTaken: 'กำลังดำเนินการตรวจสอบและแก้ไข',
                      isPublic: true,
                      images: [],
                      feedbacks: []
                    });
                    setIsSiteLogEditorOpen(true);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4" /> เพิ่มบันทึกตรวจงาน
                </button>
              </div>

              {siteLogs.length === 0 ? (
                <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                  ยังไม่มีบันทึกตรวจงาน กดปุ่ม "เพิ่มบันทึกตรวจงาน" ด้านบน
                </div>
              ) : (
                <div className="space-y-4">
                  {siteLogs.map((log) => (
                    <div key={log.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">{log.title}</span>
                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-semibold">
                              {log.category}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              log.isPublic ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                            }`}>
                              {log.isPublic ? 'เผยแพร่สู่สาธารณะ' : 'ซ่อนไว้หลังบ้าน'}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                            <span>📅 {log.workDate} {log.workTime}</span>
                            <span>📍 {log.locationName}</span>
                            {log.gpsLocation && (
                              <a href={log.mapUrl || `https://www.google.com/maps?q=${log.gpsLocation}`} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline flex items-center gap-1">
                                <Navigation className="w-3 h-3" /> พิกัด {log.gpsLocation}
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingSiteLog({ ...log });
                              setIsSiteLogEditorOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="แก้ไข"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteSiteLog(log.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="ลบ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Site Photos with reliable src resolution */}
                      {log.images && log.images.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-1">
                          {log.images.map((img, i) => {
                            const src = getImgSrc(img);
                            if (!src) return null;
                            return (
                              <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer group">
                                <img
                                  src={src}
                                  alt=""
                                  onClick={() => setZoomPhotoUrl(src)}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                  <ZoomIn className="w-4 h-4 text-white" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Feedbacks */}
                      {log.feedbacks && log.feedbacks.length > 0 && (
                        <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800">
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            💬 ข้อเสนอแนะจากผู้ชม ({log.feedbacks.length} รายการ):
                          </div>
                          {log.feedbacks.map((fb, fbIdx) => (
                            <div key={fbIdx} className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-900 dark:text-white">{fb.authorName || 'ผู้เข้าชม'}</span>
                                  <span className="text-[10px] text-slate-400">{fb.createdAt?.split('T')[0]}</span>
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                    fb.decisionType === 'approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                                    fb.decisionType === 'fixing' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'bg-blue-100 text-blue-800'
                                  }`}>
                                    {fb.decisionType === 'approved' ? 'เรียบร้อย / ผ่าน' : fb.decisionType === 'fixing' ? 'ต้องแก้ไข' : 'ข้อเสนอแนะ'}
                                  </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-300 mt-1">{fb.comment}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRespondFeedback(log.id, fbIdx, fb.approved)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1 ${
                                  fb.approved
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-400'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-600 hover:text-white'
                                }`}
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                                <span>{fb.approved ? 'รับเรื่องแล้ว (แสดงบนเว็บ)' : 'กดรับเรื่อง'}</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              TAB: PRIVATE VAULT (PIN: 0966390496)
             ======================================================== */}
          {activeTab === 'vault' && (
            <div className="space-y-6 max-w-3xl">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-5 h-5 text-emerald-500" /> ห้องเก็บอีเมล & ข้อมูลส่วนตัว (Private Vault)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  พื้นที่ส่วนตัวป้องกันด้วยรหัสผ่าน PIN แยกต่างหาก (รหัสผ่านเข้าห้อง: <b>0966390496</b>)
                </p>
              </div>

              {!vaultUnlocked ? (
                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-center max-w-md mx-auto space-y-4 shadow-sm">
                  <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 mx-auto flex items-center justify-center">
                    <KeyRound className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-slate-900 dark:text-white">กรุณาใส่รหัส PIN เพื่อเข้าห้องส่วนตัว</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      (ใส่รหัสผ่านเพื่อปลดล็อกข้อมูลส่วนตัว)
                    </p>
                  </div>
                  <form onSubmit={handleUnlockVault} className="space-y-3">
                    <div className="relative">
                      <input
                        type={showVaultPin ? 'text' : 'password'}
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={15}
                        value={vaultPinInput}
                        onChange={(e) => setVaultPinInput(e.target.value)}
                        placeholder="ใส่รหัส PIN เข้าห้อง"
                        className="w-full px-4 py-3 pr-11 text-center text-lg tracking-widest rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowVaultPin(!showVaultPin)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        title={showVaultPin ? 'ซ่อนรหัส PIN' : 'แสดงตัวเลขที่พิมพ์ (เช็กภาษาแป้นพิมพ์)'}
                      >
                        {showVaultPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {vaultPinError && (
                      <div className="space-y-2">
                        <p className="text-xs text-rose-500 font-medium">{vaultPinError}</p>
                        {vaultSessionExpired && onForceRelogin && (
                          <button
                            type="button"
                            onClick={onForceRelogin}
                            className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
                          >
                            🔄 ออกจากระบบและเข้าสู่ระบบแอดมินใหม่
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-md transition-colors"
                    >
                      ปลดล็อกห้องส่วนตัว
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800/40">
                    <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>ปลดล็อกห้องเก็บข้อมูลส่วนตัวแล้ว</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsChangePinOpen(!isChangePinOpen)}
                        className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border rounded-xl hover:bg-slate-50 font-medium"
                      >
                        เปลี่ยนรหัส PIN
                      </button>
                      <button
                        onClick={() => setVaultUnlocked(false)}
                        className="px-3 py-1.5 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200 dark:border-rose-900 rounded-xl hover:bg-rose-100 font-medium"
                      >
                        ล็อกห้อง
                      </button>
                    </div>
                  </div>

                  {isChangePinOpen && (
                    <form onSubmit={handleChangePin} className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">ตั้งรหัส PIN ใหม่</h4>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          value={newPinValue}
                          onChange={(e) => setNewPinValue(e.target.value)}
                          placeholder="ใส่รหัส PIN ใหม่ (อย่างน้อย 4 หลัก)"
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl"
                        >
                          บันทึก PIN ใหม่
                        </button>
                      </div>
                    </form>
                  )}

                  <form onSubmit={handleAddVaultItem} className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">เพิ่มรายการอีเมล / บัญชีใหม่</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={newVaultItem.label}
                        onChange={(e) => setNewVaultItem({ ...newVaultItem, label: e.target.value })}
                        placeholder="ชื่อบัญชี (เช่น Gmail งานนอก)"
                        className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                      <input
                        type="text"
                        required
                        value={newVaultItem.emailOrId}
                        onChange={(e) => setNewVaultItem({ ...newVaultItem, emailOrId: e.target.value })}
                        placeholder="อีเมล หรือ Username"
                        className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                      <input
                        type="text"
                        value={newVaultItem.note}
                        onChange={(e) => setNewVaultItem({ ...newVaultItem, note: e.target.value })}
                        placeholder="หมายเหตุ / วัตถุประสงค์"
                        className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> บันทึกรายการ
                    </button>
                  </form>

                  <div className="space-y-2">
                    {vaultItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shadow-sm"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white">{item.label || 'ไม่มีชื่อกำกับ'}</span>
                            {item.note && (
                              <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                                {item.note}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 truncate select-all">
                            {item.emailOrId}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.emailOrId, item.id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-1 transition-colors"
                          >
                            {copyFeedback === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copyFeedback === item.id ? 'คัดลอกแล้ว!' : 'คัดลอก'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVaultItem(item.id)}
                            className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="ลบ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              TAB: MESSAGES
             ======================================================== */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-emerald-500" />
                    <span>กล่องข้อความจ้างงาน & รูปภาพแนบ</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ข้อความและรูปถ่ายหน้างานที่ลูกค้าส่งผ่านแบบฟอร์ม
                  </p>
                </div>
                {unreadMessagesCount > 0 && (
                  <span className="px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-bold animate-pulse">
                    {unreadMessagesCount} ข้อความใหม่
                  </span>
                )}
              </div>

              {messages.length === 0 ? (
                <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                  ยังไม่มีข้อความจ้างงานใหม่
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => (
                    <div key={msg.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">{msg.name}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              msg.status === 'unread' 
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300' 
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}>
                              {msg.status === 'unread' ? '🔔 ข้อความใหม่ / ยังไม่ได้ติดต่อ' : 'ติดต่อแล้ว'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-4">
                            {msg.phone && <span>เบอร์โทร: <b className="text-slate-800 dark:text-slate-200">{msg.phone}</b></span>}
                            {msg.lineId && <span>LINE: <b className="text-slate-800 dark:text-slate-200">{msg.lineId}</b></span>}
                            {msg.email && <span>อีเมล: <b>{msg.email}</b></span>}
                            <span>ประเภท: <b>{msg.projectType}</b></span>
                            {msg.budget && <span>งบประมาณ: <b>{msg.budget}</b></span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedMessage(msg)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow"
                          >
                            <Eye className="w-3.5 h-3.5" /> เปิดดูรายละเอียด
                          </button>
                          <button
                            onClick={async () => {
                              const next = msg.status === 'unread' ? 'read' : 'unread';
                              await api.updateMessageStatus(msg.id, next);
                              setMessages(messages.map(m => m.id === msg.id ? { ...m, status: next } : m));
                            }}
                            className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                          >
                            {msg.status === 'unread' ? 'ทำเครื่องหมายว่าติดต่อแล้ว' : 'ตั้งเป็นยังไม่ติดต่อ'}
                          </button>
                          <button
                            onClick={async () => {
                              if (window.confirm('คุณต้องการลบข้อความนี้ใช่หรือไม่?')) {
                                await api.deleteMessage(msg.id);
                                setMessages(messages.filter(m => m.id !== msg.id));
                                showFeedback('success', 'ลบข้อความเรียบร้อย');
                              }
                            }}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-xl"
                            title="ลบ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-300 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl line-clamp-2">
                        {msg.message || 'ไม่มีรายละเอียดเพิ่มเติม'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              TAB: SETTINGS & FULL PROFILE
             ======================================================== */}
          {activeTab === 'settings' && profile && (
            <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">การตั้งค่าโปรไฟล์ & ปรับแต่งหน้าเว็บ</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  แก้ไขข้อมูลส่วนตัว เบอร์โทร LINE อีเมล รูปโปรไฟล์ ภาพปก และข้อความส่วนต่างๆ ของเว็บไซต์
                </p>
              </div>

              {/* Profile Details */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-emerald-500" /> ข้อมูลโปรไฟล์ส่วนตัว (Profile Information)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">ชื่อ-นามสกุล</label>
                    <input
                      type="text"
                      value={profile.name || ''}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      placeholder="ยุทธการ คำกลอน"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">ตำแหน่ง / สโลแกน</label>
                    <input
                      type="text"
                      value={profile.title || ''}
                      onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                      placeholder="เขียนแบบบ้าน 3D SketchUp • ถอดแบบก่อสร้าง AutoCAD"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">คำอธิบายตัวเอง (Bio)</label>
                  <textarea
                    rows={3}
                    value={profile.bio || ''}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">เบอร์โทรศัพท์หลัก</label>
                    <input
                      type="text"
                      value={profile.phone || ''}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      placeholder="064-303-2859"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">เบอร์โทรศัพท์สำรอง</label>
                    <input
                      type="text"
                      value={profile.altPhone || ''}
                      onChange={(e) => setProfile({ ...profile, altPhone: e.target.value })}
                      placeholder="096-203-3005"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">อีเมล</label>
                    <input
                      type="email"
                      value={profile.email || ''}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">LINE ID</label>
                    <input
                      type="text"
                      value={profile.lineId || ''}
                      onChange={(e) => setProfile({ ...profile, lineId: e.target.value })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Photos & Cover uploads */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  รูปภาพโปรไฟล์และภาพปก (Avatar & Cover Image)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Profile Avatar */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-3">
                    <label className="block text-xs font-semibold">รูปโปรไฟล์ (Avatar)</label>
                    <div className="flex items-center gap-3">
                      <img src={getImgSrc(profile.avatar)} alt="Profile" className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow" />
                      <div className="flex flex-col gap-1.5">
                        <label className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-xl cursor-pointer font-medium text-center shadow-sm">
                          ลงรูปใหม่ / เปลี่ยนรูป
                          <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                        </label>
                        {profile.avatar && (
                          <button
                            type="button"
                            onClick={() => setProfile({ ...profile, avatar: '' })}
                            className="px-3 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200 rounded-xl text-xs hover:bg-rose-100 font-medium"
                          >
                            ลบรูปโปรไฟล์
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Cover Banner */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-3">
                    <label className="block text-xs font-semibold">ภาพปกหน้าแรก (Cover Banner)</label>
                    <div className="space-y-2">
                      <img src={getImgSrc(profile.cover || profile.coverImage)} alt="Cover" className="w-full h-16 rounded-xl object-cover border border-slate-300 dark:border-slate-700" />
                      <div className="flex items-center gap-2">
                        <label className="flex-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-xl cursor-pointer font-medium text-center shadow-sm">
                          ลงภาพปกใหม่ / เปลี่ยน
                          <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
                        </label>
                        {(profile.cover || profile.coverImage) && (
                          <button
                            type="button"
                            onClick={() => setProfile({ ...profile, cover: '', coverImage: '' })}
                            className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200 rounded-xl text-xs hover:bg-rose-100 font-medium"
                          >
                            ลบภาพปก
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Work Status Badge Settings */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  สถานะการจ้างงาน / กำลังดำเนินงาน (Work Status Badge)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">ระดับสถานะ</label>
                    <select
                      value={profile.workStatus?.status || 'available'}
                      onChange={(e) => setProfile({
                        ...profile,
                        workStatus: { ...(profile.workStatus || {}), status: e.target.value }
                      })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="available">พร้อมรับงานทันที (สีเขียว)</option>
                      <option value="in_progress">กำลังดำเนินงาน / คิวงานแน่น (สีน้ำเงิน)</option>
                      <option value="busy">งดรับงานชั่วคราว (สีส้ม)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">ข้อความแสดงบนป้าย</label>
                    <input
                      type="text"
                      value={profile.workStatus?.text || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        workStatus: { ...(profile.workStatus || {}), text: e.target.value }
                      })}
                      placeholder="เช่น พร้อมรับงานออกแบบ & เขียนแบบ"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Website Texts */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  ปรับแต่งข้อความส่วนติดต่อและแบบฟอร์ม
                </h4>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    ข้อความป้ายหัวข้อส่วนติดต่อ
                  </label>
                  <input
                    type="text"
                    value={profile.contactBadgeText || ''}
                    onChange={(e) => setProfile({ ...profile, contactBadgeText: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    หัวข้อหลักส่วนติดต่อ
                  </label>
                  <input
                    type="text"
                    value={profile.contactTitle || ''}
                    onChange={(e) => setProfile({ ...profile, contactTitle: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    คำอธิบายแบบฟอร์มส่งรายละเอียดจ้างงาน
                  </label>
                  <textarea
                    rows={2}
                    value={profile.hireFormDesc || ''}
                    onChange={(e) => setProfile({ ...profile, hireFormDesc: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-lg transition-all flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" /> บันทึกการเปลี่ยนแปลงทั้งหมด
                </button>
              </div>
            </form>
          )}

          {/* ========================================================
              TAB: SYSTEM STATUS
             ======================================================== */}
          {activeTab === 'system' && (
            <div className="max-w-3xl space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">สถานะระบบ & ฐานข้อมูล MongoDB Atlas</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ระบบออกแบบให้ทำงานออนไลน์ 24 ชั่วโมง รันต่อเนื่องได้ฟรี 10–20 ปี
                </p>
              </div>

              {systemStatus && (
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">สถานะเซิร์ฟเวอร์</span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      {systemStatus.database?.status || 'Online'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Database Type</span>
                      <span className="font-bold text-slate-800 dark:text-white">{systemStatus.database?.type || 'MongoDB Cloud'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Database Name</span>
                      <span className="font-bold text-slate-800 dark:text-white">{systemStatus.database?.name || 'yutthakan_portfolio'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">จำนวนผลงานในระบบ</span>
                      <span className="font-bold text-slate-800 dark:text-white">{systemStatus.database?.counts?.projects || projects.length} รายการ</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">จำนวนข้อความจ้างงาน</span>
                      <span className="font-bold text-slate-800 dark:text-white">{systemStatus.database?.counts?.messages || messages.length} ข้อความ</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>

      {/* ========================================================
          MODAL: REBAR ADD/EDIT (With 5 Material Categories & Offcut Reuse)
         ======================================================== */}
      {isRebarEditorOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/40">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Boxes className="w-4 h-4 text-emerald-500" />
                <span>{editingRebarItem ? 'แก้ไขรายการวัสดุโครงสร้าง' : 'เพิ่มรายการถอดวัสดุโครงสร้าง (BBS & Steel Takeoff)'}</span>
              </h3>
              <button 
                type="button" 
                onClick={() => setIsRebarEditorOpen(false)} 
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Top Category Tabs (9 หมวดงานหลัก) */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 p-2 bg-slate-100/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 gap-1 text-center">
              {[
                { id: 'rebar', icon: '🔩', title: 'เหล็กเส้น', sub: 'มอก. RB/DB' },
                { id: 'concrete', icon: '🧱', title: 'ปูนคอนกรีต', sub: 'คิดปริมาณคิว' },
                { id: 'wall_finish', icon: '🎨', title: 'ก่อ-ฉาบ-ทาสี', sub: 'ผนัง/ปูน/สี' },
                { id: 'ceiling', icon: '🏠', title: 'ฝ้าเพดาน', sub: 'ฉาบเรียบ/ทีบาร์' },
                { id: 'area_sqm', icon: '📐', title: 'คิดเป็น ตร.ม.', sub: 'ผนัง/ฝ้า/สี' },
                { id: 'beam', icon: '🏗️', title: 'เหล็กบีม', sub: 'H/I/WF' },
                { id: 'plate', icon: '⬛', title: 'เหล็กเพลท', sub: 'Plate+J-Bolt' },
                { id: 'box_c_pipe', icon: '📦', title: 'กล่อง/C/ท่อ', sub: 'เหล็กรูปพรรณ' },
                { id: 'pvc', icon: '💧', title: 'ท่อ PVC', sub: 'ท่อ & ข้อต่อ' }
              ].map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    let defaultType = 'DB20';
                    let defaultStdLen = 12;
                    let defaultSub = 'H-Beam';
                    if (cat.id === 'concrete') {
                      defaultType = '240 ksc';
                      defaultStdLen = 0;
                    } else if (cat.id === 'wall_finish') {
                      defaultType = 'อิฐมวลเบา 7.5 ซม. + ฉาบ2ด้าน + สี2ด้าน';
                      defaultStdLen = 0;
                    } else if (cat.id === 'ceiling') {
                      defaultType = 'ฝ้าฉาบเรียบ 9มม. + ทาสี';
                      defaultStdLen = 0;
                    } else if (cat.id === 'area_sqm') {
                      defaultType = 'ผนัง (ตร.ม.)';
                      defaultStdLen = 0;
                    } else if (cat.id === 'beam') { 
                      defaultType = 'H 100x50x5x7 mm.'; 
                      defaultStdLen = 6; 
                      defaultSub = 'H-Beam';
                    } else if (cat.id === 'plate') { 
                      defaultType = 'เพลท 300x300x6mm'; 
                      defaultStdLen = 0;
                    } else if (cat.id === 'box_c_pipe') { 
                      const firstShs = BOX_STANDARDS.find(b => b.subType === 'SHS') || BOX_STANDARDS[0];
                      defaultType = firstShs?.label || firstShs?.size || 'SHS 50x50x2.3 mm.'; 
                      defaultStdLen = 6; 
                      defaultSub = 'SHS';
                    } else if (cat.id === 'pvc') { 
                      const defPvc = PVC_85_STANDARDS[5] || PVC_85_STANDARDS[0];
                      defaultType = defPvc?.label || defPvc?.size || 'ท่อPVC 2" (OD 60mm. หนา 2.9mm.) คลาส 8.5'; 
                      defaultStdLen = 4; 
                      defaultSub = 'pipe_85';
                    }
                    setRebarForm({
                      ...rebarForm,
                      // เมื่อสลับหมวดตอนสร้างใหม่ -> แยกชื่อกลุ่ม/เบอร์ NO ตามหมวดวัสดุนั้นอัตโนมัติ (ไม่ดึง NO ของเหล็กไปปนฝ้า!)
                      ...(!editingRebarItem ? { group: getDefaultGroupForCategory(cat.id) } : {}),
                      materialCategory: cat.id,
                      rebarType: defaultType,
                      standardLength: defaultStdLen,
                      subCategory: defaultSub,
                      isReusedOffcut: false,
                      reusedOffcutId: '',
                      reusedOffcutIds: [],
                      customType: false
                    });
                  }}
                  className={`py-2 px-1 rounded-xl text-xs font-bold transition-all ${
                    (rebarForm.materialCategory || 'rebar') === cat.id
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="text-sm">{cat.icon}</div>
                  <div className="leading-tight">{cat.title}</div>
                  <div className="text-[9px] font-normal opacity-70 hidden sm:block">{cat.sub}</div>
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveRebar} className="p-5 overflow-y-auto space-y-4 text-xs">
              
              {/* กลุ่ม/หมวดงาน (Common Field) พร้อมระบบเบอร์ NO */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    🏗️ กลุ่ม / หมวดงาน (เช่น ฐานราก F1, งานเสา, งานคาน, งานโครงหลังคาเหล็ก)
                  </label>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                    ล็อคเบอร์ NO สำหรับ AutoCAD
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {[
                    { no: 'NO.1', name: 'ฐานราก F1' },
                    { no: 'NO.2', name: 'งานเสา' },
                    { no: 'NO.3', name: 'งานคาน' },
                    { no: 'NO.4', name: 'งานพื้น' },
                    { no: 'NO.5', name: 'งานโครงสร้างเหล็ก' },
                    { no: 'NO.6', name: 'งานสุขาภิบาล/ท่อ' },
                    { no: 'NO.7', name: 'งานผนังก่อ-ฉาบ-ทาสี' },
                    { no: 'NO.8', name: 'งานฝ้าเพดาน' },
                    { no: 'NO.9', name: 'งานคิดเป็น ตร.ม.' }
                  ].map(item => {
                    const fullText = `${item.name} ${item.no}`;
                    const isSelected = rebarForm.group === fullText || rebarForm.group === item.name;
                    return (
                      <button
                        key={item.no}
                        type="button"
                        onClick={() => setRebarForm({ ...rebarForm, group: fullText })}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium border flex items-center gap-1 transition-all ${
                          isSelected 
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-500 font-bold dark:bg-emerald-950 dark:text-emerald-300 shadow-sm' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        <span className="px-1 py-0.2 bg-emerald-600 text-white rounded text-[9px] font-mono font-bold">{item.no}</span>
                        <span>{item.name}</span>
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  required
                  value={rebarForm.group || ''}
                  onChange={(e) => setRebarForm({ ...rebarForm, group: e.target.value })}
                  placeholder="พิมพ์ชื่อกลุ่ม/หมวดงานใหม่ หรือเลือกจากด้านบน (เช่น ฐานราก F1 NO.1)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                />
                {/* ใต้ข้างล่าง: ล็อคเบอร์ NO หมวดงานแบบแยกหมวดวัสดุอัตโนมัติ (ข้อ 4!) */}
                {(() => {
                  const curNoCode = extractNoCode(rebarForm.group);
                  const autoMatchedGroup = curNoCode ? categoryNoGroupMap.get(curNoCode) : null;
                  const savedNoEntries = Array.from(categoryNoGroupMap.entries());
                  const catDisplayName = CATEGORY_DISPLAY_NAMES[activeFormCategory] || activeFormCategory;
                  return (
                    <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px] flex items-center gap-1">
                          🏷️ ล็อคเบอร์ NO หมวด ({catDisplayName}):
                        </span>
                        <input
                          type="text"
                          value={curNoCode}
                          onChange={(e) => applyNoCodeToFormGroup(e.target.value)}
                          placeholder="พิมพ์เบอร์ เช่น 99 หรือ NO.99"
                          className="px-2.5 py-1 w-48 rounded-lg border border-emerald-400 dark:border-emerald-600 bg-white dark:bg-slate-900 font-mono font-bold text-emerald-700 dark:text-emerald-300 text-xs focus:ring-2 focus:ring-emerald-500/20 outline-none shadow-sm"
                        />
                        {autoMatchedGroup ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold border border-emerald-300 dark:border-emerald-700">
                            🔒 ดึงชื่ออัตโนมัติในหมวด{catDisplayName}: {autoMatchedGroup}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            (พิมพ์เบอร์ที่มีอยู่แล้วในหมวด{catDisplayName} ระบบจะล็อคชื่อหมวดให้อัตโนมัติ แยกอิสระจากหมวดอื่น)
                          </span>
                        )}
                      </div>

                      {/* ปุ่มด่วนเบอร์ NO ที่มีอยู่จริงแล้วในหมวดวัสดุนี้ */}
                      {savedNoEntries.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[10px]">
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[10px]">
                            🔒 เบอร์ NO ที่มีในหมวด{catDisplayName}:
                          </span>
                          {savedNoEntries.map(([noCode, fullGrp]) => {
                            const isExactMatch = curNoCode === noCode;
                            return (
                              <button
                                key={noCode}
                                type="button"
                                onClick={() => setRebarForm({ ...rebarForm, group: fullGrp })}
                                className={`px-2 py-0.5 rounded font-bold text-[10px] border transition-colors ${
                                  isExactMatch
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100'
                                }`}
                                title={`คลิกเพื่อล็อคชื่อหมวด "${fullGrp}"`}
                              >
                                <span className="font-mono">{noCode}</span> • {fullGrp.replace(/(?:^|\s)NO\.?\s*[A-Za-z0-9_-]+\s*$/i, '').trim() || fullGrp}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[10px]">
                        <span className="text-slate-400 text-[10px]">ปุ่มด่วน:</span>
                        {['NO.1', 'NO.2', 'NO.3', 'NO.4', 'NO.5', 'NO.6', 'NO.7', 'NO.8', 'NO.9', 'NO.10'].map((no) => {
                          const isSelected = curNoCode === no;
                          return (
                            <button
                              key={no}
                              type="button"
                              onClick={() => applyNoCodeToFormGroup(no)}
                              className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] border transition-colors ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                              }`}
                            >
                              {no}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* ชื่อส่วนโครงสร้าง (Common Field) พร้อมระบบเบอร์ NO */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    📌 ชื่อส่วนโครงสร้าง (เช่น เสา C1, คาน B2, เสา C1 ช่วงล่าง, เพลทหัวเสา P1, แปหลังคา Purlin)
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {(rebarForm.materialCategory === 'wall_finish'
                    ? [
                        'ผนัง W1 ภายนอก',
                        'ผนัง W2 ภายใน',
                        'ผนังห้องน้ำ',
                        'ผนังห้องครัว',
                        'ผนังกั้นห้องนอน',
                        'ผนังโถงบันได',
                        'ผนังรั้วรอบโครงการ',
                        'ผนังบ่อ/ห้องเครื่อง'
                      ]
                    : rebarForm.materialCategory === 'ceiling'
                      ? [
                          'ฝ้าห้องนั่งเล่น',
                          'ฝ้าห้องนอน 1',
                          'ฝ้าห้องนอน 2',
                          'ฝ้าห้องน้ำ',
                          'ฝ้าห้องครัว',
                          'ฝ้าโถงทางเดิน',
                          'ฝ้าชายคารอบบ้าน',
                          'ฝ้าสำนักงาน'
                        ]
                      : rebarForm.materialCategory === 'area_sqm'
                        ? [
                            'ผนังภายใน (ตร.ม.)',
                            'ผนังภายนอก (ตร.ม.)',
                            'ฝ้าเพดานชั้น 1 (ตร.ม.)',
                            'ทาสีภายใน (ตร.ม.)',
                            'ทาสีภายนอก (ตร.ม.)',
                            'ปูกระเบื้องพื้น (ตร.ม.)'
                          ]
                        : [
                            'เสา C1',
                            'เสา C1 ช่วงล่าง',
                            'เสา C2',
                            'คาน B1',
                            'คาน B2',
                            'ฐานราก F1',
                            'เหล็กเสริมเสา',
                            'เพลทหัวเสา P1',
                            'แปหลังคา C1',
                            'พื้นคอนกรีต S1'
                          ]
                  ).map(name => {
                    const isSelected = rebarForm.label === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setRebarForm({ ...rebarForm, label: name })}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                          isSelected 
                            ? 'bg-indigo-600 text-white border-indigo-600 font-bold shadow-sm' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-700 hover:border-indigo-300 hover:text-indigo-600'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  required
                  value={rebarForm.label || ''}
                  onChange={(e) => setRebarForm({ ...rebarForm, label: e.target.value })}
                  placeholder="พิมพ์ชื่อส่วนโครงสร้างใหม่ เช่น เสา C1, คาน B2 หรือ ตอม่อ F1"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-sm"
                />
              </div>

              {/* ========================================================
                  หมวด 1: เหล็กเส้นเสริมคอนกรีต (มอก. RB/DB)
                 ======================================================== */}
              {(rebarForm.materialCategory === 'rebar' || !rebarForm.materialCategory) && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        📐 ขนาดเหล็กเส้น (มอก. 24-2559 / 20-2559)
                      </label>
                      <select
                        value={rebarForm.rebarType}
                        onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value, reusedOffcutId: '', reusedOffcutIds: [], isReusedOffcut: false })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200"
                      >
                        <optgroup label="เหล็กกล้าข้ออ้อย (Deformed Bar - DB)">
                          {REBAR_STANDARDS.filter(r => (r.size || '').startsWith('DB')).map(r => (
                            <option key={r.size} value={r.size}>{r.size} ({r.weight} กก./ม.)</option>
                          ))}
                        </optgroup>
                        <optgroup label="เหล็กเส้นกลม (Round Bar - RB)">
                          {REBAR_STANDARDS.filter(r => (r.size || '').startsWith('RB')).map(r => (
                            <option key={r.size} value={r.size}>{r.size} ({r.weight} กก./ม.)</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        📏 {rebarForm.isReusedOffcut
                          ? 'ความยาวมาตรฐานสำหรับส่วนเกินสต็อกเศษ'
                          : 'ความยาวมาตรฐานที่นำมาตัด'}
                      </label>
                      <select
                        value={rebarForm.standardLength}
                        onChange={(e) => setRebarForm({ ...rebarForm, standardLength: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                      >
                        <option value={10}>10.00 เมตร (สเปกมาตรฐาน 10m)</option>
                        <option value={12}>12.00 เมตร (สเปกมาตรฐาน 12m)</option>
                      </select>
                    </div>
                  </div>

                  {/* ดึงเศษเหล็กในสต็อกมาใช้แทนเส้นใหม่ (รองรับดึงสะสมหลายรายการพร้อมกัน Multi-Offcut Stacking!) */}
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/40 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rebarForm.isReusedOffcut}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            const firstOff = allAvailableOffcutsForType[0] || null;
                            setRebarForm({
                              ...rebarForm,
                              isReusedOffcut: checked,
                              reusedOffcutId: checked && firstOff ? firstOff.id : '',
                              reusedOffcutIds: checked && firstOff ? [firstOff.id] : [],
                              cutLength: checked && firstOff && Number(rebarForm.cutLength) > Number(firstOff.length)
                                ? Number(firstOff.length)
                                : rebarForm.cutLength
                            });
                          }}
                          className="rounded text-amber-600 w-4 h-4"
                        />
                        <span className="font-bold text-amber-900 dark:text-amber-300 text-xs">
                          ♻️ ดึงเศษเหล็กในสต็อกมาใช้แทนเส้นใหม่ (เลือกสะสมได้หลายรายการ)
                        </span>
                      </label>
                      {rebarForm.isReusedOffcut && selectedOffcuts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setRebarForm({ ...rebarForm, isReusedOffcut: false, reusedOffcutId: '', reusedOffcutIds: [] })}
                          className="text-[10px] font-bold text-rose-600 hover:underline"
                        >
                          ล้างเศษที่เลือกทั้งหมด
                        </button>
                      )}
                    </div>

                    {rebarForm.isReusedOffcut && (
                      <div className="space-y-2">
                        {allAvailableOffcutsForType.length === 0 ? (
                          <p className="text-[11px] text-rose-500 font-medium">
                            ไม่มีเศษเหล็ก {rebarForm.rebarType} คงเหลือในสต็อกที่พร้อมใช้งาน
                          </p>
                        ) : (
                          <>
                            {/* รายการเศษที่เลือกไว้แล้ว (Multi-Offcut Queue) */}
                            {selectedOffcuts.length > 0 && (
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between">
                                  <span>เศษที่เลือกใช้แล้ว ({selectedOffcuts.length} รายการ):</span>
                                  <span className="text-emerald-700 dark:text-emerald-400">
                                    รวมได้ {currentCalc.offcutPiecesUsed || 0} / {rebarForm.quantity} ชิ้น
                                  </span>
                                </div>
                                {selectedOffcuts.map((off, idx) => {
                                  const alloc = (currentCalc.offcutAllocations || []).find(a => a.offcutId === off.id);
                                  const availQty = Number(off.quantity ?? 0);
                                  return (
                                    <div
                                      key={off.id}
                                      className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 text-[11px]"
                                    >
                                      <div className="min-w-0">
                                        <div className="font-bold text-amber-900 dark:text-amber-200 truncate">
                                          #{idx + 1} ยาว {off.length} ม. ({availQty} ท่อน) — {off.sourceLabel}
                                        </div>
                                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                          {alloc && alloc.barsConsumed > 0 ? (
                                            <>
                                              ใช้จริง <b className="text-emerald-600 dark:text-emerald-400">{alloc.barsConsumed}/{availQty} ท่อน</b>
                                              {alloc.piecesPerOffcutBar > 1 ? ` (ตัดได้ ${alloc.piecesPerOffcutBar} ชิ้น/ท่อน)` : ''}
                                              {' → ได้ชิ้นงาน '}
                                              <b className="text-emerald-600 dark:text-emerald-400">{alloc.piecesProduced} ชิ้น</b>
                                            </>
                                          ) : (
                                            <span className="text-amber-600">ครบจำนวนที่ต้องการจากรายการก่อนหน้าแล้ว (ใช้ 0 ท่อน)</span>
                                          )}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveOffcutFromStack(off.id)}
                                        className="shrink-0 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-[10px] font-bold"
                                        title="นำเศษรายการนี้ออก"
                                      >
                                        ✕ เอาออก
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Dropdown เพิ่มเศษรายการอื่นจากสต็อก */}
                            {remainingAllOffcutsForDropdown.length > 0 && (
                              <div className="space-y-1">
                                <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                                  {selectedOffcuts.length > 0
                                    ? `+ เลือกดึงเศษ ${rebarForm.rebarType} เพิ่มอีก (เหลืออีก ${remainingAllOffcutsForDropdown.length} รายการ):`
                                    : `เลือกเศษเหล็ก ${rebarForm.rebarType} ในสต็อก (${remainingAllOffcutsForDropdown.length} รายการคงเหลือ):`}
                                </label>
                                <select
                                  value=""
                                  onChange={(e) => {
                                    const off = remainingAllOffcutsForDropdown.find(o => o.id === e.target.value);
                                    if (off) handleAddOffcutToStack(off);
                                  }}
                                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 font-semibold text-amber-800 dark:text-amber-200 text-xs"
                                >
                                  <option value="">-- กดเพื่อเพิ่มเศษ {rebarForm.rebarType} จากสต็อก --</option>
                                  {remainingAllOffcutsForDropdown.map(o => (
                                    <option key={o.id} value={o.id}>
                                      + เศษ {o.rebarType || o.barType} ยาว {o.length} ม. ({Number(o.quantity ?? 0)} ท่อน) จาก {o.sourceLabel}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 1.5: ปูนคอนกรีต (Concrete Takeoff)
                 ======================================================== */}
              {rebarForm.materialCategory === 'concrete' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 dark:text-amber-300 text-xs flex items-center gap-1.5">
                      🧱 หมวดงานปูนคอนกรีตผสมเสร็จ (คิดปริมาณคิว m³)
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rebarForm.customType}
                        onChange={(e) => setRebarForm({ ...rebarForm, customType: e.target.checked })}
                        className="rounded text-amber-600 w-3.5 h-3.5"
                      />
                      <span>พิมพ์สเปกเอง</span>
                    </label>
                  </div>

                  {/* กำลังอัดคอนกรีต */}
                  <div>
                    <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      กำลังอัดคอนกรีต (Compressive Strength)
                    </label>
                    {!rebarForm.customType ? (
                      <select
                        value={rebarForm.concreteStrength || '240 ksc'}
                        onChange={(e) => setRebarForm({ ...rebarForm, concreteStrength: e.target.value, rebarType: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-bold text-amber-900 dark:text-amber-200 text-xs"
                      >
                        {CONCRETE_STRENGTHS.map((cs) => (
                          <option key={cs.value} value={cs.value}>
                            {cs.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={rebarForm.concreteStrength || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, concreteStrength: e.target.value, rebarType: e.target.value })}
                        placeholder="เช่น 280 ksc (Cylinder) ปูนทนซัลเฟต"
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-semibold"
                      />
                    )}
                  </div>

                  {/* มิติชิ้นส่วน: กว้าง x ยาว x หนา/ลึก (เมตร) */}
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        กว้าง (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={rebarForm.concreteWidth || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, concreteWidth: Number(e.target.value) })}
                        placeholder="0.50"
                        className="w-full px-2.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-semibold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ยาว (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={rebarForm.concreteLength || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, concreteLength: Number(e.target.value) })}
                        placeholder="4.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-semibold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ลึก/หนา/สูง (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={rebarForm.concreteDepth || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, concreteDepth: Number(e.target.value) })}
                        placeholder="0.50"
                        className="w-full px-2.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-semibold text-center"
                      />
                    </div>
                  </div>

                  {/* จำนวนชิ้น/จุด และ เผื่อเท % */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        จำนวนชิ้นส่วน (จุด / ฐาน / ต้น)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={rebarForm.quantity || 1}
                        onChange={(e) => setRebarForm({ ...rebarForm, quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        เผื่อเท / Slump Loss (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="20"
                        value={rebarForm.concreteWastePercent !== undefined ? rebarForm.concreteWastePercent : 5}
                        onChange={(e) => setRebarForm({ ...rebarForm, concreteWastePercent: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 1.8: ผนังก่ออิฐ - งานฉาบปูน - งานทาสี (Wall Masonry / Plaster / Paint)
                 ======================================================== */}
              {rebarForm.materialCategory === 'wall_finish' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="font-bold text-rose-900 dark:text-rose-300 text-xs flex items-center gap-1.5">
                      🧱🎨 หมวดงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (คิดพื้นที่ ตร.ม. + จำนวนสั่งซื้อจริง)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                      พื้นที่สุทธิ: {currentCalc.netWallAreaSqm || 0} ตร.ม.
                    </span>
                  </div>

                  {/* มิติผนัง: ยาว x สูง x จำนวนแผง */}
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ความยาวผนัง (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        required
                        value={rebarForm.wallLength || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, wallLength: Number(e.target.value) })}
                        placeholder="4.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ความสูงผนัง (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        required
                        value={rebarForm.wallHeight || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, wallHeight: Number(e.target.value) })}
                        placeholder="3.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        จำนวนแผงเหมือนกัน
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={rebarForm.quantity || 1}
                        onChange={(e) => setRebarForm({ ...rebarForm, quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                        className="w-full px-2.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                  </div>

                  {/* รายการหักช่องเปิดประตู / หน้าต่าง กว้าง × สูง × จำนวน (ข้อ 2!) */}
                  {renderOpeningsEditor('🚪 หักช่องเปิดประตู / หน้าต่างผนัง (กว้าง × สูง × จำนวน)')}

                  {/* 1. การ์ดงานก่อผนัง */}
                  <div className={`p-3 rounded-xl border transition-all space-y-2 ${rebarForm.includeBrick ? 'bg-white dark:bg-slate-900 border-orange-300 dark:border-orange-700' : 'bg-slate-100/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 opacity-70'}`}>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="flex items-center gap-2 font-bold text-orange-800 dark:text-orange-300 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(rebarForm.includeBrick)}
                          onChange={(e) => setRebarForm({ ...rebarForm, includeBrick: e.target.checked })}
                          className="rounded text-orange-600 w-4 h-4"
                        />
                        <span>🧱 1. งานก่อผนัง (อิฐ + ปูนก่อ + ทรายหยาบ)</span>
                      </span>
                      {rebarForm.includeBrick && (
                        <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400">
                          {Number(currentCalc.brickQty || 0).toLocaleString()} {currentCalc.brickUnit || 'ก้อน'}
                        </span>
                      )}
                    </label>
                    {rebarForm.includeBrick && (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">ชนิดอิฐ / ผนัง</label>
                          <select
                            value={rebarForm.brickType || 'aac_7_5'}
                            onChange={(e) => {
                              const nextBrick = WALL_BRICK_TYPES.find(b => b.value === e.target.value);
                              const recPlaster = WALL_PLASTER_TYPES.find(p => p.value === nextBrick?.recommendedPlaster);
                              setRebarForm({
                                ...rebarForm,
                                brickType: e.target.value,
                                ...(recPlaster ? { plasterType: recPlaster.value, plasterThicknessCm: recPlaster.defaultThicknessCm } : {})
                              });
                            }}
                            className="w-full px-2.5 py-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50/30 dark:bg-slate-800 font-bold text-xs"
                          >
                            {WALL_BRICK_TYPES.map(b => (
                              <option key={b.value} value={b.value}>
                                {b.label} ({b.piecesPerSqm} {b.unit}/ตร.ม.)
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">เผื่อแตกหัก (%)</label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="25"
                            value={rebarForm.brickWastePercent ?? 5}
                            onChange={(e) => setRebarForm({ ...rebarForm, brickWastePercent: Math.max(0, Number(e.target.value)) })}
                            className="w-full px-2 py-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-white dark:bg-slate-800 font-bold text-center"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. การ์ดงานฉาบปูน */}
                  <div className={`p-3 rounded-xl border transition-all space-y-2 ${rebarForm.includePlaster ? 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700' : 'bg-slate-100/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 opacity-70'}`}>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(rebarForm.includePlaster)}
                          onChange={(e) => setRebarForm({ ...rebarForm, includePlaster: e.target.checked })}
                          className="rounded text-amber-600 w-4 h-4"
                        />
                        <span>🪣 2. งานฉาบปูน (เลือก 1 ด้าน หรือ 2 ด้าน)</span>
                      </span>
                      {rebarForm.includePlaster && (
                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          {currentCalc.plasterAreaSqm || 0} ตร.ม. • {currentCalc.plasterCementBags || 0} ถุง
                        </span>
                      )}
                    </label>
                    {rebarForm.includePlaster && (
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                        <div className="col-span-2 sm:col-span-3">
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">ชนิดปูนฉาบ</label>
                          <select
                            value={rebarForm.plasterType || 'plaster_aac'}
                            onChange={(e) => {
                              const sp = WALL_PLASTER_TYPES.find(p => p.value === e.target.value);
                              setRebarForm({
                                ...rebarForm,
                                plasterType: e.target.value,
                                plasterThicknessCm: sp ? sp.defaultThicknessCm : rebarForm.plasterThicknessCm
                              });
                            }}
                            className="w-full px-2.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/30 dark:bg-slate-800 font-bold text-xs"
                          >
                            {WALL_PLASTER_TYPES.map(p => (
                              <option key={p.value} value={p.value}>{p.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">จำนวนด้าน</label>
                          <select
                            value={rebarForm.plasterSides || 2}
                            onChange={(e) => setRebarForm({ ...rebarForm, plasterSides: Number(e.target.value) })}
                            className="w-full px-2 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-800 font-bold text-center"
                          >
                            <option value={2}>2 ด้าน</option>
                            <option value={1}>1 ด้าน</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">หนา (ซม.)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            max="5"
                            value={rebarForm.plasterThicknessCm ?? 1.0}
                            onChange={(e) => setRebarForm({ ...rebarForm, plasterThicknessCm: Math.max(0.1, Number(e.target.value)) })}
                            className="w-full px-2 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-800 font-bold text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">เผื่อ (%)</label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="25"
                            value={rebarForm.plasterWastePercent ?? 5}
                            onChange={(e) => setRebarForm({ ...rebarForm, plasterWastePercent: Math.max(0, Number(e.target.value)) })}
                            className="w-full px-2 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-800 font-bold text-center"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. การ์ดงานทาสี */}
                  <div className={`p-3 rounded-xl border transition-all space-y-2 ${rebarForm.includePaint ? 'bg-white dark:bg-slate-900 border-violet-300 dark:border-violet-700' : 'bg-slate-100/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 opacity-70'}`}>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="flex items-center gap-2 font-bold text-violet-800 dark:text-violet-300 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(rebarForm.includePaint)}
                          onChange={(e) => setRebarForm({ ...rebarForm, includePaint: e.target.checked })}
                          className="rounded text-violet-600 w-4 h-4"
                        />
                        <span>🎨 3. งานทาสี (รองพื้นปูนใหม่ + ทับหน้า)</span>
                      </span>
                      {rebarForm.includePaint && (
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          {currentCalc.paintAreaSqm || 0} ตร.ม. • {currentCalc.totalPaintGallons || 0} แกลลอน
                        </span>
                      )}
                    </label>
                    {rebarForm.includePaint && (
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                        <div className="col-span-2 sm:col-span-2">
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">ชนิดสี</label>
                          <select
                            value={rebarForm.paintType || 'acrylic_interior'}
                            onChange={(e) => setRebarForm({ ...rebarForm, paintType: e.target.value })}
                            className="w-full px-2.5 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/30 dark:bg-slate-800 font-bold text-xs"
                          >
                            {WALL_PAINT_TYPES.map(p => (
                              <option key={p.value} value={p.value}>{p.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">จำนวนด้าน</label>
                          <select
                            value={rebarForm.paintSides || 2}
                            onChange={(e) => setRebarForm({ ...rebarForm, paintSides: Number(e.target.value) })}
                            className="w-full px-2 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 font-bold text-center"
                          >
                            <option value={2}>2 ด้าน</option>
                            <option value={1}>1 ด้าน</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">รองพื้น (เที่ยว)</label>
                          <select
                            value={rebarForm.primerCoats ?? 1}
                            onChange={(e) => setRebarForm({ ...rebarForm, primerCoats: Number(e.target.value) })}
                            className="w-full px-2 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 font-bold text-center"
                          >
                            <option value={0}>0 (ไม่ทา)</option>
                            <option value={1}>1 เที่ยว</option>
                            <option value={2}>2 เที่ยว</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">ทับหน้า (เที่ยว)</label>
                          <select
                            value={rebarForm.topCoats ?? 2}
                            onChange={(e) => setRebarForm({ ...rebarForm, topCoats: Number(e.target.value) })}
                            className="w-full px-2 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 font-bold text-center"
                          >
                            <option value={1}>1 เที่ยว</option>
                            <option value={2}>2 เที่ยว</option>
                            <option value={3}>3 เที่ยว</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">เผื่อสี (%)</label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="25"
                            value={rebarForm.paintWastePercent ?? 5}
                            onChange={(e) => setRebarForm({ ...rebarForm, paintWastePercent: Math.max(0, Number(e.target.value)) })}
                            className="w-full px-2 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 font-bold text-center"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 1.9: งานฝ้าเพดาน (Ceiling Takeoff) — ข้อ 1!
                 ======================================================== */}
              {rebarForm.materialCategory === 'ceiling' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-900/50">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="font-bold text-teal-900 dark:text-teal-300 text-xs flex items-center gap-1.5">
                      🏠 หมวดงานฝ้าเพดาน (ฉาบเรียบ / ทีบาร์ / สมาร์ทบอร์ด / ระแนง)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                      พื้นที่ฝ้าสุทธิ: {currentCalc.netCeilingAreaSqm || 0} ตร.ม.
                    </span>
                  </div>

                  {/* ชนิดฝ้าเพดาน */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ชนิดฝ้าเพดาน (มาตรฐาน BOQ)
                      </label>
                      <select
                        value={rebarForm.ceilingType || 'gypsum_9mm_smooth'}
                        onChange={(e) => setRebarForm({ ...rebarForm, ceilingType: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 font-bold text-teal-900 dark:text-teal-200 text-xs"
                      >
                        {CEILING_TYPES.map(c => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        เผื่อตัดเศษ (%)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="25"
                        value={rebarForm.ceilingWastePercent ?? 5}
                        onChange={(e) => setRebarForm({ ...rebarForm, ceilingWastePercent: Math.max(0, Number(e.target.value)) })}
                        className="w-full px-2.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                  </div>

                  {/* มิติฝ้า: กว้าง × ยาว × จำนวนห้อง */}
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        กว้าง (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        required
                        value={rebarForm.ceilingWidth || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, ceilingWidth: Number(e.target.value) })}
                        placeholder="4.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ยาว (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        required
                        value={rebarForm.ceilingLength || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, ceilingLength: Number(e.target.value) })}
                        placeholder="4.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        จำนวนห้อง/ผืน
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={rebarForm.quantity || 1}
                        onChange={(e) => setRebarForm({ ...rebarForm, quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                        className="w-full px-2.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                  </div>

                  {/* หักช่องเปิดฝ้า เช่น ช่องเซอร์วิส โถงบันได */}
                  {renderOpeningsEditor('🕳️ หักช่องเปิดฝ้า / ช่องเซอร์วิส / โถงบันได (กว้าง × ยาว × จำนวน)')}

                  {/* ตัวเลือกทาสีฝ้าเพดาน */}
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="flex items-center gap-2 font-bold text-violet-800 dark:text-violet-300 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(rebarForm.includeCeilingPaint)}
                          onChange={(e) => setRebarForm({ ...rebarForm, includeCeilingPaint: e.target.checked })}
                          className="rounded text-violet-600 w-4 h-4"
                        />
                        <span>🎨 คิดปริมาณสีทาฝ้าเพดานด้วย (รองพื้น + ทับหน้า)</span>
                      </span>
                      {rebarForm.includeCeilingPaint && (
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          {currentCalc.ceilingTotalPaintGallons || 0} แกลลอน ({currentCalc.ceilingTotalPaintBuckets || 0} ถัง)
                        </span>
                      )}
                    </label>
                    {rebarForm.includeCeilingPaint && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">สีรองพื้น (เที่ยว)</label>
                          <select
                            value={rebarForm.ceilingPrimerCoats ?? 1}
                            onChange={(e) => setRebarForm({ ...rebarForm, ceilingPrimerCoats: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 font-bold text-center"
                          >
                            <option value={0}>0 (ไม่ทา)</option>
                            <option value={1}>1 เที่ยว</option>
                            <option value={2}>2 เที่ยว</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold mb-1 text-slate-500">สีทับหน้าฝ้า (เที่ยว)</label>
                          <select
                            value={rebarForm.ceilingPaintCoats ?? 2}
                            onChange={(e) => setRebarForm({ ...rebarForm, ceilingPaintCoats: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 font-bold text-center"
                          >
                            <option value={1}>1 เที่ยว</option>
                            <option value={2}>2 เที่ยว</option>
                            <option value={3}>3 เที่ยว</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 1.10: งานคิดเป็นตารางเมตร (ผนัง / ฝ้า / ทาสี / พื้น) — ข้อ 2!
                 ======================================================== */}
              {rebarForm.materialCategory === 'area_sqm' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="font-bold text-indigo-900 dark:text-indigo-300 text-xs flex items-center gap-1.5">
                      📐 หมวดงานคิดเป็นตารางเมตร (ผนัง / ฝ้า / ทาสี / พื้น — หักช่องเปิดประตู-หน้าต่าง)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      พื้นที่สุทธิ: {currentCalc.netAreaSqm || 0} ตร.ม.
                    </span>
                  </div>

                  {/* เลือกประเภทงาน ตร.ม. */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {AREA_WORK_TYPES.map(wt => {
                      const isSel = (rebarForm.areaWorkType || 'wall_sqm') === wt.value;
                      return (
                        <button
                          key={wt.value}
                          type="button"
                          onClick={() => setRebarForm({
                            ...rebarForm,
                            areaWorkType: wt.value,
                            areaSides: wt.defaultSides || 1
                          })}
                          className={`p-2 rounded-xl text-[11px] font-bold border text-left transition-all ${
                            isSel
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-indigo-200 dark:border-indigo-800 hover:border-indigo-400'
                          }`}
                        >
                          {wt.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {/* มิติพื้นที่: กว้าง × สูง/ยาว × จำนวน × 1หรือ2ด้าน + เผื่อ % */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        กว้าง / ยาว (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        required
                        value={rebarForm.areaWidth || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, areaWidth: Number(e.target.value) })}
                        placeholder="4.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        สูง / ลึก (ม.)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        required
                        value={rebarForm.areaHeight || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, areaHeight: Number(e.target.value) })}
                        placeholder="3.00"
                        className="w-full px-2.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        จำนวนแผง/ห้อง
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={rebarForm.quantity || 1}
                        onChange={(e) => setRebarForm({ ...rebarForm, quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                        className="w-full px-2.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        จำนวนด้าน
                      </label>
                      <select
                        value={rebarForm.areaSides || 1}
                        onChange={(e) => setRebarForm({ ...rebarForm, areaSides: Number(e.target.value) })}
                        className="w-full px-2 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 font-bold text-center"
                      >
                        <option value={1}>1 ด้าน</option>
                        <option value={2}>2 ด้าน</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        เผื่อ BOQ (%)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="25"
                        value={rebarForm.areaWastePercent ?? 0}
                        onChange={(e) => setRebarForm({ ...rebarForm, areaWastePercent: Math.max(0, Number(e.target.value)) })}
                        className="w-full px-2.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 font-bold text-center"
                      />
                    </div>
                  </div>

                  {/* หักช่องเปิดประตู / หน้าต่าง กว้าง × สูง × จำนวน */}
                  {renderOpeningsEditor('🚪 หักช่องเปิดประตู / หน้าต่าง (กว้าง × สูง × จำนวน)')}
                </div>
              )}

              {/* ========================================================
                  หมวด 2: เหล็กบีม (H-Beam / I-Beam / Wide Flange)
                 ======================================================== */}
              {rebarForm.materialCategory === 'beam' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900 dark:text-blue-300 text-xs flex items-center gap-1.5">
                      🏗️ หมวดงานเหล็กบีม (มอก. 1227-2558)
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] text-blue-700 dark:text-blue-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rebarForm.customType}
                        onChange={(e) => setRebarForm({ ...rebarForm, customType: e.target.checked })}
                        className="rounded text-blue-600 w-3.5 h-3.5"
                      />
                      <span>พิมพ์ขนาดเอง (Custom)</span>
                    </label>
                  </div>

                  {/* Sub-Tabs: H-Beam / I-Beam / WF */}
                  {!rebarForm.customType && (
                    <div>
                      <div className="flex gap-1.5 mb-2">
                        {['H-Beam', 'I-Beam', 'WF'].map(sub => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => {
                              let firstItem = H_BEAM_STANDARDS[0];
                              if (sub === 'I-Beam') firstItem = I_BEAM_STANDARDS[0];
                              if (sub === 'WF') firstItem = WF_STANDARDS[0];
                              setRebarForm({ 
                                ...rebarForm, 
                                subCategory: sub,
                                rebarType: firstItem?.label || firstItem?.size || ''
                              });
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                              (rebarForm.subCategory || 'H-Beam') === sub
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {sub === 'H-Beam' ? 'H-Beam (57 ขนาด)' : sub === 'I-Beam' ? 'I-Beam (16 ขนาด)' : 'Wide Flange (39 ขนาด)'}
                          </button>
                        ))}
                      </div>

                      <select
                        value={rebarForm.rebarType}
                        onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 font-semibold text-blue-900 dark:text-blue-100"
                      >
                        {(rebarForm.subCategory === 'I-Beam' 
                          ? I_BEAM_STANDARDS 
                          : rebarForm.subCategory === 'WF' 
                          ? WF_STANDARDS 
                          : H_BEAM_STANDARDS
                        ).map((bm, i) => {
                          const lbl = bm.label || bm.size;
                          return (
                            <option key={i} value={lbl}>
                              {lbl} — {bm.weight6m} กก./6ม. ({bm.weight} กก./ม.)
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  {/* Custom Beam Input */}
                  {rebarForm.customType && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          ระบุชื่อ/ขนาดเหล็กบีม
                        </label>
                        <input
                          type="text"
                          required
                          value={rebarForm.rebarType}
                          onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value })}
                          placeholder="เช่น H 200x100x5.5x8 mm."
                          className="w-full px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          น้ำหนักเหล็ก (กก./เมตร)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={rebarForm.customWeight || ''}
                          onChange={(e) => setRebarForm({ ...rebarForm, customWeight: e.target.value })}
                          placeholder="เช่น 21.30"
                          className="w-full px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 font-semibold"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      📏 ความยาวมาตรฐานเหล็กบีมที่นำมาตัด
                    </label>
                    <select
                      value={rebarForm.standardLength || 6}
                      onChange={(e) => setRebarForm({ ...rebarForm, standardLength: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 font-bold"
                    >
                      <option value={6}>6.00 เมตร (สเปกมาตรฐานโรงงาน 6m)</option>
                      <option value={9}>9.00 เมตร (สเปกสั่งพิเศษ 9m)</option>
                      <option value={12}>12.00 เมตร (สเปกยาว 12m)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 3: เหล็กเพลท (Steel Plate & J-Bolt)
                 ======================================================== */}
              {rebarForm.materialCategory === 'plate' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/50">
                  <div className="font-bold text-purple-900 dark:text-purple-300 text-xs flex items-center gap-1.5">
                    ⬛ รายละเอียดแผ่นเพลทเหล็ก (Steel Plate Dimensions)
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ความกว้าง (มม.)
                      </label>
                      <input
                        type="number"
                        min="10"
                        required
                        value={rebarForm.plateWidth || 300}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          const l = Number(rebarForm.plateLength || 300);
                          const t = Number(rebarForm.plateThickness || 6);
                          const autoW = Number(((w / 1000) * (l / 1000) * t * 7.85).toFixed(2));
                          setRebarForm({ 
                            ...rebarForm, 
                            plateWidth: w, 
                            plateWeightKg: autoW,
                            rebarType: `เพลท ${w}x${l}x${t}mm`
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ความยาว (มม.)
                      </label>
                      <input
                        type="number"
                        min="10"
                        required
                        value={rebarForm.plateLength || 300}
                        onChange={(e) => {
                          const l = Number(e.target.value);
                          const w = Number(rebarForm.plateWidth || 300);
                          const t = Number(rebarForm.plateThickness || 6);
                          const autoW = Number(((w / 1000) * (l / 1000) * t * 7.85).toFixed(2));
                          setRebarForm({ 
                            ...rebarForm, 
                            plateLength: l, 
                            plateWeightKg: autoW,
                            rebarType: `เพลท ${w}x${l}x${t}mm`
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ความหนา (มม.)
                      </label>
                      <select
                        value={rebarForm.plateThickness || 6}
                        onChange={(e) => {
                          const t = Number(e.target.value);
                          const w = Number(rebarForm.plateWidth || 300);
                          const l = Number(rebarForm.plateLength || 300);
                          const autoW = Number(((w / 1000) * (l / 1000) * t * 7.85).toFixed(2));
                          setRebarForm({ 
                            ...rebarForm, 
                            plateThickness: t, 
                            plateWeightKg: autoW,
                            rebarType: `เพลท ${w}x${l}x${t}mm`
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 font-bold"
                      >
                        {[4.5, 6, 9, 12, 16, 19, 20, 22, 25, 28, 32].map(th => (
                          <option key={th} value={th}>{th} มม.</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      ⚖️ น้ำหนักแผ่นเพลทต่อ 1 แผ่น (คำนวณอัตโนมัติ หนา x กว้าง x ยาว x 7.85 หรือแก้ไขเองได้)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={rebarForm.plateWeightKg || ''}
                        onChange={(e) => setRebarForm({ ...rebarForm, plateWeightKg: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 font-black text-purple-700 dark:text-purple-300"
                      />
                      <span className="font-semibold text-slate-500 whitespace-nowrap">กก./แผ่น</span>
                    </div>
                  </div>

                  {/* J-Bolt & อุปกรณ์น็อต */}
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-purple-200 dark:border-purple-800/80 space-y-2.5">
                    <div className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                      🔩 อุปกรณ์ประกอบ J-Bolt / Anchor Bolt & น็อต-แหวนรอง
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold mb-1 text-slate-500">ขนาดเหล็ก J-Bolt</label>
                        <select
                          value={rebarForm.jboltSize || 'DB16'}
                          onChange={(e) => setRebarForm({ ...rebarForm, jboltSize: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                        >
                          {['DB12', 'DB16', 'DB20', 'DB25', 'RB12', 'RB16', 'RB19', 'RB25'].map(sz => (
                            <option key={sz} value={sz}>{sz}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-1 text-slate-500">ความยาวต่อตัว (ม.)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={rebarForm.jboltLength || 0.40}
                          onChange={(e) => setRebarForm({ ...rebarForm, jboltLength: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-1 text-slate-500">จำนวน J-Bolt/แผ่น</label>
                        <input
                          type="number"
                          min="0"
                          value={rebarForm.jboltQtyPerPlate || 4}
                          onChange={(e) => setRebarForm({ ...rebarForm, jboltQtyPerPlate: parseInt(e.target.value) || 0 })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <label className="block text-[10px] font-semibold mb-1 text-slate-500">หัวน็อต (Hex Nut) ต่อแผ่น</label>
                        <input
                          type="number"
                          min="0"
                          value={rebarForm.nutQtyPerPlate || 4}
                          onChange={(e) => setRebarForm({ ...rebarForm, nutQtyPerPlate: parseInt(e.target.value) || 0 })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-1 text-slate-500">แหวนรอง (Washer) ต่อแผ่น</label>
                        <input
                          type="number"
                          min="0"
                          value={rebarForm.washerQtyPerPlate || 4}
                          onChange={(e) => setRebarForm({ ...rebarForm, washerQtyPerPlate: parseInt(e.target.value) || 0 })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 4: เหล็กกล่อง, เหล็กตัวซี C, ท่อกลมดำ
                 ======================================================== */}
              {rebarForm.materialCategory === 'box_c_pipe' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-orange-900 dark:text-orange-300 text-xs flex items-center gap-1.5">
                      📦 หมวดงานเหล็กกล่อง, ตัวซี C, ท่อกลมดำ
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] text-orange-700 dark:text-orange-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rebarForm.customType}
                        onChange={(e) => setRebarForm({ ...rebarForm, customType: e.target.checked })}
                        className="rounded text-orange-600 w-3.5 h-3.5"
                      />
                      <span>พิมพ์ขนาดเอง (Custom)</span>
                    </label>
                  </div>

                  {!rebarForm.customType && (
                    <div>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {[
                          { id: 'SHS', label: 'กล่องสี่เหลี่ยม (SHS)' },
                          { id: 'RHS', label: 'กล่องแบน (RHS)' },
                          { id: 'C', label: 'เหล็กตัวซี C' },
                          { id: 'PIPE', label: 'ท่อกลมดำ' }
                        ].map(sub => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              let firstItem = BOX_STANDARDS.find(b => b.subType === 'SHS') || BOX_STANDARDS[0];
                              if (sub.id === 'RHS') firstItem = BOX_STANDARDS.find(b => b.subType === 'RHS');
                              if (sub.id === 'C') firstItem = C_CHANNEL_STANDARDS[0];
                              if (sub.id === 'PIPE') firstItem = ROUND_PIPE_STANDARDS[0];
                              setRebarForm({ 
                                ...rebarForm, 
                                subCategory: sub.id,
                                rebarType: firstItem?.label || firstItem?.size || ''
                              });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              (rebarForm.subCategory || 'SHS') === sub.id
                                ? 'bg-orange-600 text-white shadow-sm'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {sub.label}
                          </button>
                        ))}
                      </div>

                      <select
                        value={rebarForm.rebarType}
                        onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-white dark:bg-slate-900 font-semibold text-orange-950 dark:text-orange-100"
                      >
                        {(rebarForm.subCategory === 'C' 
                          ? C_CHANNEL_STANDARDS 
                          : rebarForm.subCategory === 'PIPE' 
                          ? ROUND_PIPE_STANDARDS 
                          : rebarForm.subCategory === 'RHS'
                          ? BOX_STANDARDS.filter(b => b.subType === 'RHS')
                          : BOX_STANDARDS.filter(b => b.subType === 'SHS')
                        ).map((item, i) => {
                          const lbl = item.label || item.size;
                          return (
                            <option key={i} value={lbl}>
                              {lbl} — {item.weight6m} กก./6ม. ({item.weight} กก./ม.)
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  {rebarForm.customType && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          ระบุชื่อ/ขนาดเหล็กรูปพรรณ
                        </label>
                        <input
                          type="text"
                          required
                          value={rebarForm.rebarType}
                          onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value })}
                          placeholder="เช่น SHS 100x100x3.2 mm."
                          className="w-full px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-white dark:bg-slate-900 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          น้ำหนักเหล็ก (กก./เมตร)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={rebarForm.customWeight || ''}
                          onChange={(e) => setRebarForm({ ...rebarForm, customWeight: e.target.value })}
                          placeholder="เช่น 9.53"
                          className="w-full px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-white dark:bg-slate-900 font-semibold"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      📏 ความยาวมาตรฐานท่อนที่นำมาตัด
                    </label>
                    <select
                      value={rebarForm.standardLength || 6}
                      onChange={(e) => setRebarForm({ ...rebarForm, standardLength: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-800 bg-white dark:bg-slate-900 font-bold"
                    >
                      <option value={6}>6.00 เมตร (สเปกมาตรฐาน 6m)</option>
                      <option value={12}>12.00 เมตร (สเปก 12m)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* ========================================================
                  หมวด 5: ท่อ PVC และข้อต่อ/วาล์ว (Class 8.5 & 13.5)
                 ======================================================== */}
              {rebarForm.materialCategory === 'pvc' && (
                <div className="space-y-3.5 p-3.5 rounded-2xl bg-cyan-50/50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-900 dark:text-cyan-300 text-xs flex items-center gap-1.5">
                      💧 หมวดงานท่อ PVC และอุปกรณ์ข้อต่อ/วาล์ว
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] text-cyan-700 dark:text-cyan-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rebarForm.customType}
                        onChange={(e) => setRebarForm({ ...rebarForm, customType: e.target.checked })}
                        className="rounded text-cyan-600 w-3.5 h-3.5"
                      />
                      <span>พิมพ์สเปกเอง (Custom)</span>
                    </label>
                  </div>

                  <div className="flex gap-1.5 mb-2">
                    {[
                      { id: 'pipe_85', label: 'ท่อ PVC ชั้น 8.5' },
                      { id: 'pipe_135', label: 'ท่อ PVC ชั้น 13.5' },
                      { id: 'fitting', label: 'ข้อต่อและวาล์ว PVC' }
                    ].map(sub => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          let defaultType = PVC_85_STANDARDS[0].label;
                          let pvcType = 'pipe';
                          let stdLen = 4;
                          if (sub.id === 'pipe_135') defaultType = PVC_135_STANDARDS[0].label;
                          if (sub.id === 'fitting') {
                            defaultType = 'ข้อต่อตรง 2"';
                            pvcType = 'fitting';
                            stdLen = 0;
                          }
                          setRebarForm({ 
                            ...rebarForm, 
                            subCategory: sub.id,
                            pvcType,
                            rebarType: defaultType,
                            standardLength: stdLen
                          });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          (rebarForm.subCategory || 'pipe_85') === sub.id
                            ? 'bg-cyan-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  {rebarForm.customType ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          ระบุชื่อ/ขนาดท่อ หรือ ข้อต่อ PVC
                        </label>
                        <input
                          type="text"
                          required
                          value={rebarForm.rebarType}
                          onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value })}
                          placeholder="เช่น ท่อ PVC 2 นิ้ว ชั้น 8.5"
                          className="w-full px-3 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white dark:bg-slate-900 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          น้ำหนัก (กก./เมตร หรือ กก./ชิ้น)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={rebarForm.customWeight || ''}
                          onChange={(e) => setRebarForm({ ...rebarForm, customWeight: e.target.value })}
                          placeholder="เช่น 1.05"
                          className="w-full px-3 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white dark:bg-slate-900 font-semibold"
                        />
                      </div>
                    </div>
                  ) : rebarForm.subCategory !== 'fitting' ? (
                    <div>
                      <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        เลือกขนาดท่อ PVC (ความยาวมาตรฐาน 4.00 เมตร)
                      </label>
                      <select
                        value={rebarForm.rebarType}
                        onChange={(e) => setRebarForm({ ...rebarForm, rebarType: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white dark:bg-slate-900 font-semibold"
                      >
                        {(rebarForm.subCategory === 'pipe_135' ? PVC_135_STANDARDS : PVC_85_STANDARDS).map((p, i) => (
                          <option key={i} value={p.label}>
                            {p.size || p.label} — {p.weight4m} กก./4ม. ({p.weight} กก./ม.)
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          ประเภทข้อต่อ / อุปกรณ์ / วาล์ว
                        </label>
                        <select
                          value={rebarForm.fittingName || 'ข้อต่อตรง'}
                          onChange={(e) => {
                            const name = e.target.value;
                            const sz = rebarForm.fittingSize || '2"';
                            setRebarForm({ 
                              ...rebarForm, 
                              fittingName: name, 
                              rebarType: `${name} ${sz}` 
                            });
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white dark:bg-slate-900 font-semibold"
                        >
                          {PVC_FITTING_TYPES.map((ft, i) => (
                            <option key={i} value={ft.name}>{ft.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          ขนาดท่อที่ใช้ (นิ้ว/มม.)
                        </label>
                        <select
                          value={rebarForm.fittingSize || '2"'}
                          onChange={(e) => {
                            const sz = e.target.value;
                            const name = rebarForm.fittingName || 'ข้อต่อตรง';
                            setRebarForm({ 
                              ...rebarForm, 
                              fittingSize: sz, 
                              rebarType: `${name} ${sz}` 
                            });
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white dark:bg-slate-900 font-semibold"
                        >
                          {PVC_PIPE_SIZES.map((sz, i) => (
                            <option key={i} value={sz}>{sz}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ความยาวที่ตัดใช้ และ จำนวนท่อน (สำหรับหมวดตัดเชิงเส้น) */}
              {!['plate', 'concrete', 'wall_finish', 'ceiling', 'area_sqm'].includes(rebarForm.materialCategory) && !(rebarForm.materialCategory === 'pvc' && rebarForm.subCategory === 'fitting') && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        ความยาวที่ตัดใช้ (เมตร)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        max={rebarForm.isReusedOffcut && selectedOffcuts.length > 0 ? Math.min(...selectedOffcuts.map(o => Number(o.length))) : rebarForm.standardLength}
                        required
                        value={rebarForm.cutLength}
                        onChange={(e) => {
                          const nextCut = Number(e.target.value);
                          const nextMax = nextCut > 0
                            ? Math.max(1, Math.floor((Number(rebarForm.standardLength) / nextCut) + 1e-9))
                            : 1;
                          const compatibleIds = selectedOffcutIds.filter(id => {
                            const o = rebarOffcuts.find(x => x.id === id);
                            return o && Number(o.length) + 1e-9 >= nextCut;
                          });
                          setRebarForm({
                            ...rebarForm,
                            cutLength: nextCut,
                            isReusedOffcut: rebarForm.isReusedOffcut && compatibleIds.length > 0,
                            reusedOffcutId: compatibleIds[0] || '',
                            reusedOffcutIds: compatibleIds,
                            customPiecesPerBar: rebarForm.useCustomPiecesPerBar
                              ? Math.max(1, Math.min(nextMax, Number(rebarForm.customPiecesPerBar) || 1))
                              : rebarForm.customPiecesPerBar
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        จำนวนท่อนที่ต้องการตัด (ท่อน)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={rebarForm.quantity}
                        onChange={(e) => setRebarForm({ ...rebarForm, quantity: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                      />
                    </div>
                  </div>

                  {/* แจ้งเตือนกำลังใช้เศษจากคลัง (สำหรับหมวด บีม / กล่อง / ท่อ PVC ที่ดึงเศษมาใช้) */}
                  {rebarForm.isReusedOffcut && rebarForm.materialCategory !== 'rebar' && selectedOffcuts.length > 0 && (
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                          ♻️ กำลังดึงเศษ {rebarForm.rebarType} จากคลัง {selectedOffcuts.length} รายการ (ได้ {currentCalc.offcutPiecesUsed || 0}/{rebarForm.quantity} ชิ้น)
                        </div>
                        <button
                          type="button"
                          onClick={() => setRebarForm({ ...rebarForm, isReusedOffcut: false, reusedOffcutId: '', reusedOffcutIds: [] })}
                          className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100"
                        >
                          เปลี่ยนเป็นตัดเส้นใหม่
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedOffcuts.map(off => (
                          <span key={off.id} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold">
                            <span>{off.length}ม. × {Number(off.quantity ?? 0)} ({off.sourceLabel})</span>
                            <button type="button" onClick={() => handleRemoveOffcutFromStack(off.id)} className="text-rose-500 font-bold">✕</button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ระบบพบเศษในคลังความยาวพอดี — แสดงค้างตลอดไม่หายไปหลังเลือกเศษแรก เพื่อให้กดเลือกเพิ่ม/สลับ/เอาออกได้ทันที! */}
                  {availableOffcutsForType.length > 0 && Number(rebarForm.cutLength) > 0 && (() => {
                    const cLen = Number(rebarForm.cutLength) || 0;
                    const reqQty = Math.max(1, parseInt(rebarForm.quantity) || 1);
                    const pickedCount = rebarForm.isReusedOffcut ? selectedOffcuts.length : 0;
                    const coveredPcs = rebarForm.isReusedOffcut ? (currentCalc.offcutPiecesUsed || 0) : 0;
                    const needMore = rebarForm.isReusedOffcut ? (currentCalc.overflowQuantity || 0) : reqQty;
                    const totalMatchBars = availableOffcutsForType.reduce((s, o) => s + Number(o.quantity ?? 0), 0);
                    const totalMatchCuttablePcs = availableOffcutsForType.reduce((s, o) => {
                      const pcsPerBar = Math.max(1, Math.floor(((Number(o.length) || 0) / cLen) + 1e-9));
                      return s + (pcsPerBar * Number(o.quantity ?? 0));
                    }, 0);
                    return (
                      <div className="p-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700/80 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                            {pickedCount === 0
                              ? `♻️ พบเศษ ${rebarForm.rebarType} ในคลังที่ยาวพอตัด ${cLen} ม. ได้ทันที!`
                              : needMore > 0
                                ? `♻️ พบเศษ ${rebarForm.rebarType} (ยาว ≥ ${cLen} ม.) — เลือกแล้ว ${coveredPcs}/${reqQty} ชิ้น (ยังขาดอีก ${needMore} ชิ้น กดเลือกเพิ่มได้เลย!)`
                                : `✅ พบเศษ ${rebarForm.rebarType} — ดึงเศษครบ ${reqQty}/${reqQty} ชิ้นแล้ว (เปิดเส้นใหม่ 0 เส้น • เปลี่ยน/เอาออกด้านล่างได้ตลอด)`}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                              ทั้งหมด {availableOffcutsForType.length} รายการ ({totalMatchBars} ท่อน • ตัดได้ {totalMatchCuttablePcs} ชิ้น)
                            </span>
                            {needMore > 0 && remainingMatchingOffcuts.length >= 1 && (
                              <button
                                type="button"
                                onClick={handleAutoFillOffcuts}
                                className="px-2.5 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-extrabold shadow-sm"
                                title="ระบบจะเลือกเศษที่เหลือน้อยที่สุดสะสมให้อัตโนมัติจนครบจำนวนที่ต้องการ"
                              >
                                ✨ เลือกอัตโนมัติให้ครบ {reqQty} ชิ้น
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                          {availableOffcutsForType.map((off) => {
                            const offLen = Number(off.length) || 0;
                            const offQty = Number(off.quantity ?? 0);
                            const pcsPerOffBar = Math.max(1, Math.floor((offLen / cLen) + 1e-9));
                            const maxCutPcs = offQty * pcsPerOffBar;
                            const remAfter = Number(Math.max(0, offLen - (pcsPerOffBar * cLen)).toFixed(2));
                            const isExactFit = remAfter < 0.05;
                            const isAlreadyPicked = rebarForm.isReusedOffcut && selectedOffcutIdSet.has(off.id);
                            const pickedOrder = isAlreadyPicked ? (selectedOffcutIds.indexOf(off.id) + 1) : 0;
                            const alloc = isAlreadyPicked ? (currentCalc.offcutAllocations || []).find(a => a.offcutId === off.id) : null;
                            const canTakePcs = Math.min(Math.max(1, needMore), maxCutPcs);
                            const stillMissing = Math.max(0, needMore - canTakePcs);
                            return (
                              <div
                                key={off.id}
                                className={`flex items-center justify-between gap-2 flex-wrap px-2.5 py-2 rounded-xl border transition-all ${
                                  isAlreadyPicked
                                    ? 'bg-emerald-100/90 dark:bg-emerald-900/40 border-emerald-400 dark:border-emerald-600'
                                    : 'bg-white dark:bg-slate-900/80 border-emerald-200 dark:border-emerald-800/70'
                                }`}
                              >
                                <div className="text-[11px] text-slate-700 dark:text-slate-200 space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap font-bold">
                                    {isAlreadyPicked && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold">
                                        ✓ เลือกแล้ว #{pickedOrder}
                                      </span>
                                    )}
                                    <span>ยาว {offLen} ม. × {offQty} ท่อน</span>
                                    {pcsPerOffBar > 1 && (
                                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-extrabold">
                                        ✂️ ตัดได้ {pcsPerOffBar} ชิ้น/ท่อน (รวม {maxCutPcs} ชิ้น)
                                      </span>
                                    )}
                                    {isExactFit ? (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[9px] font-extrabold">
                                        ✨ พอดีเป๊ะ เศษ 0 ม.!
                                      </span>
                                    ) : (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[9px] font-bold">
                                        เหลือเศษต่อท่อน {remAfter} ม.
                                      </span>
                                    )}
                                    {off.reservedIntent && (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9px] font-bold border border-amber-300 dark:border-amber-700/50">
                                        🎯 เศษที่จงใจเก็บไว้
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                    {isAlreadyPicked ? (
                                      <>
                                        จาก: {off.sourceLabel || 'คลังเศษ'}
                                        {alloc && alloc.barsConsumed > 0
                                          ? ` • ใช้จริง ${alloc.barsConsumed}/${offQty} ท่อน → ได้ ${alloc.piecesProduced} ชิ้น`
                                          : ' • ครบจากรายการก่อนหน้าแล้ว (ใช้ 0 ท่อน)'}
                                      </>
                                    ) : (
                                      <>
                                        จาก: {off.sourceLabel || 'คลังเศษ'}
                                        {needMore > 0
                                          ? ` • เพิ่มได้ +${canTakePcs} ชิ้น${stillMissing > 0 ? ` (จะยังขาดอีก ${stillMissing} ชิ้น)` : ' (ครบจำนวนพอดี!)'}`
                                          : ` • ยาวพอใช้แทนได้ (ตัดได้สูงสุด ${maxCutPcs} ชิ้น)`}
                                      </>
                                    )}
                                  </div>
                                </div>
                                {isAlreadyPicked ? (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOffcutFromStack(off.id)}
                                    className="shrink-0 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-[11px] font-bold"
                                  >
                                    ✕ เอาออก
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleAddOffcutToStack(off);
                                      showFeedback('success', needMore > 0 && stillMissing > 0
                                        ? `เพิ่มเศษ ${offLen} ม. (+${canTakePcs} ชิ้น) แล้ว — ยังขาดอีก ${stillMissing} ชิ้น เลือกเศษเพิ่มได้อีก!`
                                        : `เลือกเศษ ${offLen} ม. เพิ่มเข้าคิวแล้ว!`);
                                    }}
                                    className="shrink-0 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm"
                                  >
                                    {pickedCount > 0 ? '+ เพิ่มเศษนี้' : '⚡ ใช้เศษนี้แทนเปิดเส้นใหม่'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* กล่องสรุปการคำนวณแบบผสมอัตโนมัติ (กรณีดึงเศษแล้วยังไม่ครบจำนวนที่ต้องการ -> เปิดเส้นมาตรฐานเฉพาะส่วนที่ขาด) */}
                  {rebarForm.isReusedOffcut && selectedOffcuts.length > 0 && currentCalc.overflowQuantity > 0 && (
                    <div className="p-3 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-700 space-y-1.5 text-[11px] text-indigo-950 dark:text-indigo-100">
                      <div className="font-extrabold text-xs text-indigo-800 dark:text-indigo-200 flex items-center justify-between gap-2 flex-wrap">
                        <span>⚡ คำนวณแบบผสมอัตโนมัติ (ใช้เศษ {selectedOffcuts.length} รายการ + เปิดเส้นใหม่เฉพาะส่วนที่ขาด)</span>
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px]">
                          ยังขาดอีก {currentCalc.overflowQuantity} ท่อน
                        </span>
                      </div>
                      <div className="bg-white/85 dark:bg-slate-900/60 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 space-y-1">
                        <div>
                          • <b className="text-emerald-700 dark:text-emerald-400">ส่วนที่ 1 (ดึงจากเศษสต็อก {selectedOffcuts.length} รายการ):</b> ใช้เศษรวม <b>{currentCalc.offcutBarsConsumed} ท่อน</b> → ได้ชิ้นงาน <b>{currentCalc.offcutPiecesUsed} ท่อน</b> (เส้นใหม่ 0 เส้น)
                        </div>
                        <div>
                          • <b className="text-indigo-700 dark:text-indigo-300">ส่วนที่ 2 (ตัดเส้นมาตรฐานใหม่ {rebarForm.standardLength} ม.):</b> ส่วนที่ยังไม่พอ <b>{rebarForm.quantity} - {currentCalc.offcutPiecesUsed} = {currentCalc.overflowQuantity} ท่อน</b> (ตัดได้ {currentCalc.piecesPerBar} ท่อน/เส้น) → ต้องเปิดเส้นใหม่ <b className="text-emerald-600 dark:text-emerald-400">{currentCalc.standardBarsNeeded} เส้น</b>
                        </div>
                        <div>
                          • <b>เศษเหลือจากเส้นใหม่ที่เปิดเพิ่ม:</b> <b className="text-amber-600 dark:text-amber-400">{currentCalc.newBarOffcutDisplay || currentCalc.offcutDisplay}</b> (จะถูกบันทึกเข้าคลังเศษให้อัตโนมัติ)
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ตัวเลือกกำหนดจำนวนท่อนตัดต่อเส้นเอง (จงใจเหลือเศษยาวไว้ใช้ต่อ + 1D Combo Nesting) */}
                  {!rebarForm.isReusedOffcut && (() => {
                    const sLen = Number(rebarForm.standardLength) || 12;
                    const cLen = Number(rebarForm.cutLength) || 0;
                    const maxP = cLen > 0 ? Math.max(1, Math.floor((sLen / cLen) + 1e-9)) : 1;
                    const chosenP = rebarForm.useCustomPiecesPerBar
                      ? Math.max(1, Math.min(maxP, Math.floor(Number(rebarForm.customPiecesPerBar) || 1)))
                      : maxP;
                    const usedPerBar = Number((chosenP * cLen).toFixed(2));
                    const remPerBar = Number(Math.max(0, sLen - usedPerBar).toFixed(2));
                    const autoRem = Number(Math.max(0, sLen - (maxP * cLen)).toFixed(2));
                    const qtyNum = Math.max(1, parseInt(rebarForm.quantity) || 1);
                    const quickOptions = [];
                    const maxQuick = Math.min(maxP, 8);
                    for (let p = 1; p <= maxQuick; p++) quickOptions.push(p);
                    if (maxP > 8) quickOptions.push(maxP);
                    const segPercent = sLen > 0 ? Math.min(100, (cLen / sLen) * 100) : 0;
                    const applyChosenPieces = (nextP) => {
                      const clampedP = Math.max(1, Math.min(maxP, nextP));
                      const nextRem = Number(Math.max(0, sLen - (clampedP * cLen)).toFixed(2));
                      setRebarForm({
                        ...rebarForm,
                        customPiecesPerBar: clampedP,
                        enableComboCut: rebarForm.enableComboCut && nextRem >= 0.1,
                        comboCutLength: rebarForm.enableComboCut
                          ? (nextRem >= 0.1 ? (Number(rebarForm.comboCutLength) > nextRem ? nextRem : (Number(rebarForm.comboCutLength) || nextRem)) : 0)
                          : rebarForm.comboCutLength
                      });
                    };

                    return (
                      <div className={`p-3 rounded-2xl border transition-all space-y-2.5 ${
                        rebarForm.useCustomPiecesPerBar
                          ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/80'
                          : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80'
                      }`}>
                        <label className="flex items-start justify-between gap-2 cursor-pointer select-none">
                          <div className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={Boolean(rebarForm.useCustomPiecesPerBar)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                const defaultP = checked ? (maxP > 1 ? Math.max(1, maxP - 1) : 1) : maxP;
                                setRebarForm({
                                  ...rebarForm,
                                  useCustomPiecesPerBar: checked,
                                  customPiecesPerBar: defaultP,
                                  enableComboCut: checked ? rebarForm.enableComboCut : false
                                });
                              }}
                              className="mt-0.5 w-4 h-4 rounded accent-amber-600 cursor-pointer"
                            />
                            <div>
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                ✂️ กำหนดจำนวนท่อนตัดต่อเส้นเอง (จงใจเหลือเศษยาวไว้ใช้ต่อ)
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {rebarForm.useCustomPiecesPerBar
                                  ? `เลือกตัด ${chosenP} ท่อน/เส้น = ${usedPerBar.toFixed(2)} ม. → เหลือเศษ ${remPerBar.toFixed(2)} ม./เส้น ไว้ใช้งานต่อ`
                                  : `ปกติตัดสูงสุดอัตโนมัติ ${maxP} ท่อน/เส้น (เหลือเศษ ${autoRem.toFixed(2)} ม./เส้น) — ติ๊กเพื่อเลือกตัดน้อยลงให้เหลือเศษยาว`}
                              </div>
                            </div>
                          </div>
                          <span className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                            rebarForm.useCustomPiecesPerBar
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}>
                            {rebarForm.useCustomPiecesPerBar ? `${chosenP} ท่อน/เส้น` : `อัตโนมัติ ${maxP}`}
                          </span>
                        </label>

                        {rebarForm.useCustomPiecesPerBar && (
                          <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/60 space-y-2.5">
                            {maxP <= 1 ? (
                              <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-white/80 dark:bg-slate-900/60 p-2 rounded-xl border border-amber-200 dark:border-amber-800">
                                ความยาวตัด <b>{cLen} ม.</b> จากเส้นมาตรฐาน <b>{sLen} ม.</b> ตัดได้สูงสุด <b>1 ท่อน/เส้น</b> อยู่แล้ว (เหลือเศษ <b>{remPerBar.toFixed(2)} ม./เส้น</b>)
                              </div>
                            ) : (
                              <>
                                {/* ปุ่มเลือกจำนวนท่อนต่อเส้นแบบ 1 คลิก */}
                                <div>
                                  <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-300 mb-1.5">
                                    เลือกแผนการตัดต่อ 1 เส้นมาตรฐาน ({sLen.toFixed(2)} ม.):
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                    {quickOptions.map((p) => {
                                      const pUsed = Number((p * cLen).toFixed(2));
                                      const pRem = Number(Math.max(0, sLen - pUsed).toFixed(2));
                                      const isSelected = chosenP === p;
                                      const isGoodOffcut = p < maxP && pRem >= minUsableOffcutLength;
                                      return (
                                        <button
                                          key={p}
                                          type="button"
                                          onClick={() => applyChosenPieces(p)}
                                          className={`text-left px-2.5 py-2 rounded-xl border transition-all ${
                                            isSelected
                                              ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-amber-200 dark:border-amber-800/70 hover:border-amber-400'
                                          }`}
                                        >
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="text-xs font-extrabold">{p} ท่อน/เส้น</span>
                                            {p === maxP ? (
                                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                                สูงสุด
                                              </span>
                                            ) : isGoodOffcut ? (
                                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${isSelected ? 'bg-white/25 text-white' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'}`}>
                                                เก็บเศษยาว
                                              </span>
                                            ) : null}
                                          </div>
                                          <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-amber-50' : 'text-slate-500 dark:text-slate-400'}`}>
                                            ตัด {pUsed.toFixed(2)} ม. • เหลือ <b className={isSelected ? 'text-white' : 'text-amber-600 dark:text-amber-400'}>{pRem.toFixed(2)} ม.</b>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* ช่องกำหนดจำนวนท่อน/เส้นเอง และ ช่องระบุจำนวนเส้นมาตรฐานตรงๆ */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-semibold text-amber-900 dark:text-amber-300 mb-1">
                                      ระบุจำนวนท่อน/เส้นเอง (1–{maxP})
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      max={maxP}
                                      value={chosenP}
                                      onChange={(e) => {
                                        const val = Math.max(1, Math.min(maxP, Math.floor(Number(e.target.value) || 1)));
                                        applyChosenPieces(val);
                                      }}
                                      className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-semibold text-amber-900 dark:text-amber-300 mb-1">
                                      หรือระบุจำนวนเส้นที่นำมาตัด (เส้น)
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      value={currentCalc.standardBarsNeeded || 1}
                                      onChange={(e) => {
                                        const bars = Math.max(1, Math.floor(Number(e.target.value) || 1));
                                        setRebarForm({ ...rebarForm, quantity: bars * chosenP });
                                      }}
                                      className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900"
                                    />
                                  </div>
                                </div>
                              </>
                            )}

                            {/* แถบภาพจำลองการตัดต่อ 1 เส้น (รองรับ 3 สีเมื่อเปิดโหมดตัดผสม 1D Combo) */}
                            <div className="space-y-1.5">
                              <div className="w-full h-5 rounded-lg overflow-hidden flex border border-amber-300 dark:border-amber-700 bg-slate-200 dark:bg-slate-800 text-[10px] font-bold">
                                {chosenP <= 12 ? (
                                  Array.from({ length: chosenP }).map((_, idx) => (
                                    <div
                                      key={idx}
                                      style={{ width: `${segPercent}%` }}
                                      className="bg-emerald-500 text-white flex items-center justify-center border-r border-emerald-700/40 truncate px-0.5"
                                      title={`งานหลัก ท่อนที่ ${idx + 1}: ${cLen} ม.`}
                                    >
                                      {chosenP <= 6 ? `${cLen}ม.` : ''}
                                    </div>
                                  ))
                                ) : (
                                  <div
                                    style={{ width: `${Math.min(100, (usedPerBar / sLen) * 100)}%` }}
                                    className="bg-emerald-500 text-white flex items-center justify-center border-r border-emerald-700/40 truncate px-1"
                                    title={`ตัด ${chosenP} ท่อน × ${cLen} ม. = ${usedPerBar.toFixed(2)} ม.`}
                                  >
                                    ตัด {chosenP} ท่อน ({usedPerBar.toFixed(2)} ม.)
                                  </div>
                                )}
                                {rebarForm.enableComboCut && comboPreview && comboPreview.comboPFull > 0 ? (
                                  <>
                                    {comboPreview.comboPFull <= 8 ? (
                                      Array.from({ length: comboPreview.comboPFull }).map((_, cIdx) => (
                                        <div
                                          key={`combo-${cIdx}`}
                                          style={{ width: `${Math.min(100, (comboPreview.comboLen / sLen) * 100)}%` }}
                                          className="bg-indigo-500 text-white flex items-center justify-center border-r border-indigo-700/40 truncate px-0.5"
                                          title={`งานตัดผสม ท่อนที่ ${cIdx + 1}: ${comboPreview.comboLen} ม.`}
                                        >
                                          {comboPreview.comboPFull <= 4 ? `+${comboPreview.comboLen}ม.` : ''}
                                        </div>
                                      ))
                                    ) : (
                                      <div
                                        style={{ width: `${Math.min(100, ((comboPreview.comboPFull * comboPreview.comboLen) / sLen) * 100)}%` }}
                                        className="bg-indigo-500 text-white flex items-center justify-center border-r border-indigo-700/40 truncate px-1"
                                      >
                                        +{comboPreview.comboPFull}×{comboPreview.comboLen}ม.
                                      </div>
                                    )}
                                    {comboPreview.finalRFull > 0.05 && (
                                      <div
                                        className="bg-amber-400 text-amber-950 flex-1 flex items-center justify-center truncate px-1"
                                        title={`เศษสุทธิหลังตัดผสม: ${comboPreview.finalRFull.toFixed(2)} ม.`}
                                      >
                                        เศษ {comboPreview.finalRFull.toFixed(2)} ม.
                                      </div>
                                    )}
                                  </>
                                ) : remPerBar > 0 && (
                                  <div
                                    className="bg-amber-400 text-amber-950 flex-1 flex items-center justify-center truncate px-1"
                                    title={`เศษเหลือไว้ใช้ต่อ: ${remPerBar.toFixed(2)} ม.`}
                                  >
                                    เศษ {remPerBar.toFixed(2)} ม.
                                  </div>
                                )}
                              </div>

                              {!rebarForm.enableComboCut && (
                                <div className="text-[11px] text-amber-900 dark:text-amber-200 bg-white/80 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-xl border border-amber-200/80 dark:border-amber-800/70 space-y-0.5">
                                  <div>
                                    • ต่อ 1 เส้น ({sLen} ม.): ตัด <b>{chosenP} ท่อน × {cLen} ม. = {usedPerBar.toFixed(2)} ม.</b> → เหลือเศษ <b className="text-amber-600 dark:text-amber-400">{remPerBar.toFixed(2)} ม./เส้น</b>
                                    {remPerBar >= minUsableOffcutLength && (
                                      <span className="ml-1 text-emerald-600 dark:text-emerald-400 font-bold">(✅ เศษยาวพร้อมใช้)</span>
                                    )}
                                  </div>
                                  <div>
                                    • ตัดทั้งหมด <b>{qtyNum} ท่อน</b> → ใช้เหล็ก <b>{currentCalc.standardBarsNeeded} เส้น</b> → เหลือเศษเข้าคลัง <b className="text-amber-600 dark:text-amber-400">{currentCalc.offcutDisplay}</b>
                                  </div>
                                  {qtyNum % chosenP !== 0 && (
                                    <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                                      <span className="text-[10px] text-amber-700 dark:text-amber-300">
                                        ⚠️ จำนวน {qtyNum} ท่อน หาร {chosenP} ไม่ลงตัว (เส้นสุดท้ายจะเหลือเศษต่างจาก {remPerBar.toFixed(2)} ม.)
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setRebarForm({ ...rebarForm, quantity: currentCalc.standardBarsNeeded * chosenP })}
                                        className="px-2 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold"
                                      >
                                        ปรับเป็น {currentCalc.standardBarsNeeded * chosenP} ท่อน ({currentCalc.standardBarsNeeded} เส้นลงตัว)
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* ตัวเลือกจัดการเศษที่จงใจเหลือไว้: เก็บเข้าคลัง vs ตัดผสมรายการที่ 2 ทันที (1D Combo Nesting) */}
                            {!editingRebarItem && remPerBar >= 0.1 && (
                              <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/60 space-y-2">
                                <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                                  🎯 ต้องการจัดการเศษ {remPerBar.toFixed(2)} ม./เส้น ที่จงใจเหลือไว้อย่างไร?
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setRebarForm({ ...rebarForm, enableComboCut: false })}
                                    className={`text-left px-2.5 py-2 rounded-xl border text-[11px] transition-all ${
                                      !rebarForm.enableComboCut
                                        ? 'bg-amber-500 text-white border-amber-600 font-bold shadow-sm'
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-amber-200 dark:border-amber-800/60 hover:border-amber-400'
                                    }`}
                                  >
                                    <div>📦 เก็บเศษ {remPerBar.toFixed(2)} ม. เข้าคลังไว้ใช้ทีหลัง</div>
                                    <div className={`text-[10px] mt-0.5 ${!rebarForm.enableComboCut ? 'text-amber-50' : 'text-slate-400'}`}>
                                      ติดป้าย "จงใจเหลือเก็บไว้ใช้" และเตือนอัตโนมัติเมื่อต้องใช้
                                    </div>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRebarForm({
                                      ...rebarForm,
                                      enableComboCut: true,
                                      comboGroup: rebarForm.comboGroup || rebarForm.group,
                                      comboCutLength: (Number(rebarForm.comboCutLength) > 0 && Number(rebarForm.comboCutLength) <= remPerBar)
                                        ? Number(rebarForm.comboCutLength)
                                        : remPerBar
                                    })}
                                    className={`text-left px-2.5 py-2 rounded-xl border text-[11px] transition-all ${
                                      rebarForm.enableComboCut
                                        ? 'bg-indigo-600 text-white border-indigo-700 font-bold shadow-sm'
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-indigo-200 dark:border-indigo-800/60 hover:border-indigo-400'
                                    }`}
                                  >
                                    <div>🔗 ตัดผสมรายการที่ 2 จากเศษ {remPerBar.toFixed(2)} ม. ทันที</div>
                                    <div className={`text-[10px] mt-0.5 ${rebarForm.enableComboCut ? 'text-indigo-100' : 'text-slate-400'}`}>
                                      1D Combo Nesting — แยกบันทึก 2 หมวด ลดเศษเหลือ 0%!
                                    </div>
                                  </button>
                                </div>

                                {rebarForm.enableComboCut && (
                                  <div className="p-3 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-700 space-y-2.5">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                      <span className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200">
                                        🔗 รายการที่ 2 (ตัดผสมจากเศษ {remPerBar.toFixed(2)} ม. ในเส้นเดียวกัน)
                                      </span>
                                      {comboPreview && comboPreview.finalRFull <= 0.05 && (
                                        <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                                          🎯 เศษ 0% เต็มเส้น!
                                        </span>
                                      )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      <div>
                                        <label className="block text-[10px] font-semibold text-indigo-900 dark:text-indigo-300 mb-1">
                                          หมวดงานรายการที่ 2
                                        </label>
                                        <input
                                          type="text"
                                          value={rebarForm.comboGroup || ''}
                                          onChange={(e) => setRebarForm({ ...rebarForm, comboGroup: e.target.value })}
                                          placeholder={rebarForm.group || 'เช่น งานคาน'}
                                          className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[10px] font-semibold text-indigo-900 dark:text-indigo-300 mb-1">
                                          ชื่อส่วนโครงสร้างรายการที่ 2
                                        </label>
                                        <input
                                          type="text"
                                          value={rebarForm.comboLabel || ''}
                                          onChange={(e) => setRebarForm({ ...rebarForm, comboLabel: e.target.value })}
                                          placeholder="เช่น คาน B2, เหล็กปลอก, เหล็กหนวดกุ้ง"
                                          className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label className="block text-[10px] font-semibold text-indigo-900 dark:text-indigo-300 mb-1">
                                        ความยาวตัดรายการที่ 2 (เมตร) — สูงสุด {remPerBar.toFixed(2)} ม.
                                      </label>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <input
                                          type="number"
                                          step="0.01"
                                          min="0.1"
                                          max={remPerBar}
                                          value={rebarForm.comboCutLength}
                                          onChange={(e) => setRebarForm({ ...rebarForm, comboCutLength: Number(e.target.value) })}
                                          className="w-28 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => setRebarForm({ ...rebarForm, comboCutLength: remPerBar })}
                                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                                        >
                                          เต็มเศษ {remPerBar.toFixed(2)} ม. (1 ท่อน)
                                        </button>
                                        {remPerBar / 2 >= 0.3 && (
                                          <button
                                            type="button"
                                            onClick={() => setRebarForm({ ...rebarForm, comboCutLength: Number((remPerBar / 2).toFixed(2)) })}
                                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                                          >
                                            แบ่งครึ่ง {(remPerBar / 2).toFixed(2)} ม. (2 ท่อน)
                                          </button>
                                        )}
                                        {remPerBar / 3 >= 0.3 && (
                                          <button
                                            type="button"
                                            onClick={() => setRebarForm({ ...rebarForm, comboCutLength: Number((remPerBar / 3).toFixed(2)) })}
                                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                                          >
                                            แบ่ง 3 ({(remPerBar / 3).toFixed(2)} ม.)
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {comboPreview ? (
                                      <div className="bg-white/90 dark:bg-slate-900/70 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 text-[11px] space-y-0.5 text-slate-700 dark:text-slate-200">
                                        <div>
                                          • <b>รายการหลัก:</b> ตัด {cLen} ม. × <b>{qtyNum} ท่อน</b> (ใช้เหล็กมาตรฐาน <b>{currentCalc.standardBarsNeeded} เส้น</b>)
                                        </div>
                                        <div className="text-indigo-700 dark:text-indigo-300">
                                          • <b>รายการที่ 2 (ตัดผสมร่วมเส้น):</b> ตัด {comboPreview.comboLen} ม. × <b>{comboPreview.comboTotalQty} ท่อน</b> ({comboPreview.comboPerBar} ท่อน/เส้น • <b>ไม่เปิดเส้นใหม่ 0 เส้น!</b>)
                                        </div>
                                        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-indigo-100 dark:border-indigo-900">
                                          <span>เศษสุทธิหลังตัดผสม: <b className={comboPreview.finalOffcutQty === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}>{comboPreview.finalOffcutDisplay}</b></span>
                                          <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">
                                            💰 ประหยัดเหล็กใหม่ {comboPreview.savedStandardBars} เส้น ({comboPreview.savedWeightKg} กก.)
                                          </span>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                                        กรุณาระบุความยาวรายการที่ 2 ไม่เกินเศษที่เหลือ ({remPerBar.toFixed(2)} ม.)
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* จำนวนสำหรับหมวดเพลท และ ข้อต่อ PVC */}
              {(rebarForm.materialCategory === 'plate' || (rebarForm.materialCategory === 'pvc' && rebarForm.subCategory === 'fitting')) && (
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    {rebarForm.materialCategory === 'plate' ? 'จำนวนแผ่นเพลทที่ต้องการ (แผ่น)' : 'จำนวนข้อต่อ/อุปกรณ์ที่ต้องการ (ชิ้น)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={rebarForm.quantity}
                    onChange={(e) => setRebarForm({ ...rebarForm, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-sm"
                  />
                </div>
              )}

              {/* ปลายทางนำเศษไปใช้ / หมายเหตุ */}
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  หมายเหตุ / นำเศษไปใช้ที่ไหน (เลือกใส่หรือไม่ใส่ก็ได้)
                </label>
                <input
                  type="text"
                  value={rebarForm.usedFor || ''}
                  onChange={(e) => setRebarForm({ ...rebarForm, usedFor: e.target.value })}
                  placeholder="เช่น นำเศษไปเสริมคาน B2 หรือ กดเว้นว่างได้"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              {/* Live Preview Calculation */}
              <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 text-xs">
                  📊 สรุปผลการคำนวณอัตโนมัติ (Live Calculation):
                </div>

                {rebarForm.materialCategory === 'concrete' ? (
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                    <div>ปริมาตรสุทธิ: <b className="text-amber-600 dark:text-amber-400 font-bold">{currentCalc.netVolume || 0} คิว (m³)</b></div>
                    <div>เผื่อเท ({currentCalc.wastePercent || 5}%): <b>+{currentCalc.wasteVolume || 0} คิว</b></div>
                    <div className="col-span-2 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-xl border border-amber-200 dark:border-amber-800">
                      ปริมาตรรวมสั่ง: <b className="text-amber-700 dark:text-amber-300 text-sm font-extrabold">{currentCalc.totalVolume || 0} คิว</b>
                      <span className="text-slate-500 ml-2">({((currentCalc.totalWeightKg || 0) / 1000).toFixed(3)} ตัน)</span>
                    </div>
                  </div>
                ) : rebarForm.materialCategory === 'wall_finish' ? (
                  <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-emerald-200/70 dark:border-emerald-800/60">
                      <span>พื้นที่ผนังเต็ม: <b>{currentCalc.grossWallAreaSqm || 0} ตร.ม.</b> {Number(currentCalc.openingAreaSqm) > 0 ? `(หักช่องเปิด -${currentCalc.openingAreaSqm} ตร.ม.)` : ''}</span>
                      <span className="font-extrabold text-rose-700 dark:text-rose-300">พื้นที่สุทธิ: {currentCalc.netWallAreaSqm || 0} ตร.ม.</span>
                    </div>
                    {currentCalc.includeBrick && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-orange-50/80 dark:bg-orange-950/30 px-2.5 py-1.5 rounded-xl border border-orange-200/80 dark:border-orange-800/60">
                        <span>🧱 <b>ก่อ{currentCalc.brickShortLabel}:</b> <b className="text-orange-700 dark:text-orange-300">{Number(currentCalc.brickQty || 0).toLocaleString()} {currentCalc.brickUnit || 'ก้อน'}</b></span>
                        <span>
                          {currentCalc.mortarCementBags > 0 ? <>ปูนก่อ: <b>{currentCalc.mortarCementBags} ถุง</b> (สั่ง {Math.ceil(currentCalc.mortarCementBags)} ถุง)</> : 'ไม่ใช้ปูนก่อ'}
                          {currentCalc.mortarSandCum > 0 ? <> • ทรายหยาบ: <b>{currentCalc.mortarSandCum} คิว</b></> : ''}
                        </span>
                      </div>
                    )}
                    {currentCalc.includePlaster && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/80 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60">
                        <span>🪣 <b>ฉาบปูน {currentCalc.plasterSides} ด้าน ({currentCalc.plasterAreaSqm} ตร.ม.):</b> <b className="text-amber-700 dark:text-amber-300">{currentCalc.plasterCementBags} ถุง</b> (สั่ง {Math.ceil(currentCalc.plasterCementBags || 0)} ถุง)</span>
                        {currentCalc.plasterSandCum > 0 && <span>ทรายละเอียด: <b>{currentCalc.plasterSandCum} คิว</b></span>}
                      </div>
                    )}
                    {currentCalc.includePaint && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-violet-50/80 dark:bg-violet-950/30 px-2.5 py-1.5 rounded-xl border border-violet-200/80 dark:border-violet-800/60">
                        <span>🎨 <b>ทาสี {currentCalc.paintSides} ด้าน ({currentCalc.paintAreaSqm} ตร.ม.):</b> รองพื้น <b>{currentCalc.primerGallons} ก.ล.</b> • ทับหน้า <b>{currentCalc.topCoatGallons} ก.ล.</b></span>
                        <span className="font-extrabold text-violet-700 dark:text-violet-300">รวม {currentCalc.totalPaintGallons} ก.ล. ({currentCalc.totalPaintBuckets5Gal} ถัง 5 ก.ล.)</span>
                      </div>
                    )}
                  </div>
                ) : rebarForm.materialCategory === 'ceiling' ? (
                  <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-emerald-200/70 dark:border-emerald-800/60">
                      <span>พื้นที่ฝ้าเต็ม: <b>{currentCalc.grossCeilingAreaSqm || 0} ตร.ม.</b> {Number(currentCalc.openingAreaSqm) > 0 ? `(หักช่องเปิด -${currentCalc.openingAreaSqm} ตร.ม.)` : ''}</span>
                      <span className="font-extrabold text-teal-700 dark:text-teal-300">พื้นที่สุทธิ: {currentCalc.netCeilingAreaSqm || 0} ตร.ม.</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 bg-teal-50/80 dark:bg-teal-950/30 p-2 rounded-xl border border-teal-200/80 dark:border-teal-800/60">
                      <div>🧩 แผ่นฝ้า ({currentCalc.ceilingShortLabel}): <b className="text-teal-700 dark:text-teal-300">{Number(currentCalc.boardQty || 0).toLocaleString()} {currentCalc.boardUnit || 'แผ่น'}</b></div>
                      <div>📏 {currentCalc.frameLabel}: <b>{currentCalc.frameBars || 0} เส้น</b></div>
                      <div>📐 {currentCalc.wallAngleLabel}: <b>{currentCalc.wallAngleBars || 0} เส้น</b></div>
                      <div>🔩 สกรูยิงฝ้า: <b>{Number(currentCalc.screwQty || 0).toLocaleString()} ตัว</b>{currentCalc.compoundKg > 0 ? ` • ปูนฉาบรอยต่อ ${currentCalc.compoundKg} กก.` : ''}</div>
                    </div>
                    {currentCalc.includeCeilingPaint && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-violet-50/80 dark:bg-violet-950/30 px-2.5 py-1.5 rounded-xl border border-violet-200/80 dark:border-violet-800/60">
                        <span>🎨 <b>สีทาฝ้าเพดาน:</b> รองพื้น <b>{currentCalc.ceilingPrimerGallons || 0} ก.ล.</b> • ทับหน้า <b>{currentCalc.ceilingTopGallons || 0} ก.ล.</b></span>
                        <span className="font-extrabold text-violet-700 dark:text-violet-300">รวม {currentCalc.ceilingTotalPaintGallons || 0} ก.ล. ({currentCalc.ceilingTotalPaintBuckets || 0} ถัง 5 ก.ล.)</span>
                      </div>
                    )}
                  </div>
                ) : rebarForm.materialCategory === 'area_sqm' ? (
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                    <div>พื้นที่เต็ม ({currentCalc.areaSides || 1} ด้าน): <b>{currentCalc.grossAreaSqm || 0} ตร.ม.</b></div>
                    <div>หักช่องเปิดรวม: <b className="text-rose-600">{currentCalc.totalDeductAreaSqm > 0 ? `-${currentCalc.totalDeductAreaSqm} ตร.ม.` : '0 ตร.ม.'}</b></div>
                    <div className="col-span-2 bg-indigo-50 dark:bg-indigo-950/40 p-2 rounded-xl border border-indigo-200 dark:border-indigo-800 flex items-center justify-between flex-wrap gap-2">
                      <span>พื้นที่สุทธิ: <b className="text-indigo-700 dark:text-indigo-300 text-sm font-extrabold">{currentCalc.netAreaSqm || 0} ตร.ม.</b></span>
                      <span>รวมเผื่อ ({currentCalc.areaWastePercent || 0}%): <b className="text-emerald-700 dark:text-emerald-300 text-sm font-extrabold">{currentCalc.totalAreaSqm || 0} ตร.ม.</b></span>
                    </div>
                  </div>
                ) : rebarForm.materialCategory === 'plate' ? (
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                    <div>รวมแผ่นเพลท: <b className="text-purple-600 dark:text-purple-400">{rebarForm.quantity} แผ่น</b></div>
                    <div>น้ำหนักเพลทรวม: <b>{currentCalc.totalPlateWeightKg} กก.</b></div>
                    <div>รวม J-Bolt ทั้งหมด: <b className="text-indigo-600 font-bold">{currentCalc.totalJBolts} ตัว</b> ({currentCalc.totalJBoltWeightKg} กก.)</div>
                    <div>รวมหัวน็อต: <b>{currentCalc.totalNuts} ตัว</b> | แหวน: <b>{currentCalc.totalWashers} ตัว</b></div>
                    <div className="col-span-2 pt-1 border-t border-emerald-200 dark:border-emerald-800 font-bold text-emerald-800 dark:text-emerald-300">
                      น้ำหนักรวมทั้งหมด (เพลท + J-Bolt): {currentCalc.totalWeightKg} กก. ({(currentCalc.totalWeightKg / 1000).toFixed(3)} ตัน)
                    </div>
                  </div>
                ) : rebarForm.materialCategory === 'pvc' && rebarForm.subCategory === 'fitting' ? (
                  <div className="text-[11px] text-slate-700 dark:text-slate-300">
                    <div>รวมจำนวนอุปกรณ์: <b className="text-cyan-600 font-bold">{rebarForm.quantity} ชิ้น</b></div>
                    <div>ชนิดอุปกรณ์: <b>{rebarForm.rebarType}</b></div>
                  </div>
                ) : rebarForm.enableComboCut && comboPreview ? (
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                    <div>
                      ตัดผสมต่อเส้น: <b className="text-indigo-700 dark:text-indigo-300">{currentCalc.piecesPerBar}×{rebarForm.cutLength}ม. + {comboPreview.comboPerBar}×{comboPreview.comboLen}ม.</b>
                    </div>
                    <div>ใช้เหล็กมาตรฐานรวม: <b className="text-emerald-600 dark:text-emerald-400 font-bold">{currentCalc.standardBarsNeeded} เส้น</b></div>
                    <div>รายการที่ 2 ได้เพิ่ม: <b className="text-indigo-600 dark:text-indigo-400">{comboPreview.comboTotalQty} ท่อน ({comboPreview.comboCutMeters} ม.)</b></div>
                    <div>เศษสุทธิหลังตัดผสม: <b className={comboPreview.finalOffcutQty === 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 font-bold'}>{comboPreview.finalOffcutDisplay}</b></div>
                    <div className="col-span-2 pt-1 border-t border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 flex-wrap">
                      <span>น้ำหนักรวม 2 รายการ: <b className="text-indigo-600 dark:text-indigo-400">{comboPreview.combinedWeightKg} กก.</b> ({(comboPreview.combinedWeightKg / 1000).toFixed(3)} ตัน)</span>
                      <span className="text-emerald-700 dark:text-emerald-300 font-extrabold">ประหยัดเหล็กใหม่ {comboPreview.savedStandardBars} เส้น!</span>
                    </div>
                  </div>
                ) : rebarForm.isReusedOffcut && currentCalc.overflowQuantity > 0 ? (
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                    <div>
                      ใช้จากเศษสต็อก: <b className="text-emerald-600 dark:text-emerald-400">{currentCalc.offcutPiecesUsed} ท่อน</b>
                    </div>
                    <div>
                      ส่วนเกินต้องตัดใหม่: <b className="text-indigo-600 dark:text-indigo-400">{currentCalc.overflowQuantity} ท่อน ({currentCalc.piecesPerBar} ท่อน/เส้น)</b>
                    </div>
                    <div>
                      ต้องเปิดเส้นมาตรฐาน ({rebarForm.standardLength}ม.): <b className="text-emerald-600 dark:text-emerald-400 font-bold">{currentCalc.standardBarsNeeded} เส้น</b>
                    </div>
                    <div>
                      เศษเหลือจากเส้นใหม่: <b className="text-amber-600 font-bold">{currentCalc.offcutDisplay}</b>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-emerald-200 dark:border-emerald-800">
                      น้ำหนักวัสดุตัดใช้รวมทั้งหมด ({rebarForm.quantity} ท่อน): <b className="text-indigo-600 dark:text-indigo-400">{currentCalc.totalWeightKg} กก.</b> ({(currentCalc.totalWeightKg / 1000).toFixed(3)} ตัน)
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                    <div>
                      ตัดได้ต่อเส้น: <b>{currentCalc.piecesPerBar} ท่อน</b>
                      {rebarForm.useCustomPiecesPerBar && !rebarForm.isReusedOffcut && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                          กำหนดเอง
                        </span>
                      )}
                    </div>
                    <div>ต้องใช้เส้นมาตรฐาน: <b className="text-emerald-600 dark:text-emerald-400 font-bold">{currentCalc.standardBarsNeeded} เส้น</b></div>
                    <div>เศษเหลือต่อเส้น: <b className="text-amber-600 font-bold">{currentCalc.offcutDisplay || `${currentCalc.offcutPerBar} ม.`}</b></div>
                    <div>จำนวนท่อนเศษที่เกิด: <b className="text-amber-600 font-bold">{currentCalc.offcutQuantity || 0} ท่อน</b></div>
                    <div className="col-span-2">
                      น้ำหนักวัสดุตัดใช้: <b className="text-indigo-600 dark:text-indigo-400">{currentCalc.totalWeightKg} กก.</b> ({(currentCalc.totalWeightKg / 1000).toFixed(3)} ตัน)
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRebarEditorOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md shadow-emerald-600/20"
                >
                  {editingRebarItem ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: MESSAGE DETAIL MODAL
         ======================================================== */}
      {selectedMessage && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-500" /> รายละเอียดข้อความจ้างงาน
              </h3>
              <button onClick={() => setSelectedMessage(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{selectedMessage.name}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                    selectedMessage.status === 'unread' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {selectedMessage.status === 'unread' ? 'ยังไม่ได้ติดต่อ' : 'ติดต่อแล้ว'}
                  </span>
                </div>
                <div className="text-slate-500 text-[11px] space-y-1">
                  <div>ประเภทงาน: <b className="text-slate-800 dark:text-slate-200">{selectedMessage.projectType || 'ไม่ระบุ'}</b></div>
                  {selectedMessage.budget && <div>งบประมาณ: <b className="text-slate-800 dark:text-slate-200">{selectedMessage.budget}</b></div>}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {selectedMessage.phone ? (
                  <a
                    href={`tel:${selectedMessage.phone}`}
                    className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex flex-col items-center justify-center gap-1 text-center shadow"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>โทรหาลูกค้า</span>
                    <span className="text-[10px] font-normal opacity-90 truncate max-w-full">{selectedMessage.phone}</span>
                  </a>
                ) : <div className="p-2 rounded-xl bg-slate-100 text-slate-400 text-center text-[10px]">ไม่มีเบอร์โทร</div>}

                {selectedMessage.lineId ? (
                  <a
                    href={`https://line.me/R/ti/p/~${selectedMessage.lineId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-[#06C755] text-white font-semibold flex flex-col items-center justify-center gap-1 text-center shadow"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>ทัก LINE</span>
                    <span className="text-[10px] font-normal opacity-90 truncate max-w-full">{selectedMessage.lineId}</span>
                  </a>
                ) : <div className="p-2 rounded-xl bg-slate-100 text-slate-400 text-center text-[10px]">ไม่มี LINE</div>}

                {selectedMessage.email ? (
                  <a
                    href={`mailto:${selectedMessage.email}`}
                    className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex flex-col items-center justify-center gap-1 text-center shadow"
                  >
                    <Send className="w-4 h-4" />
                    <span>ส่งอีเมล</span>
                    <span className="text-[10px] font-normal opacity-90 truncate max-w-full">{selectedMessage.email}</span>
                  </a>
                ) : <div className="p-2 rounded-xl bg-slate-100 text-slate-400 text-center text-[10px]">ไม่มีอีเมล</div>}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">ข้อความรายละเอียดงาน</label>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {selectedMessage.message || 'ไม่มีข้อความเพิ่มเติม'}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  if (window.confirm('คุณต้องการลบข้อความนี้ใช่หรือไม่?')) {
                    await api.deleteMessage(selectedMessage.id);
                    setMessages(messages.filter(m => m.id !== selectedMessage.id));
                    setSelectedMessage(null);
                    showFeedback('success', 'ลบข้อความเรียบร้อย');
                  }
                }}
                className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-xl font-medium"
              >
                ลบข้อความนี้
              </button>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="px-4 py-1.5 text-xs bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-xl font-semibold"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: PHOTO ZOOM LIGHTBOX
         ======================================================== */}
      {zoomPhotoUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
            <button
              onClick={() => setZoomPhotoUrl(null)}
              className="absolute -top-12 right-0 p-2 text-white hover:text-slate-300"
            >
              <X className="w-7 h-7" />
            </button>
            <img src={zoomPhotoUrl} alt="Zoom" className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl" />
            <div className="mt-3">
              <a
                href={zoomPhotoUrl}
                download="site_photo.jpg"
                className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white text-xs rounded-xl backdrop-blur-sm flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> ดาวน์โหลดรูปภาพต้นฉบับ
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: SITE LOG EDITOR
         ======================================================== */}
      {isSiteLogEditorOpen && editingSiteLog && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {editingSiteLog.id ? 'แก้ไขบันทึกตรวจงาน' : 'เพิ่มบันทึกตรวจงานก่อสร้างใหม่'}
              </h3>
              <button onClick={() => setIsSiteLogEditorOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSiteLog} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">หัวข้อบันทึกงาน</label>
                  <input
                    type="text"
                    required
                    value={editingSiteLog.title}
                    onChange={(e) => setEditingSiteLog({ ...editingSiteLog, title: e.target.value })}
                    placeholder="เช่น ตรวจสอบรอยร้าวผนังห้องโถง"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">หมวดหมู่งาน</label>
                  <select
                    value={editingSiteLog.category}
                    onChange={(e) => setEditingSiteLog({ ...editingSiteLog, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="งานโครงสร้าง">งานโครงสร้าง</option>
                    <option value="งานสถาปัตย์">งานสถาปัตย์</option>
                    <option value="งานระบบไฟฟ้า-ประปา">งานระบบไฟฟ้า-ประปา</option>
                    <option value="งานตรวจแก้งาน (Defect)">งานตรวจแก้งาน (Defect)</option>
                    <option value="การส่งมอบงาน">การส่งมอบงาน</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">วันที่ทำงาน</label>
                  <input
                    type="date"
                    value={editingSiteLog.workDate}
                    onChange={(e) => setEditingSiteLog({ ...editingSiteLog, workDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">เวลา</label>
                  <input
                    type="time"
                    value={editingSiteLog.workTime}
                    onChange={(e) => setEditingSiteLog({ ...editingSiteLog, workTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">ชื่อสถานที่</label>
                  <input
                    type="text"
                    value={editingSiteLog.locationName}
                    onChange={(e) => setEditingSiteLog({ ...editingSiteLog, locationName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              {/* GPS Coordinates */}
              <div>
                <label className="block text-xs font-semibold mb-1">พิกัด GPS แผนที่</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingSiteLog.gpsLocation}
                    onChange={(e) => setEditingSiteLog({ ...editingSiteLog, gpsLocation: e.target.value })}
                    placeholder="เช่น 13.7563, 100.5018"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleGetCurrentGPS}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{gpsLoading ? 'กำลังดึง...' : 'ปักหมุดตำแหน่งฉัน'}</span>
                  </button>
                </div>
              </div>

              {/* Dimensions */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">กว้าง (ซม./ม.)</label>
                  <input
                    type="text"
                    value={editingSiteLog.dimensions?.width || ''}
                    onChange={(e) => setEditingSiteLog({
                      ...editingSiteLog,
                      dimensions: { ...(editingSiteLog.dimensions || {}), width: e.target.value }
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">ยาว (ซม./ม.)</label>
                  <input
                    type="text"
                    value={editingSiteLog.dimensions?.length || ''}
                    onChange={(e) => setEditingSiteLog({
                      ...editingSiteLog,
                      dimensions: { ...(editingSiteLog.dimensions || {}), length: e.target.value }
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">หนา / ลึก</label>
                  <input
                    type="text"
                    value={editingSiteLog.dimensions?.thickness || ''}
                    onChange={(e) => setEditingSiteLog({
                      ...editingSiteLog,
                      dimensions: { ...(editingSiteLog.dimensions || {}), thickness: e.target.value }
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">รายละเอียดการตรวจพบ</label>
                <textarea
                  rows={2}
                  value={editingSiteLog.description}
                  onChange={(e) => setEditingSiteLog({ ...editingSiteLog, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">แผนการแก้ไข / ดำเนินการ</label>
                <input
                  type="text"
                  value={editingSiteLog.actionTaken}
                  onChange={(e) => setEditingSiteLog({ ...editingSiteLog, actionTaken: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              {/* Photos upload with Ultra Compression returning String dataUrl */}
              <div>
                <label className="block text-xs font-semibold mb-1">รูปถ่ายหน้างาน (บีบอัดอัตโนมัติ)</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (!files.length) return;
                    setCompressing(true);
                    try {
                      const compressed = await Promise.all(
                        files.map(f => compressUltraCompact(f, 1600, 1200, 0.8))
                      );
                      setEditingSiteLog(prev => ({
                        ...prev,
                        images: [...(prev.images || []), ...compressed]
                      }));
                    } catch (err) {
                      alert('บีบอัดรูปไม่สำเร็จ: ' + err.message);
                    } finally {
                      setCompressing(false);
                    }
                  }}
                  className="text-xs"
                />
                {compressing && <p className="text-emerald-600 text-[11px] mt-1">กำลังบีบอัดรูปภาพ...</p>}

                {editingSiteLog.images && editingSiteLog.images.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pt-2">
                    {editingSiteLog.images.map((img, i) => {
                      const src = getImgSrc(img);
                      return (
                        <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border flex-shrink-0 group">
                          <img src={src} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setEditingSiteLog(prev => ({
                              ...prev,
                              images: prev.images.filter((_, idx) => idx !== i)
                            }))}
                            className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingSiteLog.isPublic}
                  onChange={(e) => setEditingSiteLog({ ...editingSiteLog, isPublic: e.target.checked })}
                  className="rounded text-emerald-600 w-4 h-4"
                />
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                  เปิดให้ผู้ชมเว็บไซต์เห็นและเขียนข้อเสนอแนะ / กดติชมได้
                </span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSiteLogEditorOpen(false)}
                  className="px-4 py-2 border rounded-xl"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-semibold"
                >
                  บันทึกรายการ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: PROJECT EDITOR
         ======================================================== */}
      {isEditorOpen && editingProject && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {editingProject.id ? 'แก้ไขข้อมูลผลงาน' : 'เพิ่มผลงานใหม่'}
              </h3>
              <button onClick={() => setIsEditorOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                const payload = {
                  ...editingProject,
                  coverImage: getImgSrc(editingProject.coverImage) || getImgSrc(editingProject.images?.[0]) || '',
                  images: (editingProject.images || []).map(img => getImgSrc(img)).filter(Boolean)
                };
                if (editingProject.id) {
                  await api.updateProject(editingProject.id, payload);
                  showFeedback('success', 'แก้ไขผลงานเรียบร้อยแล้ว');
                } else {
                  await api.createProject(payload);
                  showFeedback('success', 'เพิ่มผลงานใหม่เรียบร้อยแล้ว');
                }
                setIsEditorOpen(false);
                setEditingProject(null);
                loadAllData();
              } catch (err) {
                showFeedback('error', 'บันทึกไม่สำเร็จ: ' + err.message);
              }
            }} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">ชื่อผลงาน</label>
                  <input
                    type="text"
                    required
                    value={editingProject.title}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">หมวดหมู่</label>
                  <select
                    value={editingProject.category}
                    onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {categories.map((c, i) => (
                      <option key={i} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">คำอธิบายผลงาน</label>
                <textarea
                  rows={3}
                  value={editingProject.description}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">รูปภาพผลงาน (บีบอัดอัตโนมัติ)</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (!files.length) return;
                    setCompressing(true);
                    try {
                      const compressed = await Promise.all(
                        files.map(f => compressUltraCompact(f, 1920, 1080, 0.82))
                      );
                      setEditingProject(prev => {
                        const nextImages = [...(prev.images || []), ...compressed];
                        return {
                          ...prev,
                          images: nextImages,
                          coverImage: prev.coverImage || nextImages[0] || ''
                        };
                      });
                    } catch (err) {
                      alert('บีบอัดรูปไม่สำเร็จ: ' + err.message);
                    } finally {
                      setCompressing(false);
                    }
                  }}
                  className="text-xs"
                />
                {compressing && <p className="text-emerald-600 text-[11px] mt-1">กำลังบีบอัดรูปภาพ...</p>}

                {editingProject.images && editingProject.images.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pt-2">
                    {editingProject.images.map((img, i) => {
                      const src = getImgSrc(img);
                      return (
                        <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border flex-shrink-0 group">
                          <img src={src} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setEditingProject(prev => ({
                              ...prev,
                              images: prev.images.filter((_, idx) => idx !== i)
                            }))}
                            className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 border rounded-xl"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-semibold"
                >
                  บันทึกผลงาน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
