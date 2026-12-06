'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { createCapsuleScene } from './lib/create-capsule-scene.js'
import {
  DEFAULT_TABLE_COLOR,
  type CapsuleBlock,
  type CapsuleTune,
  type CapsulesProps,
} from './types'

type CapsulesContextValue = {
  ready: boolean
  failed: boolean
}

const CapsulesContext = createContext<CapsulesContextValue | null>(null)

function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

function tableInk(hex: string) {
  const raw = hex.replace('#', '')
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  if (full.length < 6) return '#ececea'
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.55 ? '#1a1a18' : '#ececea'
}

function blocksKey(blocks: CapsuleBlock[]) {
  return blocks
    .map(
      (b) =>
        `${b.id}:${b.glyph}:${b.background}:${b.foreground}:${b.x}:${b.y}:${b.rotation ?? 0}:${b.title ?? ''}:${b.index ?? ''}`,
    )
    .join('|')
}

function CapsulesRoot({
  blocks,
  tableColor = DEFAULT_TABLE_COLOR,
  zoom = 1,
  interactive = true,
  reducedMotion,
  poster,
  tune,
  className,
  style,
  children,
  onReady,
  onError,
}: CapsulesProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const key = useMemo(() => blocksKey(blocks), [blocks])
  const tuneKey = useMemo(() => JSON.stringify(tune ?? {}), [tune])

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas || blocks.length === 0) return

    const ac = new AbortController()
    setReady(false)
    setFailed(false)

    void createCapsuleScene({
      canvas,
      stage,
      blocks,
      tableColor,
      zoom,
      interactive,
      reducedMotion,
      signal: ac.signal,
      tune: tune as Partial<CapsuleTune> | undefined,
      onReady: () => {
        if (ac.signal.aborted) return
        setReady(true)
        setFailed(false)
        onReady?.()
      },
      onError: (err: unknown) => {
        if (ac.signal.aborted) return
        setReady(false)
        setFailed(true)
        onError?.(err)
      },
    })

    // AbortSignal listener inside createCapsuleScene owns dispose — avoid double-free.
    return () => {
      ac.abort()
    }
    // Rebuild when block set, table, zoom, tune, or motion prefs change.
  }, [key, tuneKey, interactive, tableColor, zoom, reducedMotion])

  const ctx = useMemo(() => ({ ready, failed }), [ready, failed])
  const mergedStyle = useMemo(
    () => ({
      ...style,
      ['--rex-paper' as string]: tableColor,
      ['--rex-ink' as string]: tableInk(tableColor),
    }),
    [style, tableColor],
  )

  const showPoster = failed && poster != null

  return (
    <CapsulesContext.Provider value={ctx}>
      <div
        className={cn(
          'rex-capsules',
          ready && 'rex-capsules--ready',
          showPoster && 'rex-capsules--poster',
          className,
        )}
        style={mergedStyle}
        data-ready={ready ? '' : undefined}
        data-failed={failed ? '' : undefined}
      >
        <div
          ref={stageRef}
          className="rex-capsules__stage"
          aria-hidden={showPoster ? true : undefined}
        >
          <canvas
            ref={canvasRef}
            className="rex-capsules__canvas"
            aria-hidden={interactive && !showPoster ? undefined : 'true'}
          />
        </div>
        {showPoster ? (
          <div className="rex-capsules__poster">{poster}</div>
        ) : null}
        {children}
      </div>
    </CapsulesContext.Provider>
  )
}

function CapsulesOverlay({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children?: ReactNode }) {
  useCapsules()
  return (
    <div className={cn('rex-capsules__overlay', className)} {...props}>
      {children}
    </div>
  )
}

function useCapsules() {
  const ctx = useContext(CapsulesContext)
  if (!ctx) {
    throw new Error('Capsules compound parts must be used inside <Capsules>')
  }
  return ctx
}

export const Capsules = Object.assign(CapsulesRoot, {
  Overlay: CapsulesOverlay,
})

export { useCapsules }
