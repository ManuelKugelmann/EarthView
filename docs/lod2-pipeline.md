# LoD2 buildings → 3D Tiles pipeline

EarthView renders buildings as a Cesium **3D Tiles** tileset (`src/scene/lod2.js`, pointed at by `VITE_LOD2_TILESET_URL`). The source is Bavaria's open **LoD2** building model; it has to be converted once, then served as static files.

## 1. Get the data (free, open)

- **Bavaria LoD2 (LoD2-BY):** 3D building models as **CityGML**, **EPSG:25832**, in **2 km × 2 km tiles**, updated weekly. Per district / municipality, or the whole state (~150 GB).
  - Portal: <https://geodaten.bayern.de/opengeodata/> → "3D-Gebäudemodelle (LoD2)".
  - Product page: <https://www.ldbv.bayern.de/produkte/liegenschaftsinformationen/gebaeudemodell.html>
  - Bulk download via metalink + `aria2c` with checksum verification (community docs: <https://github.com/mueckl/opendata_bayern_download>).
- **Nationwide (LoD2-DE):** a separate dataset, delivered annually as a full set, with a small sample zip. <https://www.ldbv.bayern.de/vermessung/zshh/lod2-de_en.html>

Start with **one municipality** (e.g. Munich) — do not pull 150 GB to prototype. Keep raw data out of git (`.gitignore` has `data/` and `public/lod2/`).

## 2. Convert CityGML → 3D Tiles

Recommended (robust, current, 3D Tiles 1.1):

1. Import CityGML into **3DCityDB** (PostGIS).
2. Export to 3D Tiles with **[pg2b3dm](https://github.com/geodan/pg2b3dm)** — produces `tileset.json`, implicit-tiling subtree files and binary glTF 2.0 (`.glb`). Supports `EXT_Mesh_Features` / `EXT_Structural_Metadata`, so CityGML semantics (roof / wall / ground, gml:id) survive into the tiles for styling and picking.

Quicker first tile (experimental, 3D Tiles 1.0 — good enough to see something):

- **[citygml-to-3dtiles](https://github.com/njam/citygml-to-3dtiles)** — direct CityGML → Cesium, minimal setup.
- **Py3DTilers** — converts/ manipulates 3D Tiles from CityGML, IFC, OBJ, GeoJSON.

Reproject to EPSG:4978 (ECEF) / keep the CRS metadata so Cesium places the tiles on the globe. 3DCityDB + pg2b3dm handle this; with the quick tools, set the source SRS (25832) explicitly.

## 3. Serve + point EarthView at it

- Put the output under a static host (or `public/lod2/<city>/` for local dev — git-ignored) and set in `.env`:
  ```
  VITE_LOD2_TILESET_URL=/lod2/munich/tileset.json
  ```
- `src/scene/lod2.js` loads it, styles it plain grey, and adds it to the scene. Refine: colour by `roofType`/height from the CityGML metadata, cap `maximumScreenSpaceError` for performance.

## Licensing

Bavaria LoD2 is open data — keep the attribution line ("Datenquelle: Bayerische Vermessungsverwaltung / LDBV"). Do not commit the raw CityGML or the generated tiles to the repo; link or host them.
