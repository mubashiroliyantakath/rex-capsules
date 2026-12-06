import { describe, expect, it } from 'vitest'
import { layoutCapsules, type LayoutCapsulesInput } from './layout'

function block(
  id: string,
  overrides: Partial<LayoutCapsulesInput> = {},
): LayoutCapsulesInput {
  return {
    id,
    glyph: `/glyphs/${id}.svg`,
    background: '#111',
    foreground: '#eee',
    ...overrides,
  }
}

describe('layoutCapsules', () => {
  it('returns an empty array for empty input', () => {
    expect(layoutCapsules([])).toEqual([])
  })

  it('uses default gap, columns, and base rotation', () => {
    const [a, b, c] = layoutCapsules([block('a'), block('b'), block('c')])

    // originX = -((3 - 1) * 1.55) / 2 = -1.55; single row → originY = 0
    expect(a).toMatchObject({ x: -1.55, y: 0, rotation: -12 })
    expect(b).toMatchObject({ x: 0, y: 0, rotation: -15 })
    expect(c).toMatchObject({ x: 1.55, y: 0, rotation: -18 })
  })

  it('centers a single capsule at the origin with default rotation', () => {
    expect(layoutCapsules([block('solo')])[0]).toMatchObject({
      x: 0,
      y: 0,
      rotation: -12,
    })
  })

  it('wraps to the next row after columns are filled', () => {
    const items = Array.from({ length: 6 }, (_, i) => block(`c${i}`))
    const laid = layoutCapsules(items, { columns: 5 })

    // rows = 2; originX = -((5 - 1) * 1.55) / 2 = -3.1
    // originY = ((2 - 1) * 1.35) / 2 = 0.675
    expect(laid[0]).toMatchObject({ x: -3.1, y: 0.675 })
    expect(laid[4]).toMatchObject({ x: -3.1 + 4 * 1.55, y: 0.675 })
    expect(laid[5]).toMatchObject({ x: -3.1, y: 0.675 - 1.35 })
  })

  it('honors custom columns for wrapping and horizontal centering', () => {
    const laid = layoutCapsules(
      [block('a'), block('b'), block('c'), block('d')],
      { columns: 2, gapX: 2, gapY: 3 },
    )

    // rows = 2; originX = -((2 - 1) * 2) / 2 = -1; originY = 1.5
    expect(laid.map((b) => [b.x, b.y])).toEqual([
      [-1, 1.5],
      [1, 1.5],
      [-1, -1.5],
      [1, -1.5],
    ])
  })

  it('clamps columns to at least 1', () => {
    const laid = layoutCapsules([block('a'), block('b')], { columns: 0 })

    // treated as 1 column; gapY default 1.35; originY = 0.675
    expect(laid[0]).toMatchObject({ x: 0, y: 0.675 })
    expect(laid[1]).toMatchObject({ x: 0, y: 0.675 - 1.35 })
  })

  it('applies custom gapX and gapY', () => {
    const laid = layoutCapsules([block('a'), block('b'), block('c')], {
      columns: 2,
      gapX: 4,
      gapY: 2,
    })

    // originX = -2; originY = 1
    expect(laid[0]).toMatchObject({ x: -2, y: 1 })
    expect(laid[1]).toMatchObject({ x: 2, y: 1 })
    expect(laid[2]).toMatchObject({ x: -2, y: -1 })
  })

  it('lets explicit x, y, and rotation win over the grid', () => {
    const laid = layoutCapsules(
      [
        block('kept', { x: 9, y: -4, rotation: 45 }),
        block('partial', { x: 3 }),
        block('grid'),
      ],
      { columns: 3, gapX: 2, gapY: 2, rotation: -12 },
    )

    // originX = -2; originY = 0
    expect(laid[0]).toMatchObject({ x: 9, y: -4, rotation: 45 })
    expect(laid[1]).toMatchObject({ x: 3, y: 0, rotation: -15 })
    expect(laid[2]).toMatchObject({ x: 2, y: 0, rotation: -18 })
  })

  it('applies the rotation jitter pattern baseRot - (i % 5) * 3', () => {
    const items = Array.from({ length: 7 }, (_, i) => block(`r${i}`))
    const laid = layoutCapsules(items, { rotation: -12, columns: 7 })

    expect(laid.map((b) => b.rotation)).toEqual([
      -12, // i % 5 === 0
      -15,
      -18,
      -21,
      -24,
      -12, // wraps every 5
      -15,
    ])
  })

  it('uses a custom base rotation for the jitter pattern', () => {
    const laid = layoutCapsules([block('a'), block('b'), block('c')], {
      rotation: 0,
    })
    expect(laid.map((b) => b.rotation)).toEqual([0, -3, -6])
  })

  it('preserves non-layout fields on each block', () => {
    const [out] = layoutCapsules([
      block('logo', {
        title: 'Rex',
        index: 1,
        background: '#abc',
        foreground: '#def',
        glyph: '<svg />',
      }),
    ])

    expect(out).toMatchObject({
      id: 'logo',
      title: 'Rex',
      index: 1,
      background: '#abc',
      foreground: '#def',
      glyph: '<svg />',
    })
  })
})
