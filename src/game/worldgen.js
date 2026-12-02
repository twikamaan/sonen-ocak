// 5 Bölgeli Geniş (3x) Prosedürel Dünya Üreticisi + Zindan + Tarlalar + Bölge Engelleri
import { ZONES } from './data.js';

export const WORLD_W = 5200;
export const WORLD_H = 3800;
export const CX = WORLD_W / 2; // 2600
export const CY = WORLD_H / 2; // 1900
export const ROAD_Y = CY + 40; // 1940
export const PLAZA_RX = 680;
export const PLAZA_RY = 540;
const IS_MOBILE_DEVICE =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    /Android|iPhone|iPad/i.test(navigator.userAgent));
export const GROUND_SCALE = IS_MOBILE_DEVICE ? 4 : 2; // Mobilde 4x daha az VRAM (1300x950), masaüstünde 2600x1900

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function smooth(t) {
  return t * t * (3 - 2 * t);
}
function valueNoise(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, seed = 1) {
  return (
    valueNoise(x / 320, y / 320, seed) * 0.55 +
    valueNoise(x / 110, y / 110, seed + 7) * 0.3 +
    valueNoise(x / 40, y / 40, seed + 13) * 0.15
  );
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

const PAL = {
  grass: ['#0f170c', '#141f10', '#1a2814', '#203119', '#273a1d', '#2f4521'].map(hex),
  deepGrass: ['#0a1108', '#0e180b', '#13200e', '#182812', '#1e3017', '#25391c'].map(hex),
  dirt: ['#2e251b', '#3a2f22', '#463927', '#52432f'].map(hex),
  stone: ['#2c2a26', '#3b3832', '#4a463e', '#57524a', '#645e54'].map(hex),
  rock: ['#18191d', '#23252a', '#2e3137', '#3b3f47', '#484d57', '#565c66'].map(hex),
  dungeonFloor: ['#14151c', '#1a1c26', '#212432', '#292d3e', '#32374a'].map(hex),
  dungeonWall: ['#08090d', '#0c0d14', '#10121b'].map(hex),
  swampGrass: ['#111713', '#161f18', '#1c261d', '#222c26', '#282534', '#2f2940'].map(hex),
  swampWater: ['#0d1c1e', '#12292b', '#18383a', '#21494a'].map(hex),
  lakeWater: ['#0c2230', '#123142', '#194357', '#22586e', '#2d6e87'].map(hex),
  sand: ['#3d3629', '#4c4333', '#5c523e'].map(hex),
  flowers: ['#d8e07a', '#e7a3cf', '#9fd2ff', '#f2efe0'].map(hex),
};

export const swampStreamX = (y) => 2620 + Math.sin(y * 0.0032) * 90;
export const lakeShoreX = (y) => 3420 + Math.sin(y * 0.0028 + 0.6) * 140 + Math.sin(y * 0.007) * 40;

export function plazaE(x, y) {
  const dx = (x - CX) / PLAZA_RX, dy = (y - CY) / PLAZA_RY;
  return dx * dx + dy * dy;
}

export function distToPath(zoneId, x, y) {
  const waveX = Math.sin(y * 0.0035) * 44;
  const waveY = Math.sin(x * 0.0032) * 44;
  const fadeV = Math.min(1, Math.min(y, WORLD_H - y) / 360);
  const fadeH = Math.min(1, Math.min(x, WORLD_W - x) / 360);
  const cxPath = CX + waveX * fadeV;
  const cyPath = ROAD_Y + waveY * fadeH;

  if (zoneId === 'center') return Math.min(Math.abs(x - cxPath), Math.abs(y - cyPath));
  if (zoneId === 'north') return y < 560 ? Math.hypot(x - CX, y - 560) : Math.abs(x - cxPath);
  if (zoneId === 'south') return y > CY + 420 ? Math.hypot(x - CX, y - (CY + 420)) : Math.abs(x - cxPath);
  if (zoneId === 'west') return x < 1450 ? Math.hypot(x - 1450, y - ROAD_Y) : Math.abs(y - cyPath);
  if (zoneId === 'east') return x > 3360 ? Math.hypot(x - 3360, y - ROAD_Y) : Math.abs(y - cyPath);
  return 9999;
}

export function isSwampPool(x, y) {
  if (Math.abs(y - ROAD_Y) < 120) return false;
  if (Math.hypot(x - 1850, y - (CY - 160)) < 300) return false;
  const sx = swampStreamX(y);
  if (Math.abs(x - sx) < 68) return true;
  const pools = [
    [1050, 920, 240, 150], [3750, 980, 260, 160],
    [1150, 2850, 260, 160], [3650, 2800, 280, 175],
    [1880, 2650, 200, 130], [3300, 1250, 190, 120],
  ];
  for (const [px, py, rx, ry] of pools) {
    const dx = (x - px) / rx, dy = (y - py) / ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

export function isLakeWater(x, y) {
  return x > lakeShoreX(y);
}

// Zindan odaları: 3 büyük taş salon (CX, CY etrafında)
export function isDungeonFloor(x, y) {
  if (Math.hypot((x - CX) / 390, (y - (CY + 760)) / 240) < 1) return true; // Giriş salonu
  if (Math.abs(x - CX) < 165 && y > CY + 120 && y < CY + 760) return true; // Güney koridor
  if (Math.hypot((x - CX) / 1020, (y - CY) / 340) < 1) return true; // Orta büyük salon
  if (Math.abs(x - CX) < 165 && y > CY - 620 && y < CY) return true; // Kuzey koridor
  if (Math.hypot((x - CX) / 520, (y - (CY - 780)) / 290) < 1) return true; // Boss Tapınağı
  return false;
}

// ---------- Gerçek Piksel Tile'larla Zemin Dokusu Üretimi ----------
export function generateGroundCanvas(zoneId, tileImgs = null) {
  const gw = Math.floor(WORLD_W / GROUND_SCALE); // 2600
  const gh = Math.floor(WORLD_H / GROUND_SCALE); // 1900
  const canvas = document.createElement('canvas');
  canvas.width = gw;
  canvas.height = gh;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const seedBase = { center: 4242, north: 7111, west: 8222, east: 9333, south: 5444, dungeon: 6555 }[zoneId] || 1111;
  const TILE = Math.round(96 / GROUND_SCALE); // dünya koordinatında sabit 96x96 piksel karo

  // 1) Dikişsiz zemin karolarını rastgele 90/180/270° döndürme + aynalama ile döşe
  const grassList = tileImgs ? [tileImgs.grass_01, tileImgs.grass_02, tileImgs.grass_03].filter(Boolean) : [];
  for (let ty = 0; ty < gh; ty += TILE) {
    for (let tx = 0; tx < gw; tx += TILE) {
      const ix = Math.floor(tx / TILE), iy = Math.floor(ty / TILE);
      const h1 = hash2(ix, iy, seedBase);
      const h2 = hash2(ix, iy, seedBase + 31);
      const h3 = hash2(ix, iy, seedBase + 73);
      let img = null;
      if (tileImgs) {
        if (zoneId === 'west') img = tileImgs.swamp_ground;
        else if (zoneId === 'north' || zoneId === 'dungeon') img = tileImgs.cave_floor;
        else img = grassList[Math.floor(h1 * grassList.length)] || tileImgs.grass_01;
      }
      if (img) {
        const rot = Math.floor(h2 * 4) * (Math.PI / 2);
        const fx = h3 < 0.5 ? -1 : 1;
        const fy = (h3 * 7) % 1 < 0.5 ? -1 : 1;
        ctx.save();
        ctx.translate(tx + TILE / 2, ty + TILE / 2);
        ctx.rotate(rot);
        ctx.scale(fx, fy);
        ctx.drawImage(img, -TILE / 2, -TILE / 2, TILE + 0.5, TILE + 0.5);
        ctx.restore();
      } else {
        ctx.fillStyle = zoneId === 'west' ? '#1c261d' : zoneId === 'north' || zoneId === 'dungeon' ? '#1e2028' : '#1a2814';
        ctx.fillRect(tx, ty, TILE, TILE);
      }
    }
  }

  // Organik gölge / sis / yosun lekeleri (kare hissini tamamen siler)
  const blobRnd = mulberry32(seedBase + 999);
  const blobColor =
    zoneId === 'west' ? ['rgba(26,18,46,0.16)', 'rgba(14,36,34,0.16)']
      : zoneId === 'north' || zoneId === 'dungeon' ? ['rgba(8,10,18,0.2)', 'rgba(32,44,58,0.14)']
        : zoneId === 'south' ? ['rgba(4,12,4,0.24)', 'rgba(18,38,14,0.14)']
          : ['rgba(10,18,8,0.12)', 'rgba(42,56,24,0.10)'];
  for (let i = 0; i < 65; i++) {
    const bx = blobRnd() * gw;
    const by = blobRnd() * gh;
    const br = 80 + blobRnd() * 190;
    const grd = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    grd.addColorStop(0, blobColor[i % blobColor.length]);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Güney Derin Orman için hafif koyu gölgelendirme
  if (zoneId === 'south') {
    ctx.fillStyle = 'rgba(5, 12, 4, 0.22)';
    ctx.fillRect(0, 0, gw, gh);
  }

  // 2) Toprak patikalar ve köy meydanları (dirt_path dokusuyla yumuşak dairesel fırça)
  const dirtPat = tileImgs?.dirt_path ? ctx.createPattern(tileImgs.dirt_path, 'repeat') : '#3a2f22';
  const paintDirt = (wx, wy, r) => {
    ctx.save();
    ctx.fillStyle = dirtPat;
    ctx.beginPath();
    ctx.arc(wx / GROUND_SCALE, wy / GROUND_SCALE, r / GROUND_SCALE, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (zoneId === 'center') {
    // Meydan
    ctx.save();
    ctx.fillStyle = dirtPat;
    ctx.beginPath();
    ctx.ellipse(CX / GROUND_SCALE, CY / GROUND_SCALE, (PLAZA_RX * 0.92) / GROUND_SCALE, (PLAZA_RY * 0.92) / GROUND_SCALE, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 4 yönlü ana toprak patikalar
    for (let y = 0; y <= WORLD_H; y += 38) {
      const fadeV = Math.min(1, Math.min(y, WORLD_H - y) / 360);
      paintDirt(CX + Math.sin(y * 0.0035) * 44 * fadeV, y, 58);
    }
    for (let x = 0; x <= WORLD_W; x += 38) {
      const fadeH = Math.min(1, Math.min(x, WORLD_W - x) / 360);
      paintDirt(x, ROAD_Y + Math.sin(x * 0.0032) * 44 * fadeH, 58);
    }
    // Sönen Ocak taş halkası
    ctx.save();
    ctx.fillStyle = tileImgs?.cave_floor ? ctx.createPattern(tileImgs.cave_floor, 'repeat') : '#3b3832';
    ctx.beginPath();
    ctx.ellipse(CX / GROUND_SCALE, (CY + 20) / GROUND_SCALE, 185 / GROUND_SCALE, 145 / GROUND_SCALE, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,12,0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  } else if (zoneId === 'north') {
    for (let y = 560; y <= WORLD_H; y += 38) {
      const fadeV = Math.min(1, Math.min(y, WORLD_H - y) / 360);
      paintDirt(CX + Math.sin(y * 0.0035) * 44 * fadeV, y, 56);
    }
    paintDirt(CX, 640, 230);
  } else if (zoneId === 'south') {
    for (let y = 0; y <= CY + 380; y += 38) {
      const fadeV = Math.min(1, Math.min(y, WORLD_H - y) / 360);
      paintDirt(CX + Math.sin(y * 0.0035) * 44 * fadeV, y, 54);
    }
    paintDirt(CX - 120, CY + 120, 240);
  } else if (zoneId === 'west') {
    for (let x = 1480; x <= WORLD_W; x += 38) {
      const fadeH = Math.min(1, Math.min(x, WORLD_W - x) / 360);
      paintDirt(x, ROAD_Y + Math.sin(x * 0.0032) * 44 * fadeH, 52);
    }
    paintDirt(1850, CY - 140, 210);
    // Bataklık deresi ve su birikintileri
    ctx.fillStyle = '#142e30';
    for (let y = 0; y <= WORLD_H; y += 22) {
      ctx.beginPath();
      ctx.arc(swampStreamX(y) / GROUND_SCALE, y / GROUND_SCALE, 68 / GROUND_SCALE, 0, Math.PI * 2);
      ctx.fill();
    }
    const pools = [
      [1050, 920, 240, 150], [3750, 980, 260, 160],
      [1150, 2850, 260, 160], [3650, 2800, 280, 175],
      [1880, 2650, 200, 130], [3300, 1250, 190, 120],
    ];
    for (const [px, py, rx, ry] of pools) {
      ctx.beginPath();
      ctx.ellipse(px / GROUND_SCALE, py / GROUND_SCALE, rx / GROUND_SCALE, ry / GROUND_SCALE, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (zoneId === 'east') {
    for (let x = 0; x <= 3360; x += 38) {
      const fadeH = Math.min(1, Math.min(x, WORLD_W - x) / 360);
      paintDirt(x, ROAD_Y + Math.sin(x * 0.0032) * 44 * fadeH, 54);
    }
    paintDirt(2360, CY + 40, 320);
    // Kumsal şeridi + Kadim Göl suyu
    ctx.fillStyle = '#4c4333';
    ctx.beginPath();
    ctx.moveTo(gw, 0);
    for (let y = 0; y <= WORLD_H; y += 24) ctx.lineTo((lakeShoreX(y) - 34) / GROUND_SCALE, y / GROUND_SCALE);
    ctx.lineTo(gw, gh);
    ctx.closePath();
    ctx.fill();

    const waterGrad = ctx.createLinearGradient(3300 / GROUND_SCALE, 0, gw, 0);
    waterGrad.addColorStop(0, '#22586e');
    waterGrad.addColorStop(0.45, '#153a4d');
    waterGrad.addColorStop(1, '#0c2230');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(gw, 0);
    for (let y = 0; y <= WORLD_H; y += 24) ctx.lineTo(lakeShoreX(y) / GROUND_SCALE, y / GROUND_SCALE);
    ctx.lineTo(gw, gh);
    ctx.closePath();
    ctx.fill();
  } else if (zoneId === 'dungeon') {
    // Zindan duvarları (yürünebilir salonlar dışını karanlık mağara taşıyla ört)
    ctx.fillStyle = '#090a10';
    const step = 16;
    for (let py = 0; py < gh; py += step) {
      for (let px = 0; px < gw; px += step) {
        if (!isDungeonFloor((px + step / 2) * GROUND_SCALE, (py + step / 2) * GROUND_SCALE)) {
          ctx.fillRect(px, py, step, step);
        }
      }
    }
  }

  return canvas;
}

// ---------- Bina arsaları (bölgeye göre) ----------
export const ZONE_BUILDINGS = {
  center: {
    fading_hearth: { x: CX, y: CY + 40 },
    healers_cabin: { x: CX - 340, y: CY - 160 },
    rune_shrine: { x: CX + 340, y: CY - 160 },
    herbalist_shed: { x: CX - 340, y: CY + 270 },
    mage_academy: { x: CX - 580, y: CY - 360 },
    alchemist_workshop: { x: CX + 580, y: CY - 360 },
    wooden_barricade: { x: CX + 135, y: CY - 355 },
    watchtower: { x: CX - 135, y: CY - 355 },
  },
  north: {},
  west: { swamp_farm: { x: 1850, y: CY - 160 } },
  east: { lake_settlement: { x: 2100, y: CY - 180 } },
  south: { woodcutter_shed: { x: CX - 210, y: CY + 100 } },
  dungeon: {},
};

// Merkezdeki 6 Ekim Tarlası (3x2 düzenli bahçe)
export const CENTER_FARM_SPOTS = [
  { id: 0, x: CX + 220, y: CY + 225 },
  { id: 1, x: CX + 340, y: CY + 225 },
  { id: 2, x: CX + 460, y: CY + 225 },
  { id: 3, x: CX + 220, y: CY + 340 },
  { id: 4, x: CX + 340, y: CY + 340 },
  { id: 5, x: CX + 460, y: CY + 340 },
];

// Merkez çıkışlarındaki fiziksel kilit engelleri
export const CENTER_OBSTACLE_SPOTS = {
  north: { x: CX, y: 215 },
  south: { x: CX, y: WORLD_H - 215 },
  west: { x: 215, y: ROAD_Y },
  east: { x: WORLD_W - 215, y: ROAD_Y },
};

export function getSpawnPoint(zoneId, fromDir) {
  if (zoneId === 'dungeon') return { x: CX, y: CY + 740 };
  if (zoneId === 'north' && fromDir === 'dungeon') return { x: CX, y: 710 };
  if (fromDir === 'north') return { x: CX, y: 190 };
  if (fromDir === 'south') return { x: CX, y: WORLD_H - 160 };
  if (fromDir === 'west') return { x: 180, y: ROAD_Y };
  if (fromDir === 'east') return { x: WORLD_W - 180, y: ROAD_Y };
  if (zoneId === 'center') return { x: CX, y: CY + 195 };
  if (zoneId === 'north') return { x: CX, y: WORLD_H - 240 };
  if (zoneId === 'south') return { x: CX, y: 260 };
  if (zoneId === 'west') return { x: WORLD_W - 240, y: ROAD_Y };
  if (zoneId === 'east') return { x: 240, y: ROAD_Y };
  return { x: CX, y: CY };
}

// ---------- Bölge yerleşimi ----------
export function generateZoneLayout(zoneId) {
  const seedMap = { center: 1337, north: 2337, west: 3337, east: 4337, south: 5337, dungeon: 6337 };
  const rnd = mulberry32(seedMap[zoneId] || 1337);
  const trees = [];
  const stones = [];
  const props = [];
  const landmarks = [];
  const blockers = [];
  const items = [];
  const villagers = [];
  const chests = [];
  const enemies = [];
  const zoneBuildings = Object.values(ZONE_BUILDINGS[zoneId] || {});

  const nearBuilding = (x, y, pad = 180) => zoneBuildings.some((b) => Math.hypot(b.x - x, b.y - y) < pad);

  const inExitCorridor = (x, y) => {
    const ex = ZONES[zoneId].exits;
    if (ex.north && Math.abs(x - CX) < 160 && y < 380) return true;
    if (ex.south && Math.abs(x - CX) < 160 && y > WORLD_H - 380) return true;
    if (ex.west && Math.abs(y - ROAD_Y) < 150 && x < 380) return true;
    if (ex.east && Math.abs(y - ROAD_Y) < 150 && x > WORLD_W - 380) return true;
    return false;
  };

  if (zoneId === 'center') {
    props.push({ key: 'n_campfire', x: CX - 130, y: CY + 290, h: 66, solid: [44, 18], glow: 0xff8a3d });
    villagers.push({ id: 'oracle', x: CX - 155, y: CY + 165 });
    villagers.push({ id: 'herbalist', x: CX + 145, y: CY + 235 });
    landmarks.push({
      id: 'seal_fire',
      sealId: 'fire',
      key: 'n_standing_stone_01',
      x: CX,
      y: CY - 155,
      h: 118,
      solid: [44, 22],
      glow: 0xff8a3d,
      label: '🔥 Ateş Mührü',
      verb: 'uyandır',
    });
    // Kadim harabe taş halkaları (büyüyen haritaya keşif noktaları)
    const ruins = [[1200, 950], [4050, 950], [1150, 2900], [4050, 2900]];
    for (const [rx, ry] of ruins) {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        stones.push({ x: rx + Math.cos(a) * 110, y: ry + Math.sin(a) * 72, v: (k % 2) + 1 });
      }
    }
    landmarks.push({
      id: 'signpost',
      key: 'e_wooden_signpost',
      x: CX + 95,
      y: CY + 290,
      h: 96,
      solid: [32, 16],
      label: 'Yol Tabelası',
      message: '▲ Kuzey: Kadim Mağara · ◄ Batı: Sisli Bataklık · ► Doğu: Kadim Göl · ▼ Güney: Karanlık Orman',
    });
  } else if (zoneId === 'north') {
    landmarks.push({
      id: 'cave',
      key: 'e_ancient_cave_entrance',
      x: CX,
      y: 550,
      w: 380,
      solid: [280, 100],
      glow: 0x62f2ff,
      action: 'enterDungeon',
      label: 'Kadim Mağara Zindanı',
      verb: 'gir',
    });
    stones.push(
      { x: CX - 260, y: 720, v: 1 }, { x: CX + 260, y: 720, v: 2 },
      { x: 1450, y: 1550, v: 1 }, { x: 3750, y: 1550, v: 2 },
      { x: 1650, y: 2700, v: 2 }, { x: 3550, y: 2700, v: 1 },
    );
  } else if (zoneId === 'west') {
    villagers.push({ id: 'alchemist', x: 1990, y: CY - 85 });
    landmarks.push({
      id: 'seal_air',
      sealId: 'air',
      key: 'n_standing_stone_02',
      x: 1710,
      y: CY + 100,
      h: 118,
      solid: [44, 22],
      glow: 0xc97dff,
      label: '🌪 Hava Mührü',
      verb: 'uyandır',
    });
    const bridgeX = swampStreamX(ROAD_Y);
    props.push({ key: 'e_wooden_footbridge', x: bridgeX, y: ROAD_Y + 34, w: 240, groundLayer: true });
    for (let y = 160; y < WORLD_H - 80; y += 95) {
      if (Math.abs(y - ROAD_Y) < 105) continue;
      blockers.push({ x: swampStreamX(y), y, w: 105, h: 95 });
    }
    for (let y = 260; y < WORLD_H - 180; y += 190) {
      if (Math.abs(y - ROAD_Y) < 130) continue;
      const sx = swampStreamX(y);
      props.push({ key: 'e_cattail_reeds', x: sx - 82, y, h: 74 });
      props.push({ key: 'e_cattail_reeds', x: sx + 82, y: y + 45, h: 74 });
      if (y % 380 === 260) props.push({ key: 'e_water_lily_cluster', x: sx, y, h: 52, groundLayer: true });
    }
    const lilySpots = [[1050, 920], [3750, 980], [1150, 2850], [3650, 2800], [1880, 2650], [3300, 1250]];
    for (const [lx, ly] of lilySpots) {
      props.push({ key: 'e_water_lily_cluster', x: lx, y: ly, h: 58, groundLayer: true });
      props.push({ key: 'e_cattail_reeds', x: lx - 105, y: ly + 40, h: 74 });
    }
    // Bataklık derinliklerindeki düşmanlar (Bog Slime, Wisp, Cultist)
    enemies.push(
      { type: 'slime', x: 1380, y: CY + 420 },
      { type: 'slime', x: 1220, y: CY - 340 },
      { type: 'wisp', x: 2200, y: CY + 460 },
      { type: 'cultist', x: 1120, y: CY + 120 },
      { type: 'cultist', x: 3150, y: CY - 420 },
    );
  } else if (zoneId === 'east') {
    const dockX = lakeShoreX(ROAD_Y) + 95;
    landmarks.push({
      id: 'dock',
      key: 'e_ancient_lake_dock',
      x: dockX,
      y: ROAD_Y + 75,
      w: 280,
      solid: [95, 50],
      glow: 0xffb347,
      label: 'Kadim Göl İskelesi',
      message: 'Sular huzurlu… Kadim Göl köye bereket ve ticaret getiriyor.',
    });
    props.push({ key: 'b_villager_cottage', x: 2580, y: CY - 340, w: 225, solid: [130, 55] });
    props.push({ key: 'b_villager_cottage', x: 2620, y: CY + 410, w: 225, solid: [130, 55] });
    props.push({ key: 'b_villager_cottage', x: 2150, y: CY + 460, w: 220, solid: [130, 55] });
    props.push({ key: 'o_blacksmith_anvil_forge', x: 2450, y: CY + 130, w: 145, solid: [90, 42], glow: 0xff8a3d });
    props.push({ key: 'n_campfire', x: 2310, y: CY + 270, h: 64, solid: [40, 18], glow: 0xff8a3d });
    villagers.push({ id: 'blacksmith', x: 2365, y: CY + 145 });
    villagers.push({ id: 'fisherman', x: lakeShoreX(ROAD_Y) - 70, y: ROAD_Y + 95 });
    landmarks.push({
      id: 'seal_water',
      sealId: 'water',
      key: 'n_standing_stone_01',
      x: lakeShoreX(ROAD_Y - 220) - 55,
      y: ROAD_Y - 220,
      h: 118,
      solid: [44, 22],
      glow: 0x62f2ff,
      label: '💧 Su Mührü',
      verb: 'uyandır',
    });
    for (let y = 140; y < WORLD_H - 80; y += 90) {
      const sx = lakeShoreX(y);
      if (Math.abs(y - ROAD_Y) > 115) {
        blockers.push({ x: sx + 75, y, w: 130, h: 95 });
        if (y % 180 === 140) props.push({ key: 'e_cattail_reeds', x: sx - 18, y, h: 74 });
      }
      if (y % 270 === 140) props.push({ key: 'e_water_lily_cluster', x: sx + 220 + (y % 180), y, h: 62, groundLayer: true });
    }
  } else if (zoneId === 'south') {
    props.push({ key: 'n_campfire', x: CX + 60, y: CY + 150, h: 66, solid: [44, 18], glow: 0xff8a3d });
    villagers.push({ id: 'hunter', x: CX + 145, y: CY + 175 });
    landmarks.push({
      id: 'seal_earth',
      sealId: 'earth',
      key: 'n_standing_stone_02',
      x: CX - 220,
      y: CY + 280,
      h: 118,
      solid: [44, 22],
      glow: 0x8fd16a,
      label: '🌿 Toprak Mührü',
      verb: 'uyandır',
    });
    // Derin Orman düşmanları (Avcı & Demirci av görevleri için)
    enemies.push(
      { type: 'slime', x: CX - 520, y: CY + 480 },
      { type: 'wisp', x: CX + 560, y: CY + 460 },
      { type: 'slime', x: CX - 620, y: CY - 260 },
      { type: 'wisp', x: CX + 620, y: CY - 240 },
      { type: 'skeleton', x: CX - 340, y: CY + 780 },
      { type: 'skeleton', x: CX + 380, y: CY + 760 },
    );
    stones.push({ x: 1400, y: 2650, v: 1 }, { x: 3800, y: 2600, v: 2 }, { x: 1500, y: 1100, v: 2 }, { x: 3700, y: 1150, v: 1 });
  } else if (zoneId === 'dungeon') {
    landmarks.push({
      id: 'portal',
      key: 'd_runic_teleport_portal',
      x: CX,
      y: CY + 870,
      w: 175,
      groundLayer: true,
      glow: 0x7fd6ff,
      action: 'exitDungeon',
      label: 'Rün Portalı (Mağaraya Dön)',
      verb: 'kullan',
    });
    const braziers = [
      [CX - 180, CY + 740], [CX + 180, CY + 740],
      [CX - 140, CY + 420], [CX + 140, CY + 420],
      [CX - 720, CY - 100], [CX + 720, CY - 100], [CX - 280, CY + 120], [CX + 280, CY + 120],
      [CX - 140, CY - 340], [CX + 140, CY - 340],
      [CX - 330, CY - 760], [CX + 330, CY - 760], [CX - 220, CY - 940], [CX + 220, CY - 940],
    ];
    for (const [bx, by] of braziers) {
      props.push({ key: 'd_stone_dungeon_brazier', x: bx, y: by, h: 98, solid: [34, 18], glow: 0xff8a3d });
    }
    const bones = [
      [CX - 240, CY + 660], [CX + 240, CY + 680], [CX - 540, CY + 80], [CX + 540, CY + 60],
      [CX - 820, CY], [CX + 820, CY - 20], [CX - 280, CY - 620], [CX + 280, CY - 640],
    ];
    for (const [bx, by] of bones) props.push({ key: 'd_ancient_bone_pile', x: bx, y: by, h: 60 });

    chests.push(
      { id: 'chest_west', x: CX - 860, y: CY - 30, loot: { gold: 35, mana: 3, runes: 2 } },
      { id: 'chest_east', x: CX + 860, y: CY - 30, loot: { gold: 40, potions: 2, relics: 1 } },
      { id: 'chest_boss', x: CX, y: CY - 970, loot: { gold: 90, mana: 6, relics: 2 } },
    );
    const crystals = [
      [CX - 270, CY + 800], [CX + 270, CY + 800],
      [CX - 640, CY - 160], [CX + 640, CY - 160], [CX - 420, CY + 180], [CX + 420, CY + 180],
      [CX - 360, CY - 680], [CX + 360, CY - 680],
    ];
    for (const [cx, cy] of crystals) items.push({ type: 'mana_cluster', x: cx, y: cy });

    enemies.push(
      { type: 'wisp', x: CX - 110, y: CY + 420 },
      { type: 'slime', x: CX + 110, y: CY + 260 },
      { type: 'cultist', x: CX - 620, y: CY - 20 },
      { type: 'skeleton', x: CX - 380, y: CY - 60 },
      { type: 'slime', x: CX + 380, y: CY + 40 },
      { type: 'cultist', x: CX + 620, y: CY - 40 },
      { type: 'wisp', x: CX - 90, y: CY - 340 },
      { type: 'skeleton', x: CX + 90, y: CY - 360 },
      { type: 'boss', x: CX, y: CY - 780 },
    );

    for (let y = CY - 1180; y <= CY + 1120; y += 90) {
      for (let x = CX - 1260; x <= CX + 1260; x += 90) {
        if (!isDungeonFloor(x, y) && (isDungeonFloor(x + 90, y) || isDungeonFloor(x - 90, y) || isDungeonFloor(x, y + 90) || isDungeonFloor(x, y - 90))) {
          blockers.push({ x, y, w: 90, h: 90 });
        }
      }
    }
    return { trees, stones, props, landmarks, blockers, items, villagers, chests, enemies };
  }

  // ----- Ağaç yerleşimi (binalar, tarlalar, yollar, köprüler ve ağaçlar arası kesin güvenli boşluk) -----
  const okTree = (x, y, minD) => {
    if (x < 70 || y < 180 || x > WORLD_W - 70 || y > WORLD_H - 45) return false;
    if (inExitCorridor(x, y)) return false;
    if (distToPath(zoneId, x, y) < 175) return false;
    // Binalar etrafında kesin güvenli yarıçap (Büyücü Akademisi, Ocak, Atölye vb. içine ağaç girmesin)
    if (nearBuilding(x, y, 330)) return false;
    if (zoneId === 'center') {
      if (plazaE(x, y) < 1.55) return false;
      for (const fp of CENTER_FARM_SPOTS) if (Math.hypot(fp.x - x, fp.y - y) < 210) return false;
      for (const obs of Object.values(CENTER_OBSTACLE_SPOTS)) if (Math.hypot(obs.x - x, obs.y - y) < 220) return false;
    }
    for (const lm of landmarks) if (Math.hypot(lm.x - x, lm.y - y) < 260) return false;
    for (const pr of props) {
      const r = pr.key === 'b_villager_cottage' || pr.key === 'e_wooden_footbridge' ? 270 : 175;
      if (Math.hypot(pr.x - x, pr.y - y) < r) return false;
    }
    for (const v of villagers) if (Math.hypot(v.x - x, v.y - y) < 190) return false;
    for (const s of stones) if (Math.hypot(s.x - x, s.y - y) < 155) return false;
    if (zoneId === 'north' && Math.hypot(x - CX, y - 620) < 420) return false;
    if (zoneId === 'west' && (isSwampPool(x, y) || Math.abs(x - swampStreamX(y)) < 165)) return false;
    if (zoneId === 'east' && (x > lakeShoreX(y) - 140 || Math.hypot(x - 2450, y - CY) < 580)) return false;
    if (zoneId === 'south' && Math.hypot(x - CX, y - (CY + 100)) < 410) return false;
    // Ağaçların kendi aralarında da taç/gövde çakışmasını önleyen minimum mesafe
    for (const t of trees) if ((t.x - x) ** 2 + (t.y - y) ** 2 < minD * minD) return false;
    return true;
  };

  const pickTreeKey = () => {
    if (zoneId === 'north') return 'dark_pine';
    if (zoneId === 'west') return 'swamp_willow';
    if (zoneId === 'south') return rnd() < 0.6 ? 'dark_pine' : 'ancient_oak';
    // Merkez & Doğu: ancient_oak ve birch_mystic karışımı
    return rnd() < 0.55 ? 'ancient_oak' : 'birch_mystic';
  };

  for (let bx = 95; bx < WORLD_W - 70; bx += 190) {
    for (const y of [195 + rnd() * 45, WORLD_H - 55 - rnd() * 40]) {
      const x = bx + rnd() * 30;
      if (okTree(x, y, 175)) trees.push({ x, y, key: pickTreeKey(), s: 0.92 + rnd() * 0.24 });
    }
  }
  for (let by = 280; by < WORLD_H - 120; by += 190) {
    for (const x of [85 + rnd() * 40, WORLD_W - 85 - rnd() * 40]) {
      const y = by + rnd() * 30;
      if (okTree(x, y, 175)) trees.push({ x, y, key: pickTreeKey(), s: 0.92 + rnd() * 0.24 });
    }
  }
  const treeTarget = zoneId === 'south' ? 280 : zoneId === 'north' ? 200 : zoneId === 'east' ? 165 : 220;
  for (let k = 0; k < 5200 && trees.length < treeTarget; k++) {
    const x = rnd() * WORLD_W, y = rnd() * WORLD_H;
    if (okTree(x, y, zoneId === 'south' ? 205 : 235)) {
      trees.push({ x, y, key: pickTreeKey(), s: 0.88 + rnd() * 0.28 });
    }
  }

  // ----- Toplanabilirler (3x büyük haritada zengin kaynaklar) -----
  const okItem = (x, y) => {
    if (x < 140 || y < 260 || x > WORLD_W - 140 || y > WORLD_H - 140) return false;
    if (inExitCorridor(x, y)) return false;
    if (nearBuilding(x, y, 250)) return false;
    if (zoneId === 'center') {
      if (plazaE(x, y) < 1.25) return false;
      for (const fp of CENTER_FARM_SPOTS) if (Math.hypot(fp.x - x, fp.y - y) < 160) return false;
    }
    for (const lm of landmarks) if (Math.hypot(lm.x - x, lm.y - y) < 170) return false;
    for (const pr of props) if (Math.hypot(pr.x - x, pr.y - y) < 140) return false;
    if (zoneId === 'north' && Math.hypot(x - CX, y - 550) < 300) return false;
    if (zoneId === 'west' && (isSwampPool(x, y) || Math.abs(x - swampStreamX(y)) < 120)) return false;
    if (zoneId === 'east' && x > lakeShoreX(y) - 100) return false;
    for (const t of trees) if ((t.x - x) ** 2 + ((t.y - y) * 1.4) ** 2 < 125 * 125) return false;
    for (const s of stones) if ((s.x - x) ** 2 + (s.y - y) ** 2 < 95 * 95) return false;
    for (const it of items) if ((it.x - x) ** 2 + (it.y - y) ** 2 < 140 * 140) return false;
    return true;
  };
  const place = (type, count) => {
    let placed = 0;
    for (let k = 0; k < 7000 && placed < count; k++) {
      const x = rnd() * WORLD_W, y = rnd() * WORLD_H;
      if (!okItem(x, y)) continue;
      items.push({ type, x, y });
      placed++;
    }
  };

  if (zoneId === 'center') {
    place('herb', 28);
    place('mushroom', 18);
    place('log', 16);
    place('amber_ore', 8); // Doğu köprüsünü tamir etmek için merkezde de yüzey madeni bulunsun
  } else if (zoneId === 'north') {
    place('amber_ore', 22);
    place('cyan_ore', 22);
    place('mushroom', 12);
    place('log', 8);
  } else if (zoneId === 'west') {
    place('purple_mushroom', 34);
    place('herb', 18);
    place('log', 8);
  } else if (zoneId === 'east') {
    place('herb', 24);
    place('mushroom', 14);
    place('log', 12);
  } else if (zoneId === 'south') {
    place('log', 36);
    place('herb', 22);
    place('mushroom', 18);
  }

  return { trees, stones, props, landmarks, blockers, items, villagers, chests, enemies };
}
