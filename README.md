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

Source of truth: [`registry/rex-capsules`](registry/rex-capsules). Built item: [`public/r/capsules.json`](public/r/capsules.json).

WebGL2 required. No static image fallback.
