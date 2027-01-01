import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceMeters, tileAt, pointOfTile, offset } from '../src/geo.js';

test('distanceMeters: Munich Marienplatz to Frauenkirche ~ 180 m', () => {
    const d = distanceMeters({ lat: 48.1374, lon: 11.5755 }, { lat: 48.1385, lon: 11.5736 });
    assert.ok(d > 150 && d < 210, `got ${d}`);
});

test('distanceMeters: a point to itself is 0', () => {
    assert.equal(distanceMeters({ lat: 48, lon: 11 }, { lat: 48, lon: 11 }), 0);
});

test('tileAt / pointOfTile round-trip', () => {
    const z = 14;
    const { x, y } = tileAt(48.137, 11.575, z);
    const back = pointOfTile(x, y, z);
    assert.ok(Math.abs(back.lat - 48.137) < 1e-6, `lat ${back.lat}`);
    assert.ok(Math.abs(back.lon - 11.575) < 1e-6, `lon ${back.lon}`);
});

test('offset: 1000 m due east lands east at (almost) the same latitude', () => {
    const p = offset({ lat: 48.137, lon: 11.575 }, 1000, 90);
    assert.ok(p.lon > 11.575, 'moved east');
    assert.ok(Math.abs(p.lat - 48.137) < 0.01, `lat barely changed: ${p.lat}`);
    const d = distanceMeters({ lat: 48.137, lon: 11.575 }, p);
    assert.ok(Math.abs(d - 1000) < 1, `distance ~1000: ${d}`);
});
