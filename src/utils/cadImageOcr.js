// Client-side Blueprint Line Vectorizer + Built-in Free Thai & English OCR (Tesseract.js)
// Handles both uploaded PNG/JPG images AND scanned raster PDFs (auto-rotating /Rotate 90/180/270 upright!)

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error('ไม่สามารถโหลดภาพต้นฉบับเพื่อประมวลผล: ' + (err?.message || 'load error')));
    img.src = url;
  });
}

function renderRotatedCanvas(img, rotationDeg = 0, maxWidth = 1400) {
  const rot = ((Number(rotationDeg) % 360) + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const rawW = swap ? srcH : srcW;
  const rawH = swap ? srcW : srcH;

  const scaleRatio = Math.min(maxWidth / Math.max(rawW, 1), 1);
  const w = Math.max(80, Math.round(rawW * scaleRatio));
  const h = Math.max(80, Math.round(rawH * scaleRatio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (rot === 90) {
    ctx.translate(w, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, 0, 0, h, w);
  } else if (rot === 180) {
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
    ctx.drawImage(img, 0, 0, w, h);
  } else if (rot === 270) {
    ctx.translate(0, h);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, 0, 0, h, w);
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }
  ctx.restore();

  return canvas;
}

// Merge adjacent parallel line segments (removes thick fuzzy 2-4px bands from scans!)
function mergeHorizontalRuns(runs, yTol = 3, xGap = 6) {
  if (!runs.length) return [];
  runs.sort((a, b) => a.y - b.y || a.x1 - b.x1);
  const clusters = [];
  for (const r of runs) {
    let merged = false;
    for (let k = clusters.length - 1; k >= 0; k--) {
      const c = clusters[k];
      if (Math.abs(r.y - c.yAvg) > yTol) {
        if (r.y - c.yMax > yTol + 2) break;
        continue;
      }
      if (r.x1 <= c.x2 + xGap && r.x2 >= c.x1 - xGap) {
        c.x1 = Math.min(c.x1, r.x1);
        c.x2 = Math.max(c.x2, r.x2);
        c.ySum += r.y;
        c.count += 1;
        c.yAvg = c.ySum / c.count;
        c.yMax = Math.max(c.yMax, r.y);
        merged = true;
        break;
      }
    }
    if (!merged) {
      clusters.push({ x1: r.x1, x2: r.x2, ySum: r.y, count: 1, yAvg: r.y, yMax: r.y });
    }
  }
  return clusters.map(c => ({ x1: c.x1, x2: c.x2, y: c.yAvg }));
}

function mergeVerticalRuns(runs, xTol = 3, yGap = 6) {
  if (!runs.length) return [];
  runs.sort((a, b) => a.x - b.x || a.y1 - b.y1);
  const clusters = [];
  for (const r of runs) {
    let merged = false;
    for (let k = clusters.length - 1; k >= 0; k--) {
      const c = clusters[k];
      if (Math.abs(r.x - c.xAvg) > xTol) {
        if (r.x - c.xMax > xTol + 2) break;
        continue;
      }
      if (r.y1 <= c.y2 + yGap && r.y2 >= c.y1 - yGap) {
        c.y1 = Math.min(c.y1, r.y1);
        c.y2 = Math.max(c.y2, r.y2);
        c.xSum += r.x;
        c.count += 1;
        c.xAvg = c.xSum / c.count;
        c.xMax = Math.max(c.xMax, r.x);
        merged = true;
        break;
      }
    }
    if (!merged) {
      clusters.push({ y1: r.y1, y2: r.y2, xSum: r.x, count: 1, xAvg: r.x, xMax: r.x });
    }
  }
  return clusters.map(c => ({ y1: c.y1, y2: c.y2, x: c.xAvg }));
}

// Extract clean structural/table/border CAD lines from an upright blueprint canvas
function extractCleanBlueprintLines(canvas, scaleStr = '1:100') {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { data } = ctx.getImageData(0, 0, w, h);

  // Build binary black-ink map (filters out light shadows & blue wet-ink stamps!)
  const ink = new Uint8Array(w * h);
  let lumSum = 0;
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
  }
  const meanLum = lumSum / (w * h);
  const isDarkBg = meanLum < 95;
  const thresh = isDarkBg ? Math.min(200, meanLum + 55) : Math.max(80, meanLum - 52);

  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Skip blue wet-ink stamps & signatures on white paper scans
    const isBlueStamp = !isDarkBg && (b - r > 32) && (b > 95);
    if (isBlueStamp) continue;
    if (isDarkBg ? lum > thresh : lum < thresh) {
      ink[i] = 1;
    }
  }

  // Minimum solid run length to distinguish real CAD lines/tables/walls from letter strokes
  const minRunH = Math.max(22, Math.round(w * 0.02));
  const minRunV = Math.max(22, Math.round(h * 0.02));
  const hRuns = [];
  const vRuns = [];

  // Horizontal scan (allow 1-2px scan gaps)
  for (let y = 2; y < h - 2; y++) {
    let start = -1;
    let gap = 0;
    for (let x = 2; x < w - 2; x++) {
      if (ink[y * w + x]) {
        if (start === -1) start = x;
        gap = 0;
      } else if (start !== -1) {
        gap++;
        if (gap > 2) {
          const endX = x - gap;
          if (endX - start >= minRunH) hRuns.push({ y, x1: start, x2: endX });
          start = -1;
          gap = 0;
        }
      }
    }
    if (start !== -1) {
      const endX = w - 2 - gap;
      if (endX - start >= minRunH) hRuns.push({ y, x1: start, x2: endX });
    }
  }

  // Vertical scan
  for (let x = 2; x < w - 2; x++) {
    let start = -1;
    let gap = 0;
    for (let y = 2; y < h - 2; y++) {
      if (ink[y * w + x]) {
        if (start === -1) start = y;
        gap = 0;
      } else if (start !== -1) {
        gap++;
        if (gap > 2) {
          const endY = y - gap;
          if (endY - start >= minRunV) vRuns.push({ x, y1: start, y2: endY });
          start = -1;
          gap = 0;
        }
      }
    }
    if (start !== -1) {
      const endY = h - 2 - gap;
      if (endY - start >= minRunV) vRuns.push({ x, y1: start, y2: endY });
    }
  }

  const mergedH = mergeHorizontalRuns(hRuns, 3, 6);
  const mergedV = mergeVerticalRuns(vRuns, 3, 6);

  const scaleNum = parseInt(String(scaleStr).split(':')[1], 10) || 100;
  const targetW = scaleNum * 120; // e.g., 1:100 -> 12,000 mm, 1:50 -> 6,000 mm
  const pxToMm = targetW / w;

  const lines = [];
  for (const seg of mergedH) {
    const lenPx = seg.x2 - seg.x1;
    const layer = lenPx > w * 0.25 ? 'S-CONC' : 'A-WALL';
    lines.push({
      type: 'LINE',
      layer,
      x1: Number((seg.x1 * pxToMm).toFixed(1)),
      y1: Number(((h - seg.y) * pxToMm).toFixed(1)),
      x2: Number((seg.x2 * pxToMm).toFixed(1)),
      y2: Number(((h - seg.y) * pxToMm).toFixed(1)),
      _len: lenPx
    });
  }
  for (const seg of mergedV) {
    const lenPx = seg.y2 - seg.y1;
    const layer = lenPx > h * 0.25 ? 'S-CONC' : 'A-WALL';
    lines.push({
      type: 'LINE',
      layer,
      x1: Number((seg.x * pxToMm).toFixed(1)),
      y1: Number(((h - seg.y1) * pxToMm).toFixed(1)),
      x2: Number((seg.x * pxToMm).toFixed(1)),
      y2: Number(((h - seg.y2) * pxToMm).toFixed(1)),
      _len: lenPx
    });
  }

  lines.sort((a, b) => b._len - a._len);
  return {
    lines: lines.slice(0, 2200).map(({ _len, ...clean }) => clean),
    pxToMm,
    widthPx: w,
    heightPx: h,
    targetW
  };
}

