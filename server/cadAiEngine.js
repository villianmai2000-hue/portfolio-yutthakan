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
// 1. Advanced Vector PDF Graphics State Engine (Zero API Key Required)
//    - Full PDF Tokenizer (handles chained operators on same line)
//    - CTM Transformation Matrix Stack (q / Q / cm)
//    - Cubic Bezier Curves (c / v / y) + Automatic Circle Detection (เสาเข็ม/กริด)
//    - Properly skips Clipping Paths (W / W* / n)
//    - Maps PDF Stroke/Fill Colors (RG/rg/K/k/G/g) -> AutoCAD Layers
//    - Prioritizes structural geometry (up to 12,000 entities)
// =========================================================================
function mulCtm(ctm, m) {
  return [
    ctm[0] * m[0] + ctm[2] * m[1],
    ctm[1] * m[0] + ctm[3] * m[1],
    ctm[0] * m[2] + ctm[2] * m[3],
    ctm[1] * m[2] + ctm[3] * m[3],
    ctm[0] * m[4] + ctm[2] * m[5] + ctm[4],
    ctm[1] * m[4] + ctm[3] * m[5] + ctm[5]
  ];
}

function applyCtm(ctm, x, y) {
  return [
    ctm[0] * x + ctm[2] * y + ctm[4],
    ctm[1] * x + ctm[3] * y + ctm[5]
  ];
}

function colorToLayer(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;
  if (sat < 0.12) {
    if (max > 0.35 && max < 0.85) return 'A-GRID';
    return 'S-CONC';
  }
  if (r > 0.65 && g < 0.35 && b < 0.35) return 'S-REBAR';
  if (b > 0.55 && r < 0.35 && g < 0.45) return 'S-COL';
  if (g > 0.55 && r < 0.40 && b < 0.40) return 'A-WALL';
  if (r > 0.65 && b > 0.60 && g < 0.40) return 'S-BEAM';
  if (g > 0.60 && b > 0.60 && r < 0.35) return 'A-DOOR';
  if (r > 0.70 && g > 0.55 && b < 0.35) return 'A-DIM';
  return 'S-CONC';
}

function tryDetectCircle(pts) {
  if (!pts || pts.length < 8 || pts.length > 80) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  if (w < 1.5 || h < 1.5) return null;
  const ratio = w / h;
  if (ratio < 0.88 || ratio > 1.12) return null;

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const rAvg = (w + h) / 4;
  for (const [x, y] of pts) {
    const d = Math.hypot(x - cx, y - cy);
    if (Math.abs(d - rAvg) > rAvg * 0.14) return null;
  }
  return { cx, cy, r: rAvg };
}

function isPdfDelimiter(c) {
  return c <= 32 || c === 47 || c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 37;
}

// Parse PDF /ToUnicode CMap (beginbfchar & beginbfrange) for exact Thai/English Unicode decoding
function parsePdfCMap(cmapStr) {
  const map = new Map();
  const charBlocks = cmapStr.match(/beginbfchar([\s\S]*?)endbfchar/g) || [];
  for (const blk of charBlocks) {
    const re = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let m;
    while ((m = re.exec(blk)) !== null) {
      const src = parseInt(m[1], 16);
      const dstHex = m[2];
      let str = '';
      for (let i = 0; i < dstHex.length; i += 4) {
        const code = parseInt(dstHex.slice(i, i + 4), 16);
        if (code > 0) str += String.fromCharCode(code);
      }
      map.set(src, str);
    }
  }
  const rangeBlocks = cmapStr.match(/beginbfrange([\s\S]*?)endbfrange/g) || [];
  for (const blk of rangeBlocks) {
    const lines = blk.split(/\r?\n/);
    for (const line of lines) {
      const m1 = line.match(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/);
      if (m1) {
        const s = parseInt(m1[1], 16);
        const e = parseInt(m1[2], 16);
        let dst = parseInt(m1[3], 16);
        for (let c = s; c <= e && c - s < 5000; c++, dst++) {
          map.set(c, String.fromCharCode(dst));
        }
        continue;
      }
      const m2 = line.match(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([\s\S]*?)\]/);
      if (m2) {
        const s = parseInt(m2[1], 16);
        const e = parseInt(m2[2], 16);
        const hexes = m2[3].match(/<([0-9A-Fa-f]+)>/g) || [];
        for (let idx = 0; idx < hexes.length && s + idx <= e; idx++) {
          const h = hexes[idx].slice(1, -1);
          let str = '';
          for (let j = 0; j < h.length; j += 4) {
            const code = parseInt(h.slice(j, j + 4), 16);
            if (code > 0) str += String.fromCharCode(code);
          }
          map.set(s + idx, str);
        }
      }
    }
  }
  return map;
}

// Build map of /FontName (e.g. /G1, /F1) -> CMap Map<code, unicodeStr>
function buildPdfFontCMaps(pdfBuf) {
  const fontCMaps = {};
  try {
    const latin = pdfBuf.toString('latin1');
    const fontNameToObj = {};
    const fontDicts = latin.match(/\/Font\s*<<[\s\S]*?>>/g) || [];
    for (const fd of fontDicts) {
      const re = /\/([A-Za-z0-9_\-+]+)\s+(\d+)\s+\d+\s+R/g;
      let m;
      while ((m = re.exec(fd)) !== null) {
        fontNameToObj['/' + m[1]] = parseInt(m[2], 10);
      }
    }

    const objToUnicodeObj = {};
    const objHeaderRe = /(\d+)\s+\d+\s+obj\b/g;
    let om;
    while ((om = objHeaderRe.exec(latin)) !== null) {
      const objNum = parseInt(om[1], 10);
      const head = latin.slice(om.index, om.index + 800);
      const endObj = head.indexOf('endobj');
      const chunk = endObj !== -1 ? head.slice(0, endObj) : head;
      const tu = chunk.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
      if (tu) objToUnicodeObj[objNum] = parseInt(tu[1], 10);
    }

    const neededObjs = new Set(Object.values(objToUnicodeObj));
    const objNumToCMap = new Map();
    const STREAM_MARK = Buffer.from('stream');
    const ENDSTREAM_MARK = Buffer.from('endstream');

    for (const objNum of neededObjs) {
      const marker = new RegExp(`(?:^|[\\r\\n])${objNum}\\s+\\d+\\s+obj\\b`);
      const m = marker.exec(latin);
      if (!m) continue;
      const sIdx = pdfBuf.indexOf(STREAM_MARK, m.index);
      if (sIdx === -1 || sIdx - m.index > 1000) continue;
      let dStart = sIdx + 6;
      if (pdfBuf[dStart] === 13 && pdfBuf[dStart + 1] === 10) dStart += 2;
      else if (pdfBuf[dStart] === 10) dStart += 1;
      const eIdx = pdfBuf.indexOf(ENDSTREAM_MARK, dStart);
      if (eIdx === -1) continue;
      let dEnd = eIdx;
      while (dEnd > dStart && (pdfBuf[dEnd - 1] === 10 || pdfBuf[dEnd - 1] === 13)) dEnd--;
      const dictStr = pdfBuf.toString('latin1', m.index, sIdx);
      const slice = pdfBuf.subarray(dStart, dEnd);
      let dec = slice;
      if (/\/FlateDecode/.test(dictStr)) {
        try { dec = zlib.inflateSync(slice, { maxOutputLength: 2 * 1024 * 1024 }); } catch { continue; }
      }
      objNumToCMap.set(objNum, parsePdfCMap(dec.toString('latin1')));
    }

    for (const [fName, fObj] of Object.entries(fontNameToObj)) {
      const tuObj = objToUnicodeObj[fObj];
      if (tuObj && objNumToCMap.has(tuObj)) {
        fontCMaps[fName] = objNumToCMap.get(tuObj);
      }
    }
  } catch {
    // Non-fatal fallback
  }
  return fontCMaps;
}

function decodePdfHexText(hexStr, cmap) {
  const clean = hexStr.replace(/[^0-9A-Fa-f]/g, '');
  if (!clean) return '';
  let out = '';
  const step = clean.length >= 4 && clean.length % 4 === 0 && cmap ? 4 : 2;
  for (let i = 0; i < clean.length; i += step) {
    const code = parseInt(clean.slice(i, i + step), 16);
    if (cmap && cmap.has(code)) out += cmap.get(code);
    else if (code >= 32 && code < 127) out += String.fromCharCode(code);
  }
  return out;
}

