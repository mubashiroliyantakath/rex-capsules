import type { CapsuleBlock, CapsuleTune } from '../types'

export type CreateCapsuleSceneOptions = {
  canvas: HTMLCanvasElement
  stage: HTMLElement
  blocks: CapsuleBlock[]
  tableColor?: string
  zoom?: number
  tune?: Partial<CapsuleTune>
  interactive?: boolean
  reducedMotion?: boolean
  signal?: AbortSignal
  onReady?: () => void
  onError?: (err: unknown) => void
}

export type CapsuleSceneHandle = {
  resize: () => void
  kickRender: () => void
  dispose: () => void
}

export function createCapsuleScene(
  options: CreateCapsuleSceneOptions,
): Promise<CapsuleSceneHandle>
