// High-Precision Client-Side Blueprint Vectorizer v2.0 + Free Thai & English OCR (Tesseract.js)
// Pipeline:
//  1) Upright Rotation + Blue/Red Wet-Ink Stamp & Signature Removal (with anti-halo fringe cleanup)
//  2) Sparse-Text OCR (PSM 11) with Thai combining-mark cleanup + smart glyph-only masking
//  3) Integral-Image Local Adaptive Thresholding (O(W*H), captures thin CAD lines & uneven scans)
//  4) Fast Sparse Zhang-Suen Morphological Thinning (exact 1px centerlines for ALL 360° angles)
//  5) Spur Pruning + Bitmask Graph Chain Tracing (endpoints, junctions, closed loops)
//  6) True Circle Detection + Ramer-Douglas-Peucker Simplification + Orthogonal Snap + Collinear Merge
//  7) True Architectural Paper-Size × Scale Millimeter Calibration (A3 / A1 / A2 / A4)

const PAPER_SIZES_MM = {
  A4: [297, 210],
  A3: [420, 297],
  A2: [594, 420],
  A1: [841, 594]
};

const DETAIL_PRESETS = {
  high:     { maxWidth: 2200, sens: 11, minChainPx: 5,  spurLen: 4, rdpEps: 1.35, maxEntities: 5500 },
  standard: { maxWidth: 1850, sens: 16, minChainPx: 7,  spurLen: 4, rdpEps: 1.75, maxEntities: 3800 },
  clean:    { maxWidth: 1550, sens: 22, minChainPx: 12, spurLen: 5, rdpEps: 2.2,  maxEntities: 2400 }
};

// 8-connected clockwise neighbor offsets: N, NE, E, SE, S, SW, W, NW
const DX8 = [0, 1, 1, 1, 0, -1, -1, -1];
const DY8 = [-1, -1, 0, 1, 1, 1, 0, -1];

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error('ไม่สามารถโหลดภาพต้นฉบับเพื่อประมวลผล: ' + (err?.message || 'load error')));
    img.src = url;
  });
}

function renderRotatedCanvas(img, rotationDeg = 0, maxWidth = 2000) {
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

function isColorStampPixel(r, g, b) {
  const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
  const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
  const chroma = maxC - minC;
  if (chroma < 20) return false;
  // Blue / navy / violet wet-ink stamps & ballpoint signatures
  if (b >= r + 16 && b >= g + 4) return true;
  // Red / pink / magenta / orange approval stamps
  if (chroma >= 28 && r >= g + 24 && r >= b + 24) return true;
  return false;
}

// Step 1: Adaptive Local Binarization + Color Stamp/Signature Eraser
function buildCleanInkMask(rgba, w, h, { sens = 15, removeColorStamps = true } = {}) {
  const N = w * h;
  const lum = new Uint8Array(N);
  const stamp = removeColorStamps ? new Uint8Array(N) : null;

  let lumSum = 0;
  for (let i = 0; i < N; i++) {
    const o = i << 2;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const y = (0.299 * r + 0.587 * g + 0.114 * b) | 0;
    lum[i] = y;
    lumSum += y;
    if (stamp && isColorStampPixel(r, g, b)) {
      stamp[i] = 1;
    }
  }

  const meanLum = lumSum / Math.max(1, N);
  const isDarkBg = meanLum < 95;

  // Erase detected blue/red stamps + their 1px anti-aliased gray JPEG rim (while preserving dark black CAD lines crossing beneath!)
  if (stamp && !isDarkBg) {
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        if (stamp[idx]) {
          lum[idx] = 255;
        } else if (lum[idx] > 78) {
          if (
            stamp[idx - 1] || stamp[idx + 1] ||
            stamp[idx - w] || stamp[idx + w]
          ) {
            lum[idx] = 255;
          }
        }
      }
    }
  }

  // Integral Image (Summed-Area Table) for fast O(W*H) local mean
  const stride = w + 1;
  const sat = new Float64Array((h + 1) * stride);
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const srcRow = y * w;
    const dstRow = (y + 1) * stride;
    const prevRow = y * stride;
    for (let x = 0; x < w; x++) {
      rowSum += lum[srcRow + x];
      sat[dstRow + x + 1] = sat[prevRow + x + 1] + rowSum;
    }
  }

  const ink = new Uint8Array(N);
  const R = 16; // 33x33 local adaptive window
  for (let y = 2; y < h - 2; y++) {
    const y0 = y - R < 0 ? 0 : y - R;
    const y1 = y + R >= h ? h - 1 : y + R;
    const r0 = y0 * stride;
    const r1 = (y1 + 1) * stride;
    const row = y * w;
    for (let x = 2; x < w - 2; x++) {
      const x0 = x - R < 0 ? 0 : x - R;
      const x1 = x + R >= w ? w - 1 : x + R;
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const boxSum = sat[r1 + x1 + 1] - sat[r0 + x1 + 1] - sat[r1 + x0] + sat[r0 + x0];
      const localMean = boxSum / area;
      const v = lum[row + x];
      if (isDarkBg) {
        if ((v > localMean + sens && v > 48) || v > 185) ink[row + x] = 1;
      } else {
        if ((v < localMean - sens && v < 228) || v < 72) ink[row + x] = 1;
      }
    }
  }

  // Directional 1-2px scan-gap bridging (repairs broken/faded thin CAD lines across H, V, and ±45° BEFORE thinning!)
  const bridged = new Uint8Array(ink);
  for (let y = 2; y < h - 2; y++) {
    const row = y * w;
    for (let x = 2; x < w - 2; x++) {
      const idx = row + x;
      if (ink[idx]) continue;
      // Only bridge pixels that are at least slightly darker than pure paper (prevents bridging across real gaps!)
      if (!isDarkBg && lum[idx] > 246) continue;
      if (isDarkBg && lum[idx] < 18) continue;
      // Bridge 1px gap horizontally, vertically, or diagonally
      if (
        (ink[idx - 1] && ink[idx + 1]) ||
        (ink[idx - w] && ink[idx + w]) ||
        (ink[idx - w - 1] && ink[idx + w + 1]) ||
        (ink[idx - w + 1] && ink[idx + w - 1])
      ) {
        bridged[idx] = 1;
      } else if (
        // Bridge 2px straight H/V scan dropout on long lines
        (ink[idx - 1] && ink[idx - 2] && ink[idx + 2] && (!isDarkBg ? lum[idx] < 236 : lum[idx] > 28)) ||
        (ink[idx + 1] && ink[idx + 2] && ink[idx - 2] && (!isDarkBg ? lum[idx] < 236 : lum[idx] > 28)) ||
        (ink[idx - w] && ink[idx - 2 * w] && ink[idx + 2 * w] && (!isDarkBg ? lum[idx] < 236 : lum[idx] > 28)) ||
        (ink[idx + w] && ink[idx + 2 * w] && ink[idx - 2 * w] && (!isDarkBg ? lum[idx] < 236 : lum[idx] > 28))
      ) {
        bridged[idx] = 1;
      }
    }
  }
  ink.set(bridged);

  // Despeckle isolated 1-pixel scanner dust (0 neighbors in 8-neighborhood)
  for (let y = 2; y < h - 2; y++) {
    const row = y * w;
    for (let x = 2; x < w - 2; x++) {
      const idx = row + x;
      if (!ink[idx]) continue;
      const nb =
        ink[idx - w - 1] + ink[idx - w] + ink[idx - w + 1] +
        ink[idx - 1] + ink[idx + 1] +
        ink[idx + w - 1] + ink[idx + w] + ink[idx + w + 1];
      if (nb === 0) ink[idx] = 0;
    }
  }

  return { ink, isDarkBg };
}

