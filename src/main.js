// EarthView — a realistic map viewer you can drive and fly through, rendered entirely in
// three.js via 3d-tiles-renderer (NASA-AMMOS). One scene, one depth buffer: satellite/terrain,
// LoD2 3D Tiles and custom three.js content (Drago-Go heritage, vehicles) all compose and
// occlude correctly. Cesium's data ecosystem is still reachable through overlay plugins
// (CesiumIonOverlay for ion imagery/terrain). See docs/engine-investigation.md (option C, chosen).
import {
    Scene, PerspectiveCamera, WebGLRenderer, Vector3, Matrix4,
    AmbientLight, DirectionalLight, Mesh, ConeGeometry, MeshStandardMaterial, MathUtils
} from 'three';
import { TilesRenderer, GlobeControls } from '3d-tiles-renderer';
import { GeneratedSurfacePlugin, XYZTilesOverlay, TilesFadePlugin } from '3d-tiles-renderer/plugins';
import { START_VIEW, IMAGERY_URL } from './config.js';

const canvas = document.getElementById('view');
const renderer = new WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio);

const scene = new Scene();
scene.add(new AmbientLight(0xffffff, 1.4));
const sun = new DirectionalLight(0xffffff, 1.2);
sun.position.set(1, 1, 1);
scene.add(sun);

const camera = new PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1e8);

// The globe: a generated WGS84 ellipsoid surface textured by a satellite XYZ overlay.
const tiles = new TilesRenderer();
tiles.registerPlugin(new TilesFadePlugin());
tiles.registerPlugin(new GeneratedSurfacePlugin({
    overlay: new XYZTilesOverlay({ url: IMAGERY_URL }),
    projection: 'ellipsoid',
    applyOverlayTexture: true
}));
tiles.group.rotation.x = -Math.PI / 2; // globe pole -> +Y (per the official example)
tiles.setCamera(camera);
scene.add(tiles.group);

const controls = new GlobeControls(scene, camera, renderer.domElement);
controls.setEllipsoid(tiles.ellipsoid, tiles.group);
controls.enableDamping = true;

// Open over the start view.
tiles.group.updateMatrixWorld(true);
const latR = MathUtils.degToRad(START_VIEW.lat);
const lonR = MathUtils.degToRad(START_VIEW.lon);
const toWorld = (height) =>
    tiles.ellipsoid.getCartographicToPosition(latR, lonR, height, new Vector3()).applyMatrix4(tiles.group.matrixWorld);
camera.position.copy(toWorld(START_VIEW.height));
camera.lookAt(toWorld(0));

// Location marker: a plain THREE.Mesh on the surface — demonstrates that custom three.js
// content (the Drago-Go heritage layer, vehicles) rides the globe and occludes correctly.
const marker = new Mesh(
    new ConeGeometry(120, 400, 24),
    new MeshStandardMaterial({ color: 0x3aa0ff, emissive: 0x0a2740 })
);
const enu = new Matrix4();
tiles.ellipsoid.getEastNorthUpFrame(latR, lonR, 0, enu);
marker.applyMatrix4(enu);
marker.position.copy(tiles.ellipsoid.getCartographicToPosition(latR, lonR, 200, new Vector3()));
marker.rotateX(Math.PI / 2);
tiles.group.add(marker);

// HUD: live camera lat/lon/height. (Fly/drive camera controllers are the next milestone —
// GlobeControls gives orbit/zoom today; see the roadmap in README.md.)
const hud = document.getElementById('hud');
hud.innerHTML = `<div class="hud-readout" id="readout">–</div>
    <div class="hud-stamp">EarthView ${__VERSION__} · ${__BUILD__}</div>`;
const readout = document.getElementById('readout');
const invGroup = new Matrix4();

function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function frame() {
    requestAnimationFrame(frame);
    controls.update();
    camera.updateMatrixWorld();
    tiles.setCamera(camera);
    tiles.setResolutionFromRenderer(camera, renderer);
    tiles.update();
    renderer.render(scene, camera);

    invGroup.copy(tiles.group.matrixWorld).invert();
    const c = tiles.ellipsoid.getPositionToCartographic(camera.position.clone().applyMatrix4(invGroup), {});
    if (c) {
        readout.textContent =
            `${MathUtils.radToDeg(c.lat).toFixed(5)}, ${MathUtils.radToDeg(c.lon).toFixed(5)} · ${Math.round(c.height)} m`;
    }
}
frame();

Object.assign(window, { tiles, controls, camera, scene });
