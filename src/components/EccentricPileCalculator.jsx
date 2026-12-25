import React, { useState, useMemo, useEffect } from 'react';
import {
  FileSpreadsheet, Printer, Save, Trash2, Plus, CheckCircle, AlertTriangle,
  ShieldAlert, Sparkles, Compass, Ruler, Layers, Info, Download,
  ArrowRight, ChevronDown, ChevronUp, Calculator, BookmarkCheck, FileCode2,
  HelpCircle, Zap, CopyPlus
} from 'lucide-react';
import {
  DESIGN_CODES,
  REBAR_BARS,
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
// Supports:
//  - style = 'standard' (ธรรมดา — พื้นเข้ม อ่านค่าง่าย วิเคราะห์ไว)
//  - style = 'detailed' (สวยงาม — สไตล์แบบก่อสร้าง DVP S-11 พื้นขาว ตะแกรงเหล็กเต็ม + หัวเข็ม + ดินถม!)
// ============================================================================
function EccentricPileDiagram({
  res,
  cadStyle,
  setCadStyle,
  dxfVersion,
  setDxfVersion,
  onExportDxf,
  onExportLsp,
  exportingCad
}) {
  const [view, setView] = useState('both'); // 'both' | 'plan' | 'section'
  const [planZoomMode, setPlanZoomMode] = useState('full'); // 'full' | 'eccentric'
  const { geometry: g, materials: m, eccentricity: ecc, piles, strap, input } = res;
  const isDetailed = cadStyle === 'detailed';

  const rbXCount = Math.max(2, Math.round(Number(input.rebarXCount) || 4));
  const rbYCount = Math.max(2, Math.round(Number(input.rebarYCount) || 5));
  const rbXSize = input.rebarXSize || 'DB20';
  const rbYSize = input.rebarYSize || 'DB16';
  const spX = ((g.newCapB - 15) / Math.max(1, rbXCount - 1) / 100).toFixed(2);
  const spY = ((g.newCapL - 15) / Math.max(1, rbYCount - 1) / 100).toFixed(2);

  // Palette switches cleanly between Standard (Dark Blueprint) and Detailed (DVP S-11 White Shop Drawing)
  const pal = isDetailed
    ? {
        bg: '#ffffff',
        borderClass: 'border-slate-300 dark:border-slate-700',
        grid: 'rgba(15, 23, 42, 0.045)',
        axis: '#64748b',
        capFill: 'rgba(241, 245, 249, 0.7)',
        capStroke: '#0f172a',
        origStroke: '#94a3b8',
        colFill: 'rgba(226, 232, 240, 0.9)',
        colStroke: '#0f172a',
        pileOkFill: 'rgba(186, 230, 253, 0.45)',
        pileOkStroke: '#0369a1',
        pileNgFill: 'rgba(254, 205, 211, 0.6)',
        pileNgStroke: '#be123c',
        rebar: '#dc2626',
        rebarSec: '#1d4ed8',
        dim: '#047857',
        textMain: '#0f172a',
        textSub: '#334155',
        cg: '#d97706',
        strapFill: 'rgba(254, 243, 199, 0.75)',
        strapStroke: '#b45309'
      }
    : {
        bg: '#020617',
        borderClass: 'border-slate-800',
        grid: 'rgba(148, 163, 184, 0.08)',
        axis: '#475569',
        capFill: 'rgba(16, 185, 129, 0.14)',
        capStroke: '#10b981',
        origStroke: '#94a3b8',
        colFill: 'rgba(168, 85, 247, 0.30)',
        colStroke: '#c084fc',
        pileOkFill: 'rgba(56, 189, 248, 0.28)',
        pileOkStroke: '#38bdf8',
        pileNgFill: 'rgba(244, 63, 94, 0.34)',
        pileNgStroke: '#fb7185',
        rebar: '#38bdf8',
        rebarSec: '#f87171',
        dim: '#34d399',
        textMain: '#f8fafc',
        textSub: '#cbd5e1',
        cg: '#facc15',
        strapFill: 'rgba(245, 158, 11, 0.22)',
        strapStroke: '#f59e0b'
      };

  // --- PLAN VIEW GEOMETRY ---
  const planSvg = useMemo(() => {
    const showStrapInPlan = Boolean(strap) && planZoomMode === 'full';
    const spanCm = strap ? strap.spanM * 100 : 0;
    const adjCapL = Math.max(g.capL, 110);
    const adjCapB = Math.max(g.capB, 70);

    const rawMinX = Math.min(-g.capL / 2, g.xMinReq);
    const rawMaxX = showStrapInPlan ? Math.max(g.xMaxReq, spanCm + adjCapL / 2) : Math.max(g.capL / 2, g.xMaxReq);
    const rawMinY = showStrapInPlan ? Math.min(-g.capB / 2, g.yMinReq, -adjCapB / 2) : Math.min(-g.capB / 2, g.yMinReq);
    const rawMaxY = showStrapInPlan ? Math.max(g.capB / 2, g.yMaxReq, adjCapB / 2) : Math.max(g.capB / 2, g.yMaxReq);

    const padX = Math.max((rawMaxX - rawMinX) * 0.22, 42);
    const padY = Math.max((rawMaxY - rawMinY) * 0.38, 46);
    const minX = rawMinX - padX;
    const maxX = rawMaxX + padX;
    const minY = rawMinY - padY;
    const maxY = rawMaxY + padY;
    const spanX = Math.max(maxX - minX, 90);
    const spanY = Math.max(maxY - minY, 90);

    const W = 520;
    const H = 320;
    const scale = Math.min((W - 72) / spanX, (H - 76) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const sx = (xCm) => W / 2 + (xCm - midX) * scale;
    const sy = (yCm) => H / 2 - (yCm - midY) * scale;
    const pileDrawR = Math.max(4.5, (m.D / 2) * scale);

    // Rebar mesh coordinates inside enlarged cap (for Detailed S-11 mode!)
    const cov = 7.5;
    const mL = sx(g.xMinReq + cov);
    const mR = sx(g.xMaxReq - cov);
    const mT = sy(g.yMaxReq - cov);
    const mB = sy(g.yMinReq + cov);

    // Formatting helper for crisp cm dims (DRMK F1E / F2E style)
    const fCm = (v) => {
      const a = Math.abs(v);
      return Math.abs(a - Math.round(a)) < 0.05 ? `${Math.round(a)}` : a.toFixed(1);
    };
    const sortedByX = [...piles].sort((a, b) => a.x - b.x);
    const pLeft = sortedByX[0];
    const pRight = sortedByX[sortedByX.length - 1];
    const extR = g.xMaxReq - g.capL / 2;
    const extL = -g.capL / 2 - g.xMinReq;
    const extT = g.yMaxReq - g.capB / 2;
    const extB = -g.capB / 2 - g.yMinReq;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} style={{ backgroundColor: pal.bg }} className={`w-full h-auto rounded-xl border ${pal.borderClass}`}>
        <defs>
          <pattern id={`epGrid-${cadStyle}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke={pal.grid} strokeWidth="0.8" />
          </pattern>
          <pattern id={`epExpHatch-${cadStyle}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke={isDetailed ? '#94a3b8' : '#34d399'} strokeWidth="1" opacity={isDetailed ? '0.55' : '0.35'} />
          </pattern>
          <marker id="arrowAmber3" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
          </marker>
        </defs>
        <rect width={W} height={H} fill={`url(#epGrid-${cadStyle})`} />

        {/* Center Axes X & Y */}
        <line x1={16} y1={sy(0)} x2={W - 16} y2={sy(0)} stroke={pal.axis} strokeWidth="0.85" strokeDasharray="6 3 2 3" />
        <line x1={sx(0)} y1={24} x2={sx(0)} y2={H - 24} stroke={pal.axis} strokeWidth="0.85" strokeDasharray="6 3 2 3" />
        {showStrapInPlan && (
          <line x1={sx(spanCm)} y1={24} x2={sx(spanCm)} y2={H - 24} stroke={pal.axis} strokeWidth="0.85" strokeDasharray="6 3 2 3" />
        )}

        {/* Strap Beam + Adjacent Footing IN PLAN VIEW */}
        {showStrapInPlan && (
          <g>
            <rect
              x={sx(g.xMaxReq)}
              y={sy(strap.bStrap / 2)}
              width={Math.max(4, (spanCm - adjCapL / 2 - g.xMaxReq) * scale)}
              height={Math.max(6, strap.bStrap * scale)}
              fill={pal.strapFill}
              stroke={pal.strapStroke}
              strokeWidth="2"
            />
            <line x1={sx(0)} y1={sy(strap.bStrap * 0.3)} x2={sx(spanCm)} y2={sy(strap.bStrap * 0.3)} stroke={pal.rebar} strokeWidth="1.2" strokeDasharray="4 2" />
            <line x1={sx(0)} y1={sy(-strap.bStrap * 0.3)} x2={sx(spanCm)} y2={sy(-strap.bStrap * 0.3)} stroke={pal.rebar} strokeWidth="1.2" strokeDasharray="4 2" />
            <text x={(sx(g.xMaxReq) + sx(spanCm - adjCapL / 2)) / 2} y={sy(strap.bStrap / 2) - 8} textAnchor="middle" fill={pal.strapStroke} fontSize="9.5" fontWeight="bold">
              คานร่วม {strap.bStrap}×{strap.hStrap} ซม.
            </text>

            <rect x={sx(spanCm - adjCapL / 2)} y={sy(adjCapB / 2)} width={adjCapL * scale} height={adjCapB * scale} fill={pal.capFill} stroke={pal.origStroke} strokeWidth="1.8" />
            <rect x={sx(spanCm - g.cx / 2)} y={sy(g.cy / 2)} width={Math.max(6, g.cx * scale)} height={Math.max(6, g.cy * scale)} fill={pal.colFill} stroke={pal.colStroke} strokeWidth="1.5" />
            {Array.from({ length: Math.min(strap.adjN, 4) }).map((_, k) => {
              const adjSp = strap.adjN > 1 ? Math.min(adjCapL * 0.56, m.D * 3) : 0;
              const ax = strap.adjN === 1 ? spanCm : spanCm + (k % 2 === 0 ? -adjSp / 2 : adjSp / 2);
              const ay = strap.adjN <= 2 ? 0 : (k < 2 ? adjCapB * 0.24 : -adjCapB * 0.24);
              return input.pileShape === 'round' ? (
                <circle key={`adjp-${k}`} cx={sx(ax)} cy={sy(ay)} r={pileDrawR} fill={pal.pileOkFill} stroke={pal.origStroke} strokeWidth="1.2" />
              ) : (
                <rect key={`adjp-${k}`} x={sx(ax) - pileDrawR} y={sy(ay) - pileDrawR} width={pileDrawR * 2} height={pileDrawR * 2} fill={pal.pileOkFill} stroke={pal.origStroke} strokeWidth="1.2" />
              );
            })}
            <text x={sx(spanCm)} y={sy(-adjCapB / 2) + 15} textAnchor="middle" fill={pal.textSub} fontSize="9" fontWeight="bold">ฐานข้างเคียง ({strap.adjN} ต้น)</text>

            <line x1={sx(0)} y1={42} x2={sx(spanCm)} y2={42} stroke={pal.dim} strokeWidth="1.3" />
            <line x1={sx(0)} y1={35} x2={sx(0)} y2={49} stroke={pal.dim} strokeWidth="1.2" />
            <line x1={sx(spanCm)} y1={35} x2={sx(spanCm)} y2={49} stroke={pal.dim} strokeWidth="1.2" />
            <text x={(sx(0) + sx(spanCm)) / 2} y={37} textAnchor="middle" fill={pal.dim} fontSize="10" fontWeight="bold">
              ระยะช่วงคานร่วม Lspan = {strap.spanM} ม.
            </text>
          </g>
        )}

        {/* Enlarged New Eccentric Pile Cap + Hatched Expansion Strips (อ.อดิเทพ p.3!) */}
        <rect x={sx(g.xMinReq)} y={sy(g.yMaxReq)} width={g.newCapL * scale} height={g.newCapB * scale} fill={pal.capFill} stroke={pal.capStroke} strokeWidth="2.1" />
        {isDetailed && g.capExpanded && (
          <g>
            {extL > 0.5 && <rect x={sx(g.xMinReq)} y={sy(g.yMaxReq)} width={extL * scale} height={g.newCapB * scale} fill={`url(#epExpHatch-${cadStyle})`} />}
            {extR > 0.5 && <rect x={sx(g.capL / 2)} y={sy(g.yMaxReq)} width={extR * scale} height={g.newCapB * scale} fill={`url(#epExpHatch-${cadStyle})`} />}
            {extT > 0.5 && <rect x={sx(Math.max(g.xMinReq, -g.capL / 2))} y={sy(g.yMaxReq)} width={(Math.min(g.xMaxReq, g.capL / 2) - Math.max(g.xMinReq, -g.capL / 2)) * scale} height={extT * scale} fill={`url(#epExpHatch-${cadStyle})`} />}
            {extB > 0.5 && <rect x={sx(Math.max(g.xMinReq, -g.capL / 2))} y={sy(-g.capB / 2)} width={(Math.min(g.xMaxReq, g.capL / 2) - Math.max(g.xMinReq, -g.capL / 2)) * scale} height={extB * scale} fill={`url(#epExpHatch-${cadStyle})`} />}
          </g>
        )}

        {/* Original Pile Cap (Dashed) */}
        <rect x={sx(-g.capL / 2)} y={sy(g.capB / 2)} width={g.capL * scale} height={g.capB * scale} fill="none" stroke={pal.origStroke} strokeWidth="1.1" strokeDasharray="4 3" />

        {/* 2-Pile Diagonal Pile-Axis Centerline through CG (อ.อดิเทพ p.3 & p.6!) */}
        {g.N === 2 && !showStrapInPlan && (
          <line
            x1={sx(piles[0].x)}
            y1={sy(piles[0].y)}
            x2={sx(piles[1].x)}
            y2={sy(piles[1].y)}
            stroke={pal.cg}
            strokeWidth="1.2"
            strokeDasharray="5 2 1.5 2"
          />
        )}

        {/* DETAILED S-11 MODE: FULL REBAR MESH INSIDE PLAN VIEW! */}
        {isDetailed && !showStrapInPlan && (
          <g opacity="0.88">
            {Array.from({ length: Math.min(rbXCount, 12) }).map((_, i) => {
              const cnt = Math.min(rbXCount, 12);
              const py = mT + (cnt > 1 ? (i * (mB - mT)) / (cnt - 1) : (mB - mT) / 2);
              return (
                <g key={`rx-${i}`}>
                  <line x1={mL} y1={py} x2={mR} y2={py} stroke={pal.rebar} strokeWidth="1.15" />
                  <line x1={mL} y1={py} x2={mL + 4} y2={py - 3.5} stroke={pal.rebar} strokeWidth="1.1" />
                  <line x1={mR} y1={py} x2={mR - 4} y2={py - 3.5} stroke={pal.rebar} strokeWidth="1.1" />
                </g>
              );
            })}
            {Array.from({ length: Math.min(rbYCount, 14) }).map((_, j) => {
              const cnt = Math.min(rbYCount, 14);
              const px = mL + (cnt > 1 ? (j * (mR - mL)) / (cnt - 1) : (mR - mL) / 2);
              return (
                <g key={`ry-${j}`}>
                  <line x1={px} y1={mT} x2={px} y2={mB} stroke={pal.rebarSec} strokeWidth="1.05" />
                  <line x1={px} y1={mT} x2={px + 3.5} y2={mT + 4} stroke={pal.rebarSec} strokeWidth="1" />
                  <line x1={px} y1={mB} x2={px + 3.5} y2={mB - 4} stroke={pal.rebarSec} strokeWidth="1" />
                </g>
              );
            })}
          </g>
        )}

        {/* Section Cut Bubbles (1)-(1) in Detailed Mode (cleanly outside Y dim labels!) */}
        {isDetailed && !showStrapInPlan && (
          <g>
            <circle cx={sx(g.xMinReq) - (g.N === 2 ? 42 : 26)} cy={sy(0)} r="8.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <text x={sx(g.xMinReq) - (g.N === 2 ? 42 : 26)} y={sy(0) + 3} textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="bold">1</text>
            <circle cx={sx(g.xMaxReq) + (g.N === 2 ? 42 : 26)} cy={sy(0)} r="8.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <text x={sx(g.xMaxReq) + (g.N === 2 ? 42 : 26)} y={sy(0) + 3} textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="bold">1</text>
          </g>
        )}

        {/* DRMK F1E Δx / Δy Edge Extension Callouts (1-Pile) */}
        {!showStrapInPlan && g.N === 1 && (
          <g fontSize="8.5" fontWeight="bold" fill={pal.dim}>
            {extR > 0.4 && (
              <text x={(sx(g.capL / 2) + sx(g.xMaxReq)) / 2} y={sy(g.yMaxReq) - 18} textAnchor="middle">
                +{fCm(extR)} ซม.
              </text>
            )}
            {extL > 0.4 && (
              <text x={(sx(g.xMinReq) + sx(-g.capL / 2)) / 2} y={sy(g.yMaxReq) - 18} textAnchor="middle">
                +{fCm(extL)} ซม.
              </text>
            )}
            {extT > 0.4 && (
              <text x={sx(g.xMinReq) - 6} y={(sy(g.yMaxReq) + sy(g.capB / 2)) / 2 + 3} textAnchor="end">
                +{fCm(extT)}
              </text>
            )}
            {extB > 0.4 && (
              <text x={sx(g.xMinReq) - 6} y={(sy(g.yMinReq) + sy(-g.capB / 2)) / 2 + 3} textAnchor="end">
                +{fCm(extB)}
              </text>
            )}
          </g>
        )}

        {/* DRMK F2E Stepped Top X Dims + BOTH Left & Right Eccentric Y Dims (2-Pile!) */}
        {!showStrapInPlan && g.N === 2 && (() => {
          const xPts = [g.xMinReq, pLeft.x];
          if (pLeft.x < -12 && pRight.x > 12) xPts.push(0);
          xPts.push(pRight.x, g.xMaxReq);
          const cleanPts = xPts.sort((a, b) => a - b).filter((v, idx, arr) => idx === 0 || v - arr[idx - 1] >= 8);
          const yDimTop = sy(g.yMaxReq) - 15;
          const xDimL = sx(g.xMinReq) - 13;
          const xDimR = sx(g.xMaxReq) + 13;
          return (
            <g fontSize="8" fontWeight="bold" fill={pal.dim}>
              <line x1={sx(g.xMinReq)} y1={yDimTop} x2={sx(g.xMaxReq)} y2={yDimTop} stroke={pal.dim} strokeWidth="0.95" />
              {cleanPts.map((xp, idx) => (
                <line key={`xt-${idx}`} x1={sx(xp)} y1={sy(g.yMaxReq) - 3} x2={sx(xp)} y2={yDimTop - 4} stroke={pal.dim} strokeWidth="0.85" />
              ))}
              {cleanPts.slice(0, -1).map((xp, idx) => (
                <text key={`xl-${idx}`} x={(sx(xp) + sx(cleanPts[idx + 1])) / 2} y={yDimTop - 4} textAnchor="middle">
                  {fCm(cleanPts[idx + 1] - xp)}
                </text>
              ))}
              {/* Left Eccentric Y split at pLeft.y */}
              <line x1={xDimL} y1={sy(g.yMaxReq)} x2={xDimL} y2={sy(g.yMinReq)} stroke={pal.dim} strokeWidth="0.9" />
              <line x1={sx(g.xMinReq) - 2} y1={sy(pLeft.y)} x2={xDimL - 4} y2={sy(pLeft.y)} stroke={pal.dim} strokeWidth="0.85" />
              <text x={xDimL - 3} y={(sy(g.yMaxReq) + sy(pLeft.y)) / 2 + 2.5} textAnchor="end">{fCm(g.yMaxReq - pLeft.y)}</text>
              <text x={xDimL - 3} y={(sy(pLeft.y) + sy(g.yMinReq)) / 2 + 2.5} textAnchor="end">{fCm(pLeft.y - g.yMinReq)}</text>
              {/* Right Eccentric Y split at pRight.y */}
              <line x1={xDimR} y1={sy(g.yMaxReq)} x2={xDimR} y2={sy(g.yMinReq)} stroke={pal.dim} strokeWidth="0.9" />
              <line x1={sx(g.xMaxReq) + 2} y1={sy(pRight.y)} x2={xDimR + 4} y2={sy(pRight.y)} stroke={pal.dim} strokeWidth="0.85" />
              <text x={xDimR + 3} y={(sy(g.yMaxReq) + sy(pRight.y)) / 2 + 2.5} textAnchor="start">{fCm(g.yMaxReq - pRight.y)}</text>
              <text x={xDimR + 3} y={(sy(pRight.y) + sy(g.yMinReq)) / 2 + 2.5} textAnchor="start">{fCm(pRight.y - g.yMinReq)}</text>
            </g>
          );
        })()}

        {/* Original Pile Positions & Shift Vectors */}
        {piles.map((p) => {
          const cx0 = sx(p.x0);
          const cy0 = sy(p.y0);
          return (
            <g key={`orig-${p.id}`}>
              {input.pileShape === 'round' ? (
                <circle cx={cx0} cy={cy0} r={pileDrawR} fill="none" stroke={pal.origStroke} strokeWidth="1" strokeDasharray="3 2" />
              ) : (
                <rect x={cx0 - pileDrawR} y={cy0 - pileDrawR} width={pileDrawR * 2} height={pileDrawR * 2} fill="none" stroke={pal.origStroke} strokeWidth="1" strokeDasharray="3 2" />
              )}
              {p.shiftTotal > 0.2 && !showStrapInPlan && (
                <line x1={cx0} y1={cy0} x2={sx(p.x)} y2={sy(p.y)} stroke="#f59e0b" strokeWidth="1.6" markerEnd="url(#arrowAmber3)" />
              )}
            </g>
          );
        })}

        {/* Actual Shifted Piles (with Custom Pile Labels & zero overlap on 1-pile!) */}
        {piles.map((p) => {
          const cxA = sx(p.x);
          const cyA = sy(p.y);
          const fill = p.isOk ? pal.pileOkFill : pal.pileNgFill;
          const stroke = p.isOk ? pal.pileOkStroke : pal.pileNgStroke;
          return (
            <g key={`act-${p.id}`}>
              {input.pileShape === 'round' ? (
                <circle cx={cxA} cy={cyA} r={pileDrawR} fill={fill} stroke={stroke} strokeWidth="1.8" />
              ) : (
                <rect x={cxA - pileDrawR} y={cyA - pileDrawR} width={pileDrawR * 2} height={pileDrawR * 2} fill={fill} stroke={stroke} strokeWidth="1.8" />
              )}
              {isDetailed && (
                <>
                  <circle cx={cxA - pileDrawR * 0.45} cy={cyA - pileDrawR * 0.45} r="1.4" fill={stroke} />
                  <circle cx={cxA + pileDrawR * 0.45} cy={cyA - pileDrawR * 0.45} r="1.4" fill={stroke} />
                  <circle cx={cxA - pileDrawR * 0.45} cy={cyA + pileDrawR * 0.45} r="1.4" fill={stroke} />
                  <circle cx={cxA + pileDrawR * 0.45} cy={cyA + pileDrawR * 0.45} r="1.4" fill={stroke} />
                </>
              )}
              {!showStrapInPlan && g.N > 1 && (
                <text x={cxA} y={cyA - pileDrawR - 5} textAnchor="middle" fill={pal.textMain} fontSize="9.5" fontWeight="bold">
                  {p.label} ({p.Rserv}t)
                </text>
              )}
            </g>
          );
        })}

        {/* Eccentric Column Pedestal at (0,0) + 8 Rebar Dots in Detailed Mode */}
        <rect x={sx(-g.cx / 2)} y={sy(g.cy / 2)} width={Math.max(8, g.cx * scale)} height={Math.max(8, g.cy * scale)} fill={pal.colFill} stroke={pal.colStroke} strokeWidth="1.8" />
        {isDetailed && !showStrapInPlan && g.cx * scale > 16 && (
          <g>
            <rect x={sx(-g.cx / 2) + 4} y={sy(g.cy / 2) + 4} width={g.cx * scale - 8} height={g.cy * scale - 8} fill="none" stroke={pal.rebar} strokeWidth="0.9" />
            {[-1, 0, 1].map((ix) =>
              [-1, 0, 1].map((iy) => {
                if (ix === 0 && iy === 0) return null;
                return <circle key={`cd-${ix}-${iy}`} cx={sx(0) + ix * (g.cx * scale * 0.34)} cy={sy(0) + iy * (g.cy * scale * 0.34)} r="1.8" fill={pal.colStroke} />;
              })
            )}
          </g>
        )}
        {!showStrapInPlan && !isDetailed && g.N > 1 && (
          <text x={sx(0)} y={sy(0) + 3} textAnchor="middle" fill={pal.textMain} fontSize="8.5" fontWeight="bold">เสา {g.cx}×{g.cy}</text>
        )}

        {/* Pile Group CG Crosshair (Zero Overlap Labels placed outside the cap box for 1-pile!) */}
        <g>
          <line x1={sx(ecc.xCG) - 5} y1={sy(ecc.yCG) - 5} x2={sx(ecc.xCG) + 5} y2={sy(ecc.yCG) + 5} stroke={pal.cg} strokeWidth="2" />
          <line x1={sx(ecc.xCG) - 5} y1={sy(ecc.yCG) + 5} x2={sx(ecc.xCG) + 5} y2={sy(ecc.yCG) - 5} stroke={pal.cg} strokeWidth="2" />
        </g>

        {/* Clean Non-Overlapping Top Callout Bar for 1-Pile & CG */}
        {!showStrapInPlan && (
          <g>
            {g.N === 1 && (
              <text x={sx(g.xMinReq)} y={sy(g.yMaxReq) - 6} fill={pal.textMain} fontSize="9" fontWeight="bold">
                {piles[0].label} ({piles[0].Rserv}t) | เสา {g.cx}×{g.cy}
              </text>
            )}
            <text x={W - 12} y={17} textAnchor="end" fill={pal.cg} fontSize="9" fontWeight="bold">
              CG ({ecc.xCG}, {ecc.yCG}) ซม.
            </text>
          </g>
        )}

        {/* Bottom Dimension (Enlarged Cap Lnew × Bnew + Rebar Callout in Detailed Mode) */}
        <line x1={sx(g.xMinReq)} y1={sy(g.yMinReq) + 15} x2={sx(g.xMaxReq)} y2={sy(g.yMinReq) + 15} stroke={pal.dim} strokeWidth="1.2" />
        <line x1={sx(g.xMinReq)} y1={sy(g.yMinReq) + 6} x2={sx(g.xMinReq)} y2={sy(g.yMinReq) + 20} stroke={pal.dim} strokeWidth="1" />
        <line x1={sx(g.xMaxReq)} y1={sy(g.yMinReq) + 6} x2={sx(g.xMaxReq)} y2={sy(g.yMinReq) + 20} stroke={pal.dim} strokeWidth="1" />
        <text x={(sx(g.xMinReq) + sx(g.xMaxReq)) / 2} y={sy(g.yMinReq) + 28} textAnchor="middle" fill={pal.dim} fontSize="9.5" fontWeight="bold">
          L={g.newCapL} × B={g.newCapB} ซม. {isDetailed && !showStrapInPlan ? `| ${rbXCount}-${rbXSize}@${spX}m / ${rbYCount}-${rbYSize}@${spY}m` : ''}
        </text>

        {/* Title Top-Left */}
        <text x={12} y={17} fill={pal.textMain} fontSize="10.5" fontWeight="bold">
          {showStrapInPlan
            ? 'แบบแปลนรวม: ฐานเยื้องศูนย์ + คานร่วม + ฐานข้างเคียง'
            : isDetailed
            ? `แปลนขยายฐานราก & ตะแกรงเหล็ก (${res.meta.footingName} — แบบสวยงาม S-11)`
            : 'แบบแปลนขยายฐานราก (โหมดธรรมดา — สเกลจริง ซม.)'}
        </text>

        {/* Legend Bottom */}
        <g fontSize="8.5" fill={pal.textSub}>
          <rect x={12} y={H - 19} width="8" height="8" fill="none" stroke={pal.origStroke} strokeDasharray="2 1" />
          <text x={24} y={H - 12}>เดิม</text>
          <rect x={54} y={H - 19} width="8" height="8" fill={pal.capFill} stroke={pal.capStroke} />
          <text x={66} y={H - 12}>ฐานขยายใหม่</text>
          <rect x={135} y={H - 19} width="8" height="8" fill={pal.pileOkFill} stroke={pal.pileOkStroke} />
          <text x={147} y={H - 12}>เข็มจริง</text>
          {isDetailed && (
            <>
              <line x1={194} y1={H - 15} x2={208} y2={H - 15} stroke={pal.rebar} strokeWidth="1.6" />
              <text x={212} y={H - 12}>ตะแกรงเหล็กเสริม</text>
            </>
          )}
        </g>
      </svg>
    );
  }, [g, m, ecc, piles, strap, input.pileShape, planZoomMode, cadStyle, pal, isDetailed, rbXCount, rbYCount, rbXSize, rbYSize, spX, spY, res.meta.footingName]);

  // --- SECTION VIEW (DVP S-11 Detailed Style vs Standard Style, plus Strap Beam when ON!) ---
  const sectionSvg = useMemo(() => {
    const W = 520;
    const H = 320;
    if (strap) {
      const midStirSp = Math.max(strap.stirSpace, 20);
      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ backgroundColor: pal.bg }} className={`w-full h-auto rounded-xl border ${pal.borderClass}`}>
          <text x={12} y={17} fill={pal.textMain} fontSize="10.5" fontWeight="bold">
            รูปตัดคานร่วมเชื่อมฐานข้างเคียง + หน้าตัด A-A & B-B {isDetailed ? '(แบบสวยงาม อ.อดิเทพ/S-11)' : '(โหมดธรรมดา)'}
          </text>
          <line x1={12} y1={95} x2={346} y2={95} stroke={pal.axis} strokeWidth="1" strokeDasharray="4 3" />
          <text x={294} y={89} fill={pal.textSub} fontSize="7.5">ระดับดิน +0.00</text>

          <rect x={68} y={48} width={24} height={94} fill={pal.colFill} stroke={pal.colStroke} strokeWidth="1.6" />
          <text x={80} y={42} textAnchor="middle" fill={pal.textMain} fontSize="8.5" fontWeight="bold">P={strap.Pecc_s}t</text>

          <rect x={274} y={48} width={24} height={94} fill={pal.colFill} stroke={pal.colStroke} strokeWidth="1.6" />
          <text x={286} y={42} textAnchor="middle" fill={pal.textMain} fontSize="8.5" fontWeight="bold">Padj={strap.Padj_s}t</text>

          <rect x={92} y={142} width={182} height={44} fill={pal.strapFill} stroke={pal.strapStroke} strokeWidth="2" />
          <line x1={92} y1={149} x2={274} y2={149} stroke={pal.rebar} strokeWidth="2" />
          <line x1={92} y1={179} x2={274} y2={179} stroke={pal.rebarSec} strokeWidth="1.5" />
          {/* Dense stirrups near support (A) + wider stirrups midspan (B) */}
          {isDetailed && (
            <g opacity="0.78">
              {[104, 113, 122, 131, 140, 149].map((sxPos) => (
                <line key={`sta-${sxPos}`} x1={sxPos} y1={149} x2={sxPos} y2={179} stroke={pal.rebar} strokeWidth="1" />
              ))}
              {[168, 188, 208, 228, 248, 264].map((sxPos) => (
                <line key={`stb-${sxPos}`} x1={sxPos} y1={149} x2={sxPos} y2={179} stroke={pal.rebarSec} strokeWidth="0.9" />
              ))}
              {/* Section cut markers (A) & (B) */}
              <line x1={126} y1={124} x2={126} y2={202} stroke={pal.dim} strokeWidth="1" strokeDasharray="3 2" />
              <circle cx={126} cy={118} r="7" fill="#ffffff" stroke={pal.dim} strokeWidth="1.1" />
              <text x={126} y={120.5} textAnchor="middle" fill={pal.dim} fontSize="7.5" fontWeight="bold">A</text>
              <line x1={198} y1={124} x2={198} y2={202} stroke={pal.dim} strokeWidth="1" strokeDasharray="3 2" />
              <circle cx={198} cy={118} r="7" fill="#ffffff" stroke={pal.dim} strokeWidth="1.1" />
              <text x={198} y={120.5} textAnchor="middle" fill={pal.dim} fontSize="7.5" fontWeight="bold">B</text>
            </g>
          )}
          <text x={183} y={167} textAnchor="middle" fill={pal.textMain} fontSize="8.5" fontWeight="bold">
            STRAP {strap.bStrap}×{strap.hStrap} ซม.
          </text>

          <rect x={26} y={142} width={96} height={48} fill={pal.capFill} stroke={pal.capStroke} strokeWidth="2" />
          <rect x={38} y={190} width={16} height={52} fill={pal.pileOkFill} stroke={pal.pileOkStroke} strokeWidth="1.5" />
          <rect x={88} y={190} width={16} height={52} fill={pal.pileOkFill} stroke={pal.pileOkStroke} strokeWidth="1.5" />
          <text x={74} y={258} textAnchor="middle" fill={pal.dim} fontSize="8.5" fontWeight="bold">Recc={strap.Recc_s}t</text>
          <text x={74} y={271} textAnchor="middle" fill={pal.textSub} fontSize="8">({strap.rPileEccAfter} t/ต้น)</text>

          <rect x={248} y={142} width={76} height={48} fill={pal.capFill} stroke={pal.origStroke} strokeWidth="1.6" />
          <rect x={259} y={190} width={16} height={52} fill={pal.pileOkFill} stroke={pal.origStroke} strokeWidth="1.4" />
          <rect x={294} y={190} width={16} height={52} fill={pal.pileOkFill} stroke={pal.origStroke} strokeWidth="1.4" />
          <text x={286} y={258} textAnchor="middle" fill={pal.textSub} fontSize="8.5" fontWeight="bold">Radj={strap.Radj_s}t</text>
          <text x={286} y={271} textAnchor="middle" fill={pal.textSub} fontSize="8">({strap.rPileAdjAfter} t/ต้น)</text>

          <line x1={80} y1={70} x2={286} y2={70} stroke={pal.dim} strokeWidth="1.2" />
          <text x={183} y={64} textAnchor="middle" fill={pal.dim} fontSize="8.5" fontWeight="bold">
            Lspan = {strap.spanM} ม. (Lsupport = {strap.LsupportM} ม.)
          </text>

          {/* Divider + BOTH SECTION A-A (near support) & SECTION B-B (midspan) */}
          <line x1={352} y1={32} x2={352} y2={296} stroke={pal.axis} strokeWidth="1" strokeDasharray="3 3" />

          {/* Section A-A */}
          <text x={394} y={50} textAnchor="middle" fill={pal.strapStroke} fontSize="8.5" fontWeight="bold">หน้าตัด A-A</text>
          <text x={394} y={61} textAnchor="middle" fill={pal.textSub} fontSize="7">(ใกล้ฐานเยื้อง)</text>
          <rect x={367} y={68} width={54} height={98} fill={pal.strapFill} stroke={pal.strapStroke} strokeWidth="1.8" />
          <rect x={374} y={75} width={40} height={84} fill="none" stroke={pal.rebar} strokeWidth="1.3" />
          {[0, 1, 2].map((i) => <circle key={`tba-${i}`} cx={380 + i * 14} cy={81} r="3" fill={pal.rebar} />)}
          {[0, 1].map((i) => <circle key={`bba-${i}`} cx={382 + i * 24} cy={153} r="2.7" fill={pal.rebarSec} />)}
          <text x={394} y={181} textAnchor="middle" fill={pal.textMain} fontSize="7.5" fontWeight="bold">{strap.bStrap}×{strap.hStrap}</text>
          <text x={394} y={194} textAnchor="middle" fill={pal.rebar} fontSize="7.5" fontWeight="bold">บน {strap.topBars}-{strap.topSize}</text>
          <text x={394} y={206} textAnchor="middle" fill={pal.rebarSec} fontSize="7.5" fontWeight="bold">ล่าง {strap.botBars}-{strap.botSize}</text>
          <text x={394} y={219} textAnchor="middle" fill={pal.dim} fontSize="7.5" fontWeight="bold">{strap.stirSize}@{strap.stirSpace}</text>

          {/* Section B-B */}
          <text x={474} y={50} textAnchor="middle" fill={pal.strapStroke} fontSize="8.5" fontWeight="bold">หน้าตัด B-B</text>
          <text x={474} y={61} textAnchor="middle" fill={pal.textSub} fontSize="7">(กลางช่วงคาน)</text>
          <rect x={447} y={68} width={54} height={98} fill={pal.strapFill} stroke={pal.strapStroke} strokeWidth="1.8" />
          <rect x={454} y={75} width={40} height={84} fill="none" stroke={pal.rebarSec} strokeWidth="1.1" />
          {[0, 1, 2].map((i) => <circle key={`tbb-${i}`} cx={460 + i * 14} cy={81} r="3" fill={pal.rebar} />)}
          {[0, 1].map((i) => <circle key={`bbb-${i}`} cx={462 + i * 24} cy={153} r="2.7" fill={pal.rebarSec} />)}
          <text x={474} y={181} textAnchor="middle" fill={pal.textMain} fontSize="7.5" fontWeight="bold">{strap.bStrap}×{strap.hStrap}</text>
          <text x={474} y={194} textAnchor="middle" fill={pal.rebar} fontSize="7.5" fontWeight="bold">บน {strap.topBars}-{strap.topSize}</text>
          <text x={474} y={206} textAnchor="middle" fill={pal.rebarSec} fontSize="7.5" fontWeight="bold">ล่าง {strap.botBars}-{strap.botSize}</text>
          <text x={474} y={219} textAnchor="middle" fill={pal.textSub} fontSize="7.5" fontWeight="bold">{strap.stirSize}@{midStirSp}</text>

          <text x={183} y={299} textAnchor="middle" fill={pal.strapStroke} fontSize="9" fontWeight="bold">
            Mu = {strap.Mmax_u} t-m (φMn={strap.strapFlex.phiMn}) | Vu = {strap.Vspan_u}t (φVn={strap.phiVn_strap})
          </text>
        </svg>
      );
    }

    // Footing Cross-Section (Detailed DVP S-11 Shop Drawing vs Standard)
    const capDrawW = 240;
    const scaleX = capDrawW / Math.max(g.newCapL, 60);
    const capDrawH = Math.max(66, Math.min(104, g.capH * scaleX * 1.05));
    const capLeft = isDetailed ? 115 : (W - capDrawW) / 2;
    const capTop = 114;
    const capBot = capTop + capDrawH;
    const colW = Math.max(28, g.cx * scaleX);
    const colX = capLeft + (0 - g.xMinReq) * scaleX - colW / 2;
    const pileW = Math.max(20, m.D * scaleX);
    const groundY = 66;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} style={{ backgroundColor: pal.bg }} className={`w-full h-auto rounded-xl border ${pal.borderClass}`}>
        <text x={12} y={17} fill={pal.textMain} fontSize="10.5" fontWeight="bold">
          {isDetailed ? `Section 1-1: รูปตัดขยายฐานราก (${res.meta.footingName} — แบบสวยงาม S-11)` : 'รูปตัดฐานรากขยายใหม่ (โหมดธรรมดา — แกน X)'}
        </text>

        {/* Ground Line +0.00 in Detailed S-11 Mode */}
        {isDetailed && (
          <g>
            <line x1={32} y1={groundY} x2={colX} y2={groundY} stroke="#0f172a" strokeWidth="1.2" />
            <line x1={colX + colW} y1={groundY} x2={capLeft + capDrawW + 30} y2={groundY} stroke="#0f172a" strokeWidth="1.2" />
            <polygon points={`58,${groundY} 52,${groundY - 9} 64,${groundY - 9}`} fill="#0f172a" />
            <text x={58} y={groundY - 14} textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="bold">ระดับ +0.00</text>
          </g>
        )}

        {/* Pedestal Column + Vertical Bars & Stirrups */}
        <rect x={colX} y={38} width={colW} height={capTop - 38} fill={pal.colFill} stroke={pal.colStroke} strokeWidth="1.8" />
        {isDetailed && (
          <g>
            <line x1={colX + 4} y1={42} x2={colX + 4} y2={capBot - 15} stroke={pal.rebar} strokeWidth="1.4" />
            <line x1={colX + 4} y1={capBot - 15} x2={colX - 14} y2={capBot - 15} stroke={pal.rebar} strokeWidth="1.4" />
            <line x1={colX + colW - 4} y1={42} x2={colX + colW - 4} y2={capBot - 15} stroke={pal.rebar} strokeWidth="1.4" />
            <line x1={colX + colW - 4} y1={capBot - 15} x2={colX + colW + 14} y2={capBot - 15} stroke={pal.rebar} strokeWidth="1.4" />
            {[50, 65, 80, 95, 108].map((syPos) => (
              <line key={`cst-${syPos}`} x1={colX + 4} y1={syPos} x2={colX + colW - 4} y2={syPos} stroke={pal.rebarSec} strokeWidth="0.9" />
            ))}
          </g>
        )}
        <text x={colX + colW / 2} y={32} textAnchor="middle" fill={pal.textMain} fontSize="9" fontWeight="bold">
          Pserv = {res.loads.P_serv}t (Pu = {res.loads.P_u}t)
        </text>

        {/* Pile Cap Body */}
        <rect x={capLeft} y={capTop} width={capDrawW} height={capDrawH} fill={pal.capFill} stroke={pal.capStroke} strokeWidth="2.1" />

        {/* Lean concrete 1:3:5 (5cm) + Compacted Sand (8cm) */}
        <rect x={capLeft - 8} y={capBot} width={capDrawW + 16} height={8} fill={isDetailed ? '#cbd5e1' : '#475569'} stroke={isDetailed ? '#64748b' : 'none'} strokeWidth="0.8" />
        <rect x={capLeft - 14} y={capBot + 8} width={capDrawW + 28} height={10} fill={isDetailed ? '#fde68a' : '#92400e'} stroke={isDetailed ? '#b45309' : 'none'} strokeWidth="0.8" opacity={isDetailed ? '0.8' : '0.5'} />

        {/* Main Rebar Bottom & Top Hooks + Cross-Section Bar Dots + Perimeter Tie */}
        <polyline
          points={`${capLeft + 10},${capTop + 12} ${capLeft + 10},${capBot - 13} ${capLeft + capDrawW - 10},${capBot - 13} ${capLeft + capDrawW - 10},${capTop + 12}`}
          fill="none"
          stroke={pal.rebar}
          strokeWidth="2.1"
        />
        {(input.topBottomCage || g.N === 1) && (
          <line x1={capLeft + 10} y1={capTop + 12} x2={capLeft + capDrawW - 10} y2={capTop + 12} stroke={pal.rebar} strokeWidth="1.9" />
        )}
        {isDetailed && (
          <g>
            {/* Rebar cross-section dots along bottom */}
            {Array.from({ length: Math.min(rbYCount, 10) }).map((_, k) => {
              const cnt = Math.min(rbYCount, 10);
              const dx = capLeft + 18 + (cnt > 1 ? (k * (capDrawW - 36)) / (cnt - 1) : (capDrawW - 36) / 2);
              return <circle key={`rdot-${k}`} cx={dx} cy={capBot - 17} r="2.4" fill={pal.rebarSec} />;
            })}
            {/* Perimeter tie bar mid-height */}
            <line x1={capLeft + 10} y1={(capTop + capBot) / 2} x2={capLeft + capDrawW - 10} y2={(capTop + capBot) / 2} stroke={pal.rebarSec} strokeWidth="1" strokeDasharray="3 2" />
            <circle cx={capLeft + 14} cy={(capTop + capBot) / 2} r="2.3" fill={pal.rebarSec} />
            <circle cx={capLeft + capDrawW - 14} cy={(capTop + capBot) / 2} r="2.3" fill={pal.rebarSec} />
          </g>
        )}

        {/* Shifted Piles Embedded 8cm into Cap + Zigzag Break Line */}
        {piles.slice(0, 6).map((p) => {
          const px = capLeft + (p.x - g.xMinReq) * scaleX;
          const pBot = capBot + 62;
          return (
            <g key={`sec-p-${p.id}`}>
              <rect
                x={px - pileW / 2}
                y={capBot - 10}
                width={pileW}
                height={72}
                fill={p.isOk ? pal.pileOkFill : pal.pileNgFill}
                stroke={p.isOk ? pal.pileOkStroke : pal.pileNgStroke}
                strokeWidth="1.6"
              />
              {isDetailed && (
                <polyline
                  points={`${px - pileW / 2 - 5},${pBot} ${px - 4},${pBot} ${px},${pBot + 5} ${px + 4},${pBot - 5} ${px + 8},${pBot} ${px + pileW / 2 + 5},${pBot}`}
                  fill="none"
                  stroke={p.isOk ? pal.pileOkStroke : pal.pileNgStroke}
                  strokeWidth="1.3"
                />
              )}
              <text x={px} y={pBot + 15} textAnchor="middle" fill={pal.textMain} fontSize="8.5" fontWeight="bold">{p.label}</text>
            </g>
          );
        })}

        {/* Pile-to-Pile Bottom Center-to-Center Spacing Dimension (DRMK F2E style: e.g. 110.1 ซม.!) */}
        {piles.length >= 2 && (() => {
          const uniqX = [];
          for (const pxVal of piles.map((p) => p.x).sort((a, b) => a - b)) {
            if (uniqX.length === 0 || pxVal - uniqX[uniqX.length - 1] >= 8) uniqX.push(pxVal);
          }
          if (uniqX.length < 2) return null;
          const yDimP = capBot + 82;
          return (
            <g stroke={pal.dim} fill={pal.dim} fontSize="8.5" fontWeight="bold">
              {uniqX.slice(0, -1).map((x1Val, idx) => {
                const x2Val = uniqX[idx + 1];
                const sx1 = capLeft + (x1Val - g.xMinReq) * scaleX;
                const sx2 = capLeft + (x2Val - g.xMinReq) * scaleX;
                const distCm = (x2Val - x1Val).toFixed(1).replace(/\.0$/, '');
                return (
                  <g key={`pdist-${idx}`}>
                    <line x1={sx1} y1={capBot + 66} x2={sx1} y2={yDimP + 4} strokeWidth="0.9" />
                    <line x1={sx2} y1={capBot + 66} x2={sx2} y2={yDimP + 4} strokeWidth="0.9" />
                    <line x1={sx1} y1={yDimP} x2={sx2} y2={yDimP} strokeWidth="1.1" />
                    <text x={(sx1 + sx2) / 2} y={yDimP - 3} textAnchor="middle" stroke="none">
                      {distCm} ซม.
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })()}

        {/* Left Dimension Strings */}
        <line x1={capLeft - 22} y1={capTop} x2={capLeft - 22} y2={capBot} stroke={pal.dim} strokeWidth="1.2" />
        <text x={capLeft - 27} y={(capTop + capBot) / 2 + 2} textAnchor="end" fill={pal.dim} fontSize="9.5" fontWeight="bold">H={g.capH}</text>
        <text x={capLeft - 27} y={(capTop + capBot) / 2 + 14} textAnchor="end" fill={pal.textSub} fontSize="8.5">(d={g.d} ซม.)</text>

        {/* Right S-11 / DRMK Style Callout Leaders */}
        {isDetailed ? (
          <g fontSize="8.5" fontWeight="bold">
            <line x1={capLeft + capDrawW - 10} y1={(capTop + capBot) / 2} x2={capLeft + capDrawW + 26} y2={capTop + 10} stroke={pal.textSub} strokeWidth="0.9" />
            <text x={capLeft + capDrawW + 30} y={capTop + 13} fill={pal.rebarSec}>{g.N === 1 ? '1-DB12 (รัดรอบ)' : (g.N === 2 ? 'DB12 รัดรอบ' : '1-DB16 (รัดรอบ)')}</text>

            <line x1={capLeft + capDrawW - 14} y1={capBot - 13} x2={capLeft + capDrawW + 26} y2={capTop + 34} stroke={pal.textSub} strokeWidth="0.9" />
            <text x={capLeft + capDrawW + 30} y={capTop + 37} fill={pal.rebar}>{rbXCount}-{rbXSize}{(input.topBottomCage || g.N === 1) ? ' #' : ''} @{spX}m.</text>

            <line x1={capLeft + capDrawW - 22} y1={capBot - 17} x2={capLeft + capDrawW + 26} y2={capTop + 56} stroke={pal.textSub} strokeWidth="0.9" />
            <text x={capLeft + capDrawW + 30} y={capTop + 59} fill={pal.rebarSec}>{rbYCount}-{rbYSize}{(input.topBottomCage || g.N === 1) ? ' #' : ''} @{spY}m.</text>

            <line x1={capLeft + capDrawW + 6} y1={capBot + 4} x2={capLeft + capDrawW + 26} y2={capBot + 4} stroke={pal.textSub} strokeWidth="0.9" />
            <text x={capLeft + capDrawW + 30} y={capBot + 7} fill={pal.textSub}>คอนกรีตหยาบ 1:3:5 (5 ซม.)</text>

            <line x1={capLeft + capDrawW + 12} y1={capBot + 14} x2={capLeft + capDrawW + 26} y2={capBot + 22} stroke={pal.textSub} strokeWidth="0.9" />
            <text x={capLeft + capDrawW + 30} y={capBot + 25} fill="#b45309">ทรายหยาบอัดแน่น (10 ซม.)</text>

            <text x={capLeft + capDrawW + 30} y={capBot + 46} fill={pal.pileOkStroke}>เสาเข็ม {input.pileLabel || 'S'} ({g.N} ต้น)</text>
            <text x={capLeft + capDrawW + 30} y={capBot + 58} fill={pal.textSub}>{m.D}×{m.D} ซม. ({m.pileSafe} ตัน/ต้น)</text>
          </g>
        ) : (
          <g>
            <text x={capLeft + capDrawW + 16} y={capBot + 8} fill={pal.textSub} fontSize="8">คอนกรีตหยาบ 5 ซม.</text>
            <text x={capLeft + capDrawW + 16} y={capBot + 19} fill="#d97706" fontSize="8">ทรายอัดแน่น 10 ซม.</text>
            <text x={capLeft + capDrawW / 2} y={capBot - 18} textAnchor="middle" fill={pal.rebar} fontSize="9" fontWeight="bold">
              X: {rbXCount}-{rbXSize} | Y: {rbYCount}-{rbYSize}
            </text>
          </g>
        )}

        <text x={W / 2} y={H - 8} textAnchor="middle" fill={pal.dim} fontSize="9.5" fontWeight="bold">
          ฐานขยาย L={g.newCapL} × B={g.newCapB} × H={g.capH} ซม. (เสาเข็ม {input.pileLabel || 'S'} {m.D} ซม.)
        </text>
      </svg>
    );
  }, [g, m, piles, strap, input, res.loads.P_serv, res.loads.P_u, pal, isDetailed, rbXCount, rbYCount, rbXSize, rbYSize, spX, spY, res.meta.footingName]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-emerald-500" />
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            แบบแปลน & รูปตัดจำลองสด
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Style Switcher: ธรรมดา vs สวยงาม (แบบก่อสร้าง S-11) */}
          <div className="flex items-center gap-0.5 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 p-0.5 rounded-lg text-[11px] font-extrabold">
            <button
              type="button"
              onClick={() => setCadStyle('standard')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                cadStyle === 'standard' ? 'bg-slate-800 text-white shadow-sm' : 'text-indigo-800 dark:text-indigo-300'
              }`}
            >
              แบบธรรมดา
            </button>
            <button
              type="button"
              onClick={() => setCadStyle('detailed')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                cadStyle === 'detailed' ? 'bg-indigo-600 text-white shadow-sm' : 'text-indigo-800 dark:text-indigo-300'
              }`}
            >
              ✨ แบบสวยงาม (S-11)
            </button>
          </div>

          {strap && (
            <div className="flex items-center gap-0.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-0.5 rounded-lg text-[10.5px] font-bold">
              <button type="button" onClick={() => setPlanZoomMode('full')} className={`px-2 py-0.5 rounded ${planZoomMode === 'full' ? 'bg-amber-600 text-white' : 'text-amber-800 dark:text-amber-300'}`}>แปลนรวมคานร่วม</button>
              <button type="button" onClick={() => setPlanZoomMode('eccentric')} className={`px-2 py-0.5 rounded ${planZoomMode === 'eccentric' ? 'bg-amber-600 text-white' : 'text-amber-800 dark:text-amber-300'}`}>ซูมฐานเยื้อง</button>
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
          📐 ส่งออก AutoCAD โหมด <b className="text-indigo-600 dark:text-indigo-400">{isDetailed ? 'สวยงาม S-11 (แปลน+ตะแกรงเหล็ก+รูปตัดละเอียด+กรอบแบบ)' : 'ธรรมดา (แปลน+รูปตัด+ตาราง)'}</b>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={dxfVersion}
            onChange={(e) => setDxfVersion(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-800 dark:text-slate-100"
          >
            {DXF_VERSION_OPTIONS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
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
// Main Eccentric Pile Cap & Strap Beam Calculator Component (v3)
// ============================================================================
export default function EccentricPileCalculator({ showFeedback }) {
  const [form, setForm] = useState(() => ({
    ...ECCENTRIC_PILE_PRESETS[0].data,
    piles: ECCENTRIC_PILE_PRESETS[0].data.piles.map((p, i) => ({ label: `P${p.id || i + 1}`, ...p }))
  }));
  const [activePresetId, setActivePresetId] = useState(ECCENTRIC_PILE_PRESETS[0].id);
  const [editingCaseId, setEditingCaseId] = useState(null); // Track active saved case for overwrite!
  const [pileUnit, setPileUnit] = useState('cm');
  const [cadStyle, setCadStyle] = useState('detailed'); // 'detailed' (สวยงาม S-11) | 'standard' (ธรรมดา)
  const [simpleLoadMode, setSimpleLoadMode] = useState(false);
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

  // Standard Engineering Auto-Fill: Use full pile group safe capacity (N × Psafe) when exact DL/LL unknown!
  const applyStandardPileCapacityLoad = () => {
    const N = form.piles.length || 1;
    const pSafe = Math.max(1, Number(form.pileSafeLoad) || 30);
    const totalSafe = N * pSafe;
    const pd = Number((totalSafe * 0.6).toFixed(1));
    const pl = Number((totalSafe * 0.4).toFixed(1));
    setForm((prev) => ({
      ...prev,
      loadPD: pd,
      loadPL: pl,
      momentMDx: 0,
      momentMLx: 0,
      momentMDy: 0,
      momentMLy: 0,
      effectiveDepthDeduction: N === 1 ? 15 : 10,
      overloadAllowPct: 10
    }));
    showFeedback?.('success', `ตั้งค่าน้ำหนักมาตรฐานจากกำลังเสาเข็มแล้ว (${N} ต้น × ${pSafe}t = ${totalSafe} ตัน -> PD=${pd}, PL=${pl}, Mx=0, My=0)`);
  };

  const loadPreset = (preset) => {
    setForm({
      ...preset.data,
      piles: preset.data.piles.map((p, i) => ({ label: `P${p.id || i + 1}`, ...p })),
      calcDate: new Date().toISOString().slice(0, 10)
    });
    setActivePresetId(preset.id);
    setEditingCaseId(null); // New working copy unless user loads a saved item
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

  const toDisplayUnit = (cmVal) => {
    const v = Number(cmVal);
    if (!Number.isFinite(v)) return '';
    return pileUnit === 'm' ? Number((v / 100).toFixed(4)) : v;
  };

  const updatePileInUnit = (idx, field, rawVal) => {
    if (field === 'label') {
      setForm((prev) => ({
        ...prev,
        piles: prev.piles.map((p, i) => (i === idx ? { ...p, label: rawVal } : p))
      }));
      return;
    }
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
    setForm((prev) => ({
      ...prev,
      loadPD: Number((total * 0.6).toFixed(2)),
      loadPL: Number((total * 0.4).toFixed(2))
    }));
  };

  const addPileRow = () => {
    setForm((prev) => {
      const nextId = prev.piles.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
      return { ...prev, piles: [...prev.piles, { id: nextId, label: `P${nextId}`, x0: 0, y0: 0, dx: 0, dy: 0 }] };
    });
  };

  const removePileRow = (idx) => {
    if (form.piles.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      piles: prev.piles.filter((_, i) => i !== idx).map((p, i) => ({ ...p, id: i + 1 }))
    }));
  };

  // Smart Save: Overwrites existing entry if editingCaseId matches OR same footingName exists!
  const handleSaveCase = (forceNew = false) => {
    const cleanName = String(form.footingName || `F${form.piles.length}E`).trim();
    const nowStr = new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
    const snapshot = { ...form, footingName: cleanName, piles: form.piles.map((p, i) => ({ ...p, label: p.label || `P${i + 1}` })) };

    const existingTarget = !forceNew
      ? savedCases.find((c) => c.id === editingCaseId) ||
        savedCases.find((c) => String(c.footingName || '').trim().toLowerCase() === cleanName.toLowerCase())
      : null;

    if (existingTarget) {
      const updated = {
        ...existingTarget,
        savedAt: nowStr,
        footingName: cleanName,
        pileCount: form.piles.length,
        allOk: res.allCapChecksOk,
        data: snapshot
      };
      setSavedCases((prev) => prev.map((c) => (c.id === existingTarget.id ? updated : c)));
      setEditingCaseId(existingTarget.id);
      showFeedback?.('success', `บันทึกทับรายการเดิม "${cleanName}" เรียบร้อย (ไม่สร้างซ้ำ!)`);
      return;
    }

    const newId = `case-${Date.now()}`;
    const entry = {
      id: newId,
      savedAt: nowStr,
      footingName: cleanName,
      pileCount: form.piles.length,
      allOk: res.allCapChecksOk,
      data: snapshot
    };
    setSavedCases((prev) => [entry, ...prev].slice(0, 30));
    setEditingCaseId(newId);
    showFeedback?.('success', `บันทึกรายการใหม่ "${cleanName}" เรียบร้อย`);
  };

  const handleExportExcel = async () => {
    setExportingXlsx(true);
    try {
      const fileName = await api.exportEccentricPileXlsx(form);
      showFeedback?.('success', `ดาวน์โหลด Excel "${fileName}" สำเร็จ!`);
    } catch (err) {
      showFeedback?.('error', 'ส่งออก Excel ไม่สำเร็จ: ' + err.message);
    } finally {
      setExportingXlsx(false);
    }
  };

  const handleExportDxf = async () => {
    setExportingCad(true);
    try {
      const fileName = await api.exportEccentricPileDxf(form, dxfVersion, cadStyle);
      showFeedback?.('success', `ดาวน์โหลดแบบ CAD "${fileName}" (${cadStyle === 'detailed' ? 'แบบสวยงาม S-11' : 'แบบธรรมดา'} / AutoCAD ${dxfVersion}) สำเร็จ!`);
    } catch (err) {
      showFeedback?.('error', 'ส่งออกไฟล์ .DXF ไม่สำเร็จ: ' + err.message);
    } finally {
      setExportingCad(false);
    }
  };

  const handleExportLsp = async () => {
    setExportingCad(true);
    try {
      const fileName = await api.exportEccentricPileLsp(form, cadStyle);
      showFeedback?.('success', `ดาวน์โหลด AutoLISP "${fileName}" สำเร็จ!`);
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

  const activeSavedEntry = savedCases.find((c) => c.id === editingCaseId);

  return (
    <div className="space-y-4">
      {/* =====================================================================
          HEADER + OVERWRITE SAVE + EXCEL & AUTOCAD EXPORT BAR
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
            แก้เลขเสาเข็มได้ เลือกโหมดแบบธรรมดา/สวยงาม (S-11) โหลด AutoCAD (.DXF 2007–2022) และ Excel สูตรสดตรวจสอบได้ 100%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSaveCase(false)}
            className="px-2.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold flex items-center gap-1 shadow-sm"
            title={activeSavedEntry ? `บันทึกทับรายการเดิม "${activeSavedEntry.footingName}"` : 'บันทึกฐานรากนี้ (ชื่อซ้ำจะบันทึกทับตัวเดิมอัตโนมัติ)'}
          >
            <Save className="w-3.5 h-3.5" />
            {activeSavedEntry ? 'บันทึกทับตัวเดิม' : 'บันทึกฐานนี้'}
          </button>
          {activeSavedEntry && (
            <button
              type="button"
              onClick={() => handleSaveCase(true)}
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center gap-1"
              title="บันทึกแยกเป็นรายการใหม่"
            >
              <CopyPlus className="w-3.5 h-3.5 text-emerald-400" /> สร้างใหม่
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold flex items-center gap-1">
            <Printer className="w-3.5 h-3.5 text-amber-400" /> พิมพ์
          </button>
          <select
            value={dxfVersion}
            onChange={(e) => setDxfVersion(e.target.value)}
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
          BEGINNER-FRIENDLY 3-STEP QUICK GUIDE
         ===================================================================== */}
      <div className="bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 rounded-2xl p-3">
        <button type="button" onClick={() => setShowQuickGuide((v) => !v)} className="w-full flex items-center justify-between text-xs font-extrabold text-sky-900 dark:text-sky-200">
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-sky-600" /> คู่มือกรอกค่าแบบง่ายๆ (ถ้าไม่ทราบน้ำหนัก PD/PL ให้กดปุ่มสีเหลือง "ใช้กำลังเสาเข็มมาตรฐาน" ได้เลย!)
          </span>
          {showQuickGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showQuickGuide && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-2.5 text-[11.5px] text-slate-700 dark:text-slate-300">
            <div className="bg-white/90 dark:bg-slate-900/80 p-2.5 rounded-xl border border-sky-200/70 dark:border-sky-900">
              <div className="font-extrabold text-sky-700 dark:text-sky-300">1. เลือกแบบฐานรากใกล้เคียง (เช่น F1 / F2 / F3 ตามสัญญา)</div>
              <div className="mt-0.5">กดเลือกตัวอย่างด้านล่าง ระบบจะใส่ขนาดฐาน เสาเข็ม และเหล็กเสริมมาตรฐานให้เลย จากนั้นแก้ <b>ชื่อเลขเสาเข็ม</b> และค่า <b>Δx, Δy</b> ที่วัดได้จริงหน้างาน</div>
            </div>
            <div className="bg-white/90 dark:bg-slate-900/80 p-2.5 rounded-xl border border-sky-200/70 dark:border-sky-900">
              <div className="font-extrabold text-amber-700 dark:text-amber-300">2. ตัวไหนไม่ทราบค่า? ใช้ค่ามาตรฐานวิศวกรรม</div>
              <div className="mt-0.5">• <b>ไม่ทราบ PD/PL:</b> กดปุ่ม <b>"ใช้กำลังเสาเข็มมาตรฐาน"</b> (ใช้ `N × Psafe` เต็มพิกัดตาม วสท.)<br/>• <b>ไม่ทราบ Mx/My:</b> ใส่ `0` ได้เลย • <b>f'c:</b> ทั่วไป `240` งานหลวง `280`</div>
            </div>
            <div className="bg-white/90 dark:bg-slate-900/80 p-2.5 rounded-xl border border-sky-200/70 dark:border-sky-900">
              <div className="font-extrabold text-emerald-700 dark:text-emerald-300">3. เลือกโหมดแบบ "สวยงาม (S-11)" แล้วโหลด CAD/Excel</div>
              <div className="mt-0.5">เมื่อแก้ตัวเดิมซ้ำกด <b>"บันทึกทับตัวเดิม"</b> จะอัปเดตตัวเก่าทันทีไม่สร้างซ้ำ แล้วกดโหลด <b>.DXF (2007–2022)</b> + <b>Excel</b> ไปยื่นอนุมัติได้เลย!</div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          8 BUILT-IN EXAMPLES (INCLUDING DVP S-11 F2 & F3 + DRMK + ม.สยาม!)
         ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
            <Sparkles className="w-4 h-4 text-amber-500" />
            ตัวอย่างรายการคำนวณจริง (รวมแบบตามสัญญา S-11, DRMK, คานร่วม และ ม.สยาม)
          </div>
          {savedCases.length > 0 && (
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <BookmarkCheck className="w-3.5 h-3.5" /> บันทึกไว้ {savedCases.length} รายการ
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
          {ECCENTRIC_PILE_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id && !editingCaseId;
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

        {/* Saved User Footings Row (Clicking loads for overwrite!) */}
        {savedCases.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">ฐานที่บันทึกไว้ (คลิกเพื่อแก้ไขทับตัวเดิม):</span>
            {savedCases.map((sc) => {
              const isEditing = editingCaseId === sc.id;
              return (
                <div
                  key={sc.id}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] border transition-colors ${
                    isEditing
                      ? 'bg-sky-100 dark:bg-sky-950/70 border-sky-500 ring-1 ring-sky-400/50'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        ...sc.data,
                        piles: sc.data.piles.map((p, i) => ({ label: `P${p.id || i + 1}`, ...p }))
                      });
                      setEditingCaseId(sc.id);
                      setActivePresetId(null);
                      showFeedback?.('info', `กำลังแก้ไข "${sc.footingName}" — เมื่อกด "บันทึกทับตัวเดิม" จะอัปเดตตัวนี้ทันทีไม่สร้างซ้ำ`);
                    }}
                    className="font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-600"
                  >
                    {isEditing ? '✏️ ' : ''}{sc.footingName} ({sc.pileCount} ต้น)
                  </button>
                  <span className={`w-2 h-2 rounded-full ${sc.allOk ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <button
                    type="button"
                    onClick={() => {
                      setSavedCases((prev) => prev.filter((x) => x.id !== sc.id));
                      if (editingCaseId === sc.id) setEditingCaseId(null);
                    }}
                    className="text-slate-400 hover:text-rose-500 ml-0.5"
                    title="ลบรายการนี้"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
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
              CG = ({res.eccentricity.xCG}, {res.eccentricity.yCG}) ซม.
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
                  <button type="button" onClick={() => applyPatch(sug.patch, sug.actionLabel)} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shrink-0 shadow-sm">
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
        {/* ---------------- LEFT COLUMN: GUIDED INPUTS (5 cols) ---------------- */}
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
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อฐานราก (เช่น F1, F2-A1)</label>
                <input type="text" value={form.footingName} onChange={(e) => updateField('footingName', e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">ชื่อโครงการ</label>
                <input type="text" value={form.projectName} onChange={(e) => updateField('projectName', e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              </div>
            </div>
          </div>

          {/* Card 2: ตารางพิกัดเสาเข็ม & ค่าเยื้องศูนย์ (แก้เลขเสาเข็มได้ + สวิตช์ ซม./เมตร!) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-amber-300/80 dark:border-amber-800 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                2. กรอกพิกัดเสาเข็ม & ค่าเยื้องศูนย์จริงหน้างาน
              </div>
              <div className="flex items-center gap-1">
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[10.5px] font-bold border border-slate-200 dark:border-slate-700">
                  <button type="button" onClick={() => setPileUnit('cm')} className={`px-2 py-0.5 rounded ${pileUnit === 'cm' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}>ซม. (cm)</button>
                  <button type="button" onClick={() => setPileUnit('m')} className={`px-2 py-0.5 rounded ${pileUnit === 'm' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}>เมตร (m)</button>
                </div>
                <button type="button" onClick={addPileRow} className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10.5px] font-bold flex items-center gap-0.5">
                  <Plus className="w-3 h-3" /> เพิ่มต้น
                </button>
              </div>
            </div>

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

            {suspectedMeterInCmMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-[11px] text-rose-800 dark:text-rose-200">
                <span>⚠️ พบค่าเยื้องน้อยกว่า 0.5 ซม. — หากกรอกมาจากหน่วย <b>เมตร</b> กดแปลงเป็นซม.ได้เลย!</span>
                <button type="button" onClick={multiplyDeviationsBy100} className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10.5px] shrink-0">
                  แปลงเป็น ซม. (×100)
                </button>
              </div>
            )}

            <div className="text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg">
              ✏️ แก้ชื่อ <b>เลขเสาเข็ม</b> (เช่น `P1`, `A1-1`, `เข็ม 12`) ในช่องแรกได้ทันที | หน่วย: <b className="text-amber-600">{pileUnit === 'm' ? 'เมตร (m)' : 'เซนติเมตร (cm)'}</b>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <th className="p-1.5 text-center rounded-tl-lg w-16">เลขเข็ม</th>
                    <th className="p-1.5 text-center">x0 เดิม ({pileUnit})</th>
                    <th className="p-1.5 text-center">y0 เดิม ({pileUnit})</th>
                    <th className="p-1.5 text-center text-amber-700 dark:text-amber-400">เยื้อง Δx</th>
                    <th className="p-1.5 text-center text-amber-700 dark:text-amber-400">เยื้อง Δy</th>
                    <th className="p-1.5 text-center rounded-tr-lg">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {form.piles.map((p, idx) => (
                    <tr key={idx}>
                      <td className="p-1">
                        <input
                          type="text"
                          value={p.label !== undefined ? p.label : `P${idx + 1}`}
                          onChange={(e) => updatePileInUnit(idx, 'label', e.target.value)}
                          placeholder={`P${idx + 1}`}
                          className="w-full px-1.5 py-1 rounded border border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/30 text-center font-extrabold text-indigo-700 dark:text-indigo-300"
                        />
                      </td>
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

          {/* Card 3: น้ำหนักลงเสา โมเมนต์ และขนาดฐานราก/เสาเข็ม + ปุ่มตั้งค่ามาตรฐาน! */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Ruler className="w-4 h-4 text-emerald-500" />
                3. น้ำหนักบรรทุก เสาเข็ม และขนาดฐานราก
              </div>
              <button type="button" onClick={() => setSimpleLoadMode((v) => !v)} className="text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400 underline">
                {simpleLoadMode ? 'แยก PD + PL' : 'กรอกแรงรวม P ช่องเดียว'}
              </button>
            </div>

            {/* 1-Click Standard Engineering Load Helper (เมื่อไม่ทราบ Load ลงเสาจริง!) */}
            <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                  ไม่ทราบค่า PD / PL จริงจากรายการคำนวณ?
                </span>
                <button
                  type="button"
                  onClick={applyStandardPileCapacityLoad}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[10.5px] font-extrabold flex items-center gap-1 shadow-sm"
                >
                  <Zap className="w-3 h-3" /> ใช้กำลังเสาเข็มมาตรฐาน ({form.piles.length}×{form.pileSafeLoad} = {form.piles.length * (Number(form.pileSafeLoad) || 30)} ตัน)
                </button>
              </div>
              <div className="text-[10px] text-amber-800/90 dark:text-amber-300/80 leading-snug">
                ตามหลักวิศวกรรม: กรณีมีแค่แบบฐานราก (ไม่ทราบ Load จริง) ให้คิดจากน้ำหนักบรรทุกปลอดภัยเต็มพิกัดของกลุ่มเสาเข็ม (แบ่ง PD 60% / PL 40%, โมเมนต์ Mx=0, My=0)
              </div>
            </div>

            {/* Load & Optional Moment Inputs */}
            {simpleLoadMode ? (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-amber-700 dark:text-amber-400 mb-0.5">แรงลงเสารวม P (ตัน)</label>
                  <input type="number" step="1" value={Number(((Number(form.loadPD) || 0) + (Number(form.loadPL) || 0)).toFixed(2))} onChange={(e) => handleSimpleTotalLoadChange(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border-2 border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs font-extrabold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Mx (t-m) <span className="font-normal">ไม่มี=0</span></label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDx) || 0) + (Number(form.momentMLx) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDx: v * 0.6, momentMLx: v * 0.4 })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">My (t-m) <span className="font-normal">ไม่มี=0</span></label>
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
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Mx <span className="font-normal">(ไม่มี=0)</span></label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDx) || 0) + (Number(form.momentMLx) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDx: Number((v * 0.6).toFixed(2)), momentMLx: Number((v * 0.4).toFixed(2)) })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">My <span className="font-normal">(ไม่มี=0)</span></label>
                  <input type="number" step="0.5" value={Number(((Number(form.momentMDy) || 0) + (Number(form.momentMLy) || 0)).toFixed(2))} onChange={(e) => { const v = Number(e.target.value) || 0; setForm((p) => ({ ...p, momentMDy: Number((v * 0.6).toFixed(2)), momentMLy: Number((v * 0.4).toFixed(2)) })); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
                </div>
              </div>
            )}

            {/* Pile & Material Spec with Quick Standard Chips */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="text-[10px] font-bold text-slate-500">f'c (ksc)</label>
                  <div className="flex gap-0.5">
                    {[240, 280].map((v) => (
                      <button key={v} type="button" onClick={() => updateField('fc', v)} className={`px-1 rounded text-[9px] font-bold ${Number(form.fc) === v ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>{v}</button>
                    ))}
                  </div>
                </div>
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
                <input type="number" step="1" value={form.overloadAllowPct} onChange={(e) => updateField('overloadAllowPct', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" title="มาตรฐานวิศวกรรมยอมให้เข็มรับเพิ่มได้ไม่เกิน 10%" />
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
                <div className="flex items-center justify-between mb-0.5">
                  <label className="text-[10px] font-bold text-slate-500">หักระยะ d</label>
                  <button
                    type="button"
                    onClick={() => updateField('effectiveDepthDeduction', form.piles.length === 1 ? 15 : 10)}
                    className="px-1 rounded text-[9px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                    title="มาตรฐาน: 10 ซม. (หลายต้น) หรือ 15 ซม. (ฐาน 1 ต้น)"
                  >
                    มาตรฐาน
                  </button>
                </div>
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

            {/* Footing Expansion Mode & Edge Clearance Controls */}
            <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[10.5px] font-extrabold text-emerald-900 dark:text-emerald-200">
                  รูปแบบการขยายฐานราก ({res.geometry.newCapL} × {res.geometry.newCapB} ซม.)
                </span>
                <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.roundCapTo5cm !== undefined ? Boolean(form.roundCapTo5cm) : (form.expandMode || 'preserve_edge') !== 'min_1d'}
                    onChange={(e) => updateField('roundCapTo5cm', e.target.checked)}
                    className="accent-emerald-600 rounded"
                  />
                  ปัดขึ้นทีละ 5 ซม.
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[10px] font-bold">
                {[
                  { id: 'min_1d', label: 'ประหยัด (ตาม 1D)' },
                  { id: 'preserve_edge', label: 'รักษาขอบเดิม' },
                  { id: 'symmetric', label: 'สมมาตร 2 ฝั่ง' },
                  { id: 'manual', label: 'กำหนดขนาดเอง' }
                ].map((mOpt) => {
                  const active = (form.expandMode || 'preserve_edge') === mOpt.id;
                  return (
                    <button
                      key={mOpt.id}
                      type="button"
                      onClick={() => {
                        const patch = { expandMode: mOpt.id };
                        if (mOpt.id === 'min_1d') patch.roundCapTo5cm = false;
                        else if (mOpt.id === 'symmetric' || mOpt.id === 'preserve_edge') patch.roundCapTo5cm = true;
                        else if (mOpt.id === 'manual') {
                          patch.manualCapL = Math.ceil(res.geometry.newCapL / 5) * 5;
                          patch.manualCapB = Math.ceil(res.geometry.newCapB / 5) * 5;
                        }
                        setForm((prev) => ({ ...prev, ...patch }));
                      }}
                      className={`px-1.5 py-1 rounded-lg border transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {mOpt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1 text-[10px]">
                  <span className="font-bold text-slate-600 dark:text-slate-300">ระยะขอบเข็ม:</span>
                  {[
                    { v: 1.0, lbl: '1.0D (ขั้นต่ำ)' },
                    { v: 1.25, lbl: '1.25D (มาตรฐาน)' },
                    { v: 1.5, lbl: '1.5D (เผื่อกว้าง)' }
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => updateField('edgeFactorD', opt.v)}
                      className={`px-1.5 py-0.5 rounded font-bold border ${
                        Math.abs((Number(form.edgeFactorD) || 1) - opt.v) < 0.05
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {opt.lbl}
                    </button>
                  ))}
                </div>
              </div>

              {form.expandMode === 'manual' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-emerald-800 dark:text-emerald-300 mb-0.5">กำหนด Lใหม่ เอง (ซม.)</label>
                    <input type="number" step="5" value={form.manualCapL ?? res.geometry.newCapL} onChange={(e) => updateField('manualCapL', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-emerald-400 bg-white dark:bg-slate-900 text-xs font-extrabold" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-emerald-800 dark:text-emerald-300 mb-0.5">กำหนด Bใหม่ เอง (ซม.)</label>
                    <input type="number" step="5" value={form.manualCapB ?? res.geometry.newCapB} onChange={(e) => updateField('manualCapB', e.target.value)} className="w-full px-2 py-1 rounded-lg border border-emerald-400 bg-white dark:bg-slate-900 text-xs font-extrabold" />
                  </div>
                </div>
              )}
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

        {/* ---------------- RIGHT COLUMN: BLUEPRINT + AUDITABLE REPORT (7 cols) ---------------- */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Interactive Plan + Section (ธรรมดา / สวยงาม S-11) + Direct CAD Download */}
          <EccentricPileDiagram
            res={res}
            cadStyle={cadStyle}
            setCadStyle={setCadStyle}
            dxfVersion={dxfVersion}
            setDxfVersion={setDxfVersion}
            onExportDxf={handleExportDxf}
            onExportLsp={handleExportLsp}
            exportingCad={exportingCad}
          />

          {/* STEP 1–2: ตารางวิเคราะห์แรงปฏิกิริยา */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                รายการคำนวณขั้นที่ 1–2: พิกัดจริง โมเมนต์ความเฉื่อย และแรงเสาเข็มแต่ละต้น
              </h4>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                เช็คสมดุล ΣR = {res.reactions.sumRserv} ตัน (P = {res.loads.P_serv} ตัน) ✓
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">จุดศูนย์ถ่วง CG</div>
                <div className="font-extrabold">({res.eccentricity.xCG}, {res.eccentricity.yCG}) ซม.</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 font-bold">โมเมนต์รวม Mx / My</div>
                <div className="font-extrabold text-amber-600 dark:text-amber-400">{res.loads.Mx_serv} / {res.loads.My_serv} t-m</div>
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
                    <th className="p-2 text-center rounded-tl-lg">เลขเข็ม</th>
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
                      <td className="p-2 text-center font-extrabold text-indigo-600 dark:text-indigo-400">{p.label}</td>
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

          {/* STEP 3: ตารางตรวจสอบกำลังคอนกรีตและเหล็กเสริมฐานราก */}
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
                      <td className="p-2 text-[11px] text-slate-500">Recc={res.strap.Recc_s}t / {res.geometry.N} ต้น (ΣP-ΣR={res.strap.checkSumDiff})</td>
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

          {/* STEP 5 (DRMK / อ.อดิเทพ Style): รายการคำนวณแบบแสดงสูตรแทนค่าทีละบรรทัด พร้อมพิมพ์ส่งอนุมัติ! */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold">
                📄 รายการคำนวณแสดงสูตรแทนค่าทีละขั้นตอน (สไตล์ DRMK / พร้อมพิมพ์ตรวจสอบ)
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" /> พิมพ์รายการคำนวณ
              </button>
            </div>

            <div className="p-4 space-y-3 text-[11.5px] leading-relaxed text-slate-800 dark:text-slate-200 font-sans">
              {/* DRMK Header Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden text-[11px]">
                <div className="p-2 border-b sm:border-r border-slate-300 dark:border-slate-700"><b>โครงการ:</b> {res.meta.projectName}</div>
                <div className="p-2 border-b border-slate-300 dark:border-slate-700"><b>ฐานราก:</b> {res.meta.footingName} ({res.geometry.N} ต้น)</div>
                <div className="p-2 border-b sm:border-b-0 sm:border-r border-slate-300 dark:border-slate-700"><b>มาตรฐาน:</b> {res.code.label}</div>
                <div className="p-2"><b>ผู้ออกแบบ:</b> {res.meta.designerName} | <b>วันที่:</b> {res.meta.calcDate}</div>
              </div>

              {/* 1. ข้อมูลฐานเสาเข็ม */}
              <div className="space-y-1">
                <div className="font-extrabold text-emerald-700 dark:text-emerald-400">1. ข้อมูลฐานเสาเข็มและวัสดุ</div>
                <div className="pl-3 space-y-0.5 font-mono text-[11px]">
                  <div>• คอนกรีต f'c = <b>{res.materials.fc}</b> ksc (β1 = {res.structural.flexX.beta1}), เหล็ก fy = <b>{res.materials.fy}</b> ksc, φv = {res.code.phiV}, φb = {res.code.phiB}</div>
                  <div>• เสาเข็ม {form.pileLabel || 'S'} ขนาด D = <b>{res.materials.D}</b> cm จำนวน <b>{res.geometry.N}</b> ต้น | กำลังปลอดภัย Psafe = <b>{res.materials.pileSafe}</b> ton (ยอมเพิ่ม +{res.materials.overloadPct}% = <b>{res.materials.pileAllow}</b> ton)</div>
                  <div>• ตอม่อ cx × cy = <b>{res.geometry.cx} × {res.geometry.cy}</b> cm | ฐานเดิม {res.geometry.capL}×{res.geometry.capB}×{res.geometry.capH} cm → ฐานขยาย <b>{res.geometry.newCapL} × {res.geometry.newCapB} × {res.geometry.capH}</b> cm</div>
                  <div>• แรงลงเสา: PD = <b>{res.loads.PD}</b> ton, PL = <b>{res.loads.PL}</b> ton {res.loads.Mxo_serv !== 0 || res.loads.Myo_serv !== 0 ? `| Mx = ${res.loads.Mxo_serv}, My = ${res.loads.Myo_serv} t-m` : ''}</div>
                </div>
              </div>

              {/* 2. ตรวจสอบแรงในเสาเข็ม */}
              <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="font-extrabold text-blue-700 dark:text-blue-400">2. คำนวณตรวจสอบแรงในเสาเข็ม (STEP 1–5)</div>
                <div className="pl-3 space-y-1 font-mono text-[11px]">
                  <div>
                    • น้ำหนักฐานราก : Wf = {form.includeCapWeight !== false
                      ? `${(res.geometry.newCapL / 100).toFixed(2)} × ${(res.geometry.newCapB / 100).toFixed(2)} × ${(res.geometry.capH / 100).toFixed(2)} × 2.4 = `
                      : 'ไม่รวมน้ำหนักฐานราก = '}<b>{res.geometry.Wf} ton</b>
                  </div>
                  <div>
                    • น้ำหนักใช้งานรวม : P = {res.loads.PD} + {res.geometry.Wf} + {res.loads.PL} = <b>{res.loads.P_serv} ton</b>
                    {' '}| แรงประลัย Pu = {res.code.gammaD}×({res.loads.PD}+{res.geometry.Wf}) + {res.code.gammaL}×{res.loads.PL} = <b>{res.loads.P_u} ton</b>
                  </div>
                  <div>
                    • จุดศูนย์ถ่วงกลุ่มเข็ม : Xcg = <b>{res.eccentricity.xCG}</b> cm, Ycg = <b>{res.eccentricity.yCG}</b> cm → ระยะเยื้อง ex = <b>{res.eccentricity.ex}</b> cm, ey = <b>{res.eccentricity.ey}</b> cm
                  </div>
                  <div>
                    • โมเมนต์รอบ CG : My = <b>{res.loads.My_serv}</b> t-m, Mx = <b>{res.loads.Mx_serv}</b> t-m
                    {res.geometry.N > 1 ? ` | Ix = ${res.eccentricity.Ix_m2}, Iy = ${res.eccentricity.Iy_m2}, Ixy = ${res.eccentricity.Ixy_m2} m²` : ''}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      • แรงเสาเข็มสูงสุด : Rmax = <b>{res.reactions.Rmax} ton</b> {res.reactions.pileLoadOk ? '≤' : '>'} {(1 + res.materials.overloadPct / 100).toFixed(2)}×{res.materials.pileSafe} = <b>{res.materials.pileAllow} ton</b> (ΣR = {res.reactions.sumRserv} t ✓)
                    </span>
                    <StatusBadge ok={res.reactions.pileLoadOk} okText="OK" ngText="NG" />
                  </div>
                </div>
              </div>

              {/* 3. ตรวจสอบแรงเฉือน & ออกแบบการดัดฐานราก */}
              <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="font-extrabold text-blue-700 dark:text-blue-400">3. ตรวจสอบฐานหัวเสาเข็มรับแรงเฉือนและแรงดัด ({res.code.shortLabel})</div>
                <div className="pl-3 space-y-1 font-mono text-[11px]">
                  <div>• ความลึกประสิทธิผล : d = {res.geometry.capH} - {res.geometry.dDeduct} = <b>{res.geometry.d} cm</b></div>

                  {/* Flexure X */}
                  <div className="pt-1 font-bold text-slate-700 dark:text-slate-300">▸ ออกแบบการดัดแกน X (เหล็ก {form.rebarXCount}-{form.rebarXSize}{form.topBottomCage ? ' ตะแกรงบน-ล่าง' : ''}, หน้ากว้าง B = {res.geometry.newCapB} cm):</div>
                  <div className="pl-3 space-y-0.5">
                    <div>As,x = {form.rebarXCount} × (π/4) × {res.structural.flexX.bar.diaCm}² = <b>{res.structural.flexX.As} cm²</b> | โมเมนต์ดัด Mu,x = <b>{res.structural.MuX} t-m</b></div>
                    <div>ρ = {res.structural.flexX.As} / ({res.geometry.newCapB} × {res.geometry.d}) = <b>{res.structural.flexX.rho}</b> | ω = {res.structural.flexX.rho} × {res.materials.fy} / {res.materials.fc} = <b>{res.structural.flexX.omega}</b></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        φMn,x = {res.code.method === 'WSD'
                          ? `WSD(j=${res.structural.flexX.j}) = `
                          : `${res.code.phiB}×${res.materials.fc}×${res.geometry.newCapB}×${res.geometry.d}²×${res.structural.flexX.omega}×(1-0.59×${res.structural.flexX.omega})/10⁵ = `}
                        <b>{res.structural.flexX.phiMn} t-m</b> {res.structural.flexX.phiMn >= res.structural.MuX - 1e-6 ? '≥' : '<'} Mu,x ({res.structural.MuX})
                      </span>
                      <StatusBadge ok={res.structural.flexX.phiMn >= res.structural.MuX - 1e-6} okText="OK" ngText="NG" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        As,min = {res.materials.fy >= 3900 ? '0.0018' : '0.0020'} × {res.geometry.newCapB} × {res.geometry.capH}{form.topBottomCage ? ' / 2' : ''} = <b>{res.structural.flexX.AsMin} cm²</b> {res.structural.flexX.asMinOk ? '≤' : '>'} As ({res.structural.flexX.As} cm²)
                      </span>
                      <StatusBadge ok={res.structural.flexX.asMinOk} okText="OK" ngText="NG" />
                    </div>
                  </div>

                  {/* Flexure Y */}
                  <div className="pt-1 font-bold text-slate-700 dark:text-slate-300">▸ ออกแบบการดัดแกน Y (เหล็ก {form.rebarYCount}-{form.rebarYSize}{form.topBottomCage ? ' ตะแกรงบน-ล่าง' : ''}, หน้ากว้าง L = {res.geometry.newCapL} cm):</div>
                  <div className="pl-3 space-y-0.5">
                    <div>As,y = {form.rebarYCount} × (π/4) × {res.structural.flexY.bar.diaCm}² = <b>{res.structural.flexY.As} cm²</b> | โมเมนต์ดัด Mu,y = <b>{res.structural.MuY} t-m</b></div>
                    <div>ρ = {res.structural.flexY.As} / ({res.geometry.newCapL} × {res.geometry.d}) = <b>{res.structural.flexY.rho}</b> | ω = {res.structural.flexY.rho} × {res.materials.fy} / {res.materials.fc} = <b>{res.structural.flexY.omega}</b></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        φMn,y = <b>{res.structural.flexY.phiMn} t-m</b> {res.structural.flexY.phiMn >= res.structural.MuY - 1e-6 ? '≥' : '<'} Mu,y ({res.structural.MuY})
                        {' '}| As,min = <b>{res.structural.flexY.AsMin} cm²</b> {res.structural.flexY.asMinOk ? '≤' : '>'} As ({res.structural.flexY.As})
                      </span>
                      <StatusBadge ok={res.structural.flexYOk} okText="OK" ngText="NG" />
                    </div>
                  </div>

                  {/* Shear & Development Length */}
                  <div className="pt-1 font-bold text-slate-700 dark:text-slate-300">▸ ตรวจสอบแรงเฉือนและระยะฝังยึดเหล็กเสริม:</div>
                  <div className="pl-3 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        เฉือนทางเดียว X : φVc,x = {res.code.method === 'WSD' ? '0.29' : `${res.code.phiV}×0.53`}×√{res.materials.fc}×{res.geometry.newCapB}×{res.geometry.d}/1000 = <b>{res.structural.phiVcX} ton</b> {res.structural.shearXOk ? '≥' : '<'} Vu,x ({res.structural.VuX} ton)
                      </span>
                      <StatusBadge ok={res.structural.shearXOk} okText="OK" ngText="NG" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        เฉือนทางเดียว Y : φVc,y = {res.code.method === 'WSD' ? '0.29' : `${res.code.phiV}×0.53`}×√{res.materials.fc}×{res.geometry.newCapL}×{res.geometry.d}/1000 = <b>{res.structural.phiVcY} ton</b> {res.structural.shearYOk ? '≥' : '<'} Vu,y ({res.structural.VuY} ton)
                      </span>
                      <StatusBadge ok={res.structural.shearYOk} okText="OK" ngText="NG" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        เฉือนทะลุ : bo = 2({res.geometry.cx}+{res.geometry.d})+2({res.geometry.cy}+{res.geometry.d}) = <b>{res.structural.b0} cm</b> → φVcp = <b>{res.structural.phiVcp} ton</b> {res.structural.punchingOk ? '≥' : '<'} Vup ({res.structural.Vup} ton)
                      </span>
                      <StatusBadge ok={res.structural.punchingOk} okText="OK" ngText="NG" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        ระยะฝังยึดงอฉาก : {res.structural.hasCantileverX
                          ? `Lavail = ${res.structural.availLenX} cm ${res.structural.devLenXOk ? '≥' : '<'} Ldh = 0.066×${res.materials.fy}×${res.structural.flexX.bar.diaCm}/√${res.materials.fc} = ${res.structural.LdhX} cm`
                          : 'ไม่เข้าข่าย (ฐาน 1 ต้น — เสาเข็มอยู่ใต้ตอม่อโดยตรง)'}
                      </span>
                      <StatusBadge ok={res.structural.devLenXOk} okText={res.structural.hasCantileverX ? 'OK' : 'N/A'} ngText="NG" />
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Strap Beam Formula Block (STEP 7 — when enabled!) */}
              {res.strap && (
                <div className="space-y-1 pt-2 border-t border-amber-300 dark:border-amber-800">
                  <div className="font-extrabold text-amber-700 dark:text-amber-400">4. คำนวณออกแบบคานร่วม STRAP BEAM (STEP 7 — อ้างอิงสมดุลจริง 100%)</div>
                  <div className="pl-3 space-y-0.5 font-mono text-[11px]">
                    <div>• น้ำหนักคาน Wbeam = {(res.strap.bStrap / 100).toFixed(2)}×{(res.strap.hStrap / 100).toFixed(2)}×2.4 = <b>{res.strap.wBeam_t_m} t/m</b> | ดินเหนือคาน Wsoil = <b>{res.strap.wSoil_t_m} t/m</b> → Wรวม = <b>{res.strap.wTotal_serv} t/m</b> (Wu = {res.strap.wTotal_u} t/m)</div>
                    <div>• ระยะรองรับจริง Lsupport = {res.strap.spanM} {res.strap.shiftOutward ? '+' : '-'} {res.strap.eStrapM} = <b>{res.strap.LsupportM} m</b></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        • สมดุลแรงปฏิกิริยา : Recc = <b>{res.strap.Recc_s} ton</b> ({res.strap.rPileEccAfter} t/ต้น), Radj = <b>{res.strap.Radj_s} ton</b> ({res.strap.rPileAdjAfter} t/ต้น) | เช็ค ΣP - ΣR = <b>{res.strap.checkSumDiff}</b>
                      </span>
                      <StatusBadge ok={res.strap.strapPileEccOk && res.strap.strapPileAdjOk} okText="OK" ngText="NG" />
                    </div>
                    <div>• ความลึกประสิทธิผลคาน : d = {res.strap.hStrap} - {res.strap.coverStrap} - {res.strap.stirDiaCm} - {res.strap.topBarDiaCm}/2 = <b>{res.strap.dStrap} cm</b></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        • กำลังรับดัดคาน ({res.strap.topBars}-{res.strap.topSize}, As={res.strap.strapFlex.As} cm²) : φMn = <b>{res.strap.strapFlex.phiMn} t-m</b> {res.strap.strapFlexOk ? '≥' : '<'} Mu ({res.strap.Mmax_u} t-m)
                      </span>
                      <StatusBadge ok={res.strap.strapFlexOk} okText="OK" ngText="NG" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        • กำลังรับเฉือนคาน (ปลอก {res.strap.stirLegs}-{res.strap.stirSize}@{res.strap.stirSpace} cm) : φVn = φVc ({res.strap.phiVc_strap}) + φVs ({res.strap.phiVs_strap}) = <b>{res.strap.phiVn_strap} ton</b> {res.strap.strapShearOk ? '≥' : '<'} Vu ({res.strap.Vspan_u} ton)
                      </span>
                      <StatusBadge ok={res.strap.strapShearOk} okText="OK" ngText="NG" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ENGINEERING VERIFICATION NOTES */}
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 p-3.5">
            <button type="button" onClick={() => setShowAuditNotes((v) => !v)} className="w-full flex items-center justify-between text-xs font-extrabold text-indigo-900 dark:text-indigo-300">
              <span className="flex items-center gap-1.5"><Info className="w-4 h-4" /> สูตรวิศวกรรมอ้างอิง & มาตรฐานแบบก่อสร้าง S-11 / DRMK / Strap Beam</span>
              {showAuditNotes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAuditNotes && (
              <ul className="mt-2 space-y-1 text-[11px] text-slate-700 dark:text-slate-300 list-disc pl-5 leading-relaxed">
                <li><b>โหมดสวยงาม (S-11 + DRMK + Strap Beam):</b> ส่งออกแปลนระบุมิติเยื้องครบทุกด้าน (Δx/Δy ฐาน 1 ต้น, มิติซ้าย-ขวาและระยะห่างหัวเข็มฐาน 2 ต้น, แนวทแยง CG + แรเงาส่วนขยาย, ตะแกรงเหล็ก Plan 2, รูปตัด Section 1-1 และคานร่วม Section A-A + B-B)</li>
                <li><b>สูตรคำนวณตรวจสอบได้ 100%:</b> แสดงสูตรแทนค่าจริงทีละบรรทัดตรงกับไฟล์ Excel (มีทั้งชีตตารางสูตรสด และชีตสรุปสูตรสไตล์ DRMK พร้อมพิมพ์ยื่นอนุมัติ)</li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
