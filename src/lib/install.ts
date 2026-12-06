export const INSTALL_COMMAND = 'npx shadcn@latest add @capsules/capsules'

export const REGISTRY_URL = 'https://rex-capsules.vercel.app/r/{name}.json'

export const AGENT_PROMPT = `Install Capsules (unofficial shadcn / React glass LED capsules) into this project.

Important: This is NOT affiliated with Superlogical or Rex. It is an independent fan recreation inspired by https://www.superlogical.com/rex. Do not brand it as official Rex.

Context for agents: https://rex-capsules.vercel.app/llms.txt
Demo: https://rex-capsules.vercel.app
Registry: https://rex-capsules.vercel.app/r/registry.json
Source: https://github.com/mubashiroliyantakath/rex-capsules

Do this:
1. Open or create components.json and add a registries entry:
   "@capsules": "https://rex-capsules.vercel.app/r/{name}.json"
2. Run: npx shadcn@latest add @capsules/capsules
3. Import the component and CSS, e.g.
   import { Capsules, layoutCapsules } from "@/components/rex-capsules"
   import "@/components/rex-capsules/capsules.css"
4. Add a working demo with at least one custom glyph (SVG URL or raw SVG string), background/foreground colors, and optional Capsules.Overlay copy.
5. If this is Next.js / SSR, mount Capsules only on the client. WebGL2 is required. Dependencies: three, postprocessing, @dimforge/rapier3d-compat.

Keep the integration minimal and production-ready.`