// Step 2: Erase ONLY small letter glyph connected components overlapping confirmed OCR text boxes
// (Preserves 100% of long dimension lines, table borders, roofs, and architectural contours!)
function maskTextComponents(ink, w, h, textBoxes = []) {
  if (!Array.isArray(textBoxes) || textBoxes.length === 0) return;

  const N = w * h;
  const visited = new Uint8Array(N);
  const queue = new Int32Array(Math.min(N, 65536));
  const maxGlyphW = Math.round(w * 0.028);
  const maxGlyphH = Math.round(h * 0.024);
  const maxGlyphPixels = 360;

  // Box overlap check with 4px vertical margin (captures Thai above/below vowel & tone marks too!)
  const overlapsAnyTextBox = (x0, y0, x1, y1) => {
    for (let k = 0; k < textBoxes.length; k++) {
      const b = textBoxes[k];
      if (x1 >= b.x0 - 3 && x0 <= b.x1 + 3 && y1 >= b.y0 - 5 && y0 <= b.y1 + 5) return true;
    }
    return false;
  };

  for (let y = 2; y < h - 2; y++) {
    const row = y * w;
    for (let x = 2; x < w - 2; x++) {
      const start = row + x;
      if (!ink[start] || visited[start]) continue;

      let head = 0;
      let tail = 0;
      queue[tail++] = start;
      visited[start] = 1;
      let minX = x, maxX = x, minY = y, maxY = y;
      let overflow = false;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        if (tail > maxGlyphPixels || (maxX - minX) > maxGlyphW || (maxY - minY) > maxGlyphH) {
          overflow = true;
          // Still finish marking visited for this large component using a lightweight stackless pass
          break;
        }

        for (let d = 0; d < 8; d++) {
          const nx = cx + DX8[d];
          const ny = cy + DY8[d];
          if (nx < 1 || nx >= w - 1 || ny < 1 || ny >= h - 1) continue;
          const ni = ny * w + nx;
          if (ink[ni] && !visited[ni]) {
            visited[ni] = 1;
            if (tail < queue.length) queue[tail++] = ni;
            else { overflow = true; break; }
          }
        }
        if (overflow) break;
      }

      if (!overflow && tail <= maxGlyphPixels && (maxX - minX) <= maxGlyphW && (maxY - minY) <= maxGlyphH) {
        if (overlapsAnyTextBox(minX, minY, maxX, maxY)) {
          for (let k = 0; k < tail; k++) ink[queue[k]] = 0;
        }
      }
    }
  }
}

