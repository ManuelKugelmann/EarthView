// Central configuration. Nothing secret lives here; override through a local .env
// (VITE_* variables) which is git-ignored. See README.md.

// Optional Cesium ion access token. With it you get Cesium World Terrain and ion
// imagery. Without it EarthView falls back to flat terrain + token-free satellite.
export const ION_TOKEN = import.meta.env.VITE_CESIUM_ION_TOKEN || '';

// The LoD2 buildings: a Cesium 3D Tiles tileset.json URL (see docs/lod2-pipeline.md).
// Empty until you have built one; the viewer runs fine without it.
export const LOD2_TILESET_URL = import.meta.env.VITE_LOD2_TILESET_URL || '';

// Base imagery layer:
//   'satellite'  Esri World Imagery, global, no token (default)
//   'osm'        OpenStreetMap raster, no token
//   'ion'        Cesium ion default imagery (needs ION_TOKEN)
//   'dop-bayern' Bavaria aerial DOP (WMTS, Bavaria only) — verify the endpoint in src/scene/viewer.js
export const IMAGERY = import.meta.env.VITE_IMAGERY || 'satellite';

// Where the camera opens: Munich, in the LoD2-BY coverage. Degrees / metres.
export const START_VIEW = {
    lon: 11.5754,
    lat: 48.1372,
    height: 1800,
    heading: 20,
    pitch: -30
};
