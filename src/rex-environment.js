import * as THREE from 'three';

/**
 * Rex `bt` — desaturate scene bg for tabletop + env floor card.
 * @param {number | string} bgHex
 */
export function rexBackgroundTint(bgHex) {
  const c = new THREE.Color(bgHex);
  const rgb = [c.r, c.g, c.b];
  let n = [...rgb];
  for (let i = 0; i < 60; i++) {
    n = n.map((v, j) => v * (rgb[j] / Math.max(rgb[j], 1e-6)) ** 0.8);
  }
  return new THREE.Color(n[0], n[1], n[2]);
}

/** @deprecated alias */
export const rexEnvironmentFloorTint = rexBackgroundTint;

/**
 * Rex `Mt` — rectangular area lights + floor card baked to PMREM.
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Color} floorColor — `bt` from scene bg.
 */
export async function createRexEnvironment(renderer, floorColor) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.004, 0.004, 0.004);

  const geometries = [];
  const materials = [];

  const addArea = (w, h, pos, power, target = [0, 0, 0]) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const intensity = power / (w * h * Math.PI);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(intensity, intensity, intensity),
      side: THREE.DoubleSide,
    });
    geometries.push(geo);
    materials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.up.set(0, 0, 1);
    mesh.lookAt(...target);
    scene.add(mesh);
  };

  addArea(6, 4, [-7, 7, 10], 2600);
  addArea(24, 0.5, [1, 11, 2.2], 900, [1, 0, 0]);
  addArea(0.5, 18, [13, 0.5, 2.2], 700, [0, 0.5, 0]);
  addArea(0.4, 18, [-11, 0.5, 2], 300, [0, 0.5, 0]);
  addArea(24, 0.4, [1, -9, 1.8], 250, [1, 0, 0]);
  addArea(2.5, 2.5, [9, -3, 14], 900);

  const floorGeo = new THREE.PlaneGeometry(80, 80);
  const floorMat = new THREE.MeshBasicMaterial({ color: floorColor });
  geometries.push(floorGeo);
  materials.push(floorMat);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.z = -0.2;
  scene.add(floor);

  const probe = new THREE.PerspectiveCamera();
  await renderer.compileAsync(scene, probe);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const baked = pmrem.fromScene(scene, 0, 0.05, 100);
  pmrem.dispose();

  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();

  return baked;
}