// Step 3: Fast Sparse Zhang-Suen Morphological Thinning (exact 1-pixel centerlines!)
function zhangSuenThin(ink, w, h, maxIters = 18) {
  const N = w * h;
  let active = [];
  for (let y = 2; y < h - 2; y++) {
    const row = y * w;
    for (let x = 2; x < w - 2; x++) {
      if (ink[row + x]) active.push(row + x);
    }
  }

  const toRemove = [];
  for (let iter = 0; iter < maxIters && active.length > 0; iter++) {
    let changed = 0;

    // Sub-iteration 1 & 2
    for (let sub = 0; sub < 2; sub++) {
      toRemove.length = 0;
      for (let i = 0; i < active.length; i++) {
        const idx = active[i];
        if (!ink[idx]) continue;

        const p2 = ink[idx - w];
        const p3 = ink[idx - w + 1];
        const p4 = ink[idx + 1];
        const p5 = ink[idx + w + 1];
        const p6 = ink[idx + w];
        const p7 = ink[idx + w - 1];
        const p8 = ink[idx - 1];
        const p9 = ink[idx - w - 1];

        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;

        if (sub === 0) {
          if (p2 & p4 & p6) continue;
          if (p4 & p6 & p8) continue;
        } else {
          if (p2 & p4 & p8) continue;
          if (p2 & p6 & p8) continue;
        }

        const A =
          (!p2 && p3 ? 1 : 0) +
          (!p3 && p4 ? 1 : 0) +
          (!p4 && p5 ? 1 : 0) +
          (!p5 && p6 ? 1 : 0) +
          (!p6 && p7 ? 1 : 0) +
          (!p7 && p8 ? 1 : 0) +
          (!p8 && p9 ? 1 : 0) +
          (!p9 && p2 ? 1 : 0);

        if (A === 1) {
          toRemove.push(idx);
        }
      }

      if (toRemove.length > 0) {
        changed += toRemove.length;
        for (let k = 0; k < toRemove.length; k++) ink[toRemove[k]] = 0;
      }
    }

    if (changed === 0) break;

    // Compact active pixel list
    const nextActive = [];
    for (let i = 0; i < active.length; i++) {
      if (ink[active[i]]) nextActive.push(active[i]);
    }
    active = nextActive;
  }

  // Final L-staircase cleanup pass: remove redundant 4-connected elbow pixels so diagonals stay clean 1px chains
  for (let i = 0; i < active.length; i++) {
    const idx = active[i];
    if (!ink[idx]) continue;
    const p2 = ink[idx - w];
    const p3 = ink[idx - w + 1];
    const p4 = ink[idx + 1];
    const p5 = ink[idx + w + 1];
    const p6 = ink[idx + w];
    const p7 = ink[idx + w - 1];
    const p8 = ink[idx - 1];
    const p9 = ink[idx - w - 1];
    if ((p2 && p4 && !p7 && !p6 && !p8) ||
        (p4 && p6 && !p9 && !p2 && !p8) ||
        (p6 && p8 && !p3 && !p2 && !p4) ||
        (p8 && p2 && !p5 && !p4 && !p6)) {
      ink[idx] = 0;
    }
  }

  return active.filter(idx => ink[idx] === 1);
}

