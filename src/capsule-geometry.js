import * as THREE from 'three';

/** Rounded-rectangle outline samples (Rex `xt`). */
function roundedRectOutline(width, height, radius, segments) {
  const hx = width / 2 - radius;
  const hy = height / 2 - radius;
  const corners = [
    [hx, -hy],
    [hx, hy],
    [-hx, hy],
    [-hx, -hy],
  ];
  const sides = [2 * hy, 2 * hx, 2 * hy, 2 * hx];
  const quarter = (Math.PI / 2) * radius;
  const perimeter = sides.reduce((a, b) => a + b, 0) + quarter * 4;
  const points = [];

  for (let i = 0; i < segments; i++) {
    let dist = (i / segments) * perimeter;
    for (let c = 0; c < 4; c++) {
      const ang = c * (Math.PI / 2) - Math.PI / 2;
      const [cx, cy] = corners[c];
      if (dist <= quarter) {
        const a = ang + dist / radius;
        const n = [Math.cos(a), Math.sin(a)];
        points.push({ p: [cx + n[0] * radius, cy + n[1] * radius], n });
        break;
      }
      dist -= quarter;
      if (dist <= sides[c]) {
        const tangent = [Math.cos(ang + Math.PI / 2), Math.sin(ang + Math.PI / 2)];
        const [nx, ny] = corners[(c + 1) % 4];
        const f = dist / sides[c];
        const p0 = [cx + tangent[0] * radius, cy + tangent[1] * radius];
        const p1 = [nx + tangent[0] * radius, ny + tangent[1] * radius];
        points.push({
          p: [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f],
          n: tangent,
        });
        break;
      }
      dist -= sides[c];
    }
  }
  return points;
}

/** Swept rounded capsule (Rex `St`). */
export function createCapsuleGeometry(width, height, corner, thickness, profileSegs = 256, rimSegs = 20, capSegs = 40) {
  const cr = corner / 2;
  const outline = roundedRectOutline(width - 2 * cr, height - 2 * cr, Math.max(corner - cr, 0.02), profileSegs);
  const rings = [];
  const normals = [];

  for (let i = 1; i <= rimSegs; i++) {
    const t = i / rimSegs;
    rings.push(outline.map(({ p }) => [p[0] * t, p[1] * t, 0]));
    normals.push(outline.map(() => [0, 0, -1]));
  }
  for (let i = 1; i < capSegs; i++) {
    const theta = -Math.PI / 2 + (i / capSegs) * Math.PI;
    rings.push(
      outline.map(({ p, n }) => [
        p[0] + n[0] * cr * Math.cos(theta),
        p[1] + n[1] * cr * Math.cos(theta),
        cr + cr * Math.sin(theta),
      ]),
    );
    normals.push(outline.map(({ n }) => [n[0] * Math.cos(theta), n[1] * Math.cos(theta), Math.sin(theta)]));
  }
  for (let i = rimSegs; i > 0; i--) {
    const t = i / rimSegs;
    rings.push(outline.map(({ p }) => [p[0] * t, p[1] * t, thickness]));
    normals.push(outline.map(() => [0, 0, 1]));
  }

  const nPerRing = outline.length;
  const positions = new Float32Array((rings.length * nPerRing + 2) * 3);
  const nrms = new Float32Array(positions.length);
  let o = 0;
  rings.forEach((ring, ri) => {
    ring.forEach((p, pi) => {
      positions.set(p, o);
      nrms.set(normals[ri][pi], o);
      o += 3;
    });
  });
  const bottom = rings.length * nPerRing;
  const top = bottom + 1;
  positions.set([0, 0, 0, 0, 0, thickness], o);
  nrms.set([0, 0, -1, 0, 0, 1], o);

  const indices = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < nPerRing; i++) {
      const a = r * nPerRing + i;
      const b = r * nPerRing + ((i + 1) % nPerRing);
      const c = (r + 1) * nPerRing + i;
      const d = (r + 1) * nPerRing + ((i + 1) % nPerRing);
      indices.push(a, b, d, a, d, c);
    }
  }
  const side = (rings.length - 1) * nPerRing;
  for (let i = 0; i < nPerRing; i++) {
    indices.push(bottom, (i + 1) % nPerRing, i);
    indices.push(top, side + i, side + ((i + 1) % nPerRing));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrms, 3));
  geo.setIndex(indices);
  return geo;
}