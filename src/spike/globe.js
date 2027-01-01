// Spike: "Cesium for three.js" — a textured WGS84 globe rendered entirely in three.js
// via 3d-tiles-renderer (NASA-AMMOS), no Cesium. One scene, one depth buffer, so an
// ordinary THREE.Mesh (the Munich marker below) is correctly occluded by the globe —
// the thing the Cesium two-canvas overlay cannot do. See docs/engine-investigation.md (option C).
//
// Assembly verified against the package's own example/three/mapTiles.js (0.5.5):
//   new TilesRenderer()  (no url)  +  GeneratedSurfacePlugin({ overlay })  under  GlobeControls.
import {
    Scene, PerspectiveCamera, WebGLRenderer, Vector3, Matrix4,
    AmbientLight, DirectionalLight, Mesh, ConeGeometry, MeshStandardMaterial, MathUtils
} from 'three';
import { TilesRenderer, GlobeControls } from '3d-tiles-renderer';
import { GeneratedSurfacePlugin, XYZTilesOverlay, TilesFadePlugin } from '3d-tiles-renderer/plugins';
import { START_VIEW } from '../config.js';

// Token-free global satellite, same source as the Cesium baseline.
const ESRI = 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const canvas = document.getElementById('view');
const renderer = new WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio);

const scene = new Scene();
scene.add(new AmbientLight(0xffffff, 1.4));
const sun = new DirectionalLight(0xffffff, 1.2);
sun.position.set(1, 1, 1);
scene.add(sun);

const camera = new PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1e8);

// The globe: a generated ellipsoid surface textured by the Esri XYZ overlay.
const tiles = new TilesRenderer();
tiles.registerPlugin(new TilesFadePlugin());
tiles.registerPlugin(new GeneratedSurfacePlugin({
    overlay: new XYZTilesOverlay({ url: ESRI }),
    projection: 'ellipsoid',
    applyOverlayTexture: true
}));
tiles.group.rotation.x = -Math.PI / 2; // globe pole -> +Y (as in the official example)
tiles.setCamera(camera);
scene.add(tiles.group);

const controls = new GlobeControls(scene, camera, renderer.domElement);
controls.setEllipsoid(tiles.ellipsoid, tiles.group);
controls.enableDamping = true;

// --- open over Munich -------------------------------------------------------
tiles.group.updateMatrixWorld(true);
const latR = MathUtils.degToRad(START_VIEW.lat);
const lonR = MathUtils.degToRad(START_VIEW.lon);
const toWorld = (height) =>
    tiles.ellipsoid.getCartographicToPosition(latR, lonR, height, new Vector3()).applyMatrix4(tiles.group.matrixWorld);
const ground = toWorld(0);
camera.position.copy(toWorld(14000));
camera.lookAt(ground);

// --- proof that plain three.js content composes with the globe --------------
// A 400 m cone standing on Munich, parented to the globe group so it rides the ellipsoid.
// Because everything shares one depth buffer, it is hidden when it rotates behind the earth.
const marker = new Mesh(
    new ConeGeometry(120, 400, 24),
    new MeshStandardMaterial({ color: 0x3aa0ff, emissive: 0x0a2740 })
);
const enu = new Matrix4();
tiles.ellipsoid.getEastNorthUpFrame(latR, lonR, 0, enu); // orient "up" along the surface normal
marker.applyMatrix4(enu);
marker.position.copy(tiles.ellipsoid.getCartographicToPosition(latR, lonR, 200, new Vector3()));
marker.rotateX(Math.PI / 2); // cone's +Y axis -> surface normal
tiles.group.add(marker);

// --- HUD: live camera lat/lon/height ---------------------------------------
const hud = document.getElementById('hud');
hud.innerHTML = `<div class="hud-readout" id="readout">–</div>
    <div class="hud-stamp">EarthView · 3d-tiles-renderer spike (option C)</div>`;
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
    const camLocal = camera.position.clone().applyMatrix4(invGroup);
    const c = tiles.ellipsoid.getPositionToCartographic(camLocal, {});
    if (c) {
        readout.textContent =
            `${MathUtils.radToDeg(c.lat).toFixed(5)}, ${MathUtils.radToDeg(c.lon).toFixed(5)} · ${Math.round(c.height)} m`;
    }
}
frame();

Object.assign(window, { tiles, controls, camera, scene });
