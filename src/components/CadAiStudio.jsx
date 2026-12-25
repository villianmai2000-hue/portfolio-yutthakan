import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload, Sparkles, Download, Trash2, RefreshCw, Play, Radio,
  Layers, ZoomIn, ZoomOut, Maximize2, FileText, Image as ImageIcon,
  Key, CheckCircle2, Clock, Send, Copy, Eye, EyeOff, Cpu, Compass, RotateCw
} from 'lucide-react';
import { api } from '../utils/api.js';
import { analyzeImageToCadWithOcr } from '../utils/cadImageOcr.js';

// AutoCAD Color Index (ACI) -> Hex for dark CAD viewport
const ACI_COLORS = {
  1: '#ef4444', // Red (S-REBAR)
  2: '#facc15', // Yellow (A-DIM)
  3: '#22c55e', // Green (A-WALL)
  4: '#22d3ee', // Cyan (A-TEXT / A-DOOR)
  5: '#3b82f6', // Blue (S-COL)
  6: '#e879f9', // Magenta (S-BEAM)
  7: '#f8fafc', // White (S-CONC)
  8: '#64748b', // Gray (A-GRID)
  30: '#fb923c' // Orange (PDF-TRACE)
};

function getLayerColor(layerName, layers = []) {
  const found = layers.find(l => l.name === layerName);
  if (found && ACI_COLORS[found.color]) return ACI_COLORS[found.color];
  if (layerName === 'S-REBAR') return '#ef4444';
  if (layerName === 'A-DIM') return '#facc15';
  if (layerName === 'A-WALL') return '#22c55e';
  if (layerName === 'A-TEXT' || layerName === 'A-DOOR') return '#22d3ee';
  if (layerName === 'S-COL') return '#3b82f6';
  if (layerName === 'S-BEAM') return '#e879f9';
  if (layerName === 'A-GRID') return '#64748b';
  if (layerName === 'PDF-TRACE') return '#fb923c';
  return '#f8fafc';
}

