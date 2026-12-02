// Sönen Ocak - asset hazırlama ve kenar temizliği (defringing) scripti
// 1) assets/ klasörünü public/assets/ altına kopyalar
// 2) PNG'lerde dış beyaz/kırık-beyaz arka planı, kapalı beyaz boşlukları (ağaç dalları arası vb.)
//    ve dış konturdaki açık gri / beyazımsı hale (fringe) piksellerini temizler.
//    İçerideki parlak detaylara (ateş, rün parıltısı, gözler, çiçekler) zarar vermez.
// Kullanım: npm run assets
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'assets');
const DST = path.join(ROOT, 'public', 'assets');

// Temizlenmeyecek dosyalar (orijinal arka planlı referans sayfaları)
const SKIP_CLEAN = new Set([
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

function stats(d, i) {
  const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
  const mn = Math.min(r, g, b);
  const mx = Math.max(r, g, b);
  const sat = mx - mn;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return { r, g, b, a, mn, mx, sat, lum };
}

function isExteriorBg(d, i) {
  const { a, mn, sat } = stats(d, i);
  if (a < 32) return true;
  return mn >= 210 && sat <= 32;
}

function isEnclosedWhite(d, i) {
  const { a, mn, sat } = stats(d, i);
  if (a < 32) return false;
  return mn >= 205 && sat <= 32;
}

function hasTransparentNeighbor(d, w, h, x, y, eightWay = true) {
  const dirs = eightWay
    ? [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]
    : [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dx, dy] of dirs) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return true;
    if (d[(ny * w + nx) * 4 + 3] === 0) return true;
  }
  return false;
}

function cleanPng(buf, { skipHoles = false, isTree = false, isBirch = false } = {}) {
  const png = PNG.sync.read(buf);
  const { width: w, height: h, data: d } = png;

  // 1) Dış kenarlardan flood-fill ile arka planı temizle
  const bg = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = y * w + x;
    if (bg[k]) return;
    if (!isExteriorBg(d, k * 4)) return;
    bg[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const k = stack.pop();
    const x = k % w, y = (k / w) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  let cleared = 0;
  for (let k = 0; k < w * h; k++) {
    if (bg[k]) {
      if (d[k * 4 + 3] > 0) cleared++;
      d[k * 4 + 3] = 0;
    }
  }

  // 2) Görselin HER YERİNDEKİ iç beyaz / açık gri boşluk piksellerini temizle
  //    (Ağaç dalları/yaprakları arası, bina/karakter boşlukları vb.)
  let holesCleared = 0;
  if (!skipHoles) {
    const minCut = isBirch ? 232 : isTree ? 202 : 216;
    const satCut = isBirch ? 18 : isTree ? 34 : 26;
    for (let k = 0; k < w * h; k++) {
      const i = k * 4;
      if (d[i + 3] === 0) continue;
      const { mn, sat } = stats(d, i);
      if (mn >= minCut && sat <= satCut) {
        d[i + 3] = 0;
        holesCleared++;
      }
    }
  }

  // 3) Dış ve yeni açılan iç kontur defringing / 1-2 piksellik beyaz-gri hale temizliği
  let fringeCleared = 0;
  const passes = isTree ? 3 : 2;
  for (let pass = 0; pass < passes; pass++) {
    const toClear = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        const i = k * 4;
        const a = d[i + 3];
        if (a === 0) continue;
        if (!hasTransparentNeighbor(d, w, h, x, y, true)) continue;

        const { lum, sat } = stats(d, i);
        const lumCut = isBirch ? 185 : isTree ? (pass === 0 ? 128 : 148) : (pass === 0 ? 142 : 162);
        const satMax = isBirch ? 22 : 38;
        const isLightGrayFringe = lum >= lumCut && sat <= satMax;
        const isSemiTransparentHalo = a < 215 && lum >= 95 && sat <= 52;
        const isVeryFaint = a < 120;
        if (isLightGrayFringe || isSemiTransparentHalo || isVeryFaint) {
          toClear.push(k);
        }
      }
    }
    if (toClear.length === 0) break;
    for (const k of toClear) {
      d[k * 4 + 3] = 0;
      fringeCleared++;
    }
  }

  // 4) Kalan yarı saydam kenar piksellerinden beyaz arka plan karışımını (white matte) arındır
  let dematted = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      const i = k * 4;
      const a = d[i + 3];
      if (a === 0 || a >= 250) continue;
      if (!hasTransparentNeighbor(d, w, h, x, y, true)) continue;

      const af = a / 255;
      for (let c = 0; c < 3; c++) {
        const unmatted = (d[i + c] - 255 * (1 - af)) / af;
        d[i + c] = Math.max(0, Math.min(255, Math.round(unmatted)));
      }
      if (a >= 160) d[i + 3] = 255;
      dematted++;
    }
  }

  return {
    width: w,
    height: h,
    cleared,
    holesCleared,
    fringeCleared,
    dematted,
    out: PNG.sync.write(png),
  };
}

