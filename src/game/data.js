// Oyun verileri: kaynaklar, bölgeler, binalar, toplanabilirler, yollar
const A = './assets/';
const E = `${A}06_world_expansion/`;
const D = `${A}07_npcs_and_dungeon/`;
const F = `${A}08_farming_and_weapons/`;
const S = `${A}11_elemental_spells/`;

export const RESOURCES = {
  herbs: { name: 'Şifalı Ot', icon: `${A}04_icons/herb_bundle.png` },
  wood: { name: 'Odun', icon: `${A}04_icons/firewood.png` },
  runes: { name: 'Rün Taşı', icon: `${A}04_icons/rune_stone.png` },
  potions: { name: 'İksir', icon: `${A}04_icons/potion.png` },
  flame: { name: 'Ocak Ateşi', icon: `${A}04_icons/sacred_flame.png` },
  ore: { name: 'Maden', icon: `${E}04_icons/raw_iron_ore.png` },
  mana: { name: 'Mana Kristali', icon: `${E}04_icons/mana_crystal.png` },
  gold: { name: 'Altın', icon: `${E}04_icons/gold_pagan_coin.png` },
  relics: { name: 'Kadim Parşömen', icon: `${D}04_combat_magic_icons/ancient_scroll_relic.png` },
};
export const RESOURCE_KEYS = Object.keys(RESOURCES);

export const COMBAT_ICONS = {
  hp: `${D}04_combat_magic_icons/red_health_vial.png`,
  fireball: `${D}04_combat_magic_icons/fireball_spell.png`,
  shield: `${D}04_combat_magic_icons/shield_ward_spell.png`,
  potion: `${A}04_icons/potion.png`,
};

export const HELPER_SPRITES = {
  apprentice: `${D}01_villagers_helpers/apprentice_mage.png`,
  golem: `${D}01_villagers_helpers/mossy_stone_golem.png`,
};

export const FARM_ICONS = {
  seedPouch: `${F}Weapons_Tools_Icons/05_seed_pouch.png`,
  hourglass: `${F}Defense_UI_Icons/03_golden_speedup_hourglass_icon.png`,
  hoe: `${F}Weapons_Tools_Icons/04_iron_hoe_farming_tool.png`,
  heart: `${F}Defense_UI_Icons/04_heart_trust_reputation_icon.png`,
};

// Silahlar (Her şey görevle hak edilerek açılır)
export const WEAPONS = {
  wooden_staff: {
    id: 'wooden_staff',
    tier: 1,
    name: 'Ahşap Sopa',
    desc: 'Başlangıç silahı. Yakın dövüşte temel savurma saldırısı yapar.',
    image: `${F}Weapons_Tools_Icons/01_rustic_wooden_staff_club.png`,
    meleeDamage: 16,
    meleeRange: 84,
    arcColor: 0xe6c88a,
    unlockHint: 'Başlangıç ekipmanı',
  },
  iron_sword: {
    id: 'iron_sword',
    tier: 2,
    name: 'Demir Kılıç',
    desc: 'Demirci Boran\'ın dövdüğü keskin kılıç. Yüksek yakın dövüş hasarı ve geniş savurma yayı.',
    image: `${F}Weapons_Tools_Icons/02_forged_iron_sword.png`,
    meleeDamage: 34,
    meleeRange: 112,
    arcColor: 0xd8ecff,
    unlockHint: 'Doğu\'daki Demirci Boran\'ın 2 aşamalı görev zincirini tamamla.',
  },
  runic_staff: {
    id: 'runic_staff',
    tier: 3,
    name: 'Rünlü Asa',
    desc: 'Yaşlı Kâhin\'in kutsadığı kadim asa. Ateş Topu büyüsünü açar ve büyü hasarını yükseltir.',
    image: `${F}Weapons_Tools_Icons/03_glowing_runic_staff.png`,
    meleeDamage: 38,
    spellDamage: 52,
    meleeRange: 98,
    arcColor: 0xc97dff,
    unlockHint: 'Büyücü Akademisi\'ni inşa et ve Merkez\'deki Yaşlı Kâhin\'in görevini tamamla.',
  },
};
export const WEAPON_KEYS = Object.keys(WEAPONS);

export const BLACKSMITH_QUESTS = [
  {
    step: 0,
    title: 'Görev 1/3: Sönen Örsü Harla',
    dialog: 'Kül Tarikatı göl kıyısına dadandığından beri ocağım soğuk. Örsümü yeniden yakmak için 25 Odun ve 15 Taş/Maden getir. Ancak o zaman çeliği dövebilirim.',
    cost: { wood: 25, ore: 15 },
    reward: { gold: 25 },
    trustGain: 10,
    buttonLabel: 'Ocağı Harla (25 Odun + 15 Maden)',
  },
  {
    step: 1,
    title: 'Görev 2/3: Ormandaki Yaratıkları Avla',
    dialog: 'Ocak yandı ama kervan yolları hâlâ karanlık yaratıklarla dolu. Güneydeki Derin Orman\'a in ve en az 5 yaratık avla ki hem kolun alışsın hem yollar açılsın.',
    needForestKills: 5,
    reward: { gold: 35, runes: 3 },
    trustGain: 12,
    buttonLabel: 'Avı Rapor Et (5 Orman Düşmanı)',
  },
  {
    step: 2,
    title: 'Görev 3/3: Rünlü Suyla Çeliği Mühürle',
    dialog: 'İşte gerçek bir savaşçı! Son adım: kılıca rünlü su vermek için 4 Rün Taşı, 6 Şifalı Ot ve 2 İksir getir. Karşılığında sana eşsiz Demir Kılıç döveceğim.',
    cost: { runes: 4, herbs: 6, potions: 2 },
    reward: { gold: 30 },
    unlocksWeapon: 'iron_sword',
    trustGain: 15,
    buttonLabel: 'Demir Kılıcı Döv (4 Rün + 6 Ot + 2 İksir)',
  },
];

