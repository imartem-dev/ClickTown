export const STORAGE_KEY = "rapid-maker-auto-battler-v1";
export const INVENTORY_SIZE = 40;
export const PARTY_SIZE = 3;
export const MAX_LEVEL = 5;
export const ROMAN = ["", "I", "II", "III", "IV", "V"];
export const HERO_LEVEL_DAMAGE = [0, 1, 1.6, 2.4, 3.6, 5.4];

export const BALANCE = {
  enemy: {
    hpBase: 440,
    hpGrowth: 1.17,
    bossHpMultiplier: 2.8,
    strongBossHpMultiplier: 1.45,
  },
  economy: {
    goldBase: 14,
    goldGrowth: 1.11,
    bossGoldMultiplier: 2.5,
  },
  targets: {
    goodNormalTtk: [3, 7],
    goodBossTtk: [15, 30],
    badBuildSlowdown: [2, 2.5],
    brokenBuildSpeedup: [3, 8],
  },
  itemBudget: {
    alwaysDps: [0.2, 0.4],
    conditionalDps: [0.35, 0.8],
    procDps: [0.25, 0.55],
    conditionalProcDps: [0.5, 1.2],
    fullSetFinisherDps: [0.6, 2],
  },
  simulationProfiles: {
    bad: { dpsBase: 32, dpsGrowth: 1.177 },
    good: { dpsBase: 70, dpsGrowth: 1.177 },
    broken: { dpsBase: 280, dpsGrowth: 1.177 },
  },
  simulation: {
    managementSecondsPerStage: 25,
  },
};

export const ELEMENTS = {
  fire: { nameKey: "element.fire", color: "#ff6a3d", strong: "earth", weak: "water" },
  water: { nameKey: "element.water", color: "#58c7ff", strong: "fire", weak: "air" },
  earth: { nameKey: "element.earth", color: "#b6945b", strong: "air", weak: "fire" },
  air: { nameKey: "element.air", color: "#d6ec73", strong: "water", weak: "earth" },
};

export const ENEMY_ASSETS = {
  fire: ["enemy_fire_01.webp", "enemy_fire_02.webp", "enemy_fire_03.webp", "enemy_fire_04.webp", "enemy_fire_05.webp"],
  water: ["enemy_water_01.webp", "enemy_water_02.webp", "enemy_water_03.webp", "enemy_water_04.webp", "enemy_water_05.webp", "enemy_water_06.webp"],
  earth: ["enemy_earth_01.webp", "enemy_earth_02.webp", "enemy_earth_03.webp", "enemy_earth_04.webp", "enemy_earth_05.webp"],
  air: ["enemy_air_01.webp", "enemy_air_02.webp"],
};

export const HEROES = {
  swordman: {
    nameKey: "hero.swordman",
    icon: "heroes_icons/swordman.webp",
    baseDamage: 80,
    baseInterval: 2.5,
    mergeBonus: { type: "fourthHit", descriptionKey: "hero.bonus.swordman", values: [0, 0, 0.2, 0.4, 0.6, 0.8] },
    sprite: { sheet: "heroes/swrd_attack.webp", cols: 2, rows: 4, frames: 8, duration: 1200, frameWeights: [1, 1, 2, 1, 2, 1, 1, 2] },
  },
  archer: {
    nameKey: "hero.archer",
    icon: "heroes_icons/archer.webp",
    baseDamage: 56,
    baseInterval: 1.84,
    mergeBonus: { type: "attackSpeed", descriptionKey: "hero.bonus.archer", values: [0, 0, 0.05, 0.1, 0.15, 0.2] },
    sprite: { sheet: "heroes/arch_attack.webp", cols: 2, rows: 4, frames: 8, duration: 360, frameWeights: [1, 1, 1, 2, 2, 1, 1, 1] },
  },
  mage: {
    nameKey: "hero.mage",
    icon: "heroes_icons/mage.webp",
    baseDamage: 47,
    baseInterval: 2.16,
    mergeBonus: { type: "strongElement", descriptionKey: "hero.bonus.mage", values: [0, 0, 0.1, 0.2, 0.3, 0.4] },
    sprite: { sheet: "heroes/mag_attack.webp", cols: 2, rows: 4, frames: 7, duration: 460, frameWeights: [1, 1, 1, 1, 2, 2, 1] },
  },
};

export const CHESTS = {
  1: { nameKey: "chest.1", price: 120, rewards: 1, icon: "chests/chest_1.webp", atlasFrame: 0, sell: 18 },
  2: { nameKey: "chest.2", price: 320, rewards: 2, icon: "chests/chest_2.webp", atlasFrame: 1, sell: 42 },
  3: { nameKey: "chest.3", price: 800, rewards: 3, icon: "chests/chest_3.webp", atlasFrame: 2, sell: 90 },
  4: { nameKey: "chest.4", price: 1800, rewards: 4, icon: "chests/chest_4.webp", atlasFrame: 3, sell: 170 },
  5: { nameKey: "chest.5", price: 0, rewards: 5, icon: "chests/chest_4.webp", atlasFrame: 4, sell: 320 },
};

export const SHOP_LEVELS = [1, 2, 3, 4];
export const BAG_TABS = {
  loot: () => true,
  classes: (item) => item?.type === "hero",
  buffs: (item) => item?.type === "item",
  consumables: (item) => item?.type === "chest",
};
