// Global durum deposu (React + Phaser ortak kullanır): ekonomi, otomasyon, çevrimdışı kazanç
import {
  BLACKSMITH_QUESTS, BUILDINGS, BUILDING_KEYS, BREW_RECIPE, CRAFT_RECIPES, ELEMENT_SEALS, ELEMENTAL_SPELLS, HELPERS,
  HUNTER_QUESTS, MAIN_QUESTS, ORACLE_SPELL_QUEST, PATHS, RESOURCE_KEYS, RESOURCES, SEEDS, TIMED_EVENT_TYPES,
  VILLAGERS, WEAPONS, ZONE_LOCKS, ZONES,
} from './data.js';
import { sound } from './sound.js';

const SAVE_KEY = 'sonen-ocak-save-v1';
const OFFLINE_MIN_MS = 60 * 1000; // en az 1 dakika
const OFFLINE_CAP_MS = 12 * 60 * 60 * 1000; // en fazla 12 saat

function freshHelpers() {
  return {
    apprentices: 0,
    golems: 0,
    buildingAssign: Object.fromEntries(HELPERS.apprentice.assignableBuildings.map((k) => [k, 0])),
    zoneAssign: Object.fromEntries(Object.keys(HELPERS.golem.zoneRates).map((k) => [k, 0])),
  };
}

function freshAutoCraft() {
  return Object.fromEntries(CRAFT_RECIPES.map((r) => [r.id, false]));
}

function freshFarmPlots() {
  return Array.from({ length: 6 }, (_, id) => ({ id, seedId: null, plantedAt: null, readyAt: null }));
}

function freshState() {
  const buildings = {};
  for (const k of BUILDING_KEYS) buildings[k] = BUILDINGS[k].startLevel;
  const now = Date.now();
  return {
    version: 5,
    currentZone: 'center',
    unlockedZones: { center: true, south: false, east: false, west: false, north: false, dungeon: true },
    resources: { herbs: 10, wood: 10, runes: 3, potions: 0, flame: 5, ore: 0, mana: 0, gold: 10, relics: 0 },
    buildings,
    farmPlots: freshFarmPlots(),
    seedStock: { herb_seed: 0, moonflower_seed: 0, mushroom_spore: 0 },
    ownedWeapons: ['wooden_staff'],
    equippedWeapon: 'wooden_staff',
    weaponBonus: 0,
    barricadeKits: 0,
    unlockedSpells: { fire: false, water: false, earth: false, air: false },
    spellLevels: { fire: 1, water: 1, earth: 1, air: 1 },
    trust: { oracle: 50, herbalist: 50, hunter: 50, blacksmith: 50, fisherman: 50, alchemist: 50 },
    quests: { blacksmithStep: 0, hunterStep: 0, oracleSpellDone: false, metFisherman: false, metAlchemist: false, bossDefeated: false },
    seals: { fire: false, earth: false, water: false, air: false },
    activeEvent: null,
    nextEventAt: now + 35000,
    helpers: freshHelpers(),
    autoCraft: freshAutoCraft(),
    construction: null, // { key, targetLevel, startedAt, endsAt }
    story: { introSeen: false, path: null, pathEventPending: false, metBlacksmith: false, claimedQuests: [], finaleSeen: false, endlessMode: false },
    stats: { collected: 0, brewed: 0, crafted: 0, harvested: 0, raidsWon: 0, forestKills: 0, dungeonKills: 0 },
    raidLevel: 1,
    lastTick: now,
    lastSavedAt: now,
  };
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    const base = freshState();
    const h = s.helpers || {};
    const plots = Array.isArray(s.farmPlots) && s.farmPlots.length === 6 ? s.farmPlots : base.farmPlots;
    return {
      ...base,
      ...s,
      unlockedZones: { ...base.unlockedZones, ...(s.unlockedZones || {}) },
      resources: { ...base.resources, ...(s.resources || {}) },
      buildings: { ...base.buildings, ...(s.buildings || {}) },
      farmPlots: plots,
      seedStock: { ...base.seedStock, ...(s.seedStock || {}) },
      ownedWeapons: Array.isArray(s.ownedWeapons) && s.ownedWeapons.length ? s.ownedWeapons : ['wooden_staff'],
      equippedWeapon: s.equippedWeapon || 'wooden_staff',
      weaponBonus: s.weaponBonus || 0,
      barricadeKits: s.barricadeKits || 0,
      unlockedSpells: { ...base.unlockedSpells, ...(s.unlockedSpells || {}) },
      spellLevels: { ...base.spellLevels, ...(s.spellLevels || {}) },
      trust: { ...base.trust, ...(s.trust || {}) },
      quests: { ...base.quests, ...(s.quests || {}) },
      seals: { ...base.seals, ...(s.seals || {}) },
      activeEvent: s.activeEvent && s.activeEvent.expiresAt > Date.now() ? s.activeEvent : null,
      nextEventAt: s.nextEventAt || Date.now() + 45000,
      helpers: {
        apprentices: h.apprentices || 0,
        golems: h.golems || 0,
        buildingAssign: { ...base.helpers.buildingAssign, ...(h.buildingAssign || {}) },
        zoneAssign: { ...base.helpers.zoneAssign, ...(h.zoneAssign || {}) },
      },
      autoCraft: { ...base.autoCraft, ...(s.autoCraft || {}) },
      story: { ...base.story, ...(s.story || {}), claimedQuests: Array.isArray(s.story?.claimedQuests) ? s.story.claimedQuests : [] },
      stats: { ...base.stats, ...(s.stats || {}) },
      raidLevel: s.raidLevel || 1,
      lastSavedAt: s.lastSavedAt || s.lastTick || Date.now(),
    };
  } catch (e) {
    console.warn('Kayıt okunamadı, yeni oyun başlıyor.', e);
    return null;
  }
}

// ---------------- Store ----------------
let game = loadSaved() || freshState();
let ui = {
  panelOpen: false,
  academyOpen: false,
  questLogOpen: false,
  testModalOpen: false,
  npcModal: null, // 'blacksmith' | 'hunter' | 'oracle' | null
  farmModal: null, // plotId (0..5) | null
  lockModal: null, // 'south' | 'east' | 'west' | 'north' | null
  focusBuilding: null,
  dialog: null, // 'intro' | 'path' | 'finale' | null
  toasts: [],
  floats: [], // [{ id, text, icon, positive }]
  zoneBanner: null,
  offlineReport: null, // { elapsedMs, gains }
};
let snapshot = { game, ui };
const listeners = new Set();

