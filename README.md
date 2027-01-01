# EarthView

A realistic map-viewer **PWA** you can **drive and fly** through: satellite imagery, real terrain, and **LoD2** buildings on a true globe. The serious successor to [Drago-Go](https://github.com/ManuelKugelmann/Drago-Go)'s map engine.

**Stack:** CesiumJS (globe, terrain, imagery, 3D Tiles, camera) + an optional three.js overlay for custom content. Vite + vite-plugin-pwa. See [`docs/engine-investigation.md`](docs/engine-investigation.md) for why the two engines are combined and how.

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

- [x] Cesium core: satellite imagery + globe, fly/drive/orbit, PWA shell, per-branch Pages deploy
- [x] three.js overlay seam (camera sync, ENU frame)
- [ ] Real terrain (ion token, or self-hosted quantized-mesh / Bavaria DGM)
- [ ] LoD2 tileset for Munich (CityGML → 3DCityDB → pg2b3dm), styled by roof/height
- [ ] Drive: wheel-contact height, roads from OSM, a vehicle model
- [ ] Single-context fusion when overlay content needs terrain/building occlusion
- [ ] Offline map packs (reuse Drago-Go's tile-cache idea for imagery + tiles)

## Deploy

Per-branch GitHub Pages (same pattern as Drago-Go): `main` → `/EarthView/`, `dev` → `/EarthView/dev/`, other branches → `/EarthView/<slug>/`. Enable Pages (legacy, `gh-pages` root) after the first deploy creates the branch.

## Credits & licensing

Imagery © Esri/Maxar (default) or © LDBV Bayern (DOP). Buildings: Bayerische Vermessungsverwaltung / LDBV (LoD2, open data) — keep attribution. Cesium © CesiumGS.
