import zlib from 'zlib';

export const DEFAULT_CAD_LAYERS = [
  { name: 'A-GRID', color: 8, linetype: 'CENTER' },
  { name: 'S-CONC', color: 7, linetype: 'CONTINUOUS' },
  { name: 'S-COL', color: 5, linetype: 'CONTINUOUS' },
  { name: 'S-BEAM', color: 6, linetype: 'CONTINUOUS' },
  { name: 'S-REBAR', color: 1, linetype: 'CONTINUOUS' },
  { name: 'A-WALL', color: 3, linetype: 'CONTINUOUS' },
  { name: 'A-DOOR', color: 4, linetype: 'CONTINUOUS' },
  { name: 'A-DIM', color: 2, linetype: 'CONTINUOUS' },
  { name: 'A-TEXT', color: 4, linetype: 'CONTINUOUS' },
  { name: 'PDF-TRACE', color: 30, linetype: 'CONTINUOUS' }
];

// =========================================================================
// 1. Native Vector PDF Extractor (Zero API Key Required)
// =========================================================================
export function extractVectorsFromPdfBase64(base64Str, scaleRatio = 100) {
  try {
    const cleanB64 = String(base64Str || '').replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(cleanB64, 'base64');
    const rawLatin = buf.toString('latin1');

    // Collect all content stream texts (uncompressed + FlateDecode)
    const streams = [];
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    while ((match = streamRegex.exec(rawLatin)) !== null) {
      const streamBytes = Buffer.from(match[1], 'latin1');
      let decoded = null;
      try {
        decoded = zlib.inflateSync(streamBytes).toString('latin1');
      } catch {
        try {
          decoded = zlib.inflateRawSync(streamBytes).toString('latin1');
        } catch {
          // Could already be uncompressed PDF operators
          if (/[0-9.\-]+\s+[0-9.\-]+\s+[ml]\b/.test(match[1])) {
            decoded = match[1];
          }
        }
      }
      if (decoded && (decoded.includes(' l') || decoded.includes(' re') || decoded.includes(' m'))) {
        streams.push(decoded);
      }
    }

    const ptToMm = 0.3527778 * (Number(scaleRatio) || 100);
    const rawEntities = [];

    for (const content of streams) {
      // Tokenize PDF path commands
      const lines = content.replace(/\r/g, '\n').split('\n');
      let curX = 0;
      let curY = 0;
      let startX = 0;
      let startY = 0;

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        // Rectangle: x y w h re
        const reMatch = trimmed.match(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+re\b/);
        if (reMatch) {
          const x = parseFloat(reMatch[1]) * ptToMm;
          const y = parseFloat(reMatch[2]) * ptToMm;
          const w = parseFloat(reMatch[3]) * ptToMm;
          const h = parseFloat(reMatch[4]) * ptToMm;
          if (Math.abs(w) > 1 && Math.abs(h) > 1) {
            rawEntities.push({
              type: 'RECT',
              layer: 'PDF-TRACE',
              x: Number(x.toFixed(1)),
              y: Number(y.toFixed(1)),
              w: Number(w.toFixed(1)),
              h: Number(h.toFixed(1))
            });
          }
          continue;
        }

        // MoveTo: x y m
        const mMatch = trimmed.match(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+m\b/);
        if (mMatch) {
          curX = parseFloat(mMatch[1]) * ptToMm;
          curY = parseFloat(mMatch[2]) * ptToMm;
          startX = curX;
          startY = curY;
          continue;
        }

        // LineTo: x y l
        const lMatch = trimmed.match(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+l\b/);
        if (lMatch) {
          const nx = parseFloat(lMatch[1]) * ptToMm;
          const ny = parseFloat(lMatch[2]) * ptToMm;
          const len = Math.hypot(nx - curX, ny - curY);
          if (len > 2) {
            rawEntities.push({
              type: 'LINE',
              layer: 'PDF-TRACE',
              x1: Number(curX.toFixed(1)),
              y1: Number(curY.toFixed(1)),
              x2: Number(nx.toFixed(1)),
              y2: Number(ny.toFixed(1))
            });
          }
          curX = nx;
          curY = ny;
          continue;
        }

        // ClosePath: h
        if (trimmed === 'h' || trimmed.endsWith(' h')) {
          const len = Math.hypot(startX - curX, startY - curY);
          if (len > 2) {
            rawEntities.push({
              type: 'LINE',
              layer: 'PDF-TRACE',
              x1: Number(curX.toFixed(1)),
              y1: Number(curY.toFixed(1)),
              x2: Number(startX.toFixed(1)),
              y2: Number(startY.toFixed(1))
            });
          }
          curX = startX;
          curY = startY;
        }
      }
    }

    if (rawEntities.length === 0) {
      return { success: false, entities: [], message: 'PDF นี้เป็นไฟล์ภาพสแกน (ไม่มีเส้นเวกเตอร์โดยตรง)' };
    }

    // Normalize origin to (0,0) and cap at 2000 entities
    let minX = Infinity;
    let minY = Infinity;
    for (const e of rawEntities) {
      if (e.type === 'LINE') {
        minX = Math.min(minX, e.x1, e.x2);
        minY = Math.min(minY, e.y1, e.y2);
      } else if (e.type === 'RECT') {
        minX = Math.min(minX, e.x, e.x + e.w);
        minY = Math.min(minY, e.y, e.y + e.h);
      }
    }

    const normalized = rawEntities.slice(0, 2000).map(e => {
      if (e.type === 'LINE') {
        return {
          ...e,
          x1: Number((e.x1 - minX).toFixed(1)),
          y1: Number((e.y1 - minY).toFixed(1)),
          x2: Number((e.x2 - minX).toFixed(1)),
          y2: Number((e.y2 - minY).toFixed(1))
        };
      }
      if (e.type === 'RECT') {
        return {
          ...e,
          x: Number((e.x - minX).toFixed(1)),
          y: Number((e.y - minY).toFixed(1))
        };
      }
      return e;
    });

    return {
      success: true,
      entities: normalized,
      message: `แปลงเส้นเวกเตอร์จาก PDF สำเร็จทั้งหมด ${normalized.length} เส้น`
    };
  } catch (err) {
    return { success: false, entities: [], message: 'ไม่สามารถแกะเวกเตอร์ PDF: ' + err.message };
  }
}

