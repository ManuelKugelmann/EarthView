// Drive camera: first-person at eye height, clamped to the ground (terrain + buildings).
// W/S accelerate/brake, A/D steer. A starting point — no physics, no collision yet.
// TODO: wheel-contact height from sampleHeight at four corners, suspension, roads from OSM.
import * as Cesium from 'cesium';

const EYE_HEIGHT = 1.6; // metres above ground

export class DriveController {
    constructor(viewer) {
        this.viewer = viewer;
        this.keys = new Set();
        this.active = false;
        this.speed = 0; // m/s
        this.heading = 0; // radians
        this.carto = null; // current ground position
        this._onDown = (e) => this.keys.add(e.code);
        this._onUp = (e) => this.keys.delete(e.code);
        // Wall-clock dt: Cesium's clock does not advance unless shouldAnimate is on,
        // so the time passed to preUpdate would be constant and dt would be 0.
        this._tick = () => this._step();
        this._lastMs = undefined;
    }

    enable() {
        if (this.active) return;
        this.active = true;
        const c = this.viewer.camera;
        this.heading = c.heading;
        this.carto = Cesium.Cartographic.fromCartesian(c.position);
        window.addEventListener('keydown', this._onDown);
        window.addEventListener('keyup', this._onUp);
        this.viewer.scene.preUpdate.addEventListener(this._tick);
    }

    disable() {
        if (!this.active) return;
        this.active = false;
        this.keys.clear();
        this._lastMs = undefined;
        window.removeEventListener('keydown', this._onDown);
        window.removeEventListener('keyup', this._onUp);
        this.viewer.scene.preUpdate.removeEventListener(this._tick);
    }

    _step() {
        const now = performance.now();
        const dt = this._lastMs ? Math.min(0.1, (now - this._lastMs) / 1000) : 0;
        this._lastMs = now;
        if (!this.carto || dt === 0) return;

        const k = this.keys;
        const accel = 8; // m/s^2
        const brake = 14;
        const maxSpeed = (k.has('ShiftLeft') || k.has('ShiftRight')) ? 55 : 22; // ~200 / ~80 km/h
        if (k.has('KeyW')) this.speed = Math.min(maxSpeed, this.speed + accel * dt);
        else if (k.has('KeyS')) this.speed = Math.max(-8, this.speed - brake * dt);
        else this.speed *= 1 - Math.min(1, 1.5 * dt); // coast down

        const turnRate = 1.2 * dt * (this.speed >= 0 ? 1 : -1);
        if (k.has('KeyA')) this.heading -= turnRate;
        if (k.has('KeyD')) this.heading += turnRate;

        // Advance along the heading over the ellipsoid.
        const ellipsoid = this.viewer.scene.globe.ellipsoid;
        const dist = this.speed * dt;
        if (dist !== 0) {
            const metresPerRadLat = 6_378_137;
            const dLat = (Math.cos(this.heading) * dist) / metresPerRadLat;
            const dLon = (Math.sin(this.heading) * dist) / (metresPerRadLat * Math.cos(this.carto.latitude));
            this.carto = new Cesium.Cartographic(this.carto.longitude + dLon, this.carto.latitude + dLat, this.carto.height);
        }

        // Clamp to ground: buildings first, then terrain.
        const ground = this.viewer.scene.sampleHeight(this.carto) ?? this.viewer.scene.globe.getHeight(this.carto) ?? this.carto.height;
        const pos = Cesium.Cartesian3.fromRadians(this.carto.longitude, this.carto.latitude, ground + EYE_HEIGHT, ellipsoid);
        this.viewer.camera.setView({
            destination: pos,
            orientation: { heading: this.heading, pitch: Cesium.Math.toRadians(-3), roll: 0 }
        });
    }
}