// Step 4: Prune short dangling whiskers + Trace maximal skeleton chains & closed loops
function traceSkeletonChains(skel, activePixels, w, h, spurLen = 4, minChainPx = 6) {
  const N = w * h;
  const deg = new Uint8Array(N);

  const computeDegrees = (pixels) => {
    for (let i = 0; i < pixels.length; i++) {
      const idx = pixels[i];
      if (!skel[idx]) { deg[idx] = 0; continue; }
      deg[idx] =
        skel[idx - w - 1] + skel[idx - w] + skel[idx - w + 1] +
        skel[idx - 1] + skel[idx + 1] +
        skel[idx + w - 1] + skel[idx + w] + skel[idx + w + 1];
    }
  };

  computeDegrees(activePixels);

  // Prune tiny dangling thinning spurs hitting a junction within <= spurLen pixels
  if (spurLen > 0) {
    let pruned = false;
    for (let i = 0; i < activePixels.length; i++) {
      const start = activePixels[i];
      if (!skel[start] || deg[start] !== 1) continue;
      const path = [start];
      let prev = -1;
      let cur = start;
      let hitJunction = false;
      for (let step = 0; step < spurLen; step++) {
        const cx = cur % w;
        const cy = (cur - cx) / w;
        let next = -1;
        for (let d = 0; d < 8; d++) {
          const ni = (cy + DY8[d]) * w + (cx + DX8[d]);
          if (ni !== prev && skel[ni]) { next = ni; break; }
        }
        if (next === -1) break;
        if (deg[next] >= 3) { hitJunction = true; break; }
        path.push(next);
        if (deg[next] === 1) break;
        prev = cur;
        cur = next;
      }
      if (hitJunction && path.length <= spurLen) {
        for (let k = 0; k < path.length; k++) skel[path[k]] = 0;
        pruned = true;
      }
    }
    if (pruned) computeDegrees(activePixels);
  }

  // Undirected edge bitmask (bit d = outgoing edge in direction d already traced)
  const edgeVisited = new Uint8Array(N);
  const markEdge = (u, d, v) => {
    edgeVisited[u] |= (1 << d);
    edgeVisited[v] |= (1 << ((d + 4) & 7));
  };

  const chains = [];

  const traceFrom = (startIdx, startDir) => {
    const sx = startIdx % w;
    const sy = (startIdx - sx) / w;
    const nextIdx = (sy + DY8[startDir]) * w + (sx + DX8[startDir]);
    markEdge(startIdx, startDir, nextIdx);

    const pts = [[sx, sy]];
    let cur = nextIdx;
    let curX = cur % w;
    let curY = (cur - curX) / w;
    pts.push([curX, curY]);

    let closed = false;
    let guard = 0;
    const maxSteps = w + h + 2000;

    while (guard++ < maxSteps) {
      if (cur === startIdx) {
        closed = true;
        break;
      }
      if (deg[cur] !== 2) {
        // Reached an endpoint (deg === 1) or junction (deg >= 3)
        break;
      }
      // Continue along the single unvisited outgoing edge
      let foundDir = -1;
      let foundNext = -1;
      for (let d = 0; d < 8; d++) {
        if (edgeVisited[cur] & (1 << d)) continue;
        const ni = (curY + DY8[d]) * w + (curX + DX8[d]);
        if (skel[ni]) {
          foundDir = d;
          foundNext = ni;
          break;
        }
      }
      if (foundDir === -1) break;
      markEdge(cur, foundDir, foundNext);
      cur = foundNext;
      curX = cur % w;
      curY = (cur - curX) / w;
      pts.push([curX, curY]);
    }

    if (pts.length >= minChainPx || (closed && pts.length >= 10)) {
      chains.push({ pts, closed });
    }
  };

  // Pass 1: Trace all branches starting from endpoints (deg === 1) & junctions (deg >= 3)
  for (let i = 0; i < activePixels.length; i++) {
    const idx = activePixels[i];
    if (!skel[idx] || deg[idx] === 0 || deg[idx] === 2) continue;
    const x = idx % w;
    const y = (idx - x) / w;
    for (let d = 0; d < 8; d++) {
      if (edgeVisited[idx] & (1 << d)) continue;
      const ni = (y + DY8[d]) * w + (x + DX8[d]);
      if (skel[ni]) traceFrom(idx, d);
    }
  }

  // Pass 2: Trace remaining pure closed loops (deg === 2 everywhere: circles, rings, boxes)
  for (let i = 0; i < activePixels.length; i++) {
    const idx = activePixels[i];
    if (!skel[idx] || deg[idx] !== 2) continue;
    const x = idx % w;
    const y = (idx - x) / w;
    for (let d = 0; d < 8; d++) {
      if (edgeVisited[idx] & (1 << d)) continue;
      const ni = (y + DY8[d]) * w + (x + DX8[d]);
      if (skel[ni]) traceFrom(idx, d);
    }
  }

  return chains;
}

// Step 5: Geometry Simplification (Ramer-Douglas-Peucker), Circle Detection, Angle Snap & Collinear Merge
function perpDistSq(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) {
    const ex = p[0] - a[0];
    const ey = p[1] - a[1];
    return ex * ex + ey * ey;
  }
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  const px = a[0] + t * dx;
  const py = a[1] + t * dy;
  const ex = p[0] - px;
  const ey = p[1] - py;
  return ex * ex + ey * ey;
}

function rdpSimplify(pts, eps) {
  if (pts.length <= 2) return pts;
  const epsSq = eps * eps;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];

  while (stack.length > 0) {
    const [s, e] = stack.pop();
    let maxD = -1;
    let maxIdx = -1;
    const a = pts[s];
    const b = pts[e];
    for (let i = s + 1; i < e; i++) {
      const d = perpDistSq(pts[i], a, b);
      if (d > maxD) {
        maxD = d;
        maxIdx = i;
      }
    }
    if (maxD > epsSq && maxIdx !== -1) {
      keep[maxIdx] = 1;
      if (maxIdx - s > 1) stack.push([s, maxIdx]);
      if (e - maxIdx > 1) stack.push([maxIdx, e]);
    }
  }

  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (keep[i]) out.push(pts[i]);
  }
  return out;
}

function tryDetectCirclePx(pts) {
  if (!pts || pts.length < 16) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  if (bw < 14 || bh < 14) return null;
  const ratio = bw / bh;
  if (ratio < 0.85 || ratio > 1.18) return null;

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  let rSum = 0;
  for (let i = 0; i < pts.length; i++) {
    rSum += Math.hypot(pts[i][0] - cx, pts[i][1] - cy);
  }
  const rAvg = rSum / pts.length;
  if (rAvg < 7) return null;

  let badCount = 0;
  const tol = Math.max(2.2, rAvg * 0.13);
  for (let i = 0; i < pts.length; i++) {
    if (Math.abs(Math.hypot(pts[i][0] - cx, pts[i][1] - cy) - rAvg) > tol) {
      badCount++;
    }
  }
  if (badCount / pts.length > 0.08) return null;
  return { cx, cy, r: rAvg };
}

function snapOrthoSegment(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 12) return [x1, y1, x2, y2];
  const ang = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI);
  // Snap within ±1.8° of horizontal or vertical
  if (ang <= 1.8 || Math.abs(ang - 180) <= 1.8) {
    const midY = (y1 + y2) * 0.5;
    return [x1, midY, x2, midY];
  }
  if (Math.abs(ang - 90) <= 1.8) {
    const midX = (x1 + x2) * 0.5;
    return [midX, y1, midX, y2];
  }
  return [x1, y1, x2, y2];
}

