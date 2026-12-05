import * as THREE from 'three';
import { brandLedPalette } from './color-utils.js';
import { REX } from './rex-constants.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function loadSvgAsWhiteMask(url) {
  const text = await fetch(url).then((r) => r.text());
  const prepared = text
    .replace(/fill="color\([^"]*\)"/gi, 'fill="#ffffff"')
    .replace(/fill="(?!none")[^"]*"/gi, 'fill="#ffffff"')
    .replace(/fill:color\([^)]*\)/gi, 'fill:#ffffff')
    .replace(/fill:(?!none)[#a-z0-9().%, -]+/gi, 'fill:#ffffff')
    .replace(/stroke="(?!none")[^"]*"/gi, 'stroke="#ffffff"');
  const blob = new Blob([prepared], { type: 'image/svg+xml' });
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await loadImage(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function toTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/** Rex `Tt` — 8×8 supersample per cell, alpha sum, fixed glyph size. */
export async function svgToLitMatrix(svgUrl, cols, rows) {
  const glyphPx = Math.round((0.5 / REX.Z) * 8);
  const w = cols * 8;
  const h = rows * 8;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const img = await loadSvgAsWhiteMask(svgUrl);
  ctx.drawImage(
    img,
    Math.floor((w - glyphPx) / 2),
    Math.floor((h - glyphPx) / 2),
    glyphPx,
    glyphPx,
  );

  const { data } = ctx.getImageData(0, 0, w, h);
  const out = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let alphaSum = 0;
      for (let py = 0; py < 8; py++) {
        for (let px = 0; px < 8; px++) {
          alphaSum += data[((y * 8 + py) * w + (x * 8 + px)) * 4 + 3];
        }
      }
      const t = THREE.MathUtils.clamp((alphaSum / 16320 - 0.3) / 0.45, 0, 1);
      out[y * cols + x] = t * t * (3 - 2 * t);
    }
  }
  return out;
}

export function ledGridSize() {
  const faceW = REX.Y - 2 * REX.X;
  const faceH = 1 - 2 * REX.X;
  const pad = 0.035;
  const cols = Math.floor((faceW - 2 * pad) / REX.Z);
  const rows = Math.floor((faceH - 2 * pad) / REX.Z);
  return { cols, rows };
}

function drawLitDome(ctx, cx, cy, r, intensity) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(255,255,255,${0.42 + 0.45 * intensity})`);
  g.addColorStop(0.55, `rgba(255,255,255,${0.1 + 0.18 * intensity})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPinHole(ctx, cx, cy, r, depth) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(35,37,36,${0.12 + 0.55 * depth})`);
  g.addColorStop(0.5, `rgba(90,92,90,${0.06 + 0.22 * depth})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawFaceEtching(ctx, w, h, cell, meta, index, hot) {
  const baseline = h - cell * 0.62;
  const size = cell * 0.36;
  ctx.font = `500 ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  if (hot) {
    ctx.fillStyle = 'rgba(48,50,48,0.55)';
    ctx.textAlign = 'left';
    ctx.fillText(meta.title.toUpperCase(), cell * 0.55, baseline);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(48,50,48,0.45)';
    ctx.fillText(String(index + 1).padStart(2, '0'), w - cell * 0.55, baseline);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.textAlign = 'left';
    ctx.fillText(meta.title.toUpperCase(), cell * 0.55, baseline);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillText(String(index + 1).padStart(2, '0'), w - cell * 0.55, baseline);
  }
}

export function buildDotMatrixTexture(lit, cols, rows, meta, index) {
  const cell = 24;
  const w = cols * cell;
  const h = rows * cell;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const pal = brandLedPalette(meta);

  ctx.fillStyle = pal.panel.getStyle();
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = lit[y * cols + x];
      const cx = x * cell + cell / 2;
      const cy = y * cell + cell / 2;
      const r = cell * 0.3;

      if (pal.hot) {
        const logo = v > 0.04 ? v * v * (3 - 2 * v) : 0;
        drawPinHole(ctx, cx, cy, r * 0.75, 0.08 + logo * 0.92);
      } else {
        drawLitDome(ctx, cx, cy, r * 0.65, 0.12);
        if (v > 0.04) {
          const boost = v * v * (3 - 2 * v);
          drawLitDome(ctx, cx, cy, r * 0.82, boost);
        }
      }
    }
  }

  drawFaceEtching(ctx, w, h, cell, meta, index, pal.hot);

  return { tex: toTexture(canvas), bloomMask: buildBloomMask(lit, cols, rows, pal), palette: pal };
}

function buildBloomMask(lit, cols, rows, pal) {
  const cell = 24;
  const w = cols * cell;
  const h = rows * cell;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  if (pal.hot) return toTexture(canvas);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = lit[y * cols + x];
      if (v < 0.08) continue;
      const boost = v * v * (3 - 2 * v);
      const cx = x * cell + cell / 2;
      const cy = y * cell + cell / 2;
      const r = cell * 0.34;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.2);
      g.addColorStop(0, `rgba(255,255,255,${0.85 * boost})`);
      g.addColorStop(0.45, `rgba(255,255,255,${0.35 * boost})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return toTexture(canvas);
}

export function panelFillColor(meta) {
  return brandLedPalette(meta).panel;
}