// =========================================================================
// 2. Gemini Vision AI Blueprint Analyzer (PDF / Image -> CAD Entities)
// =========================================================================
export async function analyzeWithGeminiVision({
  base64Data,
  mimeType,
  prompt = '',
  drawingType = 'auto',
  scale = '1:50',
  apiKey
}) {
  const key = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!key) {
    return { success: false, error: 'NO_API_KEY' };
  }

  const cleanB64 = String(base64Data || '').replace(/^data:[^;]+;base64,/, '');
  const systemInstruction = `You are a Senior Structural & Architectural AutoCAD Drafter in Thailand.
Analyze the provided PDF/image blueprint and/or text instructions and convert it into accurate 2D AutoCAD CAD geometry in MILLIMETERS (mm), with origin near (0,0).
Return ONLY valid JSON (no markdown fences, no commentary) matching this exact schema:
{
  "title": "ชื่อแบบภาษาไทยที่ชัดเจน",
  "summary": "คำอธิบายสั้นๆ ของสิ่งที่เขียน เช่น ขนาด มิติ ชั้นเลเยอร์ เหล็กเสริม",
  "scale": "${scale}",
  "units": "mm",
  "layers": [
    { "name": "A-GRID", "color": 8, "linetype": "CENTER" },
    { "name": "S-CONC", "color": 7, "linetype": "CONTINUOUS" },
    { "name": "S-COL", "color": 5, "linetype": "CONTINUOUS" },
    { "name": "S-BEAM", "color": 6, "linetype": "CONTINUOUS" },
    { "name": "S-REBAR", "color": 1, "linetype": "CONTINUOUS" },
    { "name": "A-WALL", "color": 3, "linetype": "CONTINUOUS" },
    { "name": "A-DOOR", "color": 4, "linetype": "CONTINUOUS" },
    { "name": "A-DIM", "color": 2, "linetype": "CONTINUOUS" },
    { "name": "A-TEXT", "color": 4, "linetype": "CONTINUOUS" }
  ],
  "entities": [
    { "type": "LINE", "layer": "A-GRID", "x1": 0, "y1": 0, "x2": 4000, "y2": 0 },
    { "type": "RECT", "layer": "S-CONC", "x": 0, "y": 0, "w": 1200, "h": 1200 },
    { "type": "CIRCLE", "layer": "S-REBAR", "cx": 150, "cy": 150, "r": 12 },
    { "type": "POLYLINE", "layer": "A-WALL", "points": [[0,0],[4000,0],[4000,3000]], "closed": true },
    { "type": "TEXT", "layer": "A-TEXT", "x": 600, "y": -250, "height": 120, "text": "F1 (1.20x1.20m)" },
    { "type": "DIM", "layer": "A-DIM", "x1": 0, "y1": 0, "x2": 1200, "y2": 0, "offset": -300, "text": "1.20" }
  ]
}
Rules:
- Use accurate real-world engineering dimensions in mm (e.g. 1.20m = 1200, 4.00m = 4000, wall thickness = 100 or 150, column = 200x200 or 250x250).
- Include gridlines + grid bubbles (CIRCLE + TEXT), structural outlines, walls/columns/footings, rebar lines/dots where relevant, dimensions (DIM), and clear labels (TEXT).
- Keep total entities between 20 and 250 for clean, crisp, editable AutoCAD drawings.
- Every number must be a valid finite JSON number.`;

  const parts = [];
  if (cleanB64 && mimeType) {
    parts.push({
      inlineData: {
        mimeType,
        data: cleanB64
      }
    });
  }
  parts.push({
    text: `Drawing category: ${drawingType}\nRequested Scale: ${scale}\nUser instructions: ${prompt || 'ถอดแบบและเขียนเส้น CAD 2D ให้ครบถ้วนพร้อมเลเยอร์และเส้นบอกขนาดตามแบบที่แนบมา'}`
  });

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = '';

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!resp.ok) {
        const errTxt = await resp.text();
        lastError = `Gemini (${model}) HTTP ${resp.status}: ${errTxt.slice(0, 200)}`;
        continue;
      }

      const data = await resp.json();
      const textOut = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = textOut.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && Array.isArray(parsed.entities) && parsed.entities.length > 0) {
        return {
          success: true,
          model,
          data: sanitizeCadDrawing(parsed, scale)
        };
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  return { success: false, error: lastError || 'Gemini Vision failed to parse response' };
}

