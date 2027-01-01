# EarthView — working notes for Claude

A satellite + LoD2 map-viewer PWA you drive and fly through. Rendered in three.js via 3d-tiles-renderer (no Cesium renderer). Successor to Drago-Go's map engine.

## Architecture (read `docs/engine-investigation.md` first)

- **Engine: three.js-native via `3d-tiles-renderer` (NASA-AMMOS)** — one scene, one depth buffer. No Cesium renderer. Decided 2027-01-01 (option C); the Cesium baseline is in git history only.
- The globe is a `GeneratedSurfacePlugin` surface textured by an imagery overlay (`XYZTilesOverlay`, default Esri); navigation is `GlobeControls`. LoD2 will be a second `TilesRenderer` on the 3D Tiles tileset. Terrain via `TerrainRGBMeshPlugin`. Cesium data is reachable via `CesiumIonOverlay` (token) — the data ecosystem, not the renderer.
- Custom content (Drago-Go renderers, vehicles) is plain three.js in the same scene, positioned with `tiles.ellipsoid.getCartographicToPosition(latRad, lonRad, h)` (radians!) under `tiles.group`.
- Keep pure, testable logic (geo maths) free of the renderer/DOM so `npm test` stays fast.
- `3d-tiles-renderer` is version-locked; peer `three >=0.167`. Check the examples under `node_modules/3d-tiles-renderer/` (the package ships `src/`) before trusting online docs — the API moves.

## Conventions

- **Work on `dev`; promote to `main`** only after `npm test` and `npm run build` are clean.
- **Never commit geodata**: raw CityGML, downloaded tiles, generated 3D Tiles. `.gitignore` covers `data/` and `public/lod2/`. Link or host them instead.
- No secrets in the repo. The Cesium ion token lives in `.env` (git-ignored), read via `import.meta.env.VITE_CESIUM_ION_TOKEN`.
- Deploy is the Drago-Go per-branch Pages pattern; `npm run build -- --base=/EarthView/<slug>/` is what CI runs. On Windows/Git Bash set `MSYS_NO_PATHCONV=1` when passing a `--base` that starts with `/`.
- Keep the default runnable **without any token** (satellite + flat terrain), so the page always loads.

## Do not

- Do not pull the full 150 GB Bavaria LoD2 set to prototype — one municipality.
- No git operations (commit, branch, push, stash changes) without an explicit request.
