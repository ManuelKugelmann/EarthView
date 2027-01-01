// EarthView entry point. Cesium owns the globe, terrain, satellite imagery, LoD2 3D Tiles
// and navigation; a three.js overlay rides on top for custom content. See docs/engine-investigation.md.
import * as Cesium from 'cesium';
import { START_VIEW } from './config.js';
import { createViewer } from './scene/viewer.js';
import { loadLod2 } from './scene/lod2.js';
import { FlyController } from './camera/fly.js';
import { DriveController } from './camera/drive.js';
import { ThreeOverlay } from './overlay/threeOverlay.js';
import { createHud } from './ui/hud.js';

async function boot() {
    const viewer = await createViewer('cesium');

    viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(START_VIEW.lon, START_VIEW.lat, START_VIEW.height),
        orientation: {
            heading: Cesium.Math.toRadians(START_VIEW.heading),
            pitch: Cesium.Math.toRadians(START_VIEW.pitch),
            roll: 0
        }
    });

    await loadLod2(viewer);

    // Overlay seam: centred on the start view. No content yet — ready for the Drago-Go heritage layer.
    const overlay = new ThreeOverlay(viewer, document.getElementById('overlay'));
    overlay.setOrigin(START_VIEW.lon, START_VIEW.lat, 0);

    const fly = new FlyController(viewer);
    const drive = new DriveController(viewer);

    function setMode(mode) {
        fly.disable();
        drive.disable();
        // Orbit and fly keep Cesium's mouse look/drag; drive takes over the camera fully.
        viewer.scene.screenSpaceCameraController.enableInputs = mode !== 'drive';
        if (mode === 'fly') fly.enable();
        if (mode === 'drive') drive.enable();
    }

    createHud(document.getElementById('hud'), viewer, { onMode: setMode });

    // Expose for console tinkering during development.
    Object.assign(window, { viewer, overlay, EarthView: { fly, drive, setMode } });
}

boot().catch((e) => {
    console.error('[EarthView] boot failed:', e);
    document.getElementById('hud').textContent = 'EarthView failed to start — see console.';
});
