import * as THREE from 'three';
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from 'postprocessing';
import { RexFilmEffect } from './film-effect.js';
import { DEFAULT_TUNE } from './tune.js';
import { REX } from './rex-constants.js';

const COMPOSER_MSAA = 4;
const TRANSMISSION_MSAA = 4;

function createTransmissionTarget(width, height) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: TRANSMISSION_MSAA,
    depthBuffer: true,
    stencilBuffer: false,
    generateMipmaps: true,
  });
  target.texture.minFilter = THREE.LinearMipmapLinearFilter;
  target.texture.magFilter = THREE.LinearFilter;
  target.texture.colorSpace = THREE.SRGBColorSpace;
  return target;
}

/** Rex `jt` — precompile scene + post fullscreen materials (sync; avoids compileAsync dispose races). */
function warmupShaderPrograms(renderer, scene, camera, composer, bloom) {
  const quad = new THREE.PlaneGeometry(2, 2);
  quad.deleteAttribute('normal');
  const mips = bloom.mipmapBlurPass;
  const materials = [
    ...composer.passes.map((pass) => pass.fullscreenMaterial),
    bloom.luminancePass?.fullscreenMaterial,
    mips?.downsamplingMaterial,
    mips?.upsamplingMaterial,
  ].filter(Boolean);

  renderer.compile(scene, camera);
  if (materials.length) {
    const scratch = new THREE.Scene();
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (const material of new Set(materials)) {
      scratch.add(new THREE.Mesh(quad, material));
    }
    renderer.compile(scratch, ortho);
  }
  quad.dispose();
}

function transmissionSize(renderer, width, height) {
  const dpr = renderer.getPixelRatio();
  return {
    width: Math.max(1, Math.round(width * dpr)),
    height: Math.max(1, Math.round(height * dpr)),
  };
}

/**
 * Rex `Ft` — transmission `de` + composer MSAA + `Ue` + `Pt`.
 * @param {import('three').WebGLRenderer} renderer
 * @param {import('three').Scene} scene
 * @param {import('three').Camera} camera
 * @param {number} width
 * @param {number} height
 * @param {typeof DEFAULT_TUNE} [tune]
 * @param {{ setTransmissionBuffer: (t: unknown) => void }} [glassRegistry]
 */
export function createPostPipeline(
  renderer,
  scene,
  camera,
  width,
  height,
  tune = DEFAULT_TUNE,
  glassRegistry,
) {
  const initial = transmissionSize(renderer, width, height);
  let transmissionTarget = createTransmissionTarget(initial.width, initial.height);

  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: COMPOSER_MSAA,
  });
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new BloomEffect({
    intensity: tune.bloom,
    luminanceThreshold: tune.bloomThreshold,
    luminanceSmoothing: tune.bloomSmoothing,
    mipmapBlur: true,
    radius: tune.bloomRadius,
    levels: 8,
  });
  const film = new RexFilmEffect(tune);
  composer.addPass(new EffectPass(camera, bloom, film));

  function renderTransmissionBuffer() {
    const prevTarget = renderer.getRenderTarget();
    camera.layers.disable(REX.bloomLayer);
    renderer.setRenderTarget(transmissionTarget);
    renderer.clear();
    renderer.render(scene, camera);
    camera.layers.enable(REX.bloomLayer);
    renderer.setRenderTarget(prevTarget);
    glassRegistry?.setTransmissionBuffer(transmissionTarget.texture);
  }

  function setSize(w, h) {
    composer.setSize(w, h, false);
    transmissionTarget.dispose();
    // Rex sizes `de` with CSS size × devicePixelRatio so LEDs stay sharp through glass while moving.
    const size = transmissionSize(renderer, w, h);
    transmissionTarget = createTransmissionTarget(size.width, size.height);
    const dpr = renderer.getPixelRatio();
    film.setGrainSize(dpr);
  }

  function render() {
    renderTransmissionBuffer();
    composer.render();
  }

  function warmup(shouldAbort) {
    if (shouldAbort?.()) return;
    const dpr = renderer.getPixelRatio();
    film.setGrainSize(dpr);
    warmupShaderPrograms(renderer, scene, camera, composer, bloom);
    for (let i = 0; i < 3; i++) {
      if (shouldAbort?.()) return;
      render();
    }
  }

  film.setGrainSize(renderer.getPixelRatio());

  return { render, setSize, warmup, film, composer, bloom };
}