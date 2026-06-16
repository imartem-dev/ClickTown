import { BALANCE, CHESTS, ENEMY_ASSETS, HEROES, INVENTORY_SIZE, MAX_LEVEL, PARTY_SIZE, STORAGE_KEY } from "./data.js?v=balance-v1";
import { ITEMS } from "./items.js?v=smart-rewards-v1";

export function createStateStore() {
  let idSeed = Date.now();
  let saveQueued = false;

  function initState() {
    const state = loadState() || createInitialState();
    idSeed = state.idSeed || idSeed;
    return state;
  }

  function createInitialState() {
    idSeed = Date.now();
    const initial = {
      idSeed,
      gold: 80,
      stage: 1,
      inventory: Array(INVENTORY_SIZE).fill(null),
      heroes: {},
      partySlots: Array(PARTY_SIZE).fill(null),
      cursorSlots: Array(4).fill(null),
      enemy: null,
      rewardQueue: [],
      recentRewards: [],
      shop: { itemRotation: [], rotationStage: 0, pinCount: 0 },
      clickCount: 0,
    };
    Object.keys(HEROES).forEach((id) => {
      initial.heroes[id] = { unlocked: false, slots: Array(4).fill(null), cooldown: 0, attacks: 0 };
    });
    initial.inventory[0] = makeItem("hero", { heroId: "swordman", level: 1 });
    initial.inventory[1] = makeItem("chest", { level: 1 });
    initial.inventory[2] = makeItem("item", { itemId: "item_37", level: 1, state: {} });
    initial.enemy = createEnemy(initial.stage);
    return initial;
  }

  function makeItem(type, data) {
    idSeed += 1;
    const item = { id: `item-${idSeed}`, type, ...data };
    return type === "hero" ? normalizeHeroUnit(item) : item;
  }

  function createEnemy(stage) {
    const cycle = ["fire", "water", "earth", "air"];
    const element = stage < 4 ? null : cycle[(stage - 4) % cycle.length];
    const visualElement = element || cycle[stage % cycle.length];
    const assets = ENEMY_ASSETS[visualElement];
    const boss = stage % 10 === 0;
    const strongBoss = stage % 30 === 0;
    const hpBase = Math.round(BALANCE.enemy.hpBase * Math.pow(BALANCE.enemy.hpGrowth, stage - 1));
    const maxHp = Math.round(hpBase * (strongBoss ? BALANCE.enemy.strongBossHpMultiplier : boss ? BALANCE.enemy.bossHpMultiplier : 1));
    return {
      maxHp,
      hp: maxHp,
      element,
      visualElement,
      image: `enemies/${assets[(stage - 1) % assets.length]}`,
      boss,
      strongBoss,
      status: null,
      statusUntil: 0,
      burnDps: 0,
      statusUses: 0,
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !saved.inventory) return null;
      const hadPartySlots = Array.isArray(saved.partySlots);
      saved.heroes ||= {};
      Object.keys(HEROES).forEach((id) => {
        saved.heroes[id] ||= { unlocked: false, slots: Array(4).fill(null), cooldown: 0, attacks: 0 };
        saved.heroes[id].slots ||= Array(4).fill(null);
        saved.heroes[id].cooldown ||= 0;
        saved.heroes[id].attacks ||= 0;
      });
      if (containsLegacyBuff(saved)) return null;
      saved.inventory = normalizeInventory(saved.inventory);
      saved.partySlots = normalizePartySlots(saved);
      if (!hadPartySlots) migrateLegacyHeroItems(saved);
      saved.cursorSlots ||= Array(4).fill(null);
      saved.cursorSlots = saved.cursorSlots.slice(0, 4);
      while (saved.cursorSlots.length < 4) saved.cursorSlots.push(null);
      saved.rewardQueue ||= [];
      saved.recentRewards = normalizeRecentRewards(saved.recentRewards);
      saved.shop = normalizeShopState(saved.shop);
      delete saved.log;
      saved.enemy ||= createEnemy(saved.stage || 1);
      return saved;
    } catch {
      return null;
    }
  }

  function queueSave(state) {
    if (saveQueued) return;
    saveQueued = true;
    requestAnimationFrame(() => {
      saveQueued = false;
      state.idSeed = idSeed;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    });
  }

  function normalizeInventory(inventory) {
    const normalized = Array.isArray(inventory) ? inventory.slice(0, INVENTORY_SIZE) : [];
    while (normalized.length < INVENTORY_SIZE) normalized.push(null);
    return normalized.map(normalizeInventoryItem);
  }

  function normalizeRecentRewards(recentRewards) {
    return Array.isArray(recentRewards)
      ? recentRewards.filter((entry) => entry?.itemId).slice(0, 8)
      : [];
  }

  function normalizeShopState(shop) {
    const itemRotation = Array.isArray(shop?.itemRotation)
      ? shop.itemRotation.slice(0, 6).map(normalizeShopOffer)
      : [];
    return {
      itemRotation,
      rotationStage: Number(shop?.rotationStage) || 0,
      pinCount: Number(shop?.pinCount) || 0,
    };
  }

  function normalizeShopOffer(offer) {
    if (!offer) return null;
    if (offer.type === "item" && !ITEMS[offer.itemId]) return null;
    if (offer.type === "item" && ITEMS[offer.itemId]?.lootMeta?.retired) return null;
    if (offer.type === "hero" && !HEROES[offer.heroId]) return null;
    return {
      type: offer.type,
      itemId: offer.itemId,
      heroId: offer.heroId,
      price: Number(offer.price) || 0,
      slotRole: offer.slotRole || "wildcard",
      pinned: Boolean(offer.pinned),
      purchased: Boolean(offer.purchased),
      shown: Boolean(offer.shown),
    };
  }

  function normalizeInventoryItem(item) {
    if (!item) return null;
    if (item.type === "hero") return normalizeHeroUnit(item);
    if (item.type === "chest" && !CHESTS[item.level]) item.level = 1;
    if (item.type === "buff" || item.buffId) return null;
    if (item.type === "item") {
      if (!ITEMS[item.itemId]) return null;
      item.state ||= {};
    }
    if (item.level == null) item.level = 1;
    return item;
  }

  function normalizePartySlots(saved) {
    const slots = Array.isArray(saved.partySlots) ? saved.partySlots.slice(0, PARTY_SIZE).map(normalizePartyRow) : [];
    while (slots.length < PARTY_SIZE) slots.push(null);
    return slots;
  }

  function migrateLegacyHeroItems(saved) {
    const unlocked = Object.keys(HEROES).filter((heroId) => saved.heroes?.[heroId]?.unlocked);
    const heroIds = unlocked.length ? unlocked : ["swordman"];
    heroIds.forEach((heroId) => {
      const exists = saved.inventory.some((item) => item?.type === "hero" && item.heroId === heroId);
      if (exists) return;
      const index = saved.inventory.findIndex((item) => !item);
      if (index !== -1) saved.inventory[index] = makeItem("hero", { heroId, level: 1 });
    });
  }

  function normalizeHeroUnit(unit) {
    if (!unit || unit.type && unit.type !== "hero") return null;
    const heroId = HEROES[unit.heroId] ? unit.heroId : "swordman";
    const normalized = {
      ...unit,
      id: unit.id || `hero-${heroId}-${Date.now()}`,
      type: "hero",
      heroId,
      level: clampLevel(unit.level || 1),
      slots: Array.isArray(unit.slots) ? unit.slots.slice(0, 4).map(normalizeInventoryItem) : Array(4).fill(null),
      cooldown: unit.cooldown || 0,
      attacks: unit.attacks || 0,
      swordmanHits: unit.swordmanHits || 0,
    };
    while (normalized.slots.length < 4) normalized.slots.push(null);
    return normalized;
  }

  function normalizePartyRow(row) {
    if (!row) return null;
    if (row.heroId) return normalizeHeroUnit(row);
    const slots = Array.isArray(row.slots) ? row.slots.slice(0, 4).map(normalizeInventoryItem) : Array(4).fill(null);
    while (slots.length < 4) slots.push(null);
    if (!slots.some(Boolean)) return null;
    return {
      id: row.id || `party-row-${Date.now()}`,
      type: "partyRow",
      heroId: null,
      level: 1,
      slots,
      cooldown: 0,
      attacks: 0,
      swordmanHits: 0,
    };
  }

  function createPartyRow(slots = Array(4).fill(null)) {
    return normalizePartyRow({ type: "partyRow", heroId: null, slots }) || {
      id: `party-row-${Date.now()}`,
      type: "partyRow",
      heroId: null,
      level: 1,
      slots: Array(4).fill(null),
      cooldown: 0,
      attacks: 0,
      swordmanHits: 0,
    };
  }

  function clampLevel(level) {
    return Math.max(1, Math.min(MAX_LEVEL, Number(level) || 1));
  }

  function containsLegacyBuff(saved) {
    const visit = (value) => {
      if (!value || typeof value !== "object") return false;
      if (value.type === "buff" || value.buffId) return true;
      if (Array.isArray(value)) return value.some(visit);
      return Object.values(value).some(visit);
    };
    return visit(saved.inventory) || visit(saved.partySlots) || visit(saved.cursorSlots) || visit(saved.heroes);
  }

  return {
    initState,
    createInitialState,
    createEnemy,
    makeItem,
    createPartyRow,
    normalizeHeroUnit,
    normalizePartyRow,
    queueSave,
  };
}
