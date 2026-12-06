/** Rex `ft` defaults — match marketing bundle. */
export const DEFAULT_TUNE = {
  bloom: 0.9,
  bloomRadius: 0.7,
  bloomThreshold: 1,
  bloomSmoothing: 0.2,
  environment: 1,
  shadow: 0.75,
  shadowRadius: 20,
  exposure: 1,
  vignette: 0.35,
  grain: 0.02,
  inside: 0.35,
  contact: 0.55,
  glow: 0.25,
  wash: 0.5,
  dispersion: 0.04,
  blur: 0,
  iridescence: 1,
  rimBlur: 5,
};

/**
 * @param {Partial<typeof DEFAULT_TUNE>} [overrides]
 * @returns {typeof DEFAULT_TUNE}
 */
export function resolveTune(overrides = {}) {
  return { ...DEFAULT_TUNE, ...overrides };
}