export const HUNTER_QUESTS = [
  {
    step: 0,
    title: 'Görev 1/2: Orman Tuzaklarını Kur',
    dialog: 'Geceleri bu ağaçların arasından gölgeler sızıyor. Kül Tarikatı Toprak Mührünü kırdığından beri orman huzursuz. Tuzaklarımı onarmak için 20 Odun ve 12 Şifalı Ot getir.',
    cost: { wood: 20, herbs: 12 },
    reward: { gold: 25, ore: 6 },
    trustGain: 10,
    buttonLabel: 'Tuzak Malzemesi Ver (20 Odun + 12 Ot)',
  },
  {
    step: 1,
    title: 'Görev 2/2: Karanlık Sürüyü Dağıt',
    dialog: 'Tuzaklar hazır ama sürünün başı dağılmadı. Derin Orman\'da dolaşan yaratıklardan 3 tanesini Ahşap Sopanla alt et; sonra Toprak Mührüne ve Doğu Köprüsüne giden sırrı anlatayım.',
    needForestKills: 3,
    reward: { gold: 35, runes: 4 },
    trustGain: 14,
    buttonLabel: 'Sürüyü Dağıttım (3 Orman Düşmanı)',
  },
];

export const ORACLE_SPELL_QUEST = {
  title: 'Ateş Mührünün Sırrı (Ateş Topu Büyüsü)',
  dialog: 'Kül Tarikatı dört element mührünü parçaladı. İlk mühür olan Ateş Mührünü yeniden uyandırmak için Büyücü Akademisi\'ni kur, 4 Mana Kristali ve 6 Rün Taşı getir; ardından Meydan\'daki Ateş Mührüne dokun.',
  cost: { mana: 4, runes: 6 },
  trustGain: 15,
  buttonLabel: 'Ateş Rününü Öğren (4 Mana + 6 Rün)',
};

export const ELEMENT_SEALS = {
  fire: {
    id: 'fire',
    zone: 'center',
    name: 'Ateş Mührü',
    color: 0xff8a3d,
    hex: '#ff9a47',
    unlocks: 'Ateş Topu Büyüsü',
    reqText: 'Yaşlı Kâhin\'in Ateş Rünü görevini tamamla.',
  },
  earth: {
    id: 'earth',
    zone: 'south',
    name: 'Toprak Mührü',
    color: 0x8fd16a,
    hex: '#8fd16a',
    unlocks: '+%25 Kalıcı Odun & Ot Bereketi',
    reqText: 'Orman Avcısı Eira\'nın 2 görevini tamamla.',
  },
  water: {
    id: 'water',
    zone: 'east',
    name: 'Su Mührü',
    color: 0x62f2ff,
    hex: '#62f2ff',
    unlocks: 'Rün Kalkanı Büyüsü',
    reqText: 'Yaşlı Balıkçı Dede Karayel ile konuş ve 4 Mana + 4 Rün Taşı sun.',
  },
  air: {
    id: 'air',
    zone: 'west',
    name: 'Hava Mührü',
    color: 0xc97dff,
    hex: '#c97dff',
    unlocks: 'Rünlü Asa',
    reqText: 'Münzevi Simyacı Morwen ile konuş ve 5 Mana + 3 İksir sun.',
  },
};

export const TIMED_EVENT_TYPES = {
  moon_mushroom: {
    id: 'moon_mushroom',
    name: 'Parlayan Ay Mantarı Kümesi',
    texture: 'f_stage3_mushroom',
    glow: 0xc97dff,
    preferredZones: ['west', 'south', 'center'],
    reward: { herbs: 18, mana: 4, runes: 3 },
    desc: 'Nadir ay mantarları parlıyor!',
  },
  lost_chest: {
    id: 'lost_chest',
    name: 'Kayıp Hazine Sandığı',
    texture: 'd_ancient_treasure_chest',
    glow: 0xffd36b,
    preferredZones: ['east', 'north', 'center'],
    reward: { gold: 75, runes: 4, ore: 8 },
    desc: 'Kadim bir hazine sandığı ortaya çıktı!',
  },
  wandering_merchant: {
    id: 'wandering_merchant',
    name: 'Gezgin Gizemli Tüccar',
    texture: 'd_apprentice_mage',
    glow: 0x62f2ff,
    preferredZones: ['center', 'east', 'south'],
    reward: { gold: 45, mana: 3, potions: 2 },
    bonusSeed: 'moonflower_seed',
    desc: 'Gezgin tüccar nadir hediyeler bırakıyor!',
  },
};

// Gerçek Zamanlı Çiftçilik Tohumları
export const SEEDS = {
  herb_seed: {
    id: 'herb_seed',
    name: 'Şifalı Ot Tohumu',
    cost: { gold: 5 },
    growMs: 5 * 60 * 1000, // 5 dakika
    harvest: { herbs: 15 },
    bonusSeed: 'herb_seed', // +1 Tohum geri verir
    readyTexture: 'f_stage2_leafy',
    image: `${F}Farming_Plots/03_stage2_leafy_herbs_plot.png`,
    desc: 'Hasat: +15 Şifalı Ot ve +1 bedava Şifalı Ot Tohumu.',
  },
  moonflower_seed: {
    id: 'moonflower_seed',
    name: 'Ay Çiçeği Tohumu',
    cost: { gold: 15 },
    growMs: 20 * 60 * 1000, // 20 dakika
    harvest: { runes: 5, potions: 2 },
    readyTexture: 'f_stage3_moonflower',
    image: `${F}Farming_Plots/04_stage3_moonflower_crop_ready.png`,
    desc: 'Hasat: +5 Rün Taşı ve +2 İksir.',
  },
  mushroom_spore: {
    id: 'mushroom_spore',
    name: 'Karanlık Mantar Sporu',
    cost: { gold: 30 },
    growMs: 45 * 60 * 1000, // 45 dakika
    harvest: { mana: 4, gold: 20 },
    readyTexture: 'f_stage3_mushroom',
    image: `${F}Farming_Plots/05_stage3_dark_swamp_mushroom_crop_ready.png`,
    desc: 'Hasat: +4 Mana Kristali ve +20 Altın.',
  },
};
export const SEED_KEYS = Object.keys(SEEDS);

