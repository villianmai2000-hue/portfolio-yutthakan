import React, { useState, useMemo, useEffect } from 'react';
import {
  FileSpreadsheet, Printer, Save, Trash2, Plus, CheckCircle, AlertTriangle,
  ShieldAlert, Sparkles, Compass, Ruler, Layers, Info, RotateCcw, Copy,
  ArrowRight, ChevronDown, ChevronUp, Calculator, BookmarkCheck
} from 'lucide-react';
import {
  DESIGN_CODES,
  REBAR_BARS,
  PILE_SHAPES,
  ECCENTRIC_PILE_PRESETS,
  generateDefaultPiles,
  calculateEccentricPile
} from '../utils/eccentricPileEngine.js';
import { api } from '../utils/api.js';

const STORAGE_KEY = 'yutthakan_eccentric_pile_saved_v1';

function StatusBadge({ ok, okText = 'OK (ผ่าน)', ngText = 'NG (ไม่ผ่าน)' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
        ok
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
      }`}
    >
      {ok ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
      {ok ? okText : ngText}
    </span>
  );
}

// ============================================================================
// Interactive 2D Plan & Section Blueprint SVG (Auto-scales to real cm!)
// ============================================================================
function EccentricPileDiagram({ res }) {
  const [view, setView] = useState('both'); // 'both' | 'plan' | 'section'
  const { geometry: g, materials: m, eccentricity: ecc, piles, strap, input } = res;

  // --- PLAN VIEW GEOMETRY ---
  const planSvg = useMemo(() => {
    const padX = Math.max(g.newCapL * 0.25, 38);
    const padY = Math.max(g.newCapB * 0.28, 38);
    const minX = Math.min(-g.capL / 2, g.xMinReq) - padX;
    const maxX = Math.max(g.capL / 2, g.xMaxReq) + padX;
    const minY = Math.min(-g.capB / 2, g.yMinReq) - padY;
    const maxY = Math.max(g.capB / 2, g.yMaxReq) + padY;
    const spanX = Math.max(maxX - minX, 80);
    const spanY = Math.max(maxY - minY, 80);

    const W = 500;
    const H = 310;
    const scale = Math.min((W - 76) / spanX, (H - 68) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const sx = (xCm) => W / 2 + (xCm - midX) * scale;
    const sy = (yCm) => H / 2 - (yCm - midY) * scale; // CAD +Y upwards!

    const pileDrawR = (m.D / 2) * scale;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
        {/* Subtle blueprint grid */}
        <defs>
          <pattern id="epGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.7" />
          </pattern>
          <marker id="arrowAmber" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
          </marker>
        </defs>
        <rect width={W} height={H} fill="url(#epGrid)" />

        {/* Center Axes X & Y through Column (0,0) */}
        <line x1={18} y1={sy(0)} x2={W - 18} y2={sy(0)} stroke="#475569" strokeWidth="0.9" strokeDasharray="5 4" />
        <line x1={sx(0)} y1={16} x2={sx(0)} y2={H - 16} stroke="#475569" strokeWidth="0.9" strokeDasharray="5 4" />
        <text x={W - 26} y={sy(0) - 5} fill="#94a3b8" fontSize="10" fontWeight="bold">+X</text>
        <text x={sx(0) + 5} y={24} fill="#94a3b8" fontSize="10" fontWeight="bold">+Y</text>

        {/* Enlarged New Pile Cap */}
        <rect
          x={sx(g.xMinReq)}
          y={sy(g.yMaxReq)}
          width={g.newCapL * scale}
          height={g.newCapB * scale}
          fill="rgba(16, 185, 129, 0.12)"
          stroke="#10b981"
          strokeWidth="2"
        />

        {/* Original Pile Cap (Dashed) */}
        <rect
          x={sx(-g.capL / 2)}
          y={sy(g.capB / 2)}
          width={g.capL * scale}
          height={g.capB * scale}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.2"
          strokeDasharray="5 3"
        />

        {/* Original Pile Positions (Dashed Gray) */}
        {piles.map((p) => {
          const cx0 = sx(p.x0);
          const cy0 = sy(p.y0);
          return (
            <g key={`orig-${p.id}`}>
              {input.pileShape === 'round' ? (
                <circle cx={cx0} cy={cy0} r={pileDrawR} fill="none" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
              ) : (
                <rect
                  x={cx0 - pileDrawR}
                  y={cy0 - pileDrawR}
                  width={pileDrawR * 2}
                  height={pileDrawR * 2}
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="1.1"
                  strokeDasharray="3 3"
                />
              )}
              {/* Shift arrow from original to actual */}
              {p.shiftTotal > 0.2 && (
                <line
                  x1={cx0}
                  y1={cy0}
                  x2={sx(p.x)}
                  y2={sy(p.y)}
                  stroke="#f59e0b"
                  strokeWidth="1.6"
                  markerEnd="url(#arrowAmber)"
                />
              )}
            </g>
          );
        })}

        {/* Actual Shifted Piles (Emerald OK / Rose NG) */}
        {piles.map((p) => {
          const cxA = sx(p.x);
          const cyA = sy(p.y);
          const fill = p.isOk ? 'rgba(56, 189, 248, 0.25)' : 'rgba(244, 63, 94, 0.30)';
          const stroke = p.isOk ? '#38bdf8' : '#fb7185';
          return (
            <g key={`act-${p.id}`}>
              {input.pileShape === 'round' ? (
                <circle cx={cxA} cy={cyA} r={pileDrawR} fill={fill} stroke={stroke} strokeWidth="2" />
              ) : (
                <rect
                  x={cxA - pileDrawR}
                  y={cyA - pileDrawR}
                  width={pileDrawR * 2}
                  height={pileDrawR * 2}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2"
                />
              )}
              <circle cx={cxA} cy={cyA} r="2.2" fill={stroke} />
              <text x={cxA} y={cyA - pileDrawR - 5} textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="bold">
                P{p.id} ({p.Rserv}t)
              </text>
            </g>
          );
        })}

        {/* Column Pedestal at (0,0) */}
        <rect
          x={sx(-g.cx / 2)}
          y={sy(g.cy / 2)}
          width={g.cx * scale}
          height={g.cy * scale}
          fill="rgba(168, 85, 247, 0.28)"
          stroke="#c084fc"
          strokeWidth="2"
        />
        <text x={sx(0)} y={sy(0) + 3} textAnchor="middle" fill="#f3e8ff" fontSize="9" fontWeight="bold">
          เสา {g.cx}×{g.cy}
        </text>

        {/* Pile Group CG Crosshair */}
        <g>
          <line x1={sx(ecc.xCG) - 6} y1={sy(ecc.yCG) - 6} x2={sx(ecc.xCG) + 6} y2={sy(ecc.yCG) + 6} stroke="#facc15" strokeWidth="2" />
          <line x1={sx(ecc.xCG) - 6} y1={sy(ecc.yCG) + 6} x2={sx(ecc.xCG) + 6} y2={sy(ecc.yCG) - 6} stroke="#facc15" strokeWidth="2" />
          <text x={sx(ecc.xCG) + 9} y={sy(ecc.yCG) + 12} fill="#fde047" fontSize="9" fontWeight="bold">
            CG ({ecc.xCG}, {ecc.yCG})
          </text>
        </g>

        {/* Dimension Annotations for Enlarged Cap Lnew & Bnew */}
        {/* Bottom Horizontal Dimension (Lnew) */}
        <line x1={sx(g.xMinReq)} y1={sy(g.yMinReq) + 18} x2={sx(g.xMaxReq)} y2={sy(g.yMinReq) + 18} stroke="#34d399" strokeWidth="1.2" />
        <line x1={sx(g.xMinReq)} y1={sy(g.yMinReq) + 4} x2={sx(g.xMinReq)} y2={sy(g.yMinReq) + 23} stroke="#34d399" strokeWidth="1" />
        <line x1={sx(g.xMaxReq)} y1={sy(g.yMinReq) + 4} x2={sx(g.xMaxReq)} y2={sy(g.yMinReq) + 23} stroke="#34d399" strokeWidth="1" />
        <text x={(sx(g.xMinReq) + sx(g.xMaxReq)) / 2} y={sy(g.yMinReq) + 31} textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="bold">
          Lใหม่ = {g.newCapL} ซม. {g.capExpanded ? `(เดิม ${g.capL})` : '(เท่าเดิม)'}
        </text>

        {/* Right Vertical Dimension (Bnew) */}
        <line x1={sx(g.xMaxReq) + 16} y1={sy(g.yMaxReq)} x2={sx(g.xMaxReq) + 16} y2={sy(g.yMinReq)} stroke="#34d399" strokeWidth="1.2" />
        <line x1={sx(g.xMaxReq) + 4} y1={sy(g.yMaxReq)} x2={sx(g.xMaxReq) + 21} y2={sy(g.yMaxReq)} stroke="#34d399" strokeWidth="1" />
        <line x1={sx(g.xMaxReq) + 4} y1={sy(g.yMinReq)} x2={sx(g.xMaxReq) + 21} y2={sy(g.yMinReq)} stroke="#34d399" strokeWidth="1" />
        <text
          x={sx(g.xMaxReq) + 30}
          y={(sy(g.yMaxReq) + sy(g.yMinReq)) / 2}
          textAnchor="middle"
          fill="#6ee7b7"
          fontSize="10"
          fontWeight="bold"
          transform={`rotate(-90 ${sx(g.xMaxReq) + 30} ${(sy(g.yMaxReq) + sy(g.yMinReq)) / 2})`}
        >
          Bใหม่ = {g.newCapB} ซม.
        </text>

        {/* Legend Top-Left */}
        <text x={12} y={17} fill="#e2e8f0" fontSize="10.5" fontWeight="bold">แปลนฐานราก (Plan View — สเกลจริง ซม.)</text>
        <g fontSize="8.5" fill="#cbd5e1">
          <rect x={12} y={H - 22} width="9" height="9" fill="none" stroke="#94a3b8" strokeDasharray="2 1" />
          <text x={25} y={H - 14}>ฐาน/เข็มเดิม</text>
          <rect x={88} y={H - 22} width="9" height="9" fill="rgba(16,185,129,0.2)" stroke="#10b981" />
          <text x={101} y={H - 14}>ฐานขยายใหม่</text>
          <rect x={170} y={H - 22} width="9" height="9" fill="rgba(56,189,248,0.3)" stroke="#38bdf8" />
          <text x={183} y={H - 14}>เข็มจริง (OK)</text>
          <rect x={252} y={H - 22} width="9" height="9" fill="rgba(244,63,94,0.3)" stroke="#fb7185" />
          <text x={265} y={H - 14}>เข็มเกินเกณฑ์ (NG)</text>
        </g>
      </svg>
    );
  }, [g, m, ecc, piles, input.pileShape]);

  // --- SECTION VIEW (With optional Strap Beam!) ---
  const sectionSvg = useMemo(() => {
    const W = 500;
    const H = 265;
    if (strap) {
      // Strap Beam Elevation connecting Eccentric Footing -> Adjacent Footing
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x={14} y={18} fill="#e2e8f0" fontSize="10.5" fontWeight="bold">
            รูปตัดคานร่วมเชื่อมฐานข้างเคียง (Strap Beam Section)
          </text>
          {/* Soil / Grade line */}
          <line x1={16} y1={85} x2={W - 16} y2={85} stroke="#64748b" strokeWidth="1" strokeDasharray="4 3" />
          <text x={W - 78} y={80} fill="#94a3b8" fontSize="8.5">ระดับดินถม</text>

          {/* Left Column (Eccentric) */}
          <rect x={95} y={40} width={28} height={95} fill="rgba(168,85,247,0.25)" stroke="#c084fc" strokeWidth="1.6" />
          <text x={109} y={34} textAnchor="middle" fill="#e9d5ff" fontSize="9.5" fontWeight="bold">P={strap.Pecc_s}t</text>

          {/* Right Column (Adjacent) */}
          <rect x={375} y={40} width={28} height={95} fill="rgba(168,85,247,0.2)" stroke="#c084fc" strokeWidth="1.6" />
          <text x={389} y={34} textAnchor="middle" fill="#e9d5ff" fontSize="9.5" fontWeight="bold">Padj={strap.Padj_s}t</text>

          {/* Strap Beam connecting both caps */}
          <rect x={123} y={135} width={252} height={42} fill="rgba(245,158,11,0.18)" stroke="#f59e0b" strokeWidth="2" />
          <line x1={123} y1={142} x2={375} y2={142} stroke="#ef4444" strokeWidth="1.8" />
          <line x1={123} y1={170} x2={375} y2={170} stroke="#38bdf8" strokeWidth="1.4" />
          <text x={249} y={159} textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="bold">
            STRAP BEAM {strap.bStrap}×{strap.hStrap} ({strap.topBars}-{strap.topSize} / {strap.stirSize}@{strap.stirSpace})
          </text>

          {/* Left Eccentric Pile Cap (shifted slightly left) */}
          <rect x={44} y={135} width={118} height={48} fill="rgba(16,185,129,0.18)" stroke="#10b981" strokeWidth="2" />
          {/* Left Piles */}
          <rect x={60} y={183} width={20} height={46} fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x={122} y={183} width={20} height={46} fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth="1.5" />
          <text x={101} y={244} textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="bold">
            Recc={strap.Recc_s}t ({strap.rPileEccAfter}t/ต้น)
          </text>

          {/* Right Adjacent Pile Cap */}
          <rect x={346} y={135} width={86} height={48} fill="rgba(148,163,184,0.15)" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x={360} y={183} width={20} height={46} fill="rgba(148,163,184,0.2)" stroke="#94a3b8" strokeWidth="1.4" />
          <rect x={398} y={183} width={20} height={46} fill="rgba(148,163,184,0.2)" stroke="#94a3b8" strokeWidth="1.4" />
          <text x={389} y={244} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="bold">
            Radj={strap.Radj_s}t ({strap.rPileAdjAfter}t/ต้น)
          </text>

          {/* Span & Support Dimension */}
          <line x1={109} y1={62} x2={389} y2={62} stroke="#38bdf8" strokeWidth="1.2" />
          <text x={249} y={56} textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="bold">
            Lspan = {strap.spanM} ม. (ระยะรองรับจริง = {strap.LsupportM} ม. | e = {strap.eStrapM} ม.)
          </text>
          <text x={249} y={205} textAnchor="middle" fill="#fbbf24" fontSize="9.5">
            Mu = {strap.Mmax_u} t-m (φMn = {strap.strapFlex.phiMn}) | Vu = {strap.Vspan_u}t (φVn = {strap.phiVn_strap})
          </text>
        </svg>
      );
    }

    // Standard Pile Cap Cross-Section along X-axis
    const capDrawW = 280;
    const scaleX = capDrawW / Math.max(g.newCapL, 60);
    const capDrawH = Math.max(58, Math.min(98, g.capH * scaleX * 1.05));
    const capLeft = (W - capDrawW) / 2;
    const capTop = 102;
    const capBot = capTop + capDrawH;
    const colW = Math.max(26, g.cx * scaleX);
    const colX = capLeft + (0 - g.xMinReq) * scaleX - colW / 2;
    const pileW = Math.max(18, m.D * scaleX);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
        <text x={14} y={18} fill="#e2e8f0" fontSize="10.5" fontWeight="bold">
          รูปตัดฐานราก (Section View — แกน X)
        </text>

        {/* Pedestal Column */}
        <rect x={colX} y={36} width={colW} height={capTop - 36} fill="rgba(168,85,247,0.22)" stroke="#c084fc" strokeWidth="1.8" />
        <text x={colX + colW / 2} y={30} textAnchor="middle" fill="#e9d5ff" fontSize="9.5" fontWeight="bold">
          Pserv = {res.loads.P_serv} ตัน (Pu = {res.loads.P_u} ตัน)
        </text>

        {/* Pile Cap Body */}
        <rect x={capLeft} y={capTop} width={capDrawW} height={capDrawH} fill="rgba(16,185,129,0.14)" stroke="#10b981" strokeWidth="2" />

        {/* Lean concrete + Sand */}
        <rect x={capLeft - 8} y={capBot} width={capDrawW + 16} height={7} fill="#475569" opacity="0.7" />
        <rect x={capLeft - 14} y={capBot + 7} width={capDrawW + 28} height={9} fill="#92400e" opacity="0.45" />
        <text x={capLeft + capDrawW + 18} y={capBot + 8} fill="#94a3b8" fontSize="8">คอนกรีตหยาบ 5 ซม.</text>
        <text x={capLeft + capDrawW + 18} y={capBot + 18} fill="#d97706" fontSize="8">ทรายอัดแน่น 10 ซม.</text>

        {/* Main Rebar Bottom & Optional Top Cage */}
        <polyline
          points={`${capLeft + 10},${capTop + 14} ${capLeft + 10},${capBot - 12} ${capLeft + capDrawW - 10},${capBot - 12} ${capLeft + capDrawW - 10},${capTop + 14}`}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.2"
        />
        {input.topBottomCage && (
          <line x1={capLeft + 10} y1={capTop + 14} x2={capLeft + capDrawW - 10} y2={capTop + 14} stroke="#38bdf8" strokeWidth="2" />
        )}
        {/* Rebar callout */}
        <text x={capLeft + capDrawW / 2} y={capBot - 17} textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">
          เหล็กหลัก X: {input.rebarXCount}-{input.rebarXSize} | Y: {input.rebarYCount}-{input.rebarYSize}
        </text>

        {/* Shifted Piles projected onto X-section */}
        {piles.slice(0, 6).map((p) => {
          const px = capLeft + (p.x - g.xMinReq) * scaleX;
          return (
            <g key={`sec-p-${p.id}`}>
              <rect
                x={px - pileW / 2}
                y={capBot - 10}
                width={pileW}
                height={52}
                fill={p.isOk ? 'rgba(56,189,248,0.22)' : 'rgba(244,63,94,0.28)'}
                stroke={p.isOk ? '#38bdf8' : '#fb7185'}
                strokeWidth="1.6"
              />
              <text x={px} y={capBot + 54} textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="bold">
                P{p.id}
              </text>
            </g>
          );
        })}

        {/* Height Dimension H & d */}
        <line x1={capLeft - 18} y1={capTop} x2={capLeft - 18} y2={capBot} stroke="#facc15" strokeWidth="1.2" />
        <text x={capLeft - 24} y={(capTop + capBot) / 2 + 3} textAnchor="end" fill="#fde047" fontSize="9.5" fontWeight="bold">
          H={g.capH}
        </text>
        <text x={capLeft - 24} y={(capTop + capBot) / 2 + 15} textAnchor="end" fill="#94a3b8" fontSize="8.5">
          (d={g.d} ซม.)
        </text>

        {/* Bottom Span Label */}
        <text x={W / 2} y={H - 8} textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="bold">
          ขนาดฐานขยาย L = {g.newCapL} ซม. × B = {g.newCapB} ซม. × H = {g.capH} ซม. (เสาเข็ม {input.pileLabel || 'S'} {m.D} ซม.)
        </text>
      </svg>
    );
  }, [g, m, piles, strap, input, res.loads.P_serv, res.loads.P_u]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-emerald-500" />
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            แบบแปลนและรูปตัดจำลองอัตโนมัติ (อัปเดตสดตามค่าเยื้องศูนย์)
          </h4>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-bold">
          {[
            { id: 'both', label: 'ดูคู่กัน' },
            { id: 'plan', label: 'แปลนฐานราก' },
            { id: 'section', label: strap ? 'รูปตัดคานร่วม' : 'รูปตัดฐาน' }
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setView(btn.id)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                view === btn.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-3 ${view === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
        {(view === 'both' || view === 'plan') && planSvg}
        {(view === 'both' || view === 'section') && sectionSvg}
      </div>
    </div>
  );
}

// ============================================================================
// Main Eccentric Pile Cap & Strap Beam Calculator Component
// ============================================================================
export default function EccentricPileCalculator({ showFeedback }) {
  const [form, setForm] = useState(() => ({ ...ECCENTRIC_PILE_PRESETS[0].data }));
  const [activePresetId, setActivePresetId] = useState(ECCENTRIC_PILE_PRESETS[0].id);
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [showAuditNotes, setShowAuditNotes] = useState(true);
  const [savedCases, setSavedCases] = useState(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCases));
      }
    } catch {}
  }, [savedCases]);

  const res = useMemo(() => calculateEccentricPile(form), [form]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const applyPatch = (patch, label) => {
    setForm((prev) => ({ ...prev, ...patch }));
    showFeedback?.('success', `ปรับค่าอัตโนมัติเรียบร้อย: ${label}`);
  };

  const loadPreset = (preset) => {
    setForm({
      ...preset.data,
      piles: preset.data.piles.map((p) => ({ ...p })),
      calcDate: new Date().toISOString().slice(0, 10)
    });
    setActivePresetId(preset.id);
    showFeedback?.('success', `โหลดตัวอย่าง "${preset.name}" เรียบร้อย — ปรับแก้ไขค่าได้ทันที!`);
  };

  const handleSetPileCount = (count) => {
    const newPiles = generateDefaultPiles(count, Number(form.pileSizeCm) || 26);
    const s = Math.max(Math.round((Number(form.pileSizeCm) || 26) * 3), 75);
    const D = Number(form.pileSizeCm) || 26;
    // Suggest sensible default cap dimensions for the chosen pile count
    let nextL = form.capL;
    let nextB = form.capB;
    let nextDeduct = count === 1 ? 15 : 10;
    if (count === 1) { nextL = Math.max(70, D * 2 + 18); nextB = nextL; }
    else if (count === 2) { nextL = s + 2 * D; nextB = Math.max(60, D * 2 + 8); }
    else if (count === 3 || count === 4) { nextL = s + 2 * D; nextB = s + 2 * D; }
    else if (count >= 5) { nextL = s * 2 + 2 * D; nextB = s + 2 * D; }

    setForm((prev) => ({
      ...prev,
      piles: newPiles,
      capL: Math.round(nextL),
      capB: Math.round(nextB),
      effectiveDepthDeduction: nextDeduct,
      topBottomCage: count === 1
    }));
  };

  const updatePile = (idx, field, value) => {
    setForm((prev) => {
      const next = prev.piles.map((p, i) => (i === idx ? { ...p, [field]: value } : p));
      return { ...prev, piles: next };
    });
  };

  const addPileRow = () => {
    setForm((prev) => {
      const nextId = prev.piles.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
      return {
        ...prev,
        piles: [...prev.piles, { id: nextId, x0: 0, y0: 0, dx: 0, dy: 0 }]
      };
    });
  };

  const removePileRow = (idx) => {
    if (form.piles.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      piles: prev.piles.filter((_, i) => i !== idx).map((p, i) => ({ ...p, id: i + 1 }))
    }));
  };

  const handleSaveCase = () => {
    const id = `case-${Date.now()}`;
    const entry = {
      id,
      savedAt: new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }),
      footingName: form.footingName || `F${form.piles.length}E`,
      pileCount: form.piles.length,
      allOk: res.allCapChecksOk,
      data: { ...form, piles: form.piles.map((p) => ({ ...p })) }
    };
    setSavedCases((prev) => [entry, ...prev].slice(0, 20));
    showFeedback?.('success', `บันทึกรายการ "${entry.footingName}" ไว้ในเครื่องเรียบร้อย`);
  };

  const handleExportExcel = async () => {
    setExportingXlsx(true);
    try {
      const fileName = await api.exportEccentricPileXlsx(form);
      showFeedback?.('success', `ดาวน์โหลด Excel "${fileName}" สำเร็จ (พร้อมสูตรคำนวณจริงในเซลล์!)`);
    } catch (err) {
      showFeedback?.('error', 'ส่งออก Excel ไม่สำเร็จ: ' + err.message);
    } finally {
      setExportingXlsx(false);
    }
  };

  const handlePrintSheet = () => {
    window.print();
  };

  const verdictStyle =
    res.decision.actionLevel === 'OK_NO_CHANGE'
      ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
      : res.decision.actionLevel === 'EXPAND_AND_CHECK_STEEL'
      ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
      : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200';

  return (
    <div className="space-y-4">
      {/* =====================================================================
          HEADER & ACTION BAR
         ===================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-emerald-950 text-white p-4 rounded-2xl border border-slate-700/80 shadow-md">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
              รายการคำนวณฐานรากเสาเข็มเยื้องศูนย์ & คานร่วม (Strap Beam)
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
              {res.code.shortLabel}
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            คำนวณแม่นยำตามหลักวิศวกรรมจริง (1–9 ต้น, 2D Biaxial Tensor, แรงเฉือนทางเดียว/ทะลุ, ดัด, ระยะฝังยึด และคานร่วม) ส่งออก Excel พร้อมสูตรตรวจสอบได้ทุกเซลล์
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveCase}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-sky-400" /> บันทึกฐานนี้
          </button>
          <button
            type="button"
            onClick={handlePrintSheet}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" /> พิมพ์ / PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportingXlsx}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {exportingXlsx ? 'กำลังสร้างไฟล์ Excel...' : 'ดาวน์โหลด Excel (.xlsx)'}
          </button>
        </div>
      </div>

      {/* =====================================================================
          4 BUILT-IN REALISTIC EXAMPLES (วิเคราะห์และนำมาปรับแก้ไขได้ทันที)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
            <Sparkles className="w-4 h-4 text-amber-500" />
            เลือกตัวอย่างจริงเพื่อนำมาวิเคราะห์และปรับแก้ไข (กดโหลดแล้วแก้ตัวเลขได้เลย)
          </div>
          {savedCases.length > 0 && (
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <BookmarkCheck className="w-3.5 h-3.5" /> บันทึกไว้ {savedCases.length} รายการ
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
          {ECCENTRIC_PILE_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => loadPreset(preset)}
                className={`text-left p-2.5 rounded-xl border transition-all ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/40'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                    isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}>
                    {preset.badge}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                  {preset.name}
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {preset.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Saved User Footings Row */}
        {savedCases.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">ฐานที่บันทึกไว้:</span>
            {savedCases.map((sc) => (
              <div
                key={sc.id}
                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setForm({ ...sc.data, piles: sc.data.piles.map((p) => ({ ...p })) });
                    setActivePresetId(null);
                    showFeedback?.('info', `โหลดรายการ "${sc.footingName}" แล้ว`);
                  }}
                  className="font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-600"
                >
                  {sc.footingName} ({sc.pileCount} ต้น)
                </button>
                <span className={`w-2 h-2 rounded-full ${sc.allOk ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <button
                  type="button"
                  onClick={() => setSavedCases((prev) => prev.filter((x) => x.id !== sc.id))}
                  className="text-slate-400 hover:text-rose-500 ml-0.5"
                  title="ลบรายการนี้"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================================
          EXECUTIVE VERDICT BANNER + 4 KPI CARDS + 1-CLICK AUTO-FIX
         ===================================================================== */}
      <div className={`rounded-2xl border p-3.5 space-y-3 ${verdictStyle}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            {res.decision.actionLevel === 'OK_NO_CHANGE' ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : res.decision.actionLevel === 'EXPAND_AND_CHECK_STEEL' ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-extrabold">{res.decision.actionTitle}</div>
              <div className="text-xs opacity-90 mt-0.5">{res.decision.actionDetail}</div>
            </div>
          </div>
          <StatusBadge
            ok={res.allCapChecksOk}
            okText="โครงสร้างผ่านครบทุกข้อ (ALL OK)"
            ngText="มีรายการต้องปรับแก้ (CHECK NG)"
          />
        </div>

        {/* 4 Summary KPI Pills */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="bg-white/85 dark:bg-slate-900/80 rounded-xl p-2.5 border border-black/5 dark:border-white/10">
            <div className="text-[10.5px] font-bold text-slate-500">แรงเสาเข็มสูงสุด Rmax</div>
            <div className={`text-base font-extrabold mt-0.5 ${res.reactions.pileLoadOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {res.reactions.Rmax} <span className="text-xs font-semibold text-slate-500">/ {res.materials.pileAllow} ตัน</span>
            </div>
            <div className="text-[10px] text-slate-500">
              {res.reactions.maxOverloadPct > 0 ? `เพิ่ม +${res.reactions.maxOverloadPct}% จาก Psafe` : `อยู่ในกำลังปลอดภัย (${res.materials.pileSafe} ตัน)`}
            </div>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/80 rounded-xl p-2.5 border border-black/5 dark:border-white/10">
            <div className="text-[10.5px] font-bold text-slate-500">เยื้องศูนย์สูงสุด / จุด CG</div>
            <div className={`text-base font-extrabold mt-0.5 ${res.eccentricity.maxPileShift > res.materials.D ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
              {res.eccentricity.maxPileShift} <span className="text-xs font-semibold text-slate-500">/ {res.materials.D} ซม. (1D)</span>
            </div>
            <div className="text-[10px] text-slate-500">
              CG = ({res.eccentricity.xCG}, {res.eccentricity.yCG}) ซม.
            </div>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/80 rounded-xl p-2.5 border border-black/5 dark:border-white/10">
            <div className="text-[10.5px] font-bold text-slate-500">ขนาดฐานรากขยายใหม่</div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
              {res.geometry.newCapL} × {res.geometry.newCapB} <span className="text-xs font-semibold text-slate-500">× {res.geometry.capH} ซม.</span>
            </div>
            <div className="text-[10px] text-slate-500">
              {res.geometry.capExpanded ? `ขยายจากเดิม ${res.geometry.capL}×${res.geometry.capB} ซม. (ระยะขอบ ≥ ${res.geometry.minEdgeReq})` : 'ใช้ขนาดฐานเดิมได้'}
            </div>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/80 rounded-xl p-2.5 border border-black/5 dark:border-white/10">
            <div className="text-[10.5px] font-bold text-slate-500">คานร่วม / คานคอดิน</div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
              {res.strap
                ? `${res.strap.bStrap}×${res.strap.hStrap} ซม.`
                : res.loads.tieBeamMomentTotal_u > 0.05
                ? `M_tie = ${res.loads.tieBeamMomentTotal_u} t-m`
                : 'ไม่ต้องเสริมคานร่วม'}
            </div>
            <div className="text-[10px] text-slate-500">
              {res.strap
                ? `หลังใส่คานร่วม: ${res.strap.rPileEccAfter} ตัน/ต้น (${res.strap.allStrapOk ? 'OK' : 'NG'})`
                : 'เช็คโมเมนต์เข้าคานคอดินด้านล่าง'}
            </div>
          </div>
        </div>

        {/* 1-Click Auto-Fix Suggestions */}
        {res.suggestions.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {res.suggestions.map((sug, i) => (
              <div
                key={i}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border text-xs ${
                  sug.severity === 'critical'
                    ? 'bg-white/95 dark:bg-slate-900/95 border-rose-300 dark:border-rose-800 text-slate-800 dark:text-slate-100'
                    : sug.severity === 'warning'
                    ? 'bg-white/95 dark:bg-slate-900/95 border-amber-300 dark:border-amber-800 text-slate-800 dark:text-slate-100'
                    : 'bg-white/90 dark:bg-slate-900/90 border-sky-200 dark:border-sky-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <div>
                  <div className="font-extrabold">{sug.title}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{sug.detail}</div>
                </div>
                {sug.patch && (
                  <button
                    type="button"
                    onClick={() => applyPatch(sug.patch, sug.actionLabel)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shrink-0 shadow-sm transition-colors"
                  >
                    ✨ {sug.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================================
          MAIN 2-COLUMN WORKSPACE: LEFT = INPUTS | RIGHT = BLUEPRINT + REPORT
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ---------------- LEFT COLUMN: GUIDED INPUT FORMS (5 cols) ---------------- */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Card A: ข้อมูลโครงการ & มาตรฐานออกแบบ */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              1. ข้อมูลโครงการและมาตรฐานการออกแบบ
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">มาตรฐานการคำนวณ (Design Code)</label>
                <select
                  value={form.designCode}
                  onChange={(e) => updateField('designCode', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {Object.values(DESIGN_CODES).map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อฐานราก (Footing ID)</label>
                <input
                  type="text"
                  value={form.footingName}
                  onChange={(e) => updateField('footingName', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อโครงการ</label>
                <input
                  type="text"
                  value={form.projectName}
                  onChange={(e) => updateField('projectName', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ผู้ออกแบบ/คำนวณ</label>
                <input
                  type="text"
                  value={form.designerName}
                  onChange={(e) => updateField('designerName', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">วันที่คำนวณ</label>
                <input
                  type="date"
                  value={form.calcDate}
                  onChange={(e) => updateField('calcDate', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Card B: วัสดุ เสาเข็ม ฐานราก และน้ำหนักบรรทุก */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
            <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Ruler className="w-4 h-4 text-emerald-500" />
              2. วัสดุ เสาเข็ม ขนาดฐานราก และน้ำหนักบรรทุก
            </div>

            {/* Materials & Pile Spec */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">f'c (ksc)</label>
                <input type="number" step="10" value={form.fc} onChange={(e) => updateField('fc', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">fy (ksc)</label>
                <select value={form.fy} onChange={(e) => updateField('fy', Number(e.target.value))} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                  <option value={4000}>4000 (SD40)</option>
                  <option value={3000}>3000 (SD30)</option>
                  <option value={5000}>5000 (SD50)</option>
                  <option value={2400}>2400 (SR24)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อเสาเข็ม</label>
                <input type="text" value={form.pileLabel} onChange={(e) => updateField('pileLabel', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ขนาดเข็ม D (ซม.)</label>
                <input type="number" step="1" value={form.pileSizeCm} onChange={(e) => updateField('pileSizeCm', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">Psafe (ตัน/ต้น)</label>
                <input type="number" step="1" value={form.pileSafeLoad} onChange={(e) => updateField('pileSafeLoad', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ยอมเพิ่มได้ (%)</label>
                <input type="number" step="1" value={form.overloadAllowPct} onChange={(e) => updateField('overloadAllowPct', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
            </div>

            <div>
              <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">รูปทรงเสาเข็ม</label>
              <select value={form.pileShape} onChange={(e) => updateField('pileShape', e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                {PILE_SHAPES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Cap & Pedestal Geometry */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ตอม่อ cx (ซม.)</label>
                <input type="number" step="5" value={form.cx} onChange={(e) => updateField('cx', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ตอม่อ cy (ซม.)</label>
                <input type="number" step="5" value={form.cy} onChange={(e) => updateField('cy', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ขอบฐาน (×D)</label>
                <input type="number" step="0.1" value={form.edgeFactorD} onChange={(e) => updateField('edgeFactorD', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ฐานเดิม L (ซม.)</label>
                <input type="number" step="5" value={form.capL} onChange={(e) => updateField('capL', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ฐานเดิม B (ซม.)</label>
                <input type="number" step="5" value={form.capB} onChange={(e) => updateField('capB', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ความลึก H (ซม.)</label>
                <input type="number" step="5" value={form.capH} onChange={(e) => updateField('capH', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-indigo-700 dark:text-indigo-400" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">หักระยะ d (ซม.)</label>
                <input type="number" step="1" value={form.effectiveDepthDeduction} onChange={(e) => updateField('effectiveDepthDeduction', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">PD คงที่ (ตัน)</label>
                <input type="number" step="1" value={form.loadPD} onChange={(e) => updateField('loadPD', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/30 text-xs font-extrabold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">PL จร (ตัน)</label>
                <input type="number" step="1" value={form.loadPL} onChange={(e) => updateField('loadPL', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/30 text-xs font-extrabold" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.includeCapWeight !== false}
                  onChange={(e) => updateField('includeCapWeight', e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                รวมน้ำหนักฐานรากเอง (Wf = {res.geometry.newCapWeight} ตัน)
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.topBottomCage)}
                  onChange={(e) => updateField('topBottomCage', e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                เหล็กตะแกรงบน-ล่าง (ฐาน 1 ต้น)
              </label>
            </div>

            {/* Rebar Selection */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[10.5px] font-bold text-slate-500 mb-1">เหล็กเสริมแกน X (ตามยาว L)</div>
                <div className="flex items-center gap-1.5">
                  <input type="number" min="2" max="24" value={form.rebarXCount} onChange={(e) => updateField('rebarXCount', Number(e.target.value))} className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-center" />
                  <span className="text-xs font-bold text-slate-400">×</span>
                  <select value={form.rebarXSize} onChange={(e) => updateField('rebarXSize', e.target.value)} className="flex-1 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold">
                    {Object.keys(REBAR_BARS).filter((k) => k.startsWith('DB')).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[10.5px] font-bold text-slate-500 mb-1">เหล็กเสริมแกน Y (ตามกว้าง B)</div>
                <div className="flex items-center gap-1.5">
                  <input type="number" min="2" max="24" value={form.rebarYCount} onChange={(e) => updateField('rebarYCount', Number(e.target.value))} className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-center" />
                  <span className="text-xs font-bold text-slate-400">×</span>
                  <select value={form.rebarYSize} onChange={(e) => updateField('rebarYSize', e.target.value)} className="flex-1 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold">
                    {Object.keys(REBAR_BARS).filter((k) => k.startsWith('DB')).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Card C: ตารางพิกัดเสาเข็มและค่าเยื้องศูนย์จริงหน้างาน */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                3. พิกัดเสาเข็มเดิม & ค่าเยื้องศูนย์จริงหน้างาน (ซม.)
              </div>
              <button
                type="button"
                onClick={addPileRow}
                className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-100"
              >
                <Plus className="w-3 h-3" /> เพิ่มต้น
              </button>
            </div>

            {/* Quick Pile Count Buttons */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] font-bold text-slate-500 mr-1">จำนวนเข็ม:</span>
              {[1, 2, 3, 4, 5, 6].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleSetPileCount(cnt)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    form.piles.length === cnt
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {cnt} ต้น
                </button>
              ))}
            </div>

            <div className="text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg">
              🧭 อ้างอิงจุดศูนย์กลางตอม่อเป็น (0, 0): <b>+X</b> ไปขวา, <b>-X</b> ไปซ้าย, <b>+Y</b> ขึ้นบน, <b>-Y</b> ลงล่าง (หน่วยเป็น <b>เซนติเมตร</b>)
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <th className="p-1.5 text-center rounded-tl-lg">ต้น</th>
                    <th className="p-1.5 text-center">x0 เดิม</th>
                    <th className="p-1.5 text-center">y0 เดิม</th>
                    <th className="p-1.5 text-center text-amber-700 dark:text-amber-400">เยื้อง Δx</th>
                    <th className="p-1.5 text-center text-amber-700 dark:text-amber-400">เยื้อง Δy</th>
                    <th className="p-1.5 text-center rounded-tr-lg">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {form.piles.map((p, idx) => (
                    <tr key={idx}>
                      <td className="p-1 text-center font-extrabold text-indigo-600 dark:text-indigo-400">P{idx + 1}</td>
                      <td className="p-1">
                        <input type="number" step="0.5" value={p.x0} onChange={(e) => updatePile(idx, 'x0', e.target.value)} className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-semibold" />
                      </td>
                      <td className="p-1">
                        <input type="number" step="0.5" value={p.y0} onChange={(e) => updatePile(idx, 'y0', e.target.value)} className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-semibold" />
                      </td>
                      <td className="p-1">
                        <input type="number" step="0.5" value={p.dx} onChange={(e) => updatePile(idx, 'dx', e.target.value)} className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-right font-bold" />
                      </td>
                      <td className="p-1">
                        <input type="number" step="0.5" value={p.dy} onChange={(e) => updatePile(idx, 'dy', e.target.value)} className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-right font-bold" />
                      </td>
                      <td className="p-1 text-center">
                        <button
                          type="button"
                          disabled={form.piles.length <= 1}
                          onClick={() => removePileRow(idx)}
                          className="p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card D: คานร่วม (Strap Beam) Optional Toggle */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                4. ออกแบบคานร่วมเชื่อมฐานข้างเคียง (Strap Beam)
              </span>
              <div className="flex items-center gap-2">
                <span className={`text-[10.5px] font-bold ${form.enableStrapBeam ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {form.enableStrapBeam ? 'เปิดใช้งาน' : 'ปิดอยู่'}
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(form.enableStrapBeam)}
                  onChange={(e) => updateField('enableStrapBeam', e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
              </div>
            </label>

            {form.enableStrapBeam && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ระยะช่วงฐาน L (ม.)</label>
                  <input type="number" step="0.25" value={form.strapSpanM} onChange={(e) => updateField('strapSpanM', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">PD ฐานข้าง (ตัน)</label>
                  <input type="number" step="1" value={form.strapAdjPD} onChange={(e) => updateField('strapAdjPD', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">PL ฐานข้าง (ตัน)</label>
                  <input type="number" step="1" value={form.strapAdjPL} onChange={(e) => updateField('strapAdjPL', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">เข็มฐานข้าง (ต้น)</label>
                  <input type="number" min="1" value={form.strapAdjPileCount} onChange={(e) => updateField('strapAdjPileCount', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">กว้างคาน b (ซม.)</label>
                  <input type="number" step="5" value={form.strapB} onChange={(e) => updateField('strapB', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ลึกคาน h (ซม.)</label>
                  <input type="number" step="5" value={form.strapH} onChange={(e) => updateField('strapH', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ระยะหุ้ม (ซม.)</label>
                  <input type="number" step="0.5" value={form.strapCover} onChange={(e) => updateField('strapCover', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ดินเหนือคาน (ม.)</label>
                  <input type="number" step="0.1" value={form.strapSoilDepthM} onChange={(e) => updateField('strapSoilDepthM', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">หน่วยดิน (kg/m³)</label>
                  <input type="number" step="100" value={form.strapSoilUnitWt} onChange={(e) => updateField('strapSoilUnitWt', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">เหล็กหลัก (เส้น)</label>
                  <input type="number" min="2" value={form.strapTopBars} onChange={(e) => updateField('strapTopBars', Number(e.target.value))} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ขนาดเหล็กหลัก</label>
                  <select value={form.strapTopSize} onChange={(e) => updateField('strapTopSize', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                    {Object.keys(REBAR_BARS).filter((k) => k.startsWith('DB')).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ปลอก @ซม.</label>
                  <div className="flex gap-1">
                    <select value={form.strapStirrupSize} onChange={(e) => updateField('strapStirrupSize', e.target.value)} className="w-1/2 px-1 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold">
                      {['RB6', 'RB9', 'DB10', 'DB12'].map((k) => <option key={k} value={k}>{k}</option>)}
                    </select>
                    <input type="number" step="2.5" value={form.strapStirrupSpacing} onChange={(e) => updateField('strapStirrupSpacing', e.target.value)} className="w-1/2 px-1 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-center" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ---------------- RIGHT COLUMN: BLUEPRINT + CALCULATION REPORT (7 cols) ---------------- */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Interactive Live Plan & Section Drawings */}
          <EccentricPileDiagram res={res} />

          {/* STEP 1 & 2: ตารางแรงปฏิกิริยาเสาเข็มแต่ละต้น */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                รายการคำนวณขั้นที่ 1–2: พิกัดจริง จุดศูนย์ถ่วง (CG) และแรงปฏิกิริยาเสาเข็ม
              </h4>
              <span className="text-[11px] font-bold text-slate-500">
                สมดุลแรง ΣR = {res.reactions.sumRserv} ตัน (Pserv = {res.loads.P_serv} ตัน)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">X_CG / Y_CG</div>
                <div className="font-extrabold text-slate-900 dark:text-white">({res.eccentricity.xCG}, {res.eccentricity.yCG}) ซม.</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">ระยะเยื้องรวม (ex, ey)</div>
                <div className="font-extrabold text-amber-600 dark:text-amber-400">({res.eccentricity.ex}, {res.eccentricity.ey}) ซม.</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">โมเมนต์ใช้งาน (My, Mx)</div>
                <div className="font-extrabold text-slate-900 dark:text-white">{res.loads.My_serv} / {res.loads.Mx_serv} t-m</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">Σx'² / Σy'² (ซม.²)</div>
                <div className="font-extrabold text-slate-900 dark:text-white">{res.eccentricity.sumX2} / {res.eccentricity.sumY2}</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white text-[11px]">
                    <th className="p-2 text-center rounded-tl-lg">เข็มที่</th>
                    <th className="p-2 text-right">พิกัดจริง (x, y)</th>
                    <th className="p-2 text-right">เยื้อง δ (ซม.)</th>
                    <th className="p-2 text-right">R ใช้งาน (ตัน)</th>
                    <th className="p-2 text-right">Ru ประลัย (ตัน)</th>
                    <th className="p-2 text-right">% Psafe</th>
                    <th className="p-2 text-center rounded-tr-lg">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {res.piles.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-2 text-center font-extrabold text-indigo-600 dark:text-indigo-400">P{p.id}</td>
                      <td className="p-2 text-right font-mono text-[11px]">({p.x.toFixed(1)}, {p.y.toFixed(1)})</td>
                      <td className={`p-2 text-right font-bold ${p.shiftTotal > res.materials.D ? 'text-rose-600' : ''}`}>
                        {p.shiftTotal.toFixed(2)}
                      </td>
                      <td className="p-2 text-right font-extrabold text-slate-900 dark:text-white">{p.Rserv.toFixed(2)}</td>
                      <td className="p-2 text-right text-slate-600 dark:text-slate-300">{p.Ru.toFixed(2)}</td>
                      <td className="p-2 text-right font-semibold">{p.pctSafe.toFixed(1)}%</td>
                      <td className="p-2 text-center">
                        <StatusBadge ok={p.isOk} okText="OK" ngText={p.isTension ? 'แรงถอน!' : 'เกินเกณฑ์'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* STEP 3: ตารางตรวจสอบกำลังคอนกรีตและเหล็กเสริมฐานราก */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                รายการคำนวณขั้นที่ 3: ตรวจสอบกำลังรับแรงดัด แรงเฉือน และเหล็กเสริมฐานราก
              </h4>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                d = {res.geometry.capH} - {res.geometry.dDeduct} = {res.geometry.d} ซม.
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white text-[11px]">
                    <th className="p-2 text-left rounded-tl-lg">รายการตรวจสอบ</th>
                    <th className="p-2 text-right">แรงกระทำ</th>
                    <th className="p-2 text-right">กำลังต้านทาน</th>
                    <th className="p-2 text-left">รายละเอียด / เหล็กเสริม</th>
                    <th className="p-2 text-center rounded-tr-lg">ผลลัพธ์</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="p-2 font-bold">ดัดแกน X (φMn ≥ Mu)</td>
                    <td className="p-2 text-right font-bold">{res.structural.MuX} t-m</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexX.phiMn} t-m</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {form.rebarXCount}-{form.rebarXSize} (As={res.structural.flexX.As} cm², ρ={res.structural.flexX.rho}, ω={res.structural.flexX.omega})
                    </td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexX.phiMn >= res.structural.MuX - 1e-6} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">เหล็กขั้นต่ำแกน X (As ≥ As,min)</td>
                    <td className="p-2 text-right">{res.structural.flexX.AsMin} cm²</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexX.As} cm²</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">B={res.geometry.newCapB}×H={res.geometry.capH} ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexX.asMinOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">ดัดแกน Y (φMn ≥ Mu)</td>
                    <td className="p-2 text-right font-bold">{res.structural.MuY} t-m</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexY.phiMn} t-m</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {form.rebarYCount}-{form.rebarYSize} (As={res.structural.flexY.As} cm², ρ={res.structural.flexY.rho}, ω={res.structural.flexY.omega})
                    </td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexY.phiMn >= res.structural.MuY - 1e-6} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">เหล็กขั้นต่ำแกน Y (As ≥ As,min)</td>
                    <td className="p-2 text-right">{res.structural.flexY.AsMin} cm²</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexY.As} cm²</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">L={res.geometry.newCapL}×H={res.geometry.capH} ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexY.asMinOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">เฉือนทางเดียวแกน X (One-Way)</td>
                    <td className="p-2 text-right font-bold">{res.structural.VuX} ton</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.phiVcX} ton</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {res.structural.xvX !== null ? `ระยะ xv=${res.structural.xvX} ซม. (สัดส่วนเข็มคร่อมระนาบ d)` : `ไม่มีเข็มนอกระนาบ d=${res.geometry.d} ซม.`}
                    </td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.shearXOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">เฉือนทางเดียวแกน Y (One-Way)</td>
                    <td className="p-2 text-right font-bold">{res.structural.VuY} ton</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.phiVcY} ton</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {res.structural.xvY !== null ? `ระยะ xv=${res.structural.xvY} ซม.` : `ไม่มีเข็มนอกระนาบ d=${res.geometry.d} ซม.`}
                    </td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.shearYOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">เฉือนทะลุรอบตอม่อ (Punching)</td>
                    <td className="p-2 text-right font-bold">{res.structural.Vup} ton</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.phiVcp} ton</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">เส้นรอบรูปวิกฤต bo = {res.structural.b0} ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.punchingOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">ระยะฝังยึดงอฉากแกน X (Ldh)</td>
                    <td className="p-2 text-right">{res.structural.LdhX} ซม.</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.availLenX} ซม.</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">ระยะยื่นจากผิวตอม่อหักระยะหุ้มปลาย 7.5 ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.devLenXOk} okText="OK" ngText="NG" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* STEP 4: รายการคำนวณคานร่วม Strap Beam (ถ้าเปิดใช้งาน) */}
          {res.strap && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-300 dark:border-amber-800/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-amber-900 dark:text-amber-300">
                  รายการคำนวณขั้นที่ 4: ออกแบบคานร่วม (Strap Beam {res.strap.bStrap}×{res.strap.hStrap} ซม.)
                </h4>
                <StatusBadge ok={res.strap.allStrapOk} okText="คานร่วมผ่าน (OK)" ngText="ปรับแก้คานร่วม (NG)" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30">
                  <div className="text-[10px] text-slate-500 font-bold">น้ำหนักแผ่คาน+ดิน</div>
                  <div className="font-extrabold">{res.strap.wTotal_serv} t/m <span className="text-[10px] text-slate-500">(Wu={res.strap.wTotal_u})</span></div>
                </div>
                <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30">
                  <div className="text-[10px] text-slate-500 font-bold">ความลึกประสิทธิผล d</div>
                  <div className="font-extrabold text-emerald-700 dark:text-emerald-400">{res.strap.dStrap} ซม.</div>
                </div>
                <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30">
                  <div className="text-[10px] text-slate-500 font-bold">เข็มฐานเยื้อง (ใหม่)</div>
                  <div className="font-extrabold">{res.strap.rPileEccAfter} ตัน/ต้น</div>
                </div>
                <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30">
                  <div className="text-[10px] text-slate-500 font-bold">เข็มฐานข้างเคียง</div>
                  <div className="font-extrabold">{res.strap.rPileAdjAfter} ตัน/ต้น</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-amber-900 text-white text-[11px]">
                      <th className="p-2 text-left rounded-tl-lg">รายการตรวจคานร่วม</th>
                      <th className="p-2 text-right">ค่าแรง</th>
                      <th className="p-2 text-right">กำลัง/เกณฑ์</th>
                      <th className="p-2 text-left">เหล็กเสริมที่จัดไว้</th>
                      <th className="p-2 text-center rounded-tr-lg">ผลลัพธ์</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="p-2 font-bold">แรงเสาเข็มฐานเยื้อง (หลังมี Strap)</td>
                      <td className="p-2 text-right font-bold">{res.strap.rPileEccAfter} ton</td>
                      <td className="p-2 text-right font-bold">{res.materials.pileAllow} ton</td>
                      <td className="p-2 text-[11px] text-slate-500">Recc = {res.strap.Recc_s}t / {res.geometry.N} ต้น (ΣP-ΣR={res.strap.checkSumDiff})</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapPileEccOk} okText="OK" ngText="NG" /></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">แรงเสาเข็มฐานข้างเคียง</td>
                      <td className="p-2 text-right font-bold">{res.strap.rPileAdjAfter} ton</td>
                      <td className="p-2 text-right font-bold">{res.strap.adjAllow} ton</td>
                      <td className="p-2 text-[11px] text-slate-500">Radj = {res.strap.Radj_s}t / {res.strap.adjN} ต้น (Lsupport={res.strap.LsupportM} ม.)</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapPileAdjOk} okText="OK" ngText="NG" /></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">โมเมนต์ดัดสูงสุดในคานร่วม</td>
                      <td className="p-2 text-right font-bold">{res.strap.Mmax_u} t-m</td>
                      <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.strap.strapFlex.phiMn} t-m</td>
                      <td className="p-2 text-[11px] text-slate-500">{res.strap.topBars}-{res.strap.topSize} (As={res.strap.strapFlex.As} cm², ต้องการ {res.strap.strapAsReq ?? '-'} cm²)</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapFlexOk} okText="OK" ngText="NG" /></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">แรงเฉือนช่วงคานร่วม (φVc+φVs)</td>
                      <td className="p-2 text-right font-bold">{res.strap.Vspan_u} ton</td>
                      <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.strap.phiVn_strap} ton</td>
                      <td className="p-2 text-[11px] text-slate-500">ปลอก {res.strap.stirLegs}-{res.strap.stirSize}@{res.strap.stirSpace} (φVc={res.strap.phiVc_strap}, φVs={res.strap.phiVs_strap})</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapShearOk} okText="OK" ngText="NG" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ENGINEERING AUDIT & GUIDELINES CARD */}
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 p-3.5">
            <button
              type="button"
              onClick={() => setShowAuditNotes((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-extrabold text-indigo-900 dark:text-indigo-300"
            >
              <span className="flex items-center gap-1.5">
                <Info className="w-4 h-4" /> ข้อเสนอแนะเชิงวิศวกรรม & จุดสำคัญที่ระบบนี้แก้ไขให้ถูกต้อง 100%
              </span>
              {showAuditNotes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAuditNotes && (
              <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-slate-700 dark:text-slate-300 list-disc pl-5 leading-relaxed">
                <li>
                  <b>ตรวจสมดุลแรงปฏิกิริยาแม่นยำจริง (ΣR = P เสมอ):</b> ใช้สูตรแกนหลักของเสาเข็ม 2 ต้น (`R = P/2 ∓ M∥/L12`) และเมทริกซ์โมเมนต์ความเฉื่อย 2 แกนเต็มรูปแบบ (`Ixx, Iyy, Ixy`) สำหรับกลุ่มเข็ม 3–9 ต้น — แก้จุดผิดพลาดที่พบบ่อยในชีทตัวอย่างเดิมที่หารด้วย `(2×0.33)²` ผิดหน่วยและสลับเครื่องหมาย
                </li>
                <li>
                  <b>เช็ค OK / NG ตรงตามตัวเลขจริงไม่หลอกตา:</b> ระบบตรวจสอบ `φVc ≥ Vu`, `φMn ≥ Mu`, `As ≥ As,min` และ `Lavail ≥ Ldh` อัตโนมัติทุกข้อ (เช่น กรณีใช้ตัวคูณเก่า `1.7D+2.0L` บนฐาน F2E จะตรวจพบทันทีว่า `Vu` และ `Mu` เกินกำลัง และแนะนำปุ่มเพิ่มความลึก `H` หรือเพิ่มเหล็ก 1 คลิก)
                </li>
                <li>
                  <b>ความลึกประสิทธิผลคานร่วม `d = h - cover - d_stirrup - d_bar/2`:</b> แก้เครื่องหมายลบทุกพจน์ให้ถูกต้องตามมาตรฐาน (หลีกเลี่ยงจุดพิมพ์ผิด `+` ที่ทำให้ค่า `d` สูงเกินจริง)
                </li>
                <li>
                  <b>ฐาน 1 ต้น และ 2 ต้น ต้องเช็คคานคอดิน (Tie Beam) เสมอ:</b> โมเมนต์นอกระนาบเสาเข็มไม่สามารถต้านได้ด้วยฐานรากเพียงลำพัง ระบบคำนวณค่า `M_tie,u` ให้พร้อมนำไปตรวจสอบเหล็กคานคอดินและปลอกโคนตอม่อต่อได้ทันที
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
