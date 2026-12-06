import { useEffect, useState } from 'react'

const MOBILE_MQ = '(max-width: 820px)'
const ZOOM_MAX = 3.5

/** Base framing, with a closer pull-in on mobile where detail reads soft. */
export function useSceneZoom(base: number, mobileBoost = 0.45) {
  const [zoom, setZoom] = useState(() =>
    typeof window === 'undefined'
      ? base
      : Math.min(
          ZOOM_MAX,
          base + (window.matchMedia(MOBILE_MQ).matches ? mobileBoost : 0),
        ),
  )

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ)
    const apply = () =>
      setZoom(Math.min(ZOOM_MAX, base + (mq.matches ? mobileBoost : 0)))
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [base, mobileBoost])

  return zoom
}
