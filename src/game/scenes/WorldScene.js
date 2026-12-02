import Phaser from 'phaser';
import {
  BUILDINGS, COLLECTIBLES, DUNGEON_ENEMIES, ELEMENT_KEYS, ELEMENTAL_SPELLS, RESOURCES, RESPAWN_MAX_MS, RESPAWN_MIN_MS,
  SEEDS, TIMED_EVENT_TYPES, VILLAGERS, ZONE_LOCKS, ZONES,
} from '../data.js';
import {
  activateElementSeal, claimTimedEvent, collect, consumePotionForHeal, events, getElementSpellPower, getGame,
  getMeleeStats, getUI, grantLoot, harvestPlot, isInputBlocked, onBossDefeated, onDungeonEnemyKilled,
  onForestEnemyKilled, onRaidLost, onRaidWon, openFarmPlot, openLockModal, openNpc, openPanel, setCurrentZone,
  store, toast,
} from '../store.js';
import { sound } from '../sound.js';
import { consumeAction, virtualInput } from '../input.js';
import {
  CENTER_FARM_SPOTS, CENTER_OBSTACLE_SPOTS, CX, GROUND_SCALE, ROAD_Y, WORLD_H, WORLD_W, ZONE_BUILDINGS,
  generateGroundCanvas, generateZoneLayout, getSpawnPoint,
} from '../worldgen.js';

const FONT = '"Pixelify Sans", "Trebuchet MS", sans-serif';
const DIRS = ['down', 'up', 'left', 'right'];
const NPC_TYPES = ['oracle', 'apprentice', 'blacksmith', 'hunter', 'golem'];
const ENEMY_TYPES = ['boss', 'cultist', 'skeleton', 'slime', 'wisp'];
const TREE_SPECIES = ['ancient_oak', 'birch_mystic', 'dark_pine', 'swamp_willow'];
const TILE_NAMES = ['grass_01', 'grass_02', 'grass_03', 'dirt_path', 'swamp_ground', 'cave_floor'];
const OPPOSITE = { north: 'south', south: 'north', west: 'east', east: 'west' };
const SPEED = 235;
const PICK_RANGE = 68;
const BUILDING_RANGE = 115;
const UI_DEPTH = 100000;
const IS_MOBILE =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    /Android|iPhone|iPad/i.test(navigator.userAgent));

