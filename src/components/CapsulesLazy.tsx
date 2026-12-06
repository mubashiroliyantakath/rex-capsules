import {
  lazy,
  Suspense,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import type { CapsulesProps } from '../../registry/rex-capsules/types'

const CapsulesRoot = lazy(() =>
  import('./capsules-entry').then((m) => ({ default: m.Capsules })),
)

const CapsulesOverlay = lazy(() =>
  import('./capsules-entry').then((m) => ({ default: m.Capsules.Overlay })),
)

function Placeholder({ className }: { className?: string }) {
  return (
    <div
      className={className ? `${className} lazy-capsules__placeholder` : 'lazy-capsules__placeholder'}
      aria-hidden="true"
    />
  )
}

function CapsulesSuspense(props: CapsulesProps): ReactElement {
  return (
    <Suspense fallback={<Placeholder className={props.className} />}>
      <CapsulesRoot {...props} />
    </Suspense>
  )
}

function OverlaySuspense({
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children?: ReactNode }): ReactElement {
  return (
    <Suspense fallback={null}>
      <CapsulesOverlay {...props}>{children}</CapsulesOverlay>
    </Suspense>
  )
}

/** Lazy Capsules + Overlay — keeps Three/Rapier out of the initial JS graph. */
export const Capsules = Object.assign(CapsulesSuspense, {
  Overlay: OverlaySuspense,
})