function emitChange() {
  snapshot = { game, ui };
  listeners.forEach((l) => l(snapshot));
}
export const store = {
  getSnapshot: () => snapshot,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
function setGame(patch) {
  game = { ...game, ...(typeof patch === 'function' ? patch(game) : patch) };
  emitChange();
}
function setUI(patch) {
  ui = { ...ui, ...(typeof patch === 'function' ? patch(ui) : patch) };
  emitChange();
}
export const getGame = () => game;
export const getUI = () => ui;
export const isInputBlocked = () =>
  ui.panelOpen || ui.academyOpen || ui.questLogOpen || ui.testModalOpen || !!ui.npcModal || ui.farmModal !== null || !!ui.lockModal || !!ui.dialog || !!ui.offlineReport;

// ---------------- Küçük olay yolu (React <-> Phaser) ----------------
const bus = new Map();
export const events = {
  on(name, fn) {
    if (!bus.has(name)) bus.set(name, new Set());
    bus.get(name).add(fn);
    return () => bus.get(name).delete(fn);
  },
  emit(name, payload) {
    bus.get(name)?.forEach((fn) => fn(payload));
  },
};

// ---------------- Ekonomi hesapları ----------------
export function productionPerMin(state = game) {
  const out = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, 0]));
  // Binalar + atanmış Çırak Büyücü bonusu (+%100 / çırak)
  for (const key of BUILDING_KEYS) {
    const lvl = state.buildings[key] || 0;
    if (lvl <= 0) continue;
    const def = BUILDINGS[key];
    const assigned = state.helpers?.buildingAssign?.[key] || 0;
    const mult = 1 + assigned;
    for (const [res, base] of Object.entries(def.produces)) {
      out[res] += base * lvl * Math.pow(1.1, lvl) * mult;
    }
  }
  // Dış bölgelere atanmış Taş Golemler
  for (const [zoneId, cfg] of Object.entries(HELPERS.golem.zoneRates)) {
    const count = state.helpers?.zoneAssign?.[zoneId] || 0;
    if (count <= 0) continue;
    for (const [res, rate] of Object.entries(cfg.produces)) {
      out[res] += rate * count;
    }
  }
  // Yol bonusu + Toprak Mührü bonusu
  const path = state.story.path && PATHS[state.story.path];
  if (path) for (const [res, m] of Object.entries(path.multipliers)) out[res] *= m;
  if (state.seals?.earth) {
    out.wood *= 1.25;
    out.herbs *= 1.25;
  }
  return out;
}

export function buildingProductionAt(key, lvl, state = game) {
  const def = BUILDINGS[key];
  const out = {};
  const path = state.story.path && PATHS[state.story.path];
  const assigned = state.helpers?.buildingAssign?.[key] || 0;
  const mult = 1 + assigned;
  for (const [res, base] of Object.entries(def.produces)) {
    let v = lvl > 0 ? base * lvl * Math.pow(1.1, lvl) * mult : 0;
    if (path?.multipliers[res]) v *= path.multipliers[res];
    out[res] = v;
  }
  return out;
}

export function upgradeCost(key, level) {
  const def = BUILDINGS[key];
  const f = Math.pow(def.costFactor, level);
  const cost = {};
  for (const [res, v] of Object.entries(def.cost)) cost[res] = Math.ceil(v * f);
  if (def.potionCostPerLevel && level >= 1) cost.potions = def.potionCostPerLevel * level;
  return cost;
}

export function upgradeTimeMs(level) {
  return Math.round(8000 * Math.pow(1.5, level));
}

export function maxLevel(key, state = game) {
  if (BUILDINGS[key].isCore) return state.story?.endlessMode ? 25 : 15;
  return state.buildings.fading_hearth;
}

export function helperCap(state = game) {
  return 2 + (state.buildings.mage_academy || 0) * 2;
}

export function helperCost(type, state = game) {
  const def = HELPERS[type];
  const owned = type === 'apprentice' ? state.helpers.apprentices : state.helpers.golems;
  const mult = 1 + owned * def.costStep;
  const cost = {};
  for (const [k, v] of Object.entries(def.baseCost)) cost[k] = Math.ceil(v * mult);
  return cost;
}

export function assignedApprentices(state = game) {
  return Object.values(state.helpers.buildingAssign).reduce((a, b) => a + b, 0);
}
export function assignedGolems(state = game) {
  return Object.values(state.helpers.zoneAssign).reduce((a, b) => a + b, 0);
}

export function canAfford(cost, res = game.resources) {
  return Object.entries(cost).every(([k, v]) => (res[k] || 0) >= v);
}

function subtract(res, cost) {
  const out = { ...res };
  for (const [k, v] of Object.entries(cost)) out[k] = (out[k] || 0) - v;
  return out;
}
function add(res, gives) {
  const out = { ...res };
  for (const [k, v] of Object.entries(gives)) out[k] = (out[k] || 0) + v;
  return out;
}

// ---------------- Bildirimler & Yüzen Kaynak Yazıları ----------------
export function toast(text, icon) {
  const id = Math.random().toString(36).slice(2);
  setUI((u) => ({ toasts: [...u.toasts.slice(-3), { id, text, icon }] }));
  setTimeout(() => setUI((u) => ({ toasts: u.toasts.filter((t) => t.id !== id) })), 2600);
}

export function emitFloats(deltas) {
  const entries = Object.entries(deltas).filter(([, v]) => Math.abs(v) >= 1);
  if (!entries.length) return;
  const items = entries.map(([k, v]) => ({
    id: Math.random().toString(36).slice(2),
    text: `${v > 0 ? '+' : ''}${Math.round(v)} ${RESOURCES[k]?.name || k}`,
    icon: RESOURCES[k]?.icon,
    positive: v > 0,
  }));
  setUI((u) => ({ floats: [...u.floats.slice(-6), ...items] }));
  const ids = new Set(items.map((x) => x.id));
  setTimeout(() => setUI((u) => ({ floats: u.floats.filter((f) => !ids.has(f.id)) })), 1900);
}

// ---------------- Eylemler ----------------
export function startUpgrade(key) {
  if (game.construction) return { ok: false, reason: 'Zaten bir inşaat sürüyor.' };
  const lvl = game.buildings[key] || 0;
  if (lvl >= maxLevel(key)) return { ok: false, reason: 'Önce Sönen Ocak yükseltilmeli.' };
  const cost = upgradeCost(key, lvl);
  if (!canAfford(cost)) return { ok: false, reason: 'Yetersiz kaynak.' };
  const now = Date.now();
  setGame((g) => ({
    resources: subtract(g.resources, cost),
    construction: { key, targetLevel: lvl + 1, startedAt: now, endsAt: now + upgradeTimeMs(lvl) },
  }));
  emitFloats(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, -v])));
  events.emit('buildingEffect', { key, level: lvl + 1, started: true });
  sound.playBuild();
  saveGame();
  return { ok: true };
}

export function brewPotion(times = 1) {
  const cost = Object.fromEntries(Object.entries(BREW_RECIPE.cost).map(([k, v]) => [k, v * times]));
  if (!canAfford(cost)) return false;
  setGame((g) => ({
    resources: add(subtract(g.resources, cost), { potions: BREW_RECIPE.gives.potions * times }),
    stats: { ...g.stats, brewed: g.stats.brewed + times },
  }));
  emitFloats({ potions: times });
  toast(`+${times} İksir kaynatıldı`, RESOURCES.potions.icon);
  return true;
}

export function craftRecipe(recipeId, { silent = false } = {}) {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canAfford(recipe.cost)) return false;
  setGame((g) => ({
    resources: add(subtract(g.resources, recipe.cost), recipe.gives),
    stats: { ...g.stats, crafted: (g.stats.crafted || 0) + 1 },
  }));
  if (!silent) {
    emitFloats(recipe.gives);
    if (recipe.isTrade) sound.playCoin();
    else sound.playHarvest();
  }
  return true;
}