// =========================================================================
// 3. Smart Parametric Structural & Architectural CAD Generator
//    (Parses Thai/English prompt dimensions so it works even offline/no API key)
// =========================================================================
export function generateParametricCad({ drawingType = 'footing_detail', prompt = '', title = '', scale = '1:50' }) {
  const txt = String(prompt || '').toLowerCase();
  const entities = [];

  const addGridBubble = (cx, cy, label, r = 220) => {
    entities.push({ type: 'CIRCLE', layer: 'A-GRID', cx, cy, r });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: cx - r * 0.35, y: cy - r * 0.35, height: r * 0.75, text: label });
  };

  // Detect drawing mode from prompt if auto
  let mode = drawingType;
  if (mode === 'auto' || mode === 'custom') {
    if (/ฐานราก|footing|f1|f2|ตอม่อ/.test(txt)) mode = 'footing_detail';
    else if (/คาน|beam|b1|b2/.test(txt)) mode = 'column_beam';
    else if (/เสา|column|c1|c2/.test(txt)) mode = 'column_beam';
    else if (/แปลน|บ้าน|ห้อง|ผัง|plan|grid/.test(txt)) mode = 'arch_plan';
    else mode = 'footing_detail';
  }

  if (mode === 'footing_detail') {
    // Parse dimensions e.g. "1.2x1.2" or "1.50 x 1.50"
    const dimMatch = txt.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/);
    let W = 1200;
    let L = 1200;
    if (dimMatch) {
      const v1 = parseFloat(dimMatch[1]);
      const v2 = parseFloat(dimMatch[2]);
      W = v1 < 20 ? Math.round(v1 * 1000) : Math.round(v1);
      L = v2 < 20 ? Math.round(v2 * 1000) : Math.round(v2);
    }
    const thickMatch = txt.match(/หนา\s*(\d+(?:\.\d+)?)/);
    let T = 350;
    if (thickMatch) {
      const tv = parseFloat(thickMatch[1]);
      T = tv < 5 ? Math.round(tv * 1000) : Math.round(tv);
    }
    const colW = Math.min(Math.round(W * 0.22), 300);
    const colH = Math.min(Math.round(L * 0.22), 300);
    const cover = 75;
    const spacing = 150;

    // --- PLAN VIEW (Left) ---
    entities.push({ type: 'RECT', layer: 'S-CONC', x: 0, y: 0, w: W, h: L });
    // Centerlines
    entities.push({ type: 'LINE', layer: 'A-GRID', x1: -350, y1: L / 2, x2: W + 350, y2: L / 2 });
    entities.push({ type: 'LINE', layer: 'A-GRID', x1: W / 2, y1: -350, x2: W / 2, y2: L + 350 });
    addGridBubble(-480, L / 2, '1', 120);
    addGridBubble(W / 2, L + 480, 'A', 120);

    // Rebar mesh in plan
    for (let x = cover; x <= W - cover + 1; x += spacing) {
      entities.push({ type: 'LINE', layer: 'S-REBAR', x1: x, y1: cover, x2: x, y2: L - cover });
    }
    for (let y = cover; y <= L - cover + 1; y += spacing) {
      entities.push({ type: 'LINE', layer: 'S-REBAR', x1: cover, y1: y, x2: W - cover, y2: y });
    }

    // Column pedastal in center
    const cx0 = (W - colW) / 2;
    const cy0 = (L - colH) / 2;
    entities.push({ type: 'RECT', layer: 'S-COL', x: cx0, y: cy0, w: colW, h: colH });
    // 4 Corner column rebars
    const rOff = 35;
    [
      [cx0 + rOff, cy0 + rOff],
      [cx0 + colW - rOff, cy0 + rOff],
      [cx0 + colW - rOff, cy0 + colH - rOff],
      [cx0 + rOff, cy0 + colH - rOff]
    ].forEach(([rx, ry]) => {
      entities.push({ type: 'CIRCLE', layer: 'S-REBAR', cx: rx, cy: ry, r: 12 });
    });

    // Dimensions Plan
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: 0, y1: 0, x2: W, y2: 0, offset: -250, text: `${(W / 1000).toFixed(2)} m` });
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: W, y1: 0, x2: W, y2: L, offset: 250, text: `${(L / 1000).toFixed(2)} m` });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: W * 0.15, y: -520, height: 110, text: `PLAN: F1 (${(W / 1000).toFixed(2)}x${(L / 1000).toFixed(2)}m)` });

    // --- SECTION VIEW (Right) ---
    const sx = W + 1100;
    const leanT = 50;
    const sandT = 100;
    const colPedH = 850;
    // Sand & Lean concrete
    entities.push({ type: 'RECT', layer: 'A-GRID', x: sx - 100, y: -(leanT + sandT), w: W + 200, h: sandT });
    entities.push({ type: 'RECT', layer: 'A-GRID', x: sx - 50, y: -leanT, w: W + 100, h: leanT });
    // Footing body
    entities.push({ type: 'RECT', layer: 'S-CONC', x: sx, y: 0, w: W, h: T });
    // Column stem
    entities.push({ type: 'RECT', layer: 'S-COL', x: sx + (W - colW) / 2, y: T, w: colW, h: colPedH });
    // Bottom main rebar with hooks
    entities.push({
      type: 'POLYLINE',
      layer: 'S-REBAR',
      points: [
        [sx + cover, T - cover],
        [sx + cover, cover],
        [sx + W - cover, cover],
        [sx + W - cover, T - cover]
      ],
      closed: false
    });
    // Cross rebar dots
    for (let x = sx + cover + 40; x <= sx + W - cover - 30; x += spacing) {
      entities.push({ type: 'CIRCLE', layer: 'S-REBAR', cx: x, cy: cover + 22, r: 10 });
    }
    // Column vertical dowels with 90-deg bend into footing
    entities.push({
      type: 'POLYLINE',
      layer: 'S-REBAR',
      points: [
        [sx + (W - colW) / 2 + 35, T + colPedH + 150],
        [sx + (W - colW) / 2 + 35, cover + 45],
        [sx + (W - colW) / 2 - 200, cover + 45]
      ],
      closed: false
    });
    entities.push({
      type: 'POLYLINE',
      layer: 'S-REBAR',
      points: [
        [sx + (W + colW) / 2 - 35, T + colPedH + 150],
        [sx + (W + colW) / 2 - 35, cover + 45],
        [sx + (W + colW) / 2 + 200, cover + 45]
      ],
      closed: false
    });
    // Ties in column stem
    for (let ty = T + 100; ty <= T + colPedH - 50; ty += 150) {
      entities.push({
        type: 'LINE',
        layer: 'S-REBAR',
        x1: sx + (W - colW) / 2 + 25,
        y1: ty,
        x2: sx + (W + colW) / 2 - 25,
        y2: ty
      });
    }

    entities.push({ type: 'DIM', layer: 'A-DIM', x1: sx, y1: 0, x2: sx + W, y2: 0, offset: -300, text: `${(W / 1000).toFixed(2)} m` });
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: sx + W, y1: 0, x2: sx + W, y2: T, offset: 220, text: `${(T / 1000).toFixed(2)} m` });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: sx + W * 0.12, y: -520, height: 110, text: `SECTION A-A (DB16@0.15m)` });

    return sanitizeCadDrawing({
      title: title || `แบบขยายฐานราก F1 (${(W / 1000).toFixed(2)}x${(L / 1000).toFixed(2)} ม. หนา ${(T / 1000).toFixed(2)} ม.)`,
      summary: `แปลน + รูปตัดฐานราก F1 ขนาด ${(W / 1000).toFixed(2)}x${(L / 1000).toFixed(2)} ม. หนา ${(T / 1000).toFixed(2)} ม. ตอม่อ ${(colW / 1000).toFixed(2)}x${(colH / 1000).toFixed(2)} ม. พร้อมเหล็กตะแกรง DB16@0.15 และเส้นบอกขนาดครบเลเยอร์`,
      scale,
      units: 'mm',
      layers: DEFAULT_CAD_LAYERS,
      entities
    }, scale);
  }

  if (mode === 'column_beam') {
    // Beam + Column Section Sheet
    const bw = 250;
    const bh = 500;
    const cw = 300;
    const ch = 300;
    const cov = 30;

    // 1. Beam Section B1
    entities.push({ type: 'RECT', layer: 'S-BEAM', x: 0, y: 0, w: bw, h: bh });
    entities.push({ type: 'RECT', layer: 'S-REBAR', x: cov, y: cov, w: bw - cov * 2, h: bh - cov * 2 });
    // Top 2-DB16, Bottom 3-DB16
    [[cov + 15, bh - cov - 15], [bw - cov - 15, bh - cov - 15],
     [cov + 15, cov + 15], [bw / 2, cov + 15], [bw - cov - 15, cov + 15]].forEach(([rx, ry]) => {
      entities.push({ type: 'CIRCLE', layer: 'S-REBAR', cx: rx, cy: ry, r: 9 });
    });
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: 0, y1: 0, x2: bw, y2: 0, offset: -120, text: '0.25' });
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: bw, y1: 0, x2: bw, y2: bh, offset: 120, text: '0.50' });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: -30, y: -260, height: 45, text: 'BEAM B1 (0.25x0.50)' });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: -30, y: -330, height: 32, text: 'TOP: 2-DB16 | BOT: 3-DB16 | RB6@0.15' });

    // 2. Column Section C1
    const ox = 900;
    entities.push({ type: 'RECT', layer: 'S-COL', x: ox, y: 100, w: cw, h: ch });
    entities.push({ type: 'RECT', layer: 'S-REBAR', x: ox + cov, y: 100 + cov, w: cw - cov * 2, h: ch - cov * 2 });
    [
      [ox + cov + 15, 100 + cov + 15],
      [ox + cw / 2, 100 + cov + 15],
      [ox + cw - cov - 15, 100 + cov + 15],
      [ox + cov + 15, 100 + ch - cov - 15],
      [ox + cw / 2, 100 + ch - cov - 15],
      [ox + cw - cov - 15, 100 + ch - cov - 15]
    ].forEach(([rx, ry]) => {
      entities.push({ type: 'CIRCLE', layer: 'S-REBAR', cx: rx, cy: ry, r: 10 });
    });
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: ox, y1: 100, x2: ox + cw, y2: 100, offset: -120, text: '0.30' });
    entities.push({ type: 'DIM', layer: 'A-DIM', x1: ox + cw, y1: 100, x2: ox + cw, y2: 100 + ch, offset: 120, text: '0.30' });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: ox - 20, y: -160, height: 45, text: 'COLUMN C1 (0.30x0.30)' });
    entities.push({ type: 'TEXT', layer: 'A-TEXT', x: ox - 20, y: -230, height: 32, text: 'MAIN: 6-DB16 | TIE: RB9@0.15' });

    return sanitizeCadDrawing({
      title: title || 'แบบขยายหน้าตัดคาน B1 & เสา C1 พร้อมเหล็กเสริม',
      summary: 'หน้าตัดคาน B1 (0.25x0.50 ม.) และเสา C1 (0.30x0.30 ม.) แยกเลเยอร์คอนกรีต เหล็กเสริม เหล็กปลอก และเส้นบอกขนาดครบชุด',
      scale: scale || '1:20',
      units: 'mm',
      layers: DEFAULT_CAD_LAYERS,
      entities
    }, scale || '1:20');
  }

  // Architectural / Structural Floor Plan (Gridlines + Columns + Beams + Walls + Dimensions)
  const dimMatch = txt.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/);
  let totalW = 8000;
  let totalH = 6000;
  if (dimMatch) {
    const v1 = parseFloat(dimMatch[1]);
    const v2 = parseFloat(dimMatch[2]);
    totalW = v1 < 50 ? Math.round(v1 * 1000) : Math.round(v1);
    totalH = v2 < 50 ? Math.round(v2 * 1000) : Math.round(v2);
  }
  const baysX = totalW >= 10000 ? 3 : 2;
  const baysY = totalH >= 8000 ? 2 : 2;
  const stepX = Math.round(totalW / baysX);
  const stepY = Math.round(totalH / baysY);
  const colSize = 200;
  const wallT = 100;

  // Gridlines X (A, B, C...)
  const letters = ['A', 'B', 'C', 'D', 'E'];
  for (let i = 0; i <= baysX; i++) {
    const gx = i * stepX;
    entities.push({ type: 'LINE', layer: 'A-GRID', x1: gx, y1: -900, x2: gx, y2: totalH + 900 });
    addGridBubble(gx, totalH + 1150, letters[i] || `${i + 1}`, 240);
    if (i < baysX) {
      entities.push({ type: 'DIM', layer: 'A-DIM', x1: gx, y1: totalH, x2: gx + stepX, y2: totalH, offset: 550, text: `${(stepX / 1000).toFixed(2)}` });
    }
  }
  // Gridlines Y (1, 2, 3...)
  for (let j = 0; j <= baysY; j++) {
    const gy = j * stepY;
    entities.push({ type: 'LINE', layer: 'A-GRID', x1: -900, y1: gy, x2: totalW + 900, y2: gy });
    addGridBubble(-1150, gy, `${j + 1}`, 240);
    if (j < baysY) {
      entities.push({ type: 'DIM', layer: 'A-DIM', x1: 0, y1: gy, x2: 0, y2: gy + stepY, offset: -550, text: `${(stepY / 1000).toFixed(2)}` });
    }
  }

  // Overall Dimensions
  entities.push({ type: 'DIM', layer: 'A-DIM', x1: 0, y1: 0, x2: totalW, y2: 0, offset: -650, text: `${(totalW / 1000).toFixed(2)} m` });
  entities.push({ type: 'DIM', layer: 'A-DIM', x1: totalW, y1: 0, x2: totalW, y2: totalH, offset: 650, text: `${(totalH / 1000).toFixed(2)} m` });

  // Outer Double Walls
  entities.push({ type: 'RECT', layer: 'A-WALL', x: -wallT / 2, y: -wallT / 2, w: totalW + wallT, h: totalH + wallT });
  entities.push({ type: 'RECT', layer: 'A-WALL', x: wallT / 2, y: wallT / 2, w: totalW - wallT, h: totalH - wallT });

  // Interior Partition Walls along gridlines
  for (let i = 1; i < baysX; i++) {
    entities.push({ type: 'RECT', layer: 'A-WALL', x: i * stepX - wallT / 2, y: wallT / 2, w: wallT, h: totalH - wallT });
  }
  entities.push({ type: 'RECT', layer: 'A-WALL', x: wallT / 2, y: stepY - wallT / 2, w: stepX - wallT, h: wallT });

  // Structural Columns at every Grid intersection
  for (let i = 0; i <= baysX; i++) {
    for (let j = 0; j <= baysY; j++) {
      entities.push({
        type: 'RECT',
        layer: 'S-COL',
        x: i * stepX - colSize / 2,
        y: j * stepY - colSize / 2,
        w: colSize,
        h: colSize
      });
    }
  }

  // Front Entrance Door opening symbol
  const doorX = Math.round(stepX * 0.45);
  entities.push({ type: 'RECT', layer: 'A-DOOR', x: doorX, y: -wallT / 2, w: 900, h: wallT });
  entities.push({ type: 'LINE', layer: 'A-DOOR', x1: doorX, y1: wallT / 2, x2: doorX, y2: wallT / 2 + 900 });

  // Room labels
  entities.push({ type: 'TEXT', layer: 'A-TEXT', x: stepX * 0.25, y: stepY * 0.45, height: 220, text: 'LIVING ROOM' });
  entities.push({ type: 'TEXT', layer: 'A-TEXT', x: stepX * 0.25, y: stepY * 1.45, height: 220, text: 'BEDROOM 1' });
  entities.push({ type: 'TEXT', layer: 'A-TEXT', x: stepX * 1.25, y: stepY * 0.95, height: 220, text: 'KITCHEN / HALL' });
  entities.push({ type: 'TEXT', layer: 'A-TEXT', x: totalW * 0.15, y: -1250, height: 280, text: `FLOOR PLAN ${(totalW / 1000).toFixed(1)}x${(totalH / 1000).toFixed(1)}m (SCALE ${scale})` });

  return sanitizeCadDrawing({
    title: title || `แปลนพื้น & ผังเสาโครงสร้าง ${(totalW / 1000).toFixed(1)}x${(totalH / 1000).toFixed(1)} ม.`,
    summary: `แปลนโครงสร้างพร้อม Gridline A-${letters[baysX]}, เสา C1 ทุกจุดตัดกริด, ผนัง 2 ชั้น, ประตู, เส้นบอกขนาด และชื่อห้อง`,
    scale: scale || '1:100',
    units: 'mm',
    layers: DEFAULT_CAD_LAYERS,
    entities
  }, scale || '1:100');
}