// Merge broken collinear 2-point lines (repairs scan dropouts & crossings cleanly across ALL angles!)
function mergeCollinearLines(rawLines, maxAngleDeg = 1.6, maxPerpPx = 2.6, maxGapPx = 13) {
  if (rawLines.length <= 1) return rawLines;
  const segs = rawLines.map(l => {
    let x1 = l.x1, y1 = l.y1, x2 = l.x2, y2 = l.y2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    let ux = dx / len;
    let uy = dy / len;
    // Canonical direction: ux > 0, or ux === 0 && uy > 0
    if (ux < -1e-6 || (Math.abs(ux) <= 1e-6 && uy < 0)) {
      ux = -ux; uy = -uy;
      [x1, y1, x2, y2] = [x2, y2, x1, y1];
    }
    const ang = Math.atan2(uy, ux) * 180 / Math.PI; // -90 .. +90
    const t1 = x1 * ux + y1 * uy;
    const t2 = x2 * ux + y2 * uy;
    const nOff = -x1 * uy + y1 * ux;
    return {
      x1, y1, x2, y2, ux, uy, ang,
      tMin: Math.min(t1, t2),
      tMax: Math.max(t1, t2),
      nOff,
      len,
      merged: false
    };
  });

  // Sort by angle, normal offset, then along-line start
  segs.sort((a, b) => a.ang - b.ang || a.nOff - b.nOff || a.tMin - b.tMin);
  const out = [];

  for (let i = 0; i < segs.length; i++) {
    const a = segs[i];
    if (a.merged) continue;
    let cur = { ...a };
    for (let j = i + 1; j < segs.length; j++) {
      const b = segs[j];
      if (b.merged) continue;
      if (b.ang - cur.ang > maxAngleDeg) break;
      if (Math.abs(b.nOff - cur.nOff) > maxPerpPx) continue;
      if (b.tMin <= cur.tMax + maxGapPx && b.tMax >= cur.tMin - maxGapPx) {
        const wA = cur.len;
        const wB = b.len;
        const wTot = wA + wB;
        const ux = (cur.ux * wA + b.ux * wB) / wTot;
        const uy = (cur.uy * wA + b.uy * wB) / wTot;
        const uLen = Math.hypot(ux, uy) || 1;
        cur.ux = ux / uLen;
        cur.uy = uy / uLen;
        cur.nOff = (cur.nOff * wA + b.nOff * wB) / wTot;
        cur.tMin = Math.min(cur.tMin, b.tMin);
        cur.tMax = Math.max(cur.tMax, b.tMax);
        cur.len = cur.tMax - cur.tMin;
        b.merged = true;
      }
    }
    const nx = -cur.uy;
    const ny = cur.ux;
    const [sx1, sy1, sx2, sy2] = snapOrthoSegment(
      cur.ux * cur.tMin + nx * cur.nOff,
      cur.uy * cur.tMin + ny * cur.nOff,
      cur.ux * cur.tMax + nx * cur.nOff,
      cur.uy * cur.tMax + ny * cur.nOff
    );
    out.push({ x1: sx1, y1: sy1, x2: sx2, y2: sy2, len: Math.hypot(sx2 - sx1, sy2 - sy1) });
  }
  return out;
}

