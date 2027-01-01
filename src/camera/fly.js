// Free-fly camera: WASD to move, R/F up/down, Shift to boost. Mouse look/orbit stays
// Cesium's default. Movement speed scales with height, so it feels right from street to sky.
import * as Cesium from 'cesium';

export class FlyController {
    constructor(viewer) {
        this.viewer = viewer;
        this.keys = new Set();
        this.active = false;
        this._onDown = (e) => this.keys.add(e.code);
        this._onUp = (e) => this.keys.delete(e.code);
        this._tick = () => this._step();
    }

    enable() {
        if (this.active) return;
        this.active = true;
        window.addEventListener('keydown', this._onDown);
        window.addEventListener('keyup', this._onUp);
        this.viewer.scene.preUpdate.addEventListener(this._tick);
    }

    disable() {
        if (!this.active) return;
        this.active = false;
        this.keys.clear();
        window.removeEventListener('keydown', this._onDown);
        window.removeEventListener('keyup', this._onUp);
        this.viewer.scene.preUpdate.removeEventListener(this._tick);
    }

    _step() {
        const k = this.keys;
        if (k.size === 0) return;
        const cam = this.viewer.camera;
        const height = this.viewer.scene.globe.ellipsoid.cartesianToCartographic(cam.position).height;
        const boost = k.has('ShiftLeft') || k.has('ShiftRight') ? 4 : 1;
        // ~2% of height per frame, clamped so it is usable near the ground and not absurd up high.
        const d = Cesium.Math.clamp(height * 0.02, 1.5, 4000) * boost;
        if (k.has('KeyW')) cam.moveForward(d);
        if (k.has('KeyS')) cam.moveBackward(d);
        if (k.has('KeyA')) cam.moveLeft(d);
        if (k.has('KeyD')) cam.moveRight(d);
        if (k.has('KeyR')) cam.moveUp(d);
        if (k.has('KeyF')) cam.moveDown(d);
    }
}