export function toggleAutoCraft(recipeId) {
  if (!game.autoCraft[recipeId] && game.helpers.apprentices < 1) {
    toast('Otomatik üretim için en az 1 Çırak Büyücü yetiştir!');
    return false;
  }
  setGame((g) => ({ autoCraft: { ...g.autoCraft, [recipeId]: !g.autoCraft[recipeId] } }));
  saveGame();
  return true;
}

export function trainHelper(type) {
  const cap = helperCap();
  const owned = type === 'apprentice' ? game.helpers.apprentices : game.helpers.golems;
  if (owned >= cap) {
    toast(`Kapasite dolu (${owned}/${cap}). Büyücü Akademisi'ni yükselt!`);
    return false;
  }
  const cost = helperCost(type);
  if (!canAfford(cost)) {
    toast('Yetersiz kaynak.');
    return false;
  }
  setGame((g) => ({
    resources: subtract(g.resources, cost),
    helpers: {
      ...g.helpers,
      apprentices: type === 'apprentice' ? g.helpers.apprentices + 1 : g.helpers.apprentices,
      golems: type === 'golem' ? g.helpers.golems + 1 : g.helpers.golems,
    },
  }));
  emitFloats(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, -v])));
  toast(`${HELPERS[type].name} yetiştirildi!`);
  saveGame();
  return true;
}

export function assignApprentice(buildingKey, delta) {
  const cur = game.helpers.buildingAssign[buildingKey] || 0;
  const free = game.helpers.apprentices - assignedApprentices();
  if (delta > 0 && free <= 0) return false;
  if (delta > 0 && (game.buildings[buildingKey] || 0) <= 0) {
    toast('Önce bu binayı inşa etmelisin!');
    return false;
  }
  if (delta < 0 && cur <= 0) return false;
  setGame((g) => ({
    helpers: {
      ...g.helpers,
      buildingAssign: { ...g.helpers.buildingAssign, [buildingKey]: cur + delta },
    },
  }));
  saveGame();
  return true;
}

export function assignGolem(zoneId, delta) {
  const cur = game.helpers.zoneAssign[zoneId] || 0;
  const free = game.helpers.golems - assignedGolems();
  if (delta > 0 && free <= 0) return false;
  if (delta < 0 && cur <= 0) return false;
  setGame((g) => ({
    helpers: {
      ...g.helpers,
      zoneAssign: { ...g.helpers.zoneAssign, [zoneId]: cur + delta },
    },
  }));
  saveGame();
  return true;
}

export function collect(gives) {
  const path = game.story.path && PATHS[game.story.path];
  const total = { ...gives };
  if (path) for (const [k, v] of Object.entries(path.collectBonus)) if (total[k]) total[k] += v;
  setGame((g) => ({ resources: add(g.resources, total), stats: { ...g.stats, collected: g.stats.collected + 1 } }));
  emitFloats(total);
  sound.playHarvest();
  return total;
}

export function claimOfflineReport() {
  const rep = ui.offlineReport;
  if (!rep) return;
  setGame((g) => ({ resources: add(g.resources, rep.gains), lastTick: Date.now(), lastSavedAt: Date.now() }));
  setUI({ offlineReport: null });
  emitFloats(rep.gains);
  toast('Çevrimdışı kazançlar toplandı!', './assets/04_icons/crescent_twig.png');
  saveGame();
}

export function finishIntro() {
  setGame((g) => ({ story: { ...g.story, introSeen: true } }));
  setUI({ dialog: null });
  saveGame();
}

export function choosePath(pathKey) {
  const p = PATHS[pathKey];
  setGame((g) => ({
    resources: add(g.resources, p.gift),
    story: { ...g.story, path: pathKey, pathEventPending: false },
  }));
  emitFloats(p.gift);
  saveGame();
}
export function closeDialog() {
  setUI({ dialog: null });
}

export function openPanel(focusBuilding = null) {
  setUI({ panelOpen: true, academyOpen: false, questLogOpen: false, npcModal: null, farmModal: null, lockModal: null, focusBuilding });
}
export function closePanel() {
  setUI({ panelOpen: false, focusBuilding: null });
}

export function openAcademy() {
  setUI({ academyOpen: true, panelOpen: false, questLogOpen: false, npcModal: null, farmModal: null, lockModal: null, focusBuilding: null });
}
export function closeAcademy() {
  setUI({ academyOpen: false });
}

export function openQuestLog() {
  setUI({ questLogOpen: true, panelOpen: false, academyOpen: false, npcModal: null, farmModal: null, lockModal: null });
}
export function closeQuestLog() {
  setUI({ questLogOpen: false });
}

// ---------------- 4 Perdelik Ana Hikâye ("Dört Mührün Çöküşü") ----------------
export function isQuestComplete(qId, state = game) {
  switch (qId) {
    case 'q1_seed': return (state.stats?.harvested || 0) >= 2 && (state.buildings?.fading_hearth || 0) >= 2;
    case 'q2_south_open': return !!state.unlockedZones?.south;
    case 'q3_hunter_earth': return (state.quests?.hunterStep || 0) >= 2 && !!state.seals?.earth;
    case 'q4_east_bridge': return !!state.unlockedZones?.east;
    case 'q5_blacksmith_steel': return (state.quests?.blacksmithStep || 0) >= 3 && state.ownedWeapons?.includes('iron_sword');
    case 'q6_seals_magic': return !!state.unlockedZones?.west && !!state.seals?.fire && !!state.seals?.water && !!state.seals?.air;
    case 'q7_raid_north': return (state.stats?.raidsWon || 0) >= 1 && !!state.unlockedZones?.north;
    case 'q8_boss_finale': return !!state.quests?.bossDefeated;
    default: return false;
  }
}

export function getActiveMainQuest(state = game) {
  const claimed = state.story?.claimedQuests || [];
  return MAIN_QUESTS.find((q) => !claimed.includes(q.id)) || null;
}

export function hasClaimableQuest(state = game) {
  const active = getActiveMainQuest(state);
  return active ? isQuestComplete(active.id, state) : false;
}

export function claimMainQuest(qId) {
  const q = MAIN_QUESTS.find((x) => x.id === qId);
  if (!q) return false;
  if ((game.story?.claimedQuests || []).includes(qId)) return false;
  if (!isQuestComplete(qId)) return false;

  sound.playQuestDone();

  setGame((g) => ({
    resources: add(g.resources, q.reward),
    story: { ...g.story, claimedQuests: [...(g.story.claimedQuests || []), qId] },
  }));

  emitFloats(q.reward);
  toast(`Görev Tamamlandı: ${q.title}!`, './assets/04_icons/crescent_twig.png');

  if (qId === 'q8_boss_finale') {
    setUI({ questLogOpen: false, dialog: 'finale' });
  }
  saveGame();
  return true;
}

export function finishFinale() {
  setGame((g) => ({ story: { ...g.story, finaleSeen: true, endlessMode: true } }));
  setUI({ dialog: null });
  sound.playQuestDone();
  toast('Sonsuz Ustalık Modu ve Kalıcı Köy Aurası açıldı!', './assets/04_icons/crescent_twig.png');
  saveGame();
}

// ---------------- Gece Baskınları (Savunma) ----------------
export function triggerNightRaid() {
  if ((game.buildings?.wooden_barricade || 0) < 1 || (game.buildings?.watchtower || 0) < 1) {
    toast('Gece baskını için önce 1 Ahşap Barikat ve 1 Gözetleme Kulesi kur!');
    return false;
  }
  setUI({ questLogOpen: false, panelOpen: false, academyOpen: false });
  sound.playRaidHorn();
  events.emit('startRaid', { level: game.raidLevel || 1 });
  return true;
}

