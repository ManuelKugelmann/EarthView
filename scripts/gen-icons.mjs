// App icons (192/512, plain + maskable). No image dependency: the PNGs are written directly,
// and a simple globe is drawn, so the build never depends on an external file.
// Drop your own PNGs in public/art/app-icon/ with the same names to override.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public');

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
}

function png(size, pixel) {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0);
    ihdr.writeUInt32BE(size, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    const raw = Buffer.alloc(size * (size * 4 + 1));
    let p = 0;
    for (let y = 0; y < size; y++) {
        raw[p++] = 0; // filter: none
        for (let x = 0; x < size; x++) for (const c of pixel((x + 0.5) / size, (y + 0.5) / size)) raw[p++] = c;
    }
    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', ihdr),
        chunk('IDAT', deflateSync(raw)),
        chunk('IEND', Buffer.alloc(0))
    ]);
}

const dist2 = (x, y, cx, cy) => (x - cx) ** 2 + (y - cy) ** 2;

// A little landmass field so the globe isn't a plain circle.
function land(u, v) {
    const n =
        Math.sin(u * 22 + 1.3) * Math.cos(v * 18 - 0.7) +
        0.6 * Math.sin(u * 9 - 2.1) * Math.sin(v * 11 + 0.4);
    return n > 0.35;
}

/** The drawn fallback: a blue globe with land; pad = safe margin for maskable icons. */
function globe(pad) {
    return (u, v) => {
        const x = (u - 0.5) / (1 - 2 * pad) + 0.5;
        const y = (v - 0.5) / (1 - 2 * pad) + 0.5;
        const r2 = dist2(x, y, 0.5, 0.5);
        if (r2 <= 0.37 ** 2) {
            // fake lighting: brighter top-left
            const shade = 1 - (x - 0.35) * 0.4 - (y - 0.35) * 0.4;
            if (land(x, y)) return [Math.round(74 * shade), Math.round(140 * shade), Math.round(86 * shade), 255];
            return [Math.round(38 * shade), Math.round(110 * shade), Math.round(180 * shade), 255];
        }
        return [11, 27, 43, 255]; // background #0b1b2b
    };
}

const PAINTED = `${OUT}/art/app-icon`;
mkdirSync(OUT, { recursive: true });
for (const s of [192, 512]) {
    for (const [name, pad] of [[`pwa-${s}x${s}.png`, 0.04], [`maskable-${s}.png`, 0.16]]) {
        if (existsSync(`${PAINTED}/${name}`)) copyFileSync(`${PAINTED}/${name}`, `${OUT}/${name}`);
        else writeFileSync(`${OUT}/${name}`, png(s, globe(pad)));
    }
}
console.log(existsSync(PAINTED) ? 'Icons: from public/art/app-icon.' : 'Icons: drawn globe.');
