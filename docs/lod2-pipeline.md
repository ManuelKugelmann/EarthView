# LoD2 buildings → 3D Tiles pipeline

EarthView renders buildings as a **3D Tiles** tileset via a `TilesRenderer` (3d-tiles-renderer), pointed at by `VITE_LOD2_TILESET_URL`. The source is Bavaria's open **LoD2** building model; it has to be converted once, then served as static files.

## 1. Get the data (free, open)

- **Bavaria LoD2 (LoD2-BY):** 3D building models as **CityGML**, **EPSG:25832**, in **2 km × 2 km tiles**, updated weekly. Per district / municipality, or the whole state (~150 GB).
  - Portal: <https://geodaten.bayern.de/opengeodata/> → "3D-Gebäudemodelle (LoD2)".
  - Product page: <https://www.ldbv.bayern.de/produkte/liegenschaftsinformationen/gebaeudemodell.html>
  - Bulk download via metalink + `aria2c` with checksum verification (community docs: <https://github.com/mueckl/opendata_bayern_download>).
- **Nationwide (LoD2-DE):** a separate dataset, delivered annually as a full set, with a small sample zip. <https://www.ldbv.bayern.de/vermessung/zshh/lod2-de_en.html>

Start with **one municipality** (e.g. Munich) — do not pull 150 GB to prototype. Keep raw data out of git (`.gitignore` has `data/` and `public/lod2/`).

## 2. Convert CityGML → 3D Tiles

> Not yet run for this project — the tools and order below are the commonly-used path, to be validated on a first Munich tile.

Most complete route (3D Tiles 1.1, keeps semantics):

1. Import CityGML into **3DCityDB** (PostGIS).
2. Export to 3D Tiles with **[pg2b3dm](https://github.com/geodan/pg2b3dm)** — its docs say it produces `tileset.json`, implicit-tiling subtree files and binary glTF 2.0 (`.glb`), with `EXT_Mesh_Features` / `EXT_Structural_Metadata` so CityGML semantics (roof / wall / ground, gml:id) can survive into the tiles for styling and picking. Confirm that on the first tile.

Quicker first tile (experimental, 3D Tiles 1.0 — good enough to see something):

- **[citygml-to-3dtiles](https://github.com/njam/citygml-to-3dtiles)** — direct CityGML → Cesium, minimal setup.
- **Py3DTilers** — converts/ manipulates 3D Tiles from CityGML, IFC, OBJ, GeoJSON.

Reproject to EPSG:4978 (ECEF) / keep the CRS metadata so 3d-tiles-renderer places the tiles on the globe. 3DCityDB + pg2b3dm handle this; with the quick tools, set the source SRS (25832) explicitly.

## Heights are the trap — read this before wondering why buildings float

LoD2 stores **absolute** heights, not heights above ground. Munich's ground is roughly **500 m**; a building's base coordinate is ~500 m, not 0. Two consequences:

- **Terrain is a prerequisite, not a parallel task.** On the default flat (ellipsoid) globe the tiles sit at their absolute elevation while the "ground" is at 0, so buildings appear to float (or sink). Wire real terrain *before* judging the buildings. Do the Munich terrain step first.
- **Vertical datum mismatch.** Bavaria LoD2 heights are orthometric (**DHHN2016**, height above the geoid), while 3D Tiles geometry is placed against the **ellipsoid (WGS84)**. In Bavaria the geoid undulation is on the order of **~45–50 m**, so ignoring it offsets every building vertically by tens of metres. Apply the geoid correction (or a constant offset as a first approximation) during conversion or when placing the tileset.

## 3. Serve + point EarthView at it

- Put the output under a static host (or `public/lod2/<city>/` for local dev — git-ignored) and set in `.env`:
  ```
  VITE_LOD2_TILESET_URL=/lod2/munich/tileset.json
  ```
- EarthView loads it as a **second `TilesRenderer`** (3d-tiles-renderer) pointed at the tileset, sharing the globe's camera and the one depth buffer, so buildings occlude and are occluded correctly. Refine: colour by `roofType`/height from the CityGML metadata, tune `errorTarget` for performance.

## Licensing

Bavaria LoD2 is open data — keep the attribution line ("Datenquelle: Bayerische Vermessungsverwaltung / LDBV"). Do not commit the raw CityGML or the generated tiles to the repo; link or host them.