export function onRaidWon() {
  const lvl = game.raidLevel || 1;
  const reward = { gold: 35 + lvl * 15, runes: 3 + lvl, mana: 2 + Math.floor(lvl / 2) };
  setGame((g) => ({
    resources: add(g.resources, reward),
    stats: { ...g.stats, raidsWon: (g.stats.raidsWon || 0) + 1 },
    raidLevel: (g.raidLevel || 1) + 1,
    trust: {
      blacksmith: Math.min(100, (g.trust?.blacksmith ?? 50) + 6),
      hunter: Math.min(100, (g.trust?.hunter ?? 50) + 6),
      oracle: Math.min(100, (g.trust?.oracle ?? 50) + 6),
    },
  }));
  emitFloats(reward);
  sound.playQuestDone();
  toast(`Gece Baskını (Sv.${lvl}) püskürtüldü! (+6 Köy Güveni)`, './assets/04_icons/sacred_flame.png');
  saveGame();
}

export function onRaidLost() {
  setGame((g) => ({
    trust: {
      blacksmith: Math.max(0, (g.trust?.blacksmith ?? 50) - 8),
      hunter: Math.max(0, (g.trust?.hunter ?? 50) - 8),
      oracle: Math.max(0, (g.trust?.oracle ?? 50) - 8),
    },
  }));
  toast('Baskıncılar Ocağa zarar verdi! Köylülerin güveni -8 düştü.');
  saveGame();
}

export function openNpc(npcId) {
  if (npcId === 'blacksmith' && !game.story.metBlacksmith) {
    setGame((g) => ({ story: { ...g.story, metBlacksmith: true } }));
    saveGame();
  }
  if (npcId === 'fisherman' && !game.quests?.metFisherman) {
    setGame((g) => ({ quests: { ...g.quests, metFisherman: true } }));
    saveGame();
  }
  if (npcId === 'alchemist' && !game.quests?.metAlchemist) {
    setGame((g) => ({ quests: { ...g.quests, metAlchemist: true } }));
    saveGame();
  }
  setUI({ npcModal: npcId, panelOpen: false, academyOpen: false, questLogOpen: false, farmModal: null, lockModal: null });
}
export function closeNpc() {
  setUI({ npcModal: null });
}

export function openFarmPlot(plotId) {
  setUI({ farmModal: plotId, panelOpen: false, academyOpen: false, npcModal: null, lockModal: null });
}
export function closeFarmPlot() {
  setUI({ farmModal: null });
}

export function openLockModal(zoneId) {
  setUI({ lockModal: zoneId, panelOpen: false, academyOpen: false, npcModal: null, farmModal: null });
}
export function closeLockModal() {
  setUI({ lockModal: null });
}

// ---------------- Zorlaştırılmış Bölge Kilit Açma ----------------
export function checkZoneLockStatus(zoneId, state = game) {
  const lock = ZONE_LOCKS[zoneId];
  if (!lock) return { ok: true, missing: null };
  const parts = [];

  if (zoneId === 'south') {
    if ((state.buildings.fading_hearth || 0) < 2) parts.push(`Sönen Ocak Sv.${state.buildings.fading_hearth || 1}/2`);
    if ((state.stats.harvested || 0) < 2) parts.push(`Tarla Hasadı ${state.stats.harvested || 0}/2`);
    if (!canAfford(lock.cost, state.resources)) parts.push('40 Odun + 25 Ot');
  } else if (zoneId === 'east') {
    if ((state.quests?.hunterStep || 0) < 2) parts.push(`Avcı Görevleri ${state.quests?.hunterStep || 0}/2`);
    if (!canAfford(lock.cost, state.resources)) parts.push('80 Odun + 40 Maden + 50 Altın');
  } else if (zoneId === 'west') {
    if ((state.quests?.blacksmithStep || 0) < 3) parts.push(`Demirci Görevleri ${state.quests?.blacksmithStep || 0}/3`);
    if (!state.ownedWeapons?.includes('iron_sword')) parts.push('Demir Kılıç');
    if (!canAfford(lock.cost, state.resources)) parts.push('5 İksir + 15 Rün Taşı');
  } else if (zoneId === 'north') {
    if ((state.stats?.raidsWon || 0) < 1) parts.push('1 Gece Baskını Zaferi');
    if ((state.buildings.mage_academy || 0) < 2) parts.push(`Büyücü Akademisi Sv.${state.buildings.mage_academy || 0}/2`);
    if (!canAfford(lock.cost, state.resources)) parts.push('120 Altın + 25 Rün + 10 Mana');
  }

  return { ok: parts.length === 0, missing: parts.length ? parts.join(' · ') : null };
}

export function unlockZone(zoneId) {
  if (game.unlockedZones[zoneId]) return true;
  const lock = ZONE_LOCKS[zoneId];
  const st = checkZoneLockStatus(zoneId);
  if (!st.ok) {
    toast(st.missing || 'Şartlar henüz sağlanmadı.');
    return false;
  }
  setGame((g) => ({
    resources: lock.cost ? subtract(g.resources, lock.cost) : g.resources,
    unlockedZones: { ...g.unlockedZones, [zoneId]: true },
  }));
  if (lock.cost) emitFloats(Object.fromEntries(Object.entries(lock.cost).map(([k, v]) => [k, -v])));
  setUI({ lockModal: null });
  events.emit('zoneUnlocked', zoneId);
  toast(`${ZONES[zoneId].name} açıldı!`, lock.image);
  saveGame();
  return true;
}

// ---------------- Gerçek Zamanlı Çiftçilik ----------------
export function plantSeed(plotId, seedId) {
  const plot = game.farmPlots[plotId];
  const seed = SEEDS[seedId];
  if (!plot || !seed || plot.seedId) return false;
  const freeCount = game.seedStock[seedId] || 0;
  if (freeCount <= 0 && !canAfford(seed.cost)) {
    toast('Yetersiz altın.');
    return false;
  }
  const now = Date.now();
  setGame((g) => ({
    resources: freeCount > 0 ? g.resources : subtract(g.resources, seed.cost),
    seedStock: freeCount > 0 ? { ...g.seedStock, [seedId]: freeCount - 1 } : g.seedStock,
    farmPlots: g.farmPlots.map((p) => (p.id === plotId ? { ...p, seedId, plantedAt: now, readyAt: now + seed.growMs } : p)),
  }));
  if (freeCount <= 0) emitFloats(Object.fromEntries(Object.entries(seed.cost).map(([k, v]) => [k, -v])));
  toast(`${seed.name} ekildi!`, seed.image);
  setUI({ farmModal: null });
  saveGame();
  return true;
}

