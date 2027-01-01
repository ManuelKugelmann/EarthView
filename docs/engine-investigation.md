# Engine investigation: can Cesium (1) and a three.js fork (2) be combined?

**Short answer: yes — three ways, and EarthView chose C.** Cesium and three.js combine either by overlaying two canvases (A), by sharing one WebGL context (B), or by dropping Cesium entirely for a three.js-native 3D Tiles renderer (C) that keeps Drago-Go's code in the same scene. **C is the decision** (2027-01-01): it is the most faithful to "based on Drago-Go", the only no-compromise answer for the drive case (a vehicle correctly hidden behind buildings), and ~12× lighter to ship. The Cesium baseline (A) lives on in git history (branch `spike` / pre-pivot commits) as the reference it was.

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

## Decision: option C (3DTilesRendererJS)

Chosen for: one engine, **one depth buffer** (correct occlusion everywhere — the drive case works, a vehicle hides behind buildings), Drago-Go's three.js renderers drop straight in, and a far lighter ship (~780 KiB / 8 files vs the Cesium baseline's ~9.3 MB / 266). "Based on Drago-Go" in the literal sense — same renderer.

What we give up vs Cesium, and the mitigations:
- **Batteries:** imagery + terrain + tiles are assembled from plugins rather than built in. In practice small — the spike was one `TilesRenderer` + `GeneratedSurfacePlugin` + `XYZTilesOverlay`.
- **Cesium's richer built-ins** (time-dynamic lighting, geocoder): not present. Cesium's *data* is still reachable — `CesiumIonOverlay` pulls ion imagery (e.g. Sentinel-2) and ion assets with a token.
- **Younger, faster-moving API:** version-locked (`3d-tiles-renderer` pinned, peer `three >=0.167`).

How the pieces map on C:
- **Satellite/aerial:** `XYZTilesOverlay` / `WMTSTilesOverlay` / `WMSTilesOverlay` / `CesiumIonOverlay` on a `GeneratedSurfacePlugin` surface.
- **Terrain:** `TerrainRGBMeshPlugin` (Terrain-RGB source), or ion via overlay.
- **LoD2 buildings:** a second `TilesRenderer` pointed at the 3D Tiles tileset (docs/lod2-pipeline.md).
- **Navigation:** `GlobeControls`; fly/drive controllers are built on the three.js camera (roadmap).

Reused from Drago-Go: the PWA shell, per-branch Pages deploy, geo maths, the offline tile-cache pattern, the geodata know-how — and now its three.js renderers directly.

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
