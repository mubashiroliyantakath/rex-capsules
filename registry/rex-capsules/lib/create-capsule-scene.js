import * as THREE from 'three';
import {
  buildPucks,
  createLedDotGeometry,
  createSharedGlassGeometry,
  createSharedInnerGeometry,
} from './capsule.js';
import { computePlayBounds } from './layout.js';
import { createPhysics } from './physics.js';
import { createGlassRegistry } from './glass-registry.js';
import { createPostPipeline } from './postfx.js';
import { createRexEnvironment, rexBackgroundTint } from './rex-environment.js';
import { createTableMaterial } from './table-material.js';
import { resolveTune } from './tune.js';
import { REX } from './rex-constants.js';

THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

const DEFAULT_BG = '#191b17';
const ASPECT_DESIGN = 1.6;
const VIEW_DISTANCE = (8 * 160) / 36;
const PUCK_CORNERS = [
  [-0.46, -0.31],
  [0.46, -0.31],
  [0.46, 0.31],
  [-0.46, -0.31],
];
const KEYBOARD_STEP = 0.22;
const KEYBOARD_STEP_FAST = 0.55;
const REDUCED_KEYBOARD_STEP = 0.12;
const REDUCED_KEYBOARD_STEP_FAST = 0.28;

/**
 * @param {{
 *   canvas: HTMLCanvasElement,
 *   stage: HTMLElement,
 *   blocks: import('../types').CapsuleBlock[],
 *   tableColor?: string,
 *   zoom?: number,
 *   tune?: Partial<import('./tune.js').DEFAULT_TUNE>,
 *   interactive?: boolean,
 *   reducedMotion?: boolean,
 *   signal?: AbortSignal,
 *   onReady?: () => void,
 *   onError?: (err: unknown) => void,
 * }} options
 */
