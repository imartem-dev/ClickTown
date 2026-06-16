import { HEROES } from "./data.js?v=hero-merge-v1";
import { ITEM_LINES, ITEMS, isElementItem, itemTags } from "./items.js?v=hero-merge-v1";

const PHASES = ["early", "mid", "late"];
const ROLE_WEIGHTS = {
  early: { foundation: 42, source: 35, bridge: 8, payoff: 1, finisher: 0, wildcard: 14 },
  mid: { foundation: 14, source: 15, bridge: 30, payoff: 24, finisher: 3, wildcard: 14 },
  late: { foundation: 8, source: 8, bridge: 18, payoff: 34, finisher: 20, wildcard: 12 },
};
const SHOP_SLOTS = ["foundation_source", "foundation_source", "contextual", "wildcard", "set_bridge", "hero_merge"];
const ELEMENT_STATUS = { fire: "burn", water: "freeze", earth: "stone", air: "shock" };

export function createRewardGenerator(ctx) {
  function makeChestLoot(chestLevel = 1) {
    const phase = rewardPhase(chestLevel);
    if (Math.random() < heroLaneChance(phase)) return makeHeroReward();
    return makeItemReward({ phase, role: chooseRole(phase), source: "chest" });
  }

  function buildShopRotation(previous = []) {
    const phase = rewardPhase(1);
    const rotation = [];
    const usedItemIds = new Set();
    previous.forEach((offer, index) => {
      if (!offer?.pinned || offer.purchased) return;
      rotation[index] = { ...offer, pinned: true, purchased: false };
      if (offer.itemId) usedItemIds.add(offer.itemId);
    });

    SHOP_SLOTS.forEach((slotRole, index) => {
      if (rotation[index]) return;
      const offer = shopOfferForSlot(slotRole, phase, usedItemIds);
      rotation[index] = offer ? { ...offer, slotRole, pinned: false, purchased: false } : { slotRole, purchased: true, pinned: false };
      if (offer?.itemId) usedItemIds.add(offer.itemId);
    });
    return rotation;
  }

  function itemRelevance(itemId) {
    const def = ITEMS[itemId];
    if (!def) return "neutral";
    return relevanceFor(def, buildContext()).state;
  }

  function itemDropInfo(itemId) {
    const def = ITEMS[itemId];
    const meta = def?.lootMeta || {};
    return {
      itemId,
      role: meta.role || "wildcard",
      phase: meta.phase || "early",
      relevance: itemRelevance(itemId),
      setId: meta.setId || null,
      setStep: meta.setStep || null,
      supports: meta.supports || [],
      prerequisites: meta.prerequisites || [],
    };
  }

  function makeHeroReward() {
    const heroIds = Object.keys(HEROES);
    const heroId = heroIds[Math.floor(Math.random() * heroIds.length)];
    return { type: "hero", heroId };
  }

  function makeItemReward({ phase, role, source, excludeItemIds = new Set() }) {
    const context = buildContext();
    const candidates = weightedItems({ phase, role, context, excludeItemIds, source });
    const item = weightedRandom(candidates) || fallbackItem(excludeItemIds);
    return { type: "item", itemId: item.id };
  }

  function shopOfferForSlot(slotRole, phase, usedItemIds) {
    if (slotRole === "hero_merge" && Math.random() < 0.35) {
      const reward = makeHeroReward();
      return { type: "hero", heroId: reward.heroId, price: 180 };
    }
    const role = shopRole(slotRole, phase);
    const reward = makeItemReward({ phase, role, source: "shop", excludeItemIds: usedItemIds });
    const def = ITEMS[reward.itemId];
    if (!def) return null;
    return { type: "item", itemId: reward.itemId, price: itemShopPrice(def) };
  }

  function shopRole(slotRole, phase) {
    if (slotRole === "foundation_source") return weightedRandom([
      { value: "foundation", weight: 1 },
      { value: "source", weight: 1 },
    ]);
    if (slotRole === "contextual") {
      const context = buildContext();
      const hasSignals = context.equippedSignals.size || context.futureSignals.size;
      return hasSignals ? weightedRandom([
        { value: "bridge", weight: 1 },
        { value: "payoff", weight: 1 },
      ]) : "source";
    }
    if (slotRole === "set_bridge") return weightedRandom([
      { value: "bridge", weight: 1 },
      { value: "source", weight: phase === "early" ? 1 : 0.35 },
      { value: "finisher", weight: phase === "late" ? 0.7 : 0.05 },
    ]);
    if (slotRole === "hero_merge") return "foundation";
    return "wildcard";
  }

  function itemShopPrice(def) {
    const prices = { foundation: 110, source: 135, bridge: 165, payoff: 210, finisher: 280, wildcard: 150 };
    return prices[def.lootMeta?.role] || 150;
  }

  function weightedItems({ phase, role, context, excludeItemIds, source }) {
    return ITEM_LINES
      .filter((item) => !excludeItemIds.has(item.id) && !item.lootMeta?.retired)
      .map((item) => ({ value: item, weight: itemWeight(item, { phase, role, context, source }) }))
      .filter((entry) => entry.weight > 0);
  }

  function itemWeight(item, { phase, role, context, source }) {
    const meta = item.lootMeta || {};
    if (meta.retired) return 0;
    let weight = meta.baseWeight || 1;
    if (role !== "wildcard" && meta.role !== role) weight *= 0.08;
    if (role === "wildcard" && meta.role === "finisher") weight *= 0.4;

    const phaseDelta = PHASES.indexOf(phase) - PHASES.indexOf(meta.phase || "early");
    if (phaseDelta < 0) return 0;
    if (phaseDelta > 1 && meta.role === "foundation") weight *= 0.65;

    const relevance = relevanceFor(item, context);
    if (relevance.state === "dead") weight *= 0.03;
    if (relevance.state === "future") weight *= 0.8;
    if (relevance.state === "active") weight *= 2;

    const supportHits = (meta.supports || []).filter((tag) => context.equippedSignals.has(tag)).length;
    if (supportHits) weight *= 1 + Math.min(0.75, supportHits * 0.25);
    const futureHits = (meta.supports || []).filter((tag) => context.futureSignals.has(tag)).length;
    if (futureHits) weight *= 1.15;

    if (context.recentItemIds.has(item.id)) weight *= 0.12;
    if (context.recentFamilies.has(item.family)) weight *= 0.55;
    return weight * (1 + (meta.immediateValue || 0) * 0.15);
  }

  function relevanceFor(item, context) {
    const prereqs = item.lootMeta?.prerequisites || [];
    if (!prereqs.length) return { state: "active" };
    let hasFuture = false;
    for (const prereq of prereqs) {
      if (context.activePrereqs.has(prereq)) continue;
      if (context.futurePrereqs.has(prereq)) {
        hasFuture = true;
        continue;
      }
      return { state: "dead" };
    }
    return { state: hasFuture ? "future" : "active" };
  }

  function buildContext() {
    const equippedItems = equippedItemInstances();
    const buildAroundInventory = inventoryBuildAroundItems();
    const activePrereqs = new Set();
    const futurePrereqs = new Set();
    const equippedSignals = new Set();
    const futureSignals = new Set();

    equippedItems.forEach(({ item, def }) => addItemSignals(item, def, activePrereqs, futurePrereqs, equippedSignals, true));
    buildAroundInventory.forEach(({ item, def }) => addItemSignals(item, def, activePrereqs, futurePrereqs, futureSignals, false));

    const recent = ctx.state.recentRewards || [];
    const recentItemIds = new Set(recent.map((entry) => entry.itemId).filter(Boolean));
    const recentFamilies = new Set(recent.map((entry) => ITEMS[entry.itemId]?.family).filter(Boolean));
    return { activePrereqs, futurePrereqs, equippedSignals, futureSignals, recentItemIds, recentFamilies };
  }

  function addItemSignals(item, def, activePrereqs, futurePrereqs, signals, equipped) {
    itemTags(def).forEach((tag) => signals.add(tag));
    signals.add(def.family);
    if (isElementItem(def)) {
      const element = def.effect.element;
      const level = item.level || 1;
      signals.add(element);
      signals.add("element");
      futurePrereqs.add("element_source");
      if (equipped) activePrereqs.add("element_source");
      if (level >= 3) {
        futurePrereqs.add(`${element}_t3`);
        futurePrereqs.add(`${ELEMENT_STATUS[element]}_source`);
      }
      if (equipped && level >= 4) {
        activePrereqs.add(`${element}_t4`);
        activePrereqs.add(`${ELEMENT_STATUS[element]}_source`);
        signals.add(ELEMENT_STATUS[element]);
      }
    }
    if (def.lootMeta?.setId && def.lootMeta?.setStep) {
      const prereq = `${def.lootMeta.setId}_step_${def.lootMeta.setStep}`;
      if (equipped) activePrereqs.add(prereq);
      futurePrereqs.add(prereq);
      signals.add(def.lootMeta.setId);
    }
    if (signals.has("crit")) {
      futurePrereqs.add("crit_source");
      if (equipped) activePrereqs.add("crit_source");
    }
    if (signals.has("proc")) {
      futurePrereqs.add("proc_source");
      if (equipped) activePrereqs.add("proc_source");
    }
  }

  function equippedItemInstances() {
    const result = [];
    const add = (item) => {
      if (item?.type !== "item") return;
      const def = ITEMS[item.itemId];
      if (def) result.push({ item, def });
    };
    ctx.state.cursorSlots?.forEach(add);
    ctx.state.partySlots?.forEach((row) => row?.slots?.forEach(add));
    return result;
  }

  function inventoryBuildAroundItems() {
    const result = [];
    ctx.state.inventory?.forEach((item) => {
      if (item?.type !== "item") return;
      const def = ITEMS[item.itemId];
      if (!def) return;
      const meta = def.lootMeta || {};
      const isBuildAround = isElementItem(def) && item.level >= 3
        || meta.role === "source"
        || (meta.setId && meta.setStep === 1);
      if (isBuildAround) result.push({ item, def });
    });
    return result;
  }

  function rewardPhase(chestLevel = 1) {
    const stageRank = ctx.state.stage >= 16 ? 2 : ctx.state.stage >= 6 ? 1 : 0;
    const chestRank = chestLevel >= 4 ? 2 : chestLevel >= 2 ? 1 : 0;
    return PHASES[Math.max(stageRank, chestRank)];
  }

  function heroLaneChance(phase) {
    return { early: 0.22, mid: 0.16, late: 0.12 }[phase] || 0.16;
  }

  function chooseRole(phase) {
    const weights = ROLE_WEIGHTS[phase] || ROLE_WEIGHTS.early;
    return weightedRandom(Object.entries(weights).map(([value, weight]) => ({ value, weight })));
  }

  function fallbackItem(excludeItemIds) {
    return ITEM_LINES.find((item) => !excludeItemIds.has(item.id) && !item.lootMeta?.retired && item.lootMeta?.role === "foundation")
      || ITEM_LINES.find((item) => !excludeItemIds.has(item.id) && !item.lootMeta?.retired)
      || ITEM_LINES[0];
  }

  return {
    buildShopRotation,
    itemDropInfo,
    itemRelevance,
    itemShopPrice,
    makeChestLoot,
  };
}

export function rememberReward(state, itemId) {
  if (!itemId) return;
  state.recentRewards ||= [];
  state.recentRewards.unshift({ itemId, atStage: state.stage, at: Date.now() });
  state.recentRewards = state.recentRewards.slice(0, 8);
}

function weightedRandom(entries) {
  const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight || 0), 0);
  if (total <= 0) return entries[0]?.value || null;
  let roll = Math.random() * total;
  for (const entry of entries) {
    roll -= Math.max(0, entry.weight || 0);
    if (roll <= 0) return entry.value;
  }
  return entries[entries.length - 1]?.value || null;
}
