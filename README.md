# Capsules

Unofficial fan project: a shadcn registry + demo for interactive glass LED capsules (React).

**Live:** [rex-capsules.vercel.app](https://rex-capsules.vercel.app) · **Source:** [github.com/mubashiroliyantakath/rex-capsules](https://github.com/mubashiroliyantakath/rex-capsules) · **Agents:** [llms.txt](https://rex-capsules.vercel.app/llms.txt)

**Not affiliated with [Superlogical](https://www.superlogical.com) or [Rex](https://www.superlogical.com/rex).** The visual idea is heavily inspired by the capsules section on the Rex marketing site. This repo is an independent recreation so you can install similar blocks into your own apps with custom glyphs and brands.

## Develop

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Registry payloads are served from `/r`.

```bash
npm run registry:build   # writes public/r/*.json
```

## Install into another app

In the consumer `components.json`:

```json
{
  "registries": {
    "@capsules": "https://rex-capsules.vercel.app/r/{name}.json"
  }
}
```

Then:

```bash
npx shadcn@latest add @capsules/capsules
```

## Component API

```tsx
import { Capsules, layoutCapsules } from "@/components/rex-capsules"
import "@/components/rex-capsules/capsules.css"

<Capsules blocks={blocks} tableColor="#191b17" interactive>
  <Capsules.Overlay>
    <h2>Optional overlay</h2>
  </Capsules.Overlay>
</Capsules>
```

`tableColor` retints the floor, scene backdrop, env bake, and loading paper (default `#191b17`).

- `poster` — shown when WebGL init fails (single remaining slot; `fallback` was removed). Pass an `<img>` or any node.
- `reducedMotion` — omitted follows `prefers-reduced-motion: reduce`; `true` / `false` forces it.
- Keyboard (when `interactive`): focus the canvas; `[` / `]` (or PageUp / PageDown) cycle; Space / Enter grab or release; arrow keys nudge while held (Shift = larger step); Escape releases.

### Tune options

Pass a partial `tune` object to nudge look-dev without forking the scene. Missing keys keep the Rex marketing defaults (`DEFAULT_TUNE` in [`registry/rex-capsules/lib/tune.ts`](registry/rex-capsules/lib/tune.ts)).

```tsx
<Capsules blocks={blocks} tune={{ bloom: 1.2, grain: 0.05, vignette: 0.5 }} />
```

| Key | Default | What it does |
| --- | --- | --- |
| `bloom` | `0.9` | Bloom intensity on bright LEDs and highlights. |
| `bloomRadius` | `0.7` | How far the bloom softens outward. |
| `bloomThreshold` | `1` | Luminance cutoff — only brighter pixels bloom. |
| `bloomSmoothing` | `0.2` | Softens the bloom threshold edge. |
| `environment` | `1` | Scene environment-map strength (reflections on glass). |
| `shadow` | `0.75` | Soft drop-shadow strength on the table. |
| `shadowRadius` | `20` | Soft-shadow blur radius (shadow-map pixels). |
| `exposure` | `1` | Overall film exposure / brightness. |
| `vignette` | `0.35` | Edge darkening (0 = none). |
| `grain` | `0.02` | Film-grain amount. |
| `inside` | `0.35` | Inner capsule / LED grid environment intensity. |
| `contact` | `0.55` | Contact-shadow strength where pucks meet the table. |
| `glow` | `0.25` | LED band glow through the glass. |
| `wash` | `0.5` | Soft light wash across the glass face. |
| `dispersion` | `0.04` | Chromatic aberration (RGB split) in the glass. |
| `blur` | `0` | Anisotropic blur through the glass transmission. |
| `iridescence` | `1` | Thin-film rainbow sheen on the glass. |
| `rimBlur` | `5` | Softness of the glass rim refraction. |

Source of truth: [`registry/rex-capsules`](registry/rex-capsules). Built item: [`public/r/capsules.json`](public/r/capsules.json).

## Licence

MIT — see [LICENSE](LICENSE).
