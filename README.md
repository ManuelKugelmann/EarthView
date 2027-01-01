# EarthView

A realistic map-viewer **PWA** you can **drive and fly** through: satellite imagery, real terrain, and **LoD2** buildings on a true globe. The serious successor to [Drago-Go](https://github.com/ManuelKugelmann/Drago-Go)'s map engine.

**Stack today:** CesiumJS (globe, terrain, imagery, 3D Tiles, camera) + an optional three.js overlay. Vite + vite-plugin-pwa.

**Engine choice is not final.** [`docs/engine-investigation.md`](docs/engine-investigation.md) lays out three ways to combine Cesium and three.js and recommends spiking a three.js-native 3D Tiles path ([3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS)) before committing — it keeps Drago-Go's code in one scene and is the only option where a driven vehicle is correctly occluded by buildings. The current scaffold is the Cesium-core baseline so there's something to fly now.

## Quick start

```bash
npm install
npm run dev        # http://localhost:8081
npm test           # geo maths
npm run build      # -> dist/ (PWA)
```

Out of the box it opens over Munich with **token-free Esri World Imagery (satellite)**, flat terrain, and no buildings. Controls: **Orbit / Fly / Drive** (HUD, bottom-left). Fly = `WASD` + `R/F`, hold `Shift` to boost. Drive = `W/S` accelerate/brake, `A/D` steer.

## Configuration (`.env`, git-ignored)

| Variable | Effect |
| --- | --- |
| `VITE_CESIUM_ION_TOKEN` | Enables Cesium **World Terrain** (real elevation) and ion imagery. |
| `VITE_IMAGERY` | `satellite` (default, Esri, no token) · `osm` · `ion` · `dop-bayern` (aerial, Bavaria). |
| `VITE_LOD2_TILESET_URL` | URL of your LoD2 **3D Tiles** `tileset.json`. Empty = no buildings. |

## LoD2 buildings

Bavaria publishes LoD2 as open CityGML. Convert once to 3D Tiles, serve statically, point `VITE_LOD2_TILESET_URL` at it. Full recipe: [`docs/lod2-pipeline.md`](docs/lod2-pipeline.md). Raw geodata and generated tiles stay **out of git**.

## Layout

```
src/
  main.js              boot: viewer + LoD2 + overlay + camera modes + HUD
  config.js            env-driven config + start view
  geo.js               pure geo maths (reused from Drago-Go)
  scene/viewer.js      Cesium viewer: imagery + terrain
  scene/lod2.js        LoD2 3D Tiles loader
  camera/fly.js        free-fly controller
  camera/drive.js      ground-clamped drive controller (first cut)
  overlay/threeOverlay.js   three.js overlay, camera synced to Cesium (ENU frame)
  ui/hud.js            mode switch + coordinate readout
docs/                  engine investigation, LoD2 pipeline
```

## Roadmap

- [x] Cesium core baseline: satellite imagery + globe, fly/drive/orbit, PWA shell, per-branch Pages deploy
- [x] three.js overlay seam (camera sync, ENU frame)
- [ ] **Decide the engine**: spike 3DTilesRendererJS (option C) vs keep Cesium core — see `docs/engine-investigation.md`
- [ ] **Real terrain first** (ion token, or self-hosted quantized-mesh / Bavaria DGM) — prerequisite for buildings
- [ ] LoD2 tileset for Munich (CityGML → 3DCityDB → pg2b3dm), heights reconciled (geoid), styled by roof/height
- [ ] Drive: wheel-contact height, roads from OSM, a vehicle model
- [ ] Occlusion for overlay content: single-context fusion, or the move to option C
- [ ] Offline map packs (reuse Drago-Go's tile-cache idea for imagery + tiles)

## Deploy

Per-branch GitHub Pages (same pattern as Drago-Go): `main` → `/EarthView/`, `dev` → `/EarthView/dev/`, other branches → `/EarthView/<slug>/`. Enable Pages (legacy, `gh-pages` root) after the first deploy creates the branch.

## Credits & licensing

Imagery © Esri/Maxar (default) or © LDBV Bayern (DOP). Buildings: Bayerische Vermessungsverwaltung / LDBV (LoD2, open data) — keep attribution. Cesium © CesiumGS.

Note: the Esri World Imagery default is for development convenience; check its terms of use before shipping a public build or pre-caching its tiles offline. For production prefer LDBV DOP (Bavaria), Cesium ion, or another licensed source.
