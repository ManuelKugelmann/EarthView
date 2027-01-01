// Central configuration. Nothing secret here; override through a local .env
// (VITE_* variables, git-ignored). See README.md.

// Base satellite imagery: a standard XYZ raster source, textured onto the globe by
// 3d-tiles-renderer's XYZTilesOverlay. Default is token-free Esri World Imagery.
// Alternatives: OSM 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', Bavaria DOP, or
// (with a token) a CesiumIonOverlay — see src/main.js.
export const IMAGERY_URL = import.meta.env.VITE_IMAGERY_URL
    || 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

// Optional Cesium ion token — only needed if you switch an overlay to CesiumIonOverlay
// (e.g. Sentinel-2 imagery) or add ion world terrain.
export const ION_TOKEN = import.meta.env.VITE_CESIUM_ION_TOKEN || '';

// LoD2 buildings: a 3D Tiles tileset.json URL, loaded by its own TilesRenderer
// (see docs/lod2-pipeline.md). Empty until you have built one.
export const LOD2_TILESET_URL = import.meta.env.VITE_LOD2_TILESET_URL || '';

// Where the camera opens: Fürstenfeldbruck (FFB), west of Munich. Degrees / metres.
export const START_VIEW = {
    lat: 48.1772,
    lon: 11.2561,
    height: 12000
};