function decodePdfLiteralText(rawStr, cmap) {
  let out = '';
  for (let i = 0; i < rawStr.length; i++) {
    let chCode = rawStr.charCodeAt(i);
    if (chCode === 92 && i + 1 < rawStr.length) {
      i++;
      const nxt = rawStr[i];
      if (nxt === 'n') chCode = 10;
      else if (nxt === 'r') chCode = 13;
      else if (nxt === 't') chCode = 9;
      else if (nxt >= '0' && nxt <= '7') {
        const oct = rawStr.slice(i, i + 3).match(/^[0-7]{1,3}/)[0];
        chCode = parseInt(oct, 8);
        i += oct.length - 1;
      } else {
        chCode = nxt.charCodeAt(0);
      }
    }
    if (cmap && cmap.has(chCode)) out += cmap.get(chCode);
    else if (chCode >= 32 && chCode < 127) out += String.fromCharCode(chCode);
  }
  return out;
}

// Low-memory single-pass streaming PDF content buffer parser (Vectors + Full Thai/English Text!)
function parsePdfStreamBuffer(streamBuf, initCtm, ptToMm, rawEntities, textEntities, fontCMaps, maxRawEntities, deadlineMs = 0) {
  const len = streamBuf.length;
  let i = 0;
  let opsCount = 0;
  const stateStack = [];
  let ctm = [...initCtm];
  let strokeLayer = 'S-CONC';
  let fillLayer = 'S-CONC';
  let inText = false;

  // PDF Text State (BT ... ET)
  let tm = [1, 0, 0, 1, 0, 0];
  let tlm = [1, 0, 0, 1, 0, 0];
  let curFont = '';
  let fontSize = 12;
  let textLeading = 0;
  let lastName = '';
  let textStrParts = [];

  let subpaths = [];
  let curSub = null;
  let curPt = [0, 0];
  const numStack = [];

  const emitDecodedText = () => {
    if (textStrParts.length === 0) return;
    const cmap = fontCMaps ? fontCMaps[curFont] : null;
    let combined = '';
    for (let k = 0; k < textStrParts.length; k++) {
      const part = textStrParts[k];
      combined += part.isHex ? decodePdfHexText(part.raw, cmap) : decodePdfLiteralText(part.raw, cmap);
    }
    textStrParts.length = 0;
    const cleaned = combined.replace(/[\r\n\t]+/g, ' ').trim();
    if (!cleaned || textEntities.length >= 6000) return;

    const worldM = mulCtm(ctm, tm);
    const wx = Number((worldM[4] * ptToMm).toFixed(1));
    const wy = Number((worldM[5] * ptToMm).toFixed(1));
    const rawH = Math.hypot(worldM[2], worldM[3]) * Math.abs(fontSize || 1) * ptToMm;
    const height = Number(Math.max(25, Math.min(2500, rawH || 120)).toFixed(1));
    const rotDeg = Number((Math.atan2(worldM[1], worldM[0]) * 180 / Math.PI).toFixed(1));

    textEntities.push({
      type: 'TEXT',
      layer: 'A-TEXT',
      x: wx,
      y: wy,
      height,
      rotation: rotDeg,
      text: cleaned.slice(0, 120)
    });
  };

  const pushEntity = (ent) => {
    rawEntities.push(ent);
    // In-place memory guard: keep circles + longest segments if huge PDF exceeds 25,000 raw shapes
    if (rawEntities.length > maxRawEntities) {
      const circles = [];
      const others = [];
      for (let k = 0; k < rawEntities.length; k++) {
        if (rawEntities[k].type === 'CIRCLE') circles.push(rawEntities[k]);
        else others.push(rawEntities[k]);
      }
      others.sort((a, b) => (b._score || 0) - (a._score || 0));
      const keepOthers = others.slice(0, Math.max(4000, Math.floor(maxRawEntities * 0.45)));
      rawEntities.length = 0;
      for (let k = 0; k < circles.length; k++) rawEntities.push(circles[k]);
      for (let k = 0; k < keepOthers.length; k++) rawEntities.push(keepOthers[k]);
    }
  };

  const flushPath = (paintOp) => {
    if (subpaths.length === 0) return;
    const isStroke = paintOp === 'S' || paintOp === 's' || paintOp === 'B' || paintOp === 'B*' || paintOp === 'b' || paintOp === 'b*';
    const autoClose = paintOp === 's' || paintOp === 'b' || paintOp === 'b*' || paintOp === 'f' || paintOp === 'F' || paintOp === 'f*';
    const layer = isStroke ? strokeLayer : fillLayer;

    for (let si = 0; si < subpaths.length; si++) {
      const sp = subpaths[si];
      const pts = sp.pts;
      if (pts.length < 2) continue;
      const closed = sp.closed || autoClose;

      if (closed && sp.hasCurve) {
        const circ = tryDetectCircle(pts);
        if (circ) {
          pushEntity({
            type: 'CIRCLE',
            layer,
            cx: Number((circ.cx * ptToMm).toFixed(1)),
            cy: Number((circ.cy * ptToMm).toFixed(1)),
            r: Number((circ.r * ptToMm).toFixed(1)),
            _score: circ.r * 6.28
          });
          continue;
        }
      }

      if (pts.length === 2 && !closed) {
        const dx = (pts[1][0] - pts[0][0]) * ptToMm;
        const dy = (pts[1][1] - pts[0][1]) * ptToMm;
        const segLen = Math.hypot(dx, dy);
        if (segLen > 1.0) {
          pushEntity({
            type: 'LINE',
            layer,
            x1: Number((pts[0][0] * ptToMm).toFixed(1)),
            y1: Number((pts[0][1] * ptToMm).toFixed(1)),
            x2: Number((pts[1][0] * ptToMm).toFixed(1)),
            y2: Number((pts[1][1] * ptToMm).toFixed(1)),
            _score: segLen
          });
        }
        continue;
      }

      const mmPts = [];
      let totalLen = 0;
      for (let k = 0; k < pts.length; k++) {
        const mx = Number((pts[k][0] * ptToMm).toFixed(1));
        const my = Number((pts[k][1] * ptToMm).toFixed(1));
        if (mmPts.length === 0) {
          mmPts.push([mx, my]);
        } else {
          const prev = mmPts[mmPts.length - 1];
          const d = Math.hypot(mx - prev[0], my - prev[1]);
          if (d > 0.8) {
            totalLen += d;
            mmPts.push([mx, my]);
          }
        }
      }
      if (mmPts.length >= 2 && totalLen > 1.5) {
        if (mmPts.length === 2 && !closed) {
          pushEntity({
            type: 'LINE',
            layer,
            x1: mmPts[0][0],
            y1: mmPts[0][1],
            x2: mmPts[1][0],
            y2: mmPts[1][1],
            _score: totalLen
          });
        } else {
          pushEntity({
            type: 'POLYLINE',
            layer,
            points: mmPts,
            closed,
            _score: totalLen
          });
        }
      }
    }
    subpaths = [];
    curSub = null;
  };

  const addCubicBezier = (p0, p1, p2, p3) => {
    if (!curSub) {
      curSub = { pts: [p0], closed: false, hasCurve: true };
      subpaths.push(curSub);
    }
    curSub.hasCurve = true;
    const steps = 5;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      const bx = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const by = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      curSub.pts.push([bx, by]);
    }
    curPt = p3;
  };

  while (i < len) {
    if (deadlineMs > 0 && (++opsCount & 4095) === 0 && Date.now() > deadlineMs) {
      break;
    }
    const ch = streamBuf[i];
    if (ch <= 32) { i++; continue; }
    // Comment %
    if (ch === 37) {
      while (i < len && streamBuf[i] !== 10 && streamBuf[i] !== 13) i++;
      continue;
    }
    // Literal string (...)
    if (ch === 40) {
      let depth = 1;
      i++;
      const strStart = i;
      while (i < len && depth > 0) {
        const c = streamBuf[i];
        if (c === 92) { i += 2; continue; }
        if (c === 40) depth++;
        else if (c === 41) depth--;
        i++;
      }
      if (inText && i - 1 > strStart) {
        textStrParts.push({ isHex: false, raw: streamBuf.toString('latin1', strStart, i - 1) });
      }
      continue;
    }
    // Dict <<...>> or Hex <...>
    if (ch === 60) {
      if (i + 1 < len && streamBuf[i + 1] === 60) {
        i += 2;
        let depth = 1;
        while (i < len - 1 && depth > 0) {
          if (streamBuf[i] === 60 && streamBuf[i + 1] === 60) { depth++; i += 2; continue; }
          if (streamBuf[i] === 62 && streamBuf[i + 1] === 62) { depth--; i += 2; continue; }
          i++;
        }
      } else {
        i++;
        const hexStart = i;
        while (i < len && streamBuf[i] !== 62) i++;
        if (inText && i > hexStart) {
          textStrParts.push({ isHex: true, raw: streamBuf.toString('latin1', hexStart, i) });
        }
        i++;
      }
      continue;
    }
    // Array [...] (inside BT...ET, TJ arrays hold strings + kerning numbers!)
    if (ch === 91) {
      if (inText) {
        i++;
        let depth = 1;
        while (i < len && depth > 0) {
          const c = streamBuf[i];
          if (c === 91) { depth++; i++; continue; }
          if (c === 93) { depth--; i++; continue; }
          if (c === 40) {
            let sd = 1;
            i++;
            const ss = i;
            while (i < len && sd > 0) {
              if (streamBuf[i] === 92) { i += 2; continue; }
              if (streamBuf[i] === 40) sd++;
              else if (streamBuf[i] === 41) sd--;
              i++;
            }
            if (i - 1 > ss) textStrParts.push({ isHex: false, raw: streamBuf.toString('latin1', ss, i - 1) });
            continue;
          }
          if (c === 60 && streamBuf[i + 1] !== 60) {
            i++;
            const hs = i;
            while (i < len && streamBuf[i] !== 62) i++;
            if (i > hs) textStrParts.push({ isHex: true, raw: streamBuf.toString('latin1', hs, i) });
            i++;
            continue;
          }
          i++;
        }
      } else {
        let depth = 1;
        i++;
        while (i < len && depth > 0) {
          const c = streamBuf[i];
          if (c === 91) depth++;
          else if (c === 93) depth--;
          i++;
        }
      }
      continue;
    }
    // Name /Foo
    if (ch === 47) {
      const nameStart = i;
      i++;
      while (i < len && !isPdfDelimiter(streamBuf[i])) i++;
      if (inText) {
        lastName = streamBuf.toString('latin1', nameStart, i);
      }
      continue;
    }

    // Number or Operator word
    const start = i;
    while (i < len && !isPdfDelimiter(streamBuf[i])) i++;
    const wordLen = i - start;
    if (wordLen === 0) { i++; continue; }

    // Fast number detection (keep numbers during both graphics AND BT...ET text!)
    if ((ch >= 48 && ch <= 57) || ch === 45 || ch === 43 || ch === 46) {
      if (wordLen < 32) {
        const v = Number(streamBuf.toString('latin1', start, i));
        if (isFinite(v)) {
          if (numStack.length < 16) numStack.push(v);
          else { numStack.shift(); numStack.push(v); }
        }
      }
      continue;
    }

    // Operator token (typically 1-3 chars)
    if (wordLen > 6) { numStack.length = 0; continue; }
    const tok = streamBuf.toString('latin1', start, i);

    if (tok === 'BT') {
      inText = true;
      tm = [1, 0, 0, 1, 0, 0];
      tlm = [1, 0, 0, 1, 0, 0];
      textStrParts.length = 0;
      numStack.length = 0;
      continue;
    }
    if (tok === 'ET') {
      inText = false;
      textStrParts.length = 0;
      numStack.length = 0;
      continue;
    }
    if (inText) {
      switch (tok) {
        case 'Tf':
          if (lastName) curFont = lastName;
          if (numStack.length >= 1) fontSize = numStack[numStack.length - 1];
          break;
        case 'TL':
          if (numStack.length >= 1) textLeading = numStack[numStack.length - 1];
          break;
        case 'Tm':
          if (numStack.length >= 6) {
            const n = numStack.length;
            tm = [numStack[n - 6], numStack[n - 5], numStack[n - 4], numStack[n - 3], numStack[n - 2], numStack[n - 1]];
            tlm = [...tm];
          }
          break;
        case 'Td':
          if (numStack.length >= 2) {
            const n = numStack.length;
            tlm = mulCtm(tlm, [1, 0, 0, 1, numStack[n - 2], numStack[n - 1]]);
            tm = [...tlm];
          }
          break;
        case 'TD':
          if (numStack.length >= 2) {
            const n = numStack.length;
            textLeading = -numStack[n - 1];
            tlm = mulCtm(tlm, [1, 0, 0, 1, numStack[n - 2], numStack[n - 1]]);
            tm = [...tlm];
          }
          break;
        case 'T*':
          tlm = mulCtm(tlm, [1, 0, 0, 1, 0, -textLeading]);
          tm = [...tlm];
          break;
        case 'Tj':
        case 'TJ':
          emitDecodedText();
          break;
        case "'":
        case '"':
          tlm = mulCtm(tlm, [1, 0, 0, 1, 0, -textLeading]);
          tm = [...tlm];
          emitDecodedText();
          break;
        default:
          break;
      }
      numStack.length = 0;
      continue;
    }

    switch (tok) {
      case 'q':
        if (stateStack.length < 64) stateStack.push({ ctm: [...ctm], strokeLayer, fillLayer });
        break;
      case 'Q':
        if (stateStack.length > 0) {
          const prev = stateStack.pop();
          ctm = prev.ctm;
          strokeLayer = prev.strokeLayer;
          fillLayer = prev.fillLayer;
        }
        break;
      case 'cm':
        if (numStack.length >= 6) {
          const n = numStack.length;
          ctm = mulCtm(ctm, [numStack[n - 6], numStack[n - 5], numStack[n - 4], numStack[n - 3], numStack[n - 2], numStack[n - 1]]);
        }
        break;
      case 'RG':
        if (numStack.length >= 3) {
          const n = numStack.length;
          strokeLayer = colorToLayer(numStack[n - 3], numStack[n - 2], numStack[n - 1]);
        }
        break;
      case 'rg':
        if (numStack.length >= 3) {
          const n = numStack.length;
          fillLayer = colorToLayer(numStack[n - 3], numStack[n - 2], numStack[n - 1]);
        }
        break;
      case 'K':
        if (numStack.length >= 4) {
          const n = numStack.length;
          const c = numStack[n - 4], m = numStack[n - 3], y = numStack[n - 2], k = numStack[n - 1];
          strokeLayer = colorToLayer((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k));
        }
        break;
      case 'k':
        if (numStack.length >= 4) {
          const n = numStack.length;
          const c = numStack[n - 4], m = numStack[n - 3], y = numStack[n - 2], k = numStack[n - 1];
          fillLayer = colorToLayer((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k));
        }
        break;
      case 'G':
        if (numStack.length >= 1) {
          const g = numStack[numStack.length - 1];
          strokeLayer = colorToLayer(g, g, g);
        }
        break;
      case 'g':
        if (numStack.length >= 1) {
          const g = numStack[numStack.length - 1];
          fillLayer = colorToLayer(g, g, g);
        }
        break;
      case 'm':
        if (numStack.length >= 2) {
          const n = numStack.length;
          curPt = applyCtm(ctm, numStack[n - 2], numStack[n - 1]);
          curSub = { pts: [curPt], closed: false, hasCurve: false };
          subpaths.push(curSub);
        }
        break;
      case 'l':
        if (numStack.length >= 2) {
          const n = numStack.length;
          const np = applyCtm(ctm, numStack[n - 2], numStack[n - 1]);
          if (!curSub) {
            curSub = { pts: [curPt], closed: false, hasCurve: false };
            subpaths.push(curSub);
          }
          if (curSub.pts.length < 500) curSub.pts.push(np);
          curPt = np;
        }
        break;
      case 'c':
        if (numStack.length >= 6) {
          const n = numStack.length;
          addCubicBezier(
            curPt,
            applyCtm(ctm, numStack[n - 6], numStack[n - 5]),
            applyCtm(ctm, numStack[n - 4], numStack[n - 3]),
            applyCtm(ctm, numStack[n - 2], numStack[n - 1])
          );
        }
        break;
      case 'v':
        if (numStack.length >= 4) {
          const n = numStack.length;
          addCubicBezier(curPt, curPt, applyCtm(ctm, numStack[n - 4], numStack[n - 3]), applyCtm(ctm, numStack[n - 2], numStack[n - 1]));
        }
        break;
      case 'y':
        if (numStack.length >= 4) {
          const n = numStack.length;
          const p3 = applyCtm(ctm, numStack[n - 2], numStack[n - 1]);
          addCubicBezier(curPt, applyCtm(ctm, numStack[n - 4], numStack[n - 3]), p3, p3);
        }
        break;
      case 're':
        if (numStack.length >= 4) {
          const n = numStack.length;
          const x = numStack[n - 4], y = numStack[n - 3], w = numStack[n - 2], h = numStack[n - 1];
          const p1 = applyCtm(ctm, x, y);
          const p2 = applyCtm(ctm, x + w, y);
          const p3 = applyCtm(ctm, x + w, y + h);
          const p4 = applyCtm(ctm, x, y + h);
          curSub = { pts: [p1, p2, p3, p4], closed: true, hasCurve: false };
          subpaths.push(curSub);
          curPt = p1;
        }
        break;
      case 'h':
        if (curSub) curSub.closed = true;
        break;
      case 'n':
        subpaths = [];
        curSub = null;
        break;
      case 'S':
      case 's':
      case 'f':
      case 'F':
      case 'f*':
      case 'B':
      case 'B*':
      case 'b':
      case 'b*':
        flushPath(tok);
        break;
      default:
        break;
    }
    numStack.length = 0;
  }
}