// Kademeli ve Zorlaştırılmış Bölge Kilitleri (Gerçek RPG Temposu)
export const ZONE_LOCKS = {
  south: {
    zoneId: 'south',
    name: 'Dikenli Çalı Engeli',
    texture: 'o_thorny_brambles',
    image: `${F}Zone_Obstacles_World_Props/03_thorny_brambles_mystical_fog_barrier.png`,
    requirementText: 'Sönen Ocak Sv.2 + 2 kez tarladan hasat yap + 40 Odun ve 25 Şifalı Ot harca.',
    actionLabel: 'Dikenli Çalıları Temizle',
    cost: { wood: 40, herbs: 25 },
  },
  east: {
    zoneId: 'east',
    name: 'Kırık Tahta Köprü',
    texture: 'o_broken_bridge',
    image: `${F}Zone_Obstacles_World_Props/01_broken_wooden_bridge.png`,
    requirementText: 'Güney\'deki Orman Avcısı Eira\'nın 2 görevini tamamla + 80 Odun, 40 Taş/Maden ve 50 Altın ile tamir et.',
    actionLabel: 'Köprüyü Tamir Et',
    cost: { wood: 80, ore: 40, gold: 50 },
  },
  west: {
    zoneId: 'west',
    name: 'Karanlık Sis ve Çalı Engeli',
    texture: 'o_thorny_brambles',
    image: `${F}Zone_Obstacles_World_Props/03_thorny_brambles_mystical_fog_barrier.png`,
    requirementText: 'Doğu\'daki Demirci Boran\'ın 3 görevini bitirip Demir Kılıç kuşan + 5 İksir ve 15 Rün Taşı sun.',
    actionLabel: 'Sisi Dağıt ve Geçidi Aç',
    cost: { potions: 5, runes: 15 },
  },
  north: {
    zoneId: 'north',
    name: 'Dev Kaya Yığını',
    texture: 'o_boulder_rockslide',
    image: `${F}Zone_Obstacles_World_Props/02_huge_cracked_boulder_rockslide.png`,
    requirementText: '1 Gece Baskınını püskürt + Büyücü Akademisi Sv.2 + 120 Altın, 25 Rün Taşı ve 10 Mana Kristali.',
    actionLabel: 'Kayaları Rünle Parçala',
    cost: { gold: 120, runes: 25, mana: 10 },
  },
};

export const LOGO = `${A}04_icons/crescent_twig.png`;
export const APPRENTICE_ICON = `${E}04_icons/apprentice_hat_staff.png`;
export const PORTRAITS = {
  oracle: { name: 'Yaşlı Kâhin', src: `${A}05_portraits/old_oracle.png` },
  healer: { name: 'Genç Şifacı', src: `${A}05_portraits/healer.png` },
};

// 5 Bölgeli Dünya Haritası
export const ZONES = {
  center: {
    id: 'center',
    name: 'Sönen Ocak Meydanı',
    subtitle: 'Merkez · Ana Üs',
    short: 'Meydan',
    color: '#ffb347',
    exits: { north: 'north', south: 'south', west: 'west', east: 'east' },
  },
  north: {
    id: 'north',
    name: 'Kadim Mağara ve Dağ Eteği',
    subtitle: 'Kuzey · Madenler',
    short: 'Mağara',
    color: '#7fd6ff',
    exits: { south: 'center' },
  },
  west: {
    id: 'west',
    name: 'Sisli Bataklık',
    subtitle: 'Batı · Söğütlük',
    short: 'Bataklık',
    color: '#b78cff',
    exits: { east: 'center' },
  },
  east: {
    id: 'east',
    name: 'Kadim Göl ve Köy Yerleşimi',
    subtitle: 'Doğu · Göl Kıyısı',
    short: 'Göl',
    color: '#6ce0c6',
    exits: { west: 'center' },
  },
  south: {
    id: 'south',
    name: 'Derin Karanlık Orman',
    subtitle: 'Güney · Kereste',
    short: 'Orman',
    color: '#8fd16a',
    exits: { north: 'center' },
  },
  dungeon: {
    id: 'dungeon',
    name: 'Kadim Mağara Zindanı',
    subtitle: 'Yeraltı · Savaş Bölgesi',
    short: 'Zindan',
    color: '#ff6e7f',
    exits: {},
    isDungeon: true,
  },
};
export const ZONE_KEYS = Object.keys(ZONES);

