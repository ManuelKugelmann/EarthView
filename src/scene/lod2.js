// Loads the LoD2 buildings as a Cesium 3D Tiles tileset, if one is configured.
// Build the tileset from Bavaria LoD2 CityGML as described in docs/lod2-pipeline.md.
import * as Cesium from 'cesium';
import { LOD2_TILESET_URL } from '../config.js';

export async function loadLod2(viewer) {
    if (!LOD2_TILESET_URL) {
        console.info('[EarthView] No LOD2_TILESET_URL set — running without buildings. See docs/lod2-pipeline.md.');
        return null;
    }
    try {
        const tileset = await Cesium.Cesium3DTileset.fromUrl(LOD2_TILESET_URL, {
            maximumScreenSpaceError: 16, // lower = sharper + heavier
            dynamicScreenSpaceError: true,
            preloadWhenHidden: false
        });
        viewer.scene.primitives.add(tileset);

        // Plain grey massing until the CityGML semantics (roof/wall/ground) are styled.
        tileset.style = new Cesium.Cesium3DTileStyle({
            color: "color('#c9cdd3')"
        });
        return tileset;
    } catch (e) {
        console.error('[EarthView] Failed to load LoD2 tileset:', e);
        return null;
    }
}
