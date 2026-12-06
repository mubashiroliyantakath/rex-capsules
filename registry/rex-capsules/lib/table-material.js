import * as THREE from 'three';
import { REX } from './rex-constants.js';

/** Rex `Nt` — tabletop with analytic contact shadows from puck poses. */
export function createTableMaterial(baseColor, shadowOpacity, contactStrength, count) {
  const n = Math.max(1, count);
  const contacts = Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 10));
  // Key light is ~0; emit the paper color so tableColor is visible, then dim under pucks.
  const paper = baseColor.isColor ? baseColor.clone() : new THREE.Color(baseColor);
  const mat = new THREE.MeshLambertMaterial({
    color: paper,
    emissive: paper,
    emissiveIntensity: 1,
    opacity: shadowOpacity,
    transparent: false,
  });

  const halfW = REX.Y / 2;
  const halfH = 0.5;
  const corner = REX.nt;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.contacts = { value: contacts };
    shader.uniforms.contactStrength = { value: contactStrength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vFloor;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvFloor = (modelMatrix * vec4(position, 1.0)).xy;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vFloor;
        uniform vec4 contacts[${n}];
        uniform float contactStrength;
        float roundRect(vec2 p, vec2 extent, float r) {
          vec2 q = abs(p) - extent + r;
          return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
        }
        float contact() {
          float shade = 0.0;
          for (int i = 0; i < ${n}; i++) {
            vec4 c = contacts[i];
            vec2 d = vFloor - c.xy;
            vec2 p = vec2(cos(c.z) * d.x + sin(c.z) * d.y, -sin(c.z) * d.x + cos(c.z) * d.y);
            float edge = roundRect(p, vec2(${halfW}, ${halfH}), ${corner});
            float near = 1.0 - smoothstep(-0.14, 0.12 + c.w * 1.5, edge);
            shade = max(shade, near * (1.0 - smoothstep(0.0, 0.2, c.w)));
          }
          return shade;
        }`,
      )
      .replace(
        'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
        `float puckShade = contact();
        vec3 outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance)
          * (1.0 - contactStrength * puckShade);`,
      );
  };

  return { material: mat, contacts };
}
