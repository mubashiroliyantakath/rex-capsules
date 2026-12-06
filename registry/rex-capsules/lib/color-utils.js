import * as THREE from 'three';

export function hexColor(hex) {
  return new THREE.Color(hex);
}

export function luminance(hex) {
  const c = hexColor(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

function rgbToHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h, s, l };
}

/** LED recess fill — brand `background` inside the block (white Codex panel, blue Docker, …). */
export function brandLedPalette(meta) {
  const bg = hexColor(meta.background);
  const hot = luminance(meta.background) > 0.5;
  const panel = hot
    ? bg.clone().lerp(new THREE.Color(0xe6e6e4), 0.12)
    : bg.clone().lerp(new THREE.Color(0x050608), 0.1);

  return { panel, hot };
}

/** Rex `Et` — slight volume tint when rays travel through the shell thickness (not the face color). */
export function rexShellAttenuation(background) {
  const [r, g, b] = hexColor(background)
    .toArray()
    .map((e) => 1 - (1 - e) * 0.6)
    .map((e) => Math.exp(-1.2 * (1 - e)));
  return new THREE.Color(r, g, b);
}

export function bandStops(background, foreground) {
  const bg = hexColor(background);
  let { h, s } = rgbToHsl(bg.r, bg.g, bg.b);
  if (s < 0.25) {
    const fg = hexColor(foreground);
    ({ h, s } = rgbToHsl(fg.r, fg.g, fg.b));
    if (s < 0.25) h = 0.6;
  }
  const pick = (dh, sat, lit) => {
    const hue = ((h + dh) % 1 + 1) % 1;
    const c = new THREE.Color().setHSL(hue, sat, lit);
    return c;
  };
  return {
    positions: [0, 0.16, 0.32, 0.5, 0.66, 0.82, 1],
    colors: [
      pick(0, 0.85, 0.3),
      pick(0.5, 0.9, 0.9),
      pick(-0.07, 0.8, 1),
      pick(0, 0.85, 1),
      pick(0.25, 0.8, 0.9),
      pick(0, 0.8, 1),
      pick(-0.12, 0.6, 1),
    ],
  };
}