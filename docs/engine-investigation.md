# Engine investigation: can Cesium (1) and a three.js fork (2) be combined?

**Short answer: yes — three ways, and the choice is still open.** Cesium and three.js combine either by overlaying two canvases (A), by sharing one WebGL context (B), or by dropping Cesium entirely for a three.js-native 3D Tiles renderer (C) that keeps Drago-Go's code in the same scene. The scaffold currently runs on **A** as a working baseline, but **C is the most faithful to "based on Drago-Go" and the only no-compromise answer for the drive case** (a vehicle correctly hidden behind buildings). Pick deliberately — see the recommendation below.

## The question

EarthView wants what Drago-Go's stylised vector renderer does not give: real **satellite imagery**, real **LoD2 buildings**, and free **drive / fly** navigation over a true globe. Two engines were on the table:

1. **CesiumJS** — WGS84 globe, world terrain, imagery layers, 3D Tiles streaming + LOD, camera + georeferencing, time/lighting. The requirements are its home ground, and it matches the HENSOLDT/ESG digital-twin toolchain.
2. **Fork Drago-Go's three.js engine** — reuse the MVT tile pipeline, offline cache, terrain heights and ~100 three.js renderers; hand-build satellite, LoD2 and cameras on top.

## Finding: they combine, two established ways

**A. Two canvases, camera sync (simple overlay).** Cesium renders on its canvas and owns navigation. On Cesium's `preRender`/`postRender` you convert Cesium's camera into a three.js camera (position, orientation, fovy) and render the three.js scene on a second, transparent canvas on top. Plugins exist for exactly this (e.g. `three-to-cesium`, whose `update()` syncs the cameras and renders). This is what `src/overlay/threeOverlay.js` implements.

- **Limits (documented, real):** the overlay has its **own depth buffer**, so three.js objects are *not* occluded by terrain or LoD2 buildings; and a fast camera rotation can show a **one-frame lag** (Cesium updates its camera each frame, three.js draws with last frame's matrix). Fine for labels, markers, effects, sky/vehicles above the roofs — not for things that must hide behind geometry.

**B. Single shared WebGL context (fusion).** three.js draws into Cesium's own canvas/context, so both share the depth buffer and three.js content is correctly occluded by the globe, terrain and tiles. More involved and version-sensitive; the right upgrade when ground-level content must sit *in* the scene. Recent community work (2026) demonstrates it; it is not an official Cesium/three.js feature, so pin versions and re-check on upgrade.

**C. three.js-native, no Cesium: 3DTilesRendererJS (NASA-AMMOS/JPL).** A 3D Tiles renderer written for three.js. Everything renders in one three.js scene with **one depth buffer**, so LoD2 buildings, a drivable vehicle and any Drago-Go renderer occlude each other correctly — for free. It ships:

- **GlobeControls** (globe navigation) and camera controls;
- plugins for imagery — **TMS/XYZ, WMTS, WMS, vector tiles** — and a **TerrainRGB** mesh plugin for elevation;
- a **Cesium ion** auth plugin (and Google Photorealistic Tiles), a `ReorientationPlugin`, and a `projection` option for the surface shape;
- bindings for three.js (r166+), Babylon, PlayCanvas and react-three-fiber.

This is option 2 done properly: not a hand-rolled fork, but a maintained three.js-native engine. Trade-off vs Cesium: less batteries-included — you assemble imagery + terrain + tiles from plugins rather than getting a full digital-twin viewer out of the box — and a smaller feature surface (time-dynamic lighting, geocoding, etc. are Cesium's). But Drago-Go's ~100 three.js renderers and its MVT/roof code stay directly usable in the same scene, which neither A nor B gives.

### The coordinate problem and the fix

Cesium uses full earth-radius float64 coordinates; three.js uses float32 and jitters far from its origin. The fix EarthView uses: place three.js content in an **East-North-Up (ENU) frame** at a reference origin near the camera (`ThreeOverlay.setOrigin`). three.js then works in small, precise metre offsets; the overlay converts Cesium's camera into that frame each render. Move the origin when the camera travels far.

## Recommendation (the choice is open — decide before building much further)

Two coherent directions, depending on what matters more:

- **If batteries-included speed matters most → Cesium core (A), add three.js overlay only for content above the roofs.** Satellite, terrain, LoD2 3D Tiles, fly/drive/orbit and georeferencing are close to free; the overlay carries labels, effects, sky. Matches the HENSOLDT/ESG digital-twin toolchain. Cost: the overlay can't be occluded, so it's wrong for a vehicle *among* buildings unless you go to single-context fusion (B), which is version-sensitive.
- **If "based on Drago-Go" and the drive case matter most → three.js-native (C) with 3DTilesRendererJS.** One engine, one depth buffer, correct occlusion everywhere, and Drago-Go's renderers drop straight in. Cost: you assemble imagery + terrain + tiles from plugins, and lose Cesium's richer built-ins.

The scaffold runs on **A** today so there's something to fly immediately. Before investing further, a short **spike on C** (load the Munich LoD2 tileset + an XYZ satellite plugin + TerrainRGB under GlobeControls) is worth it — if it carries its weight, it is the better long-term base and the repo pivots to it.

Reused from Drago-Go regardless of the engine: the PWA shell, per-branch Pages deploy, geo maths, the offline tile-cache pattern, and the geodata know-how.

## Open technical questions (revisit before they bite)

- **Occlusion:** will the overlay need single-context fusion (B), or do markers/effects above the roofs suffice? Decide when the first three.js content lands.
- **Terrain without ion:** world terrain needs a Cesium ion token. Token-free options: a self-hosted quantized-mesh terrain, or Bavaria DGM as terrain-RGB. Flat-but-textured is the current default.
- **Cesium bundle size in a PWA:** Cesium is large; code-split and tune Workbox precache limits (already raised in `vite.config.js`).

## Sources

- [leon-juenemann/cesiumjs-with-threejs](https://github.com/leon-juenemann/cesiumjs-with-threejs)
- [weijun-lab/three-to-cesium](https://github.com/weijun-lab/three-to-cesium)
- [Cesium + Three.js single-context fusion (DEV Community)](https://dev.to/dengxiaoning/cesium-threejs-single-context-fusion-2ecb)
- [Cesium 与 Three.js 结合的 5 个方案 (简书)](https://www.jianshu.com/p/caaf2e44342a)
- [NASA-AMMOS/3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS) · [plugins API](https://github.com/NASA-AMMOS/3DTilesRendererJS/blob/master/src/three/plugins/API.md) · [forum intro](https://discourse.threejs.org/t/3d-tiles-renderer-a-3d-tiles-implementation-for-three-js-from-nasa-jpl/44136)
