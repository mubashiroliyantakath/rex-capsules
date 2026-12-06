import { layoutCapsules } from '../registry/rex-capsules/layout'
import type { CapsuleBlock } from '../registry/rex-capsules/types'
import { DEMO_BLOCKS } from './demo-blocks'

export type ExampleDef = {
  id: string
  name: string
  sentence: string
  detail: string
  blocks: CapsuleBlock[]
  /** Scene / tabletop color. */
  tableColor?: string
  /** Camera zoom for this example (1 = default). */
  zoom?: number
  showOverlay?: boolean
  overlay?: { title: string; body: string }
}

const quiet: CapsuleBlock[] = [
  {
    id: 'vercel',
    glyph: '/glyphs/vercel.svg',
    background: '#111111',
    foreground: '#FFFFFF',
    x: -1.4,
    y: 0.6,
    rotation: -8,
  },
  {
    id: 'github',
    glyph: '/glyphs/github.svg',
    background: '#24292F',
    foreground: '#FFFFFF',
    x: 0.2,
    y: 1.1,
    rotation: -18,
  },
  {
    id: 'docker',
    glyph: '/glyphs/docker.svg',
    background: '#1D63ED',
    foreground: '#FFFFFF',
    x: 1.6,
    y: 0.2,
    rotation: -4,
  },
  {
    id: 'node',
    glyph: '/glyphs/node.svg',
    background: '#339933',
    foreground: '#FFFFFF',
    x: 0.4,
    y: -0.9,
    rotation: -22,
  },
]

const brandKit = layoutCapsules(
  [
    {
      id: 'claude',
      title: 'Claude',
      index: 1,
      glyph: '/glyphs/claude.svg',
      background: '#E6683D',
      foreground: '#FFFFFF',
    },
    {
      id: 'codex',
      title: 'Codex',
      index: 2,
      glyph: '/glyphs/codex.svg',
      background: '#F8F8F8',
      foreground: '#000000',
    },
    {
      id: 'grok',
      title: 'Grok',
      index: 3,
      glyph: '/glyphs/grok.svg',
      background: '#000000',
      foreground: '#FFFFFF',
    },
    {
      id: 'neovim',
      title: 'Neovim',
      index: 4,
      glyph: '/glyphs/neovim.svg',
      background: '#00A3D7',
      foreground: '#FFFFFF',
    },
    {
      id: 'zig',
      title: 'Zig',
      index: 5,
      glyph: '/glyphs/zig.svg',
      background: '#F7A41D',
      foreground: '#000000',
    },
    {
      id: 'terraform',
      title: 'Terraform',
      index: 6,
      glyph: '/glyphs/terraform.svg',
      background: '#844FBA',
      foreground: '#FFFFFF',
    },
  ],
  { columns: 3, gapX: 1.7, gapY: 1.45, rotation: -10 },
)

/** Custom brand demo — any glyph URL, name, and color. */
const yourBrand: CapsuleBlock[] = [
  {
    id: 'your-brand',
    title: 'Your brand',
    index: 1,
    glyph: '/glyphs/lightbulb.svg',
    background: '#1a1814',
    foreground: '#F5C842',
    x: 0,
    y: 0.15,
    rotation: -7,
  },
]

/** Shared by the Usage section code sample and live preview. */
export const USAGE_BLOCKS: CapsuleBlock[] = layoutCapsules([
  {
    id: 'claude',
    title: 'Claude Code',
    glyph: '/glyphs/claude.svg',
    background: '#E6683D',
    foreground: '#FFFFFF',
  },
])

export const USAGE_OVERLAY = {
  title: 'Your headline.',
  body: 'Optional React overlay.',
} as const

export const EXAMPLES: ExampleDef[] = [
  {
    id: 'table',
    name: 'Integration table',
    sentence: 'Thirteen brands on one table.',
    detail:
      'Many brands with face labels, indexes, and an optional DOM overlay slot for marketing copy.',
    // Clone so the hero scene and this demo never share block object identity.
    blocks: DEMO_BLOCKS.map((b) => ({ ...b })),
    tableColor: '#141612',
    zoom: 1.85,
    showOverlay: true,
    overlay: {
      title: 'Many brands. One table.',
      body: 'Overlay copy is plain React — omit the slot when you only need the canvas.',
    },
  },
  {
    id: 'quiet',
    name: 'Quiet marks',
    sentence: 'No etching. Just glass and light.',
    detail:
      'Skip title and index on every block. The LED glyphs carry the identity alone.',
    blocks: quiet,
    tableColor: '#121820',
    zoom: 2.05,
  },
  {
    id: 'grid',
    name: 'Brand kit grid',
    sentence: 'layoutCapsules does the math.',
    detail:
      'Pass brand metadata without x/y. The helper packs a readable grid and light rotation jitter.',
    blocks: brandKit,
    tableColor: '#16191e',
    zoom: 1.95,
  },
  {
    id: 'your-brand',
    name: 'Your brand',
    sentence: 'Drop in any mark and color.',
    detail:
      'Custom glyph, title, capsule color, and tableColor — a yellow lightbulb on a dark warm table.',
    blocks: yourBrand,
    tableColor: '#1a1612',
    zoom: 2.55,
    showOverlay: true,
    overlay: {
      title: 'Your brand on glass.',
      body: 'Pass tableColor to retint the floor, scene backdrop, and loading paper.',
    },
  },
]
