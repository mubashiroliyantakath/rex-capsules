import type { CapsuleBlock } from './types'

export type LayoutCapsulesInput = Omit<CapsuleBlock, 'x' | 'y' | 'rotation'> & {
  x?: number
  y?: number
  rotation?: number
}

export type LayoutCapsulesOptions = {
  /** Horizontal spacing between capsules. Default 1.55 */
  gapX?: number
  /** Vertical spacing between rows. Default 1.35 */
  gapY?: number
  /** Max columns before wrapping. Default 5 */
  columns?: number
  /** Base yaw jitter in degrees. Default -12 */
  rotation?: number
}

/**
 * Place blocks on a simple grid when you do not want hand-authored x/y.
 * Explicit `x` / `y` / `rotation` on an item win over the grid.
 */
export function layoutCapsules(
  items: LayoutCapsulesInput[],
  options: LayoutCapsulesOptions = {},
): CapsuleBlock[] {
  const gapX = options.gapX ?? 1.55
  const gapY = options.gapY ?? 1.35
  const columns = Math.max(1, options.columns ?? 5)
  const baseRot = options.rotation ?? -12
  const rows = Math.ceil(items.length / columns)
  const originX = -((Math.min(items.length, columns) - 1) * gapX) / 2
  const originY = ((rows - 1) * gapY) / 2

  return items.map((item, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    return {
      ...item,
      x: item.x ?? originX + col * gapX,
      y: item.y ?? originY - row * gapY,
      rotation: item.rotation ?? baseRot - (i % 5) * 3,
    }
  })
}