// =========================================================================
// 4. Sanitize CAD JSON Drawing
// =========================================================================
export function sanitizeCadDrawing(raw = {}, fallbackScale = '1:50') {
  const layers = Array.isArray(raw.layers) && raw.layers.length > 0 ? raw.layers : DEFAULT_CAD_LAYERS;
  const entities = [];

  for (const e of Array.isArray(raw.entities) ? raw.entities : []) {
    if (!e || !e.type) continue;
    const type = String(e.type).toUpperCase();
    const layer = String(e.layer || 'S-CONC').replace(/[^A-Za-z0-9_\-]/g, '_') || 'S-CONC';

    if (type === 'LINE' && isFinite(Number(e.x1)) && isFinite(Number(e.y1)) && isFinite(Number(e.x2)) && isFinite(Number(e.y2))) {
      entities.push({ type: 'LINE', layer, x1: Number(e.x1), y1: Number(e.y1), x2: Number(e.x2), y2: Number(e.y2) });
    } else if (type === 'RECT' && isFinite(Number(e.x)) && isFinite(Number(e.y)) && isFinite(Number(e.w)) && isFinite(Number(e.h))) {
      entities.push({ type: 'RECT', layer, x: Number(e.x), y: Number(e.y), w: Number(e.w), h: Number(e.h) });
    } else if (type === 'CIRCLE' && isFinite(Number(e.cx)) && isFinite(Number(e.cy)) && isFinite(Number(e.r)) && Number(e.r) > 0) {
      entities.push({ type: 'CIRCLE', layer, cx: Number(e.cx), cy: Number(e.cy), r: Number(e.r) });
    } else if (type === 'POLYLINE' && Array.isArray(e.points) && e.points.length >= 2) {
      const pts = e.points
        .filter(p => Array.isArray(p) && p.length >= 2 && isFinite(Number(p[0])) && isFinite(Number(p[1])))
        .map(p => [Number(p[0]), Number(p[1])]);
      if (pts.length >= 2) {
        entities.push({ type: 'POLYLINE', layer, points: pts, closed: Boolean(e.closed) });
      }
    } else if (type === 'TEXT' && isFinite(Number(e.x)) && isFinite(Number(e.y)) && e.text) {
      entities.push({
        type: 'TEXT',
        layer,
        x: Number(e.x),
        y: Number(e.y),
        height: Math.max(10, Number(e.height) || 120),
        text: String(e.text).slice(0, 120)
      });
    } else if (type === 'DIM' && isFinite(Number(e.x1)) && isFinite(Number(e.y1)) && isFinite(Number(e.x2)) && isFinite(Number(e.y2))) {
      entities.push({
        type: 'DIM',
        layer,
        x1: Number(e.x1),
        y1: Number(e.y1),
        x2: Number(e.x2),
        y2: Number(e.y2),
        offset: Number(e.offset) || -250,
        text: String(e.text || '')
      });
    }
  }

  return {
    title: raw.title || 'แบบ CAD 2D',
    summary: raw.summary || `ทั้งหมด ${entities.length} ชิ้นส่วน`,
    scale: raw.scale || fallbackScale,
    units: raw.units || 'mm',
    layers,
    entities
  };
}