export function harvestPlot(plotId) {
  const plot = game.farmPlots[plotId];
  if (!plot || !plot.seedId) return false;
  if (Date.now() < plot.readyAt) return false;
  const seed = SEEDS[plot.seedId];
  setGame((g) => ({
    resources: add(g.resources, seed.harvest),
    seedStock: seed.bonusSeed ? { ...g.seedStock, [seed.bonusSeed]: (g.seedStock[seed.bonusSeed] || 0) + 1 } : g.seedStock,
    farmPlots: g.farmPlots.map((p) => (p.id === plotId ? { id: p.id, seedId: null, plantedAt: null, readyAt: null } : p)),
    stats: { ...g.stats, harvested: (g.stats.harvested || 0) + 1 },
  }));
  emitFloats(seed.harvest);
  sound.playHarvest();
  toast(seed.bonusSeed ? `${seed.name} hasat edildi (+1 Tohum)!` : `${seed.name} hasat edildi!`, seed.image);
  if (ui.farmModal === plotId) setUI({ farmModal: null });
  saveGame();
  return true;
}

export function speedUpPlotAd(plotId) {
  const plot = game.farmPlots[plotId];
  if (!plot || !plot.seedId) return false;
  const reduced = Math.max(Date.now(), plot.readyAt - 15 * 60 * 1000);
  setGame((g) => ({
    farmPlots: g.farmPlots.map((p) => (p.id === plotId ? { ...p, readyAt: reduced } : p)),
  }));
  toast('Tarla 15 dakika hızlandırıldı!');
  saveGame();
  return true;
}

export function speedUpPlotMana(plotId) {
  const plot = game.farmPlots[plotId];
  if (!plot || !plot.seedId) return false;
  if (!canAfford({ mana: 2 })) {
    toast('2 Mana Kristali gerekli.');
    return false;
  }
  setGame((g) => ({
    resources: subtract(g.resources, { mana: 2 }),
    farmPlots: g.farmPlots.map((p) => (p.id === plotId ? { ...p, readyAt: Date.now() } : p)),
  }));
  emitFloats({ mana: -2 });
  toast('Ürün anında büyüdü! Hasat edebilirsin.');
  saveGame();
  return true;
}

// ---------------- Silah Üretimi & Kuşanma ----------------
export function craftWeapon(weaponId) {
  const w = WEAPONS[weaponId];
  if (!w) return false;
  if (game.ownedWeapons.includes(weaponId)) {
    return equipWeapon(weaponId);
  }
  if (!canAfford(w.cost)) {
    toast('Yetersiz kaynak.');
    return false;
  }
  setGame((g) => ({
    resources: subtract(g.resources, w.cost),
    ownedWeapons: [...g.ownedWeapons, weaponId],
    equippedWeapon: weaponId,
  }));
  emitFloats(Object.fromEntries(Object.entries(w.cost).map(([k, v]) => [k, -v])));
  toast(`${w.name} üretildi ve kuşanıldı!`, w.image);
  saveGame();
  return true;
}

export function equipWeapon(weaponId) {
  if (!game.ownedWeapons.includes(weaponId)) return false;
  setGame({ equippedWeapon: weaponId });
  toast(`${WEAPONS[weaponId].name} kuşanıldı!`, WEAPONS[weaponId].image);
  saveGame();
  return true;
}

export function getMeleeStats(state = game) {
  const w = WEAPONS[state.equippedWeapon] || WEAPONS.wooden_staff;
  return {
    damage: (w.meleeDamage || 16) + (state.weaponBonus || 0),
    range: w.meleeRange || 84,
    arcColor: w.arcColor || 0xe6c88a,
    weapon: w,
  };
}

export function getWeaponDamage(state = game) {
  const w = WEAPONS[state.equippedWeapon] || WEAPONS.wooden_staff;
  return (w.spellDamage || 36) + (state.weaponBonus || 0);
}

export function completeNpcOrder(npcId, orderId) {
  const npc = VILLAGERS[npcId];
  const order = npc?.orders.find((o) => o.id === orderId);
  if ((game.trust?.[npcId] ?? 50) < 30) {
    toast(`${npc.name} sana güvenmiyor! Önce güvenini kazan.`);
    return false;
  }
  if (!order || !canAfford(order.cost)) {
    toast('Yetersiz kaynak.');
    return false;
  }
  const nextTrust = Math.min(100, (game.trust?.[npcId] ?? 50) + 5);
  setGame((g) => ({
    resources: add(subtract(g.resources, order.cost), order.gives),
    trust: { ...g.trust, [npcId]: nextTrust },
  }));
  emitFloats(order.gives);
  toast(`${npc.name}: Sipariş teslim edildi! (+5 Güven)`, npc.image);
  saveGame();
  return true;
}

export function changeTrust(npcId, delta) {
  const cur = game.trust?.[npcId] ?? 50;
  const next = Math.max(0, Math.min(100, cur + delta));
  setGame((g) => ({ trust: { ...g.trust, [npcId]: next } }));
  saveGame();
}

export function giftNpc(npcId, giftType) {
  const npc = VILLAGERS[npcId];
  if (!npc) return false;
  const cost = giftType === 'potion' ? { potions: 1 } : { gold: 15 };
  const gain = giftType === 'potion' ? 8 : 6;
  if (!canAfford(cost)) {
    toast('Yetersiz kaynak.');
    return false;
  }
  const nextTrust = Math.min(100, (game.trust?.[npcId] ?? 50) + gain);
  setGame((g) => ({
    resources: subtract(g.resources, cost),
    trust: { ...g.trust, [npcId]: nextTrust },
  }));
  emitFloats(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, -v])));
  toast(`${npc.name} hediyeni beğendi! (+${gain} Güven)`, npc.image);
  saveGame();
  return true;
}

export function advanceBlacksmithQuest() {
  const step = game.quests?.blacksmithStep || 0;
  const q = BLACKSMITH_QUESTS[step];
  if (!q) return false;
  if (q.needForestKills && (game.stats?.forestKills || 0) < q.needForestKills) {
    toast(`Güney Ormanı'nda ${game.stats?.forestKills || 0}/${q.needForestKills} düşman avladın.`);
    return false;
  }
  if (q.cost && !canAfford(q.cost)) {
    toast('Görev için yeterli kaynağın yok.');
    return false;
  }
  const nextTrust = Math.min(100, (game.trust?.blacksmith ?? 50) + q.trustGain);
  setGame((g) => {
    const owned = q.unlocksWeapon && !g.ownedWeapons.includes(q.unlocksWeapon)
      ? [...g.ownedWeapons, q.unlocksWeapon]
      : g.ownedWeapons;
    return {
      resources: add(q.cost ? subtract(g.resources, q.cost) : g.resources, q.reward || {}),
      ownedWeapons: owned,
      equippedWeapon: q.unlocksWeapon || g.equippedWeapon,
      trust: { ...g.trust, blacksmith: nextTrust },
      quests: { ...g.quests, blacksmithStep: step + 1 },
    };
  });
  if (q.reward) emitFloats(q.reward);
  sound.playQuestDone();
  toast(
    q.unlocksWeapon
      ? 'Demir Kılıç dövüldü ve kuşanıldı! Demirci Dükkanı açıldı!'
      : `Demirci Görevi ${step + 1}/3 tamamlandı!`,
    VILLAGERS.blacksmith.image
  );
  saveGame();
  return true;
}

