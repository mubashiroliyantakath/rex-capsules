import { Capsules } from './components/CapsulesLazy'
import { ExamplesPin } from './components/ExamplesPin'
import { InstallActions } from './components/InstallCommand'
import { LazyCapsules } from './components/LazyCapsules'
import { DEMO_BLOCKS } from './demo-blocks'
import { USAGE_BLOCKS, USAGE_OVERLAY } from './examples'
import { useSceneZoom } from './hooks/useSceneZoom'
import './site.css'

const FAQS = [
  {
    q: 'Is this related to Superlogical Rex?',
    a: 'No. This is an unofficial fan project. The look is heavily inspired by the capsules section on the Rex marketing site. It is not made by, endorsed by, or affiliated with Superlogical or Rex.',
  },
  {
    q: 'How do I point shadcn at this registry?',
    a: 'Add a registries entry for @capsules pointing at https://rex-capsules.vercel.app/r/{name}.json, then run npx shadcn@latest add @capsules/capsules.',
  },
  {
    q: 'What lands in my project?',
    a: 'Source files — React wrapper, CSS, layout helper, and the Three/Rapier engine. Dependencies: three, postprocessing, @dimforge/rapier3d-compat.',
  },
  {
    q: 'Can I pass my own glyphs?',
    a: 'Yes. Each block takes a glyph URL or raw SVG string, plus background, foreground, and optional title/index for face etching.',
  },
  {
    q: 'Is the overlay required?',
    a: 'No. Skip Capsules.Overlay for canvas-only. Face labels are also opt-in per block.',
  },
  {
    q: 'Does it work in Next.js?',
    a: 'Yes as a client component. Keep the canvas off the server render.',
  },
]

export function App() {
  const heroZoom = useSceneZoom(1.95, 0.55)
  // Keep framing wide enough that the tabletop fills the panel; a tight zoom
  // on one capsule makes the play walls feel inset inside the canvas.
  const usageZoom = useSceneZoom(1.35, 0.2)

  return (
    <div className="site">
      <header className="top">
        <a className="top__mark" href="#top">
          Capsules
        </a>
        <nav className="top__nav" aria-label="Primary">
          <a href="#examples">Examples</a>
          <a href="#install">Install</a>
          <a href="#faq">FAQ</a>
          <a
            href="https://github.com/mubashiroliyantakath/rex-capsules"
            rel="noopener noreferrer"
            target="_blank"
          >
            GitHub
          </a>
          <a className="top__cta" href="#install">
            Add component
          </a>
        </nav>
      </header>

      <div className="page" id="top">
        <aside className="pane notice" role="note">
          <p>
            <strong>Unofficial fan project.</strong> Not affiliated with{' '}
            <a href="https://www.superlogical.com/rex" rel="noopener noreferrer">
              Superlogical Rex
            </a>
            . The glass capsules are heavily inspired by their marketing site —
            this registry recreates the idea as a reusable React / shadcn
            component for your own brands and glyphs.
          </p>
        </aside>

        <section className="pane hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <h1 id="hero-title">Glass capsules you can install.</h1>
            <p>
              A shadcn-style React component: custom glyphs, colors, layout,
              optional face labels, and an optional overlay — physics included.
            </p>
            <div className="hero__meta">
              <InstallActions />
            </div>
          </div>
          <LazyCapsules
            blocks={DEMO_BLOCKS}
            className="hero__scene"
            zoom={heroZoom}
            interactive
          />
        </section>

        <section className="pane">
          <ExamplesPin />
        </section>

        <section className="pane section" id="install" aria-labelledby="install-heading">
          <p className="section__kicker">Install</p>
          <h2 id="install-heading" className="section__title">
            Add it like any shadcn component.
          </h2>
          <p className="section__lead">
            Point your project at this registry, then pull the Capsules source
            into your app.
          </p>

          <div className="install__grid">
            <div className="install__card">
              <p className="install__label">components.json</p>
              <pre className="install__code">{`{
  "registries": {
    "@capsules": "https://rex-capsules.vercel.app/r/{name}.json"
  }
}`}</pre>
            </div>
            <div className="install__card">
              <p className="install__label">CLI or agent</p>
              <InstallActions block />
              <p className="install__note">
                Registry host:{' '}
                <a href="https://rex-capsules.vercel.app" rel="noopener noreferrer">
                  rex-capsules.vercel.app
                </a>
                . Agent prompt also points at{' '}
                <a href="/llms.txt">llms.txt</a>.
              </p>
            </div>
          </div>
        </section>

        <section className="pane section" id="usage" aria-labelledby="usage-heading">
          <p className="section__kicker">Usage</p>
          <h2 id="usage-heading" className="section__title">
            Pass blocks. Overlay when you need it.
          </h2>
          <p className="section__lead">
            Props drive glyphs and layout. The engine stays Three under the
            canvas.
          </p>

          <div className="usage__layout">
            <pre className="usage__code">{`import { Capsules, layoutCapsules } from "@/components/rex-capsules"
import "@/components/rex-capsules/capsules.css"

const blocks = layoutCapsules([
  {
    id: "claude",
    title: "Claude Code",
    glyph: "/glyphs/claude.svg",
    background: "#E6683D",
    foreground: "#FFFFFF",
  },
])

export function Hero() {
  return (
    <Capsules blocks={blocks} className="h-[36rem]">
      <Capsules.Overlay>
        <p className="rex-capsules__title">${USAGE_OVERLAY.title}</p>
        <p> ${USAGE_OVERLAY.body}</p>
      </Capsules.Overlay>
    </Capsules>
  )
}`}</pre>
            <LazyCapsules
              blocks={USAGE_BLOCKS}
              className="usage__live"
              tableColor="#191b17"
              zoom={usageZoom}
              interactive
            >
              <Capsules.Overlay>
                <p className="rex-capsules__title">{USAGE_OVERLAY.title}</p>
                <p> {USAGE_OVERLAY.body}</p>
              </Capsules.Overlay>
            </LazyCapsules>
          </div>
        </section>

        <section className="pane section" id="faq" aria-labelledby="faq-heading">
          <p className="section__kicker">FAQ</p>
          <h2 id="faq-heading" className="section__title">
            Questions
          </h2>
          <div className="faq__list">
            {FAQS.map((item) => (
              <div className="faq__item" key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="footer">
          <p className="footer__disclaimer">
            Unofficial · Inspired by{' '}
            <a href="https://www.superlogical.com/rex" rel="noopener noreferrer">
              Superlogical Rex
            </a>
            {' '}
            · Not affiliated
          </p>
          <div className="footer__links">
            <a
              href="https://github.com/mubashiroliyantakath/rex-capsules"
              rel="noopener noreferrer"
              target="_blank"
            >
              GitHub
            </a>
            <a href="/llms.txt">llms.txt</a>
            <a href="/r/capsules.json">capsules.json</a>
            <a href="/r/registry.json">registry.json</a>
          </div>
        </footer>
      </div>
    </div>
  )
}
