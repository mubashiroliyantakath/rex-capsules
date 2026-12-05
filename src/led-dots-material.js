import * as THREE from 'three';
import { hexColor, luminance } from './color-utils.js';
import { REX } from './rex-constants.js';

/** Rex `Ct` — single LED dot (hemisphere). */
export function createLedDotGeometry() {
  const geo = new THREE.SphereGeometry(REX.Z * 0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  geo.rotateX(Math.PI / 2);
  geo.scale(1, 1, 0.45);
  return geo;
}

/** Rex `Dt` — instanced dot material with lens / on / glow. */
export function createLedDotsMaterial(meta, envInside = REX.inside) {
  const bg = hexColor(meta.background);
  const fg = hexColor(meta.foreground);
  const lens = bg.clone().multiplyScalar(luminance(meta.background) > 0.5 ? 0.75 : 0.45);
  const hotFg = luminance(meta.foreground) > 0.35;
  const on = hotFg
    ? new THREE.Color(fg.r * 0.6 + 0.4, fg.g * 0.6 + 0.4, fg.b * 0.6 + 0.4)
    : fg.clone();
  const glow = hotFg ? fg.clone().multiplyScalar(REX.ledGlow) : new THREE.Color(0, 0, 0);

  const mat = new THREE.MeshPhysicalMaterial({
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: envInside,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.lensColor = { value: lens };
    shader.uniforms.onColor = { value: on };
    shader.uniforms.glowColor = { value: glow };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float lit;
        varying float vLit;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLit = lit;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vLit;
        uniform vec3 lensColor;
        uniform vec3 onColor;
        uniform vec3 glowColor;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb = mix(lensColor, onColor, vLit);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance = glowColor * vLit;`,
      );
  };

  return mat;
}