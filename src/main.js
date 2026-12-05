import * as THREE from 'three';
import {
  buildPucks,
  createLedDotGeometry,
  createSharedGlassGeometry,
  createSharedInnerGeometry,
} from './capsule.js';
import { TUNE, REX_LAYOUT } from './integrations.js';
import { createPhysics } from './physics.js';
import { createPostPipeline } from './postfx.js';
import { createRexEnvironment, rexBackgroundTint } from './rex-environment.js';
import { createTableMaterial } from './table-material.js';
import { REX } from './rex-constants.js';

THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

const canvas = document.getElementById('capsules-canvas');
const stage = document.getElementById('capsules-stage');
const liveHost = document.querySelector('.capsules-live');

const BG = 0x191b17;
const TABLE_TINT = rexBackgroundTint(BG);
const ASPECT_DESIGN = 1.6;
const VIEW_DISTANCE = (8 * 160) / 36;

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);

const camera = new THREE.PerspectiveCamera(30, 1.6, VIEW_DISTANCE * 0.5, VIEW_DISTANCE * 1.5);
camera.up.set(0, 0, 1);
camera.position.set(0, -35.55555555555556 * 0.02, VIEW_DISTANCE);
camera.lookAt(0, 0, 0);
camera.layers.enable(REX.bloomLayer);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
} catch {
  liveHost?.classList.remove('ready');
  throw new Error('WebGL unavailable');
}
if (!(renderer.getContext() instanceof WebGL2RenderingContext)) {
  renderer.dispose();
  liveHost?.classList.remove('ready');
  throw new Error('WebGL2 required');
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const key = new THREE.DirectionalLight(0xffffff, 0.0001);
key.position.set(-7, 7, 10);
key.target.position.set(0, 0, 0);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.radius = TUNE.shadowRadius;
key.shadow.blurSamples = 24;
key.shadow.bias = -0.0005;
key.shadow.camera.layers.enableAll();
Object.assign(key.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8, near: 1, far: 30 });
scene.add(key, key.target);

const tablePack = createTableMaterial(TABLE_TINT, TUNE.shadow, TUNE.contact);
const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), tablePack.material);
table.receiveShadow = true;
scene.add(table);

const puckRoot = new THREE.Group();
scene.add(puckRoot);

/** @type {THREE.Object3D[]} */
let pucks = [];

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tablePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const planeHit = new THREE.Vector3();
const forward = new THREE.Vector3(1, 0, 0);
const corner = new THREE.Vector3();
const PUCK_CORNERS = [
  [-0.46, -0.31],
  [0.46, -0.31],
  [0.46, 0.31],
  [-0.46, -0.31],
];

let physics = null;
let post = null;
let ready = false;
let visible = false;
let animating = false;
let raf = 0;
let lastT = 0;

function computeBounds() {
  const m = 0.9;
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const [, x, y] of REX_LAYOUT) {
    bounds.minX = Math.min(bounds.minX, x - m);
    bounds.maxX = Math.max(bounds.maxX, x + m);
    bounds.minY = Math.min(bounds.minY, y - m);
    bounds.maxY = Math.max(bounds.maxY, y + m);
  }
  return bounds;
}

function updateCameraProjection(width, height) {
  const aspect = width / height;
  const film = 8 / ASPECT_DESIGN;
  const filmHeight = aspect >= ASPECT_DESIGN ? film : (film * ASPECT_DESIGN) / aspect;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(filmHeight / 2 / VIEW_DISTANCE));
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const shiftX = aspect >= ASPECT_DESIGN ? 1 - ASPECT_DESIGN / aspect : 0;
  const shiftY = aspect >= ASPECT_DESIGN ? 0 : 1 - aspect / ASPECT_DESIGN;
  camera.projectionMatrix.elements[8] = -shiftX;
  camera.projectionMatrix.elements[9] = -shiftY;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function updateContacts() {
  pucks.forEach((puck, i) => {
    forward.set(1, 0, 0).applyQuaternion(puck.quaternion);
    let minZ = Infinity;
    for (const [cx, cy] of PUCK_CORNERS) {
      corner.set(cx, cy, 0).applyQuaternion(puck.quaternion).add(puck.position);
      minZ = Math.min(minZ, corner.z);
    }
    tablePack.contacts[i].set(
      puck.position.x,
      puck.position.y,
      Math.atan2(forward.y, forward.x),
      Math.max(0, minZ),
    );
  });
}

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  updateCameraProjection(w, h);
  post?.setSize(w, h);
  physics?.setBounds(computeBounds());
}