export function advanceHunterQuest() {
  const step = game.quests?.hunterStep || 0;
  const q = HUNTER_QUESTS[step];
  if (!q) return false;
  if (q.needForestKills && (game.stats?.forestKills || 0) < q.needForestKills) {
    toast(`Güney Ormanı'nda ${game.stats?.forestKills || 0}/${q.needForestKills} düşman avladın.`);
    return false;
  }
  if (q.cost && !canAfford(q.cost)) {
    toast('Görev için yeterli kaynağın yok.');
    return false;
  }
  const nextTrust = Math.min(100, (game.trust?.hunter ?? 50) + q.trustGain);
  setGame((g) => ({
    resources: add(q.cost ? subtract(g.resources, q.cost) : g.resources, q.reward || {}),
    trust: { ...g.trust, hunter: nextTrust },
    quests: { ...g.quests, hunterStep: step + 1 },
  }));
  if (q.reward) emitFloats(q.reward);
  sound.playQuestDone();
  toast(
    step + 1 >= 2
      ? 'Avcı Eira\'nın sınavları bitti! Artık ormandaki Toprak Mührünü onarabilirsin!'
      : 'Avcı Görevi 1/2 tamamlandı!',
    VILLAGERS.hunter.image
  );
  saveGame();
  return true;
}

export function completeOracleSpellQuest() {
  if (game.quests?.oracleSpellDone) return false;
  if ((game.buildings.mage_academy || 0) < 1) {
    toast('Önce Büyücü Akademisi\'ni inşa etmelisin!');
    return false;
  }
  if (!canAfford(ORACLE_SPELL_QUEST.cost)) {
    toast('4 Mana Kristali ve 6 Rün Taşı gerekli.');
    return false;
  }
  const nextTrust = Math.min(100, (game.trust?.oracle ?? 50) + ORACLE_SPELL_QUEST.trustGain);
  setGame((g) => ({
    resources: subtract(g.resources, ORACLE_SPELL_QUEST.cost),
    trust: { ...g.trust, oracle: nextTrust },
    quests: { ...g.quests, oracleSpellDone: true },
  }));
  emitFloats({ mana: -4, runes: -6 });
  sound.playQuestDone();
  toast('Ateş Rünü öğrenildi! Şimdi Merkez Meydan\'daki Ateş Mührüne dokun ve Ateş Topu\'nu aç!');
  saveGame();
  return true;
}

export function activateElementSeal(sealId) {
  const seal = ELEMENT_SEALS[sealId];
  if (!seal) return false;
  if (game.seals?.[sealId]) {
    toast(`${seal.name} zaten parlıyor!`);
    return false;
  }
  if (sealId === 'fire') {
    if ((game.buildings.fading_hearth || 0) < 3 || !game.quests?.oracleSpellDone) {
      toast('Ateş Mührü için Sönen Ocak Sv.3 ve Yaşlı Kâhin\'in Ateş Rünü görevi gerekli!');
      return false;
    }
    setGame((g) => ({
      seals: { ...g.seals, fire: true },
      unlockedSpells: { ...g.unlockedSpells, fire: true },
    }));
    sound.playQuestDone();
    toast('🔥 Ateş Mührü onarıldı! Alev Oku (1) Büyüsü açıldı!', ELEMENTAL_SPELLS.fire.icon);
    saveGame();
    return true;
  }
  if (sealId === 'earth') {
    if ((game.quests?.hunterStep || 0) < 2 && !game.quests?.metAlchemist) {
      toast('Önce Avcı Eira\'nın 2 görevini tamamla veya Bataklık Simyacısı ile konuş!');
      return false;
    }
    setGame((g) => ({
      seals: { ...g.seals, earth: true },
      unlockedSpells: { ...g.unlockedSpells, earth: true },
    }));
    sound.playQuestDone();
    toast('🌿 Toprak Mührü onarıldı! Toprak Dikeni (3) Büyüsü ve +%25 Bereket açıldı!', ELEMENTAL_SPELLS.earth.icon);
    saveGame();
    return true;
  }
  if (sealId === 'water') {
    if (!game.quests?.metFisherman) {
      toast('Önce göl iskelesindeki Yaşlı Balıkçı Dede Karayel ile konuş!');
      return false;
    }
    if (!canAfford({ mana: 4, runes: 4 })) {
      toast('Su Mührü için 4 Mana Kristali ve 4 Rün Taşı sunmalısın.');
      return false;
    }
    setGame((g) => ({
      resources: subtract(g.resources, { mana: 4, runes: 4 }),
      seals: { ...g.seals, water: true },
      unlockedSpells: { ...g.unlockedSpells, water: true },
    }));
    emitFloats({ mana: -4, runes: -4 });
    sound.playQuestDone();
    toast('💧 Su Mührü onarıldı! Buz Mızrağı (2) Büyüsü açıldı!', ELEMENTAL_SPELLS.water.icon);
    saveGame();
    return true;
  }
  if (sealId === 'air') {
    if ((game.buildings.mage_academy || 0) < 3 || (game.stats?.dungeonKills || 0) < 4) {
      toast(`Hava Mührü için Büyücü Akademisi Sv.3 ve Zindan'da 4 düşman temizliği (${game.stats?.dungeonKills || 0}/4) gerekir!`);
      return false;
    }
    if (!canAfford({ mana: 5, potions: 3 })) {
      toast('Hava Mührü için 5 Mana Kristali ve 3 İksir sunmalısın.');
      return false;
    }
    setGame((g) => ({
      resources: subtract(g.resources, { mana: 5, potions: 3 }),
      seals: { ...g.seals, air: true },
      unlockedSpells: { ...g.unlockedSpells, air: true },
      ownedWeapons: g.ownedWeapons.includes('runic_staff') ? g.ownedWeapons : [...g.ownedWeapons, 'runic_staff'],
      equippedWeapon: 'runic_staff',
    }));
    emitFloats({ mana: -5, potions: -3 });
    sound.playQuestDone();
    toast('🌪 Hava Mührü onarıldı! Fırtına Yıldırımı (4) ve Rünlü Asa açıldı!', ELEMENTAL_SPELLS.air.icon);
    saveGame();
    return true;
  }
  return false;
}

export function onForestEnemyKilled() {
  setGame((g) => ({ stats: { ...g.stats, forestKills: (g.stats?.forestKills || 0) + 1 } }));
  saveGame();
}

export function onDungeonEnemyKilled() {
  setGame((g) => ({ stats: { ...g.stats, dungeonKills: (g.stats?.dungeonKills || 0) + 1 } }));
  saveGame();
}

export function spellUpgradeCost(elId, state = game) {
  const lvl = state.spellLevels?.[elId] || 1;
  return { mana: 4 * lvl, relics: lvl };
}

export function upgradeElementSpell(elId) {
  if (!game.unlockedSpells?.[elId]) {
    toast('Önce bu element büyüsünün kilidini açmalısın!');
    return false;
  }
  const lvl = game.spellLevels?.[elId] || 1;
  if (lvl >= 5) {
    toast('Bu büyü zaten azami seviyede (Sv.5)!');
    return false;
  }
  const cost = spellUpgradeCost(elId);
  if (!canAfford(cost)) {
    toast('Yetersiz Mana Kristali veya Kadim Parşömen.');
    return false;
  }
  setGame((g) => ({
    resources: subtract(g.resources, cost),
    spellLevels: { ...g.spellLevels, [elId]: lvl + 1 },
  }));
  emitFloats(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, -v])));
  sound.playQuestDone();
  toast(`${ELEMENTAL_SPELLS[elId].name} Sv.${lvl + 1} oldu!`, ELEMENTAL_SPELLS[elId].icon);
  saveGame();
  return true;
}

