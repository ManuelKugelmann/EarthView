# EarthView

A realistic map-viewer **PWA** you can **drive and fly** through: satellite imagery, real terrain, and **LoD2** buildings on a true globe. The serious successor to [Drago-Go](https://github.com/ManuelKugelmann/Drago-Go)'s map engine.

**Stack:** rendered entirely in **three.js** via **[3d-tiles-renderer](https://github.com/NASA-AMMOS/3DTilesRendererJS)** (NASA-AMMOS) — a globe, imagery, terrain and 3D Tiles in one three.js scene, one depth buffer. Vite + vite-plugin-pwa. Cesium's data ecosystem is still reachable through overlay plugins (ion imagery/terrain) without Cesium's renderer.

Why this engine (and the Cesium alternatives weighed against it): [`docs/engine-investigation.md`](docs/engine-investigation.md). Short version: one scene + one depth buffer means a driven vehicle and Drago-Go's three.js content occlude correctly against the terrain and LoD2 buildings — the thing a Cesium + three.js overlay can't do — and it ships ~12× lighter.

## Quick start

```bash
npm install
npm run dev        # http://localhost:8081
npm test           # geo maths
npm run build      # -> dist/ (PWA)
```

Out of the box it opens over **Fürstenfeldbruck (FFB)** with **token-free Esri World Imagery (satellite)** on a WGS84 globe, no elevation yet, no buildings. Navigation today is `GlobeControls` (drag to orbit, wheel to zoom); a location marker stands on the surface. **Fly and drive controllers are the next milestone** (see the roadmap).

## Configuration (`.env`, git-ignored)

| Variable | Effect |
| --- | --- |
| `VITE_IMAGERY_URL` | XYZ satellite template. Default: Esri World Imagery (no token). Or OSM, Bavaria DOP, … |
| `VITE_CESIUM_ION_TOKEN` | Only if you switch an overlay to `CesiumIonOverlay` (ion imagery like Sentinel-2) or add ion terrain. |
| `VITE_LOD2_TILESET_URL` | URL of your LoD2 **3D Tiles** `tileset.json`. Empty = no buildings. |

## LoD2 buildings

Bavaria publishes LoD2 as open CityGML. Convert once to 3D Tiles, serve statically, point `VITE_LOD2_TILESET_URL` at it. Full recipe: [`docs/lod2-pipeline.md`](docs/lod2-pipeline.md). Raw geodata and generated tiles stay **out of git**.

## Layout

```
src/
  main.js      boot: three.js renderer + globe (3d-tiles-renderer) + GlobeControls + HUD
  config.js    env-driven config + start view (FFB)
  geo.js       pure geo maths (reused from Drago-Go)
  style.css
docs/          engine investigation (why three.js-native), LoD2 pipeline
```

## Roadmap

- [x] Engine decided: three.js-native via 3d-tiles-renderer (see `docs/engine-investigation.md`)
- [x] Satellite globe + GlobeControls, PWA shell, per-branch Pages deploy, opens over FFB
- [ ] **Real terrain** (`TerrainRGBMeshPlugin`, or ion) — prerequisite for buildings (LoD2 heights are absolute)
- [ ] LoD2 buildings: a second `TilesRenderer` on the tileset (CityGML → 3DCityDB → pg2b3dm), heights reconciled (geoid), styled by roof/height
- [ ] **Fly** controller (WASD + look) and **Drive** controller (ground-clamped, roads from OSM, a vehicle model) on the three.js camera
- [ ] Drop in Drago-Go's three.js renderers where useful
- [ ] Offline map packs (reuse Drago-Go's tile-cache idea for imagery + tiles)

## Deploy

Per-branch GitHub Pages (same pattern as Drago-Go): `main` → `/EarthView/`, `dev` → `/EarthView/dev/`, other branches → `/EarthView/<slug>/`. Enable Pages (legacy, `gh-pages` root) after the first deploy creates the branch.

## Credits & licensing

Imagery © Esri/Maxar (default) or © LDBV Bayern (DOP). Buildings: Bayerische Vermessungsverwaltung / LDBV (LoD2, open data) — keep attribution. Renderer: [3d-tiles-renderer](https://github.com/NASA-AMMOS/3DTilesRendererJS) (Apache-2.0, NASA-AMMOS) + [three.js](https://threejs.org).

Note: the Esri World Imagery default is for development convenience; check its terms of use before shipping a public build or pre-caching its tiles offline. For production prefer LDBV DOP (Bavaria), a Cesium ion overlay, or another licensed source.