// Binalar (merkez + dış bölgeler)
export const BUILDINGS = {
  fading_hearth: {
    name: 'Sönen Ocak',
    zone: 'center',
    desc: 'Köyün kalbi. Kutsal alevi besler; diğer binalar Ocak seviyesini geçemez.',
    image: `${A}02_buildings/fading_hearth.png`,
    texture: 'b_fading_hearth',
    startLevel: 1,
    cost: { wood: 18, herbs: 12, runes: 5 },
    costFactor: 1.7,
    produces: { flame: 2, wood: 2 },
    isCore: true,
  },
  herbalist_shed: {
    name: 'Ot Kurutma Sundurması',
    zone: 'center',
    desc: 'Toplanan otları kurutur, köye sürekli Şifalı Ot sağlar.',
    image: `${A}02_buildings/herbalist_shed.png`,
    texture: 'b_herbalist_shed',
    startLevel: 0,
    cost: { wood: 12, herbs: 6 },
    costFactor: 1.5,
    produces: { herbs: 6 },
  },
  rune_shrine: {
    name: 'Rün Sunağı',
    zone: 'center',
    desc: 'Kadim taşlara rünler kazınır. Rün Taşı üretir.',
    image: `${A}02_buildings/rune_shrine.png`,
    texture: 'b_rune_shrine',
    startLevel: 0,
    cost: { wood: 15, herbs: 8, flame: 4 },
    costFactor: 1.6,
    produces: { runes: 3 },
  },
  healers_cabin: {
    name: 'Şifacı Kulübesi',
    zone: 'center',
    desc: 'Genç Şifacının evi. Yavaşça İksir damıtır ve köyü iyileştirir.',
    image: `${A}02_buildings/healers_cabin.png`,
    texture: 'b_healers_cabin',
    startLevel: 0,
    cost: { wood: 20, herbs: 15, runes: 4 },
    costFactor: 1.6,
    produces: { potions: 0.6 },
    potionCostPerLevel: 2,
  },
  mage_academy: {
    name: 'Büyücü Akademisi',
    zone: 'center',
    desc: 'Çırak Kulesi. Kadim rünleri işleyerek Mana Kristali ve Rün Taşı üretir.',
    image: `${E}01_buildings/mage_academy.png`,
    texture: 'b_mage_academy',
    startLevel: 0,
    cost: { wood: 24, ore: 8, runes: 6 },
    costFactor: 1.65,
    produces: { mana: 2.5, runes: 1.5 },
  },
  alchemist_workshop: {
    name: 'Simyacı Atölyesi',
    zone: 'center',
    desc: 'Gelişmiş kazanlarda İksir damıtır ve takasla Altın kazandırır.',
    image: `${E}01_buildings/alchemist_workshop.png`,
    texture: 'b_alchemist_workshop',
    startLevel: 0,
    cost: { wood: 22, herbs: 16, ore: 6 },
    costFactor: 1.6,
    produces: { potions: 1.2, gold: 4 },
  },
  woodcutter_shed: {
    name: 'Oduncu Kulübesi',
    zone: 'south',
    desc: 'Derin ormandaki hızar tezgâhı. Bolca Odun ve keresteden Altın sağlar.',
    image: `${E}01_buildings/woodcutter_shed.png`,
    texture: 'b_woodcutter_shed',
    startLevel: 0,
    cost: { wood: 16, ore: 4, gold: 5 },
    costFactor: 1.55,
    produces: { wood: 10, gold: 2 },
  },
  swamp_farm: {
    name: 'Mantar Çiftliği',
    zone: 'west',
    desc: 'Sisli bataklığın verimli toprağında parlayan mantarlar yetiştirir.',
    image: `${A}02_buildings/herbalist_shed.png`,
    texture: 'b_herbalist_shed',
    tint: 0xd0a8ff,
    startLevel: 0,
    cost: { wood: 18, herbs: 14, mana: 3 },
    costFactor: 1.55,
    produces: { herbs: 8, mana: 2 },
  },
  lake_settlement: {
    name: 'Göl Yerleşimi',
    zone: 'east',
    desc: 'Kadim göl kıyısındaki köylü evleri. Altın ve Ocak Ateşi adakları sunar.',
    image: `${E}01_buildings/villager_cottage.png`,
    texture: 'b_villager_cottage',
    startLevel: 0,
    cost: { wood: 25, ore: 6, flame: 6 },
    costFactor: 1.6,
    produces: { gold: 7, flame: 2 },
  },
  wooden_barricade: {
    name: 'Ahşap Barikat',
    zone: 'center',
    desc: 'Gece baskınlarında düşmanları yavaşlatır ve köyün savunma gücünü artırır.',
    image: `${F}Defense_UI_Icons/01_wooden_defensive_barricade_palisade.png`,
    texture: 'b_wooden_barricade',
    startLevel: 0,
    cost: { wood: 20, ore: 6 },
    costFactor: 1.55,
    produces: { flame: 1 },
  },
  watchtower: {
    name: 'Gözetleme Kulesi',
    zone: 'center',
    desc: 'Gece baskınlarında köye yaklaşan yaratıklara otomatik büyülü ok fırlatır.',
    image: `${F}Defense_UI_Icons/02_watchtower_guard_post.png`,
    texture: 'b_watchtower',
    startLevel: 0,
    cost: { wood: 26, ore: 10, runes: 3 },
    costFactor: 1.6,
    produces: { runes: 1, gold: 2 },
  },
};
export const BUILDING_KEYS = Object.keys(BUILDINGS);