// Enhance contrast & remove blue wet-ink stamps for cleaner Thai+English OCR
function makeOcrPreprocessedCanvas(img, rotationDeg = 0, maxWidth = 2200) {
  const canvas = renderRotatedCanvas(img, rotationDeg, maxWidth);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    // Turn blue stamps white so they don't pollute OCR text
    if ((b - r > 35) && b > 95) {
      d[i] = d[i + 1] = d[i + 2] = 255;
      continue;
    }
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Gentle contrast stretch keeping Thai vowel marks intact
    const boosted = lum < 165 ? Math.max(0, Math.round((lum - 30) * 1.15)) : 255;
    d[i] = d[i + 1] = d[i + 2] = boosted;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

// Main entry: Rotate upright + Extract Clean CAD Lines + Run Built-in Free Thai/English OCR
export async function analyzeImageToCadWithOcr({
  imageUrl,
  rotationDeg = 0,
  scale = '1:100',
  enableOcr = true,
  onProgress
}) {
  onProgress?.('กำลังโหลดและจัดแนวภาพต้นฉบับ...', 5);
  const img = await loadImage(imageUrl);

  // 1. Line extraction on 1300px upright canvas
  onProgress?.('กำลังแกะเส้นโครงสร้าง / ตาราง / กรอบแบบ CAD...', 15);
  const lineCanvas = renderRotatedCanvas(img, rotationDeg, 1300);
  const { lines, targetW } = extractCleanBlueprintLines(lineCanvas, scale);

  // Compact upright preview thumbnail for CAD underlay slider
  const thumbCanvas = renderRotatedCanvas(img, rotationDeg, 900);
  const previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

  let textEntities = [];
  if (enableOcr) {
    onProgress?.('กำลังโหลดตัวอ่านภาษาไทย + อังกฤษ (OCR)...', 25);
    const ocrCanvas = makeOcrPreprocessedCanvas(img, rotationDeg, 2200);
    const ocrW = ocrCanvas.width;
    const ocrH = ocrCanvas.height;
    const ocrPxToMm = targetW / ocrW;

    const Tesseract = await import('tesseract.js');
    const createWorker = Tesseract.createWorker || Tesseract.default?.createWorker;
    const worker = await createWorker(['tha', 'eng'], 1, {
      logger: (m) => {
        if (m.status === 'loading language traineddata') {
          onProgress?.(`กำลังโหลดพจนานุกรมภาษาไทย/อังกฤษ... ${Math.round((m.progress || 0) * 100)}%`, 30 + Math.round((m.progress || 0) * 20));
        } else if (m.status === 'recognizing text') {
          onProgress?.(`กำลังอ่านตัวหนังสือไทย/อังกฤษจากแบบ... ${Math.round((m.progress || 0) * 100)}%`, 50 + Math.round((m.progress || 0) * 45));
        }
      }
    });

    try {
      await worker.setParameters({
        tessedit_pageseg_mode: '3',
        preserve_interword_spaces: '1'
      });
      const result = await worker.recognize(ocrCanvas, {}, { text: true, blocks: true });
      const blocks = result?.data?.blocks || [];

      for (const blk of blocks) {
        for (const para of blk.paragraphs || []) {
          for (const line of para.lines || []) {
            const rawTxt = String(line.text || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
            if (!rawTxt || rawTxt.length < 1) continue;
            // Filter low-confidence noise or lone punctuation symbols
            if ((line.confidence || 0) < 35) continue;
            if (/^[\|\-_.,:;'"`~\\\/=+\s]+$/.test(rawTxt)) continue;
            const bbox = line.bbox;
            if (!bbox) continue;

            const hPx = Math.max(8, bbox.y1 - bbox.y0);
            const cadX = Number((bbox.x0 * ocrPxToMm).toFixed(1));
            const cadY = Number(((ocrH - bbox.y1) * ocrPxToMm).toFixed(1));
            const cadH = Number(Math.max(40, Math.min(800, hPx * 0.68 * ocrPxToMm)).toFixed(1));

            textEntities.push({
              type: 'TEXT',
              layer: 'A-TEXT',
              x: cadX,
              y: cadY,
              height: cadH,
              rotation: 0,
              text: rawTxt.slice(0, 120)
            });
          }
        }
      }
    } finally {
      await worker.terminate();
    }
  }

  onProgress?.('เสร็จสิ้น!', 100);
  return {
    entities: [...lines, ...textEntities],
    lineCount: lines.length,
    textCount: textEntities.length,
    previewDataUrl
  };
}
