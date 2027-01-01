// Minimal heads-up UI: mode switch (orbit / fly / drive), a live coordinate readout,
// and the build stamp. No framework.
import * as Cesium from 'cesium';

export function createHud(container, viewer, { onMode }) {
    container.innerHTML = `
        <div class="hud-modes">
            <button data-mode="orbit" class="on">Orbit</button>
            <button data-mode="fly">Fly</button>
            <button data-mode="drive">Drive</button>
        </div>
        <div class="hud-readout" id="readout">–</div>
        <div class="hud-stamp">EarthView ${__VERSION__} · ${__BUILD__}</div>
    `;

    const buttons = [...container.querySelectorAll('.hud-modes button')];
    buttons.forEach((b) => b.addEventListener('click', () => {
        buttons.forEach((x) => x.classList.toggle('on', x === b));
        onMode(b.dataset.mode);
    }));

    const readout = container.querySelector('#readout');
    viewer.scene.postRender.addEventListener(() => {
        const c = Cesium.Cartographic.fromCartesian(viewer.camera.positionWC);
        if (!c) return;
        readout.textContent =
            `${Cesium.Math.toDegrees(c.latitude).toFixed(5)}, ${Cesium.Math.toDegrees(c.longitude).toFixed(5)} · ${Math.round(c.height)} m`;
    });

    return {
        setMode(mode) {
            buttons.forEach((x) => x.classList.toggle('on', x.dataset.mode === mode));
        }
    };
}
