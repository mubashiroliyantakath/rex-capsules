import * as THREE from 'three';
import { createCapsuleGeometry } from './capsule-geometry.js';
import { createGlassMaterial } from './glass-material.js';
import { hexColor, luminance } from './color-utils.js';
import { createLedDotGeometry, createLedDotsMaterial } from './led-dots-material.js';
import { svgToLitMatrix } from './led-matrix.js';
import { computeSpawnLayout } from './layout.js';
import { REX } from './rex-constants.js';

const FACE_PAD = 0.035;

/** Rex `Ot` — etched title strip on the capsule face (bloom layer). */
function createCapsuleLabel(background, title, index) {
  const labelScale = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(REX.Y * labelScale);
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const lightPanel = luminance(background) > 0.5;
  const hasTitle = typeof title === 'string' && title.length > 0;
  const hasIndex = typeof index === 'number' && Number.isFinite(index);

  ctx.fillStyle = lightPanel ? '#111' : '#eee';
  ctx.font = `500 ${0.034 * labelScale}px Inter, "SF Pro Text", system-ui, sans-serif`;
  ctx.letterSpacing = `${0.034 * 0.25 * labelScale}px`;
  ctx.textBaseline = 'middle';
  if (hasTitle) {
    ctx.textAlign = 'left';
    ctx.fillText(title.toUpperCase(), 0.22 * labelScale, canvas.height / 2);
  }
  if (hasIndex) {
    ctx.textAlign = 'right';
    ctx.fillText(String(index).padStart(2, '0'), (REX.Y - 0.22) * labelScale, canvas.height / 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(REX.Y, 0.08),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      color: lightPanel ? 0xffffff : 0x999999,
    }),
  );
  mesh.position.set(0, -0.28, 0.3805);
  mesh.layers.set(REX.bloomLayer);
  return mesh;
}

/** Rex `At` — instanced LED hemispheres with per-instance `lit`. */
function createLedGrid(ledDotGeo, meta, lit, cols, rows, envInside) {
  const geo = ledDotGeo.clone();
  geo.setAttribute('lit', new THREE.InstancedBufferAttribute(lit, 1));

  const mesh = new THREE.InstancedMesh(geo, createLedDotsMaterial(meta, envInside), cols * rows);
  const m = new THREE.Matrix4();
  const x0 = (-cols * REX.Z) / 2;
  const y0 = ((rows - 1) * REX.Z) / 2;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      m.makeTranslation(x0 + col * REX.Z, y0 - row * REX.Z, 0.046);
      mesh.setMatrixAt(row * cols + col, m);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function createSharedGlassGeometry() {
  return createCapsuleGeometry(REX.Y, 1, REX.nt, REX.rt, 256, 20, 40);
}

export function createSharedInnerGeometry() {
  return createCapsuleGeometry(
    REX.Y - 2 * REX.X,
    1 - 2 * REX.X,
    REX.nt - REX.X,
    REX.at,
    160,
    8,
    8,
  );
}

export { createLedDotGeometry };

/**
 * @param {THREE.BufferGeometry} glassGeo
 * @param {THREE.BufferGeometry} innerGeo
 * @param {THREE.BufferGeometry} ledDotGeo
 * @param {import('../types').CapsuleBlock[]} blocks
 * @param {ReturnType<import('./tune.js').resolveTune>} tune
 * @param {ReturnType<import('./glass-registry.js').createGlassRegistry>} [glassRegistry]
 */
export async function buildPucks(glassGeo, innerGeo, ledDotGeo, blocks, tune, glassRegistry) {
  const spawn = computeSpawnLayout(blocks);
  const faceW = REX.Y - 2 * REX.X;
  const faceH = 1 - 2 * REX.X;
  const cols = Math.floor((faceW - 2 * FACE_PAD) / REX.Z);
  const rows = Math.floor((faceH - 2 * FACE_PAD) / REX.Z);

  const pucks = await Promise.all(
    spawn.map(async (slot) => {
      const block = slot.block;
      const meta = {
        title: block.title ?? block.id,
        background: block.background,
        foreground: block.foreground,
      };
      const lit = await svgToLitMatrix(block.glyph, cols, rows);

      const group = new THREE.Group();
      group.name = block.id;
      group.userData.capsule = group;
      group.position.set(slot.x, slot.y, slot.lift);
      group.quaternion.copy(slot.quaternion);

      const glass = new THREE.Mesh(glassGeo, createGlassMaterial(meta, tune, glassRegistry));
      glass.castShadow = true;
      glass.userData.capsule = group;
      glass.layers.set(REX.bloomLayer);
      group.add(glass);

      const inner = new THREE.Mesh(
        innerGeo,
        new THREE.MeshStandardMaterial({
          color: hexColor(meta.background),
          roughness: 0.55,
          envMapIntensity: tune.inside,
        }),
      );
      inner.position.z = REX.it;
      group.add(inner);

      group.add(createLedGrid(ledDotGeo, meta, lit, cols, rows, tune.inside));

      const showTitle = block.title != null && block.title !== '';
      const showIndex = block.index != null;
      if (showTitle || showIndex) {
        group.add(
          createCapsuleLabel(
            meta.background,
            showTitle ? block.title : '',
            showIndex ? block.index : null,
          ),
        );
      }

      return group;
    }),
  );

  return pucks;
}
