// Builds the Cesium viewer: base imagery + terrain, lean UI, sensible defaults.
import * as Cesium from 'cesium';
import { ION_TOKEN, IMAGERY } from '../config.js';

function imageryProvider() {
    switch (IMAGERY) {
        case 'osm':
            return new Cesium.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' });
        case 'ion':
            // Default ion imagery (Bing aerial). Needs a valid ION_TOKEN.
            return undefined; // let Cesium use ion default when a token is set
        case 'dop-bayern':
            // Bavaria aerial orthophoto (DOP). Endpoint to verify against its WMTS capabilities:
            // https://geoservices.bayern.de/od/wmts/dop/v1/dop20/{TileMatrix}/{TileCol}/{TileRow}.png
            return new Cesium.UrlTemplateImageryProvider({
                url: 'https://geoservices.bayern.de/od/wmts/dop/v1/dop20/{z}/{x}/{y}.png',
                maximumLevel: 20,
                credit: 'Aerial imagery © LDBV Bayern (DOP)'
            });
        case 'satellite':
        default:
            // Esri World Imagery — global satellite, token-free, fine for development.
            return new Cesium.UrlTemplateImageryProvider({
                url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                maximumLevel: 19,
                credit: 'Imagery © Esri, Maxar, Earthstar Geographics'
            });
    }
}

export async function createViewer(containerId) {
    if (ION_TOKEN) Cesium.Ion.defaultAccessToken = ION_TOKEN;

    const useIonImagery = IMAGERY === 'ion' && Boolean(ION_TOKEN);
    const provider = useIonImagery ? undefined : imageryProvider();

    const viewer = new Cesium.Viewer(containerId, {
        baseLayer: provider ? Cesium.ImageryLayer.fromProviderAsync(Promise.resolve(provider), {}) : undefined,
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        timeline: false,
        animation: false,
        fullscreenButton: false,
        selectionIndicator: false,
        infoBox: false,
        // The three.js overlay renders into its own canvas; keep Cesium's here.
        contextOptions: { webgl: { alpha: false } }
    });

    // Real terrain needs an ion token; without one, stay flat but keep satellite + buildings.
    if (ION_TOKEN) {
        try {
            viewer.scene.setTerrain(Cesium.Terrain.fromWorldTerrain());
        } catch (e) {
            console.warn('[EarthView] world terrain unavailable, staying flat:', e);
        }
    }

    viewer.scene.globe.depthTestAgainstTerrain = true;
    viewer.scene.screenSpaceCameraController.enableCollisionDetection = true;
    viewer.cesiumWidget.creditContainer.style.display = 'block';
    return viewer;
}
