import * as THREE from 'three';
import { REX_LAYOUT } from './integrations.js';
import { REX } from './rex-constants.js';

/** Rex `kt` — stack tilt when pucks are close. */
export function computeSpawnLayout() {
  const out = [];
  for (const [id, x, y, rotDeg] of REX_LAYOUT) {
    const baseTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(rotDeg));
    let lift = 0;
    let tilt = new THREE.Quaternion();
    for (const prev of out) {
      if (prev.lift !== 0) continue;
      if (Math.hypot(prev.x - x, prev.y - y) >= 1.3) continue;
      const edge = new THREE.Vector2(prev.x - x, prev.y - y).normalize();
      lift = REX.rt * 0.45;
      tilt.setFromAxisAngle(new THREE.Vector3(edge.y, -edge.x, 0), THREE.MathUtils.degToRad(7));
      break;
    }
    out.push({
      id,
      x,
      y,
      lift,
      quaternion: tilt.clone().multiply(baseTurn),
    });
  }
  return out;
}