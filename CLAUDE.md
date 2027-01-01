# EarthView — working notes for Claude

A satellite + LoD2 map-viewer PWA you drive and fly through. Cesium core, optional three.js overlay. Successor to Drago-Go's map engine.

## Architecture (read `docs/engine-investigation.md` first)

- **Cesium owns** the globe, terrain, imagery, LoD2 3D Tiles, and all camera/navigation.
- **three.js overlay** (`src/overlay/threeOverlay.js`) rides on top for custom content, camera synced to Cesium via an ENU frame. Two-canvas sync for now; single-context fusion later if occlusion is needed.
- Keep pure, testable logic (geo maths) free of Cesium/DOM so `npm test` stays fast.

## Conventions

- **Work on `dev`; promote to `main`** only after `npm test` and `npm run build` are clean.
- **Never commit geodata**: raw CityGML, downloaded tiles, generated 3D Tiles. `.gitignore` covers `data/` and `public/lod2/`. Link or host them instead.
- No secrets in the repo. The Cesium ion token lives in `.env` (git-ignored), read via `import.meta.env.VITE_CESIUM_ION_TOKEN`.
- Deploy is the Drago-Go per-branch Pages pattern; `npm run build -- --base=/EarthView/<slug>/` is what CI runs. On Windows/Git Bash set `MSYS_NO_PATHCONV=1` when passing a `--base` that starts with `/`.
- Keep the default runnable **without any token** (satellite + flat terrain), so the page always loads.

## Do not

- Do not pull the full 150 GB Bavaria LoD2 set to prototype — one municipality.
- No git operations (commit, branch, push, stash changes) without an explicit request.
