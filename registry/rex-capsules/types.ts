import type { CSSProperties, ReactNode } from 'react'
import type { DEFAULT_TUNE } from './lib/tune.js'

export type CapsuleTune = typeof DEFAULT_TUNE

export type CapsuleBlock = {
  /** Stable id for the mesh / React key. */
  id: string
  /** Glyph URL (`/glyphs/foo.svg`) or raw SVG markup. */
  glyph: string
  background: string
  foreground: string
  /** Tabletop X (Rex layout space). */
  x: number
  /** Tabletop Y (Rex layout space). */
  y: number
  /** Yaw in degrees. */
  rotation?: number
  /**
   * Face etching title. Omit or pass `null` to hide.
   * Pass a string to show the label strip.
   */
  title?: string | null
  /**
   * Face etching number. Omit or pass `null` to hide.
   * When `title` is set and `index` is omitted, no number is shown.
   */
  index?: number | null
}

/** Default scene / tabletop paper color (Rex marketing). */
export const DEFAULT_TABLE_COLOR = '#191b17'

export type CapsulesProps = {
  blocks: CapsuleBlock[]
  /**
   * Tabletop + scene background color (CSS hex).
   * Drives the floor tint, environment bake, and loading paper.
   * @default '#191b17'
   */
  tableColor?: string
  /**
   * Camera zoom. `1` is the Rex default framing; higher pulls in closer
   * (e.g. `2` for detail shots). Clamped to roughly 0.5–3.5.
   * @default 1
   */
  zoom?: number
  /** Enable pointer drag / physics grab. Default true. */
  interactive?: boolean
  /** Partial override of Rex `ft` tuning. */
  tune?: Partial<CapsuleTune>
  className?: string
  style?: CSSProperties
  children?: ReactNode
  onReady?: () => void
  onError?: (error: unknown) => void
}