export function getElementSpellPower(elId, state = game) {
  const def = ELEMENTAL_SPELLS[elId];
  const lvl = state.spellLevels?.[elId] || 1;
  const mult = 1 + (lvl - 1) * 0.25;
  return {
    ...def,
    level: lvl,
    damage: Math.round((def.baseDamage + (state.weaponBonus || 0) * 0.5) * mult),
    burnDps: def.burnDps ? Math.round(def.burnDps * mult) : 0,
  };
}

export function buyBlacksmithUpgrade() {
  if ((game.quests?.blacksmithStep || 0) < 3 || (game.trust?.blacksmith ?? 50) < 30) return false;
  const cost = { gold: 35 + (game.weaponBonus || 0) * 3, ore: 8 };
  if (!canAfford(cost)) {
    toast('Yetersiz kaynak.');
    return false;
  }
  setGame((g) => ({
    resources: subtract(g.resources, cost),
    weaponBonus: (g.weaponBonus || 0) + 8,
  }));
  emitFloats(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, -v])));
  toast('Silahın bilendi! (+8 Saldırı Hasarı)', VILLAGERS.blacksmith.image);
  saveGame();
  return true;
}

export function buyBarricadeKit() {
  if ((game.quests?.blacksmithStep || 0) < 3 || (game.trust?.blacksmith ?? 50) < 30) return false;
  const cost = { wood: 20, ore: 5, gold: 15 };
  if (!canAfford(cost)) {
    toast('Yetersiz kaynak.');
    return false;
  }
  setGame((g) => ({
    resources: subtract(g.resources, cost),
    barricadeKits: (g.barricadeKits || 0) + 1,
  }));
  emitFloats(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, -v])));
  toast('Barikat Malzemesi alındı! (Köy savunmasına hazır)', VILLAGERS.blacksmith.image);
  saveGame();
  return true;
}

export function checkShieldUnlock() {
  if (game.unlockedSpells?.shield) return;
  if (game.quests?.bossDefeated || (game.resources.relics || 0) >= 3) {
    setGame((g) => ({ unlockedSpells: { ...g.unlockedSpells, shield: true } }));
    toast('Rün Kalkanı Büyüsü açıldı!', './assets/07_npcs_and_dungeon/04_combat_magic_icons/shield_ward_spell.png');
    saveGame();
  }
}

export function onBossDefeated() {
  setGame((g) => ({ quests: { ...g.quests, bossDefeated: true } }));
  checkShieldUnlock();
  saveGame();
}

// ---------------- Zaman Ayarlı Gizli Etkinlikler ----------------
const EVENT_SPOTS = {
  center: [[1350, 1150], [3850, 1150], [1350, 2750], [3850, 2750]],
  south: [[1700, 1300], [3500, 1350], [1600, 2750], [3600, 2700]],
  east: [[1400, 1150], [2850, 1150], [1450, 2750], [2900, 2750]],
  west: [[1200, 1350], [3400, 1400], [1450, 2600], [3500, 2550]],
  north: [[1600, 1450], [3600, 1450], [1650, 2650], [3550, 2650]],
};

export function spawnTimedEvent(now = Date.now()) {
  const openZones = ['center', 'south', 'east', 'west', 'north'].filter((z) => game.unlockedZones?.[z]);
  const typeKeys = Object.keys(TIMED_EVENT_TYPES);
  const type = TIMED_EVENT_TYPES[typeKeys[Math.floor(Math.random() * typeKeys.length)]];
  const preferred = type.preferredZones.filter((z) => openZones.includes(z));
  const pool = preferred.length ? preferred : openZones;
  const zoneId = pool[Math.floor(Math.random() * pool.length)] || 'center';
  const spots = EVENT_SPOTS[zoneId] || EVENT_SPOTS.center;
  const [x, y] = spots[Math.floor(Math.random() * spots.length)];

  const ev = {
    id: Math.random().toString(36).slice(2),
    type: type.id,
    zoneId,
    x,
    y,
    expiresAt: now + 3 * 60 * 1000, // 3 dakika
  };
  setGame({ activeEvent: ev, nextEventAt: now + 3 * 60 * 1000 + (120000 + Math.floor(Math.random() * 60000)) });
  saveGame();
}

export function claimTimedEvent() {
  const ev = game.activeEvent;
  if (!ev) return false;
  const def = TIMED_EVENT_TYPES[ev.type];
  setGame((g) => ({
    resources: add(g.resources, def.reward),
    seedStock: def.bonusSeed ? { ...g.seedStock, [def.bonusSeed]: (g.seedStock[def.bonusSeed] || 0) + 1 } : g.seedStock,
    activeEvent: null,
    nextEventAt: Date.now() + 120000 + Math.floor(Math.random() * 60000),
  }));
  emitFloats(def.reward);
  toast(`Gizli Etkinlik bulundu: ${def.name}!`);
  saveGame();
  return true;
}

export function getRumorText(npcId) {
  const t = game.trust?.[npcId] ?? 50;
  if (t < 50) return 'Söylenti paylaşmak için bana en az 50 Güven puanı ile yaklaşmalısın.';
  const ev = game.activeEvent;
  if (!ev || ev.expiresAt <= Date.now()) {
    const wait = Math.max(10, Math.ceil(((game.nextEventAt || Date.now()) - Date.now()) / 1000));
    return `Şu an orman sakin… Ama kulağıma gelenlere göre yaklaşık ${wait} saniye içinde yeni bir gizli olay belirebilir.`;
  }
  const def = TIMED_EVENT_TYPES[ev.type];
  const zone = ZONES[ev.zoneId];
  const left = Math.max(1, Math.ceil((ev.expiresAt - Date.now()) / 1000));
  return `Söylenti: "${def.name}" şu an ${zone.name} (${zone.subtitle}) bölgesinde ortaya çıktı! Kaybolmasına ${left} saniye kaldı — acele et!`;
}

export function consumePotionForHeal() {
  if ((game.resources.potions || 0) < 1) return false;
  setGame((g) => ({ resources: subtract(g.resources, { potions: 1 }) }));
  emitFloats({ potions: -1 });
  saveGame();
  return true;
}

export function grantLoot(loot, message = null, icon = null) {
  setGame((g) => ({ resources: add(g.resources, loot) }));
  emitFloats(loot);
  if (message) toast(message, icon);
  checkShieldUnlock();
  saveGame();
}

let bannerTimer = null;
export function setCurrentZone(zoneId, bannerInfo = null) {
  setGame({ currentZone: zoneId });
  if (bannerInfo) {
    const id = Math.random().toString(36).slice(2);
    setUI({ zoneBanner: { id, ...bannerInfo } });
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => setUI({ zoneBanner: null }), 2600);
  }
  saveGame();
}

export function openTestModal() {
  setUI({ testModalOpen: true, panelOpen: false, academyOpen: false, questLogOpen: false, npcModal: null, farmModal: null, lockModal: null });
}
export function closeTestModal() {
  setUI({ testModalOpen: false });
}

