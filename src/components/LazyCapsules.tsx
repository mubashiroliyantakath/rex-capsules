import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Capsules, type CapsuleBlock, type CapsuleTune } from '../../registry/rex-capsules'
import '../../registry/rex-capsules/capsules.css'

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

/** Mount Capsules only while near the viewport to keep GPU cost down. */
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
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setActive((entry?.intersectionRatio ?? 0) > 0),
      { rootMargin, threshold: [0, 0.01] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [rootMargin])

  return (
    <div ref={hostRef} className={className}>
      {active ? (
        <Capsules
          blocks={blocks}
          tableColor={tableColor}
          zoom={zoom}
          interactive={interactive}
          tune={tune}
          className="lazy-capsules__scene"
        >
          {children}
        </Capsules>
      ) : (
        <div className="lazy-capsules__placeholder" aria-hidden="true" />
      )}
    </div>
  )
}
