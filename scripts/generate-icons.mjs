// Génère les icônes PWA (PNG) sans dépendance : un haltère clair sur fond gris foncé neutre.
// Usage : node scripts/generate-icons.mjs  →  écrit public/icon-192.png, icon-512.png, apple-touch-icon.png
// et, s'il n'existe pas encore, assets/logo.png : l'haltère seul sur fond transparent, image source de
// l'icône et de l'écran de démarrage Android (US51, `npm run android:assets`). Pour changer le dessin
// de l'app Android, remplacer assets/logo.png : il n'est jamais écrasé par ce script.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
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

/** PNG carré ; `transparent` : fond transparent (RGBA) au lieu du gris foncé. */
function png(size, transparent = false) {
  const channels = transparent ? 4 : 3;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // profondeur
  ihdr[9] = transparent ? 6 : 2; // RGBA ou RGB
  const raw = Buffer.alloc(size * (size * channels + 1));
  let i = 0;
  for (let y = 0; y < size; y++) {
    raw[i++] = 0; // filtre « none »
    for (let x = 0; x < size; x++) {
      const color = pixel(x, y, size);
      raw[i++] = color[0];
      raw[i++] = color[1];
      raw[i++] = color[2];
      if (transparent) raw[i++] = color === BG ? 0 : 255;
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

const logo = new URL('../assets/logo.png', import.meta.url);
if (!existsSync(logo)) {
  mkdirSync(new URL('../assets/', import.meta.url), { recursive: true });
  writeFileSync(logo, png(1024, true));
  console.log('assets/logo.png (1024×1024, fond transparent)');
}
