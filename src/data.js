export const STORAGE_KEY = "rapid-maker-auto-battler-v1";
export const INVENTORY_SIZE = 40;
export const PARTY_SIZE = 3;
export const MAX_LEVEL = 5;
export const ROMAN = ["", "I", "II", "III", "IV", "V"];
export const HERO_LEVEL_DAMAGE = [0, 1, 1.35, 1.8, 2.4, 3.2];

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
    baseDamage: 8,
    baseInterval: 2.5,
    mergeBonus: { type: "fourthHit", descriptionKey: "hero.bonus.swordman", values: [0, 0, 0.2, 0.4, 0.6, 0.8] },
    sprite: { sheet: "heroes/swrd_attack.webp", cols: 2, rows: 4, frames: 8, duration: 1200, frameWeights: [1, 1, 2, 1, 2, 1, 1, 2] },
  },
  archer: {
    nameKey: "hero.archer",
    icon: "heroes_icons/archer.webp",
    baseDamage: 5.6,
    baseInterval: 1.84,
    mergeBonus: { type: "attackSpeed", descriptionKey: "hero.bonus.archer", values: [0, 0, 0.05, 0.1, 0.15, 0.2] },
    sprite: { sheet: "heroes/arch_attack.webp", cols: 2, rows: 4, frames: 8, duration: 360, frameWeights: [1, 1, 1, 2, 2, 1, 1, 1] },
  },
  mage: {
    nameKey: "hero.mage",
    icon: "heroes_icons/mage.webp",
    baseDamage: 4.7,
    baseInterval: 2.16,
    mergeBonus: { type: "strongElement", descriptionKey: "hero.bonus.mage", values: [0, 0, 0.1, 0.2, 0.3, 0.4] },
    sprite: { sheet: "heroes/mag_attack.webp", cols: 2, rows: 4, frames: 7, duration: 460, frameWeights: [1, 1, 1, 1, 2, 2, 1] },
  },
};

export const CHESTS = {
  1: { nameKey: "chest.1", price: 50, rewards: 1, icon: "chests/chest_1.webp", sell: 18 },
  2: { nameKey: "chest.2", price: 120, rewards: 2, icon: "chests/chest_2.webp", sell: 42 },
  3: { nameKey: "chest.3", price: 250, rewards: 3, icon: "chests/chest_3.webp", sell: 90 },
  4: { nameKey: "chest.4", price: 450, rewards: 4, icon: "chests/chest_4.webp", sell: 170 },
  5: { nameKey: "chest.5", price: 0, rewards: 5, icon: "chests/chest_4.webp", sell: 320 },
};

export const BUFF_LINES = [
  { id: "fire", nameKey: "buff.fire", category: "element", icon: "fire" },
  { id: "water", nameKey: "buff.water", category: "element", icon: "water" },
  { id: "earth", nameKey: "buff.earth", category: "element", icon: "earth" },
  { id: "air", nameKey: "buff.air", category: "element", icon: "air" },
  { id: "double_hit", nameKey: "buff.double_hit", category: "attack", icon: "double_hit" },
  { id: "shrapnel", nameKey: "buff.shrapnel", category: "attack", icon: "shrapnel" },
  { id: "damage", nameKey: "buff.damage", category: "damage", icon: "damage" },
  { id: "pure_damage", nameKey: "buff.pure_damage", category: "damage", icon: "pure_damage" },
  { id: "crit_chance", nameKey: "buff.crit_chance", category: "damage", icon: "crit_chance" },
  { id: "crit_damage", nameKey: "buff.crit_damage", category: "damage", icon: "crit_damage" },
  { id: "boss_damage", nameKey: "buff.boss_damage", category: "damage", icon: "boss_damage" },
  { id: "execute", nameKey: "buff.execute", category: "damage", icon: "execute" },
  { id: "speed", nameKey: "buff.speed", category: "speed", icon: "speed", noCursor: true },
  { id: "tempo", nameKey: "buff.tempo", category: "speed", icon: "tempo", noCursor: true },
  { id: "clickTeam", nameKey: "buff.clickTeam", category: "click", icon: "clickTeam", cursorOnly: true },
  { id: "goldBonus", nameKey: "buff.goldBonus", category: "economy", icon: "goldBonus" },
];

export const BUFFS = Object.fromEntries(BUFF_LINES.map((buff) => [buff.id, buff]));
export const SHOP_LEVELS = [1, 2, 3, 4];
export const BAG_TABS = {
  loot: () => true,
  classes: (item) => item?.type === "hero",
  buffs: (item) => item?.type === "buff",
  consumables: (item) => item?.type === "chest",
};
