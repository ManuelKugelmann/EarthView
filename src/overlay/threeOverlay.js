// The Drago-Go heritage layer: a three.js scene drawn over the Cesium globe, its camera
// synced to Cesium's every frame. This is the "combine 1 + 2" seam (see docs/engine-investigation.md).
//
// Pattern here: two canvases, camera sync. Cesium owns navigation; on each Cesium postRender we
// copy Cesium's view + projection into the three.js camera and render the overlay on top.
// Georeferenced content is placed in an East-North-Up (ENU) frame at a reference origin near the
// camera, so three.js keeps working in small, precise float coordinates.
//
// Known limits of the two-canvas approach (documented in the investigation): the overlay has its
// own depth buffer, so three.js objects are NOT occluded by terrain or LoD2 buildings, and a fast
// rotation can show a one-frame lag. When ground-level occlusion matters, move this layer into
// Cesium's own WebGL context (single-context fusion) — left as a later step.
import * as Cesium from 'cesium';
import * as THREE from 'three';

export class ThreeOverlay {
    constructor(viewer, canvas) {
        this.viewer = viewer;
        this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(60, 1, 1, 10_000_000);
        this.scene.add(new THREE.AmbientLight(0xffffff, 1.2));
        const sun = new THREE.DirectionalLight(0xffffff, 1.0);
        sun.position.set(0.5, 1, 0.3);
        this.scene.add(sun);

        // ENU origin: the reference point the three.js world is built around.
        this.origin = null; // { cartographic, frame: Cesium.Matrix4, inverse }

        this._resize();
        window.addEventListener('resize', () => this._resize());
        this._render = () => this._syncAndRender();
        viewer.scene.postRender.addEventListener(this._render);
    }

    /** Set (or move) the ENU reference origin to a lon/lat/height. Rebuild content relative to it. */
    setOrigin(lon, lat, height = 0) {
        const cartographic = Cesium.Cartographic.fromDegrees(lon, lat, height);
        const cartesian = Cesium.Cartographic.toCartesian(cartographic);
        const frame = Cesium.Transforms.eastNorthUpToFixedFrame(cartesian);
        this.origin = {
            cartographic,
            frame,
            inverse: Cesium.Matrix4.inverse(frame, new Cesium.Matrix4())
        };
        return this.origin;
    }

    /** Add a three.js object placed at metres east/north/up from the current origin. */
    addAtENU(object3d, east = 0, north = 0, up = 0) {
        object3d.position.set(east, up, -north); // three: x=east, y=up, z=-north (right-handed)
        this.scene.add(object3d);
        return object3d;
    }

    _resize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    _syncAndRender() {
        if (!this.origin) {
            this.renderer.clear();
            return;
        }
        const cam = this.viewer.camera;
        // Cesium camera position/orientation expressed in the ENU frame of the origin.
        const inv = this.origin.inverse;
        const posENU = Cesium.Matrix4.multiplyByPoint(inv, cam.positionWC, new Cesium.Cartesian3());
        const dirENU = Cesium.Matrix4.multiplyByPointAsVector(inv, cam.directionWC, new Cesium.Cartesian3());
        const upENU = Cesium.Matrix4.multiplyByPointAsVector(inv, cam.upWC, new Cesium.Cartesian3());

        // ENU (x=east, y=north, z=up) -> three (x=east, y=up, z=-north).
        this.camera.position.set(posENU.x, posENU.z, -posENU.y);
        const target = new THREE.Vector3(posENU.x + dirENU.x, posENU.z + dirENU.z, -(posENU.y + dirENU.y));
        this.camera.up.set(upENU.x, upENU.z, -upENU.y);
        this.camera.lookAt(target);
        this.camera.fov = Cesium.Math.toDegrees(this.viewer.camera.frustum.fovy ?? this.viewer.camera.frustum.fov ?? 1.0);
        this.camera.updateProjectionMatrix();

        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        this.viewer.scene.postRender.removeEventListener(this._render);
        this.renderer.dispose();
    }
}