export default function CadAiStudio({ showFeedback }) {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [hasServerKey, setHasServerKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [autoSync, setAutoSync] = useState(false);

  // Upload & prompt form
  const [title, setTitle] = useState('');
  const [drawingType, setDrawingType] = useState('auto');
  const [scale, setScale] = useState('1:50');
  const [instructions, setInstructions] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null); // { rawFile, name, type, dataUrl, previewUrl }
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState(() => localStorage.getItem('yutthakan_gemini_key') || '');
  const [enableOcr, setEnableOcr] = useState(true);
  const [paperSize, setPaperSize] = useState('A3');
  const [detailMode, setDetailMode] = useState('high');
  const [removeColorStamps, setRemoveColorStamps] = useState(true);
  const [manualRotation, setManualRotation] = useState(0);
  const [ocrProgress, setOcrProgress] = useState(null); // { text, percent }

  // 2D CAD Viewport states
  const canvasRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const [hiddenLayers, setHiddenLayers] = useState({});
  const [underlayOpacity, setUnderlayOpacity] = useState(0);
  const [viewMode, setViewMode] = useState('cad'); // 'cad' | 'pdf'
  const [pdfPage, setPdfPage] = useState(1);
  const [dxfVersion, setDxfVersion] = useState('2007');

  const loadJobs = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.getCadAiJobs();
      const list = res.jobs || [];
      setJobs(list);
      setHasServerKey(Boolean(res.hasServerGeminiKey));
      if (!selectedJob && list.length > 0) {
        setSelectedJob(list[0]);
      } else if (selectedJob) {
        const refreshed = list.find(j => j.id === selectedJob.id);
        if (refreshed) setSelectedJob(refreshed);
      }
    } catch (err) {
      if (!silent && showFeedback) showFeedback('error', 'โหลดคิวงาน CAD ไม่สำเร็จ: ' + err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(false);
  }, []);

  // Auto-Sync every 15 seconds only when enabled and tab is visible
  useEffect(() => {
    if (!autoSync) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadJobs(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [autoSync, selectedJob?.id]);

  // Handle PDF or Image file pick
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImg = file.type.startsWith('image/');
    if (!isPdf && !isImg) {
      showFeedback?.('error', 'รองรับเฉพาะไฟล์ PDF หรือไฟล์รูปภาพ (PNG, JPG, WebP) เท่านั้น');
      return;
    }
    if (file.size > 16 * 1024 * 1024) {
      showFeedback?.('error', 'ไฟล์ใหญ่เกิน 16 MB กรุณาย่อขนาดไฟล์ก่อนอัปโหลด');
      return;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    if (!title) setTitle(baseName);
    if (isPdf && !geminiApiKey && !hasServerKey && drawingType === 'auto') {
      setDrawingType('pdf_vector');
    }

    if (isPdf) {
      setUploadedFile({
        rawFile: file,
        name: file.name,
        type: 'application/pdf',
        sizeKb: Math.round(file.size / 1024),
        isPdf: true,
        dataUrl: '',
        previewUrl: ''
      });
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        setUploadedFile({
          rawFile: file,
          name: file.name,
          type: file.type || 'image/png',
          sizeKb: Math.round(file.size / 1024),
          isPdf: false,
          dataUrl,
          previewUrl: dataUrl
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveApiKey = () => {
    localStorage.setItem('yutthakan_gemini_key', geminiApiKey.trim());
    setShowKeyBox(false);
    showFeedback?.('success', geminiApiKey.trim() ? 'บันทึก Gemini Vision API Key เรียบร้อย (พร้อมอ่านแบบ PDF/รูปภาพอัตโนมัติ)' : 'ล้าง API Key เรียบร้อย');
  };

  // Run Clean Blueprint Line Vectorizer + Built-in Free Thai/English OCR on a Scanned PDF or Image Job
  const runOcrAndVectorizeOnJob = async (job, overrideRotation) => {
    if (!job?.id) return;
    setAnalyzing(true);
    setOcrProgress({ text: 'กำลังดึงภาพต้นฉบับจากไฟล์...', percent: 5 });
    let objectUrl = '';
    try {
      const imgResp = await fetch(api.getCadAiSourceImageUrl(job.id));
      if (!imgResp.ok) throw new Error('ไม่พบไฟล์ภาพต้นฉบับในงานนี้');
      const headerRot = parseInt(imgResp.headers.get('X-Image-Rotation') || String(job.imageRotation || 0), 10) || 0;
      const rotDeg = overrideRotation !== undefined ? overrideRotation : headerRot;
      const blob = await imgResp.blob();
      objectUrl = URL.createObjectURL(blob);

      const ocrRes = await analyzeImageToCadWithOcr({
        imageUrl: objectUrl,
        rotationDeg: rotDeg,
        scale: job.scale || scale || '1:50',
        paperSize,
        detailMode,
        removeColorStamps,
        enableOcr,
        onProgress: (text, percent) => setOcrProgress({ text, percent })
      });

      const saved = await api.saveCadAiEntities(job.id, {
        entities: ocrRes.entities,
        imageRotation: rotDeg,
        sourcePreview: ocrRes.previewDataUrl && ocrRes.previewDataUrl.length < 260000 ? ocrRes.previewDataUrl : undefined,
        engine: ocrRes.textCount > 0 ? `full-angle-v2 (${paperSize}/${detailMode}) + ocr-tha-eng` : `full-angle-v2 (${paperSize}/${detailMode})`,
        summary: `แกะเส้นเต็มมุม ${ocrRes.lineCount.toLocaleString()} ชิ้นส่วน (วงกลม ${ocrRes.circleCount || 0}) + ตัวหนังสือ ${ocrRes.textCount.toLocaleString()} รายการ`
      });

      if (saved?.job) {
        const mergedJob = {
          ...saved.job,
          imageRotation: rotDeg,
          sourcePreview: ocrRes.previewDataUrl || saved.job.sourcePreview
        };
        setSelectedJob(mergedJob);
        setViewMode('cad');
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setHiddenLayers({});
        await loadJobs(true);
        showFeedback?.('success', `แกะเส้น CAD ครบทุกมุม ${ocrRes.lineCount.toLocaleString()} ชิ้นส่วน + ตัวหนังสือ ${ocrRes.textCount} รายการ สำเร็จ! พร้อมโหลด .DXF/.LSP หรือสั่ง AI_DRAW ใน AutoCAD 2022 แล้ว`);
      }
    } catch (err) {
      showFeedback?.('error', 'อ่านภาพ/ตัวหนังสือ OCR ไม่สำเร็จ: ' + err.message);
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setOcrProgress(null);
      setAnalyzing(false);
    }
  };

  // Run Analysis & Generate CAD Drawing (Binary Multipart upload + Auto OCR on Images & Scanned PDFs!)
  const handleGenerate = async (e) => {
    e?.preventDefault();
    setAnalyzing(true);
    setOcrProgress(null);
    try {
      let clientTracedEntities = null;
      let uprightPreview = uploadedFile?.previewUrl || '';
      const shouldTraceImage = uploadedFile && !uploadedFile.isPdf && uploadedFile.dataUrl && (drawingType === 'image_trace' || (!geminiApiKey.trim() && !hasServerKey));
      if (shouldTraceImage) {
        const imgRes = await analyzeImageToCadWithOcr({
          imageUrl: uploadedFile.dataUrl,
          rotationDeg: manualRotation,
          scale,
          paperSize,
          detailMode,
          removeColorStamps,
          enableOcr,
          onProgress: (text, percent) => setOcrProgress({ text, percent })
        });
        clientTracedEntities = imgRes.entities;
        if (imgRes.previewDataUrl) uprightPreview = imgRes.previewDataUrl;
      }

      const finalTitle = title.trim() || (uploadedFile ? uploadedFile.name.replace(/\.[^.]+$/, '') : '');

      const sendRequest = async () => {
        if (uploadedFile?.rawFile) {
          const fd = new FormData();
          fd.append('file', uploadedFile.rawFile, uploadedFile.name);
          fd.append('fileName', uploadedFile.name);
          fd.append('fileType', uploadedFile.type);
          fd.append('title', finalTitle);
          fd.append('drawingType', drawingType);
          fd.append('scale', scale);
          fd.append('instructions', instructions.trim());
          fd.append('pdfPage', String(Number(pdfPage) || 1));
          if (geminiApiKey.trim()) fd.append('apiKey', geminiApiKey.trim());
          if (uprightPreview && uprightPreview.length < 240000) {
            fd.append('sourcePreview', uprightPreview);
          }
          if (clientTracedEntities && clientTracedEntities.length > 0) {
            fd.append('clientTracedEntities', JSON.stringify(clientTracedEntities));
          }
          return await api.analyzeCadAiUpload(fd);
        }
        return await api.analyzeCadAi({
          title: finalTitle,
          drawingType,
          scale,
          instructions: instructions.trim(),
          pdfPage: Number(pdfPage) || 1,
          clientTracedEntities,
          apiKey: geminiApiKey.trim()
        });
      };

      let res;
      try {
        res = await sendRequest();
      } catch (firstErr) {
        const msg = String(firstErr?.message || '');
        if (firstErr?.status === 502 || firstErr?.status === 503 || msg.includes('502') || msg.includes('503')) {
          showFeedback?.('info', 'เซิร์ฟเวอร์กำลังตื่นจากการพักเครื่อง (Render) กำลังลองส่งใหม่อัตโนมัติใน 4 วินาที...');
          await new Promise(r => setTimeout(r, 4000));
          res = await sendRequest();
        } else {
          throw firstErr;
        }
      }

      if (res?.job) {
        setSelectedJob(res.job);
        setZoom(1);
        setHiddenLayers({});
        await loadJobs(true);

        // If uploaded PDF is a SCANNED RASTER PDF (0 vector lines, has embedded JPEG), auto-run Thai/English OCR + Blueprint Line Vectorizer immediately!
        if (res.job.hasRasterImage && (!res.job.entities || res.job.entities.length === 0)) {
          showFeedback?.('info', 'ตรวจพบไฟล์ PDF ภาพสแกน — กำลังหมุนภาพให้ตรง แกะเส้น CAD และอ่านตัวหนังสือ (ไทย/อังกฤษ) อัตโนมัติ...');
          await runOcrAndVectorizeOnJob(res.job, manualRotation || res.job.imageRotation || 0);
          return;
        }

        setViewMode(res.job.hasPdf && (!res.job.entities || res.job.entities.length === 0) ? 'pdf' : 'cad');
        showFeedback?.('success', `สร้างแบบ CAD "${res.job.title}" สำเร็จ (${(res.job.entities?.length || 0).toLocaleString()} ชิ้นส่วน) และส่งเข้าคิววาดสด AutoCAD แล้ว!`);
      }
    } catch (err) {
      showFeedback?.('error', 'สร้างแบบ CAD ไม่สำเร็จ: ' + err.message);
    } finally {
      setOcrProgress(null);
      setAnalyzing(false);
    }
  };

  // Push existing job to top of Live Queue for AutoCAD
  const handlePushLive = async (job) => {
    try {
      const res = await api.pushCadAiLive(job.id);
      if (res.job) setSelectedJob(res.job);
      await loadJobs(true);
      if (navigator.clipboard) {
        navigator.clipboard.writeText('AI_DRAW').catch(() => {});
      }
      showFeedback?.('success', `ส่งแบบ "${job.title}" ขึ้นคิววาดสดแล้ว! ไปที่ AutoCAD 2022 แล้วพิมพ์คำสั่ง AI_DRAW (หรือเปิด AI_LIVE รอไว้) เพื่อวาดสดทันที`);
    } catch (err) {
      showFeedback?.('error', 'ส่งเข้าคิวสดไม่สำเร็จ: ' + err.message);
    }
  };

  const handleDeleteJob = async (id, e) => {
    e?.stopPropagation();
    if (!window.confirm('ต้องการลบแบบ CAD นี้ออกจากคิว?')) return;
    try {
      await api.deleteCadAiJob(id);
      const next = jobs.filter(j => j.id !== id);
      setJobs(next);
      if (selectedJob?.id === id) setSelectedJob(next[0] || null);
      showFeedback?.('success', 'ลบแบบ CAD เรียบร้อย');
    } catch (err) {
      showFeedback?.('error', 'ลบไม่สำเร็จ: ' + err.message);
    }
  };

  // Compute unique layers of selectedJob
  const activeLayers = useMemo(() => {
    if (!selectedJob?.entities) return [];
    const set = new Set(selectedJob.entities.map(e => e.layer || 'S-CONC'));
    return [...set];
  }, [selectedJob]);

  // Render Dark AutoCAD Model Space 2D Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    // Dark CAD Model Space Background
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, W, H);

    // Subtle CAD Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += 32) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    const entities = (selectedJob?.entities || []).filter(e => !hiddenLayers[e.layer || 'S-CONC']);
    if (entities.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ยังไม่มีเส้น CAD ในหน้าจอ — อัปโหลด PDF/รูปภาพ หรือเลือกเทมเพลตทางซ้ายเพื่อสร้างแบบ', W / 2, H / 2);
      return;
    }

    // Compute Bounding Box
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const expand = (x, y) => {
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    };
    for (const e of entities) {
      if (e.type === 'LINE' || e.type === 'DIM') { expand(e.x1, e.y1); expand(e.x2, e.y2); }
      else if (e.type === 'RECT') { expand(e.x, e.y); expand(e.x + e.w, e.y + e.h); }
      else if (e.type === 'CIRCLE') { expand(e.cx - e.r, e.cy - e.r); expand(e.cx + e.r, e.cy + e.r); }
      else if (e.type === 'POLYLINE' && Array.isArray(e.points)) e.points.forEach(p => expand(p[0], p[1]));
      else if (e.type === 'TEXT') expand(e.x, e.y);
    }

    if (!isFinite(minX)) return;
    const pad = 54;
    const spanX = Math.max(100, maxX - minX);
    const spanY = Math.max(100, maxY - minY);
    const baseScale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY) * zoom;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const tx = (x) => W / 2 + pan.x + (x - cx) * baseScale;
    const ty = (y) => H / 2 + pan.y - (y - cy) * baseScale;

    const drawEntities = () => {
      // Origin UCS Icon (X Red, Y Green)
      const ox = tx(0), oy = ty(0);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + 26, oy); ctx.stroke();
      ctx.strokeStyle = '#22c55e';
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy - 26); ctx.stroke();

      for (const e of entities) {
        const color = getLayerColor(e.layer, selectedJob.layers);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = e.layer === 'S-CONC' ? 1.45 : e.layer === 'A-WALL' ? 1.15 : e.layer === 'S-REBAR' ? 1.4 : 0.95;
        if (e.layer === 'A-GRID' && e.type === 'LINE') ctx.setLineDash([8, 4, 2, 4]);
        else ctx.setLineDash([]);

        if (e.type === 'LINE') {
          ctx.beginPath();
          ctx.moveTo(tx(e.x1), ty(e.y1));
          ctx.lineTo(tx(e.x2), ty(e.y2));
          ctx.stroke();
        } else if (e.type === 'RECT') {
          const x1 = tx(e.x);
          const y1 = ty(e.y + e.h);
          ctx.strokeRect(x1, y1, e.w * baseScale, e.h * baseScale);
        } else if (e.type === 'CIRCLE') {
          ctx.beginPath();
          ctx.arc(tx(e.cx), ty(e.cy), Math.max(1.5, e.r * baseScale), 0, Math.PI * 2);
          ctx.stroke();
          if (e.layer === 'S-REBAR' && e.r < 30) ctx.fill();
        } else if (e.type === 'POLYLINE' && Array.isArray(e.points)) {
          ctx.beginPath();
          e.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(tx(pt[0]), ty(pt[1]));
            else ctx.lineTo(tx(pt[0]), ty(pt[1]));
          });
          if (e.closed) ctx.closePath();
          ctx.stroke();
        } else if (e.type === 'TEXT') {
          ctx.setLineDash([]);
          const fontPx = Math.max(5.5, Math.min(16, (e.height || 100) * baseScale * 0.85));
          ctx.font = `600 ${fontPx}px Tahoma, sans-serif`;
          ctx.textAlign = 'left';
          const sx = tx(e.x);
          const sy = ty(e.y);
          const rotDeg = Number(e.rotation) || 0;
          if (Math.abs(rotDeg) > 0.5) {
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate((-rotDeg * Math.PI) / 180);
            ctx.fillText(String(e.text || ''), 0, 0);
            ctx.restore();
          } else {
            ctx.fillText(String(e.text || ''), sx, sy);
          }
        } else if (e.type === 'DIM') {
          ctx.setLineDash([]);
          const dx = e.x2 - e.x1;
          const dy = e.y2 - e.y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const off = Number(e.offset) || -250;
          const px1 = e.x1 + nx * off;
          const py1 = e.y1 + ny * off;
          const px2 = e.x2 + nx * off;
          const py2 = e.y2 + ny * off;

          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tx(e.x1), ty(e.y1)); ctx.lineTo(tx(px1), ty(py1));
          ctx.moveTo(tx(e.x2), ty(e.y2)); ctx.lineTo(tx(px2), ty(py2));
          ctx.moveTo(tx(px1), ty(py1)); ctx.lineTo(tx(px2), ty(py2));
          ctx.stroke();

          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(e.text || `${(len / 1000).toFixed(2)}`, tx((px1 + px2) / 2), ty((py1 + py2) / 2) - 5);
        }
      }
      ctx.setLineDash([]);
    };

    // Draw underlay image if present and opacity > 0
    if (selectedJob?.sourcePreview && underlayOpacity > 0) {
      const img = new Image();
      img.onload = () => {
        ctx.save();
        ctx.globalAlpha = underlayOpacity;
        ctx.drawImage(img, tx(minX), ty(maxY), spanX * baseScale, spanY * baseScale);
        ctx.restore();
        drawEntities();
      };
      img.src = selectedJob.sourcePreview;
    } else {
      drawEntities();
    }
  }, [selectedJob, zoom, pan, hiddenLayers, underlayOpacity, viewMode]);

  return (
    <div className="space-y-5">
      {/* Top Hero Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-emerald-950 text-white shadow-xl border border-indigo-500/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                AutoCAD 2022 Live Studio
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-[11px] font-semibold">
                PDF / รูปภาพ → เขียนแบบสดเข้า AutoCAD
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight flex items-center gap-2">
              <Compass className="w-6 h-6 text-emerald-400" />
              AI เขียนแบบ AutoCAD สด (PDF/รูปภาพ → เส้น CAD 2D + ส่งวาดเรียลไทม์)
            </h3>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              อัปโหลดไฟล์ <b>PDF หรือรูปภาพแบบแปลน</b> หรือพิมพ์คำสั่งโครงสร้าง ระบบจะแปลงเป็นเส้น CAD แยกเลเยอร์พร้อมบอกขนาด
              แล้วส่งควบคุมเขียนสดลงใน <b>AutoCAD 2022</b> ผ่านคำสั่ง <code className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">AI_DRAW</code> หรือเปิดโหมดรอรับสด <code className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">AI_LIVE</code> (หรือโหลด .DXF / .LSP / .SCR ได้ทันที)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={api.getAutoCADPluginUrl()}
              download="rebar_sync.lsp"
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all"
            >
              <Download className="w-4 h-4" />
              โหลดปลั๊กอิน AutoCAD v7.5 (.lsp)
            </a>
            <button
              type="button"
              onClick={() => setShowKeyBox(!showKeyBox)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                geminiApiKey || hasServerKey
                  ? 'bg-emerald-600/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-600/30'
                  : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              <Key className="w-4 h-4" />
              {geminiApiKey || hasServerKey ? 'Gemini Vision พร้อมใช้งาน ✓' : 'ตั้งค่า Gemini AI Key (ไม่บังคับ)'}
            </button>
          </div>
        </div>

        {/* Optional Gemini API Key Drawer */}
        {showKeyBox && (
          <div className="mt-4 p-3.5 rounded-2xl bg-slate-950/70 border border-indigo-400/30 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-indigo-200 mb-1">
                🔑 Gemini Vision API Key (รับฟรีได้ที่ Google AI Studio — ถ้าไม่ใส่ ระบบจะใช้ตัวแปลง PDF Vector + แกะเส้นรูปภาพ + เทมเพลตโครงสร้างอัตโนมัติ)
              </label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveApiKey}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap self-end"
            >
              บันทึกคีย์
            </button>
          </div>
        )}
      </div>

      {/* Main Split Workspace: Left Controls + Right Dark AutoCAD Model Space */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT: Upload PDF / Image & Prompt Form */}
        <form onSubmit={handleGenerate} className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-600" />
              1. แนบไฟล์แบบ PDF / รูปภาพ & สั่งเขียนแบบ
            </h4>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
              รองรับ PDF, PNG, JPG
            </span>
          </div>

          {/* Drag & Drop File Zone */}
          <label className="block cursor-pointer group">
            <div className={`p-4 rounded-2xl border-2 border-dashed transition-all text-center ${
              uploadedFile
                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                : 'border-slate-300 dark:border-slate-700 hover:border-emerald-400 bg-slate-50 dark:bg-slate-800/40'
            }`}>
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              {uploadedFile ? (
                <div className="flex items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    {uploadedFile.isPdf ? (
                      <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-950 flex items-center justify-center text-rose-600 shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                    ) : (
                      <img src={uploadedFile.previewUrl} alt="preview" className="w-11 h-11 rounded-xl object-cover border border-slate-300 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{uploadedFile.name}</div>
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        {uploadedFile.isPdf ? 'ไฟล์ PDF พร้อมแกะเส้นเวกเตอร์ / AI Vision' : 'ไฟล์รูปภาพ พร้อมแกะเส้น CAD / AI Vision'} ({uploadedFile.sizeKb} KB)
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setUploadedFile(null); }}
                    className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-500 hover:bg-rose-100 text-xs font-bold"
                  >
                    ลบ
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 py-2">
                  <div className="w-10 h-10 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    คลิกเพื่อเลือกไฟล์ PDF หรือ รูปภาพแบบแปลน
                  </div>
                  <div className="text-[11px] text-slate-400">
                    หรือไม่ต้องแนบไฟล์ แล้วพิมพ์ขนาดให้ AI เขียนแบบโครงสร้างสดก็ได้
                  </div>
                </div>
              )}
            </div>
          </label>

          {/* Drawing Category & Scale */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                โหมดการแปลง / ประเภทแบบ
              </label>
              <select
                value={drawingType}
                onChange={(e) => setDrawingType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="auto">✨ อัตโนมัติ (AI Vision / Vector / โครงสร้าง)</option>
                <option value="pdf_vector">📄 แปลงเส้นเวกเตอร์ PDF → CAD โดยตรง</option>
                <option value="image_trace">🖼️ แกะเส้นขอบจากรูปภาพ (Auto-Trace)</option>
                <option value="footing_detail">🏗️ แบบขยายฐานราก F1 + ตอม่อ + เหล็กเสริม</option>
                <option value="column_beam">🧱 แบบขยายหน้าตัดคาน B1 & เสา C1</option>
                <option value="arch_plan">🏠 แปลนพื้น & ผังเสา-กริดไลน์โครงสร้าง</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                มาตราส่วน (Scale)
              </label>
              <select
                value={scale}
                onChange={(e) => setScale(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="1:20">1:20 (ขยาย)</option>
                <option value="1:25">1:25</option>
                <option value="1:50">1:50 (โครงสร้าง)</option>
                <option value="1:75">1:75</option>
                <option value="1:100">1:100 (แปลน)</option>
                <option value="1:200">1:200 (ผังรวม)</option>
              </select>
            </div>
          </div>

          {/* Drawing Title */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              ชื่อแบบงาน (Job Title)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น แปลนฐานราก F1 ขนาด 1.50x1.50 ม. หรือ แปลนบ้าน 8x10 ม."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            />
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '🏗️ ฐานราก F1 1.5x1.5', type: 'footing_detail', txt: 'เขียนแบบขยายฐานราก F1 ขนาด 1.50x1.50 ม. หนา 0.40 ม. ตอม่อ 0.30x0.30 ม. เหล็ก DB16@0.15' },
              { label: '🧱 หน้าตัดคาน B1 & เสา C1', type: 'column_beam', txt: 'เขียนแบบหน้าตัดคาน B1 0.25x0.50 และเสา C1 0.30x0.30 พร้อมเหล็กเสริมและเหล็กปลอก' },
              { label: '🏠 แปลนผังเสา 8x6 ม.', type: 'arch_plan', txt: 'เขียนแปลนพื้นและผังเสาโครงสร้างขนาด 8x6 เมตร พร้อม Gridline A-C, 1-3 และเส้นบอกขนาด' }
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setDrawingType(p.type);
                  setInstructions(p.txt);
                  setTitle(p.label.replace(/^[^\s]+\s/, ''));
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-300 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* OCR, Vectorizer Precision, Paper Size & Stamp Filter Controls */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableOcr}
                  onChange={(e) => setEnableOcr(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span>🔤 อ่านตัวหนังสือไทย/อังกฤษ (OCR ฟรี)</span>
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer" title="ลบตราประทับสีน้ำเงิน/แดงและลายเซ็นหมึกน้ำเงินออกอัตโนมัติก่อนแกะเส้น">
                <input
                  type="checkbox"
                  checked={removeColorStamps}
                  onChange={(e) => setRemoveColorStamps(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span>🧹 ลบตราประทับ/ลายเซ็นสี</span>
              </label>
            </div>
            {enableOcr && (
              <div className="text-[10px] text-amber-700 dark:text-amber-300/90 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-lg px-2 py-1 leading-snug">
                💡 OCR ฟรีเหมาะกับตัวหนังสือใหญ่ชัดเจน — หากเป็นแบบสแกนอักษรไทยขนาดเล็กมาก แนะนำปิด OCR เพื่อได้เส้น Polyline ต่อเนื่องสะอาด แล้วส่งไฟล์ให้ AI เขียนตัวหนังสือแบบแม่นยำ 100%
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="block text-[10px] font-bold text-slate-500 mb-0.5">ขนาดกระดาษแบบ</span>
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value)}
                  className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                >
                  <option value="A3">A3 (420×297)</option>
                  <option value="A1">A1 (841×594)</option>
                  <option value="A2">A2 (594×420)</option>
                  <option value="A4">A4 (297×210)</option>
                </select>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-500 mb-0.5">ความละเอียดเส้น</span>
                <select
                  value={detailMode}
                  onChange={(e) => setDetailMode(e.target.value)}
                  className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                >
                  <option value="high">ละเอียดสูง (ทุกมุม/โค้ง)</option>
                  <option value="standard">มาตรฐาน (สมดุล)</option>
                  <option value="clean">เฉพาะเส้นหลัก</option>
                </select>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-500 mb-0.5">หมุนภาพต้นฉบับ</span>
                <select
                  value={manualRotation}
                  onChange={(e) => setManualRotation(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                >
                  <option value={0}>อัตโนมัติ (0°)</option>
                  <option value={90}>หมุนขวา 90°</option>
                  <option value={180}>กลับหัว 180°</option>
                  <option value={270}>หมุนซ้าย 90°</option>
                </select>
              </div>
            </div>
          </div>

          {/* Prompt / Instructions */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              คำสั่งเพิ่มเติม / รายละเอียดมิติที่ต้องการให้ AI เขียน
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="พิมพ์คำสั่ง เช่น เขียนตาม PDF สเกล 1:100 แยกเลเยอร์ผนัง เสา คาน และใส่เส้นบอกขนาด..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          {/* Live OCR Progress Bar */}
          {ocrProgress && (
            <div className="p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-300 dark:border-cyan-800 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-cyan-800 dark:text-cyan-200">
                <span>{ocrProgress.text}</span>
                <span>{ocrProgress.percent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-cyan-200 dark:bg-cyan-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(5, ocrProgress.percent))}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={analyzing}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{ocrProgress ? ocrProgress.text : 'กำลังวิเคราะห์แบบ & สร้างเส้น AutoCAD...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>วิเคราะห์แบบ & ส่งเข้าคิววาดสด AutoCAD</span>
              </>
            )}
          </button>

          {/* Direct Antigravity Chat Tip */}
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/40 text-[11px] text-indigo-800 dark:text-indigo-200 leading-relaxed">
            <b>💡 เคล็ดลับแบบแม่นยำ 100% (ฟรีไม่ใช้ API Key):</b> คุณสามารถส่งไฟล์ PDF หรือรูปภาพแบบแปลนให้ <b>AI ในแชท Antigravity</b> โดยตรงได้เลย ผมจะอ่านแบบให้ละเอียดแล้วยิงเส้น CAD สดๆ เข้ามาโผล่บนหน้าจอด้านขวาและเข้า AutoCAD 2022 ให้อัตโนมัติทันที!
          </div>
        </form>

        {/* RIGHT: Live AutoCAD 2D Model Space Viewport */}
        <div className="lg:col-span-7 bg-slate-950 rounded-3xl p-4 border border-slate-800 shadow-xl flex flex-col justify-between gap-3">
          {/* Viewport Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="font-bold text-sm truncate">
                  {selectedJob ? selectedJob.title : 'AutoCAD Model Space (2D Live Preview)'}
                </span>
              </div>
              {selectedJob && (() => {
                const txtCnt = (selectedJob.entities || []).filter(e => e.type === 'TEXT').length;
                const canOcr = Boolean(selectedJob.hasRasterImage || selectedJob.hasPdf || selectedJob.sourcePreview);
                return (
                  <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                    <span>Scale {selectedJob.scale || '1:50'}</span>
                    <span>•</span>
                    <span>{(selectedJob.entities?.length || 0).toLocaleString()} ชิ้นส่วน</span>
                    {txtCnt > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-cyan-300 font-bold">ตัวหนังสือ {txtCnt.toLocaleString()} รายการ</span>
                      </>
                    )}
                    <span>•</span>
                    <span className="text-emerald-400 font-mono">{selectedJob.engine}</span>
                    {selectedJob.hasPdf && selectedJob.hasVectorPdf !== false && !selectedJob.hasRasterImage && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
                        ✓ Native PDFIMPORT + ตัวหนังสือไทย/อังกฤษ 100%
                      </span>
                    )}
                    {canOcr && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={analyzing || loading}
                          onClick={async () => {
                            if (selectedJob.hasPdf && selectedJob.hasVectorPdf !== false && !selectedJob.hasRasterImage) {
                              try {
                                setLoading(true);
                                const r = await api.reprocessCadAiJob(selectedJob.id);
                                if (r.job) {
                                  setSelectedJob(r.job);
                                  await loadJobs(true);
                                  if (r.job.hasRasterImage && (!r.job.entities || r.job.entities.length === 0)) {
                                    await runOcrAndVectorizeOnJob(r.job);
                                  } else {
                                    showFeedback?.('success', 'อัปเดตดึงตัวหนังสือและเส้นครบชุดเรียบร้อย!');
                                  }
                                }
                              } catch (err) {
                                showFeedback?.('error', 'ประมวลผลใหม่ไม่สำเร็จ: ' + err.message);
                              } finally {
                                setLoading(false);
                              }
                            } else {
                              await runOcrAndVectorizeOnJob(selectedJob);
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black disabled:opacity-50"
                        >
                          🔤 อ่านตัวหนังสือ (OCR ไทย/อังกฤษ) + แกะเส้น
                        </button>
                        <button
                          type="button"
                          disabled={analyzing || loading}
                          onClick={() => {
                            const nextRot = ((Number(selectedJob.imageRotation) || 0) + 90) % 360;
                            runOcrAndVectorizeOnJob(selectedJob, nextRot);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                          title="หมุนภาพ 90 องศาแล้วอ่าน OCR + แกะเส้นใหม่"
                        >
                          <RotateCw className="w-3 h-3" /> หมุน 90°
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center gap-1.5">
              {selectedJob?.hasPdf && (
                <div className="flex rounded-lg bg-slate-900 border border-slate-700 p-0.5 mr-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('cad')}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                      viewMode === 'cad' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    เส้น CAD
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('pdf')}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                      viewMode === 'pdf' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    PDF ต้นฉบับ
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(8, Number((z + 0.35).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="ขยาย (Zoom In — หรือเลื่อนลูกกลิ้งเมาส์บนแบบ)"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(0.4, Number((z - 0.35).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="ย่อ (Zoom Out)"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="พอดีจอ (Zoom Extents)"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Live 15s</span>
              </label>
            </div>
          </div>

          {/* 2D CAD Canvas OR Original PDF Preview */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0b1120]">
            {viewMode === 'pdf' && selectedJob?.hasPdf ? (
              <iframe
                src={api.getCadAiPdfUrl(selectedJob.id)}
                title={selectedJob.title}
                className="w-full h-[360px] sm:h-[460px] bg-white block"
              />
            ) : (
              <canvas
                ref={canvasRef}
                width={1280}
                height={780}
                onMouseDown={(e) => {
                  dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
                }}
                onMouseMove={(e) => {
                  if (!dragRef.current) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const sx = 1280 / Math.max(1, rect.width);
                  const sy = 780 / Math.max(1, rect.height);
                  setPan({
                    x: dragRef.current.px + (e.clientX - dragRef.current.x) * sx,
                    y: dragRef.current.py + (e.clientY - dragRef.current.y) * sy
                  });
                }}
                onMouseUp={() => { dragRef.current = null; }}
                onMouseLeave={() => { dragRef.current = null; }}
                onWheel={(e) => {
                  e.preventDefault();
                  const factor = e.deltaY < 0 ? 1.18 : 0.85;
                  setZoom(z => Math.max(0.4, Math.min(8, Number((z * factor).toFixed(2)))));
                }}
                className="w-full h-[360px] sm:h-[460px] object-contain block cursor-grab active:cursor-grabbing"
                title="ลากเพื่อเลื่อนแบบ (Pan) • หมุนลูกกลิ้งเมาส์เพื่อซูมเข้า-ออก"
              />
            )}
            {selectedJob?.sourcePreview && (
              <div className="absolute bottom-2.5 left-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 flex items-center gap-2 text-[11px] text-slate-200 backdrop-blur">
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>ความชัดภาพต้นฉบับ:</span>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={underlayOpacity}
                  onChange={(e) => setUnderlayOpacity(parseFloat(e.target.value))}
                  className="w-20 accent-emerald-500"
                />
              </div>
            )}
          </div>

          {/* Layer Toggle Strip */}
          {activeLayers.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 flex items-center gap-1 mr-1">
                <Layers className="w-3.5 h-3.5" /> เลเยอร์:
              </span>
              {activeLayers.map(lyr => {
                const isHidden = Boolean(hiddenLayers[lyr]);
                const color = getLayerColor(lyr, selectedJob?.layers);
                return (
                  <button
                    key={lyr}
                    type="button"
                    onClick={() => setHiddenLayers(prev => ({ ...prev, [lyr]: !prev[lyr] }))}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold flex items-center gap-1.5 border transition-all ${
                      isHidden
                        ? 'bg-slate-900 text-slate-600 border-slate-800 line-through'
                        : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: isHidden ? '#334155' : color }} />
                    <span>{lyr}</span>
                    {isHidden ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5 opacity-60" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Action Bar: Live Push to AutoCAD + Export DXF/LSP/SCR */}
          {selectedJob && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => handlePushLive(selectedJob)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
              >
                <Radio className="w-4 h-4 animate-pulse" />
                ส่งวาดสดเข้า AutoCAD 2022 (Live)
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={dxfVersion}
                  onChange={(e) => setDxfVersion(e.target.value)}
                  title="เลือกเวอร์ชัน AutoCAD สำหรับไฟล์ .DXF"
                  className="px-2 py-2 rounded-xl bg-slate-800 text-slate-100 text-[11px] font-bold border border-slate-700"
                >
                  <option value="2007">CAD 2007</option>
                  <option value="2010">CAD 2010</option>
                  <option value="2013">CAD 2013</option>
                  <option value="2018">CAD 2018–22</option>
                  <option value="R12">R12 สากล</option>
                </select>
                <a
                  href={api.getCadAiDxfUrl(selectedJob.id, dxfVersion)}
                  download={`cad_${selectedJob.id}_${dxfVersion}.dxf`}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> .DXF
                </a>
                <a
                  href={api.getCadAiLspUrl(selectedJob.id)}
                  download={`cad_${selectedJob.id}.lsp`}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> .LSP
                </a>
                <a
                  href={api.getCadAiScrUrl(selectedJob.id)}
                  download={`cad_${selectedJob.id}.scr`}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 border border-slate-700"
                >
                  <Download className="w-3.5 h-3.5" /> .SCR
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Grid: Queue History + Live AutoCAD Commands Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Queue History */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-500" />
              คิวงานและประวัติการเขียนแบบ CAD ({jobs.length} รายการ)
            </h4>
            <button
              type="button"
              onClick={() => loadJobs(false)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              รีเฟรช
            </button>
          </div>

          {jobs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
              ยังไม่มีงาน CAD ในระบบ — ลองกดปุ่มเทมเพลตด้านบน หรืออัปโหลดไฟล์ PDF/รูปภาพเพื่อเริ่มเขียนแบบสด!
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {jobs.map((job) => {
                const isSelected = selectedJob?.id === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => { setSelectedJob(job); setZoom(1); setPan({ x: 0, y: 0 }); }}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/70 hover:border-emerald-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{job.title}</span>
                        {job.status === 'drawn' ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> วาดเข้า CAD แล้ว
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" /> รอวาดสด (Queued)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {job.summary || `${job.entities?.length || 0} เส้น`} • Scale {job.scale || '1:50'} • {job.engine}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handlePushLive(job); }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                        title="ส่งวาดสดเข้า AutoCAD"
                      >
                        <Send className="w-3 h-3" /> วาดสด
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteJob(job.id, e)}
                        className="p-1.5 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-500"
                        title="ลบแบบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AutoCAD 2022 Live Control Guide */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Play className="w-4 h-4 text-rose-500" />
            วิธีเชื่อมต่อเขียนสดเข้า AutoCAD 2022 (3 ขั้นตอน)
          </h4>

          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70">
              <div className="font-bold text-slate-900 dark:text-white mb-1">1. โหลดปลั๊กอิน v7.5 เข้า AutoCAD ครั้งเดียว</div>
              <p className="text-[11px]">
                กดปุ่มสีแดง <b>"โหลดปลั๊กอิน AutoCAD v7.5 (.lsp)"</b> ด้านบน แล้วใน AutoCAD พิมพ์ <code className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono font-bold">APPLOAD</code> เลือกไฟล์ <code className="font-mono">rebar_sync.lsp</code> กด Load
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">2. คำสั่ง AI_DRAW (วาดสดทันที 1 คลิก)</span>
                <button
                  type="button"
                  onClick={() => { navigator.clipboard?.writeText('AI_DRAW'); showFeedback?.('success', 'คัดลอกคำสั่ง AI_DRAW แล้ว'); }}
                  className="text-[10px] px-2 py-0.5 rounded bg-emerald-600 text-white font-bold flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> คัดลอก
                </button>
              </div>
              <p className="text-[11px]">
                พิมพ์ <code className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 font-mono font-bold text-emerald-800 dark:text-emerald-200">AI_DRAW</code> ใน AutoCAD แล้วคลิกจุดวาง ระบบจะดึงแบบล่าสุดจากเว็บมาวาดเส้น แยกเลเยอร์ และบอกขนาดให้สดๆ ทันที!
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-amber-800 dark:text-amber-300">3. คำสั่ง AI_LIVE (โหมดรอรับคำสั่งวาดสดอัตโนมัติ)</span>
                <button
                  type="button"
                  onClick={() => { navigator.clipboard?.writeText('AI_LIVE'); showFeedback?.('success', 'คัดลอกคำสั่ง AI_LIVE แล้ว'); }}
                  className="text-[10px] px-2 py-0.5 rounded bg-amber-600 text-white font-bold flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> คัดลอก
                </button>
              </div>
              <p className="text-[11px]">
                พิมพ์ <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900 font-mono font-bold text-amber-800 dark:text-amber-200">AI_LIVE</code> เปิดค้างไว้ใน AutoCAD ทุกครั้งที่คุณกด <b>"ส่งวาดสด"</b> บนเว็บ หรือส่ง PDF/รูปให้ AI ในแชท AutoCAD จะเริ่มวาดสดให้อัตโนมัติทันที! (กด ESC เมื่อต้องการหยุด)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
