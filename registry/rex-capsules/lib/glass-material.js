import * as THREE from 'three';
import { bandStops, rexShellAttenuation } from './color-utils.js';
import { MeshTransmissionMaterial } from './mesh-transmission-material.js';
import { REX } from './rex-constants.js';

/**
 * Rex `Et` — `Qe` transmission material + iridescent band + rim-dependent transmission LOD.
 * @param {{ background: string, foreground: string, title?: string }} meta
 * @param {ReturnType<import('./tune.js').resolveTune>} tune
 * @param {{ register: (m: unknown) => unknown }} [glassRegistry]
 */
export function createGlassMaterial(meta, tune, glassRegistry) {
  const { colors, positions } = bandStops(meta.background, meta.foreground);
  const rimBlur = tune.rimBlur ?? REX.rimBlur;

  const mat = new MeshTransmissionMaterial(6, false);
  mat.color.setHex(0xffffff);
  mat.metalness = 0;
  mat.ior = 1.5;
  mat.clearcoat = 1;
  mat.clearcoatRoughness = 0;
  mat.iridescence = tune.iridescence ?? REX.iridescence;
  mat.iridescenceIOR = 1.38;
  mat.iridescenceThicknessRange = [100, 420];
  mat.attenuationColor = rexShellAttenuation(meta.background);
  mat.attenuationDistance = 1;
  mat.envMapIntensity = 2.15;
  mat.thickness = REX.rt;
  mat.roughness = 0;
  mat._transmission = 1;
  mat.transmission = 0;
  mat.chromaticAberration = tune.dispersion ?? REX.dispersion;
  mat.anisotropicBlur = tune.blur ?? REX.blur;
  mat.transparent = true;
  mat.depthWrite = false;
  mat.side = THREE.DoubleSide;

  const baseCompile = mat.onBeforeCompile.bind(mat);
  mat.onBeforeCompile = (shader) => {
    baseCompile(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'float randomCoords = rand(runningSeed++);',
        'float randomCoords = 0.5;',
      )
      .replace(
        'return texture2D(buffer, fragCoord.xy);',
        'return textureLod(buffer, fragCoord.xy, transmissionLod);',
      );

    shader.uniforms.bandColors = { value: colors };
    shader.uniforms.bandPositions = { value: positions };
    shader.uniforms.bandGlow = { value: tune.glow ?? REX.glow };
    shader.uniforms.bandWash = { value: tune.wash ?? REX.wash };
    shader.uniforms.rimBlur = { value: rimBlur };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vObject;
        varying vec3 vWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vObject = position;
        vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
      varying vec3 vObject;
      varying vec3 vWorldNormal;
      uniform vec3 bandColors[7];
      uniform float bandPositions[7];
      uniform float bandGlow;
      uniform float bandWash;
      uniform float rimBlur;
      float transmissionLod = 0.0;
      vec3 band(float t) {
        vec3 c = bandColors[0];
        for (int i = 1; i < 7; i++) {
          float f = clamp((t - bandPositions[i - 1]) / (bandPositions[i] - bandPositions[i - 1]), 0.0, 1.0);
          c = mix(c, bandColors[i], f * f * (3.0 - 2.0 * f));
        }
        return c;
      }`,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float along = dot(normalize(vWorldNormal) + 0.7 * vObject, normalize(vec3(-0.55, 0.45, 0.7)));
      vec3 bandColor = band(clamp((along + 0.7) / 1.9, 0.0, 1.0));
      float facing = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      float rim = smoothstep(0.04, 0.3, facing);
      float tilt = sqrt(max(0.0, 1.0 - (1.0 - facing) * (1.0 - facing)));
      transmissionLod = smoothstep(0.03, 0.6, tilt) * rimBlur;
      float bandMask = mix(bandWash, 1.0, rim);
      vec3 bandTint = mix(vec3(1.0), bandColor, bandMask);
      diffuseColor.rgb *= bandTint * mix(vec3(1.0), bandTint, rim);`,
    );
  };

  return glassRegistry ? glassRegistry.register(mat) : mat;
}