// Zemin karolarındaki (tiles/) koyu çerçeve/kenar çizgilerini kırpıp dikişsiz (seamless) harmanlar
function makeSeamlessTile(buf) {
  const src = PNG.sync.read(buf);
  const sw = src.width, sh = src.height;
  const cropX = Math.max(4, Math.floor(sw * 0.06));
  const cropY = Math.max(4, Math.floor(sh * 0.06));
  const cw = sw - cropX * 2;
  const ch = sh - cropY * 2;

  // 1) Kırpılmış iç bölgeyi al
  const cropped = new Uint8Array(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((y + cropY) * sw + (x + cropX)) * 4;
      const di = (y * cw + x) * 4;
      cropped[di] = src.data[si];
      cropped[di + 1] = src.data[si + 1];
      cropped[di + 2] = src.data[si + 2];
      cropped[di + 3] = 255;
    }
  }

  // 2) Yarım-döngü kaydırma + yumuşak kosinüs çapraz harmanlama (dikişsiz karo)
  const outPng = new PNG({ width: cw, height: ch });
  const od = outPng.data;
  const sample = (arr, x, y) => {
    const wx = ((x % cw) + cw) % cw;
    const wy = ((y % ch) + ch) % ch;
    const idx = (wy * cw + wx) * 4;
    return [arr[idx], arr[idx + 1], arr[idx + 2]];
  };

  const marginX = Math.max(6, Math.floor(cw * 0.16));
  const marginY = Math.max(6, Math.floor(ch * 0.16));

  for (let y = 0; y < ch; y++) {
    const dy = Math.min(y, ch - 1 - y);
    const wy = dy < marginY ? 0.5 * (1 - Math.cos((Math.PI * dy) / marginY)) : 1;
    for (let x = 0; x < cw; x++) {
      const dx = Math.min(x, cw - 1 - x);
      const wx = dx < marginX ? 0.5 * (1 - Math.cos((Math.PI * dx) / marginX)) : 1;
      const wCenter = wx * wy;

      const cA = sample(cropped, x, y);
      const cB = sample(cropped, x + (cw >> 1), y + (ch >> 1));
      const di = (y * cw + x) * 4;
      od[di] = Math.round(cA[0] * wCenter + cB[0] * (1 - wCenter));
      od[di + 1] = Math.round(cA[1] * wCenter + cB[1] * (1 - wCenter));
      od[di + 2] = Math.round(cA[2] * wCenter + cB[2] * (1 - wCenter));
      od[di + 3] = 255;
    }
  }

  return { width: cw, height: ch, out: PNG.sync.write(outPng) };
}

fs.mkdirSync(DST, { recursive: true });
const files = walk(SRC);
const manifest = {};
let processedCount = 0;

for (const file of files) {
  const rel = path.relative(SRC, file);
  const target = path.join(DST, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const name = path.basename(file);

  const isTile = rel.split(path.sep).includes('tiles');
  if (!name.toLowerCase().endsWith('.png') || SKIP_CLEAN.has(name)) {
    fs.copyFileSync(file, target);
    continue;
  }

  const buf = fs.readFileSync(file);
  if (isTile) {
    const res = makeSeamlessTile(buf);
    fs.writeFileSync(target, res.out);
    processedCount++;
    const key = rel.split(path.sep).join('/');
    manifest[key] = { w: res.width, h: res.height, seamlessTile: true };
    console.log(`${key.padEnd(34)} ${String(res.width).padStart(4)}x${String(res.height).padEnd(4)} [DİKİŞSİZ ZEMİN]`);
    continue;
  }

  const isTree = rel.split(path.sep).includes('trees');
  const isBirch = name.startsWith('birch_mystic');
  const res = cleanPng(buf, {
    isTree,
    isBirch,
    skipHoles:
      rel.includes('04_icons') ||
      rel.includes('04_combat_magic_icons') ||
      rel.includes('Weapons_Tools_Icons') ||
      rel.includes('Defense_UI_Icons') ||
      rel.includes('Farming_Plots') ||
      rel.includes('11_elemental_spells'),
  });
  fs.writeFileSync(target, res.out);
  processedCount++;

  const key = rel.split(path.sep).join('/');
  manifest[key] = { w: res.width, h: res.height };
  console.log(
    `${key.padEnd(34)} ${String(res.width).padStart(4)}x${String(res.height).padEnd(4)} ` +
      `dış:${String(res.cleared).padStart(5)} cep:${String(res.holesCleared).padStart(5)} ` +
      `hale:${String(res.fringeCleared).padStart(4)} arındır:${String(res.dematted).padStart(4)}`
  );
}

fs.writeFileSync(path.join(DST, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`\nTamam: ${files.length} dosya işlendi, ${processedCount} PNG temizlendi ve defringe edildi.`);
