import { useCallback, useId, useRef, useState, type KeyboardEvent } from 'react'
import { EXAMPLES } from '../examples'
import { useSceneZoom } from '../hooks/useSceneZoom'
import { Capsules } from './CapsulesLazy'
import { LazyCapsules } from './LazyCapsules'

export function ExamplesPin() {
  const [active, setActive] = useState(0)
  const example = EXAMPLES[active] ?? EXAMPLES[0]
  const zoom = useSceneZoom(example.zoom ?? 1.9, 0.5)
  const baseId = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selectTab = useCallback((index: number) => {
    const next = Math.max(0, Math.min(index, EXAMPLES.length - 1))
    setActive(next)
    tabRefs.current[next]?.focus()
  }, [])

  const onTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const last = EXAMPLES.length - 1
      let next: number | null = null

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          next = index === last ? 0 : index + 1
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          next = index === 0 ? last : index - 1
          break
        case 'Home':
          next = 0
          break
        case 'End':
          next = last
          break
        default:
          return
      }

      event.preventDefault()
      selectTab(next)
    },
    [selectTab],
  )

  const tabId = (index: number) => `${baseId}-tab-${index}`
  const panelId = `${baseId}-panel`

  return (
    <section className="section" id="examples" aria-labelledby="examples-heading">
      <p className="section__kicker">Examples</p>
      <h2 id="examples-heading" className="section__title">
        A few ways to use it.
      </h2>
      <p className="section__lead">
        Same component. Different blocks, labels, and overlay choices.
      </p>

      <div className="examples__tabs" role="tablist" aria-label="Examples">
        {EXAMPLES.map((item, index) => {
          const selected = active === index
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              id={tabId(index)}
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              tabIndex={selected ? 0 : -1}
              className={`examples__tab${selected ? ' is-active' : ''}`}
              onClick={() => selectTab(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {item.name}
            </button>
          )
        })}
      </div>

      <div
        className="examples__stage"
        role="tabpanel"
        id={panelId}
        aria-labelledby={tabId(active)}
        tabIndex={0}
      >
        <LazyCapsules
          key={example.id}
          blocks={example.blocks}
          tableColor={example.tableColor}
          zoom={zoom}
          className="examples__capsules"
          interactive
        >
          {example.showOverlay && example.overlay ? (
            <Capsules.Overlay>
              <p className="rex-capsules__title">{example.overlay.title}</p>
              <p> {example.overlay.body}</p>
            </Capsules.Overlay>
          ) : null}
        </LazyCapsules>
      </div>
      <p className="examples__detail">{example.detail}</p>
    </section>
  )
}