// 4 Perdelik Ana Hikâye Örgüsü: "Dört Mührün Çöküşü"
export const MAIN_QUESTS = [
  {
    id: 'q1_seed',
    chapter: 1,
    chapterTitle: 'PERDE 1 — Ateşin Çöküşü (Merkez)',
    title: '1. Toprağın İlk Nefesi',
    desc: 'Şifacı Otacı Selin ile konuş, tarlalardan en az 2 kez gerçek hasat yap ve Sönen Ocak\'ı Sv.2\'ye yükselt.',
    reward: { gold: 25, herbs: 15 },
    unlockNote: 'Güney (Derin Orman) dikenli engeli için şartlar hazırlanır.',
  },
  {
    id: 'q2_south_open',
    chapter: 1,
    chapterTitle: 'PERDE 1 — Ateşin Çöküşü (Merkez)',
    title: '2. Güney Geçidini Aç',
    desc: '40 Odun ve 25 Şifalı Ot ile Güney\'deki Dikenli Çalı Engelini temizleyip Derin Orman\'a adım at.',
    reward: { gold: 30, runes: 5 },
    unlockNote: 'Orman Avcısı Eira ve Toprak Mührü seni bekliyor.',
  },
  {
    id: 'q3_hunter_earth',
    chapter: 2,
    chapterTitle: 'PERDE 2 — Toprak ve Ormanın Sırrı (Güney)',
    title: '3. Avcının Sınavı & Toprak Mührü',
    desc: 'Güney\'deki Orman Avcısı Eira\'nın 2 görevini tamamla ve ormandaki Toprak Mührünü onar.',
    reward: { gold: 45, ore: 12 },
    unlockNote: 'Kalıcı +%25 Odun/Ot bereketi ve Doğu Köprüsü yolu açılır!',
  },
  {
    id: 'q4_east_bridge',
    chapter: 2,
    chapterTitle: 'PERDE 2 — Toprak ve Ormanın Sırrı (Güney)',
    title: '4. Kırık Köprüyü Onar',
    desc: '80 Odun, 40 Maden ve 50 Altın toplayıp Doğu\'daki Kırık Tahta Köprüyü tamir et.',
    reward: { gold: 40, runes: 6 },
    unlockNote: 'Kadim Göl, Demirci Boran ve Yaşlı Balıkçı açılır.',
  },
  {
    id: 'q5_blacksmith_steel',
    chapter: 3,
    chapterTitle: 'PERDE 3 — Çelik, Su ve Sis (Doğu & Batı)',
    title: '5. Demircinin Üç Sınavı',
    desc: 'Doğu\'daki Demirci Boran\'ın 3 aşamalı görevini tamamla ve gerçek Demir Kılıç kuşan.',
    reward: { gold: 60, mana: 5 },
    unlockNote: 'Demirci Dükkanı açılır ve Batı Bataklığı kilidi hazırlanır!',
  },
  {
    id: 'q6_seals_magic',
    chapter: 3,
    chapterTitle: 'PERDE 3 — Çelik, Su ve Sis (Doğu & Batı)',
    title: '6. Ateş, Su ve Hava Mühürleri',
    desc: 'Batı Bataklığı\'nı aç; Yaşlı Kâhin (Ateş), Yaşlı Balıkçı (Su) ve Münzevi Simyacı (Hava) ile kalan 3 Element Mührünü onar.',
    reward: { gold: 90, mana: 8, runes: 10 },
    unlockNote: 'Ateş Topu, Rün Kalkanı ve Rünlü Asa tamamen açılır!',
  },
  {
    id: 'q7_raid_north',
    chapter: 4,
    chapterTitle: 'PERDE 4 — Kadim Gölgenin Kalbi (Kuzey & Zindan)',
    title: '7. Gece Baskını & Kuzey Geçidi',
    desc: 'Barikat ve Gözetleme Kulesi kur, 1 Gece Baskınını püskürt, Büyücü Akademisi\'ni Sv.2 yap ve Kuzey Mağara\'yı aç.',
    reward: { gold: 100, potions: 4 },
    unlockNote: 'Kadim Mağara Zindanı\'nın kapıları açılır!',
  },
  {
    id: 'q8_boss_finale',
    chapter: 4,
    chapterTitle: 'PERDE 4 — Kadim Gölgenin Kalbi (Kuzey & Zindan)',
    title: '8. Muhafızın Düşüşü & Yolun Hükmü',
    desc: 'Kadim Zindan\'daki Yozlaşmış Orman Muhafızı\'nı (Boss) yen ve Yaşlı Kâhin ile seçtiğin yolun kaderini mühürle.',
    reward: { gold: 200, relics: 3, mana: 12 },
    unlockNote: 'Kalıcı Işık/Gölge Köy Aurası ve Sonsuz Ustalık Modu açılır!',
  },
];

export const BREW_RECIPE = { cost: { herbs: 5, wood: 2 }, gives: { potions: 1 } };

// Üretim Zincirleri & Ticaret Tarifleri
export const CRAFT_RECIPES = [
  {
    id: 'coal_rune',
    name: 'Kömür & Rün İşleme',
    desc: 'Odunu kömürleştirip madenle birlikte rün taşına dönüştürür.',
    cost: { wood: 10, ore: 5 },
    gives: { runes: 2 },
  },
  {
    id: 'master_potion',
    name: 'Usta İksiri',
    desc: 'Şifalı otları rün enerjisiyle damıtarak güçlü iksir ve mana üretir.',
    cost: { herbs: 8, runes: 4 },
    gives: { potions: 2, mana: 1 },
  },
  {
    id: 'sell_potion',
    name: 'Köye İksir Satışı (Ticaret)',
    desc: 'Hazırlanan iksirleri göl tüccarlarına satıp altın kazan.',
    cost: { potions: 2 },
    gives: { gold: 15 },
    isTrade: true,
  },
  {
    id: 'sell_mana',
    name: 'Mana Kristali Satışı',
    desc: 'Saf mana kristallerini yüksek fiyattan gezginlere sat.',
    cost: { mana: 3 },
    gives: { gold: 35 },
    isTrade: true,
  },
];

// Yardımcılar (Çırak Büyücü & Taş Golem)
export const HELPERS = {
  apprentice: {
    name: 'Çırak Büyücü',
    desc: 'Atandığı binanın üretimini +%100 artırır ve Üretim & Ticaret sekmesinde otomatik üretim yapar.',
    baseCost: { gold: 20, mana: 5, potions: 2 },
    costStep: 0.45,
    assignableBuildings: ['healers_cabin', 'rune_shrine', 'alchemist_workshop', 'swamp_farm'],
  },
  golem: {
    name: 'Taş Golem',
    desc: 'Dış bölgelere atanır. Sen o bölgede olmasan bile ham kaynakları otomatik toplar.',
    baseCost: { ore: 12, runes: 6, wood: 20 },
    costStep: 0.45,
    zoneRates: {
      west: { name: 'Sisli Bataklık', produces: { herbs: 6, mana: 3 } },
      north: { name: 'Kadim Mağara Madeni', produces: { ore: 8, mana: 2, gold: 2 } },
      south: { name: 'Derin Karanlık Orman', produces: { wood: 14, herbs: 4 } },
    },
  },
};

