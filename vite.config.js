import { defineConfig } from 'vite';
import cesium from 'vite-plugin-cesium';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

// base './': all paths relative. The deploy sets --base per branch
// (main -> /EarthView/, dev -> /EarthView/dev/), see .github/workflows/deploy.yml.
const BUILD = new Date().toISOString().slice(0, 16).replace('T', ' ');
function commitStamp() {
    try {
        const [seconds, hash] = execSync('git log -1 --format=%ct,%h', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split(',');
        return `${new Date(Number(seconds) * 1000).toISOString().slice(0, 16).replace('T', ' ')} · ${hash}`;
    } catch {
        return BUILD;
    }
}
const VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

export default defineConfig(({ command }) => ({
    base: './',
    define: {
        __BUILD__: JSON.stringify(command === 'build' ? commitStamp() : 'dev'),
        __VERSION__: JSON.stringify(VERSION)
    },
    build: { chunkSizeWarningLimit: 4000 },
    plugins: [
        // cesium() — disabled on the spike-3dtr branch: this build is the three.js-native
        // globe (3d-tiles-renderer) and does not use Cesium. Re-enable on the Cesium baseline.
        // cesium(),
        VitePWA({
            registerType: 'autoUpdate',
            manifest: false, // own public/manifest.json
            workbox: {
                // Cesium ships a few large chunks; let them precache.
                maximumFileSizeToCacheInBytes: 12_000_000,
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,wasm}'],
                navigateFallbackDenylist: [/^\/api/],
                runtimeCaching: [
                    {
                        // Satellite / aerial / OSM raster tiles.
                        urlPattern: ({ url }) => /tile|wmts|World_Imagery|arcgisonline|tile\.openstreetmap/i.test(url.href),
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'imagery',
                            expiration: { maxEntries: 4000, maxAgeSeconds: 60 * 60 * 24 * 30 },
                            cacheableResponse: { statuses: [0, 200] }
                        }
                    },
                    {
                        // LoD2 3D Tiles (.json / .glb / .b3dm / subtrees).
                        urlPattern: ({ url }) => /\.(glb|b3dm|subtree|terrain)$|tileset.*\.json$/i.test(url.pathname),
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'tiles3d',
                            expiration: { maxEntries: 6000, maxAgeSeconds: 60 * 60 * 24 * 30 },
                            cacheableResponse: { statuses: [0, 200] }
                        }
                    }
                ]
            },
            devOptions: { enabled: false }
        })
    ]
}));
