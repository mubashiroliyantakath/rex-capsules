import { useState } from 'react'
import { Capsules } from '../../registry/rex-capsules'
import '../../registry/rex-capsules/capsules.css'
import { EXAMPLES } from '../examples'
import { useSceneZoom } from '../hooks/useSceneZoom'

export function ExamplesPin() {
  const [active, setActive] = useState(0)
  const example = EXAMPLES[active] ?? EXAMPLES[0]
  const zoom = useSceneZoom(example.zoom ?? 1.9, 0.5)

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
        {EXAMPLES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active === index}
            className={`examples__tab${active === index ? ' is-active' : ''}`}
            onClick={() => setActive(index)}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="examples__stage">
            <Capsules
              key={example.id}
              blocks={example.blocks}
              tableColor={example.tableColor}
              zoom={zoom}
              className="examples__capsules"
              interactive
            >
          {example.showOverlay && example.overlay ? (
            <Capsules.Overlay>
              <h2>{example.overlay.title}</h2>
              <p> {example.overlay.body}</p>
            </Capsules.Overlay>
          ) : null}
        </Capsules>
      </div>
      <p className="examples__detail">{example.detail}</p>
    </section>
  )
}
