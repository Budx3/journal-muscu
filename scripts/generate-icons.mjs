// Génère les icônes PWA (PNG) sans dépendance : un haltère clair sur fond gris foncé neutre.
// Usage : node scripts/generate-icons.mjs  →  écrit public/icon-192.png, icon-512.png, apple-touch-icon.png
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const BG = [0x29, 0x25, 0x24]; // stone-800
const FG = [0xf5, 0xf5, 0xf4]; // stone-100

// Rectangles en coordonnées normalisées [x0, y0, x1, y1], tous dans la zone sûre « maskable » (80 % central).
const SHAPES = [
  [0.27, 0.47, 0.73, 0.53], // barre
  [0.31, 0.31, 0.37, 0.69], // disque intérieur gauche
  [0.63, 0.31, 0.69, 0.69], // disque intérieur droit
  [0.25, 0.37, 0.31, 0.63], // disque extérieur gauche
  [0.69, 0.37, 0.75, 0.63], // disque extérieur droit
];

function pixel(x, y, size) {
  const u = (x + 0.5) / size;
  const v = (y + 0.5) / size;
  return SHAPES.some(([x0, y0, x1, y1]) => u >= x0 && u < x1 && v >= y0 && v < y1) ? FG : BG;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // profondeur
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc(size * (size * 3 + 1));
  let i = 0;
  for (let y = 0; y < size; y++) {
    raw[i++] = 0; // filtre « none »
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x, y, size);
      raw[i++] = r;
      raw[i++] = g;
      raw[i++] = b;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size));
  console.log(`public/${name} (${size}×${size})`);
}