// Yollar (hikâye seçimi)
export const PATHS = {
  light: {
    name: 'Işık Yolu',
    badge: '☀',
    color: '#ffd36b',
    desc: 'Şifalı Ot, İksir ve Altın üretimi +%30, Ocak Ateşi +%20. Hediye: +5 İksir. Ot toplarken +1 fazladan.',
    multipliers: { herbs: 1.3, potions: 1.3, gold: 1.3, flame: 1.2 },
    gift: { potions: 5 },
    collectBonus: { herbs: 1 },
  },
  shadow: {
    name: 'Gölge Yolu',
    badge: '☾',
    color: '#b18cff',
    desc: 'Rün Taşı, Mana ve Odun üretimi +%30, Ocak Ateşi +%20. Hediye: +15 Rün Taşı. Kütük ve madenlerden +1 fazladan.',
    multipliers: { runes: 1.3, mana: 1.3, wood: 1.3, flame: 1.2 },
    gift: { runes: 15 },
    collectBonus: { wood: 1, ore: 1 },
  },
};

// 2D dünyada toplanabilirler
export const COLLECTIBLES = {
  herb: { textures: ['n_herb_01', 'n_herb_02', 'n_herb_03'], gives: { herbs: 3 }, glow: 0x9dff7a, label: 'Şifalı Ot' },
  mushroom: { textures: ['n_mushroom_01', 'n_mushroom_02', 'n_mushroom_03'], gives: { herbs: 1, runes: 1 }, glow: 0xff9de8, label: 'Mantar' },
  log: { textures: ['n_fallen_log'], gives: { wood: 4 }, glow: 0xffc36b, label: 'Devrik Kütük' },
  amber_ore: { textures: ['e_amber_ore_vein'], gives: { ore: 3, gold: 2 }, glow: 0xffb347, label: 'Kehribar Maden Damarı' },
  cyan_ore: { textures: ['e_cyan_ore_vein'], gives: { ore: 2, mana: 2 }, glow: 0x62f2ff, label: 'Kristal Maden Damarı' },
  purple_mushroom: { textures: ['e_purple_mushrooms_01', 'e_purple_mushrooms_02'], gives: { herbs: 2, mana: 2 }, glow: 0xc97dff, label: 'Bataklık Mantarı' },
  mana_cluster: { textures: ['d_mana_crystal_cluster'], gives: { mana: 3, runes: 1 }, glow: 0x7fd6ff, label: 'Büyük Mana Kristali' },
};
export const RESPAWN_MIN_MS = 12000;
export const RESPAWN_MAX_MS = 15000;

