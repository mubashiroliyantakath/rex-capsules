import { describe, expect, it } from 'vitest'
import { reducedMotionTuning } from './physics.js'

describe('reducedMotionTuning', () => {
  it('returns full-motion grab spring, damper, and bounce when off', () => {
    expect(reducedMotionTuning(false)).toEqual({
      grabSpring: 26,
      grabDamper: 2400,
      linearDamp: 0.6,
      angularDamp: 1.2,
      grabAngularDamp: 5,
      restitution: 0.2,
    })
  })

  it('softens grab spring/damper and raises damping when on', () => {
    expect(reducedMotionTuning(true)).toEqual({
      grabSpring: 26 * 0.35,
      grabDamper: 2400 * 0.45,
      linearDamp: 2.4,
      angularDamp: 4,
      grabAngularDamp: 10,
      restitution: 0.05,
    })
  })

  it('treats truthy/falsy the same as boolean coerce', () => {
    expect(reducedMotionTuning(1 as unknown as boolean)).toEqual(
      reducedMotionTuning(true),
    )
    expect(reducedMotionTuning(0 as unknown as boolean)).toEqual(
      reducedMotionTuning(false),
    )
  })
})
