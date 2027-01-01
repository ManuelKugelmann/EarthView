# Engine investigation: can Cesium (1) and a three.js fork (2) be combined?

**Short answer: yes, and for EarthView they should be — Cesium as the geospatial core, three.js as an optional overlay.** This is the "combine 1 + 2" the project is built on.

## The question

EarthView wants what Drago-Go's stylised vector renderer does not give: real **satellite imagery**, real **LoD2 buildings**, and free **drive / fly** navigation over a true globe. Two engines were on the table:

1. **CesiumJS** — WGS84 globe, world terrain, imagery layers, 3D Tiles streaming + LOD, camera + georeferencing, time/lighting. The requirements are its home ground, and it matches the HENSOLDT/ESG digital-twin toolchain.
2. **Fork Drago-Go's three.js engine** — reuse the MVT tile pipeline, offline cache, terrain heights and ~100 three.js renderers; hand-build satellite, LoD2 and cameras on top.

## Finding: they combine, two established ways

**A. Two canvases, camera sync (simple overlay).** Cesium renders on its canvas and owns navigation. On Cesium's `preRender`/`postRender` you convert Cesium's camera into a three.js camera (position, orientation, fovy) and render the three.js scene on a second, transparent canvas on top. Plugins exist for exactly this (e.g. `three-to-cesium`, whose `update()` syncs the cameras and renders). This is what `src/overlay/threeOverlay.js` implements.

- **Limits (documented, real):** the overlay has its **own depth buffer**, so three.js objects are *not* occluded by terrain or LoD2 buildings; and a fast camera rotation can show a **one-frame lag** (Cesium updates its camera each frame, three.js draws with last frame's matrix). Fine for labels, markers, effects, sky/vehicles above the roofs — not for things that must hide behind geometry.

**B. Single shared WebGL context (fusion).** three.js draws into Cesium's own canvas/context, so both share the depth buffer and three.js content is correctly occluded by the globe, terrain and tiles. More involved and version-sensitive; the right upgrade when ground-level content must sit *in* the scene. Recent community work (2026) demonstrates it; it is not an official Cesium/three.js feature, so pin versions and re-check on upgrade.

### The coordinate problem and the fix

Cesium uses full earth-radius float64 coordinates; three.js uses float32 and jitters far from its origin. The fix EarthView uses: place three.js content in an **East-North-Up (ENU) frame** at a reference origin near the camera (`ThreeOverlay.setOrigin`). three.js then works in small, precise metre offsets; the overlay converts Cesium's camera into that frame each render. Move the origin when the camera travels far.

## Decision for EarthView

| Concern | Owner |
| --- | --- |
| Globe, terrain, satellite/aerial imagery | **Cesium** |
| LoD2 buildings (3D Tiles streaming + LOD) | **Cesium** (`Cesium3DTileset`) |
| Drive / fly / orbit camera, georeferencing | **Cesium** |
| Custom / stylised content: vehicles, effects, the Drago-Go heritage layer | **three.js overlay** (start with A; move to B if occlusion is needed) |
| PWA shell, per-branch Pages deploy, geo maths, offline-cache pattern, tile know-how | **reused from Drago-Go** |

So option 2 is **not** forked wholesale — Cesium replaces the renderer, because satellite + real LoD2 + true flight over a large area is months of work to hand-roll on the three.js base and is close to free in Cesium. What carries over from Drago-Go is the scaffold, the geospatial know-how, and a three.js layer kept for the things Cesium is weak at.

## Open technical questions (revisit before they bite)

- **Occlusion:** will the overlay need single-context fusion (B), or do markers/effects above the roofs suffice? Decide when the first three.js content lands.
- **Terrain without ion:** world terrain needs a Cesium ion token. Token-free options: a self-hosted quantized-mesh terrain, or Bavaria DGM as terrain-RGB. Flat-but-textured is the current default.
- **Cesium bundle size in a PWA:** Cesium is large; code-split and tune Workbox precache limits (already raised in `vite.config.js`).

## Sources

- [leon-juenemann/cesiumjs-with-threejs](https://github.com/leon-juenemann/cesiumjs-with-threejs)
- [weijun-lab/three-to-cesium](https://github.com/weijun-lab/three-to-cesium)
- [Cesium + Three.js single-context fusion (DEV Community)](https://dev.to/dengxiaoning/cesium-threejs-single-context-fusion-2ecb)
- [Cesium 与 Three.js 结合的 5 个方案 (简书)](https://www.jianshu.com/p/caaf2e44342a)
