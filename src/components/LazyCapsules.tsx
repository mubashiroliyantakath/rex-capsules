import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CapsuleBlock, CapsuleTune } from '../../registry/rex-capsules/types'
import { Capsules } from './CapsulesLazy'

const POSTER_SRC = '/capsules-poster.webp'

const CAPSULES_POSTER = (
  <img
    src={POSTER_SRC}
    alt=""
    aria-hidden="true"
    draggable={false}
  />
)

type Props = {
  blocks: CapsuleBlock[]
  tableColor?: string
  zoom?: number
  className?: string
  interactive?: boolean
  tune?: Partial<CapsuleTune>
  children?: ReactNode
  /** Root margin for when to mount the WebGL scene. */
  rootMargin?: string
}

/**
 * Defer mounting Capsules until near the viewport (code-split / GPU).
 * Once mounted, keep the scene alive — the engine already pauses the
 * render loop when off-screen / tab-hidden, so unmounting would only
 * force a full WebGL rebuild on scroll-back.
 *
 * On WebGL/init failure, Capsules keeps rendering with the `poster` slot
 * and still mounts `children` (overlays).
 */
export function LazyCapsules({
  blocks,
  tableColor,
  zoom,
  className,
  interactive = true,
  tune,
  children,
  rootMargin = '120px',
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (mounted) return
    const el = hostRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if ((entry?.intersectionRatio ?? 0) > 0) {
          setMounted(true)
        }
      },
      { rootMargin, threshold: [0, 0.01] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [rootMargin, mounted])

  return (
    <div ref={hostRef} className={className}>
      {mounted ? (
        <Capsules
          blocks={blocks}
          tableColor={tableColor}
          zoom={zoom}
          interactive={interactive}
          tune={tune}
          className="lazy-capsules__scene"
          poster={CAPSULES_POSTER}
        >
          {children}
        </Capsules>
      ) : (
        <div className="lazy-capsules__placeholder" aria-hidden="true" />
      )}
    </div>
  )
}