// =========================================================================
// 5. Export AutoCAD DXF (Opens directly in AutoCAD 2022 / SketchUp / BricsCAD)
// =========================================================================
export function generateDxf(job) {
  const layers = job.layers && job.layers.length > 0 ? job.layers : DEFAULT_CAD_LAYERS;
  const entities = Array.isArray(job.entities) ? job.entities : [];
  const out = [];
  const p = (code, val) => { out.push(String(code), String(val)); };

  // HEADER
  p(0, 'SECTION');
  p(2, 'HEADER');
  p(9, '$ACADVER'); p(1, 'AC1009');
  p(9, '$INSUNITS'); p(70, 4); // Millimeters
  p(0, 'ENDSEC');

  // TABLES (Layers)
  p(0, 'SECTION');
  p(2, 'TABLES');
  p(0, 'TABLE');
  p(2, 'LAYER');
  p(70, layers.length);
  for (const lyr of layers) {
    p(0, 'LAYER');
    p(2, lyr.name || '0');
    p(70, 0);
    p(62, Number(lyr.color) || 7);
    p(6, lyr.linetype === 'CENTER' ? 'CONTINUOUS' : 'CONTINUOUS');
  }
  p(0, 'ENDTAB');
  p(0, 'ENDSEC');

  // ENTITIES
  p(0, 'SECTION');
  p(2, 'ENTITIES');

  const addLine = (layer, x1, y1, x2, y2) => {
    p(0, 'LINE'); p(8, layer);
    p(10, x1); p(20, y1); p(30, 0);
    p(11, x2); p(21, y2); p(31, 0);
  };

  for (const e of entities) {
    const layer = e.layer || 'S-CONC';
    if (e.type === 'LINE') {
      addLine(layer, e.x1, e.y1, e.x2, e.y2);
    } else if (e.type === 'RECT') {
      const { x, y, w, h } = e;
      addLine(layer, x, y, x + w, y);
      addLine(layer, x + w, y, x + w, y + h);
      addLine(layer, x + w, y + h, x, y + h);
      addLine(layer, x, y + h, x, y);
    } else if (e.type === 'CIRCLE') {
      p(0, 'CIRCLE'); p(8, layer);
      p(10, e.cx); p(20, e.cy); p(30, 0);
      p(40, e.r);
    } else if (e.type === 'POLYLINE' && Array.isArray(e.points)) {
      for (let i = 0; i < e.points.length - 1; i++) {
        addLine(layer, e.points[i][0], e.points[i][1], e.points[i + 1][0], e.points[i + 1][1]);
      }
      if (e.closed && e.points.length > 2) {
        const last = e.points[e.points.length - 1];
        const first = e.points[0];
        addLine(layer, last[0], last[1], first[0], first[1]);
      }
    } else if (e.type === 'TEXT') {
      p(0, 'TEXT'); p(8, layer);
      p(10, e.x); p(20, e.y); p(30, 0);
      p(40, e.height || 100);
      p(1, String(e.text || '').replace(/\r?\n/g, ' '));
    } else if (e.type === 'DIM') {
      // Draw explicit architectural dimension lines + ticks + label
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
      addLine(layer, e.x1, e.y1, px1, py1);
      addLine(layer, e.x2, e.y2, px2, py2);
      addLine(layer, px1, py1, px2, py2);
      const tick = 45;
      addLine(layer, px1 - tick, py1 - tick, px1 + tick, py1 + tick);
      addLine(layer, px2 - tick, py2 - tick, px2 + tick, py2 + tick);
      const labelText = e.text || `${(len / 1000).toFixed(2)}`;
      p(0, 'TEXT'); p(8, layer);
      p(10, (px1 + px2) / 2); p(20, (py1 + py2) / 2 + 45); p(30, 0);
      p(40, Math.max(40, Math.min(120, len * 0.06)));
      p(1, labelText);
    }
  }

  p(0, 'ENDSEC');
  p(0, 'EOF');
  return out.join('\r\n');
}