export function extractVectorsFromPdfBase64(base64Str, scaleRatio = 100, options = {}) {
  const cleanB64 = String(base64Str || '').replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(cleanB64, 'base64');
  return extractVectorsFromPdfBuffer(buf, scaleRatio, options);
}

export function extractVectorsFromPdfBuffer(buf, scaleRatio = 100, options = {}) {
  try {
    if (!buf || !buf.length) {
      return { success: false, entities: [], message: 'ไม่พบข้อมูลไฟล์ PDF' };
    }
    const ptToMm = 0.3527778 * (Number(scaleRatio) || 100);
    const rawEntities = [];
    const textEntities = [];
    const MAX_SAVED_VECTORS = Number(options.maxVectors) || 8000;
    const MAX_RAW_ENTITIES = Number(options.maxRawEntities) || Math.max(28000, MAX_SAVED_VECTORS * 2);
    const timeBudgetMs = Number(options.timeBudgetMs) || 3500;
    const deadlineMs = Date.now() + timeBudgetMs;

    // Build /ToUnicode font CMaps once so all Thai & English PDF text decodes cleanly (~10ms)
    const fontCMaps = buildPdfFontCMaps(buf);

    // Stream-scan directly over raw Buffer (no giant latin1 copy, no objRegex!)
    const STREAM_MARK = Buffer.from('stream');
    const ENDSTREAM_MARK = Buffer.from('endstream');
    let pos = 0;
    let streamsProcessed = 0;

    while (pos < buf.length && streamsProcessed < 120 && Date.now() < deadlineMs) {
      const sIdx = buf.indexOf(STREAM_MARK, pos);
      if (sIdx === -1) break;
      // Ensure not matching "endstream"
      if (sIdx >= 3 && buf.toString('latin1', sIdx - 3, sIdx) === 'end') {
        pos = sIdx + 6;
        continue;
      }

      // Check EOL right after 'stream'
      let dataStart = sIdx + 6;
      if (buf[dataStart] === 13 && buf[dataStart + 1] === 10) dataStart += 2;
      else if (buf[dataStart] === 10) dataStart += 1;
      else {
        pos = sIdx + 6;
        continue;
      }

      const eIdx = buf.indexOf(ENDSTREAM_MARK, dataStart);
      if (eIdx === -1) break;
      pos = eIdx + 9;

      // Inspect preceding dictionary bytes (up to 600 bytes before 'stream')
      const dictStart = Math.max(0, sIdx - 600);
      const dictStr = buf.toString('latin1', dictStart, sIdx);

      // Skip raster images, ICC profiles, font binaries, XML metadata, CMap streams
      if (/\/Subtype\s*\/Image\b|\/Subtype\s*\/XML\b|\/Type\s*\/Metadata\b|\/Length1\b|\/CIDFontType|\/ToUnicode|\/DCTDecode|\/JPXDecode|\/CCITTFaxDecode/i.test(dictStr)) {
        continue;
      }

      // Trim trailing CRLF before endstream
      let dataEnd = eIdx;
      while (dataEnd > dataStart && (buf[dataEnd - 1] === 10 || buf[dataEnd - 1] === 13)) dataEnd--;
      if (dataEnd <= dataStart || dataEnd - dataStart > 12 * 1024 * 1024) continue;

      const slice = buf.subarray(dataStart, dataEnd);
      let decodedBuf = null;
      if (/\/FlateDecode\b/.test(dictStr)) {
        try {
          decodedBuf = zlib.inflateSync(slice, { maxOutputLength: 16 * 1024 * 1024 });
        } catch {
          try {
            decodedBuf = zlib.inflateRawSync(slice, { maxOutputLength: 16 * 1024 * 1024 });
          } catch {
            decodedBuf = null;
          }
        }
      } else {
        decodedBuf = slice;
      }

      if (!decodedBuf || decodedBuf.length < 8) continue;
      // Skip CMap streams inside content scan
      const headSample = decodedBuf.toString('latin1', 0, Math.min(200, decodedBuf.length));
      if (headSample.includes('begincmap') || headSample.includes('beginbfchar')) continue;

      // Optional Form XObject /Matrix [a b c d e f]
      let initCtm = [1, 0, 0, 1, 0, 0];
      const matMatch = dictStr.match(/\/Matrix\s*\[\s*(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s*\]/);
      if (matMatch) {
        initCtm = matMatch.slice(1, 7).map(Number);
      }

      parsePdfStreamBuffer(decodedBuf, initCtm, ptToMm, rawEntities, textEntities, fontCMaps, MAX_RAW_ENTITIES, deadlineMs);
      streamsProcessed++;
    }

    if (rawEntities.length === 0 && textEntities.length === 0) {
      return { success: false, entities: [], message: 'PDF นี้เป็นไฟล์ภาพสแกน (พร้อมส่งเข้า AutoCAD ด้วย Native PDFIMPORT 100%)' };
    }

    // Final selection: keep ALL circles + top structural lines/polylines + ALL 100% of decoded TEXT labels!
    let selectedVectors = rawEntities;
    if (selectedVectors.length > MAX_SAVED_VECTORS) {
      const circles = selectedVectors.filter(e => e.type === 'CIRCLE');
      const others = selectedVectors
        .filter(e => e.type !== 'CIRCLE')
        .sort((a, b) => (b._score || 0) - (a._score || 0));
      selectedVectors = [...circles, ...others].slice(0, MAX_SAVED_VECTORS);
    }

    const combined = [...selectedVectors, ...textEntities];

    // Normalize origin cleanly to (0,0) across both vectors & text
    let minX = Infinity;
    let minY = Infinity;
    for (const e of combined) {
      if (e.type === 'LINE') {
        minX = Math.min(minX, e.x1, e.x2);
        minY = Math.min(minY, e.y1, e.y2);
      } else if (e.type === 'CIRCLE') {
        minX = Math.min(minX, e.cx - e.r);
        minY = Math.min(minY, e.cy - e.r);
      } else if (e.type === 'POLYLINE') {
        for (const p of e.points) {
          if (p[0] < minX) minX = p[0];
          if (p[1] < minY) minY = p[1];
        }
      } else if (e.type === 'TEXT') {
        if (e.x < minX) minX = e.x;
        if (e.y < minY) minY = e.y;
      }
    }
    if (!isFinite(minX)) { minX = 0; minY = 0; }

    const normalized = combined.map(e => {
      const { _score, ...clean } = e;
      if (clean.type === 'LINE') {
        return {
          ...clean,
          x1: Number((clean.x1 - minX).toFixed(1)),
          y1: Number((clean.y1 - minY).toFixed(1)),
          x2: Number((clean.x2 - minX).toFixed(1)),
          y2: Number((clean.y2 - minY).toFixed(1))
        };
      }
      if (clean.type === 'CIRCLE') {
        return {
          ...clean,
          cx: Number((clean.cx - minX).toFixed(1)),
          cy: Number((clean.cy - minY).toFixed(1))
        };
      }
      if (clean.type === 'POLYLINE') {
        return {
          ...clean,
          points: clean.points.map(([px, py]) => [Number((px - minX).toFixed(1)), Number((py - minY).toFixed(1))])
        };
      }
      if (clean.type === 'TEXT') {
        return {
          ...clean,
          x: Number((clean.x - minX).toFixed(1)),
          y: Number((clean.y - minY).toFixed(1))
        };
      }
      return clean;
    });

    const circleCount = normalized.filter(e => e.type === 'CIRCLE').length;
    const textCount = textEntities.length;
    return {
      success: true,
      entities: normalized,
      message: `แปลง PDF สำเร็จ ${normalized.length.toLocaleString()} ชิ้นส่วน (เส้น/รูปทรง ${selectedVectors.length.toLocaleString()} + ตัวหนังสือ ${textCount.toLocaleString()} รายการ${circleCount ? ` + วงกลม ${circleCount}` : ''})`
    };
  } catch (err) {
    return { success: false, entities: [], message: 'ข้ามการแกะเวกเตอร์พรีวิว (แต่บันทึก PDF ต้นฉบับพร้อม Native PDFIMPORT 100%): ' + err.message };
  }
}

// =========================================================================
// 1B. Extract Embedded JPEG Image + Page /Rotate from Scanned PDF (Zero Deps!)
//     Allows Browser Auto-Rotate + Clean Line Vectorizer + Thai/English OCR!
// =========================================================================
export function extractEmbeddedImageFromPdfBuffer(buf) {
  try {
    if (!buf || !buf.length) return { success: false };
    const latinHead = buf.toString('latin1');

    // Detect PDF page /Rotate (e.g. /Rotate 270 -> rotate 270 deg CW = -90 deg to upright!)
    let rotation = 0;
    const rotMatch = latinHead.match(/\/Rotate\s+(-?\d+)/);
    if (rotMatch) {
      rotation = ((parseInt(rotMatch[1], 10) % 360) + 360) % 360;
    }

    // Find largest embedded JPEG (/DCTDecode) stream in PDF
    const STREAM_MARK = Buffer.from('stream');
    const ENDSTREAM_MARK = Buffer.from('endstream');
    let pos = 0;
    let bestJpeg = null;

    while (pos < buf.length) {
      const sIdx = buf.indexOf(STREAM_MARK, pos);
      if (sIdx === -1) break;
      if (sIdx >= 3 && buf.toString('latin1', sIdx - 3, sIdx) === 'end') {
        pos = sIdx + 6;
        continue;
      }
      let dataStart = sIdx + 6;
      if (buf[dataStart] === 13 && buf[dataStart + 1] === 10) dataStart += 2;
      else if (buf[dataStart] === 10) dataStart += 1;
      else { pos = sIdx + 6; continue; }

      const eIdx = buf.indexOf(ENDSTREAM_MARK, dataStart);
      if (eIdx === -1) break;
      pos = eIdx + 9;

      const dictStr = buf.toString('latin1', Math.max(0, sIdx - 600), sIdx);
      if (!/\/DCTDecode\b/i.test(dictStr)) continue;

      let dataEnd = eIdx;
      while (dataEnd > dataStart && (buf[dataEnd - 1] === 10 || buf[dataEnd - 1] === 13)) dataEnd--;
      const slice = buf.subarray(dataStart, dataEnd);
      // Verify JPEG magic header FF D8
      if (slice.length > 1000 && slice[0] === 0xff && slice[1] === 0xd8) {
        if (!bestJpeg || slice.length > bestJpeg.length) {
          bestJpeg = Buffer.from(slice);
        }
      }
    }

    if (bestJpeg) {
      return {
        success: true,
        buffer: bestJpeg,
        mimeType: 'image/jpeg',
        rotation
      };
    }
    return { success: false, rotation };
  } catch {
    return { success: false, rotation: 0 };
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
        rotation: isFinite(Number(e.rotation)) ? Number(e.rotation) : 0,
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

// Encode non-ASCII (Thai/Unicode) into AutoCAD \U+XXXX escapes so R12 DXF & AutoLISP NEVER garble Thai text!
function toAutoCadUnicode(str, forLispString = false) {
  const clean = String(str || '').replace(/[\r\n\t]+/g, ' ');
  let out = '';
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    if (code > 126) {
      const hex = code.toString(16).toUpperCase().padStart(4, '0');
      out += forLispString ? `\\\\U+${hex}` : `\\U+${hex}`;
    } else if (forLispString && (clean[i] === '"' || clean[i] === '\\')) {
      out += '\\' + clean[i];
    } else if (code >= 32) {
      out += clean[i];
    }
  }
  return out;
}

// =========================================================================
// =========================================================================
// 5. Export AutoCAD DXF — Multi-Version Compliant (R12, 2007, 2010, 2013, 2018-2022)
//    Includes STYLE AI_THAI (tahoma.ttf) + \U+XXXX Thai Unicode + Linetypes + Rotation!
// =========================================================================
export const DXF_VERSIONS = {
  R12:  { code: 'AC1009', label: 'AutoCAD R12 สากล (เปิดได้ทุกเวอร์ชัน 2000–2025)' },
  2007: { code: 'AC1021', label: 'AutoCAD 2007–2009 (AC1021)' },
  2010: { code: 'AC1024', label: 'AutoCAD 2010–2012 (AC1024)' },
  2013: { code: 'AC1027', label: 'AutoCAD 2013–2017 (AC1027)' },
  2018: { code: 'AC1032', label: 'AutoCAD 2018–2022+ (AC1032)' }
};

export function generateDxf(job, options = {}) {
  const verKey = String(options.version || '2007').toUpperCase();
  const verMeta = DXF_VERSIONS[verKey] || DXF_VERSIONS[2007];
  const isR12 = verMeta.code === 'AC1009';

  const rawLayers = job.layers && job.layers.length > 0 ? job.layers : DEFAULT_CAD_LAYERS;
  const layerMap = new Map();
  layerMap.set('0', { name: '0', color: 7, linetype: 'CONTINUOUS' });
  for (const lyr of rawLayers) {
    const nm = String(lyr.name || '0');
    layerMap.set(nm, { name: nm, color: Number(lyr.color) || 7, linetype: lyr.linetype || 'CONTINUOUS' });
  }
  const entities = Array.isArray(job.entities) ? job.entities : [];
  for (const e of entities) {
    const nm = String(e.layer || 'S-CONC');
    if (!layerMap.has(nm)) layerMap.set(nm, { name: nm, color: 7, linetype: 'CONTINUOUS' });
  }
  const layers = [...layerMap.values()];

  const out = [];
  const p = (code, val) => { out.push(String(code), String(val)); };

  // Compute drawing bounding box for initial VPORT framing
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const grow = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const e of entities) {
    if (e.type === 'LINE' || e.type === 'DIM') { grow(e.x1, e.y1); grow(e.x2, e.y2); }
    else if (e.type === 'RECT') { grow(e.x, e.y); grow(e.x + e.w, e.y + e.h); }
    else if (e.type === 'CIRCLE') { grow(e.cx - e.r, e.cy - e.r); grow(e.cx + e.r, e.cy + e.r); }
    else if (e.type === 'POLYLINE' && Array.isArray(e.points)) e.points.forEach(pt => grow(pt[0], pt[1]));
    else if (e.type === 'TEXT') grow(e.x, e.y);
  }
  if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 5000; maxY = 5000; }
  const viewCx = (minX + maxX) / 2;
  const viewCy = (minY + maxY) / 2;
  const viewH = Math.max(maxY - minY, (maxX - minX) * 0.65, 1000) * 1.18;

  // =========================================================================
  // PATH A: Universal R12 (AC1009) — Opens natively in EVERY AutoCAD 2000-2025
  // =========================================================================
  if (isR12) {
    p(0, 'SECTION'); p(2, 'HEADER');
    p(9, '$ACADVER'); p(1, 'AC1009');
    p(9, '$INSUNITS'); p(70, 4);
    p(9, '$MEASUREMENT'); p(70, 1);
    p(9, '$LTSCALE'); p(40, 20);
    p(9, '$EXTMIN'); p(10, minX.toFixed(1)); p(20, minY.toFixed(1)); p(30, 0);
    p(9, '$EXTMAX'); p(10, maxX.toFixed(1)); p(20, maxY.toFixed(1)); p(30, 0);
    p(0, 'ENDSEC');

    p(0, 'SECTION'); p(2, 'TABLES');
    // LTYPE table (CONTINUOUS, DASHED, CENTER)
    p(0, 'TABLE'); p(2, 'LTYPE'); p(70, 3);
    p(0, 'LTYPE'); p(2, 'CONTINUOUS'); p(70, 0); p(3, 'Solid line'); p(72, 65); p(73, 0); p(40, 0.0);
    p(0, 'LTYPE'); p(2, 'DASHED'); p(70, 0); p(3, 'Dashed __ __ __'); p(72, 65); p(73, 2); p(40, 18.0); p(49, 12.0); p(49, -6.0);
    p(0, 'LTYPE'); p(2, 'CENTER'); p(70, 0); p(3, 'Center ____ _ ____'); p(72, 65); p(73, 4); p(40, 40.0); p(49, 25.0); p(49, -5.0); p(49, 5.0); p(49, -5.0);
    p(0, 'ENDTAB');

    p(0, 'TABLE'); p(2, 'LAYER'); p(70, layers.length);
    for (const lyr of layers) {
      p(0, 'LAYER');
      p(2, lyr.name);
      p(70, 0);
      p(62, lyr.color);
      p(6, lyr.linetype || 'CONTINUOUS');
    }
    p(0, 'ENDTAB');

    p(0, 'TABLE'); p(2, 'STYLE'); p(70, 2);
    p(0, 'STYLE'); p(2, 'STANDARD'); p(70, 0); p(40, 0.0); p(41, 1.0); p(50, 0.0); p(71, 0); p(42, 100.0); p(3, 'txt'); p(4, '');
    p(0, 'STYLE'); p(2, 'AI_THAI'); p(70, 0); p(40, 0.0); p(41, 1.0); p(50, 0.0); p(71, 0); p(42, 100.0); p(3, 'tahoma.ttf'); p(4, '');
    p(0, 'ENDTAB');
    p(0, 'ENDSEC');

    p(0, 'SECTION'); p(2, 'ENTITIES');
    const addLineR12 = (layer, x1, y1, x2, y2, ltype) => {
      p(0, 'LINE'); p(8, layer);
      if (ltype) p(6, ltype);
      p(10, x1); p(20, y1); p(30, 0);
      p(11, x2); p(21, y2); p(31, 0);
    };

    for (const e of entities) {
      const layer = e.layer || 'S-CONC';
      const lt = e.linetype || null;
      if (e.type === 'LINE') {
        addLineR12(layer, e.x1, e.y1, e.x2, e.y2, lt);
      } else if (e.type === 'RECT') {
        const { x, y, w, h } = e;
        p(0, 'POLYLINE'); p(8, layer); if (lt) p(6, lt); p(66, 1); p(10, 0); p(20, 0); p(30, 0); p(70, 1);
        for (const [vx, vy] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
          p(0, 'VERTEX'); p(8, layer); p(10, vx); p(20, vy); p(30, 0);
        }
        p(0, 'SEQEND'); p(8, layer);
      } else if (e.type === 'CIRCLE') {
        p(0, 'CIRCLE'); p(8, layer); if (lt) p(6, lt);
        p(10, e.cx); p(20, e.cy); p(30, 0); p(40, e.r);
      } else if (e.type === 'POLYLINE' && Array.isArray(e.points) && e.points.length >= 2) {
        p(0, 'POLYLINE'); p(8, layer); if (lt) p(6, lt); p(66, 1);
        p(10, 0); p(20, 0); p(30, 0); p(70, e.closed ? 1 : 0);
        for (let i = 0; i < e.points.length; i++) {
          p(0, 'VERTEX'); p(8, layer);
          p(10, e.points[i][0]); p(20, e.points[i][1]); p(30, 0);
        }
        p(0, 'SEQEND'); p(8, layer);
      } else if (e.type === 'TEXT') {
        p(0, 'TEXT'); p(8, layer); p(7, 'AI_THAI');
        p(10, e.x); p(20, e.y); p(30, 0);
        p(40, e.height || 100);
        if (e.rotation) p(50, Number(e.rotation));
        p(1, toAutoCadUnicode(e.text, false));
      } else if (e.type === 'DIM') {
        const dx = e.x2 - e.x1, dy = e.y2 - e.y1, len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len, off = Number(e.offset) || -250;
        const px1 = e.x1 + nx * off, py1 = e.y1 + ny * off, px2 = e.x2 + nx * off, py2 = e.y2 + ny * off;
        addLineR12(layer, e.x1, e.y1, px1, py1);
        addLineR12(layer, e.x2, e.y2, px2, py2);
        addLineR12(layer, px1, py1, px2, py2);
        const tick = 45;
        addLineR12(layer, px1 - tick, py1 - tick, px1 + tick, py1 + tick);
        addLineR12(layer, px2 - tick, py2 - tick, px2 + tick, py2 + tick);
        p(0, 'TEXT'); p(8, layer); p(7, 'AI_THAI');
        p(10, (px1 + px2) / 2); p(20, (py1 + py2) / 2 + 45); p(30, 0);
        p(40, Math.max(40, Math.min(120, len * 0.06)));
        p(1, toAutoCadUnicode(e.text || `${(len / 1000).toFixed(2)}`, false));
      }
    }

    p(0, 'ENDSEC');
    p(0, 'EOF');
    return out.join('\r\n');
  }

  // =========================================================================
  // PATH B: Modern Autodesk Spec DXF (2007 AC1021 / 2010 AC1024 / 2013 AC1027 / 2018-2022 AC1032)
  // Full valid handles, AcDb* subclass markers, LWPOLYLINE, ACDBPLACEHOLDER & DICTIONARY!
  // =========================================================================
  let nextHandle = 0x100;
  const allocHandle = () => (nextHandle++).toString(16).toUpperCase();

  // Reserve fixed system handles (standard Autodesk canonical layout)
  const H_ROOT_DICT = 'C';
  const H_GROUP_DICT = 'D';
  const H_PLOT_DICT = 'E';
  const H_PLOT_PLACEHOLDER = 'F';
  const H_MODEL_BR = '1F';
  const H_PAPER_BR = '1B';

  const body = [];
  const b = (code, val) => { body.push(String(code), String(val)); };

  // CLASSES (empty)
  b(0, 'SECTION'); b(2, 'CLASSES'); b(0, 'ENDSEC');

  // TABLES
  b(0, 'SECTION'); b(2, 'TABLES');

  // VPORT table
  const hVportTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'VPORT'); b(5, hVportTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 1);
  b(0, 'VPORT'); b(5, allocHandle()); b(330, hVportTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbViewportTableRecord');
  b(2, '*Active'); b(70, 0);
  b(10, 0.0); b(20, 0.0); b(11, 1.0); b(21, 1.0);
  b(12, viewCx.toFixed(1)); b(22, viewCy.toFixed(1));
  b(40, viewH.toFixed(1)); b(41, 1.6);
  b(0, 'ENDTAB');

  // LTYPE table (ByBlock, ByLayer, CONTINUOUS, DASHED, CENTER)
  const hLtypeTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'LTYPE'); b(5, hLtypeTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 5);
  const addLtype = (name, desc, elems = []) => {
    const totalLen = elems.reduce((s, v) => s + Math.abs(v), 0);
    b(0, 'LTYPE'); b(5, allocHandle()); b(330, hLtypeTbl);
    b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbLinetypeTableRecord');
    b(2, name); b(70, 0); b(3, desc); b(72, 65); b(73, elems.length); b(40, totalLen.toFixed(1));
    for (const el of elems) { b(49, el.toFixed(1)); b(74, 0); }
  };
  addLtype('ByBlock', '');
  addLtype('ByLayer', '');
  addLtype('CONTINUOUS', 'Solid line');
  addLtype('DASHED', 'Dashed __ __ __', [12, -6]);
  addLtype('CENTER', 'Center ____ _ ____', [25, -5, 5, -5]);
  b(0, 'ENDTAB');

  // LAYER table
  const hLayerTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'LAYER'); b(5, hLayerTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, layers.length);
  for (const lyr of layers) {
    b(0, 'LAYER'); b(5, allocHandle()); b(330, hLayerTbl);
    b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbLayerTableRecord');
    b(2, lyr.name); b(70, 0); b(62, lyr.color); b(6, lyr.linetype || 'CONTINUOUS');
    b(290, 1); b(370, -3); b(390, H_PLOT_PLACEHOLDER);
  }
  b(0, 'ENDTAB');

  // STYLE table
  const hStyleTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'STYLE'); b(5, hStyleTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 2);
  b(0, 'STYLE'); b(5, allocHandle()); b(330, hStyleTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbTextStyleTableRecord');
  b(2, 'STANDARD'); b(70, 0); b(40, 0.0); b(41, 1.0); b(50, 0.0); b(71, 0); b(42, 100.0); b(3, 'txt'); b(4, '');
  b(0, 'STYLE'); b(5, allocHandle()); b(330, hStyleTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbTextStyleTableRecord');
  b(2, 'AI_THAI'); b(70, 0); b(40, 0.0); b(41, 1.0); b(50, 0.0); b(71, 0); b(42, 100.0); b(3, 'tahoma.ttf'); b(4, '');
  b(0, 'ENDTAB');

  // VIEW & UCS (empty required tables)
  for (const tbl of ['VIEW', 'UCS']) {
    const hT = allocHandle();
    b(0, 'TABLE'); b(2, tbl); b(5, hT); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 0); b(0, 'ENDTAB');
  }

  // APPID table
  const hAppTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'APPID'); b(5, hAppTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 1);
  b(0, 'APPID'); b(5, allocHandle()); b(330, hAppTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbRegAppTableRecord');
  b(2, 'ACAD'); b(70, 0);
  b(0, 'ENDTAB');

  // DIMSTYLE table
  const hDimTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'DIMSTYLE'); b(5, hDimTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 1); b(100, 'AcDbDimStyleTable');
  b(0, 'DIMSTYLE'); b(105, allocHandle()); b(330, hDimTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbDimStyleTableRecord');
  b(2, 'STANDARD'); b(70, 0);
  b(0, 'ENDTAB');

  // BLOCK_RECORD table
  const hBrTbl = allocHandle();
  b(0, 'TABLE'); b(2, 'BLOCK_RECORD'); b(5, hBrTbl); b(330, '0'); b(100, 'AcDbSymbolTable'); b(70, 2);
  b(0, 'BLOCK_RECORD'); b(5, H_MODEL_BR); b(330, hBrTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbBlockTableRecord'); b(2, '*Model_Space');
  b(0, 'BLOCK_RECORD'); b(5, H_PAPER_BR); b(330, hBrTbl); b(100, 'AcDbSymbolTableRecord'); b(100, 'AcDbBlockTableRecord'); b(2, '*Paper_Space');
  b(0, 'ENDTAB');
  b(0, 'ENDSEC');

  // BLOCKS
  b(0, 'SECTION'); b(2, 'BLOCKS');
  const addEmptyBlock = (name, ownerH, isPaper = false) => {
    b(0, 'BLOCK'); b(5, allocHandle()); b(330, ownerH); b(100, 'AcDbEntity');
    if (isPaper) b(67, 1);
    b(8, '0'); b(100, 'AcDbBlockBegin'); b(2, name); b(70, 0); b(10, 0.0); b(20, 0.0); b(30, 0.0); b(3, name); b(1, '');
    b(0, 'ENDBLK'); b(5, allocHandle()); b(330, ownerH); b(100, 'AcDbEntity');
    if (isPaper) b(67, 1);
    b(8, '0'); b(100, 'AcDbBlockEnd');
  };
  addEmptyBlock('*Model_Space', H_MODEL_BR, false);
  addEmptyBlock('*Paper_Space', H_PAPER_BR, true);
  b(0, 'ENDSEC');

  // ENTITIES (Modern LWPOLYLINE, LINE, CIRCLE, TEXT with valid handles & subclass markers!)
  b(0, 'SECTION'); b(2, 'ENTITIES');

  const addLineModern = (layer, x1, y1, x2, y2, ltype) => {
    b(0, 'LINE'); b(5, allocHandle()); b(330, H_MODEL_BR);
    b(100, 'AcDbEntity'); b(8, layer);
    if (ltype) b(6, ltype);
    b(100, 'AcDbLine');
    b(10, x1); b(20, y1); b(30, 0);
    b(11, x2); b(21, y2); b(31, 0);
  };

  const addLwPolyModern = (layer, pts, closed, ltype) => {
    b(0, 'LWPOLYLINE'); b(5, allocHandle()); b(330, H_MODEL_BR);
    b(100, 'AcDbEntity'); b(8, layer);
    if (ltype) b(6, ltype);
    b(100, 'AcDbPolyline');
    b(90, pts.length);
    b(70, closed ? 1 : 0);
    for (let i = 0; i < pts.length; i++) {
      b(10, pts[i][0]);
      b(20, pts[i][1]);
    }
  };

  const addTextModern = (layer, x, y, height, txt, rotation = 0) => {
    b(0, 'TEXT'); b(5, allocHandle()); b(330, H_MODEL_BR);
    b(100, 'AcDbEntity'); b(8, layer);
    b(100, 'AcDbText');
    b(10, x); b(20, y); b(30, 0);
    b(40, height || 100);
    b(1, toAutoCadUnicode(txt, false));
    if (rotation) b(50, Number(rotation));
    b(7, 'AI_THAI');
    b(100, 'AcDbText');
  };

  for (const e of entities) {
    const layer = e.layer || 'S-CONC';
    const lt = e.linetype || null;
    if (e.type === 'LINE') {
      addLineModern(layer, e.x1, e.y1, e.x2, e.y2, lt);
    } else if (e.type === 'RECT') {
      const { x, y, w, h } = e;
      addLwPolyModern(layer, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, lt);
    } else if (e.type === 'CIRCLE') {
      b(0, 'CIRCLE'); b(5, allocHandle()); b(330, H_MODEL_BR);
      b(100, 'AcDbEntity'); b(8, layer); if (lt) b(6, lt);
      b(100, 'AcDbCircle');
      b(10, e.cx); b(20, e.cy); b(30, 0); b(40, e.r);
    } else if (e.type === 'POLYLINE' && Array.isArray(e.points) && e.points.length >= 2) {
      addLwPolyModern(layer, e.points, Boolean(e.closed), lt);
    } else if (e.type === 'TEXT') {
      addTextModern(layer, e.x, e.y, e.height, e.text, e.rotation || 0);
    } else if (e.type === 'DIM') {
      const dx = e.x2 - e.x1, dy = e.y2 - e.y1, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len, off = Number(e.offset) || -250;
      const px1 = e.x1 + nx * off, py1 = e.y1 + ny * off, px2 = e.x2 + nx * off, py2 = e.y2 + ny * off;
      addLineModern(layer, e.x1, e.y1, px1, py1);
      addLineModern(layer, e.x2, e.y2, px2, py2);
      addLineModern(layer, px1, py1, px2, py2);
      const tick = 45;
      addLineModern(layer, px1 - tick, py1 - tick, px1 + tick, py1 + tick);
      addLineModern(layer, px2 - tick, py2 - tick, px2 + tick, py2 + tick);
      addTextModern(layer, (px1 + px2) / 2, (py1 + py2) / 2 + 45, Math.max(40, Math.min(120, len * 0.06)), e.text || `${(len / 1000).toFixed(2)}`, 0);
    }
  }
  b(0, 'ENDSEC');

  // OBJECTS (Required root dictionary, ACAD_GROUP, ACAD_PLOTSTYLENAME & ACDBPLACEHOLDER)
  b(0, 'SECTION'); b(2, 'OBJECTS');
  b(0, 'DICTIONARY'); b(5, H_ROOT_DICT); b(330, '0'); b(100, 'AcDbDictionary'); b(281, 1);
  b(3, 'ACAD_GROUP'); b(350, H_GROUP_DICT);
  b(3, 'ACAD_PLOTSTYLENAME'); b(350, H_PLOT_DICT);
  b(0, 'DICTIONARY'); b(5, H_GROUP_DICT); b(330, H_ROOT_DICT); b(100, 'AcDbDictionary'); b(281, 1);
  b(0, 'ACDBDICTIONARYWDFLT'); b(5, H_PLOT_DICT); b(330, H_ROOT_DICT); b(100, 'AcDbDictionary'); b(281, 1);
  b(3, 'Normal'); b(350, H_PLOT_PLACEHOLDER); b(100, 'AcDbDictionaryWithDefault'); b(340, H_PLOT_PLACEHOLDER);
  b(0, 'ACDBPLACEHOLDER'); b(5, H_PLOT_PLACEHOLDER); b(330, H_PLOT_DICT);
  b(0, 'ENDSEC');
  b(0, 'EOF');

  // Prepend HEADER with exact $HANDSEED > max used handle!
  const handSeed = (nextHandle + 16).toString(16).toUpperCase();
  p(0, 'SECTION'); p(2, 'HEADER');
  p(9, '$ACADVER'); p(1, verMeta.code);
  p(9, '$DWGCODEPAGE'); p(3, 'ANSI_874');
  p(9, '$INSUNITS'); p(70, 4);
  p(9, '$MEASUREMENT'); p(70, 1);
  p(9, '$LTSCALE'); p(40, 20);
  p(9, '$HANDSEED'); p(5, handSeed);
  p(9, '$EXTMIN'); p(10, minX.toFixed(1)); p(20, minY.toFixed(1)); p(30, 0);
  p(9, '$EXTMAX'); p(10, maxX.toFixed(1)); p(20, maxY.toFixed(1)); p(30, 0);
  p(0, 'ENDSEC');

  return [...out, ...body].join('\r\n');
}

// =========================================================================
// 6. Export AutoLISP Live Drawing Script (.lsp) - Uses entmake (Zero OSNAP Error!)
//    Includes STYLE AI_THAI (tahoma.ttf) + \U+XXXX Thai Unicode + Rotation!
// =========================================================================
export function generateAutoLisp(job, { autoExecute = false } = {}) {
  const layers = job.layers && job.layers.length > 0 ? job.layers : DEFAULT_CAD_LAYERS;
  const entities = Array.isArray(job.entities) ? job.entities : [];
  const esc = (s) => toAutoCadUnicode(s, true);

  const lines = [];
  lines.push(';;; =========================================================================');
  lines.push(`;;; AutoCAD Live AI Drawing: ${esc(job.title || 'CAD AI Job')}`);
  lines.push(`;;; Job ID: ${esc(job.id || 'live')} | Scale: ${esc(job.scale || '1:50')} | Entities: ${entities.length}`);
  lines.push(';;; Generated by Yutthakan AI CAD Studio (entmake engine - Thai Unicode & OSNAP safe)');
  lines.push(';;; =========================================================================');
  lines.push('(defun ai-cad-mk-layer (name col)');
  lines.push('  (if (not (tblsearch "LAYER" name))');
  lines.push('    (entmake (list (cons 0 "LAYER") (cons 100 "AcDbSymbolTableRecord") (cons 100 "AcDbLayerTableRecord") (cons 2 name) (cons 70 0) (cons 62 col) (cons 6 "CONTINUOUS")))');
  lines.push('  )');
  lines.push(')');
  lines.push('(defun ai-cad-mk-style ()');
  lines.push('  (if (not (tblsearch "STYLE" "AI_THAI"))');
  lines.push('    (entmake (list (cons 0 "STYLE") (cons 100 "AcDbSymbolTableRecord") (cons 100 "AcDbTextStyleTableRecord") (cons 2 "AI_THAI") (cons 70 0) (cons 40 0.0) (cons 41 1.0) (cons 50 0.0) (cons 71 0) (cons 42 100.0) (cons 3 "tahoma.ttf") (cons 4 "")))');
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
  lines.push('(defun ai-cad-pline (lyr pts closedFlag ox oy / ent)');
  lines.push('  (setq ent (list (cons 0 "LWPOLYLINE") (cons 100 "AcDbEntity") (cons 8 lyr) (cons 100 "AcDbPolyline") (cons 90 (length pts)) (cons 70 (if closedFlag 1 0))))');
  lines.push('  (foreach pt pts (setq ent (append ent (list (list 10 (+ ox (car pt)) (+ oy (cadr pt)))))))');
  lines.push('  (entmake ent)');
  lines.push(')');
  lines.push('(defun ai-cad-text (lyr x y h rotDeg txt ox oy)');
  lines.push('  (entmake (list (cons 0 "TEXT") (cons 8 lyr) (cons 7 "AI_THAI") (list 10 (+ ox x) (+ oy y) 0.0) (cons 40 h) (cons 50 (* rotDeg (/ pi 180.0))) (cons 1 txt)))');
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
  lines.push('  (ai-cad-text lyr (/ (+ px1 px2) 2.0) (+ (/ (+ py1 py2) 2.0) 40.0) (max 40.0 (min 110.0 (* len 0.055))) 0.0 txt ox oy)');
  lines.push(')');
  lines.push('');
  lines.push('(defun ai-cad-draw-current (basePt / ox oy)');
  lines.push('  (setq ox (float (car basePt)) oy (float (cadr basePt)))');
  lines.push(`  (princ "\\n[AI CAD] Drawing live (${entities.length} entities including Thai/English text)...")`);
  lines.push('  (ai-cad-mk-style)');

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
    } else if (e.type === 'POLYLINE' && Array.isArray(e.points) && e.points.length >= 2) {
      const ptsLsp = e.points.map(pt => `(${Number(pt[0]).toFixed(2)} ${Number(pt[1]).toFixed(2)})`).join(' ');
      lines.push(`  (ai-cad-pline "${lyr}" '(${ptsLsp}) ${e.closed ? 'T' : 'nil'} ox oy)`);
    } else if (e.type === 'TEXT') {
      lines.push(`  (ai-cad-text "${lyr}" ${Number(e.x).toFixed(2)} ${Number(e.y).toFixed(2)} ${Number(e.height || 100).toFixed(2)} ${Number(e.rotation || 0).toFixed(2)} "${esc(e.text)}" ox oy)`);
    } else if (e.type === 'DIM') {
      const len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
      const lbl = esc(e.text || `${(len / 1000).toFixed(2)}`);
      lines.push(`  (ai-cad-dim "${lyr}" ${Number(e.x1).toFixed(2)} ${Number(e.y1).toFixed(2)} ${Number(e.x2).toFixed(2)} ${Number(e.y2).toFixed(2)} ${Number(e.offset || -250).toFixed(2)} "${lbl}" ox oy)`);
    }
  }

  lines.push('  (command "._ZOOM" "_E")');
  lines.push(`  (princ "\\n[OK] AI CAD Drawing Complete! Entities: ${entities.length}\\n")`);
  lines.push('  (princ)');
  lines.push(')');
  lines.push('');
  lines.push('(defun c:AI_RUN_JOB (/ pt)');
  lines.push('  (setq pt (getpoint "\\nClick insertion point in AutoCAD (Enter = 0,0): "))');
  lines.push('  (if (null pt) (setq pt (list 0.0 0.0 0.0)))');
  lines.push('  (ai-cad-draw-current pt)');
  lines.push(')');

  if (autoExecute) {
    lines.push('(ai-cad-draw-current (if (boundp (quote *ai-cad-base-pt*)) *ai-cad-base-pt* (list 0.0 0.0 0.0)))');
  } else {
    lines.push('(princ "\\n[OK] Loaded AI CAD script. Type AI_RUN_JOB to draw!\\n")');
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