// Yaşayan Köylü NPC'ler ve Tekrarlanabilir Siparişler
// 6 Yaşayan NPC — Derin Çok Dallı Diyaloglar, Efsaneler ve Siparişler
export const VILLAGERS = {
  oracle: {
    id: 'oracle',
    name: 'Yaşlı Kâhin',
    title: 'Ateşin Bekçisi',
    zone: 'center',
    npcType: 'oracle',
    image: `${A}05_portraits/old_oracle.png`,
    greeting: 'Hoş geldin, şifacı çırağı. Sönen Ocak\'ın dumanı geceleri artık kuzeye doğru kıvrılıyor — bu hiç hayra alamet değil. Köyü yüzyıllardır koruyan kadim denge kendi kendine bozulmadı; biri karanlıkta mühürlerimize el uzattı.',
    coldGreeting: 'Sözlerin rüzgârda dağılıyor… Köyü yüzüstü bırakanın önünde rünler susar. Güvenimi yeniden kazanmadan sana yalnızca ateşin en temel sırrını açarım.',
    question: 'Kül Tarikatı dedikleri gölge rahipleri, son dolunayda vadinin dört köşesindeki Element Mühürlerini — Ateş, Toprak, Su ve Hava — tek tek çatlattı. Mühürler çöktükçe Ocağın kalbi soğuyor, ormanın yaratıkları cesaretleniyor. Önce tarlaları yeşert, Ocağı harla ve dört mührü sırayla yeniden uyandır.',
    legend: 'Atalarımız bu vadiye ilk yerleştiğinde, dört kadim ruhla kan ve ateş yemini etti. Ateş Ocağı ısıttı, Toprak ormanı besledi, Su gölü berrak tuttu, Hava ise bataklığın zehrini dağıttı. Dört mühür yeniden parlamadıkça Kuzey Mağarası\'nın mührü de karanlığı tutamayacaktır.',
    orders: [
      { id: 'or_runes', name: 'Kâhin Rün Takası', cost: { herbs: 12, mana: 2 }, gives: { runes: 5, gold: 25 } },
    ],
  },
  herbalist: {
    id: 'herbalist',
    name: 'Otacı Selin',
    title: 'Tarım & Tohum Ustası',
    zone: 'center',
    npcType: 'apprentice',
    tint: 0xc2f7c8,
    image: `${A}05_portraits/healer.png`,
    greeting: 'Toprak hâlâ sıcak ama kökler susuz kalmış… Şu altı ekim tarlasını senin için sürdüm. Yabani ot toplamak iyidir ama köyü gerçekten doyuracak ve iksir kazanlarını kaynatacak olan şey kendi ellerinle ektiğin tohumlardır.',
    coldGreeting: 'Tarlalar bakımsız, köylüler tedirgin… Güvenimi geri kazanana dek nadir tohum keselerimi açmayacağım.',
    question: 'Geçen gece tarlaların kenarında kara cübbeli izler buldum. Kül Tarikatı sadece mühürleri kırmıyor, toprağın bereketini de kurutmak istiyor. Hasat yaptıkça toprak yeniden canlanacak ve Güney\'deki dikenli geçidi aşacak gücü toplayacaksın.',
    legend: 'Eski şifacılar Ay Çiçeğinin yalnızca kadim ateşin ışığında açtığını söylerdi. Eğer tarlalarına sabırla bakarsan, en karanlık gecede bile köye yetecek kadar iksir ve mana damıtabilirsin.',
    orders: [
      { id: 'hb_herbs', name: 'Taze Şifalı Ot Alımı', cost: { herbs: 14 }, gives: { gold: 22, potions: 1 } },
      { id: 'hb_seed_pack', name: 'Ay Çiçeği Tohum Takası', cost: { wood: 10, gold: 12 }, gives: { runes: 3, potions: 1 } },
    ],
  },
  hunter: {
    id: 'hunter',
    name: 'Avcı Eira',
    title: 'Derin Orman Gözcüsü',
    zone: 'south',
    npcType: 'hunter',
    image: `${D}01_villagers_helpers/forest_hunter.png`,
    greeting: 'Sessiz ol… Çamların arasında kulak kesilen gölgeler var. Dikenli engeli aşıp buraya kadar geldiğine göre cesaretin yerinde. Ama bil ki Derin Orman artık bildiğin huzurlu avlak değil; gece yaratıkları gündüz bile pusuya yatıyor.',
    coldGreeting: 'Köyü koruyamayana sırtımı yaslamam. Tuzak malzemesi takasını şimdilik kapattım.',
    question: 'Kül Tarikatı\'nın ilk hedefi buradaki Toprak Mührü oldu. Mühür çatlayınca ormanın kökleri çürümeye, balçıklar ve gölge ruhları çoğalmaya başladı. Benim iki sınavımı geçersen Toprak Mührünü nasıl onaracağını ve Doğu\'daki Kırık Köprü\'ye nasıl malzeme taşıyacağını göstereceğim.',
    legend: 'Büyükbabam derdi ki: "Orman, kendine saygı duyanı korur; toprağını çiğneyeni yutar." Toprak Mührü yeniden uyandığında, hem baltalarımız daha bereketli kesecek hem de orman bizi koruyacak.',
    orders: [
      { id: 'hn_potions', name: 'Şifa İksiri Siparişi', cost: { potions: 3 }, gives: { gold: 42, mana: 2 } },
      { id: 'hn_herbs', name: 'Orman Otu Demeti', cost: { herbs: 15, wood: 6 }, gives: { gold: 30, runes: 2 } },
    ],
  },
  blacksmith: {
    id: 'blacksmith',
    name: 'Demirci Boran',
    title: 'Pagan Demircisi',
    zone: 'east',
    npcType: 'blacksmith',
    image: `${D}01_villagers_helpers/pagan_blacksmith.png`,
    greeting: 'Hah! Kırık köprüyü onarıp buraya kadar ulaşabildin demek! Örsümün başı günlerdir soğuk, çekicim pas tuttu. Ahşap sopayla kuzeydeki zindana inmeye kalkarsan ilk iskelette kemiklerin kırılır; sana gerçek çelik lazım!',
    coldGreeting: 'Sana güvenmiyorum. Dükkanım şimdilik kapalı; yalnızca ocağın onarımı için konuşurum.',
    question: 'Tarikatın adamları köprüyü yıkıp köyü merkezden kopardı ki çelik dövemeyelim, barikat kuramayalım. Bana önce ocağımı harlamamda, sonra ormandaki yaratıkları seyreltmemde yardım et. Üç sınavımı da aşarsan sana rünlü suyla dövülmüş Demir Kılıç yapacağım.',
    legend: 'Bu örs, vadiye düşen ilk göktaşının demirinden döküldü. Atalarımız kılıçlarını gölün rünlü suyunda soğuturdu; o yüzden bizim çeliğimiz karanlık ruhların zırhını bile yarar geçer.',
    orders: [
      { id: 'bs_iron', name: 'Demir & Odun Siparişi', cost: { ore: 10, wood: 5 }, gives: { gold: 32, runes: 2 } },
      { id: 'bs_rune_steel', name: 'Rünlü Çelik Siparişi', cost: { ore: 15, mana: 3 }, gives: { gold: 58, runes: 4 } },
    ],
  },
  fisherman: {
    id: 'fisherman',
    name: 'Dede Karayel',
    title: 'Kadim Göl Balıkçısı',
    zone: 'east',
    npcType: 'oracle',
    tint: 0x9fe0ff,
    image: `${A}05_portraits/old_oracle.png`,
    greeting: 'Şşşt… Suyun fısıltısını duyuyor musun, evlat? Kadim Göl normalde ayna gibi durgundur ama son haftalarda dipte mavi bir girdap dönüyor. Ağlarıma balık yerine kırık rün taşları takılır oldu.',
    coldGreeting: 'Göl huzursuz, kalbim de öyle. Güvenimi kazanmadan sana suyun sırrını fısıldamam.',
    question: 'İskelenin hemen kuzeyindeki Su Mührü, Kül Tarikatı\'nın zehriyle karardı. Eğer 4 Mana Kristali ve 4 Rün Taşı toplayıp Su Mührüne sunarsan, gölün koruyucu ruhu sana Rün Kalkanı büyüsünü bağışlar. Zindandaki Muhafız\'ın darbelerine karşı o kalkan olmadan dayanamazsın.',
    legend: 'Kadim Göl\'ün dibinde batık bir sunak yatar. Efsaneye göre rüzgâr doğudan estiğinde, suyun üzerindeki nilüferler vadideki gizli hazinelerin yerini fısıldar — bana ne zaman istersen söylenti sorabilirsin.',
    orders: [
      { id: 'fs_offer', name: 'Göl Adak Takası', cost: { herbs: 10, wood: 10 }, gives: { gold: 28, mana: 2 } },
    ],
  },
  alchemist: {
    id: 'alchemist',
    name: 'Münzevi Morwen',
    title: 'Bataklık Simyacısı',
    zone: 'west',
    npcType: 'apprentice',
    tint: 0xd6a6ff,
    image: `${D}01_villagers_helpers/apprentice_mage.png`,
    greeting: 'Sislerin arasından sağ çıkabilen nadir bir yüz… Hoş geldin. Bataklığın kokusu çoğu köylüyü korkutur ama bilmezler ki en güçlü mana sporları ve zehir panzehirleri yalnızca bu çamurda yetişir.',
    coldGreeting: 'Münzeviliğimi bozup bir de güvenimi sarsanla kazanımı paylaşmam. Önce güvenimi kazan.',
    question: 'Kül Tarikatı, Hava Mührünü zehirli sisle boğdu ki bataklık tüm vadiyi yutsun. Mantar Çiftliği\'nin ilerisindeki Hava Mührüne 5 Mana Kristali ve 3 İksir sunarsan, sis dağılır ve sana kadim Rünlü Asa\'yı teslim ederim. Artık Kuzey Zindanı\'na hazır olacaksın.',
    legend: 'Bir zamanlar Büyücü Akademisi\'nin baş simyacısıydım. Tarikatın yaklaşmakta olduğunu ilk ben sezdim ama kimse dinlemedi. Şimdi dört mühür senin ellerinde yeniden birleşiyor.',
    orders: [
      { id: 'al_brew', name: 'Bataklık Özü Takası', cost: { herbs: 12, runes: 3 }, gives: { potions: 2, mana: 3 } },
      { id: 'al_gold', name: 'Nadir Spor Satışı', cost: { mana: 2, potions: 2 }, gives: { gold: 65 } },
    ],
  },
};

