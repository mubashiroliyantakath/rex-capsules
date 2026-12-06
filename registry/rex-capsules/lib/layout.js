import * as THREE from 'three';
import { REX } from './rex-constants.js';

/**
 * Apply stack tilt when capsules spawn close together (Rex `kt`).
 * @param {Array<{ id: string, x: number, y: number, rotation?: number }>} blocks
 */
export function computeSpawnLayout(blocks) {
  const out = [];
  for (const block of blocks) {
    const rotDeg = block.rotation ?? 0;
    const baseTurn = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      THREE.MathUtils.degToRad(rotDeg),
    );
    let lift = 0;
    const tilt = new THREE.Quaternion();
    for (const prev of out) {
      if (prev.lift !== 0) continue;
      if (Math.hypot(prev.x - block.x, prev.y - block.y) >= 1.3) continue;
      const edge = new THREE.Vector2(prev.x - block.x, prev.y - block.y).normalize();
      lift = REX.rt * 0.45;
      tilt.setFromAxisAngle(new THREE.Vector3(edge.y, -edge.x, 0), THREE.MathUtils.degToRad(7));
      break;
    }
    out.push({
      block,
      x: block.x,
      y: block.y,
      lift,
      quaternion: tilt.clone().multiply(baseTurn),
    });
  }
  return out;
}

/**
 * Physics bounds from block spawn positions.
 * @param {Array<{ x: number, y: number }>} blocks
 * @param {number} [margin]
 */
export function computeBounds(blocks, margin = 0.9) {
  if (!blocks.length) {
    return { minX: -4, maxX: 4, minY: -3, maxY: 3 };
  }
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const b of blocks) {
    bounds.minX = Math.min(bounds.minX, b.x - margin);
    bounds.maxX = Math.max(bounds.maxX, b.x + margin);
    bounds.minY = Math.min(bounds.minY, b.y - margin);
    bounds.maxY = Math.max(bounds.maxY, b.y + margin);
  }
  return bounds;
}

const _ndc = [
  new THREE.Vector2(-1, -1),
  new THREE.Vector2(1, -1),
  new THREE.Vector2(1, 1),
  new THREE.Vector2(-1, 1),
];
const _hit = new THREE.Vector3();
const _table = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _ray = new THREE.Raycaster();

/**
 * Playable table rect = visible camera frustum on z=0, inset by puck half-size.
 * @param {THREE.Camera} camera
 * @param {number} [inset]
 */
export function computeViewBounds(camera, inset = 0.7) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const ndc of _ndc) {
    _ray.setFromCamera(ndc, camera);
    if (!_ray.ray.intersectPlane(_table, _hit)) continue;
    minX = Math.min(minX, _hit.x);
    maxX = Math.max(maxX, _hit.x);
    minY = Math.min(minY, _hit.y);
    maxY = Math.max(maxY, _hit.y);
  }
  if (!Number.isFinite(minX)) {
    return { minX: -4, maxX: 4, minY: -3, maxY: 3 };
  }
  return {
    minX: minX + inset,
    maxX: maxX - inset,
    minY: minY + inset,
    maxY: maxY - inset,
  };
}

/**
 * Walls follow the visible table, but never tighter than the spawn footprint.
 * @param {THREE.Camera} camera
 * @param {Array<{ x: number, y: number }>} blocks
 */
export function computePlayBounds(camera, blocks) {
  const view = computeViewBounds(camera);
  const spawn = computeBounds(blocks);
  return {
    minX: Math.min(view.minX, spawn.minX),
    maxX: Math.max(view.maxX, spawn.maxX),
    minY: Math.min(view.minY, spawn.minY),
    maxY: Math.max(view.maxY, spawn.maxY),
  };
}
