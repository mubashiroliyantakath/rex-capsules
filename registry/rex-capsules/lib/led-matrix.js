import * as THREE from 'three';
import { REX } from './rex-constants.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function prepareSvgText(text) {
  return text
    .replace(/fill="color\([^"]*\)"/gi, 'fill="#ffffff"')
    .replace(/fill="(?!none")[^"]*"/gi, 'fill="#ffffff"')
    .replace(/fill:color\([^)]*\)/gi, 'fill:#ffffff')
    .replace(/fill:(?!none)[#a-z0-9().%, -]+/gi, 'fill:#ffffff')
    .replace(/stroke="(?!none")[^"]*"/gi, 'stroke="#ffffff"');
}

async function loadSvgAsWhiteMask(glyph) {
  const raw =
    glyph.trimStart().startsWith('<')
      ? glyph
      : await fetch(glyph).then((r) => {
          if (!r.ok) throw new Error(`Failed to load glyph: ${glyph}`);
          return r.text();
        });
  const prepared = prepareSvgText(raw);
  const blob = new Blob([prepared], { type: 'image/svg+xml' });
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await loadImage(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Rex `Tt` — 8×8 supersample per cell, alpha sum, fixed glyph size. */
export async function svgToLitMatrix(glyph, cols, rows) {
  const glyphPx = Math.round((0.5 / REX.Z) * 8);
  const w = cols * 8;
  const h = rows * 8;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const img = await loadSvgAsWhiteMask(glyph);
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
