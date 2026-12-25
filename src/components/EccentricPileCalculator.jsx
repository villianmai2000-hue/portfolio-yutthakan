import React, { useState, useMemo, useEffect } from 'react';
import {
  FileSpreadsheet, Printer, Save, Trash2, Plus, CheckCircle, AlertTriangle,
  ShieldAlert, Sparkles, Compass, Ruler, Layers, Info, Download,
  ArrowRight, ChevronDown, ChevronUp, Calculator, BookmarkCheck, FileCode2, HelpCircle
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

const DXF_VERSION_OPTIONS = [
  { id: '2007', label: 'AutoCAD 2007–2009 (.dxf)' },
  { id: '2010', label: 'AutoCAD 2010–2012 (.dxf)' },
  { id: '2013', label: 'AutoCAD 2013–2017 (.dxf)' },
  { id: '2018', label: 'AutoCAD 2018–2022+ (.dxf)' },
  { id: 'R12',  label: 'AutoCAD R12 สากล (เปิดได้ทุกเวอร์ชัน)' }
];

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
// Interactive 2D Plan & Section Blueprint SVG
// - Shows FULL Strap Beam + Adjacent Footing in BOTH Plan View & Section View when Strap Beam is ON!
// - Also lets users zoom in on just the eccentric footing plan anytime!
// ============================================================================
function EccentricPileDiagram({ res, dxfVersion, setDxfVersion, onExportDxf, onExportLsp, exportingCad }) {
  const [view, setView] = useState('both'); // 'both' | 'plan' | 'section'
  const [planZoomMode, setPlanZoomMode] = useState('full'); // 'full' (includes strap beam!) | 'eccentric'
  const { geometry: g, materials: m, eccentricity: ecc, piles, strap, input } = res;

  // --- PLAN VIEW GEOMETRY ---
  const planSvg = useMemo(() => {
    const showStrapInPlan = Boolean(strap) && planZoomMode === 'full';
    const spanCm = strap ? strap.spanM * 100 : 0;
    const adjCapL = Math.max(g.capL, 110);
    const adjCapB = Math.max(g.capB, 70);

    const rawMinX = Math.min(-g.capL / 2, g.xMinReq);
    const rawMaxX = showStrapInPlan
      ? Math.max(g.xMaxReq, spanCm + adjCapL / 2)
      : Math.max(g.capL / 2, g.xMaxReq);
    const rawMinY = showStrapInPlan
      ? Math.min(-g.capB / 2, g.yMinReq, -adjCapB / 2)
      : Math.min(-g.capB / 2, g.yMinReq);
    const rawMaxY = showStrapInPlan
      ? Math.max(g.capB / 2, g.yMaxReq, adjCapB / 2)
      : Math.max(g.capB / 2, g.yMaxReq);

    const padX = Math.max((rawMaxX - rawMinX) * 0.14, 38);
    const padY = Math.max((rawMaxY - rawMinY) * 0.34, 42);
    const minX = rawMinX - padX;
    const maxX = rawMaxX + padX;
    const minY = rawMinY - padY;
    const maxY = rawMaxY + padY;
    const spanX = Math.max(maxX - minX, 90);
    const spanY = Math.max(maxY - minY, 90);

    const W = 520;
    const H = 315;
    const scale = Math.min((W - 64) / spanX, (H - 72) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const sx = (xCm) => W / 2 + (xCm - midX) * scale;
    const sy = (yCm) => H / 2 - (yCm - midY) * scale;
    const pileDrawR = Math.max(4.5, (m.D / 2) * scale);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
        <defs>
          <pattern id="epGrid2" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.7" />
          </pattern>
          <marker id="arrowAmber2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
          </marker>
        </defs>
        <rect width={W} height={H} fill="url(#epGrid2)" />

        {/* Center Axes X & Y */}
        <line x1={16} y1={sy(0)} x2={W - 16} y2={sy(0)} stroke="#475569" strokeWidth="0.9" strokeDasharray="5 4" />
        <line x1={sx(0)} y1={22} x2={sx(0)} y2={H - 22} stroke="#475569" strokeWidth="0.9" strokeDasharray="5 4" />
        {showStrapInPlan && (
          <line x1={sx(spanCm)} y1={22} x2={sx(spanCm)} y2={H - 22} stroke="#475569" strokeWidth="0.9" strokeDasharray="5 4" />
        )}

        {/* Strap Beam + Adjacent Footing IN PLAN VIEW when Strap Beam is ON! */}
        {showStrapInPlan && (
          <g>
            {/* Strap Beam connecting Eccentric Cap to Adjacent Cap */}
            <rect
              x={sx(g.xMaxReq)}
              y={sy(strap.bStrap / 2)}
              width={Math.max(4, (spanCm - adjCapL / 2 - g.xMaxReq) * scale)}
              height={Math.max(6, strap.bStrap * scale)}
              fill="rgba(245, 158, 11, 0.22)"
              stroke="#f59e0b"
              strokeWidth="2"
            />
            {/* Longitudinal steel inside strap beam plan */}
            <line
              x1={sx(0)}
              y1={sy(strap.bStrap * 0.3)}
              x2={sx(spanCm)}
              y2={sy(strap.bStrap * 0.3)}
              stroke="#ef4444"
              strokeWidth="1.2"
              strokeDasharray="4 2"
            />
            <line
              x1={sx(0)}
              y1={sy(-strap.bStrap * 0.3)}
              x2={sx(spanCm)}
              y2={sy(-strap.bStrap * 0.3)}
              stroke="#ef4444"
              strokeWidth="1.2"
              strokeDasharray="4 2"
            />
            <text
              x={(sx(g.xMaxReq) + sx(spanCm - adjCapL / 2)) / 2}
              y={sy(strap.bStrap / 2) - 8}
              textAnchor="middle"
              fill="#fde68a"
              fontSize="9.5"
              fontWeight="bold"
            >
              คานร่วม {strap.bStrap}×{strap.hStrap} ซม.
            </text>

            {/* Adjacent Footing Plan */}
            <rect
              x={sx(spanCm - adjCapL / 2)}
              y={sy(adjCapB / 2)}
              width={adjCapL * scale}
              height={adjCapB * scale}
              fill="rgba(148, 163, 184, 0.14)"
              stroke="#94a3b8"
              strokeWidth="1.8"
            />
            {/* Adjacent Column */}
            <rect
              x={sx(spanCm - g.cx / 2)}
              y={sy(g.cy / 2)}
              width={Math.max(6, g.cx * scale)}
              height={Math.max(6, g.cy * scale)}
              fill="rgba(168, 85, 247, 0.24)"
              stroke="#c084fc"
              strokeWidth="1.5"
            />
            {/* Adjacent Piles */}
            {Array.from({ length: Math.min(strap.adjN, 4) }).map((_, k) => {
              const adjSp = strap.adjN > 1 ? Math.min(adjCapL * 0.56, m.D * 3) : 0;
              const ax = strap.adjN === 1 ? spanCm : spanCm + (k % 2 === 0 ? -adjSp / 2 : adjSp / 2);
              const ay = strap.adjN <= 2 ? 0 : (k < 2 ? adjCapB * 0.24 : -adjCapB * 0.24);
              return input.pileShape === 'round' ? (
                <circle key={`adjp-${k}`} cx={sx(ax)} cy={sy(ay)} r={pileDrawR} fill="rgba(148,163,184,0.22)" stroke="#cbd5e1" strokeWidth="1.2" />
              ) : (
                <rect key={`adjp-${k}`} x={sx(ax) - pileDrawR} y={sy(ay) - pileDrawR} width={pileDrawR * 2} height={pileDrawR * 2} fill="rgba(148,163,184,0.22)" stroke="#cbd5e1" strokeWidth="1.2" />
              );
            })}
            <text x={sx(spanCm)} y={sy(-adjCapB / 2) + 15} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="bold">
              ฐานข้างเคียง ({strap.adjN} ต้น)
            </text>

            {/* Lspan Top Dimension Line */}
            <line x1={sx(0)} y1={42} x2={sx(spanCm)} y2={42} stroke="#38bdf8" strokeWidth="1.3" />
            <line x1={sx(0)} y1={35} x2={sx(0)} y2={49} stroke="#38bdf8" strokeWidth="1.2" />
            <line x1={sx(spanCm)} y1={35} x2={sx(spanCm)} y2={49} stroke="#38bdf8" strokeWidth="1.2" />
            <text x={(sx(0) + sx(spanCm)) / 2} y={37} textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="bold">
              ระยะช่วงคานร่วม Lspan = {strap.spanM} ม.
            </text>
          </g>
        )}

        {/* Enlarged New Eccentric Pile Cap */}
        <rect
          x={sx(g.xMinReq)}
          y={sy(g.yMaxReq)}
          width={g.newCapL * scale}
          height={g.newCapB * scale}
          fill="rgba(16, 185, 129, 0.14)"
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
          strokeWidth="1.1"
          strokeDasharray="4 3"
        />

        {/* Original Pile Positions & Shift Vectors */}
        {piles.map((p) => {
          const cx0 = sx(p.x0);
          const cy0 = sy(p.y0);
          return (
            <g key={`orig-${p.id}`}>
              {input.pileShape === 'round' ? (
                <circle cx={cx0} cy={cy0} r={pileDrawR} fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
              ) : (
                <rect x={cx0 - pileDrawR} y={cy0 - pileDrawR} width={pileDrawR * 2} height={pileDrawR * 2} fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
              )}
              {p.shiftTotal > 0.2 && !showStrapInPlan && (
                <line x1={cx0} y1={cy0} x2={sx(p.x)} y2={sy(p.y)} stroke="#f59e0b" strokeWidth="1.6" markerEnd="url(#arrowAmber2)" />
              )}
            </g>
          );
        })}

        {/* Actual Shifted Piles */}
        {piles.map((p) => {
          const cxA = sx(p.x);
          const cyA = sy(p.y);
          const fill = p.isOk ? 'rgba(56, 189, 248, 0.28)' : 'rgba(244, 63, 94, 0.34)';
          const stroke = p.isOk ? '#38bdf8' : '#fb7185';
          return (
            <g key={`act-${p.id}`}>
              {input.pileShape === 'round' ? (
                <circle cx={cxA} cy={cyA} r={pileDrawR} fill={fill} stroke={stroke} strokeWidth="1.8" />
              ) : (
                <rect x={cxA - pileDrawR} y={cyA - pileDrawR} width={pileDrawR * 2} height={pileDrawR * 2} fill={fill} stroke={stroke} strokeWidth="1.8" />
              )}
              {!showStrapInPlan && (
                <text x={cxA} y={cyA - pileDrawR - 5} textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="bold">
                  P{p.id} ({p.Rserv}t)
                </text>
              )}
            </g>
          );
        })}

        {/* Eccentric Column Pedestal at (0,0) */}
        <rect
          x={sx(-g.cx / 2)}
          y={sy(g.cy / 2)}
          width={Math.max(6, g.cx * scale)}
          height={Math.max(6, g.cy * scale)}
          fill="rgba(168, 85, 247, 0.32)"
          stroke="#c084fc"
          strokeWidth="1.8"
        />
        {!showStrapInPlan && (
          <text x={sx(0)} y={sy(0) + 3} textAnchor="middle" fill="#f3e8ff" fontSize="8.5" fontWeight="bold">
            เสา {g.cx}×{g.cy}
          </text>
        )}

        {/* Pile Group CG Crosshair */}
        <g>
          <line x1={sx(ecc.xCG) - 5} y1={sy(ecc.yCG) - 5} x2={sx(ecc.xCG) + 5} y2={sy(ecc.yCG) + 5} stroke="#facc15" strokeWidth="1.8" />
          <line x1={sx(ecc.xCG) - 5} y1={sy(ecc.yCG) + 5} x2={sx(ecc.xCG) + 5} y2={sy(ecc.yCG) - 5} stroke="#facc15" strokeWidth="1.8" />
          {!showStrapInPlan && (
            <text x={sx(ecc.xCG) + 8} y={sy(ecc.yCG) + 12} fill="#fde047" fontSize="9" fontWeight="bold">
              CG ({ecc.xCG}, {ecc.yCG})
            </text>
          )}
        </g>

        {/* Bottom Dimension (Enlarged Cap Lnew) */}
        <line x1={sx(g.xMinReq)} y1={sy(g.yMinReq) + 16} x2={sx(g.xMaxReq)} y2={sy(g.yMinReq) + 16} stroke="#34d399" strokeWidth="1.2" />
        <text x={(sx(g.xMinReq) + sx(g.xMaxReq)) / 2} y={sy(g.yMinReq) + 29} textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="bold">
          ฐานขยาย {g.newCapL}×{g.newCapB} ซม.
        </text>

        {/* Title Top-Left */}
        <text x={12} y={17} fill="#e2e8f0" fontSize="10.5" fontWeight="bold">
          {showStrapInPlan ? 'แบบแปลนรวม: ฐานเยื้องศูนย์ + คานร่วม + ฐานข้างเคียง (Plan View)' : 'แบบแปลนขยายฐานราก (Plan View — สเกลจริง ซม.)'}
        </text>

        {/* Legend Bottom */}
        <g fontSize="8.5" fill="#cbd5e1">
          <rect x={12} y={H - 20} width="8" height="8" fill="none" stroke="#94a3b8" strokeDasharray="2 1" />
          <text x={24} y={H - 13}>เดิม</text>
          <rect x={54} y={H - 20} width="8" height="8" fill="rgba(16,185,129,0.22)" stroke="#10b981" />
          <text x={66} y={H - 13}>ฐานขยายใหม่</text>
          <rect x={135} y={H - 20} width="8" height="8" fill="rgba(56,189,248,0.3)" stroke="#38bdf8" />
          <text x={147} y={H - 13}>เข็มจริง</text>
          {strap && (
            <>
              <rect x={192} y={H - 20} width="8" height="8" fill="rgba(245,158,11,0.3)" stroke="#f59e0b" />
              <text x={204} y={H - 13}>คานร่วม Strap Beam</text>
            </>
          )}
        </g>
      </svg>
    );
  }, [g, m, ecc, piles, strap, input.pileShape, planZoomMode]);

  // --- SECTION VIEW (With Longitudinal Strap Beam + Cross-Section A-A when ON!) ---
  const sectionSvg = useMemo(() => {
    const W = 520;
    const H = 315;
    if (strap) {
      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
          <text x={12} y={17} fill="#e2e8f0" fontSize="10.5" fontWeight="bold">
            รูปตัดคานร่วมเชื่อมฐานข้างเคียง + หน้าตัด A-A (Section View)
          </text>
          {/* Grade line */}
          <line x1={14} y1={95} x2={380} y2={95} stroke="#64748b" strokeWidth="1" strokeDasharray="4 3" />
          <text x={332} y={90} fill="#94a3b8" fontSize="8">ระดับดินถม</text>

          {/* Left Column (Eccentric) */}
          <rect x={76} y={48} width={26} height={94} fill="rgba(168,85,247,0.28)" stroke="#c084fc" strokeWidth="1.6" />
          <text x={89} y={42} textAnchor="middle" fill="#e9d5ff" fontSize="9" fontWeight="bold">P={strap.Pecc_s}t</text>

          {/* Right Column (Adjacent) */}
          <rect x={306} y={48} width={26} height={94} fill="rgba(168,85,247,0.22)" stroke="#c084fc" strokeWidth="1.6" />
          <text x={319} y={42} textAnchor="middle" fill="#e9d5ff" fontSize="9" fontWeight="bold">Padj={strap.Padj_s}t</text>

          {/* Strap Beam connecting both caps */}
          <rect x={102} y={142} width={204} height={44} fill="rgba(245,158,11,0.20)" stroke="#f59e0b" strokeWidth="2" />
          <line x1={102} y1={149} x2={306} y2={149} stroke="#ef4444" strokeWidth="2" />
          <line x1={102} y1={179} x2={306} y2={179} stroke="#38bdf8" strokeWidth="1.4" />
          <text x={204} y={167} textAnchor="middle" fill="#fde68a" fontSize="9" fontWeight="bold">
            STRAP {strap.bStrap}×{strap.hStrap} ซม.
          </text>

          {/* Left Eccentric Pile Cap */}
          <rect x={32} y={142} width={104} height={48} fill="rgba(16,185,129,0.2)" stroke="#10b981" strokeWidth="2" />
          <rect x={46} y={190} width={18} height={52} fill="rgba(56,189,248,0.28)" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x={100} y={190} width={18} height={52} fill="rgba(56,189,248,0.28)" stroke="#38bdf8" strokeWidth="1.5" />
          <text x={84} y={258} textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="bold">
            Recc={strap.Recc_s}t
          </text>
          <text x={84} y={271} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            ({strap.rPileEccAfter} t/ต้น)
          </text>

          {/* Right Adjacent Pile Cap */}
          <rect x={278} y={142} width={82} height={48} fill="rgba(148,163,184,0.16)" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x={290} y={190} width={18} height={52} fill="rgba(148,163,184,0.22)" stroke="#94a3b8" strokeWidth="1.4" />
          <rect x={328} y={190} width={18} height={52} fill="rgba(148,163,184,0.22)" stroke="#94a3b8" strokeWidth="1.4" />
          <text x={319} y={258} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="bold">
            Radj={strap.Radj_s}t
          </text>
          <text x={319} y={271} textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            ({strap.rPileAdjAfter} t/ต้น)
          </text>

          {/* Span Dimension */}
          <line x1={89} y1={72} x2={319} y2={72} stroke="#38bdf8" strokeWidth="1.2" />
          <text x={204} y={66} textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">
            Lspan = {strap.spanM} ม. (Lsupport = {strap.LsupportM} ม.)
          </text>

          {/* Divider + Cross-Section A-A of Strap Beam on Right */}
          <line x1={392} y1={34} x2={392} y2={292} stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <text x={455} y={54} textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="bold">หน้าตัด A-A</text>
          <rect x={422} y={70} width={66} height={116} fill="rgba(245,158,11,0.16)" stroke="#f59e0b" strokeWidth="2" />
          <rect x={430} y={78} width={50} height={100} fill="none" stroke="#ef4444" strokeWidth="1.3" />
          {[0, 1, 2].map((i) => (
            <circle key={`tb-${i}`} cx={437 + i * 18} cy={85} r="3.4" fill="#ef4444" />
          ))}
          {[0, 1].map((i) => (
            <circle key={`bb-${i}`} cx={439 + i * 32} cy={171} r="3" fill="#38bdf8" />
          ))}
          <text x={455} y={202} textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontWeight="bold">
            {strap.bStrap} × {strap.hStrap} ซม.
          </text>
          <text x={455} y={217} textAnchor="middle" fill="#fca5a5" fontSize="8.5">
            บน {strap.topBars}-{strap.topSize}
          </text>
          <text x={455} y={230} textAnchor="middle" fill="#7dd3fc" fontSize="8.5">
            ล่าง {strap.botBars}-{strap.botSize}
          </text>
          <text x={455} y={243} textAnchor="middle" fill="#cbd5e1" fontSize="8.5">
            ปลอก {strap.stirSize}@{strap.stirSpace}
          </text>
          <text x={204} y={295} textAnchor="middle" fill="#fbbf24" fontSize="9">
            Mu = {strap.Mmax_u} t-m (φMn={strap.strapFlex.phiMn}) | Vu = {strap.Vspan_u}t (φVn={strap.phiVn_strap})
          </text>
        </svg>
      );
    }

    // Standard Footing Cross-Section
    const capDrawW = 290;
    const scaleX = capDrawW / Math.max(g.newCapL, 60);
    const capDrawH = Math.max(66, Math.min(108, g.capH * scaleX * 1.05));
    const capLeft = (W - capDrawW) / 2;
    const capTop = 108;
    const capBot = capTop + capDrawH;
    const colW = Math.max(28, g.cx * scaleX);
    const colX = capLeft + (0 - g.xMinReq) * scaleX - colW / 2;
    const pileW = Math.max(18, m.D * scaleX);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800">
        <text x={12} y={17} fill="#e2e8f0" fontSize="10.5" fontWeight="bold">
          รูปตัดฐานรากขยายใหม่ (Section View — แกน X)
        </text>
        <rect x={colX} y={42} width={colW} height={capTop - 42} fill="rgba(168,85,247,0.24)" stroke="#c084fc" strokeWidth="1.8" />
        <text x={colX + colW / 2} y={35} textAnchor="middle" fill="#e9d5ff" fontSize="9.5" fontWeight="bold">
          Pserv = {res.loads.P_serv} ตัน (Pu = {res.loads.P_u} ตัน)
        </text>
        <rect x={capLeft} y={capTop} width={capDrawW} height={capDrawH} fill="rgba(16,185,129,0.14)" stroke="#10b981" strokeWidth="2" />
        <rect x={capLeft - 8} y={capBot} width={capDrawW + 16} height={7} fill="#475569" opacity="0.7" />
        <rect x={capLeft - 14} y={capBot + 7} width={capDrawW + 28} height={9} fill="#92400e" opacity="0.45" />
        <text x={capLeft + capDrawW + 16} y={capBot + 8} fill="#94a3b8" fontSize="8">คอนกรีตหยาบ 5 ซม.</text>
        <text x={capLeft + capDrawW + 16} y={capBot + 18} fill="#d97706" fontSize="8">ทรายอัดแน่น 10 ซม.</text>
        <polyline
          points={`${capLeft + 10},${capTop + 14} ${capLeft + 10},${capBot - 12} ${capLeft + capDrawW - 10},${capBot - 12} ${capLeft + capDrawW - 10},${capTop + 14}`}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.2"
        />
        {input.topBottomCage && (
          <line x1={capLeft + 10} y1={capTop + 14} x2={capLeft + capDrawW - 10} y2={capTop + 14} stroke="#38bdf8" strokeWidth="2" />
        )}
        <text x={capLeft + capDrawW / 2} y={capBot - 18} textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">
          เหล็กหลัก X: {input.rebarXCount}-{input.rebarXSize} | Y: {input.rebarYCount}-{input.rebarYSize}
        </text>
        {piles.slice(0, 6).map((p) => {
          const px = capLeft + (p.x - g.xMinReq) * scaleX;
          return (
            <g key={`sec-p-${p.id}`}>
              <rect
                x={px - pileW / 2}
                y={capBot - 10}
                width={pileW}
                height={58}
                fill={p.isOk ? 'rgba(56,189,248,0.24)' : 'rgba(244,63,94,0.3)'}
                stroke={p.isOk ? '#38bdf8' : '#fb7185'}
                strokeWidth="1.6"
              />
              <text x={px} y={capBot + 61} textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="bold">P{p.id}</text>
            </g>
          );
        })}
        <line x1={capLeft - 18} y1={capTop} x2={capLeft - 18} y2={capBot} stroke="#facc15" strokeWidth="1.2" />
        <text x={capLeft - 24} y={(capTop + capBot) / 2 + 3} textAnchor="end" fill="#fde047" fontSize="9.5" fontWeight="bold">H={g.capH}</text>
        <text x={capLeft - 24} y={(capTop + capBot) / 2 + 15} textAnchor="end" fill="#94a3b8" fontSize="8.5">(d={g.d} ซม.)</text>
        <text x={W / 2} y={H - 10} textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="bold">
          ฐานขยาย L={g.newCapL} × B={g.newCapB} × H={g.capH} ซม. (เสาเข็ม {input.pileLabel || 'S'} {m.D} ซม.)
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
            แบบแปลน & รูปตัดจำลองสด (โหลดลง AutoCAD 1:1 มม. ได้ทันที)
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {strap && (
            <div className="flex items-center gap-0.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-0.5 rounded-lg text-[10.5px] font-bold">
              <button
                type="button"
                onClick={() => setPlanZoomMode('full')}
                className={`px-2 py-0.5 rounded ${planZoomMode === 'full' ? 'bg-amber-600 text-white' : 'text-amber-800 dark:text-amber-300'}`}
              >
                แปลนรวมคานร่วม
              </button>
              <button
                type="button"
                onClick={() => setPlanZoomMode('eccentric')}
                className={`px-2 py-0.5 rounded ${planZoomMode === 'eccentric' ? 'bg-amber-600 text-white' : 'text-amber-800 dark:text-amber-300'}`}
              >
                ซูมฐานเยื้อง
              </button>
            </div>
          )}

          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-bold">
            {[
              { id: 'both', label: 'ดูคู่กัน' },
              { id: 'plan', label: 'แปลน' },
              { id: 'section', label: 'รูปตัด' }
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setView(btn.id)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  view === btn.id ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`grid gap-3 ${view === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
        {(view === 'both' || view === 'plan') && planSvg}
        {(view === 'both' || view === 'section') && sectionSvg}
      </div>

      {/* Direct CAD Export Bar directly below the Plan & Section */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-2xl">
        <div className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
          📐 ส่งออกรูปแปลน + รูปตัด {strap ? '+ คานร่วม + หน้าตัด A-A ' : ''}+ ตารางคำนวณ เข้า AutoCAD สเกล 1:1 มม.
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={dxfVersion}
            onChange={(e) => setDxfVersion(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-800 dark:text-slate-100"
          >
            {DXF_VERSION_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>{v.label}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={exportingCad}
            onClick={onExportDxf}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" /> โหลด .DXF ({dxfVersion})
          </button>
          <button
            type="button"
            disabled={exportingCad}
            onClick={onExportLsp}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm disabled:opacity-60"
          >
            <FileCode2 className="w-3.5 h-3.5" /> โหลด .LSP
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Main Eccentric Pile Cap & Strap Beam Calculator Component (v2 — Ultra-Clear!)
// ============================================================================
export default function EccentricPileCalculator({ showFeedback }) {
  const [form, setForm] = useState(() => ({ ...ECCENTRIC_PILE_PRESETS[0].data }));
  const [activePresetId, setActivePresetId] = useState(ECCENTRIC_PILE_PRESETS[0].id);
  const [pileUnit, setPileUnit] = useState('cm'); // 'cm' | 'm' (1-click unit switcher!)
  const [simpleLoadMode, setSimpleLoadMode] = useState(false); // true = single P input, false = PD + PL
  const [dxfVersion, setDxfVersion] = useState('2007');
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [exportingCad, setExportingCad] = useState(false);
  const [showAuditNotes, setShowAuditNotes] = useState(true);
  const [showQuickGuide, setShowQuickGuide] = useState(true);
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
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCases));
    } catch {}
  }, [savedCases]);

  const res = useMemo(() => calculateEccentricPile(form), [form]);

  // Detect probable unit mistake: user entered tiny decimal like 0.05 in cm mode (likely meant 0.05 m = 5 cm!)
  const suspectedMeterInCmMode = useMemo(() => {
    if (pileUnit !== 'cm') return false;
    return form.piles.some((p) => {
      const adx = Math.abs(Number(p.dx) || 0);
      const ady = Math.abs(Number(p.dy) || 0);
      return (adx > 0 && adx < 0.5) || (ady > 0 && ady < 0.5);
    });
  }, [form.piles, pileUnit]);

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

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
    const D = Number(form.pileSizeCm) || 26;
    const newPiles = generateDefaultPiles(count, D);
    const s = Math.max(Math.round(D * 3), 75);
    let nextL = form.capL, nextB = form.capB;
    if (count === 1) { nextL = Math.max(70, D * 2 + 18); nextB = nextL; }
    else if (count === 2) { nextL = s + 2 * D; nextB = Math.max(60, D * 2 + 8); }
    else if (count === 3 || count === 4) { nextL = s + 2 * D; nextB = s + 2 * D; }
    else { nextL = s * 2 + 2 * D; nextB = s + 2 * D; }
    setForm((prev) => ({
      ...prev,
      piles: newPiles,
      capL: Math.round(nextL),
      capB: Math.round(nextB),
      effectiveDepthDeduction: count === 1 ? 15 : 10,
      topBottomCage: count === 1
    }));
  };

  // Convert display value <-> stored cm cleanly according to pileUnit ('cm' or 'm')
  const toDisplayUnit = (cmVal) => {
    const v = Number(cmVal);
    if (!Number.isFinite(v)) return '';
    return pileUnit === 'm' ? Number((v / 100).toFixed(4)) : v;
  };

  const updatePileInUnit = (idx, field, rawVal) => {
    const parsed = rawVal === '' || rawVal === '-' ? rawVal : Number(rawVal);
    const cmVal = typeof parsed === 'number' && Number.isFinite(parsed)
      ? (pileUnit === 'm' ? Number((parsed * 100).toFixed(3)) : parsed)
      : rawVal;
    setForm((prev) => ({
      ...prev,
      piles: prev.piles.map((p, i) => (i === idx ? { ...p, [field]: cmVal } : p))
    }));
  };

  const multiplyDeviationsBy100 = () => {
    setForm((prev) => ({
      ...prev,
      piles: prev.piles.map((p) => ({
        ...p,
        dx: Number(((Number(p.dx) || 0) * 100).toFixed(2)),
        dy: Number(((Number(p.dy) || 0) * 100).toFixed(2))
      }))
    }));
    showFeedback?.('success', 'แปลงค่าเยื้องศูนย์จาก เมตร -> เซนติเมตร (×100) เรียบร้อย!');
  };

  const handleSimpleTotalLoadChange = (val) => {
    const total = Math.max(0, Number(val) || 0);
    // Split 60% Dead / 40% Live automatically for SDM while preserving exact total P_serv!
    setForm((prev) => ({
      ...prev,
      loadPD: Number((total * 0.6).toFixed(2)),
      loadPL: Number((total * 0.4).toFixed(2))
    }));
  };

  const addPileRow = () => {
    setForm((prev) => {
      const nextId = prev.piles.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
      return { ...prev, piles: [...prev.piles, { id: nextId, x0: 0, y0: 0, dx: 0, dy: 0 }] };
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
    const entry = {
      id: `case-${Date.now()}`,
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
      showFeedback?.('success', `ดาวน์โหลด Excel "${fileName}" สำเร็จ (สูตรคำนวณสดครบทุกเซลล์ ตรงกับหน้าเว็บ 100%!)`);
    } catch (err) {
      showFeedback?.('error', 'ส่งออก Excel ไม่สำเร็จ: ' + err.message);
    } finally {
      setExportingXlsx(false);
    }
  };

  const handleExportDxf = async () => {
    setExportingCad(true);
    try {
      const fileName = await api.exportEccentricPileDxf(form, dxfVersion);
      showFeedback?.('success', `ดาวน์โหลดแบบ CAD "${fileName}" (AutoCAD ${dxfVersion}) สำเร็จ!`);
    } catch (err) {
      showFeedback?.('error', 'ส่งออกไฟล์ .DXF ไม่สำเร็จ: ' + err.message);
    } finally {
      setExportingCad(false);
    }
  };

  const handleExportLsp = async () => {
    setExportingCad(true);
    try {
      const fileName = await api.exportEccentricPileLsp(form);
      showFeedback?.('success', `ดาวน์โหลด AutoLISP "${fileName}" สำเร็จ! (ใช้คำสั่ง APPLOAD ใน AutoCAD 2007–2025)`);
    } catch (err) {
      showFeedback?.('error', 'ส่งออกไฟล์ .LSP ไม่สำเร็จ: ' + err.message);
    } finally {
      setExportingCad(false);
    }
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
          HEADER + EXCEL & AUTOCAD EXPORT BAR
         ===================================================================== */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-emerald-950 text-white p-4 rounded-2xl border border-slate-700/80 shadow-md">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
              คำนวณฐานรากเสาเข็มเยื้องศูนย์ & คานร่วม (Strap Beam)
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
              {res.code.shortLabel}
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            กรอกง่าย 3 ขั้นตอน → เห็นแบบแปลน/รูปตัดสด → โหลดไฟล์ AutoCAD (.DXF เลือกเวอร์ชัน 2007–2022) และ Excel (.xlsx สูตรสดตรวจสอบได้ 100%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveCase}
            className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5 text-sky-400" /> บันทึก
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" /> พิมพ์
          </button>
          <select
            value={dxfVersion}
            onChange={(e) => setDxfVersion(e.target.value)}
            title="เลือกเวอร์ชัน AutoCAD (.DXF)"
            className="px-2 py-2 rounded-xl bg-slate-800 text-white border border-blue-500/60 text-xs font-bold"
          >
            <option value="2007">CAD 2007</option>
            <option value="2010">CAD 2010</option>
            <option value="2013">CAD 2013</option>
            <option value="2018">CAD 2018–22</option>
            <option value="R12">CAD R12 สากล</option>
          </select>
          <button
            type="button"
            disabled={exportingCad}
            onClick={handleExportDxf}
            className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold flex items-center gap-1 shadow-md disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" /> โหลด CAD (.DXF)
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportingXlsx}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 shadow-md disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {exportingXlsx ? 'กำลังสร้าง...' : 'โหลด Excel (.xlsx)'}
          </button>
        </div>
      </div>

      {/* =====================================================================
          BEGINNER-FRIENDLY 3-STEP QUICK GUIDE (อธิบายง่ายๆ เข้าใจทันที)
         ===================================================================== */}
      <div className="bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 rounded-2xl p-3">
        <button
          type="button"
          onClick={() => setShowQuickGuide((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-extrabold text-sky-900 dark:text-sky-200"
        >
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-sky-600" /> วิธีใช้งานแบบเข้าใจง่ายใน 3 ขั้นตอน (คลิกพับ/กางได้)
          </span>
          {showQuickGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showQuickGuide && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-2.5 text-[11.5px] text-slate-700 dark:text-slate-300">
            <div className="bg-white/90 dark:bg-slate-900/80 p-2.5 rounded-xl border border-sky-200/70 dark:border-sky-900">
              <div className="font-extrabold text-sky-700 dark:text-sky-300">ขั้นที่ 1: เลือกตัวอย่างใกล้เคียงด้านล่าง</div>
              <div className="mt-0.5">เลือกฐาน 1 ต้น, 2 ต้น, 2 ต้น+คานร่วม, 4 ต้น หรือ 6 ต้น (ระบบจะตั้งค่าเริ่มต้นมาตรฐานให้ครบเลย ไม่ต้องเริ่มจากศูนย์!)</div>
            </div>
            <div className="bg-white/90 dark:bg-slate-900/80 p-2.5 rounded-xl border border-sky-200/70 dark:border-sky-900">
              <div className="font-extrabold text-amber-700 dark:text-amber-300">ขั้นที่ 2: กรอกค่าเยื้องศูนย์จริงจากหน้างาน</div>
              <div className="mt-0.5">เลือกหน่วย <b>ซม.</b> หรือ <b>เมตร</b> ให้ตรงใบสำรวจหน้างาน แล้วกรอก <b>Δx (ซ้าย-/ขวา+)</b> และ <b>Δy (ล่าง-/บน+)</b> ระบบคำนวณแรงและขยายฐานให้อัตโนมัติ</div>
            </div>
            <div className="bg-white/90 dark:bg-slate-900/80 p-2.5 rounded-xl border border-sky-200/70 dark:border-sky-900">
              <div className="font-extrabold text-emerald-700 dark:text-emerald-300">ขั้นที่ 3: เช็ค OK/NG แล้วโหลด Excel + CAD</div>
              <div className="mt-0.5">ถ้าขึ้นสีแดง <b>NG</b> กดปุ่ม <b>"✨ ปรับค่าอัตโนมัติ"</b> ได้เลย พอผ่านครบทุกข้อ กดโหลด <b>Excel (.xlsx)</b> และ <b>AutoCAD (.DXF)</b> ไปใช้งานจริงได้ทันที!</div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          6 BUILT-IN VERIFIED EXAMPLES (DRMK + STRAP BEAM + ม.สยาม รูปที่ 9 & 10)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
            <Sparkles className="w-4 h-4 text-amber-500" />
            ตัวอย่างรายการคำนวณจริง (กดเลือกเพื่อศึกษาและปรับแก้ตัวเลขได้เลย — ตรงตามตำราและบทความวิชาการ ม.สยาม!)
          </div>
          {savedCases.length > 0 && (
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <BookmarkCheck className="w-3.5 h-3.5" /> บันทึกไว้ {savedCases.length} รายการ
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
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
                <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">{preset.name}</div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{preset.subtitle}</div>
              </button>
            );
          })}
        </div>

        {savedCases.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">ฐานที่บันทึกไว้:</span>
            {savedCases.map((sc) => (
              <div key={sc.id} className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px]">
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
                <button type="button" onClick={() => setSavedCases((prev) => prev.filter((x) => x.id !== sc.id))} className="text-slate-400 hover:text-rose-500 ml-0.5">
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
          <StatusBadge ok={res.allCapChecksOk} okText="ผ่านครบทุกข้อ (ALL OK)" ngText="มีรายการต้องแก้ (CHECK NG)" />
        </div>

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
              {res.eccentricity.maxPileShift} <span className="text-xs font-semibold text-slate-500">/ {res.materials.D} ซม.</span>
            </div>
            <div className="text-[10px] text-slate-500">
              CG = ({res.eccentricity.xCG}, {res.eccentricity.yCG}) ซม. ({(res.eccentricity.xCG / 100).toFixed(3)}, {(res.eccentricity.yCG / 100).toFixed(3)} ม.)
            </div>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/80 rounded-xl p-2.5 border border-black/5 dark:border-white/10">
            <div className="text-[10.5px] font-bold text-slate-500">ขนาดฐานขยายใหม่</div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
              {res.geometry.newCapL} × {res.geometry.newCapB} <span className="text-xs font-semibold text-slate-500">× {res.geometry.capH} ซม.</span>
            </div>
            <div className="text-[10px] text-slate-500">
              {res.geometry.capExpanded ? `ขยายจากเดิม ${res.geometry.capL}×${res.geometry.capB} ซม.` : 'ใช้ขนาดฐานเดิมได้'}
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
              {res.strap ? `หลังมีคานร่วม: ${res.strap.rPileEccAfter} ตัน/ต้น (${res.strap.allStrapOk ? 'OK' : 'NG'})` : 'เช็คคานคอดินรับโมเมนต์รอง'}
            </div>
          </div>
        </div>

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
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shrink-0 shadow-sm"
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
          MAIN 2-COLUMN WORKSPACE
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ---------------- LEFT COLUMN: SIMPLE GUIDED INPUTS (5 cols) ---------------- */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Card 1: ข้อมูลทั่วไป & มาตรฐาน */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              1. ข้อมูลฐานรากและมาตรฐานคำนวณ
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">มาตรฐานคำนวณ (แนะนำ: กฎกระทรวง พ.ศ. 2566)</label>
                <select value={form.designCode} onChange={(e) => updateField('designCode', e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                  {Object.values(DESIGN_CODES).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อฐานราก (เช่น F1, F2)</label>
                <input type="text" value={form.footingName} onChange={(e) => updateField('footingName', e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อโครงการ</label>
                <input type="text" value={form.projectName} onChange={(e) => updateField('projectName', e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              </div>
            </div>
          </div>

          {/* Card 2: ตารางพิกัดเสาเข็ม & ค่าเยื้องศูนย์ (ย้ายขึ้นมาให้กรอกง่ายเป็นอันดับแรกๆ พร้อมสวิตช์ ซม./เมตร!) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-amber-300/80 dark:border-amber-800 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                2. กรอกพิกัดเสาเข็ม & ค่าเยื้องศูนย์จริงหน้างาน
              </div>
              <div className="flex items-center gap-1">
                {/* 1-Click cm / m Unit Switcher */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[10.5px] font-bold border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setPileUnit('cm')}
                    className={`px-2 py-0.5 rounded ${pileUnit === 'cm' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    ซม. (cm)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPileUnit('m')}
                    className={`px-2 py-0.5 rounded ${pileUnit === 'm' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    เมตร (m)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={addPileRow}
                  className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10.5px] font-bold flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> เพิ่มต้น
                </button>
              </div>
            </div>

            {/* Quick Pile Count Buttons */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] font-bold text-slate-500 mr-1">จำนวนเสาเข็ม:</span>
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

            {/* Smart Unit Mistake Warning */}
            {suspectedMeterInCmMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-[11px] text-rose-800 dark:text-rose-200">
                <span>
                  ⚠️ พบค่าเยื้องน้อยกว่า 0.5 ซม. (เช่น 0.05 = 0.5 มม.) — หากกรอกมาจากหน่วย <b>เมตร</b> กดปุ่มนี้เพื่อแปลงเป็นซม.ได้เลย!
                </span>
                <button
                  type="button"
                  onClick={multiplyDeviationsBy100}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10.5px] shrink-0"
                >
                  แปลงเป็น ซม. (×100)
                </button>
              </div>
            )}

            <div className="text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg">
              🧭 อ้างอิงจุดกึ่งกลางเสาตอม่อ = (0, 0) | ตอนนี้กรอกเป็นหน่วย <b className="text-amber-600">{pileUnit === 'm' ? 'เมตร (เช่น 0.05 = 5 ซม.)' : 'เซนติเมตร (เช่น 5 = 5 ซม.)'}</b> | +X ขวา, -X ซ้าย, +Y บน, -Y ล่าง
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <th className="p-1.5 text-center rounded-tl-lg">ต้น</th>
                    <th className="p-1.5 text-center">x0 เดิม ({pileUnit})</th>
                    <th className="p-1.5 text-center">y0 เดิม ({pileUnit})</th>
                    <th className="p-1.5 text-center text-amber-700 dark:text-amber-400">เยื้อง Δx ({pileUnit})</th>
                    <th className="p-1.5 text-center text-amber-700 dark:text-amber-400">เยื้อง Δy ({pileUnit})</th>
                    <th className="p-1.5 text-center rounded-tr-lg">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {form.piles.map((p, idx) => (
                    <tr key={idx}>
                      <td className="p-1 text-center font-extrabold text-indigo-600 dark:text-indigo-400">P{idx + 1}</td>
                      <td className="p-1">
                        <input type="number" step={pileUnit === 'm' ? '0.01' : '0.5'} value={toDisplayUnit(p.x0)} onChange={(e) => updatePileInUnit(idx, 'x0', e.target.value)} className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-semibold" />
                      </td>
                      <td className="p-1">
                        <input type="number" step={pileUnit === 'm' ? '0.01' : '0.5'} value={toDisplayUnit(p.y0)} onChange={(e) => updatePileInUnit(idx, 'y0', e.target.value)} className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-semibold" />
                      </td>
                      <td className="p-1">
                        <input type="number" step={pileUnit === 'm' ? '0.01' : '0.5'} value={toDisplayUnit(p.dx)} onChange={(e) => updatePileInUnit(idx, 'dx', e.target.value)} className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-right font-bold" />
                      </td>
                      <td className="p-1">
                        <input type="number" step={pileUnit === 'm' ? '0.01' : '0.5'} value={toDisplayUnit(p.dy)} onChange={(e) => updatePileInUnit(idx, 'dy', e.target.value)} className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-right font-bold" />
                      </td>
                      <td className="p-1 text-center">
                        <button type="button" disabled={form.piles.length <= 1} onClick={() => removePileRow(idx)} className="p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 3: น้ำหนักลงเสา โมเมนต์ และขนาดฐานราก/เสาเข็ม */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Ruler className="w-4 h-4 text-emerald-500" />
                3. น้ำหนักบรรทุก โมเมนต์ เสาเข็ม และฐานราก
              </div>
              <button
                type="button"
                onClick={() => setSimpleLoadMode((v) => !v)}
                className="text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400 underline"
              >
                {simpleLoadMode ? 'สลับเป็นแยก PD + PL' : 'ไม่รู้แยก D/L? กรอกแรงรวม P ช่องเดียว'}
              </button>
            </div>

            {/* Load & Moment Inputs */}
            {simpleLoadMode ? (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-amber-700 dark:text-amber-400 mb-0.5">แรงลงเสารวม P (ตัน)</label>
                  <input type="number" step="1" value={Number(((Number(form.loadPD) || 0) + (Number(form.loadPL) || 0)).toFixed(2))} onChange={(e) => handleSimpleTotalLoadChange(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border-2 border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs font-extrabold" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">โมเมนต์ Mx (t-m)</label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDx) || 0) + (Number(form.momentMLx) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDx: v * 0.6, momentMLx: v * 0.4 })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">โมเมนต์ My (t-m)</label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDy) || 0) + (Number(form.momentMLy) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDy: v * 0.6, momentMLy: v * 0.4 })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-amber-700 dark:text-amber-400 mb-0.5">PD คงที่ (ตัน)</label>
                  <input type="number" step="1" value={form.loadPD} onChange={(e) => updateField('loadPD', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-xs font-extrabold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-amber-700 dark:text-amber-400 mb-0.5">PL จร (ตัน)</label>
                  <input type="number" step="1" value={form.loadPL} onChange={(e) => updateField('loadPL', e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-xs font-extrabold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Mx รวม (t-m)</label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDx) || 0) + (Number(form.momentMLx) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDx: Number((v * 0.6).toFixed(2)), momentMLx: Number((v * 0.4).toFixed(2)) })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" title="โมเมนต์ดัดจากตอม่อรอบแกน X (ดันเข็มฝั่ง +Y)" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">My รวม (t-m)</label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDy) || 0) + (Number(form.momentMLy) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDy: Number((v * 0.6).toFixed(2)), momentMLy: Number((v * 0.4).toFixed(2)) })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" title="โมเมนต์ดัดจากตอม่อรอบแกน Y (ดันเข็มฝั่ง +X)" />
                </div>
              </div>
            )}

            {/* Pile & Material Spec */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">f'c (ksc)</label>
                <input type="number" step="10" value={form.fc} onChange={(e) => updateField('fc', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">fy (ksc)</label>
                <select value={form.fy} onChange={(e) => updateField('fy', Number(e.target.value))} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                  <option value={4000}>4000 (SD40)</option>
                  <option value={3000}>3000 (SD30)</option>
                  <option value={5000}>5000 (SD50)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">รูปทรงเข็ม</label>
                <select value={form.pileShape} onChange={(e) => updateField('pileShape', e.target.value)} className="w-full px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold">
                  <option value="square">สี่เหลี่ยม</option>
                  <option value="i_shape">ตัวไอ (I)</option>
                  <option value="round">กลม/เจาะ</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ขนาดเข็ม D (ซม.)</label>
                <input type="number" step="1" value={form.pileSizeCm} onChange={(e) => updateField('pileSizeCm', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Psafe (ตัน/ต้น)</label>
                <input type="number" step="1" value={form.pileSafeLoad} onChange={(e) => updateField('pileSafeLoad', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ยอมเพิ่มได้ (%)</label>
                <input type="number" step="1" value={form.overloadAllowPct} onChange={(e) => updateField('overloadAllowPct', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
            </div>

            {/* Cap & Pedestal Geometry */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ฐานเดิม L (ซม.)</label>
                <input type="number" step="5" value={form.capL} onChange={(e) => updateField('capL', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ฐานเดิม B (ซม.)</label>
                <input type="number" step="5" value={form.capB} onChange={(e) => updateField('capB', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-indigo-600 dark:text-indigo-400 mb-0.5">ความลึก H (ซม.)</label>
                <input type="number" step="5" value={form.capH} onChange={(e) => updateField('capH', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/30 text-xs font-extrabold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ตอม่อ cx (ซม.)</label>
                <input type="number" step="5" value={form.cx} onChange={(e) => updateField('cx', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ตอม่อ cy (ซม.)</label>
                <input type="number" step="5" value={form.cy} onChange={(e) => updateField('cy', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">หักระยะ d (ซม.)</label>
                <input type="number" step="1" value={form.effectiveDepthDeduction} onChange={(e) => updateField('effectiveDepthDeduction', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={form.includeCapWeight !== false} onChange={(e) => updateField('includeCapWeight', e.target.checked)} className="accent-emerald-600 rounded" />
                รวมน้ำหนักฐานรากเอง (Wf={res.geometry.newCapWeight}t)
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={Boolean(form.topBottomCage)} onChange={(e) => updateField('topBottomCage', e.target.checked)} className="accent-emerald-600 rounded" />
                ตะแกรงบน-ล่าง
              </label>
            </div>

            {/* Rebar X & Y */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] font-bold text-slate-500 mb-1">เหล็กเสริมแกน X (ตามยาว L)</div>
                <div className="flex items-center gap-1">
                  <input type="number" min="2" max="24" value={form.rebarXCount} onChange={(e) => updateField('rebarXCount', Number(e.target.value))} className="w-12 px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-center" />
                  <span className="text-xs font-bold text-slate-400">×</span>
                  <select value={form.rebarXSize} onChange={(e) => updateField('rebarXSize', e.target.value)} className="flex-1 px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold">
                    {Object.keys(REBAR_BARS).filter((k) => k.startsWith('DB')).map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] font-bold text-slate-500 mb-1">เหล็กเสริมแกน Y (ตามกว้าง B)</div>
                <div className="flex items-center gap-1">
                  <input type="number" min="2" max="24" value={form.rebarYCount} onChange={(e) => updateField('rebarYCount', Number(e.target.value))} className="w-12 px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-center" />
                  <span className="text-xs font-bold text-slate-400">×</span>
                  <select value={form.rebarYSize} onChange={(e) => updateField('rebarYSize', e.target.value)} className="flex-1 px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold">
                    {Object.keys(REBAR_BARS).filter((k) => k.startsWith('DB')).map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: คานร่วม (Strap Beam) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                4. เชื่อมคานร่วมฐานข้างเคียง (Strap Beam)
              </span>
              <div className="flex items-center gap-2">
                <span className={`text-[10.5px] font-bold ${form.enableStrapBeam ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {form.enableStrapBeam ? 'เปิดใช้งาน (เห็นทั้งแปลนและรูปตัด)' : 'ปิดอยู่'}
                </span>
                <input type="checkbox" checked={Boolean(form.enableStrapBeam)} onChange={(e) => updateField('enableStrapBeam', e.target.checked)} className="w-4 h-4 accent-emerald-600 rounded" />
              </div>
            </label>

            {form.enableStrapBeam && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ระยะช่วง L (ม.)</label>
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
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">เข็มข้าง (ต้น)</label>
                  <input type="number" min="1" value={form.strapAdjPileCount} onChange={(e) => updateField('strapAdjPileCount', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">กว้าง b (ซม.)</label>
                  <input type="number" step="5" value={form.strapB} onChange={(e) => updateField('strapB', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ลึก h (ซม.)</label>
                  <input type="number" step="5" value={form.strapH} onChange={(e) => updateField('strapH', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">เหล็กบน (เส้น)</label>
                  <input type="number" min="2" value={form.strapTopBars} onChange={(e) => updateField('strapTopBars', Number(e.target.value))} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ขนาดเหล็กบน</label>
                  <select value={form.strapTopSize} onChange={(e) => updateField('strapTopSize', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                    {Object.keys(REBAR_BARS).filter((k) => k.startsWith('DB')).map((k) => <option key={k} value={k}>{k}</option>)}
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

        {/* ---------------- RIGHT COLUMN: BLUEPRINT + FULL AUDITABLE REPORT (7 cols) ---------------- */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Interactive Plan + Section + Direct CAD Download */}
          <EccentricPileDiagram
            res={res}
            dxfVersion={dxfVersion}
            setDxfVersion={setDxfVersion}
            onExportDxf={handleExportDxf}
            onExportLsp={handleExportLsp}
            exportingCad={exportingCad}
          />

          {/* STEP 1–2: ตารางวิเคราะห์แรงปฏิกิริยาแบบตรวจสอบได้ทุกตัวแปร (ตรงตำรา ม.สยาม!) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                รายการคำนวณขั้นที่ 1–2: พิกัดจริง โมเมนต์ความเฉื่อย และแรงเสาเข็มแต่ละต้น (ตรวจสอบได้ทุกตัวเลข)
              </h4>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                เช็คสมดุล ΣR = {res.reactions.sumRserv} ตัน (P = {res.loads.P_serv} ตัน) ✓
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">จุดศูนย์ถ่วง CG (ซม. / ม.)</div>
                <div className="font-extrabold">({res.eccentricity.xCG}, {res.eccentricity.yCG}) ซม.</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">โมเมนต์รวม Mx / My (t-m)</div>
                <div className="font-extrabold text-amber-600 dark:text-amber-400">{res.loads.Mx_serv} / {res.loads.My_serv}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">Ix / Iy / Ixy (ม.²)</div>
                <div className="font-extrabold text-[11px]">{res.eccentricity.Ix_m2} / {res.eccentricity.Iy_m2} / {res.eccentricity.Ixy_m2}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">ค่าคงที่ m / n (t/m)</div>
                <div className="font-extrabold text-indigo-600 dark:text-indigo-400">{res.eccentricity.mCoeff_serv} / {res.eccentricity.nCoeff_serv}</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white text-[11px]">
                    <th className="p-2 text-center rounded-tl-lg">เข็ม</th>
                    <th className="p-2 text-right">พิกัดจริง (ซม.)</th>
                    <th className="p-2 text-right">X=x-Xcg (ม.)</th>
                    <th className="p-2 text-right">Y=y-Ycg (ม.)</th>
                    <th className="p-2 text-right">R ใช้งาน (ตัน)</th>
                    <th className="p-2 text-right">Ru ประลัย (ตัน)</th>
                    <th className="p-2 text-center rounded-tr-lg">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {res.piles.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-2 text-center font-extrabold text-indigo-600 dark:text-indigo-400">P{p.id}</td>
                      <td className="p-2 text-right font-mono text-[11px]">({p.x.toFixed(1)}, {p.y.toFixed(1)})</td>
                      <td className="p-2 text-right font-mono text-[11px]">{(p.xr / 100).toFixed(3)}</td>
                      <td className="p-2 text-right font-mono text-[11px]">{(p.yr / 100).toFixed(3)}</td>
                      <td className="p-2 text-right font-extrabold text-slate-900 dark:text-white">{p.Rserv.toFixed(2)}</td>
                      <td className="p-2 text-right text-slate-600 dark:text-slate-300">{p.Ru.toFixed(2)}</td>
                      <td className="p-2 text-center"><StatusBadge ok={p.isOk} okText="OK" ngText={p.isTension ? 'แรงถอน!' : 'เกินเกณฑ์'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* STEP 3: ตารางตรวจสอบกำลังคอนกรีตและเหล็กเสริมฐานราก (ตรงกับ Excel 100%!) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                รายการคำนวณขั้นที่ 3: ตรวจสอบกำลังคอนกรีตและเหล็กเสริมฐานราก (ตรงกับ Excel 100%)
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
                    <td className="p-2 font-bold">3.1 ดัดแกน X (φMn ≥ Mu)</td>
                    <td className="p-2 text-right font-bold">{res.structural.MuX} t-m</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexX.phiMn} t-m</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">{form.rebarXCount}-{form.rebarXSize} (As={res.structural.flexX.As} cm², ω={res.structural.flexX.omega})</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexX.phiMn >= res.structural.MuX - 1e-6} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.2 เหล็กขั้นต่ำแกน X (As ≥ As,min)</td>
                    <td className="p-2 text-right">{res.structural.flexX.AsMin} cm²</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexX.As} cm²</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">B={res.geometry.newCapB}×H={res.geometry.capH} ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexX.asMinOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.3 ดัดแกน Y (φMn ≥ Mu)</td>
                    <td className="p-2 text-right font-bold">{res.structural.MuY} t-m</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexY.phiMn} t-m</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">{form.rebarYCount}-{form.rebarYSize} (As={res.structural.flexY.As} cm², ω={res.structural.flexY.omega})</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexY.phiMn >= res.structural.MuY - 1e-6} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.4 เหล็กขั้นต่ำแกน Y (As ≥ As,min)</td>
                    <td className="p-2 text-right">{res.structural.flexY.AsMin} cm²</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.flexY.As} cm²</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">L={res.geometry.newCapL}×H={res.geometry.capH} ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.flexY.asMinOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.5 เฉือนทางเดียวแกน X</td>
                    <td className="p-2 text-right font-bold">{res.structural.VuX} ton</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.phiVcX} ton</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">{res.structural.xvX !== null ? `ระยะ xv=${res.structural.xvX} ซม.` : `ไม่มีเข็มนอกระนาบ d=${res.geometry.d} ซม.`}</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.shearXOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.6 เฉือนทางเดียวแกน Y</td>
                    <td className="p-2 text-right font-bold">{res.structural.VuY} ton</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.phiVcY} ton</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">{res.structural.xvY !== null ? `ระยะ xv=${res.structural.xvY} ซม.` : `ไม่มีเข็มนอกระนาบ d=${res.geometry.d} ซม.`}</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.shearYOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.7 เฉือนทะลุรอบตอม่อ (Punching)</td>
                    <td className="p-2 text-right font-bold">{res.structural.Vup} ton</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.phiVcp} ton</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">เส้นรอบรูปวิกฤต bo = {res.structural.b0} ซม.</td>
                    <td className="p-2 text-center"><StatusBadge ok={res.structural.punchingOk} okText="OK" ngText="NG" /></td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">3.8 ระยะฝังยึดงอฉากแกน X (Ldh)</td>
                    <td className="p-2 text-right">{res.structural.hasCantileverX ? `${res.structural.LdhX} ซม.` : '-'}</td>
                    <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.structural.hasCantileverX ? `${res.structural.availLenX} ซม.` : '-'}</td>
                    <td className="p-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {res.structural.hasCantileverX ? 'ระยะยื่นจากผิวตอม่อหักระยะหุ้มปลาย 7.5 ซม.' : 'ไม่เข้าข่าย (ฐาน 1 ต้น — เสาเข็มอยู่ใต้ตอม่อโดยตรง)'}
                    </td>
                    <td className="p-2 text-center">
                      <StatusBadge ok={res.structural.devLenXOk} okText={res.structural.hasCantileverX ? 'OK' : 'N/A (ผ่าน)'} ngText="NG" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* STEP 4: รายการคำนวณคานร่วม Strap Beam */}
          {res.strap && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-300 dark:border-amber-800/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-amber-900 dark:text-amber-300">
                  รายการคำนวณขั้นที่ 4: คานร่วม (Strap Beam {res.strap.bStrap}×{res.strap.hStrap} ซม.)
                </h4>
                <StatusBadge ok={res.strap.allStrapOk} okText="คานร่วมผ่าน (OK)" ngText="ปรับแก้คานร่วม (NG)" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-amber-900 text-white text-[11px]">
                      <th className="p-2 text-left rounded-tl-lg">รายการตรวจคานร่วม</th>
                      <th className="p-2 text-right">ค่าแรง</th>
                      <th className="p-2 text-right">กำลัง/เกณฑ์</th>
                      <th className="p-2 text-left">รายละเอียด / เหล็กเสริม</th>
                      <th className="p-2 text-center rounded-tr-lg">ผลลัพธ์</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="p-2 font-bold">แรงเสาเข็มฐานเยื้อง (ใหม่)</td>
                      <td className="p-2 text-right font-bold">{res.strap.rPileEccAfter} ton</td>
                      <td className="p-2 text-right font-bold">{res.materials.pileAllow} ton</td>
                      <td className="p-2 text-[11px] text-slate-500">Recc={res.strap.Recc_s}t / {res.geometry.N} ต้น (เช็ค ΣP-ΣR={res.strap.checkSumDiff})</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapPileEccOk} okText="OK" ngText="NG" /></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">แรงเสาเข็มฐานข้างเคียง</td>
                      <td className="p-2 text-right font-bold">{res.strap.rPileAdjAfter} ton</td>
                      <td className="p-2 text-right font-bold">{res.strap.adjAllow} ton</td>
                      <td className="p-2 text-[11px] text-slate-500">Radj={res.strap.Radj_s}t / {res.strap.adjN} ต้น (Lsupport={res.strap.LsupportM} ม.)</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapPileAdjOk} okText="OK" ngText="NG" /></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">โมเมนต์ดัดสูงสุดในคานร่วม</td>
                      <td className="p-2 text-right font-bold">{res.strap.Mmax_u} t-m</td>
                      <td className="p-2 text-right font-extrabold text-indigo-600 dark:text-indigo-400">{res.strap.strapFlex.phiMn} t-m</td>
                      <td className="p-2 text-[11px] text-slate-500">{res.strap.topBars}-{res.strap.topSize} (d={res.strap.dStrap} ซม., As={res.strap.strapFlex.As} cm²)</td>
                      <td className="p-2 text-center"><StatusBadge ok={res.strap.strapFlexOk} okText="OK" ngText="NG" /></td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">แรงเฉือนช่วงคานร่วม</td>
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

          {/* ENGINEERING VERIFICATION NOTES */}
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 p-3.5">
            <button type="button" onClick={() => setShowAuditNotes((v) => !v)} className="w-full flex items-center justify-between text-xs font-extrabold text-indigo-900 dark:text-indigo-300">
              <span className="flex items-center gap-1.5"><Info className="w-4 h-4" /> สูตรวิศวกรรมอ้างอิง & การตรวจสอบความถูกต้อง 100%</span>
              {showAuditNotes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAuditNotes && (
              <ul className="mt-2 space-y-1 text-[11px] text-slate-700 dark:text-slate-300 list-disc pl-5 leading-relaxed">
                <li><b>สูตรเดียวกับบทความวิชาการ ม.สยาม (ทฤษฎีความยืดหยุ่น 2 แกน):</b> Ri = P/N + m·X + n·Y โดย m = (My·Ix - Mx·Ixy)/(Ix·Iy - Ixy²) และ n = (Mx·Iy - My·Ixy)/(Ix·Iy - Ixy²) — ทั้งหน้าเว็บและ Excel มีสูตรคำนวณสดตรงกันทุกเซลล์!</li>
                <li><b>ไฟล์ CAD (.DXF) รองรับ AutoCAD 2007–2022+:</b> เลือกเวอร์ชันได้ตั้งแต่ `2007 (AC1021)`, `2010`, `2013`, `2018–2022` และ `R12 สากล` พร้อมฟอนต์ไทย `AI_THAI` แยกเลเยอร์ครบทั้งแบบแปลน รูปตัด คานร่วม และตารางคำนวณ</li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
