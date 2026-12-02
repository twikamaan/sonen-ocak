// Sönen Ocak - Mobil VRAM & FPS için PNG boyut optimizasyonu (Nearest-Neighbor)
// - tiles/: tam 64x64
// - trees/, buildings/, landmarks/, obstacles/: maks 256x256
// - karakter, NPC, düşman, büyü, ikon ve küçük objeler: maks 128x128 (portreler maks 160x160)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TARGET_DIR = path.join(ROOT, 'public', 'assets');

const SKIP = new Set([
  'master_asset_sheet.png',
  'world_expansion_asset_sheet.png',
  'npcs_monsters_dungeon_asset_sheet.png',
  'farming_weapons_obstacles_master_sheet.png',
]);

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function resizeNearest(png, dstW, dstH) {
  const { width: srcW, height: srcH, data: src } = png;
  const out = new PNG({ width: dstW, height: dstH });
  const dst = out.data;
  for (let y = 0; y < dstH; y++) {
    const sy = Math.min(srcH - 1, Math.floor((y * srcH) / dstH));
    for (let x = 0; x < dstW; x++) {
      const sx = Math.min(srcW - 1, Math.floor((x * srcW) / dstW));
      const si = (sy * srcW + sx) * 4;
      const di = (y * dstW + x) * 4;
      dst[di] = src[si];
      dst[di + 1] = src[si + 1];
      dst[di + 2] = src[si + 2];
      dst[di + 3] = src[si + 3];
    }
  }
  return out;
}

function getLimit(relPath) {
  const norm = relPath.split(path.sep).join('/');
  if (norm.includes('/tiles/')) return { exact: 64 };
  if (
    norm.includes('/trees/') ||
    norm.includes('02_buildings/') ||
    norm.includes('01_buildings/') ||
    norm.includes('02_landmarks/') ||
    norm.includes('03_obstacles/')
  ) {
    return { max: 256 };
  }
  if (norm.includes('05_portraits/')) return { max: 160 };
  return { max: 128 };
}

const files = walk(TARGET_DIR);
let resizedCount = 0;
let bytesBefore = 0;
let bytesAfter = 0;

for (const file of files) {
  const name = path.basename(file);
  if (!name.toLowerCase().endsWith('.png') || SKIP.has(name)) continue;

  const rel = path.relative(TARGET_DIR, file);
  const buf = fs.readFileSync(file);
  bytesBefore += buf.length;

  const png = PNG.sync.read(buf);
  const { width: w, height: h } = png;
  const lim = getLimit(rel);

  let nw = w;
  let nh = h;
  if (lim.exact) {
    nw = lim.exact;
    nh = lim.exact;
  } else if (Math.max(w, h) > lim.max) {
    const ratio = lim.max / Math.max(w, h);
    nw = Math.max(1, Math.round(w * ratio));
    nh = Math.max(1, Math.round(h * ratio));
  }

  if (nw !== w || nh !== h) {
    const outPng = resizeNearest(png, nw, nh);
    const outBuf = PNG.sync.write(outPng);
    fs.writeFileSync(file, outBuf);
    bytesAfter += outBuf.length;
    resizedCount++;
  } else {
    bytesAfter += buf.length;
  }
}

const savedMB = ((bytesBefore - bytesAfter) / (1024 * 1024)).toFixed(2);
console.log(
  `Mobil asset optimizasyonu tamamlandı: ${resizedCount} PNG yeniden boyutlandırıldı ` +
    `(${(bytesBefore / 1024 / 1024).toFixed(2)} MB -> ${(bytesAfter / 1024 / 1024).toFixed(2)} MB, kazanç: ${savedMB} MB).`
);