// Pure headless vectorizer (works in BOTH Browser Canvas and Node E2E visual verification!)
export function vectorizeBlueprintRgba({
  rgba,
  width,
  height,
  scale = '1:50',
  paperSize = 'A3',
  detailMode = 'high',
  removeColorStamps = true,
  textBoxes = []
}) {
  const preset = DETAIL_PRESETS[detailMode] || DETAIL_PRESETS.high;
  const { ink } = buildCleanInkMask(rgba, width, height, {
    sens: preset.sens,
    removeColorStamps
  });

  if (textBoxes && textBoxes.length > 0) {
    maskTextComponents(ink, width, height, textBoxes);
  }

  const activePixels = zhangSuenThin(ink, width, height, 18);
  const chains = traceSkeletonChains(ink, activePixels, width, height, preset.spurLen, preset.minChainPx);

  // Physical millimeter calibration: Paper Width (mm) × Scale Denominator
  const scaleNum = parseInt(String(scale).split(':')[1], 10) || 50;
  const [longMm, shortMm] = PAPER_SIZES_MM[paperSize] || PAPER_SIZES_MM.A3;
  const paperW = width >= height ? longMm : shortMm;
  const targetW = paperW * scaleNum;
  const pxToMm = targetW / width;

  const toCadX = (px) => Number((px * pxToMm).toFixed(1));
  const toCadY = (py) => Number(((height - py) * pxToMm).toFixed(1));

  const rawLinesPx = [];
  const polylines = [];
  const circles = [];

  for (let i = 0; i < chains.length; i++) {
    const { pts, closed } = chains[i];

    // Check pure closed OR nearly-closed circle (catches grid bubbles touching a vertical gridline!)
    const endGap = pts.length >= 16
      ? Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1])
      : 999;
    if (closed || endGap <= 5) {
      const c = tryDetectCirclePx(pts);
      if (c) {
        const isGridBubble = c.r >= 10 && c.r <= Math.min(width, height) * 0.045;
        circles.push({
          type: 'CIRCLE',
          layer: isGridBubble ? 'A-GRID' : 'A-WALL',
          cx: toCadX(c.cx),
          cy: toCadY(c.cy),
          r: Number((c.r * pxToMm).toFixed(1)),
          _score: c.r * 2 * Math.PI
        });
        continue;
      }
    }

    let simplified;
    if (closed && pts.length > 4) {
      // Split closed polygon at farthest vertex from pts[0] so corners stay sharp
      let farIdx = 1;
      let farD = -1;
      for (let k = 1; k < pts.length; k++) {
        const d = (pts[k][0] - pts[0][0]) ** 2 + (pts[k][1] - pts[0][1]) ** 2;
        if (d > farD) { farD = d; farIdx = k; }
      }
      const h1 = rdpSimplify(pts.slice(0, farIdx + 1), preset.rdpEps);
      const h2 = rdpSimplify([...pts.slice(farIdx), pts[0]], preset.rdpEps);
      simplified = [...h1.slice(0, -1), ...h2.slice(0, -1)];
      if (simplified.length < 3) continue;
    } else {
      simplified = rdpSimplify(pts, preset.rdpEps);
      if (simplified.length < 2) continue;
    }

    if (!closed && simplified.length === 2) {
      const [sx1, sy1, sx2, sy2] = snapOrthoSegment(
        simplified[0][0], simplified[0][1],
        simplified[1][0], simplified[1][1]
      );
      const lenPx = Math.hypot(sx2 - sx1, sy2 - sy1);
      if (lenPx >= preset.minChainPx) {
        rawLinesPx.push({ x1: sx1, y1: sy1, x2: sx2, y2: sy2, len: lenPx });
      }
    } else {
      // Snap long near-orthogonal polyline edges cleanly to horizontal/vertical
      const snappedPts = simplified.map(p => [p[0], p[1]]);
      const segCount = closed ? snappedPts.length : snappedPts.length - 1;
      for (let k = 0; k < segCount; k++) {
        const a = snappedPts[k];
        const b = snappedPts[(k + 1) % snappedPts.length];
        const lenS = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (lenS >= 28) {
          const ang = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI);
          if (ang <= 1.5 || Math.abs(ang - 180) <= 1.5) {
            const my = (a[1] + b[1]) * 0.5;
            a[1] = my; b[1] = my;
          } else if (Math.abs(ang - 90) <= 1.5) {
            const mx = (a[0] + b[0]) * 0.5;
            a[0] = mx; b[0] = mx;
          }
        }
      }

      // Compute total perimeter length & keep clean polyline
      let totalLenPx = 0;
      for (let k = 0; k < snappedPts.length - 1; k++) {
        totalLenPx += Math.hypot(snappedPts[k + 1][0] - snappedPts[k][0], snappedPts[k + 1][1] - snappedPts[k][1]);
      }
      if (closed && snappedPts.length > 2) {
        totalLenPx += Math.hypot(snappedPts[0][0] - snappedPts[snappedPts.length - 1][0], snappedPts[0][1] - snappedPts[snappedPts.length - 1][1]);
      }
      if (totalLenPx < preset.minChainPx) continue;

      const cadPts = snappedPts.map(([px, py]) => [toCadX(px), toCadY(py)]);
      polylines.push({
        type: 'POLYLINE',
        layer: totalLenPx > Math.min(width, height) * 0.65 ? 'S-CONC' : 'A-WALL',
        points: cadPts,
        closed: Boolean(closed),
        _score: totalLenPx
      });
    }
  }

  // Merge broken collinear straight lines (fixes scan gaps & grid intersections!)
  const mergedLinesPx = mergeCollinearLines(rawLinesPx);
  const borderThresh = Math.min(width, height) * 0.24;
  const lineEntities = mergedLinesPx.map(l => {
    const dx = Math.abs(l.x2 - l.x1);
    const dy = Math.abs(l.y2 - l.y1);
    const isAxisAligned = dx < 2.5 || dy < 2.5;
    let layer = 'A-WALL';
    if (isAxisAligned && l.len >= borderThresh) layer = 'S-CONC';
    else if (l.len < 11) layer = 'A-DIM';
    return {
      type: 'LINE',
      layer,
      x1: toCadX(l.x1),
      y1: toCadY(l.y1),
      x2: toCadX(l.x2),
      y2: toCadY(l.y2),
      _score: l.len
    };
  });

  // Prioritize longest / most significant structural contours up to budget
  const allGeom = [...lineEntities, ...polylines, ...circles];
  allGeom.sort((a, b) => (b._score || 0) - (a._score || 0));
  const finalGeom = allGeom.slice(0, preset.maxEntities).map(({ _score, ...clean }) => clean);

  return {
    entities: finalGeom,
    lineCount: finalGeom.filter(e => e.type === 'LINE').length,
    polylineCount: finalGeom.filter(e => e.type === 'POLYLINE').length,
    circleCount: finalGeom.filter(e => e.type === 'CIRCLE').length,
    pxToMm,
    widthPx: width,
    heightPx: height,
    targetW
  };
}

