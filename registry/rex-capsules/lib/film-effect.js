import { Uniform } from 'three';
import { BlendFunction, Effect } from 'postprocessing';
import { DEFAULT_TUNE } from './tune.js';

/** Rex `Pt` — AgX + vignette + film grain (`filmNoise`). */
const fragmentShader = /* glsl */ `
uniform float exposure;
uniform float vignette;
uniform float grain;
uniform float grainSize;
uniform float seed;

const mat3 FILM_REC2020_TO_SRGB = mat3(
  vec3(1.6605, -0.1246, -0.0182),
  vec3(-0.5876, 1.1329, -0.1006),
  vec3(-0.0728, -0.0083, 1.1187)
);
const mat3 FILM_SRGB_TO_REC2020 = mat3(
  vec3(0.6274, 0.0691, 0.0164),
  vec3(0.3293, 0.9195, 0.0880),
  vec3(0.0433, 0.0113, 0.8956)
);
const mat3 outset = mat3(
  vec3(1.127101, -0.141330, -0.141330),
  vec3(-0.110607, 1.157824, -0.110607),
  vec3(-0.016494, -0.016494, 1.251936)
);

vec3 filmAgxContrast(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}

float filmHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float filmNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = filmHash(i);
  float b = filmHash(i + vec2(1.0, 0.0));
  float c = filmHash(i + vec2(0.0, 1.0));
  float d = filmHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 color = inputColor.rgb * exposure;
  vec3 l = FILM_SRGB_TO_REC2020 * color;
  l = clamp((log2(max(l, vec3(1e-10))) - (-12.47393)) / (4.026069 - (-12.47393)), 0.0, 1.0);
  l = filmAgxContrast(l);
  l = outset * l;
  color = FILM_REC2020_TO_SRGB * pow(max(l, 0.0), vec3(2.2));

  vec2 q = uv - 0.5;
  float vign = 1.0 - vignette * smoothstep(0.08, 0.75, dot(q, q));
  vec3 outColor = color * vign;

  vec2 g = gl_FragCoord.xy / grainSize + seed * vec2(113.1, 71.7);
  float n = (filmNoise(g) + filmNoise(g * 1.9 + 31.0)) * 0.5 - 0.5;
  float lum = dot(outColor, vec3(0.2126, 0.7152, 0.0722));
  // Rex weights grain up in shadows; keep that on caps/LEDs but not the dark matte table.
  float grainShade = mix(1.0, 0.45, lum);
  float grainFloor = smoothstep(0.04, 0.2, lum);
  outColor += n * grain * grainShade * grainFloor;

  outputColor = vec4(outColor, inputColor.a);
}
`;

export class RexFilmEffect extends Effect {
  /** @param {Partial<typeof DEFAULT_TUNE>} [tune] */
  constructor(tune = {}) {
    const t = { ...DEFAULT_TUNE, ...tune };
    super('RexFilmEffect', fragmentShader, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map([
        ['exposure', new Uniform(t.exposure)],
        ['vignette', new Uniform(t.vignette)],
        ['grain', new Uniform(t.grain)],
        ['grainSize', new Uniform(1)],
        ['seed', new Uniform(0)],
      ]),
    });
  }

  setGrainSize(pixelRatio) {
    this.uniforms.get('grainSize').value = 1.25 * pixelRatio;
  }
}