// 4 Element Büyüsü (Tam Animasyonlu, Sv.1 -> Sv.5)
export const ELEMENTAL_SPELLS = {
  fire: {
    id: 'fire',
    slot: 1,
    name: 'Alev Oku',
    element: 'Ateş',
    color: '#ff8a3d',
    icon: `${S}icons/icon_fire.png`,
    mana: 20,
    cdMs: 2500,
    baseDamage: 36,
    burnDps: 8,
    desc: 'Hedefe hızla uçan animasyonlu alev oku fırlatır; çarpınca patlar ve düşmanı 3 sn Yakar.',
    unlockHint: 'Sönen Ocak Sv.3 + Kâhin\'in Ateş Mührü görevi',
  },
  water: {
    id: 'water',
    slot: 2,
    name: 'Buz Mızrağı',
    element: 'Su',
    color: '#62f2ff',
    icon: `${S}icons/icon_water.png`,
    mana: 25,
    cdMs: 4000,
    baseDamage: 30,
    slowMs: 3000,
    desc: 'Animasyonlu buz mızrağı fırlatır; çarpınca buz kristalleri saçar ve düşmanı 3 sn %60 Dondurur/Yavaşlatır.',
    unlockHint: 'Doğu Gölü Balıkçısı + Su Mührü',
  },
  earth: {
    id: 'earth',
    slot: 3,
    name: 'Toprak Dikeni',
    element: 'Toprak',
    color: '#8fd16a',
    icon: `${S}icons/icon_earth.png`,
    mana: 30,
    cdMs: 6000,
    baseDamage: 40,
    rootMs: 2000,
    armorMs: 4500,
    desc: 'Önündeki düşmanların altından kaya dikenleri çıkarır; alan hasarı verir, 2 sn Yere Sabitler ve sana kısa süreli Taş Zırh verir.',
    unlockHint: 'Batı Bataklığı Simyacısı / Avcı + Toprak Mührü',
  },
  air: {
    id: 'air',
    slot: 4,
    name: 'Fırtına Yıldırımı',
    element: 'Hava',
    color: '#c97dff',
    icon: `${S}icons/icon_air.png`,
    mana: 35,
    cdMs: 7000,
    baseDamage: 46,
    chains: 2,
    desc: 'En yakın düşmana gökten yıldırım indirir ve yakındaki 2 düşmana daha Zincirleme Şok sıçratır.',
    unlockHint: 'Büyücü Akademisi Sv.3 + Zindan 1. kat temizliği + Hava Mührü',
  },
};
export const ELEMENT_KEYS = ['fire', 'water', 'earth', 'air'];

// 5 Farklı Animasyonlu Düşman ve Boss
export const DUNGEON_ENEMIES = {
  wisp: {
    name: 'Gölge Ruhu',
    animKey: 'wisp',
    hp: 65,
    damage: 10,
    speed: 135,
    aggro: 380,
    sizeH: 82,
    ai: 'wisp',
    loot: { mana: 2, gold: 12 },
  },
  slime: {
    name: 'Bataklık Balçığı',
    animKey: 'slime',
    hp: 110,
    damage: 12,
    speed: 68,
    aggro: 320,
    sizeH: 76,
    ai: 'slime',
    loot: { herbs: 3, gold: 14, runes: 1 },
  },
  skeleton: {
    name: 'Kadim İskelet Savaşçı',
    animKey: 'skeleton',
    hp: 140,
    damage: 18,
    speed: 96,
    aggro: 350,
    sizeH: 98,
    ai: 'skeleton',
    loot: { gold: 20, runes: 2, ore: 3 },
  },
  cultist: {
    name: 'Yozlaşmış Tarikatçı',
    animKey: 'cultist',
    hp: 95,
    damage: 14,
    speed: 88,
    aggro: 430,
    sizeH: 96,
    ai: 'cultist',
    loot: { gold: 22, mana: 3, runes: 2 },
  },
  boss: {
    name: 'Yozlaşmış Orman Muhafızı',
    animKey: 'boss',
    hp: 650,
    damage: 26,
    speed: 80,
    aggro: 490,
    sizeH: 192,
    isBoss: true,
    ai: 'boss',
    loot: { gold: 120, mana: 8, runes: 8, relics: 3 },
  },
};