export default class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init(data) {
    this.zoneId = data?.zoneId || getGame().currentZone || 'center';
    if (!ZONES[this.zoneId]) this.zoneId = 'center';
    this.fromDir = data?.fromDir || null;
    this.pendingRaidLevel = data?.raidLevel || 0;
    this.transitioning = false;
  }

  preload() {
    // Tekrar bölge geçişlerinde zaten yüklü olan dokuları yeniden yükleme
    if (this.textures.exists('tile_grass_01')) return;

    const A = './assets/';
    const E = `${A}06_world_expansion/`;
    const D = `${A}07_npcs_and_dungeon/`;
    const F = `${A}08_farming_and_weapons/`;
    const N = `${A}09_npc_animations/`;
    const EN = `${A}10_enemy_animations/`;
    const SP = `${A}11_elemental_spells/`;
    const ENV = `${A}12_environment_and_trees/`;
    for (const tn of TILE_NAMES) this.load.image(`tile_${tn}`, `${ENV}tiles/${tn}.png`);
    for (const ts of TREE_SPECIES) {
      for (let i = 1; i <= 4; i++) this.load.image(`tree_${ts}_0${i}`, `${ENV}trees/${ts}_0${i}.png`);
    }
    for (const d of DIRS) for (let i = 1; i <= 4; i++) this.load.image(`char_${d}_0${i}`, `${A}01_character/${d}_0${i}.png`);
    for (const t of NPC_TYPES) {
      for (const d of DIRS) {
        for (let i = 1; i <= 4; i++) {
          this.load.image(`npc_${t}_${d}_0${i}`, `${N}${t}/${d}_0${i}.png`);
        }
      }
    }
    for (const t of ENEMY_TYPES) {
      for (const act of ['walk', 'attack']) {
        for (let i = 1; i <= 4; i++) {
          this.load.image(`en_${t}_${act}_0${i}`, `${EN}${t}/${act}_0${i}.png`);
        }
      }
    }
    for (const el of ELEMENT_KEYS) {
      for (const part of ['proj', 'hit']) {
        for (let i = 1; i <= 4; i++) {
          this.load.image(`sp_${el}_${part}_0${i}`, `${SP}${el}/${part}_0${i}.png`);
        }
      }
    }

    // Binalar
    const loadedTex = new Set();
    for (const def of Object.values(BUILDINGS)) {
      if (loadedTex.has(def.texture)) continue;
      loadedTex.add(def.texture);
      this.load.image(def.texture, def.image);
    }

    // Temel doğa
    const nature = ['oak_01', 'oak_02', 'mushroom_01', 'mushroom_02', 'mushroom_03', 'herb_01', 'herb_02', 'herb_03',
      'standing_stone_01', 'standing_stone_02', 'campfire', 'fallen_log'];
    for (const n of nature) this.load.image(`n_${n}`, `${A}03_nature/${n}.png`);

    // Dünya genişletmesi landmarklar & doğa
    const expLandmarks = ['ancient_cave_entrance', 'ancient_lake_dock', 'wooden_footbridge'];
    for (const l of expLandmarks) this.load.image(`e_${l}`, `${E}02_landmarks/${l}.png`);

    const expNature = [
      'amber_ore_vein', 'cyan_ore_vein', 'cattail_reeds', 'dark_spruce_01', 'dark_spruce_02',
      'purple_mushrooms_01', 'purple_mushrooms_02', 'swamp_willow_01', 'swamp_willow_02',
      'water_lily_cluster', 'wooden_signpost',
    ];
    for (const n of expNature) this.load.image(`e_${n}`, `${E}03_nature/${n}.png`);

    // Faz 3: NPC'ler, yardımcılar, zindan yaratıkları, dekorlar ve büyü efektleri
    const villagers = ['apprentice_mage', 'forest_hunter', 'mossy_stone_golem', 'pagan_blacksmith'];
    for (const v of villagers) this.load.image(`d_${v}`, `${D}01_villagers_helpers/${v}.png`);
    this.load.image('d_oracle_npc', `${A}05_portraits/old_oracle.png`);
    const monsters = ['ancient_skeleton_warrior', 'cave_slime', 'corrupted_forest_guardian', 'shadow_wisp'];
    for (const m of monsters) this.load.image(`d_${m}`, `${D}02_dungeon_monsters/${m}.png`);
    const dProps = ['ancient_bone_pile', 'ancient_treasure_chest', 'mana_crystal_cluster', 'runic_teleport_portal', 'stone_dungeon_brazier'];
    for (const p of dProps) this.load.image(`d_${p}`, `${D}03_dungeon_props_loot/${p}.png`);
    this.load.image('d_fireball_spell', `${D}04_combat_magic_icons/fireball_spell.png`);

    // Sprint 1 & 2: Ekim tarlaları, bölge engelleri, demirci örsü
    this.load.image('f_empty', `${F}Farming_Plots/01_empty_tilled_dark_soil_plot.png`);
    this.load.image('f_stage1_seedlings', `${F}Farming_Plots/02_stage1_seedlings_plot.png`);
    this.load.image('f_stage2_leafy', `${F}Farming_Plots/03_stage2_leafy_herbs_plot.png`);
    this.load.image('f_stage3_moonflower', `${F}Farming_Plots/04_stage3_moonflower_crop_ready.png`);
    this.load.image('f_stage3_mushroom', `${F}Farming_Plots/05_stage3_dark_swamp_mushroom_crop_ready.png`);
    this.load.image('o_broken_bridge', `${F}Zone_Obstacles_World_Props/01_broken_wooden_bridge.png`);
    this.load.image('o_boulder_rockslide', `${F}Zone_Obstacles_World_Props/02_huge_cracked_boulder_rockslide.png`);
    this.load.image('o_thorny_brambles', `${F}Zone_Obstacles_World_Props/03_thorny_brambles_mystical_fog_barrier.png`);
    this.load.image('o_blacksmith_anvil_forge', `${F}Zone_Obstacles_World_Props/04_blacksmith_anvil_forge.png`);

    // yükleme çubuğu
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 120, height / 2, 0, 10, 0xffb347).setOrigin(0, 0.5);
    const frame = this.add.rectangle(width / 2, height / 2, 244, 14).setStrokeStyle(2, 0x6b5a43);
    const txt = this.add.text(width / 2, height / 2 - 28, 'Dünya hazırlanıyor…', { fontFamily: FONT, fontSize: '18px', color: '#f3dca8' }).setOrigin(0.5);
    this.load.on('progress', (p) => (bar.width = 240 * p));
    this.load.once('complete', () => { bar.destroy(); frame.destroy(); txt.destroy(); });
  }

  create() {
    this.isTouch = this.sys.game.device.input.touch;
    this.makeTextures();

    // ----- Zemin (gerçek piksel tile'larla, bölgeye özel, önbellekli) -----
    const gKey = `ground_v2_${this.zoneId}`;
    if (!this.textures.exists(gKey)) {
      const tileImgs = {};
      for (const tn of TILE_NAMES) {
        if (this.textures.exists(`tile_${tn}`)) tileImgs[tn] = this.textures.get(`tile_${tn}`).getSourceImage();
      }
      this.textures.addCanvas(gKey, generateGroundCanvas(this.zoneId, tileImgs));
    }
    this.add.image(0, 0, gKey).setOrigin(0, 0).setScale(GROUND_SCALE).setDepth(-10000);

    this.physics.world.setBounds(24, 50, WORLD_W - 48, WORLD_H - 65);
    this.solids = this.physics.add.staticGroup();

    const layout = generateZoneLayout(this.zoneId);

    // ----- Görünmez su/kıyı engelleri -----
    for (const b of layout.blockers) this.addSolid(b.x, b.y, b.w, b.h);

    // ----- Dekoratif yapılar (köprü, sazlık, nilüfer, kamp ateşi, köylü kulübesi) -----
    this.flickerGlows = [];
    this.propSprites = [];
    for (const pr of layout.props) {
      const img = this.add.image(pr.x, pr.y, pr.key).setOrigin(0.5, 0.9);
      const scale = pr.w ? pr.w / img.width : pr.h / img.height;
      img.setScale(scale);
      img.setDepth(pr.groundLayer ? -5000 : pr.y);
      if (pr.solid) this.addSolid(pr.x, pr.y - pr.solid[1] / 2 - 6, pr.solid[0], pr.solid[1]);
      let glow = null;
      if (pr.glow) {
        glow = this.add.image(pr.x, pr.y - 22, 'glow').setTint(pr.glow)
          .setBlendMode(Phaser.BlendModes.ADD).setScale(3.0).setAlpha(0.42).setDepth(UI_DEPTH - 20);
        this.flickerGlows.push({ sprite: glow, baseScale: 3.0, baseAlpha: 0.42 });
      }
      this.propSprites.push({ x: pr.x, y: pr.y, img, glow });
    }

    // ----- Animasyonları önceden tanımla (ağaçlar, NPC'ler, düşmanlar, büyüler) -----
    this.createAnimations();

    // ----- Rüzgârda Sallanan Animasyonlu Ağaçlar (Kamera dışı otomatik gizlenir & duraklatılır) -----
    this.treeSprites = [];
    for (const t of layout.trees) {
      const sp = this.add.sprite(t.x, t.y, `tree_${t.key}_01`).setOrigin(0.5, 0.92);
      const baseH = t.key === 'dark_pine' ? 245 : t.key === 'birch_mystic' ? 230 : 255;
      sp.setScale((baseH * t.s) / sp.height);
      if (Math.floor(t.x) % 2 === 1) sp.setFlipX(true);
      sp.setDepth(t.y);
      sp.anims.play({ key: `tree_sway_${t.key}`, startFrame: Math.floor(Math.random() * 6) });
      sp.anims.timeScale = 0.85 + Math.random() * 0.3;
      this.addSolid(t.x, t.y - 10 * t.s, 44 * t.s, 22 * t.s);
      this.treeSprites.push(sp);
    }

    // ----- Dikili taşlar -----
    this.stoneSprites = [];
    for (const s of layout.stones) {
      const img = this.add.image(s.x, s.y, `n_standing_stone_0${s.v}`).setOrigin(0.5, 0.92);
      img.setScale(92 / img.height).setDepth(s.y);
      this.addSolid(s.x, s.y - 8, 40, 18);
      const g = this.add.image(s.x, s.y - 40, 'glow').setTint(0x7fd6ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.14).setScale(0.85).setDepth(s.y - 1);
      const tw = this.tweens.add({ targets: g, alpha: 0.3, duration: 1800 + (s.x % 900), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.stoneSprites.push({ x: s.x, y: s.y, img, glow: g, tween: tw });
    }

    // ----- Etkileşimli Landmarklar (Mağara Girişi, Yol Tabelası, Göl İskelesi, Zindan Portalı) -----
    this.landmarks = layout.landmarks.map((lm) => {
      const img = this.add.image(lm.x, lm.y, lm.key).setOrigin(0.5, lm.groundLayer ? 0.5 : 0.9).setDepth(lm.groundLayer ? -4500 : lm.y);
      const scale = lm.w ? lm.w / img.width : lm.h / img.height;
      img.setScale(scale);
      if (lm.solid) this.addSolid(lm.x, lm.y - lm.solid[1] / 2 - 8, lm.solid[0], lm.solid[1]);
      if (lm.glow) {
        const g = this.add.image(lm.x, lm.y - (lm.groundLayer ? 0 : img.displayHeight * 0.4), 'glow').setTint(lm.glow)
          .setBlendMode(Phaser.BlendModes.ADD).setScale(2.6).setAlpha(0.32).setDepth(UI_DEPTH - 21);
        this.flickerGlows.push({ sprite: g, baseScale: 2.6, baseAlpha: 0.32 });
      }
      const lblY = lm.groundLayer ? lm.y - img.displayHeight * 0.55 : lm.y - img.displayHeight * 0.95;
      const lbl = this.add.text(lm.x, lblY, lm.label, {
        fontFamily: FONT, fontSize: '15px', color: '#d8f4ff', backgroundColor: '#10141ad9',
        padding: { x: 8, y: 3 }, resolution: 2,
      }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 10);
      return { ...lm, img, lbl };
    });

    // ----- 6 Yaşayan Köylü NPC (kesin görünür, 4 yönlü animasyonlu + görev işareti) -----
    this.villagers = (layout.villagers || []).map((v) => {
      const def = VILLAGERS[v.id];
      const npcType = def.npcType || 'oracle';
      const sprite = this.add.sprite(v.x, v.y, `npc_${npcType}_down_01`).setOrigin(0.5, 0.93).setDepth(v.y + 10);
      const targetH = 92;
      sprite.setScale(targetH / sprite.height);
      if (def.tint) sprite.setTint(def.tint);
      const shadow = this.add.ellipse(v.x, v.y - 3, 42, 13, 0x000000, 0.4).setDepth(v.y - 2);
      const aura = this.add.image(v.x, v.y - 24, 'glow').setTint(def.tint || 0xffdf8a)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(0.75).setAlpha(0.28).setDepth(v.y - 1);
      const label = this.add.text(v.x, v.y - targetH - 8, `${def.name}\n(${def.title})`, {
        fontFamily: FONT, fontSize: '14px', color: '#ffe5a3', backgroundColor: '#140f0be6',
        padding: { x: 7, y: 3 }, align: 'center', resolution: 2,
      }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 10);
      const radius = v.id === 'blacksmith' || v.id === 'fisherman' ? 52 : 68;
      const speed = v.id === 'hunter' ? 52 : 42;
      return {
        id: v.id,
        npcType,
        def,
        img: sprite,
        shadow,
        aura,
        label,
        targetH,
        x: v.x,
        y: v.y,
        homeX: v.x,
        homeY: v.y,
        tx: v.x,
        ty: v.y,
        radius,
        speed,
        facing: 'down',
        state: 'idle',
        wait: 0.8 + Math.random() * 1.8,
      };
    });

    // ----- Zindan Hazine Sandıkları -----
    this.chests = (layout.chests || []).map((c) => {
      const img = this.add.image(c.x, c.y, 'd_ancient_treasure_chest').setOrigin(0.5, 0.9).setDepth(c.y);
      img.setScale(82 / img.width);
      const glow = this.add.image(c.x, c.y - 26, 'glow').setTint(0xffd36b)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setAlpha(0.45).setDepth(c.y - 1);
      this.tweens.add({ targets: glow, alpha: 0.8, scale: 1.6, duration: 950, yoyo: true, repeat: -1 });
      return { ...c, img, glow, opened: false };
    });

    // ----- Zindan / Orman / Bataklık Yaratıkları ve Boss -----
    this.enemies = (layout.enemies || []).map((e) => this.createEnemy(e));
    this.projectiles = [];
    this.enemyProjectiles = [];

    // ----- Bölge Çıkış Geçitleri (görsel oklar + yön tabelaları) -----
    this.createExitMarkers();

    // ----- Bu Bölgedeki Binalar -----
    this.buildings = {};
    const zoneSpots = ZONE_BUILDINGS[this.zoneId] || {};
    for (const [key, spot] of Object.entries(zoneSpots)) this.createBuilding(key, spot);

    // ----- Merkez: 6 Ekim Tarlası ve 4 Fiziksel Bölge Kilidi -----
    this.farmSprites = [];
    this.obstacles = {};
    if (this.zoneId === 'center') {
      this.createFarmPlots();
      this.createObstacles(getGame());
    }

    // ----- Toplanabilirler -----
    this.items = layout.items.map((it) => this.createItem(it));

    // ----- Oyuncu -----
    this.createAnimations();
    const spawn = getSpawnPoint(this.zoneId, this.fromDir);
    this.player = this.physics.add.sprite(spawn.x, spawn.y, 'char_down_01');
    this.player.setOrigin(0.5, 0.93).setScale(0.8);
    this.player.body.setSize(34, 16).setOffset(36, 86);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.solids);
    this.facing = this.fromDir === 'north' ? 'down' : this.fromDir === 'south' ? 'up' : this.fromDir === 'west' ? 'right' : this.fromDir === 'east' ? 'left' : 'down';
    this.player.setTexture(`char_${this.facing}_01`);
    this.playerShadow = this.add.ellipse(0, 0, 40, 12, 0x000000, 0.35);

    // ----- Atmosfer (bölgeye özel ateş böcekleri) -----
    this.createFireflies();
    this.vignette = this.add.image(0, 0, 'vignette').setScrollFactor(0).setDepth(UI_DEPTH - 30);

    // ----- Etkileşim ipucu -----
    this.prompt = this.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '15px', color: '#fff4d6', backgroundColor: '#1a1410dd',
      padding: { x: 7, y: 3 }, resolution: 2,
    }).setOrigin(0.5, 1).setDepth(UI_DEPTH).setVisible(false);
    this.marker = this.add.image(0, 0, 'marker').setDepth(UI_DEPTH).setVisible(false);
    this.tweens.add({ targets: this.marker, scaleY: 0.7, scaleX: 1.2, duration: 450, yoyo: true, repeat: -1 });

    // ----- Kamera -----
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setRoundPixels(true);
    cam.setBackgroundColor('#070a06');
    this.onResize();
    this.scale.on('resize', this.onResize, this);
    cam.fadeIn(this.fromDir ? 340 : 700, 0, 0, 0);

    // ----- Savaş, Can & Mana Durumu -----
    this.hp = 100;
    this.maxHp = 100;
    this.mana = 100;
    this.maxMana = 100;
    this.armorUntil = 0;
    this.slowUntil = 0;
    this.spellCd = { fire: 0, water: 0, earth: 0, air: 0 };
    this.meleeCdUntil = 0;
    this.invulnUntil = 0;
    this.shieldAura = this.add.image(spawn.x, spawn.y - 36, 'glow').setTint(0x8fd16a)
      .setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setAlpha(0).setDepth(UI_DEPTH - 8);

    // ----- Klavye -----
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,F,Q,SPACE,ONE,TWO,THREE,FOUR');

    // ----- Durum aboneliği -----
    this.lastBuildings = null;
    this.lastConstruction = undefined;
    this.lastHelpers = null;
    this.lastFarmPlots = null;
    this.lastEventId = null;
    this.eventSprite = null;
    this.helperNpcs = [];
    this.syncBuildings(getGame());
    this.syncHelpers(getGame());
    this.syncFarmPlots(getGame());
    this.syncTimedEvent(getGame());
    this.unsub = store.subscribe(({ game }) => {
      if (game.buildings !== this.lastBuildings || game.construction !== this.lastConstruction) this.syncBuildings(game);
      if (game.helpers !== this.lastHelpers) this.syncHelpers(game);
      if (game.farmPlots !== this.lastFarmPlots) this.syncFarmPlots(game);
      const evId = game.activeEvent?.id || null;
      if (evId !== this.lastEventId) this.syncTimedEvent(game);
    });
    this.unsubEffect = events.on('buildingEffect', (ev) => this.playBuildingEffect(ev));
    this.unsubSpell = events.on('castSpell', (slot) => this.castSpell(slot));
    this.unsubMelee = events.on('meleeAttack', () => this.performMelee());
    this.unsubUnlock = events.on('zoneUnlocked', (dir) => this.removeObstacle(dir));
    this.unsubRaid = events.on('startRaid', ({ level }) => this.handleStartRaid(level));
    this.unsubReset = events.on('hardReset', () => this.scene.restart({ zoneId: 'center', fromDir: null }));
    this.events.once('shutdown', () => this.cleanup());
    this.events.once('destroy', () => this.cleanup());
    this.currentTarget = null;
    this.lastPosEmit = 0;
    this.lastPosNx = -1;
    this.lastPosNy = -1;
    this.lastCombatEmit = 0;
    this.lastCombatSig = '';
    this.lastCullAt = 0;
    this.lastFarmTick = 0;
    this.lastStepAt = 0;
    this.lastAmbientAt = 0;
    this.lastTowerShotAt = 0;
    this.raidActive = false;
    this.raidHearthHits = 0;
    this.nightOverlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x090d28, 0)
      .setScrollFactor(0).setOrigin(0.5).setDepth(UI_DEPTH - 28);
    this.onResize();
    this.emberSources = [];
    if (this.buildings.fading_hearth) this.emberSources.push({ x: this.buildings.fading_hearth.spot.x, y: this.buildings.fading_hearth.spot.y - 62 });
    for (const pr of layout.props) {
      if (pr.key === 'n_campfire' || pr.key === 'd_stone_dungeon_brazier' || pr.key === 'o_blacksmith_anvil_forge') {
        this.emberSources.push({ x: pr.x, y: pr.y - 42 });
      }
    }
    if (this.pendingRaidLevel > 0 && this.zoneId === 'center') {
      this.time.delayedCall(450, () => this.handleStartRaid(this.pendingRaidLevel));
    }
    events.emit('playerPos', { zone: this.zoneId, nx: spawn.x / WORLD_W, ny: spawn.y / WORLD_H });
    this.emitCombatState(0);
  }

  cleanup() {
    this.unsub?.();
    this.unsub = null;
    this.unsubEffect?.();
    this.unsubEffect = null;
    this.unsubSpell?.();
    this.unsubSpell = null;
    this.unsubMelee?.();
    this.unsubMelee = null;
    this.unsubUnlock?.();
    this.unsubUnlock = null;
    this.unsubRaid?.();
    this.unsubRaid = null;
    this.unsubReset?.();
    this.unsubReset = null;
    this.scale.off('resize', this.onResize, this);
  }

  // ---------- Çıkış kapısı göstergeleri ----------
  createExitMarkers() {
    const exits = ZONES[this.zoneId].exits;
    const spots = {
      north: { x: CX, y: 115, arrow: '▲' },
      south: { x: CX, y: WORLD_H - 95, arrow: '▼' },
      west: { x: 110, y: ROAD_Y, arrow: '◄' },
      east: { x: WORLD_W - 110, y: ROAD_Y, arrow: '►' },
    };
    for (const [dir, targetId] of Object.entries(exits)) {
      const s = spots[dir];
      const target = ZONES[targetId];
      const glow = this.add.image(s.x, s.y, 'glow').setTint(Phaser.Display.Color.HexStringToColor(target.color).color)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.28).setDepth(-4000);
      this.tweens.add({ targets: glow, alpha: 0.55, scale: 2.2, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.add.text(s.x, s.y - 24, `${s.arrow} ${target.short}`, {
        fontFamily: FONT, fontSize: '16px', color: target.color, backgroundColor: '#0e0b08cc',
        padding: { x: 8, y: 4 }, resolution: 2,
      }).setOrigin(0.5).setDepth(UI_DEPTH - 15);
    }
  }

  // ---------- Yardımcı dokular ----------
  makeTextures() {
    if (!this.textures.exists('glow')) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
      this.textures.addCanvas('glow', c);
    }
    if (!this.textures.exists('vignette')) {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 40, 128, 128, 182);
      grd.addColorStop(0, 'rgba(6,8,18,0.08)');
      grd.addColorStop(0.6, 'rgba(6,8,18,0.36)');
      grd.addColorStop(1, 'rgba(3,4,10,0.84)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      this.textures.addCanvas('vignette', c);
    }
    if (!this.textures.exists('marker')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffd36b, 1);
      g.fillTriangle(0, 0, 14, 0, 7, 9);
      g.generateTexture('marker', 14, 9);
      g.destroy();
    }
    if (!this.textures.exists('dot')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1);
      g.fillRect(0, 0, 3, 3);
      g.generateTexture('dot', 3, 3);
      g.destroy();
    }
  }

  addSolid(x, y, w, h) {
    const r = this.add.rectangle(x, y, w, h, 0xff0000, 0).setVisible(false);
    this.physics.add.existing(r, true);
    this.solids.add(r);
    return r;
  }

  createAnimations() {
    for (const d of DIRS) {
      if (!this.anims.exists(`walk_${d}`)) {
        this.anims.create({
          key: `walk_${d}`,
          frames: [1, 2, 3, 4].map((i) => ({ key: `char_${d}_0${i}` })),
          frameRate: 8,
          repeat: -1,
        });
      }
      for (const t of NPC_TYPES) {
        const key = `npc_${t}_walk_${d}`;
        if (!this.anims.exists(key)) {
          this.anims.create({
            key,
            frames: [1, 2, 3, 4].map((i) => ({ key: `npc_${t}_${d}_0${i}` })),
            frameRate: t === 'golem' ? 5 : 6,
            repeat: -1,
          });
        }
      }
    }
    for (const t of ENEMY_TYPES) {
      if (!this.anims.exists(`en_${t}_walk`)) {
        this.anims.create({
          key: `en_${t}_walk`,
          frames: [1, 2, 3, 4].map((i) => ({ key: `en_${t}_walk_0${i}` })),
          frameRate: t === 'wisp' ? 8 : 6,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`en_${t}_attack`)) {
        this.anims.create({
          key: `en_${t}_attack`,
          frames: [1, 2, 3, 4].map((i) => ({ key: `en_${t}_attack_0${i}` })),
          frameRate: 9,
          repeat: 0,
        });
      }
    }
    for (const el of ELEMENT_KEYS) {
      if (!this.anims.exists(`sp_${el}_proj`)) {
        this.anims.create({
          key: `sp_${el}_proj`,
          frames: [1, 2, 3, 4].map((i) => ({ key: `sp_${el}_proj_0${i}` })),
          frameRate: 12,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`sp_${el}_hit`)) {
        this.anims.create({
          key: `sp_${el}_hit`,
          frames: [1, 2, 3, 4].map((i) => ({ key: `sp_${el}_hit_0${i}` })),
          frameRate: 14,
          repeat: 0,
        });
      }
    }
    for (const ts of TREE_SPECIES) {
      if (!this.anims.exists(`tree_sway_${ts}`)) {
        this.anims.create({
          key: `tree_sway_${ts}`,
          frames: [1, 2, 3, 4, 3, 2].map((i) => ({ key: `tree_${ts}_0${i}` })),
          frameRate: 3.5,
          repeat: -1,
        });
      }
    }
  }

  createFireflies() {
    const rnd = Phaser.Math.RND;
    const palette = {
      center: [0xd8ff7a, 0xfff2a0, 0x9dffea],
      north: [0x7fd6ff, 0xc2f0ff, 0xffd07a],
      west: [0xc97dff, 0x8ef2d8, 0xe8b8ff],
      east: [0x7ff5dc, 0xfff0a6, 0x9fd8ff],
      south: [0x9dff7a, 0xd8ff7a, 0xffe494],
      dungeon: [0xc97dff, 0x62f2ff, 0xff8a5c],
    }[this.zoneId] || [0xd8ff7a];

    const fireflyCount = IS_MOBILE ? 16 : 42;
    for (let i = 0; i < fireflyCount; i++) {
      const x = rnd.between(80, WORLD_W - 80), y = rnd.between(180, WORLD_H - 80);
      const tint = rnd.pick(palette);
      const f = this.add.image(x, y, 'dot').setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(UI_DEPTH - 25);
      const halo = this.add.image(x, y, 'glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(0.24).setAlpha(0).setDepth(UI_DEPTH - 26);
      const dur = rnd.between(2400, 4800);
      this.tweens.add({ targets: [f, halo], x: x + rnd.between(-90, 90), y: y + rnd.between(-60, 60), duration: dur * 2, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: f, alpha: 0.95, duration: dur / 2, yoyo: true, repeat: -1, delay: rnd.between(0, 3000), ease: 'Sine.inOut' });
      this.tweens.add({ targets: halo, alpha: 0.35, duration: dur / 2, yoyo: true, repeat: -1, delay: rnd.between(0, 3000), ease: 'Sine.inOut' });
    }
  }

  // ---------- Ekim Tarlaları (6 Adet, Gerçek Zamanlı) ----------
  createFarmPlots() {
    this.farmSprites = CENTER_FARM_SPOTS.map((spot) => {
      const img = this.add.image(spot.x, spot.y, 'f_empty').setOrigin(0.5, 0.5).setDepth(-4200);
      img.setScale(94 / img.width);
      const glow = this.add.image(spot.x, spot.y - 6, 'glow').setTint(0xffdf78)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(1.15).setAlpha(0).setDepth(-4199);
      const label = this.add.text(spot.x, spot.y - 46, 'Boş Tarla', {
        fontFamily: FONT, fontSize: '13px', color: '#e6d8b5', backgroundColor: '#120e0ad0',
        padding: { x: 5, y: 2 }, resolution: 2,
      }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 14);
      return { id: spot.id, x: spot.x, y: spot.y, img, glow, label };
    });
  }

  syncFarmPlots(game) {
    this.lastFarmPlots = game.farmPlots;
    if (!this.farmSprites?.length) return;
    const now = Date.now();
    for (const fs of this.farmSprites) {
      const plot = game.farmPlots[fs.id];
      if (!plot || !plot.seedId) {
        fs.img.setTexture('f_empty');
        fs.glow.setAlpha(0);
        fs.label.setText('Boş Tarla').setColor('#d8cab0');
        continue;
      }
      const seed = SEEDS[plot.seedId];
      const total = Math.max(1, seed.growMs);
      const rem = Math.max(0, plot.readyAt - now);
      const prog = 1 - rem / total;
      if (rem <= 0) {
        fs.img.setTexture(seed.readyTexture);
        fs.glow.setAlpha(0.52);
        fs.label.setText('★ HASAT HAZIR!').setColor('#c8ff9e');
      } else {
        fs.img.setTexture(prog < 0.45 ? 'f_stage1_seedlings' : 'f_stage2_leafy');
        fs.glow.setAlpha(0.14);
        const secs = Math.ceil(rem / 1000);
        const mm = String(Math.floor(secs / 60)).padStart(2, '0');
        const ss = String(secs % 60).padStart(2, '0');
        fs.label.setText(`⏳ ${mm}:${ss}`).setColor('#ffe29c');
      }
    }
  }

  // ---------- Kilitli Bölge Engelleri (Fiziksel Kapılar) ----------
  createObstacles(game) {
    for (const [dir, spot] of Object.entries(CENTER_OBSTACLE_SPOTS)) {
      if (game.unlockedZones?.[dir]) continue;
      const lock = ZONE_LOCKS[dir];
      const img = this.add.image(spot.x, spot.y, lock.texture).setOrigin(0.5, 0.72).setDepth(spot.y);
      img.setScale(220 / img.width);
      const isVert = dir === 'north' || dir === 'south';
      const solid = this.addSolid(spot.x, spot.y, isVert ? 260 : 120, isVert ? 115 : 260);
      const label = this.add.text(spot.x, spot.y - 95, `🔒 ${lock.name}\n(Açmak için E)`, {
        fontFamily: FONT, fontSize: '14px', color: '#ffb8a0', backgroundColor: '#1a0c0ad9',
        padding: { x: 8, y: 3 }, align: 'center', resolution: 2,
      }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 10);
      this.obstacles[dir] = { dir, lock, spot, img, solid, label };
    }
  }

  removeObstacle(dir) {
    const ob = this.obstacles?.[dir];
    if (!ob) return;
    const { x, y } = ob.spot;
    ob.img.destroy();
    ob.solid.destroy();
    ob.label.destroy();
    delete this.obstacles[dir];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dot = this.add.image(x, y - 20, 'dot').setTint(0xffd36b).setBlendMode(Phaser.BlendModes.ADD).setScale(2.5).setDepth(UI_DEPTH - 4);
      this.tweens.add({ targets: dot, x: x + Math.cos(ang) * 90, y: y - 20 + Math.sin(ang) * 70, alpha: 0, duration: 750, onComplete: () => dot.destroy() });
    }
  }

  // ---------- Zaman Ayarlı Gizli Etkinlik ----------
  syncTimedEvent(game) {
    const ev = game.activeEvent;
    this.lastEventId = ev?.id || null;
    if (this.eventSprite) {
      this.eventSprite.img.destroy();
      this.eventSprite.glow.destroy();
      this.eventSprite.label.destroy();
      this.eventSprite = null;
    }
    if (!ev || ev.zoneId !== this.zoneId) return;
    const def = TIMED_EVENT_TYPES[ev.type];
    const img = this.add.image(ev.x, ev.y, def.texture).setOrigin(0.5, 0.9).setDepth(ev.y);
    img.setScale(92 / img.height);
    const glow = this.add.image(ev.x, ev.y - 36, 'glow').setTint(def.glow)
      .setBlendMode(Phaser.BlendModes.ADD).setScale(2.1).setAlpha(0.55).setDepth(ev.y - 1);
    this.tweens.add({ targets: glow, alpha: 0.9, scale: 2.6, duration: 850, yoyo: true, repeat: -1 });
    const label = this.add.text(ev.x, ev.y - 104, `✨ ${def.name}`, {
      fontFamily: FONT, fontSize: '14px', color: '#fff2b0', backgroundColor: '#1a0e1fd9',
      padding: { x: 8, y: 3 }, resolution: 2,
    }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 10);
    this.eventSprite = { ev, def, img, glow, label };
  }

  // ---------- Gece Baskını & Çalışma / Atmosfer Parçacıkları ----------
  handleStartRaid(level) {
    if (this.zoneId !== 'center') {
      this.transitionToZone('center', null, level);
      return;
    }
    if (this.raidActive) return;
    this.raidActive = true;
    this.raidHearthHits = 0;
    if (this.nightOverlay) this.tweens.add({ targets: this.nightOverlay, alpha: 0.36, duration: 700, ease: 'Sine.out' });
    toast(`🌙 Gece Baskını (Sv.${level}) başladı! Sönen Ocak'ı koru!`, './assets/04_icons/sacred_flame.png');
    const types = ['wisp', 'slime', 'skeleton'];
    const count = 3 + Math.min(7, level);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const rx = CX + Math.cos(ang) * 740;
      const ry = CY + Math.sin(ang) * 580;
      const e = this.createEnemy({ type: types[i % types.length], x: rx, y: ry });
      e.isRaider = true;
      e.hp = Math.round(e.hp * (1 + (level - 1) * 0.2));
      e.maxHp = e.hp;
      this.enemies.push(e);
    }
    this.emitCombatState(this.time.now);
  }

  updateAmbientParticles(time) {
    if (time - this.lastAmbientAt < (IS_MOBILE ? 1250 : 450)) return;
    this.lastAmbientAt = time;
    const game = getGame();
    const cam = this.cameras.main;
    const view = cam.worldView;
    const inView = (x, y) => x >= view.x - 120 && x <= view.right + 120 && y >= view.y - 120 && y <= view.bottom + 120;

    // 1) Ocak, kamp ateşi, mangal ve demirci ocağından yükselen kor kıvılcımları (sadece kamera içindekiler)
    for (const src of this.emberSources) {
      if (!inView(src.x, src.y) || Math.random() > (IS_MOBILE ? 0.45 : 0.65)) continue;
      const ember = this.add.image(src.x + Phaser.Math.Between(-14, 14), src.y, 'dot')
        .setTint(Phaser.Math.RND.pick([0xffb347, 0xff6b2b, 0xfff0a0]))
        .setBlendMode(Phaser.BlendModes.ADD).setScale(1.6).setDepth(UI_DEPTH - 16);
      this.tweens.add({
        targets: ember,
        x: ember.x + Phaser.Math.Between(-24, 24),
        y: ember.y - Phaser.Math.Between(42, 85),
        alpha: 0,
        scale: 0.4,
        duration: 1100,
        onComplete: () => ember.destroy(),
      });
    }

    // 2) Demirci örs kıvılcımları
    for (const v of this.villagers) {
      if (v.id === 'blacksmith' && Math.random() < 0.55) {
        for (let i = 0; i < 3; i++) {
          const sp = this.add.image(v.img.x + 28, v.img.y - 30, 'dot').setTint(0xffc95c)
            .setBlendMode(Phaser.BlendModes.ADD).setScale(1.7).setDepth(v.img.y + 5);
          this.tweens.add({
            targets: sp,
            x: sp.x + Phaser.Math.Between(-26, 36),
            y: sp.y - Phaser.Math.Between(18, 42),
            alpha: 0,
            duration: 480,
            onComplete: () => sp.destroy(),
          });
        }
      }
    }

    // 3) Çırak Büyücü rün halkaları & Taş Golem taş/toz parçacıkları
    for (const h of this.helperNpcs) {
      if (h.kind === 'apprentice' && Math.random() < 0.45) {
        const ring = this.add.image(h.sprite.x, h.sprite.y - 26, 'glow')
          .setTint(0xc97dff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.35).setAlpha(0.6).setDepth(h.sprite.y + 1);
        this.tweens.add({ targets: ring, scale: 1.05, alpha: 0, duration: 700, onComplete: () => ring.destroy() });
      } else if (h.kind === 'golem' && Math.random() < 0.5) {
        const dust = this.add.image(h.sprite.x + Phaser.Math.Between(-16, 16), h.sprite.y - 10, 'dot')
          .setTint(0x9aa6b2).setScale(1.8).setAlpha(0.75).setDepth(h.sprite.y + 1);
        this.tweens.add({ targets: dust, y: dust.y - 22, alpha: 0, duration: 600, onComplete: () => dust.destroy() });
      }
    }

    // 4) Orman rüzgâr yaprakları (Merkez & Güney)
    if ((this.zoneId === 'center' || this.zoneId === 'south') && Math.random() < 0.55) {
      const cam = this.cameras.main;
      const lx = cam.scrollX + Phaser.Math.Between(0, cam.width);
      const ly = cam.scrollY + Phaser.Math.Between(0, cam.height * 0.6);
      const leaf = this.add.image(lx, ly, 'dot').setTint(Phaser.Math.RND.pick([0x6fa84b, 0x99b856, 0xc7a24a]))
        .setScale(1.8).setAlpha(0.7).setDepth(UI_DEPTH - 22);
      this.tweens.add({
        targets: leaf,
        x: lx + Phaser.Math.Between(60, 140),
        y: ly + Phaser.Math.Between(50, 110),
        alpha: 0,
        duration: 2400,
        onComplete: () => leaf.destroy(),
      });
    }

    // 5) Final Yol Aurası (Işık Yolu altın ışınları / Gölge Yolu mor rün kıvılcımları)
    if (this.zoneId === 'center' && game.story?.finaleSeen && this.buildings.fading_hearth) {
      const hx = this.buildings.fading_hearth.spot.x;
      const hy = this.buildings.fading_hearth.spot.y - 55;
      const isLight = game.story.path !== 'shadow';
      const mote = this.add.image(hx + Phaser.Math.Between(-110, 110), hy + Phaser.Math.Between(-40, 40), 'glow')
        .setTint(isLight ? 0xffdf78 : 0xb78cff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.32).setAlpha(0.65).setDepth(UI_DEPTH - 18);
      this.tweens.add({ targets: mote, y: mote.y - 75, alpha: 0, scale: 0.6, duration: 1500, onComplete: () => mote.destroy() });
    }
  }

  // ---------- Yakın Dövüş Saldırısı (Savurma Yayı) ----------
  performMelee() {
    if (isInputBlocked() || this.transitioning) return;
    const now = this.time.now;
    if (now < this.meleeCdUntil) return;
    this.meleeCdUntil = now + 360;

    const { damage, range, arcColor } = getMeleeStats(getGame());
    sound.playSlash();
    const px = this.player.x, py = this.player.y - 26;
    const baseAngle =
      this.facing === 'right' ? 0 : this.facing === 'down' ? Math.PI / 2 : this.facing === 'left' ? Math.PI : -Math.PI / 2;

    // Görsel savurma/darbe yayı (slash arc)
    const g = this.add.graphics().setDepth(UI_DEPTH - 5);
    g.lineStyle(9, arcColor, 0.92);
    g.beginPath();
    g.arc(px, py, range * 0.72, baseAngle - 0.95, baseAngle + 0.95, false);
    g.strokePath();
    g.lineStyle(4, 0xffffff, 0.85);
    g.beginPath();
    g.arc(px, py, range * 0.78, baseAngle - 0.75, baseAngle + 0.75, false);
    g.strokePath();
    this.tweens.add({
      targets: g,
      alpha: 0,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 180,
      ease: 'Quad.out',
      onComplete: () => g.destroy(),
    });

    // Yakındaki yaratıklara hasar ver
    const fx = Math.cos(baseAngle), fy = Math.sin(baseAngle);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = e.x - px, dy = (e.y - e.def.sizeH * 0.35) - py;
      const dist = Math.hypot(dx, dy);
      const hitRad = range + (e.def.isBoss ? 52 : 24);
      if (dist > hitRad) continue;
      const dot = (dx * fx + dy * fy) / (dist || 1);
      if (dot > -0.15 || dist < 56) {
        this.damageEnemy(e, damage, dx || fx, dy || fy);
      }
    }
  }

  // ---------- Binalar ----------
  createBuilding(key, spot) {
    const def = BUILDINGS[key];
    const img = this.add.image(spot.x, spot.y, def.texture).setOrigin(0.5, 0.9).setDepth(spot.y);
    const targetW = key === 'fading_hearth' ? 250 : key === 'mage_academy' ? 195 : 225;
    const baseScale = targetW / img.width;
    img.setScale(baseScale);
    const solidW = key === 'fading_hearth' ? 120 : img.displayWidth * 0.6;
    const solidH = key === 'fading_hearth' ? 60 : 54;
    this.addSolid(spot.x, spot.y - solidH / 2 - 10, solidW, solidH);

    const label = this.add.text(spot.x, spot.y - img.displayHeight * 0.92, '', {
      fontFamily: FONT, fontSize: '15px', color: '#ffe7b0', backgroundColor: '#140f0bd9',
      padding: { x: 7, y: 3 }, align: 'center', resolution: 2,
    }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 10);

    let light = null;
    if (key === 'fading_hearth') {
      light = this.add.image(spot.x, spot.y - 70, 'glow').setTint(0xff9a3c).setBlendMode(Phaser.BlendModes.ADD).setDepth(UI_DEPTH - 21);
    }
    const ghostTween = this.tweens.add({ targets: img, alpha: { from: 0.45, to: 0.85 }, duration: 700, yoyo: true, repeat: -1, paused: true });
    this.buildings[key] = { img, label, light, baseScale, spot, ghostTween, def };
  }

  syncBuildings(game) {
    this.lastBuildings = game.buildings;
    this.lastConstruction = game.construction;
    for (const [key, b] of Object.entries(this.buildings)) {
      const lvl = game.buildings[key] || 0;
      const building = game.construction?.key === key;
      const s = b.baseScale * (1 + Math.min(0.24, Math.max(0, lvl - 1) * 0.04));
      b.img.setScale(s);
      if (building) {
        if (b.def.tint) b.img.setTint(b.def.tint); else b.img.clearTint();
        if (b.ghostTween.isPaused()) b.ghostTween.resume();
      } else {
        b.ghostTween.pause();
        if (lvl <= 0) {
          b.img.setAlpha(0.35).setTint(0x5a6a80);
        } else {
          b.img.setAlpha(1);
          if (b.def.tint) b.img.setTint(b.def.tint); else b.img.clearTint();
        }
      }
      b.label.setY(b.spot.y - b.img.displayHeight * 0.92);
      this.updateBuildingLabel(key, game);
      if (b.light) {
        b.lightBase = 1.6 + lvl * 0.55;
        b.light.setScale(b.lightBase);
      }
    }
  }

  updateBuildingLabel(key, game) {
    const b = this.buildings[key];
    if (!b) return;
    const lvl = game.buildings[key] || 0;
    let text;
    if (game.construction?.key === key) {
      const left = Math.max(0, Math.ceil((game.construction.endsAt - Date.now()) / 1000));
      text = `${b.def.name}\n⚒ Sv.${game.construction.targetLevel} inşa ediliyor… ${left}s`;
    } else if (lvl <= 0) {
      text = `${b.def.name}\n(Arsa · inşa edilmedi)`;
    } else {
      text = `${b.def.name} · Sv.${lvl}`;
    }
    if (b.label.text !== text) b.label.setText(text);
  }

  // ---------- Yardımcı NPC'ler (Çırak Büyücüler & Taş Golemler — 4 yönlü animasyonlu) ----------
  syncHelpers(game) {
    this.lastHelpers = game.helpers;
    for (const h of this.helperNpcs) {
      h.sprite.destroy();
      h.shadow.destroy();
      h.glow.destroy();
      h.label.destroy();
    }
    this.helperNpcs = [];

    // 1) Bu bölgedeki binalara atanmış Çırak Büyücüler
    for (const [key, b] of Object.entries(this.buildings)) {
      const count = Math.min(3, game.helpers?.buildingAssign?.[key] || 0);
      for (let i = 0; i < count; i++) {
        const hx = b.spot.x + (i - 1) * 40;
        const hy = b.spot.y + 46 + (i % 2) * 18;
        this.spawnHelperNpc({ kind: 'apprentice', x: hx, y: hy, radius: 95, targetH: 74, speed: 50, title: 'Çırak Büyücü' });
      }
    }

    // 2) Bu dış bölgeye atanmış Taş Golemler
    const golemCount = Math.min(4, game.helpers?.zoneAssign?.[this.zoneId] || 0);
    for (let i = 0; i < golemCount; i++) {
      const itemA = this.items[(i * 3) % Math.max(1, this.items.length)];
      const hx = itemA ? itemA.x : CX - 180 + i * 110;
      const hy = itemA ? itemA.y + 24 : ROAD_Y - 120 + i * 60;
      this.spawnHelperNpc({ kind: 'golem', x: hx, y: hy, radius: 145, targetH: 90, speed: 40, title: 'Taş Golem' });
    }
  }

  spawnHelperNpc({ kind, x, y, radius, targetH, speed, title }) {
    const sprite = this.add.sprite(x, y, `npc_${kind}_down_01`).setOrigin(0.5, 0.93).setDepth(y);
    sprite.setScale(targetH / sprite.height);
    const shadow = this.add.ellipse(x, y - 3, kind === 'golem' ? 46 : 34, 12, 0x000000, 0.35).setDepth(y - 2);
    const glow = this.add.image(x, y - 26, 'glow').setTint(kind === 'apprentice' ? 0xb794ff : 0x7fd6ff)
      .setBlendMode(Phaser.BlendModes.ADD).setScale(0.65).setAlpha(0.28);
    const label = this.add.text(x, y - targetH - 8, title, {
      fontFamily: FONT, fontSize: '12px', color: kind === 'apprentice' ? '#e1ccff' : '#d6e4ef',
      backgroundColor: '#0e0b08c8', padding: { x: 5, y: 2 }, resolution: 2,
    }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 12);
    this.helperNpcs.push({
      kind,
      npcType: kind,
      sprite,
      shadow,
      glow,
      label,
      targetH,
      x,
      y,
      homeX: x,
      homeY: y,
      tx: x,
      ty: y,
      radius,
      speed,
      facing: 'down',
      state: 'idle',
      wait: 0.6 + Math.random() * 2,
    });
  }

  dirFromVec(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'up' : 'down';
  }

  stepWanderNpc(npc, sprite, dt, faceTarget = null) {
    if (faceTarget) {
      npc.facing = this.dirFromVec(faceTarget.x - npc.x, faceTarget.y - npc.y);
      sprite.anims.stop();
      sprite.setTexture(`npc_${npc.npcType}_${npc.facing}_01`);
      return;
    }

    if (npc.state === 'idle') {
      npc.wait -= dt;
      if (npc.wait <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const dist = npc.radius * (0.35 + Math.random() * 0.65);
        npc.tx = Phaser.Math.Clamp(npc.homeX + Math.cos(ang) * dist, 120, WORLD_W - 120);
        npc.ty = Phaser.Math.Clamp(npc.homeY + Math.sin(ang) * dist * 0.72, 160, WORLD_H - 120);
        npc.state = 'walk';
      }
      return;
    }

    const dx = npc.tx - npc.x;
    const dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d < 6) {
      npc.state = 'idle';
      npc.wait = 1.8 + Math.random() * 2.4;
      sprite.anims.stop();
      sprite.setTexture(`npc_${npc.npcType}_${npc.facing}_01`);
      return;
    }

    npc.x += (dx / d) * npc.speed * dt;
    npc.y += (dy / d) * npc.speed * dt;
    npc.facing = this.dirFromVec(dx, dy);
    sprite.anims.play(`npc_${npc.npcType}_walk_${npc.facing}`, true);
  }

  updateHelpers(time, delta) {
    const dt = delta / 1000;
    const ui = getUI();

    for (const h of this.helperNpcs) {
      this.stepWanderNpc(h, h.sprite, dt, null);
      h.sprite.setPosition(h.x, h.y).setDepth(h.y);
      h.shadow.setPosition(h.x, h.y - 3).setDepth(h.y - 2);
      h.glow.setPosition(h.x, h.y - 24).setDepth(h.y - 1);
      h.label.setPosition(Math.round(h.x), Math.round(h.y - h.targetH - 8));
    }

    // Köylü NPC'ler (konuşurken durup oyuncuya döner, üstünde canlı ! / ? görev işareti gösterir)
    const g = getGame();
    for (const v of this.villagers) {
      const talking = ui.npcModal === v.id || (v.id === 'oracle' && !!ui.dialog);
      this.stepWanderNpc(v, v.img, dt, talking ? this.player : null);
      v.img.setPosition(v.x, v.y).setDepth(v.y + 10);
      v.shadow.setPosition(v.x, v.y - 3).setDepth(v.y - 2);
      v.aura?.setPosition(v.x, v.y - 24).setDepth(v.y - 1);
      let badge = '';
      if (v.id === 'blacksmith' && (g.quests?.blacksmithStep || 0) < 3) badge = ' ❗';
      else if (v.id === 'hunter' && (g.quests?.hunterStep || 0) < 2) badge = ' ❗';
      else if (v.id === 'oracle' && !g.quests?.oracleSpellDone) badge = ' ❗';
      else if (v.id === 'fisherman' && !g.seals?.water) badge = ' ❓';
      else if (v.id === 'alchemist' && !g.seals?.air) badge = ' ❓';
      const lblTxt = `${v.def.name}${badge}\n(${v.def.title})`;
      if (v.label.text !== lblTxt) v.label.setText(lblTxt);
      v.label.setPosition(Math.round(v.x), Math.round(v.y - v.targetH - 8));
    }
  }

  // ---------- Bina İnşa / Yükseltme Parıltı Efekti ----------
  playBuildingEffect({ key, level, started }) {
    const b = this.buildings[key];
    if (!b || !b.img?.scene) return;
    const x = b.spot.x, y = b.spot.y - 55;
    const color = started ? 0xffc86b : 0x9dff7a;

    // Genişleyen parıltı halkası
    const ring = this.add.image(x, y, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.6).setAlpha(0.9).setDepth(UI_DEPTH - 5);
    this.tweens.add({
      targets: ring, scale: 3.6, alpha: 0, duration: 750, ease: 'Cubic.out',
      onComplete: () => ring.destroy(),
    });

    // Kıvılcım parçacıkları
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.25;
      const rad = 55 + Math.random() * 65;
      const dot = this.add.image(x, y, 'dot').setTint(i % 2 === 0 ? color : 0xffffff)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(2.2).setDepth(UI_DEPTH - 4);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * rad,
        y: y + Math.sin(ang) * rad - 35,
        alpha: 0,
        scale: 0.4,
        duration: 700 + Math.random() * 350,
        ease: 'Quad.out',
        onComplete: () => dot.destroy(),
      });
    }

    // Yüzen bina yazısı
    const ft = this.add.text(x, y - 50, started ? `⚒ Sv.${level} inşa başladı!` : `★ Sv.${level} tamamlandı!`, {
      fontFamily: FONT, fontSize: '18px', color: started ? '#ffe29c' : '#c8ff9e',
      stroke: '#0b0f08', strokeThickness: 4, resolution: 2,
    }).setOrigin(0.5).setDepth(UI_DEPTH);
    this.tweens.add({ targets: ft, y: ft.y - 48, alpha: 0, duration: 1500, ease: 'Quad.out', onComplete: () => ft.destroy() });
  }

  // ---------- Toplanabilirler ----------
  createItem(it) {
    const def = COLLECTIBLES[it.type];
    const tex = Phaser.Math.RND.pick(def.textures);
    const img = this.add.image(it.x, it.y, tex).setOrigin(0.5, 0.9).setDepth(it.y);
    const size = it.type === 'log' ? { w: 112 } : it.type.includes('ore') ? { w: 96 } : { h: it.type === 'herb' ? 46 : 52 };
    const scale = size.w ? size.w / img.width : size.h / img.height;
    img.setScale(scale);
    const glow = this.add.image(it.x, it.y - img.displayHeight * 0.45, 'glow').setTint(def.glow)
      .setBlendMode(Phaser.BlendModes.ADD).setScale(it.type === 'log' || it.type.includes('ore') ? 1.45 : 1).setAlpha(0.35).setDepth(it.y - 1);
    const pulse = this.tweens.add({ targets: glow, alpha: 0.72, scale: glow.scale * 1.25, duration: 900 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const sparkle = this.add.image(it.x, it.y - 20, 'dot').setTint(def.glow).setBlendMode(Phaser.BlendModes.ADD).setDepth(it.y + 1);
    this.tweens.add({ targets: sparkle, y: it.y - img.displayHeight - 14, alpha: { from: 1, to: 0 }, duration: 1600, repeat: -1, delay: Math.random() * 1600 });
    return { ...it, def, img, glow, pulse, sparkle, scale, active: true };
  }

  collectItem(item) {
    item.active = false;
    const gained = collect(item.def.gives);
    this.tweens.add({ targets: item.img, y: item.y - 26, alpha: 0, scale: item.scale * 1.2, duration: 320, ease: 'Quad.out' });
    item.glow.setVisible(false);
    item.sparkle.setVisible(false);
    const text = Object.entries(gained).map(([k, v]) => `+${v} ${RESOURCES[k].name}`).join('  ');
    const ft = this.add.text(item.x, item.y - 50, text, {
      fontFamily: FONT, fontSize: '16px', color: '#d9ffb0', stroke: '#0b0f08', strokeThickness: 4, resolution: 2,
    }).setOrigin(0.5).setDepth(UI_DEPTH);
    this.tweens.add({ targets: ft, y: ft.y - 42, alpha: 0, duration: 1300, ease: 'Quad.out', onComplete: () => ft.destroy() });
    this.cameras.main.shake(70, 0.0018);

    this.time.delayedCall(Phaser.Math.Between(RESPAWN_MIN_MS, RESPAWN_MAX_MS), () => this.respawnItem(item));
  }

  respawnItem(item) {
    if (!item.img?.scene) return;
    item.img.setTexture(Phaser.Math.RND.pick(item.def.textures));
    item.img.setPosition(item.x, item.y).setScale(item.scale * 0.2).setAlpha(0);
    this.tweens.add({ targets: item.img, alpha: 1, scale: item.scale, duration: 600, ease: 'Back.out' });
    item.glow.setVisible(true);
    item.sparkle.setVisible(true);
    item.active = true;
  }

  // ---------- 5 Farklı Animasyonlu Düşman, Sandıklar & 4 Element Savaş Sistemi ----------
  createEnemy(spec) {
    const def = DUNGEON_ENEMIES[spec.type];
    const k = def.animKey || 'wisp';
    const sprite = this.add.sprite(spec.x, spec.y, `en_${k}_walk_01`).setOrigin(0.5, 0.9).setDepth(spec.y);
    const scale = def.sizeH / sprite.height;
    sprite.setScale(scale);
    sprite.anims.play(`en_${k}_walk`, true);
    const shadow = this.add.ellipse(spec.x, spec.y - 4, def.isBoss ? 96 : 44, def.isBoss ? 24 : 13, 0x000000, 0.4).setDepth(spec.y - 2);
    const barW = def.isBoss ? 120 : 58;
    const hpBg = this.add.rectangle(spec.x, spec.y - def.sizeH - 12, barW, 7, 0x160b0e, 0.9).setDepth(UI_DEPTH - 12);
    const hpFill = this.add.rectangle(spec.x - barW / 2, spec.y - def.sizeH - 12, barW, 5, def.isBoss ? 0xff4d6d : 0xe85555).setOrigin(0, 0.5).setDepth(UI_DEPTH - 11);
    const nameTxt = this.add.text(spec.x, spec.y - def.sizeH - 20, def.name, {
      fontFamily: FONT, fontSize: def.isBoss ? '15px' : '12px', color: def.isBoss ? '#ff9eb0' : '#f3d5d5',
      backgroundColor: '#12090bc0', padding: { x: 5, y: 1 }, resolution: 2,
    }).setOrigin(0.5, 1).setDepth(UI_DEPTH - 11);
    return {
      type: spec.type, def, animKey: k, sprite, shadow, hpBg, hpFill, nameTxt, barW,
      x: spec.x, y: spec.y, homeX: spec.x, homeY: spec.y,
      hp: def.hp, maxHp: def.hp, alive: true,
      orbitAngle: Math.random() * 6,
      attackCdUntil: 0,
      attackAnimUntil: 0,
      aoeCdUntil: 0,
      summonStage: 0, // Boss her %30 can kaybedince 2 Wisp çağırır
      burnUntil: 0,
      burnDps: 0,
      lastBurnTick: 0,
      freezeUntil: 0,
      rootUntil: 0,
    };
  }

  openChest(chest) {
    if (chest.opened) return;
    chest.opened = true;
    chest.glow.setVisible(false);
    chest.img.setAlpha(0.45).setTint(0x6b6052);
    grantLoot(chest.loot, 'Hazine Sandığı açıldı!', './assets/07_npcs_and_dungeon/03_dungeon_props_loot/ancient_treasure_chest.png');
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dot = this.add.image(chest.x, chest.y - 24, 'dot').setTint(0xffd36b).setBlendMode(Phaser.BlendModes.ADD).setScale(2.2).setDepth(UI_DEPTH - 4);
      this.tweens.add({ targets: dot, x: chest.x + Math.cos(ang) * 58, y: chest.y - 38 + Math.sin(ang) * 42, alpha: 0, duration: 600, onComplete: () => dot.destroy() });
    }
  }

  playSpellHit(el, x, y, scale = 0.6) {
    const sp = this.add.sprite(x, y, `sp_${el}_hit_01`).setScale(scale).setDepth(UI_DEPTH - 4);
    sp.anims.play(`sp_${el}_hit`);
    sp.once('animationcomplete', () => sp.destroy());
  }

  castSpell(slot) {
    if (isInputBlocked() || this.transitioning) return;
    const now = this.time.now;
    const game = getGame();

    if (slot === 'heal') {
      if (this.hp >= this.maxHp) { toast('Canın zaten dolu!'); return; }
      if (!consumePotionForHeal()) { toast('Envanterinde Şifa İksiri kalmadı!'); return; }
      const healed = Math.min(this.maxHp - this.hp, 50);
      this.hp += healed;
      const ft = this.add.text(this.player.x, this.player.y - 75, `+${healed} Can`, {
        fontFamily: FONT, fontSize: '18px', color: '#9dff9a', stroke: '#081208', strokeThickness: 4, resolution: 2,
      }).setOrigin(0.5).setDepth(UI_DEPTH);
      this.tweens.add({ targets: ft, y: ft.y - 40, alpha: 0, duration: 1100, onComplete: () => ft.destroy() });
      this.emitCombatState(now);
      return;
    }

    const el = ELEMENT_KEYS[slot - 1];
    if (!el) return;
    const def = ELEMENTAL_SPELLS[el];
    if (!game.unlockedSpells?.[el]) {
      toast(`${def.name} kilitli! (${def.unlockHint})`);
      return;
    }
    if (now < (this.spellCd[el] || 0)) return;
    if (this.mana < def.mana) {
      toast(`Yetersiz Mana! (${def.mana} Mana gerekli)`);
      return;
    }

    const power = getElementSpellPower(el, game);
    this.mana -= def.mana;
    this.spellCd[el] = now + def.cdMs;

    const px = this.player.x, py = this.player.y - 28;
    const findNearest = (maxR = 540, exclude = new Set()) => {
      let best = null, bestD = maxR;
      for (const e of this.enemies) {
        if (!e.alive || exclude.has(e)) continue;
        const d = Math.hypot(e.x - px, (e.y - 30) - py);
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    };

    if (el === 'fire' || el === 'water') {
      const target = findNearest(560);
      let vx = 0, vy = 1;
      if (target) {
        const d = Math.hypot(target.x - px, (target.y - 30) - py) || 1;
        vx = (target.x - px) / d;
        vy = ((target.y - 30) - py) / d;
      } else {
        vx = this.facing === 'left' ? -1 : this.facing === 'right' ? 1 : 0;
        vy = this.facing === 'up' ? -1 : this.facing === 'down' ? 1 : 0;
      }
      const proj = this.add.sprite(px, py, `sp_${el}_proj_01`).setScale(0.45).setDepth(UI_DEPTH - 6);
      proj.anims.play(`sp_${el}_proj`, true);
      proj.setRotation(Math.atan2(vy, vx));
      const glow = this.add.image(px, py, 'glow').setTint(el === 'fire' ? 0xff7a2e : 0x62f2ff)
        .setBlendMode(Phaser.BlendModes.ADD).setScale(0.75).setAlpha(0.7).setDepth(UI_DEPTH - 7);
      sound.playFireball();
      this.projectiles.push({
        el, sprite: proj, glow, x: px, y: py,
        vx: vx * (el === 'fire' ? 490 : 450), vy: vy * (el === 'fire' ? 490 : 450),
        life: 1.4, damage: power.damage, burnDps: power.burnDps,
      });
    } else if (el === 'earth') {
      // Toprak Dikeni: Yakındaki düşmanların altından kaya dikenleri + 2 sn Sabitleme + Taş Zırh
      this.armorUntil = now + def.armorMs;
      sound.playBuild();
      let hitAny = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - px, e.y - py) < 260) {
          hitAny = true;
          this.playSpellHit('earth', e.x, e.y - 24, 0.72);
          e.rootUntil = now + def.rootMs;
          this.damageEnemy(e, power.damage, e.x - px, e.y - py, false, '🪨 ');
        }
      }
      if (!hitAny) {
        const fx = this.facing === 'left' ? -80 : this.facing === 'right' ? 80 : 0;
        const fy = this.facing === 'up' ? -80 : this.facing === 'down' ? 80 : 0;
        this.playSpellHit('earth', px + fx, py + fy, 0.72);
      }
      this.cameras.main.shake(120, 0.004);
    } else if (el === 'air') {
      // Fırtına Yıldırımı: En yakın düşmana yıldırım + yakındaki 2 düşmana Zincirleme Şok
      const primary = findNearest(520);
      sound.playFireball();
      if (!primary) {
        const fx = this.facing === 'left' ? -100 : this.facing === 'right' ? 100 : 0;
        const fy = this.facing === 'up' ? -100 : this.facing === 'down' ? 100 : 0;
        this.playSpellHit('air', px + fx, py + fy, 0.78);
      } else {
        const hitSet = new Set([primary]);
        const chain = [primary];
        let prev = primary;
        for (let c = 0; c < def.chains; c++) {
          let next = null, bd = 290;
          for (const e of this.enemies) {
            if (!e.alive || hitSet.has(e)) continue;
            const d = Math.hypot(e.x - prev.x, e.y - prev.y);
            if (d < bd) { bd = d; next = e; }
          }
          if (!next) break;
          hitSet.add(next);
          chain.push(next);
          prev = next;
        }
        const g = this.add.graphics().setDepth(UI_DEPTH - 5);
        g.lineStyle(4, 0xc97dff, 0.95);
        for (let i = 0; i < chain.length; i++) {
          const t = chain[i];
          this.playSpellHit('air', t.x, t.y - 36, i === 0 ? 0.85 : 0.65);
          this.damageEnemy(t, Math.round(power.damage * (i === 0 ? 1 : 0.72)), t.x - px, t.y - py, false, '⚡ ');
          if (i > 0) {
            g.lineBetween(chain[i - 1].x, chain[i - 1].y - 32, t.x, t.y - 32);
          }
        }
        this.tweens.add({ targets: g, alpha: 0, duration: 280, onComplete: () => g.destroy() });
      }
    }
    this.emitCombatState(now);
  }

  triggerBossAoE(boss) {
    const tx = this.player.x, ty = this.player.y;
    const rad = 125;
    const ring = this.add.circle(tx, ty, rad, 0xff3b5c, 0.16).setStrokeStyle(3, 0xff5c77, 0.9).setDepth(-3000);
    this.tweens.add({ targets: ring, alpha: 0.55, scale: 1.06, duration: 280, yoyo: true, repeat: 4 });
    boss.sprite.anims.play('en_boss_attack', true);
    boss.attackAnimUntil = this.time.now + 550;

    this.time.delayedCall(1500, () => {
      if (!ring.scene) return;
      ring.destroy();
      if (!boss.alive) return;
      this.playSpellHit('fire', tx, ty - 18, 1.05);
      this.playSpellHit('earth', tx, ty - 10, 0.95);
      this.cameras.main.shake(220, 0.007);
      if (Math.hypot(this.player.x - tx, this.player.y - ty) <= rad + 16) {
        this.damagePlayer(36, this.time.now);
      }
    });
  }

  updateCombat(time, delta) {
    const dt = delta / 1000;
    const p = this.player;

    // Mana yenilenmesi (+4 / saniye)
    if (this.mana < this.maxMana) {
      this.mana = Math.min(this.maxMana, this.mana + 4 * dt);
    }

    // Taş Zırh aurası
    if (time < this.armorUntil) {
      this.shieldAura.setPosition(p.x, p.y - 34).setAlpha(0.45 + Math.sin(time * 0.015) * 0.15).setDepth(p.y + 1);
    } else {
      this.shieldAura.setAlpha(0);
    }

    // Oyuncu mermileri (Ateş / Su / Kule)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.sprite.setPosition(pr.x, pr.y);
      pr.glow.setPosition(pr.x, pr.y);

      let hit = null;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const r = e.def.isBoss ? 76 : 44;
        if (Math.hypot(e.x - pr.x, (e.y - e.def.sizeH * 0.45) - pr.y) < r) {
          hit = e;
          break;
        }
      }
      if (hit || pr.life <= 0) {
        if (hit) {
          if (pr.el) this.playSpellHit(pr.el, pr.x, pr.y, 0.65);
          if (pr.el === 'fire') {
            hit.burnUntil = time + 3000;
            hit.burnDps = pr.burnDps || 8;
          } else if (pr.el === 'water') {
            hit.freezeUntil = time + 3000;
          }
          this.damageEnemy(hit, pr.damage, pr.vx, pr.vy);
        }
        pr.sprite.destroy();
        pr.glow.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // Düşman mermileri (Tarikatçı mor karanlık küresi)
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.sprite.setPosition(ep.x, ep.y);
      ep.glow.setPosition(ep.x, ep.y);
      const hitPlayer = Math.hypot(p.x - ep.x, (p.y - 28) - ep.y) < 34;
      if (hitPlayer || ep.life <= 0) {
        if (hitPlayer && time > this.invulnUntil) this.damagePlayer(ep.damage, time);
        ep.sprite.destroy();
        ep.glow.destroy();
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // Gözetleme Kulesi otomatik savunma atışı
    const towerLvl = getGame().buildings?.watchtower || 0;
    if (this.raidActive && towerLvl >= 1 && this.buildings.watchtower && time - this.lastTowerShotAt > 1250) {
      const tx = this.buildings.watchtower.spot.x, ty = this.buildings.watchtower.spot.y - 75;
      let nearest = null, bestD = 620;
      for (const e of this.enemies) {
        if (!e.alive || !e.isRaider) continue;
        const d = Math.hypot(e.x - tx, e.y - ty);
        if (d < bestD) { bestD = d; nearest = e; }
      }
      if (nearest) {
        this.lastTowerShotAt = time;
        const d = Math.hypot(nearest.x - tx, (nearest.y - 30) - ty) || 1;
        const proj = this.add.sprite(tx, ty, 'sp_water_proj_01').setScale(0.32).setDepth(UI_DEPTH - 6);
        proj.anims.play('sp_water_proj', true);
        const glow = this.add.image(tx, ty, 'glow').setTint(0x62f2ff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setAlpha(0.75).setDepth(UI_DEPTH - 7);
        this.projectiles.push({ el: 'water', sprite: proj, glow, x: tx, y: ty, vx: ((nearest.x - tx) / d) * 480, vy: (((nearest.y - 30) - ty) / d) * 480, life: 1.4, damage: 20 + towerLvl * 6 });
      }
    }

    // 5 Farklı Düşman Yapay Zekâsı
    const barricadeSlow = this.raidActive && (getGame().buildings?.wooden_barricade || 0) >= 1 ? 0.68 : 1;
    let aliveRaiders = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.isRaider) aliveRaiders++;

      // Yanma (Burn DoT) kontrolü
      if (time < e.burnUntil && time - e.lastBurnTick > 950) {
        e.lastBurnTick = time;
        this.damageEnemy(e, e.burnDps, 0, 0, true, '🔥 ');
        if (!e.alive) continue;
      }

      const frozen = time < e.freezeUntil;
      const rooted = time < e.rootUntil;
      const statusMult = rooted ? 0 : frozen ? 0.4 : 1;
      if (frozen) e.sprite.setTint(0x88e6ff);
      else if (time < e.burnUntil) e.sprite.setTint(0xff9b6b);
      else if (rooted) e.sprite.setTint(0xb5d68a);
      else if (e.sprite.tintTopLeft !== 0xffffff && !e.flashing) e.sprite.clearTint();

      const targetX = e.isRaider && Math.hypot(p.x - e.x, p.y - e.y) > 220 ? CX : p.x;
      const targetY = e.isRaider && Math.hypot(p.x - e.x, p.y - e.y) > 220 ? CY + 40 : p.y;
      const dx = targetX - e.x, dy = targetY - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const contact = e.def.isBoss ? 92 : 52;
      const spd = e.def.speed * barricadeSlow * statusMult;

      if ((e.isRaider || dist < e.def.aggro) && !isInputBlocked() && !this.transitioning) {
        if (e.def.ai === 'cultist' && !e.isRaider) {
          // Uzaktan mor mermi atar, oyuncu çok yaklaşırsa geri çekilir
          if (dist < 175) {
            e.x -= (dx / dist) * spd * dt;
            e.y -= (dy / dist) * spd * dt;
          } else if (dist > 310) {
            e.x += (dx / dist) * spd * dt;
            e.y += (dy / dist) * spd * dt;
          }
          if (time > e.attackCdUntil && dist < 420) {
            e.attackCdUntil = time + 2100;
            e.attackAnimUntil = time + 450;
            e.sprite.anims.play('en_cultist_attack', true);
            const orb = this.add.image(e.x, e.y - 36, 'dot').setTint(0xd06bff).setScale(4.5).setDepth(UI_DEPTH - 6);
            const og = this.add.image(e.x, e.y - 36, 'glow').setTint(0xb84dff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.65).setAlpha(0.8).setDepth(UI_DEPTH - 7);
            this.enemyProjectiles.push({ sprite: orb, glow: og, x: e.x, y: e.y - 36, vx: (dx / dist) * 290, vy: (dy / dist) * 290, life: 2.0, damage: e.def.damage });
          }
        } else if (e.def.ai === 'wisp' && !e.isRaider) {
          // Hızlı yörünge + ani dalış
          e.orbitAngle += 2.6 * dt;
          const swoop = Math.sin(time * 0.003 + e.orbitAngle) > 0.35;
          if (swoop || dist > 180) {
            e.x += (dx / dist) * spd * (swoop ? 1.25 : 1) * dt;
            e.y += (dy / dist) * spd * (swoop ? 1.25 : 1) * dt;
          } else {
            e.x += (-dy / dist) * spd * dt;
            e.y += (dx / dist) * spd * dt;
          }
        } else {
          // Slime, Skeleton, Boss (yakın dövüş kovalamaca)
          if (dist > contact * 0.78) {
            e.x += (dx / dist) * spd * dt;
            e.y += (dy / dist) * spd * dt;
          }
          if (e.def.isBoss && time > e.aoeCdUntil && dist < 440) {
            e.aoeCdUntil = time + 5500;
            this.triggerBossAoE(e);
          }
        }

        // Yakın temas saldırısı
        const pDist = Math.hypot(p.x - e.x, p.y - e.y);
        if (pDist < contact && time > e.attackCdUntil) {
          e.attackCdUntil = time + 1100;
          e.attackAnimUntil = time + 450;
          e.sprite.anims.play(`en_${e.animKey}_attack`, true);
          if (time > this.invulnUntil) {
            this.damagePlayer(e.def.damage, time, {
              slow: e.def.ai === 'slime',
              knockback: e.def.ai === 'skeleton' || e.def.isBoss ? { dx: p.x - e.x, dy: p.y - e.y } : null,
            });
          }
        } else if (e.isRaider && Math.hypot(CX - e.x, (CY + 40) - e.y) < 110) {
          e.alive = false;
          e.sprite.destroy(); e.shadow.destroy(); e.hpBg.destroy(); e.hpFill.destroy(); e.nameTxt.destroy();
          this.raidHearthHits++;
          this.cameras.main.shake(150, 0.005);
          if (this.raidHearthHits >= 5) {
            this.raidActive = false;
            if (this.nightOverlay) this.tweens.add({ targets: this.nightOverlay, alpha: 0, duration: 900, ease: 'Sine.out' });
            for (const r of this.enemies) if (r.isRaider && r.alive) { r.alive = false; r.sprite.destroy(); r.shadow.destroy(); r.hpBg.destroy(); r.hpFill.destroy(); r.nameTxt.destroy(); }
            onRaidLost();
            break;
          }
        }
      }

      if (!e.alive) continue;
      if (time > e.attackAnimUntil && e.sprite.anims.currentAnim?.key !== `en_${e.animKey}_walk`) {
        e.sprite.anims.play(`en_${e.animKey}_walk`, true);
      }
      e.sprite.setPosition(e.x, e.y).setDepth(e.y).setFlipX(dx < 0);
      e.shadow.setPosition(e.x, e.y - 4).setDepth(e.y - 2);
      e.hpBg.setPosition(e.x, e.y - e.def.sizeH - 12);
      e.hpFill.setPosition(e.x - e.barW / 2, e.y - e.def.sizeH - 12);
      e.nameTxt.setPosition(Math.round(e.x), Math.round(e.y - e.def.sizeH - 20));
    }
    if (this.raidActive && aliveRaiders === 0) {
      this.raidActive = false;
      if (this.nightOverlay) this.tweens.add({ targets: this.nightOverlay, alpha: 0, duration: 900, ease: 'Sine.out' });
      onRaidWon();
    }

    if (time - this.lastCombatEmit > 250) {
      this.lastCombatEmit = time;
      this.emitCombatState(time);
    }
  }

  damageEnemy(e, rawDmg, vx, vy, isDot = false, prefix = '') {
    const isCrit = !isDot && Math.random() < 0.2;
    const dmg = isCrit ? Math.round(rawDmg * 1.65) : rawDmg;
    e.hp = Math.max(0, e.hp - dmg);
    e.hpFill.width = (e.hp / e.maxHp) * e.barW;

    if (!isDot) {
      sound.playHit();
      this.cameras.main.shake(isCrit ? 110 : 60, isCrit ? 0.0038 : 0.002);
      // Beyaz hasar parlaması (hit flash)
      e.flashing = true;
      e.sprite.setTintFill(0xffffff);
      this.time.delayedCall(90, () => {
        e.flashing = false;
        if (e.sprite?.scene) e.sprite.clearTint();
      });
      const len = Math.hypot(vx, vy) || 1;
      const kb = e.def.isBoss ? 6 : 24;
      e.x += (vx / len) * kb;
      e.y += (vy / len) * kb;
    }

    const label = isCrit ? `KRİTİK -${dmg}` : `${prefix}-${dmg}`;
    const ft = this.add.text(e.x, e.y - e.def.sizeH * 0.7, label, {
      fontFamily: FONT,
      fontSize: isCrit ? '21px' : '17px',
      color: isCrit ? '#ffe46b' : '#ffb86b',
      stroke: '#120707',
      strokeThickness: 4,
      resolution: 2,
    }).setOrigin(0.5).setDepth(UI_DEPTH);
    this.tweens.add({ targets: ft, y: ft.y - 38, alpha: 0, duration: 800, onComplete: () => ft.destroy() });

    // Boss her %30 can kaybettiğinde 2 Wisp çağırır
    if (e.def.isBoss && e.hp > 0) {
      const hpRatio = e.hp / e.maxHp;
      if ((e.summonStage === 0 && hpRatio <= 0.7) || (e.summonStage === 1 && hpRatio <= 0.4)) {
        e.summonStage++;
        toast('☠ Boss 2 adet Gölge Ruhu çağırdı!');
        for (const ox of [-110, 110]) {
          this.enemies.push(this.createEnemy({ type: 'wisp', x: e.x + ox, y: e.y + 45 }));
        }
      }
    }

    if (e.hp <= 0) {
      e.alive = false;
      e.sprite.destroy();
      e.shadow.destroy();
      e.hpBg.destroy();
      e.hpFill.destroy();
      e.nameTxt.destroy();
      for (let i = 0; i < (e.def.isBoss ? 24 : 10); i++) {
        const ang = (i / (e.def.isBoss ? 24 : 10)) * Math.PI * 2;
        const dot = this.add.image(e.x, e.y - 35, 'dot').setTint(e.def.isBoss ? 0xffd36b : 0xc97dff)
          .setBlendMode(Phaser.BlendModes.ADD).setScale(2.5).setDepth(UI_DEPTH - 4);
        this.tweens.add({ targets: dot, x: e.x + Math.cos(ang) * 75, y: e.y - 35 + Math.sin(ang) * 55, alpha: 0, duration: 650, onComplete: () => dot.destroy() });
      }
      if (e.def.isBoss) onBossDefeated();
      if (this.zoneId === 'south' && !e.isRaider) onForestEnemyKilled();
      if (this.zoneId === 'dungeon' && !e.def.isBoss) onDungeonEnemyKilled();
      grantLoot(
        e.def.loot,
        e.def.isBoss ? `${e.def.name} yenildi! Kadim Parşömen kazandın!` : `${e.def.name} yenildi!`,
        e.def.isBoss ? './assets/07_npcs_and_dungeon/04_combat_magic_icons/ancient_scroll_relic.png' : null
      );
      this.cameras.main.shake(e.def.isBoss ? 260 : 90, e.def.isBoss ? 0.008 : 0.003);
      this.emitCombatState(this.time.now);
    }
  }

  damagePlayer(rawDmg, time, opts = {}) {
    this.invulnUntil = time + 850;
    const armored = time < this.armorUntil;
    const dmg = armored ? Math.max(1, Math.round(rawDmg * 0.4)) : rawDmg;
    this.hp = Math.max(0, this.hp - dmg);
    if (opts.slow) {
      this.slowUntil = time + 2000;
      toast('Bataklık Balçığı seni 2 sn yavaşlattı!');
    }
    if (opts.knockback) {
      const l = Math.hypot(opts.knockback.dx, opts.knockback.dy) || 1;
      this.player.x += (opts.knockback.dx / l) * 32;
      this.player.y += (opts.knockback.dy / l) * 32;
    }
    this.player.setTint(armored ? 0x8fd16a : 0xff6b6b);
    this.time.delayedCall(180, () => this.player?.scene && this.player.clearTint());
    this.cameras.main.shake(110, 0.004);

    const ft = this.add.text(this.player.x, this.player.y - 72, armored ? `🪨 -${dmg}` : `-${dmg}`, {
      fontFamily: FONT, fontSize: '17px', color: armored ? '#9dff9a' : '#ff7a6b', stroke: '#120707', strokeThickness: 4, resolution: 2,
    }).setOrigin(0.5).setDepth(UI_DEPTH);
    this.tweens.add({ targets: ft, y: ft.y - 34, alpha: 0, duration: 850, onComplete: () => ft.destroy() });

    this.emitCombatState(time);

    if (this.hp <= 0) {
      toast('Bayıldın! Kaynakların güvende, Sönen Ocak Meydanı\'nda doğuyorsun…');
      this.transitionToZone('center', null);
    }
  }

  emitCombatState(time, force = false) {
    const boss = this.enemies?.find((e) => e.def.isBoss && e.alive);
    const inDungeon = this.zoneId === 'dungeon' || this.raidActive || this.zoneId === 'south' || this.zoneId === 'west';
    const mana = Math.floor(this.mana);
    const cdF = Math.ceil(Math.max(0, (this.spellCd?.fire || 0) - time) / 100);
    const cdW = Math.ceil(Math.max(0, (this.spellCd?.water || 0) - time) / 100);
    const cdE = Math.ceil(Math.max(0, (this.spellCd?.earth || 0) - time) / 100);
    const cdA = Math.ceil(Math.max(0, (this.spellCd?.air || 0) - time) / 100);
    const sig = `${inDungeon}|${this.hp}|${mana}|${cdF}|${cdW}|${cdE}|${cdA}|${boss ? boss.hp : -1}`;
    if (!force && sig === this.lastCombatSig) return;
    this.lastCombatSig = sig;
    events.emit('combatState', {
      inDungeon,
      hp: this.hp,
      maxHp: this.maxHp,
      mana,
      maxMana: this.maxMana,
      cds: {
        fire: cdF * 100,
        water: cdW * 100,
        earth: cdE * 100,
        air: cdA * 100,
      },
      boss: boss ? { name: boss.def.name, hp: boss.hp, maxHp: boss.maxHp } : null,
    });
  }

  // ---------- Kamera Dışı Gizleme (Camera Culling) ----------
  updateCameraCulling(time) {
    if (time - this.lastCullAt < 150) return;
    this.lastCullAt = time;
    const v = this.cameras.main.worldView;
    const pad = 280;
    const l = v.x - pad, r = v.right + pad, t = v.y - pad, b = v.bottom + pad;

    // 1) Animasyonlu ağaçlar: ekran dışındayken gizle ve animasyonu duraklat
    if (this.treeSprites) {
      for (const sp of this.treeSprites) {
        const vis = sp.x >= l && sp.x <= r && sp.y >= t && sp.y <= b;
        if (sp.visible !== vis) {
          sp.setVisible(vis);
          if (vis) sp.anims.resume();
          else sp.anims.pause();
        }
      }
    }
    // 2) Dekoratif yapılar ve dikili taşlar
    if (this.propSprites) {
      for (const p of this.propSprites) {
        const vis = p.x >= l && p.x <= r && p.y >= t && p.y <= b;
        if (p.img.visible !== vis) {
          p.img.setVisible(vis);
          if (p.glow) p.glow.setVisible(vis);
        }
      }
    }
    if (this.stoneSprites) {
      for (const s of this.stoneSprites) {
        const vis = s.x >= l && s.x <= r && s.y >= t && s.y <= b;
        if (s.img.visible !== vis) {
          s.img.setVisible(vis);
          s.glow.setVisible(vis);
          if (vis) s.tween.resume();
          else s.tween.pause();
        }
      }
    }
    // 3) Toplanabilirler
    if (this.items) {
      for (const it of this.items) {
        if (!it.active) continue;
        const vis = it.x >= l && it.x <= r && it.y >= t && it.y <= b;
        if (it.img.visible !== vis) {
          it.img.setVisible(vis);
          it.glow.setVisible(vis);
          it.sparkle.setVisible(vis);
          if (vis) it.pulse.resume();
          else it.pulse.pause();
        }
      }
    }
    // 4) NPC'ler ve yardımcılar
    if (this.villagers) {
      for (const npc of this.villagers) {
        const vis = npc.x >= l && npc.x <= r && npc.y >= t && npc.y <= b;
        if (npc.img.visible !== vis) {
          npc.img.setVisible(vis);
          npc.shadow.setVisible(vis);
          npc.aura?.setVisible(vis);
          npc.label.setVisible(vis);
          if (vis) npc.img.anims.resume();
          else npc.img.anims.pause();
        }
      }
    }
    if (this.helperNpcs) {
      for (const h of this.helperNpcs) {
        const vis = h.x >= l && h.x <= r && h.y >= t && h.y <= b;
        if (h.sprite.visible !== vis) {
          h.sprite.setVisible(vis);
          h.shadow.setVisible(vis);
          h.glow.setVisible(vis);
          h.label.setVisible(vis);
          if (vis) h.sprite.anims.resume();
          else h.sprite.anims.pause();
        }
      }
    }
  }

  // ---------- Bölge Geçişi ----------
  transitionToZone(targetId, fromDir, raidLevel = 0) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.player.setVelocity(0, 0);
    this.player.anims.stop();
    this.cameras.main.fadeOut(240, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      setCurrentZone(targetId, ZONES[targetId]);
      this.scene.restart({ zoneId: targetId, fromDir, raidLevel });
    });
  }

  checkZoneExit() {
    if (this.transitioning) return;
    const exits = ZONES[this.zoneId].exits;
    const px = this.player.x, py = this.player.y;
    let dir = null;
    if (exits.north && py < 90 && Math.abs(px - CX) < 140) dir = 'north';
    else if (exits.south && py > WORLD_H - 75 && Math.abs(px - CX) < 140) dir = 'south';
    else if (exits.west && px < 80 && Math.abs(py - ROAD_Y) < 130) dir = 'west';
    else if (exits.east && px > WORLD_W - 80 && Math.abs(py - ROAD_Y) < 130) dir = 'east';
    if (!dir) return;
    const targetId = exits[dir];
    if (!getGame().unlockedZones?.[targetId]) return;
    this.transitionToZone(targetId, OPPOSITE[dir]);
  }

  // ---------- Döngü ----------
  onResize() {
    const cam = this.cameras.main;
    const w = this.scale.width, h = this.scale.height;
    const zoom = Phaser.Math.Clamp(Math.min(w / 820, h / 600), 0.62, 1.25);
    cam.setZoom(zoom);
    if (this.vignette) {
      this.vignette.setPosition(w / 2, h / 2).setDisplaySize(w / zoom + 4, h / zoom + 4);
    }
    if (this.nightOverlay) {
      this.nightOverlay.setPosition(w / 2, h / 2).setDisplaySize(w / zoom + 8, h / zoom + 8);
    }
  }

  update(time, delta) {
    this.updateCameraCulling(time);
    this.updateHelpers(time, delta);
    this.updateCombat(time, delta);
    this.updateAmbientParticles(time);
    const blocked = isInputBlocked() || this.transitioning;
    const p = this.player;
    let dx = 0, dy = 0;
    if (!blocked) {
      const k = this.keys;
      if (k.A.isDown || k.LEFT.isDown) dx -= 1;
      if (k.D.isDown || k.RIGHT.isDown) dx += 1;
      if (k.W.isDown || k.UP.isDown) dy -= 1;
      if (k.S.isDown || k.DOWN.isDown) dy += 1;
      if (dx === 0 && dy === 0) { dx = virtualInput.dx; dy = virtualInput.dy; }
      if (Phaser.Input.Keyboard.JustDown(k.F)) this.performMelee();
      if (Phaser.Input.Keyboard.JustDown(k.ONE)) this.castSpell(1);
      if (Phaser.Input.Keyboard.JustDown(k.TWO)) this.castSpell(2);
      if (Phaser.Input.Keyboard.JustDown(k.THREE)) this.castSpell(3);
      if (Phaser.Input.Keyboard.JustDown(k.FOUR)) this.castSpell(4);
      if (Phaser.Input.Keyboard.JustDown(k.Q)) this.castSpell('heal');
    }
    const len = Math.hypot(dx, dy);
    const moveSpd = time < this.slowUntil ? SPEED * 0.55 : SPEED;
    if (len > 0.15) {
      const n = Math.min(1, len);
      p.setVelocity((dx / len) * moveSpd * n, (dy / len) * moveSpd * n);
      if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? 'left' : 'right';
      else this.facing = dy < 0 ? 'up' : 'down';
      p.anims.play(`walk_${this.facing}`, true);
      p.anims.timeScale = 0.6 + n * 0.6;
      if (time - this.lastStepAt > 320) {
        this.lastStepAt = time;
        sound.playStep();
      }
    } else {
      p.setVelocity(0, 0);
      p.anims.stop();
      p.setTexture(`char_${this.facing}_01`);
    }
    p.setDepth(p.y);
    this.playerShadow.setPosition(p.x, p.y - 3).setDepth(p.y - 2);

    // Mini-harita için oyuncu konumunu saniyede en fazla 4 kez (250ms) ve yalnızca değişince bildir
    if (time - this.lastPosEmit > 250) {
      this.lastPosEmit = time;
      const nx = p.x / WORLD_W, ny = p.y / WORLD_H;
      if (Math.abs(nx - this.lastPosNx) > 0.004 || Math.abs(ny - this.lastPosNy) > 0.004) {
        this.lastPosNx = nx;
        this.lastPosNy = ny;
        events.emit('playerPos', { zone: this.zoneId, nx, ny });
      }
    }

    // Işık titreşimi (sadece görünür olanlar)
    const flick = Math.sin(time * 0.011) * 0.05 + Math.sin(time * 0.027) * 0.04;
    for (const fg of this.flickerGlows) {
      if (!fg.sprite.visible) continue;
      fg.sprite.setAlpha(fg.baseAlpha + flick).setScale(fg.baseScale + flick * 1.8);
    }
    const hearth = this.buildings.fading_hearth;
    if (hearth?.light) hearth.light.setAlpha(0.32 + flick * 1.2).setScale((hearth.lightBase || 2) + flick * 2);

    // Bina etiketlerinde ve tarla sayaçlarında geri sayım (1 sn aralıkla)
    const game = getGame();
    if (this.zoneId === 'center' && time - this.lastFarmTick > 1000) {
      this.lastFarmTick = time;
      if (game.construction && this.buildings[game.construction.key]) {
        this.updateBuildingLabel(game.construction.key, game);
      }
      this.syncFarmPlots(game);
    } else if (game.construction && this.buildings[game.construction.key] && time - this.lastFarmTick > 1000) {
      this.lastFarmTick = time;
      this.updateBuildingLabel(game.construction.key, game);
    }

    // Çıkış kapısı kontrolü
    if (!blocked) this.checkZoneExit();

    // En yakın etkileşim hedefi
    const target = blocked ? null : this.findTarget();
    this.showTarget(target);

    const pressedE = Phaser.Input.Keyboard.JustDown(this.keys.E);
    const pressedSpace = Phaser.Input.Keyboard.JustDown(this.keys.SPACE);
    const vPressed = consumeAction();
    if (!blocked && pressedSpace && !target) {
      this.performMelee();
    } else if (!blocked && (pressedE || pressedSpace || vPressed) && target) {
      if (target.kind === 'item') this.collectItem(target.ref);
      else if (target.kind === 'event') claimTimedEvent();
      else if (target.kind === 'chest') this.openChest(target.ref);
      else if (target.kind === 'villager') openNpc(target.ref.id);
      else if (target.kind === 'obstacle') openLockModal(target.dir);
      else if (target.kind === 'farm') {
        const plot = getGame().farmPlots[target.id];
        if (plot?.seedId && Date.now() >= plot.readyAt) harvestPlot(target.id);
        else openFarmPlot(target.id);
      } else if (target.kind === 'building') openPanel(target.key);
      else if (target.kind === 'landmark') {
        if (target.ref.sealId) activateElementSeal(target.ref.sealId);
        else if (target.ref.action === 'enterDungeon') this.transitionToZone('dungeon', 'cave');
        else if (target.ref.action === 'exitDungeon') this.transitionToZone('north', 'dungeon');
        else if (target.ref.message) toast(target.ref.message);
      }
    }
  }

  findTarget() {
    const px = this.player.x, py = this.player.y;
    let best = null, bestD = Infinity;
    if (this.eventSprite) {
      const { ev, def } = this.eventSprite;
      if (Math.hypot(ev.x - px, (ev.y - py) * 1.1) < 105) {
        return { kind: 'event', label: def.name, verb: 'topla', x: ev.x, y: ev.y - 84 };
      }
    }

    for (const it of this.items) {
      if (!it.active) continue;
      const d = Math.hypot(it.x - px, (it.y - py) * 1.2);
      if (d < PICK_RANGE && d < bestD) { best = it; bestD = d; }
    }
    if (best) return { kind: 'item', ref: best, label: best.def.label, verb: 'topla', x: best.x, y: best.y - best.img.displayHeight };

    for (const c of this.chests) {
      if (c.opened) continue;
      const d = Math.hypot(c.x - px, (c.y - py) * 1.15);
      if (d < 85 && d < bestD) { best = c; bestD = d; }
    }
    if (best) return { kind: 'chest', ref: best, label: 'Hazine Sandığı', verb: 'aç', x: best.x, y: best.y - 74 };

    for (const v of this.villagers) {
      const d = Math.hypot(v.img.x - px, (v.img.y - py) * 1.15);
      if (d < 98 && d < bestD) { best = v; bestD = d; }
    }
    if (best) return { kind: 'villager', ref: best, label: best.def.name, verb: 'konuş', x: px, y: py - 92 };

    for (const ob of Object.values(this.obstacles || {})) {
      const d = Math.hypot(ob.spot.x - px, (ob.spot.y - py) * 1.05);
      if (d < 165 && d < bestD) { best = ob; bestD = d; }
    }
    if (best) return { kind: 'obstacle', dir: best.dir, label: best.lock.name, verb: 'incele / aç', x: px, y: py - 92 };

    for (const fs of this.farmSprites || []) {
      const d = Math.hypot(fs.x - px, (fs.y - py) * 1.1);
      if (d < 78 && d < bestD) { best = fs; bestD = d; }
    }
    if (best) {
      const plot = getGame().farmPlots[best.id];
      const ready = plot?.seedId && Date.now() >= plot.readyAt;
      const label = ready ? 'Hasat' : plot?.seedId ? 'Tarla' : 'Boş Tarla';
      const verb = ready ? 'et' : plot?.seedId ? 'hızlandır' : 'ek';
      return { kind: 'farm', id: best.id, label, verb, x: best.x, y: best.y - 46 };
    }

    for (const lm of this.landmarks) {
      const range = lm.id === 'cave' ? 195 : lm.id === 'dock' ? 150 : lm.id === 'portal' ? 120 : 95;
      const d = Math.hypot(lm.x - px, (lm.y - 20 - py) * 1.1);
      if (d < range && d < bestD) { best = lm; bestD = d; }
    }
    if (best) return { kind: 'landmark', ref: best, label: best.label, verb: best.verb || 'incele', x: px, y: py - 92 };

    for (const [key, b] of Object.entries(this.buildings)) {
      const d = Math.hypot(b.spot.x - px, (b.spot.y - 30 - py) * 1.1);
      if (d < BUILDING_RANGE + (key === 'fading_hearth' ? 30 : 0) && d < bestD) { best = { key, b }; bestD = d; }
    }
    if (best) return { kind: 'building', key: best.key, label: best.b.def.name, verb: 'yönet', x: px, y: py - 92 };
    return null;
  }

  showTarget(t) {
    const prevKey = this.currentTarget ? `${this.currentTarget.kind}:${this.currentTarget.key || this.currentTarget.label}` : null;
    const key = t ? `${t.kind}:${t.key || t.label}` : null;
    if (t) {
      const actionWord = this.isTouch ? 'TOPLA' : 'E';
      const txt = `${actionWord} · ${t.label} ${t.verb || 'incele'}`;
      if (this.prompt.text !== txt) this.prompt.setText(txt);
      this.prompt.setPosition(Math.round(t.x), Math.round(t.y - 12)).setVisible(true);
      if (t.kind === 'item' || t.kind === 'chest') this.marker.setPosition(t.x, t.y - 4).setVisible(true);
      else this.marker.setVisible(false);
    } else {
      this.prompt.setVisible(false);
      this.marker.setVisible(false);
    }
    if (key !== prevKey) events.emit('target', t ? { kind: t.kind, label: t.label } : null);
    this.currentTarget = t;
  }
}