export function testFullUnlock() {
  setGame((g) => ({
    unlockedZones: { center: true, south: true, east: true, west: true, north: true, dungeon: true },
    ownedWeapons: ['wooden_staff', 'iron_sword', 'runic_staff'],
    equippedWeapon: 'runic_staff',
    unlockedSpells: { fire: true, water: true, earth: true, air: true },
    seals: { fire: true, earth: true, water: true, air: true },
    buildings: { ...g.buildings, fading_hearth: Math.max(5, g.buildings.fading_hearth || 1) },
    quests: {
      ...g.quests,
      blacksmithStep: Math.max(3, g.quests?.blacksmithStep || 0),
      hunterStep: Math.max(2, g.quests?.hunterStep || 0),
      oracleSpellDone: true,
      metFisherman: true,
      metAlchemist: true,
    },
    story: { ...g.story, introSeen: true },
  }));
  for (const dir of ['south', 'east', 'west', 'north']) events.emit('zoneUnlocked', dir);
  sound.playQuestDone();
  toast('🔓 Tüm bölgeler, 3 silah, 4 Element Büyüsü ve Ocak Sv.5 açıldı!');
  setUI({ testModalOpen: false });
  saveGame();
}

export function testAddResources() {
  const bonus = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, 500]));
  setGame((g) => ({ resources: add(g.resources, bonus) }));
  emitFloats(bonus);
  sound.playCoin();
  toast('💰 Tüm kaynaklara +500 eklendi!');
  saveGame();
}

export function testGrowFarms() {
  const now = Date.now();
  const hasAny = game.farmPlots.some((p) => p.seedId);
  const defaults = ['herb_seed', 'moonflower_seed', 'mushroom_spore', 'herb_seed', 'moonflower_seed', 'mushroom_spore'];
  setGame((g) => ({
    farmPlots: g.farmPlots.map((p, i) => {
      if (hasAny) return p.seedId ? { ...p, readyAt: now } : p;
      return { id: p.id, seedId: defaults[i % defaults.length], plantedAt: now - 60000, readyAt: now };
    }),
  }));
  sound.playHarvest();
  toast(hasAny ? '⚡ Ekili tüm tarlalar hasada hazır!' : '⚡ 6 tarla hasada hazır olarak ekildi!');
  setUI({ testModalOpen: false });
  saveGame();
}

export function testStartNightRaid() {
  setUI({ testModalOpen: false, panelOpen: false, academyOpen: false, questLogOpen: false, npcModal: null, farmModal: null, lockModal: null });
  sound.playRaidHorn();
  events.emit('startRaid', { level: game.raidLevel || 1 });
}

export function resetGame() {
  localStorage.removeItem(SAVE_KEY);
  game = freshState();
  ui = {
    ...ui,
    panelOpen: false,
    academyOpen: false,
    questLogOpen: false,
    testModalOpen: false,
    npcModal: null,
    farmModal: null,
    lockModal: null,
    offlineReport: null,
    dialog: 'intro',
    toasts: [],
    floats: [],
  };
  events.emit('hardReset');
  emitChange();
}

// ---------------- Zaman döngüsü ----------------
function applyTime(g, now) {
  const dt = Math.max(0, Math.min(now - g.lastTick, OFFLINE_CAP_MS));
  const rates = productionPerMin(g);
  const resources = { ...g.resources };
  for (const k of RESOURCE_KEYS) resources[k] += (rates[k] * dt) / 60000;
  let buildings = g.buildings;
  let construction = g.construction;
  let story = g.story;
  let finished = null;
  if (construction && now >= construction.endsAt) {
    buildings = { ...buildings, [construction.key]: construction.targetLevel };
    finished = construction;
    construction = null;
    if (buildings.fading_hearth >= 2 && !story.path) story = { ...story, pathEventPending: true };
  }
  return { g: { ...g, resources, buildings, construction, story, lastTick: now }, finished, dt };
}

let lastAutoCraft = 0;

export function tick() {
  const now = Date.now();
  const { g, finished } = applyTime(game, now);
  game = g;

  if (finished) {
    const def = BUILDINGS[finished.key];
    toast(`${def.name} Sv.${finished.targetLevel} tamamlandı!`, def.image);
    events.emit('buildingEffect', { key: finished.key, level: finished.targetLevel, started: false });
    sound.playBuild();
    saveGame();
  }

  // Çırakların otomatik üretim/ticaret döngüsü (her 4 saniyede bir)
  if (game.helpers.apprentices >= 1 && now - lastAutoCraft >= 4000) {
    lastAutoCraft = now;
    for (const r of CRAFT_RECIPES) {
      if (game.autoCraft[r.id] && canAfford(r.cost, game.resources)) {
        craftRecipe(r.id, { silent: true });
      }
    }
  }

  // Zaman ayarlı gizli etkinlik döngüsü
  if (game.activeEvent && now >= game.activeEvent.expiresAt) {
    game = { ...game, activeEvent: null };
  }
  if (!game.activeEvent && game.story.introSeen && now >= (game.nextEventAt || 0)) {
    spawnTimedEvent(now);
  }

  maybeTriggerStory();
  emitChange();
}

function maybeTriggerStory() {
  if (ui.dialog || ui.offlineReport) return;
  if (!game.story.introSeen) {
    ui = { ...ui, dialog: 'intro' };
  } else if (game.story.pathEventPending && !game.story.path) {
    ui = { ...ui, dialog: 'path', panelOpen: false, academyOpen: false };
  }
}

export function saveGame() {
  try {
    const now = Date.now();
    game = { ...game, lastSavedAt: now };
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
  } catch (e) {
    console.warn('Kaydedilemedi', e);
  }
}

let loopStarted = false;
export function startGameLoop() {
  if (loopStarted) return () => {};
  loopStarted = true;

  // Çevrimdışı (offline) kazanç hesabı (en az 1 dk, en fazla 12 saat)
  const now = Date.now();
  const savedAt = game.lastSavedAt || game.lastTick || now;
  const elapsedMs = Math.max(0, Math.min(now - savedAt, OFFLINE_CAP_MS));

  // İnşaat bitmişse tamamla
  if (game.construction && now >= game.construction.endsAt) {
    const c = game.construction;
    game = {
      ...game,
      buildings: { ...game.buildings, [c.key]: c.targetLevel },
      construction: null,
    };
  }
  if (game.buildings.fading_hearth >= 2 && !game.story.path) {
    game = { ...game, story: { ...game.story, pathEventPending: true } };
  }

  if (elapsedMs >= OFFLINE_MIN_MS && game.story.introSeen) {
    const rates = productionPerMin(game);
    const gains = {};
    let any = false;
    for (const k of RESOURCE_KEYS) {
      const amt = Math.floor((rates[k] * elapsedMs) / 60000);
      if (amt >= 1) {
        gains[k] = amt;
        any = true;
      }
    }
    game = { ...game, lastTick: now, lastSavedAt: now };
    if (any) {
      ui = { ...ui, offlineReport: { elapsedMs, gains } };
    }
  } else {
    // 1 dakikadan kısa ise normal üretim uygula
    const { g } = applyTime(game, now);
    game = { ...g, lastSavedAt: now };
  }

  maybeTriggerStory();
  emitChange();

  const t = setInterval(tick, 1000);
  const s = setInterval(saveGame, 6000);
  const onHide = () => saveGame();
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('beforeunload', onHide);
  return () => {
    clearInterval(t);
    clearInterval(s);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('beforeunload', onHide);
    loopStarted = false;
  };
}