function renderFrame() {
  const t = performance.now();
  const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 1 / 60;
  lastT = t;

  physics?.step(dt);
  updateContacts();

  renderer.shadowMap.needsUpdate = physics?.holding() ?? false;
  if (post) {
    post.render();
  } else {
    renderer.render(scene, camera);
  }

  if (visible && ready) {
    raf = requestAnimationFrame(renderFrame);
  } else {
    animating = false;
    raf = 0;
  }
}

function kickRender() {
  if (!ready || !visible) return;
  if (!animating) {
    animating = true;
    lastT = 0;
    raf = requestAnimationFrame(renderFrame);
  }
}

function setPointer(ev) {
  const r = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
}

function pick(ev) {
  setPointer(ev);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pucks, true);
  if (!hits.length) return null;
  let p = hits[0].object;
  while (p.parent && !p.userData.capsule) p = p.parent;
  return p.userData.capsule ?? null;
}

function onDown(ev) {
  if (!physics || ev.button !== 0) return;
  const puck = pick(ev);
  if (!puck) return;
  setPointer(ev);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(puck, true);
  if (!hits[0]) return;
  ev.preventDefault();
  canvas.setPointerCapture(ev.pointerId);
  tablePlane.constant = -hits[0].point.z;
  physics.grab(puck, hits[0].point);
  canvas.classList.add('dragging');
  kickRender();
}

function onMove(ev) {
  if (!physics) return;
  if (physics.holding()) {
    setPointer(ev);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(tablePlane, planeHit)) physics.drag(planeHit);
    kickRender();
    return;
  }
  if (ev.pointerType === 'mouse') canvas.style.cursor = pick(ev) ? 'grab' : '';
}

function onUp(ev) {
  if (physics?.holding()) {
    physics.release();
    tablePlane.constant = 0;
    canvas.releasePointerCapture(ev.pointerId);
    canvas.classList.remove('dragging');
    kickRender();
  }
}

canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onUp);

const ro = new ResizeObserver(() => {
  resize();
  if (ready) kickRender();
});
ro.observe(stage);

const io = new IntersectionObserver(
  ([entry]) => {
    visible = (entry?.intersectionRatio ?? 0) > 0;
    if (visible) kickRender();
  },
  { threshold: [0, 0.001] },
);
io.observe(stage);

(async () => {
  try {
    resize();
    const envBake = await createRexEnvironment(renderer, TABLE_TINT);
    scene.environment = envBake.texture;
    scene.environmentIntensity = TUNE.environment;

    const glassGeo = createSharedGlassGeometry();
    const innerGeo = createSharedInnerGeometry();
    const ledDotGeo = createLedDotGeometry();
    pucks = await buildPucks(glassGeo, innerGeo, ledDotGeo);
    pucks.forEach((p) => puckRoot.add(p));

    post = createPostPipeline(renderer, scene, camera, stage.clientWidth, stage.clientHeight);
    physics = await createPhysics(pucks, computeBounds());
    ready = true;
    updateContacts();
    renderer.shadowMap.needsUpdate = true;
    await post.warmup();
    liveHost?.classList.add('ready');
    kickRender();
  } catch (err) {
    console.error('Capsules scene failed to start:', err);
    ready = false;
  }
})();