// =========================================================================
// 6. Export AutoLISP Live Drawing Script (.lsp) - Uses entmake (Zero OSNAP Error!)
// =========================================================================
export function generateAutoLisp(job, { autoExecute = false } = {}) {
  const layers = job.layers && job.layers.length > 0 ? job.layers : DEFAULT_CAD_LAYERS;
  const entities = Array.isArray(job.entities) ? job.entities : [];
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');

  const lines = [];
  lines.push(';;; =========================================================================');
  lines.push(`;;; AutoCAD Live AI Drawing: ${esc(job.title || 'CAD AI Job')}`);
  lines.push(`;;; Job ID: ${esc(job.id || 'live')} | Scale: ${esc(job.scale || '1:50')} | Entities: ${entities.length}`);
  lines.push(';;; Generated by Yutthakan AI CAD Studio (entmake engine - OSNAP safe)');
  lines.push(';;; =========================================================================');
  lines.push('(defun ai-cad-mk-layer (name col)');
  lines.push('  (if (not (tblsearch "LAYER" name))');
  lines.push('    (entmake (list (cons 0 "LAYER") (cons 100 "AcDbSymbolTableRecord") (cons 100 "AcDbLayerTableRecord") (cons 2 name) (cons 70 0) (cons 62 col) (cons 6 "CONTINUOUS")))');
  lines.push('  )');
  lines.push(')');
  lines.push('(defun ai-cad-line (lyr x1 y1 x2 y2 ox oy)');
  lines.push('  (entmake (list (cons 0 "LINE") (cons 8 lyr) (list 10 (+ ox x1) (+ oy y1) 0.0) (list 11 (+ ox x2) (+ oy y2) 0.0)))');
  lines.push(')');
  lines.push('(defun ai-cad-rect (lyr x y w h ox oy)');
  lines.push('  (ai-cad-line lyr x y (+ x w) y ox oy)');
  lines.push('  (ai-cad-line lyr (+ x w) y (+ x w) (+ y h) ox oy)');
  lines.push('  (ai-cad-line lyr (+ x w) (+ y h) x (+ y h) ox oy)');
  lines.push('  (ai-cad-line lyr x (+ y h) x y ox oy)');
  lines.push(')');
  lines.push('(defun ai-cad-circle (lyr cx cy r ox oy)');
  lines.push('  (entmake (list (cons 0 "CIRCLE") (cons 8 lyr) (list 10 (+ ox cx) (+ oy cy) 0.0) (cons 40 r)))');
  lines.push(')');
  lines.push('(defun ai-cad-text (lyr x y h txt ox oy)');
  lines.push('  (entmake (list (cons 0 "TEXT") (cons 8 lyr) (list 10 (+ ox x) (+ oy y) 0.0) (cons 40 h) (cons 1 txt)))');
  lines.push(')');
  lines.push('(defun ai-cad-dim (lyr x1 y1 x2 y2 off txt ox oy / dx dy len nx ny px1 py1 px2 py2 tick)');
  lines.push('  (setq dx (- x2 x1) dy (- y2 y1) len (sqrt (+ (* dx dx) (* dy dy))))');
  lines.push('  (if (< len 0.001) (setq len 1.0))');
  lines.push('  (setq nx (/ (- dy) len) ny (/ dx len))');
  lines.push('  (setq px1 (+ x1 (* nx off)) py1 (+ y1 (* ny off)))');
  lines.push('  (setq px2 (+ x2 (* nx off)) py2 (+ y2 (* ny off)))');
  lines.push('  (ai-cad-line lyr x1 y1 px1 py1 ox oy)');
  lines.push('  (ai-cad-line lyr x2 y2 px2 py2 ox oy)');
  lines.push('  (ai-cad-line lyr px1 py1 px2 py2 ox oy)');
  lines.push('  (setq tick 35.0)');
  lines.push('  (ai-cad-line lyr (- px1 tick) (- py1 tick) (+ px1 tick) (+ py1 tick) ox oy)');
  lines.push('  (ai-cad-line lyr (- px2 tick) (- py2 tick) (+ px2 tick) (+ py2 tick) ox oy)');
  lines.push('  (ai-cad-text lyr (/ (+ px1 px2) 2.0) (+ (/ (+ py1 py2) 2.0) 40.0) (max 40.0 (min 110.0 (* len 0.055))) txt ox oy)');
  lines.push(')');
  lines.push('');
  lines.push('(defun ai-cad-draw-current (basePt / ox oy)');
  lines.push('  (setq ox (float (car basePt)) oy (float (cadr basePt)))');
  lines.push(`  (princ "\\n[AI CAD] กำลังเขียนแบบสด: ${esc(job.title || 'CAD AI Job')} (${entities.length} ชิ้นส่วน)...")`);

  for (const lyr of layers) {
    lines.push(`  (ai-cad-mk-layer "${esc(lyr.name)}" ${Number(lyr.color) || 7})`);
  }

  for (const e of entities) {
    const lyr = esc(e.layer || 'S-CONC');
    if (e.type === 'LINE') {
      lines.push(`  (ai-cad-line "${lyr}" ${Number(e.x1).toFixed(2)} ${Number(e.y1).toFixed(2)} ${Number(e.x2).toFixed(2)} ${Number(e.y2).toFixed(2)} ox oy)`);
    } else if (e.type === 'RECT') {
      lines.push(`  (ai-cad-rect "${lyr}" ${Number(e.x).toFixed(2)} ${Number(e.y).toFixed(2)} ${Number(e.w).toFixed(2)} ${Number(e.h).toFixed(2)} ox oy)`);
    } else if (e.type === 'CIRCLE') {
      lines.push(`  (ai-cad-circle "${lyr}" ${Number(e.cx).toFixed(2)} ${Number(e.cy).toFixed(2)} ${Number(e.r).toFixed(2)} ox oy)`);
    } else if (e.type === 'POLYLINE' && Array.isArray(e.points)) {
      for (let i = 0; i < e.points.length - 1; i++) {
        lines.push(`  (ai-cad-line "${lyr}" ${Number(e.points[i][0]).toFixed(2)} ${Number(e.points[i][1]).toFixed(2)} ${Number(e.points[i + 1][0]).toFixed(2)} ${Number(e.points[i + 1][1]).toFixed(2)} ox oy)`);
      }
      if (e.closed && e.points.length > 2) {
        const last = e.points[e.points.length - 1];
        const first = e.points[0];
        lines.push(`  (ai-cad-line "${lyr}" ${Number(last[0]).toFixed(2)} ${Number(last[1]).toFixed(2)} ${Number(first[0]).toFixed(2)} ${Number(first[1]).toFixed(2)} ox oy)`);
      }
    } else if (e.type === 'TEXT') {
      lines.push(`  (ai-cad-text "${lyr}" ${Number(e.x).toFixed(2)} ${Number(e.y).toFixed(2)} ${Number(e.height || 100).toFixed(2)} "${esc(e.text)}" ox oy)`);
    } else if (e.type === 'DIM') {
      const len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
      const lbl = esc(e.text || `${(len / 1000).toFixed(2)}`);
      lines.push(`  (ai-cad-dim "${lyr}" ${Number(e.x1).toFixed(2)} ${Number(e.y1).toFixed(2)} ${Number(e.x2).toFixed(2)} ${Number(e.y2).toFixed(2)} ${Number(e.offset || -250).toFixed(2)} "${lbl}" ox oy)`);
    }
  }

  lines.push('  (command "._ZOOM" "_E")');
  lines.push(`  (princ "\\n[✓ เขียนแบบสดเสร็จสมบูรณ์!] ${esc(job.title || '')} | ทั้งหมด ${entities.length} ชิ้นส่วน\\n")`);
  lines.push('  (princ)');
  lines.push(')');
  lines.push('');
  lines.push('(defun c:AI_RUN_JOB (/ pt)');
  lines.push('  (setq pt (getpoint "\\nคลิกจุดวางแบบใน AutoCAD (หรือกด Enter เพื่อวางที่ 0,0): "))');
  lines.push('  (if (null pt) (setq pt (list 0.0 0.0 0.0)))');
  lines.push('  (ai-cad-draw-current pt)');
  lines.push(')');

  if (autoExecute) {
    lines.push('(ai-cad-draw-current (if (boundp (quote *ai-cad-base-pt*)) *ai-cad-base-pt* (list 0.0 0.0 0.0)))');
  } else {
    lines.push('(princ "\\n[✓ โหลดสคริปต์ AI CAD แล้ว] พิมพ์คำสั่ง AI_RUN_JOB เพื่อวางแบบลงใน Drawing ทันที!\\n")');
  }

  return lines.join('\r\n');
}

// =========================================================================
// 7. Export AutoCAD Script (.scr)
// =========================================================================
export function generateAutoCadScript(job) {
  const entities = Array.isArray(job.entities) ? job.entities : [];
  const lines = [];
  lines.push('_OSMODE 0');
  for (const e of entities) {
    if (e.type === 'LINE') {
      lines.push(`_LINE ${e.x1},${e.y1} ${e.x2},${e.y2} `);
    } else if (e.type === 'RECT') {
      lines.push(`_RECTANG ${e.x},${e.y} ${e.x + e.w},${e.y + e.h}`);
    } else if (e.type === 'CIRCLE') {
      lines.push(`_CIRCLE ${e.cx},${e.cy} ${e.r}`);
    } else if (e.type === 'POLYLINE' && Array.isArray(e.points)) {
      const ptsStr = e.points.map(pt => `${pt[0]},${pt[1]}`).join(' ');
      lines.push(`_PLINE ${ptsStr} ${e.closed ? '_C' : ''}`);
    }
  }
  lines.push('_ZOOM _E');
  lines.push('_OSMODE 16383');
  return lines.join('\r\n') + '\r\n';
}
