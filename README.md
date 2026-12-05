# Rex-style “Deep process integration” capsules

High-fidelity fan reproduction of [Superlogical Rex](https://www.superlogical.com/rex), reverse-engineered from `DqsoFrtL2.js` + `CiRjtJTD.js`.

## Ported from Rex

| Rex module | Local file |
|------------|------------|
| `xt` / `St` capsule mesh | `src/capsule-geometry.js` |
| `Tt` SVG → LED lit grid | `src/led-matrix.js` + `public/glyphs/*.svg` |
| `Et` iridescent glass shaders | `src/glass-material.js` |
| `Dt` instanced LED dots | `src/led-dots-material.js` |
| `Nt` contact shadows | `src/table-material.js` |
| `kt` spawn tilt / stack lift | `src/layout.js` |
| `CiRjtJTD` Rapier grab | `src/physics.js` |
| `Mt` area-light PMREM | `src/rex-environment.js` |
| `Et` / `Qe` transmission glass | `src/mesh-transmission-material.js` + `src/glass-material.js` |
| `Pt` AgX + grain grade | `src/film-effect.js` + `src/postfx.js` |
| `Ue` mipmap bloom | `postprocessing` `BloomEffect` in `src/postfx.js` |
| `lt` layout, `et` brands | `src/integrations.js` |

## Run

```bash
npm install
npm run dev
```

WebGL2 required. Static fallback: `/reference/capsules.webp`.

## Remaining differences

Multisampled forward+ / exact `postprocessing` effect merge order may still differ slightly from the minified Rex bundle. Transmission material is vendored from drei’s `MeshTransmissionMaterial` with Rex `Et` shader patches.

Tune in `src/integrations.js` (`TUNE`) and `src/rex-constants.js`.