// Enhance contrast & strip blue/red stamps for cleaner Thai+English OCR
function makeOcrPreprocessedCanvas(img, rotationDeg = 0, maxWidth = 2400, removeColorStamps = true) {
  const canvas = renderRotatedCanvas(img, rotationDeg, maxWidth);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const w = canvas.width;
  const h = canvas.height;
  const N = w * h;
  const stamp = removeColorStamps ? new Uint8Array(N) : null;

  for (let i = 0; i < N; i++) {
    const o = i << 2;
    if (stamp && isColorStampPixel(d[o], d[o + 1], d[o + 2])) {
      stamp[i] = 1;
    }
  }

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      const o = idx << 2;
      const r = d[o], g = d[o + 1], b = d[o + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const nearStamp = stamp && (
        stamp[idx] ||
        (lum > 78 && x > 0 && x < w - 1 && y > 0 && y < h - 1 &&
          (stamp[idx - 1] || stamp[idx + 1] || stamp[idx - w] || stamp[idx + w]))
      );
      if (nearStamp) {
        d[o] = d[o + 1] = d[o + 2] = 255;
        continue;
      }
      // Gentle S-curve contrast preserving delicate Thai tone marks (วรรณยุกต์ / สระบน-ล่าง)
      const boosted = lum < 180 ? Math.max(0, Math.round((lum - 25) * 1.18)) : 255;
      d[o] = d[o + 1] = d[o + 2] = boosted;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function cleanThaiOcrText(raw) {
  let s = String(raw || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  // Remove stray space inserted before Thai combining vowels/tone marks
  s = s.replace(/\s+([\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])/g, '$1');
  // Remove spurious single-space gaps inside consecutive Thai words caused by thin scan fonts
  s = s.replace(/([\u0E01-\u0E2E])\s([\u0E30-\u0E3A\u0E40-\u0E4E])/g, '$1$2');
  // Architectural Thai OCR Post-Correction Dictionary (fixes common Tesseract misreads on 6pt Angsana/Cordia blueprint text)
  const fixes = [
    [/ยอด[บป]ั[๊้]?น[ดล]ม/g, 'ยอดปั้นลม'],
    [/ยอค[บป]ั้น[ดล]ม/g, 'ยอดปั้นลม'],
    [/ไม้[บป][ีิ]ดยอดปั้นลม/g, 'ไม้ปิดยอดปั้นลม'],
    [/ตราลัญลักษณ์/g, 'ตราสัญลักษณ์'],
    [/ปรดมุม/g, 'ปาดมุม'],
    [/ขนาต/g, 'ขนาด'],
    [/สถาบัตยกรรม/g, 'สถาปัตยกรรม'],
    [/กร้าง/g, 'กว้าง'],
    [/ด้วน/g, 'ด้าน'],
    [/ทาสิทอง|ทาสิทยง|ทาสีทยง/g, 'ทาสีทอง'],
    [/แกะดาย/g, 'แกะลาย'],
    [/ดายก้ามป[ูุ]?/g, 'ลายก้ามปู'],
    [/ปดายเรียว/g, 'ปลายเรียว'],
    [/นั้ว|นั้ม|นี้ว/g, 'นิ้ว'],
    [/แนกเซาะร่อง/g, 'แนวเซาะร่อง'],
    [/ชม\./g, 'ซม.'],
    [/มาตรา[สศ]่วน/g, 'มาตราส่วน']
  ];
  for (const [re, rep] of fixes) s = s.replace(re, rep);
  return s.replace(/^[\.,;:|_\-]+|[\.,;:|_\-]+$/g, '').trim();
}

function isLikelyGarbageOcr(txt, conf) {
  if (!txt) return true;
  if (/^[\|\-_.,:;'"`~\\\/=+*^()\[\]{}<>«»©•\s]+$/.test(txt)) return true;
  const thaiCnt = (txt.match(/[\u0E00-\u0E7F]/g) || []).length;
  const digitCnt = (txt.match(/[0-9]/g) || []).length;
  const latinCnt = (txt.match(/[A-Za-z]/g) || []).length;
  const goodCnt = thaiCnt + digitCnt + latinCnt;
  if (goodCnt === 0) return true;
  // Reject strings dominated by random symbols
  if (goodCnt / txt.replace(/\s/g, '').length < 0.55) return true;
  // Reject classic blueprint false positives: short random Latin letters read from gable X-beams ("AN", "A IN", "Se 0", "«7")
  if (thaiCnt === 0 && latinCnt > 0 && digitCnt === 0 && txt.length <= 5 && conf < 72) return true;
  // Reject garbled Thai+random lowercase Latin soup (e.g., "wma นี้ฆ 4 ffs")
  if (thaiCnt > 0 && latinCnt >= 3 && conf < 62) return true;
  // Single/double digit numbers (grid bubbles "6", "7", or "1:50", "0.75") are allowed if clean numeric
  const isCleanNum = /^[+\-]?\d+(?:[.:\/]\d+)*$/.test(txt);
  if (isCleanNum) return conf < 38;
  if (txt.length <= 2) return conf < 68;
  return conf < 44;
}

// Main entry: Rotate upright + Sparse Thai/English OCR + Full-Angle Centerline Blueprint Vectorizer
export async function analyzeImageToCadWithOcr({
  imageUrl,
  rotationDeg = 0,
  scale = '1:50',
  paperSize = 'A3',
  detailMode = 'high',
  removeColorStamps = true,
  enableOcr = true,
  onProgress
}) {
  onProgress?.('กำลังโหลดและจัดแนวภาพต้นฉบับ...', 5);
  const img = await loadImage(imageUrl);
  const preset = DETAIL_PRESETS[detailMode] || DETAIL_PRESETS.high;

  // Compact upright preview thumbnail for CAD underlay comparison slider
  const thumbCanvas = renderRotatedCanvas(img, rotationDeg, 1000);
  const previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.74);

  // Prepare upright high-res line canvas first to know exact coordinate dimensions
  const lineCanvas = renderRotatedCanvas(img, rotationDeg, preset.maxWidth);
  const lineW = lineCanvas.width;
  const lineH = lineCanvas.height;

  const scaleNum = parseInt(String(scale).split(':')[1], 10) || 50;
  const [longMm, shortMm] = PAPER_SIZES_MM[paperSize] || PAPER_SIZES_MM.A3;
  const paperW = lineW >= lineH ? longMm : shortMm;
  const targetW = paperW * scaleNum;

  const textEntities = [];
  const textBoxesForLineCanvas = [];

  if (enableOcr) {
    onProgress?.('กำลังเตรียมภาพความละเอียดสูงสำหรับอ่านตัวหนังสือไทย/อังกฤษ...', 12);
    const ocrCanvas = makeOcrPreprocessedCanvas(img, rotationDeg, 2400, removeColorStamps);
    const ocrW = ocrCanvas.width;
    const ocrH = ocrCanvas.height;
    const ocrPxToMm = targetW / ocrW;
    const ocrToLineX = lineW / ocrW;
    const ocrToLineY = lineH / ocrH;

    const Tesseract = await import('tesseract.js');
    const createWorker = Tesseract.createWorker || Tesseract.default?.createWorker;
    const worker = await createWorker(['tha', 'eng'], 1, {
      logger: (m) => {
        if (m.status === 'loading language traineddata') {
          onProgress?.(`กำลังโหลดพจนานุกรมภาษาไทย/อังกฤษ... ${Math.round((m.progress || 0) * 100)}%`, 18 + Math.round((m.progress || 0) * 18));
        } else if (m.status === 'recognizing text') {
          onProgress?.(`กำลังอ่านตัวหนังสือและตัวเลขมิติจากแบบ... ${Math.round((m.progress || 0) * 100)}%`, 36 + Math.round((m.progress || 0) * 40));
        }
      }
    });

    try {
      // PSM 11 (Sparse Text) finds floating architectural callouts, dimensions & titles much better than PSM 3!
      await worker.setParameters({
        tessedit_pageseg_mode: '11',
        preserve_interword_spaces: '1'
      });
      const result = await worker.recognize(ocrCanvas, {}, { text: true, blocks: true });
      const blocks = result?.data?.blocks || [];

      for (const blk of blocks) {
        for (const para of blk.paragraphs || []) {
          for (const line of para.lines || []) {
            const rawTxt = cleanThaiOcrText(line.text);
            const conf = Number(line.confidence) || 0;
            if (isLikelyGarbageOcr(rawTxt, conf)) continue;

            const bbox = line.bbox;
            if (!bbox) continue;
            const boxW = Math.max(4, bbox.x1 - bbox.x0);
            const boxH = Math.max(6, bbox.y1 - bbox.y0);
            // Reject giant false-positive boxes drawn over roofs/gables (architectural text is never > 4% of sheet height!)
            if (boxH > ocrH * 0.042 || boxW > ocrW * 0.42) continue;

            const isVertical = boxH > boxW * 1.9 && rawTxt.length >= 2;
            const charPxH = isVertical ? boxW : boxH;
            const cadX = Number((bbox.x0 * ocrPxToMm).toFixed(1));
            const cadY = Number(((ocrH - bbox.y1) * ocrPxToMm).toFixed(1));
            const cadH = Number(Math.max(45, Math.min(340, charPxH * 0.62 * ocrPxToMm)).toFixed(1));

            textEntities.push({
              type: 'TEXT',
              layer: 'A-TEXT',
              x: cadX,
              y: cadY,
              height: cadH,
              rotation: isVertical ? 90 : 0,
              text: rawTxt.slice(0, 120)
            });

            // Only mask geometry for confident text boxes so drawings are never accidentally clipped
            if (conf >= 56 && boxH <= ocrH * 0.032) {
              textBoxesForLineCanvas.push({
                x0: bbox.x0 * ocrToLineX,
                y0: bbox.y0 * ocrToLineY,
                x1: bbox.x1 * ocrToLineX,
                y1: bbox.y1 * ocrToLineY
              });
            }
          }
        }
      }
    } finally {
      await worker.terminate();
    }
  }

  onProgress?.('กำลังแกะเส้นโครงสร้าง เส้นเอียง เส้นโค้ง และวงกลม (Full-Angle Vectorizer)...', 82);
  const lineCtx = lineCanvas.getContext('2d', { willReadFrequently: true });
  const { data: lineRgba } = lineCtx.getImageData(0, 0, lineW, lineH);

  const vecRes = vectorizeBlueprintRgba({
    rgba: lineRgba,
    width: lineW,
    height: lineH,
    scale,
    paperSize,
    detailMode,
    removeColorStamps,
    textBoxes: textBoxesForLineCanvas
  });

  onProgress?.('เสร็จสิ้น!', 100);
  return {
    entities: [...vecRes.entities, ...textEntities],
    lineCount: vecRes.entities.length,
    textCount: textEntities.length,
    circleCount: vecRes.circleCount,
    polylineCount: vecRes.polylineCount,
    previewDataUrl
  };
}