export async function createCapsuleScene(options) {
  const {
    canvas,
    stage,
    blocks,
    tableColor = DEFAULT_BG,
    zoom = 1,
    interactive = true,
    signal,
    onReady,
    onError,
  } = options;
  const tune = resolveTune(options.tune);
  const bg = new THREE.Color(tableColor);
  // Keep the floor readable; Rex tint is for env bake only (can crush light papers).
  const tableTint = rexBackgroundTint(bg);
  const zoomSafe = Math.max(0.5, Math.min(3.5, zoom));
  const camY = (-35.55555555555556 * 0.02) / zoomSafe;
  const camZ = VIEW_DISTANCE / zoomSafe;

  const motionMq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let preferReduced =
    typeof options.reducedMotion === 'boolean'
      ? options.reducedMotion
      : Boolean(motionMq?.matches);

  const scene = new THREE.Scene();
  scene.background = bg.clone();

  const camera = new THREE.PerspectiveCamera(30, 1.6, camZ * 0.5, camZ * 1.5);
  camera.up.set(0, 0, 1);
  camera.position.set(0, camY, camZ);
  camera.lookAt(0, 0, 0);
  camera.layers.enable(REX.bloomLayer);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onError?.(err);
    throw new Error('WebGL unavailable');
  }
  if (!(renderer.getContext() instanceof WebGL2RenderingContext)) {
    renderer.dispose();
    const err = new Error('WebGL2 required');
    onError?.(err);
    throw err;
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
  key.shadow.radius = tune.shadowRadius;
  key.shadow.blurSamples = 24;
  key.shadow.bias = -0.0005;
  key.shadow.camera.layers.enableAll();
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8, near: 1, far: 30 });
  scene.add(key, key.target);

  const tablePack = createTableMaterial(bg, tune.shadow, tune.contact, blocks.length);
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
  const keyboardTarget = new THREE.Vector3();

  const glassRegistry = createGlassRegistry();
  let physics = null;
  let post = null;
  let ready = false;
  let visible = false;
  let pageVisible = typeof document === 'undefined' ? true : document.visibilityState !== 'hidden';
  let animating = false;
  let raf = 0;
  let lastT = 0;
  let disposed = false;
  let selectedIndex = 0;
  let keyboardHolding = false;
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let reducedIdleTimer = 0;

  function isStopped() {
    return disposed || Boolean(signal?.aborted);
  }

  function canAnimate() {
    return visible && pageVisible && ready && !isStopped();
  }

  function bounds() {
    return computePlayBounds(camera, blocks);
  }

  function updateCameraProjection(width, height) {
    const aspect = width / height;
    const film = 8 / ASPECT_DESIGN;
    const filmHeight = aspect >= ASPECT_DESIGN ? film : (film * ASPECT_DESIGN) / aspect;
    // FOV stays tied to the design distance so raising `zoom` (closer camera) enlarges capsules.
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(filmHeight / 2 / VIEW_DISTANCE));
    camera.near = camZ * 0.5;
    camera.far = camZ * 1.5;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, 0, 0);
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
      if (!tablePack.contacts[i]) return;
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
    if (isStopped()) return;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    updateCameraProjection(w, h);
    post?.setSize(w, h);
    physics?.setBounds(bounds());
  }

  function stopLoop() {
    cancelAnimationFrame(raf);
    raf = 0;
    animating = false;
    lastT = 0;
  }

  function scheduleReducedIdleStop() {
    if (!preferReduced) return;
    if (reducedIdleTimer) clearTimeout(reducedIdleTimer);
    reducedIdleTimer = setTimeout(() => {
      reducedIdleTimer = 0;
      if (!physics?.holding() && preferReduced) stopLoop();
    }, 480);
  }

  function renderFrame() {
    if (isStopped() || !pageVisible) {
      stopLoop();
      return;
    }
    const t = performance.now();
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 1 / 60;
    lastT = t;

    const physicsActive = physics?.step(dt) ?? false;
    if (isStopped()) {
      stopLoop();
      return;
    }
    updateContacts();

    renderer.shadowMap.needsUpdate = physics?.holding() ?? false;
    if (post) {
      post.render();
    } else {
      renderer.render(scene, camera);
    }

    const keepGoing =
      canAnimate() && (!preferReduced || physicsActive || Boolean(physics?.holding()));
    if (keepGoing) {
      raf = requestAnimationFrame(renderFrame);
      if (preferReduced && !physics?.holding()) scheduleReducedIdleStop();
    } else {
      animating = false;
      raf = 0;
    }
  }

  function kickRender() {
    if (!canAnimate()) return;
    if (!animating) {
      animating = true;
      lastT = 0;
      raf = requestAnimationFrame(renderFrame);
    }
    if (preferReduced) scheduleReducedIdleStop();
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

  function clampSelected() {
    if (!pucks.length) {
      selectedIndex = 0;
      return;
    }
    selectedIndex = ((selectedIndex % pucks.length) + pucks.length) % pucks.length;
  }

  function announceSelection() {
    const block = blocks[selectedIndex];
    const label = block?.title || block?.id || `Capsule ${selectedIndex + 1}`;
    canvas.setAttribute(
      'aria-label',
      keyboardHolding
        ? `Moving ${label}. Arrow keys nudge, Space or Escape to release.`
        : `Interactive capsules. Selected ${label}. Space to grab, brackets to change selection, arrows to move while held.`,
    );
  }

  function grabSelected() {
    if (!physics || !pucks.length) return;
    clampSelected();
    const puck = pucks[selectedIndex];
    if (!puck) return;
    if (physics.holding()) physics.release();
    keyboardTarget.copy(puck.position);
    tablePlane.constant = -puck.position.z;
    physics.grab(puck, puck.position);
    keyboardHolding = true;
    canvas.classList.add('dragging');
    announceSelection();
    kickRender();
  }

  function releaseKeyboardGrab() {
    if (!physics?.holding() && !keyboardHolding) return;
    physics?.release();
    tablePlane.constant = 0;
    keyboardHolding = false;
    canvas.classList.remove('dragging');
    announceSelection();
    kickRender();
  }

  function nudgeSelected(dx, dy) {
    if (!physics || !pucks.length) return;
    if (!physics.holding()) grabSelected();
    if (!physics.holding()) return;
    keyboardTarget.x += dx;
    keyboardTarget.y += dy;
    const b = bounds();
    keyboardTarget.x = Math.min(b.maxX, Math.max(b.minX, keyboardTarget.x));
    keyboardTarget.y = Math.min(b.maxY, Math.max(b.minY, keyboardTarget.y));
    physics.drag(keyboardTarget);
    kickRender();
  }

  function onDown(ev) {
    if (!interactive || !physics || ev.button !== 0) return;
    const puck = pick(ev);
    if (!puck) return;
    setPointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(puck, true);
    if (!hits[0]) return;
    ev.preventDefault();
    keyboardHolding = false;
    const idx = pucks.indexOf(puck);
    if (idx >= 0) selectedIndex = idx;
    canvas.setPointerCapture(ev.pointerId);
    tablePlane.constant = -hits[0].point.z;
    physics.grab(puck, hits[0].point);
    canvas.classList.add('dragging');
    announceSelection();
    kickRender();
  }

  function onMove(ev) {
    if (!interactive || !physics) return;
    if (physics.holding()) {
      setPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(tablePlane, planeHit)) {
        physics.drag(planeHit);
        if (keyboardHolding) keyboardTarget.copy(planeHit);
      }
      kickRender();
      return;
    }
    if (ev.pointerType === 'mouse') canvas.style.cursor = pick(ev) ? 'grab' : '';
  }

  function onUp(ev) {
    if (!interactive || !physics?.holding()) return;
    physics.release();
    tablePlane.constant = 0;
    keyboardHolding = false;
    if (canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
    canvas.classList.remove('dragging');
    announceSelection();
    kickRender();
  }

  function onKeyDown(ev) {
    if (!interactive || !physics || !pucks.length) return;
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;

    const step = preferReduced
      ? ev.shiftKey
        ? REDUCED_KEYBOARD_STEP_FAST
        : REDUCED_KEYBOARD_STEP
      : ev.shiftKey
        ? KEYBOARD_STEP_FAST
        : KEYBOARD_STEP;

    switch (ev.key) {
      case 'ArrowLeft':
        ev.preventDefault();
        nudgeSelected(-step, 0);
        break;
      case 'ArrowRight':
        ev.preventDefault();
        nudgeSelected(step, 0);
        break;
      case 'ArrowUp':
        ev.preventDefault();
        nudgeSelected(0, step);
        break;
      case 'ArrowDown':
        ev.preventDefault();
        nudgeSelected(0, -step);
        break;
      case '[':
      case 'PageUp':
        ev.preventDefault();
        if (physics.holding()) releaseKeyboardGrab();
        selectedIndex -= 1;
        clampSelected();
        announceSelection();
        break;
      case ']':
      case 'PageDown':
        ev.preventDefault();
        if (physics.holding()) releaseKeyboardGrab();
        selectedIndex += 1;
        clampSelected();
        announceSelection();
        break;
      case ' ':
      case 'Enter':
        ev.preventDefault();
        if (physics.holding()) releaseKeyboardGrab();
        else grabSelected();
        break;
      case 'Escape':
        if (physics.holding() || keyboardHolding) {
          ev.preventDefault();
          releaseKeyboardGrab();
        }
        break;
      default:
        break;
    }
  }

  function onFocus() {
    clampSelected();
    announceSelection();
  }

  function onVisibilityChange() {
    if (isStopped()) return;
    pageVisible = document.visibilityState !== 'hidden';
    if (pageVisible) kickRender();
    else stopLoop();
  }

  function onMotionPreferenceChange() {
    if (typeof options.reducedMotion === 'boolean') return;
    preferReduced = Boolean(motionMq?.matches);
    physics?.setReducedMotion(preferReduced);
    kickRender();
  }

  if (interactive) {
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute(
      'aria-keyshortcuts',
      'ArrowLeft ArrowRight ArrowUp ArrowDown Space Enter Escape BracketLeft BracketRight',
    );
    announceSelection();
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('focus', onFocus);
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  motionMq?.addEventListener?.('change', onMotionPreferenceChange);

  const ro = new ResizeObserver(() => {
    if (isStopped()) return;
    resize();
    if (ready) kickRender();
  });
  ro.observe(stage);

  const io = new IntersectionObserver(
    ([entry]) => {
      if (isStopped()) return;
      visible = (entry?.intersectionRatio ?? 0) > 0;
      if (visible) kickRender();
      else stopLoop();
    },
    { threshold: [0, 0.001] },
  );
  io.observe(stage);

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopLoop();
    if (reducedIdleTimer) clearTimeout(reducedIdleTimer);
    reducedIdleTimer = 0;
    ready = false;
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    motionMq?.removeEventListener?.('change', onMotionPreferenceChange);
    if (interactive) {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('focus', onFocus);
      canvas.removeAttribute('role');
      canvas.removeAttribute('aria-keyshortcuts');
      canvas.removeAttribute('aria-label');
      canvas.tabIndex = -1;
      canvas.classList.remove('dragging');
    }
    const phys = physics;
    physics = null;
    // Free Rapier after the current task so we never `world.free()` mid-step.
    if (phys) queueMicrotask(() => phys.dispose());
    for (const puck of pucks) {
      puck.traverse((obj) => {
        if (!obj.isMesh) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat) continue;
          glassRegistry.unregister(mat);
          mat.dispose?.();
        }
      });
    }
    pucks = [];
    glassRegistry.clear();
    post = null;
    try {
      renderer.dispose();
    } catch {
      /* renderer may already be torn down */
    }
  }

  if (signal) {
    if (signal.aborted) {
      dispose();
      return { resize, kickRender, dispose };
    }
    signal.addEventListener('abort', dispose, { once: true });
  }

  try {
    resize();
    const envBake = createRexEnvironment(renderer, tableTint);
    if (isStopped()) {
      dispose();
      return { resize, kickRender, dispose };
    }
    scene.environment = envBake.texture;
    scene.environmentIntensity = tune.environment;

    const glassGeo = createSharedGlassGeometry();
    const innerGeo = createSharedInnerGeometry();
    const ledDotGeo = createLedDotGeometry();
    pucks = await buildPucks(glassGeo, innerGeo, ledDotGeo, blocks, tune, glassRegistry);
    if (isStopped()) {
      dispose();
      return { resize, kickRender, dispose };
    }
    pucks.forEach((p) => puckRoot.add(p));

    post = createPostPipeline(
      renderer,
      scene,
      camera,
      stage.clientWidth,
      stage.clientHeight,
      tune,
      glassRegistry,
    );
    // Size camera first, then walls from the visible table (not just spawn cluster).
    resize();
    physics = await createPhysics(pucks, bounds(), { reducedMotion: preferReduced });
    if (isStopped()) {
      dispose();
      return { resize, kickRender, dispose };
    }
    physics.setBounds(bounds());
    ready = true;
    updateContacts();
    renderer.shadowMap.needsUpdate = true;
    post.warmup(isStopped);
    if (isStopped()) {
      dispose();
      return { resize, kickRender, dispose };
    }
    announceSelection();
    onReady?.();
    kickRender();
  } catch (err) {
    if (!isStopped()) {
      console.error('Capsules scene failed to start:', err);
      ready = false;
      onError?.(err);
    }
    dispose();
  }

  return {
    resize,
    kickRender,
    dispose,
  };
}
