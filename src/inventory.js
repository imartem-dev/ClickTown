import { CHESTS, INVENTORY_SIZE, MAX_LEVEL, ROMAN } from "./data.js?v=hero-merge-v1";
import { ITEMS, isElementItem } from "./items.js?v=smart-rewards-v1";
import { rememberReward } from "./rewards.js?v=smart-rewards-v1";

export function createInventory(ctx) {
  function moveItem(source, target) {
    if (sameLocation(source, target)) return;
    if (target.container === "inventoryAuto") moveToInventory(source, firstFreeSlot());
    if (target.container === "inventory") moveToInventory(source, target.index);
    if (target.container === "heroSlot" || target.container === "cursorSlot") moveToItemSlot(source, target);
    if (target.container === "partyHero") moveToPartySlot(source, target.party);
    if (target.container === "partySlot") moveToPartySlot(source, target.party);
    flushRewardQueue();
    ctx.render();
  }

  function moveToInventory(source, index) {
    const item = getItem(source);
    if (!item) return;
    if (index < 0 || index >= INVENTORY_SIZE) {
      ctx.errorTooltip(ctx.t("error.inventoryNoSpace"));
      return;
    }
    const target = ctx.state.inventory[index];
    if (!target) {
      setItem(source, null);
      ctx.state.inventory[index] = item;
      ctx.selected = { container: "inventory", index };
      return;
    }
    if (canMerge(item, target)) {
      setItem(source, null);
      target.level += 1;
      target.state = {};
      ctx.telemetry?.log("merge", { type: target.type, itemId: target.itemId, level: target.level, location: "inventory" });
      ctx.pendingMergePulse = { container: "inventory", index };
      ctx.toast(ctx.t("toast.merged", { item: ctx.itemTitle(target), level: ROMAN[target.level] }));
      return;
    }
    if (source.container === "partyHero" && target.type !== "hero") {
      const freeIndex = firstFreeSlot();
      if (freeIndex !== -1) {
        setItem(source, null);
        ctx.state.inventory[freeIndex] = item;
        return;
      }
    }
    if (source.container === "inventory") {
      ctx.state.inventory[source.index] = target;
      ctx.state.inventory[index] = item;
      return;
    }
    if (source.container === "partyHero" && target.type === "hero") {
      setItem(source, target);
      ctx.state.inventory[index] = item;
      return;
    }
    ctx.errorTooltip(ctx.t("error.inventoryCellOccupied"));
  }

  function moveToPartySlot(source, partyIndex) {
    if (source.container === "partyHero" && source.party === partyIndex) return;
    const item = getItem(source);
    if (!item || item.type !== "hero") {
      ctx.errorTooltip(ctx.t("error.onlyHeroes"));
      return;
    }

    const current = getItem({ container: "partyHero", party: partyIndex });
    if (current && canMerge(item, current)) {
      setItem(source, null);
      const row = ctx.state.partySlots[partyIndex];
      row.level += 1;
      ctx.telemetry?.log("merge", { type: "hero", heroId: row.heroId, level: row.level, location: "party" });
      row.cooldown = 0;
      row.attacks = 0;
      row.swordmanHits = 0;
      ctx.pendingMergePulse = { container: "partyHero", party: partyIndex };
      ctx.toast(ctx.t("toast.merged", { item: ctx.itemTitle(row), level: ROMAN[row.level] }));
      return;
    }

    if (heroAlreadyInParty(item.heroId, source.container === "partyHero" ? [source.party] : [])) {
      ctx.errorTooltip(ctx.t("error.heroAlreadyInParty"));
      return;
    }

    if (!current) {
      setItem(source, null);
      setItem({ container: "partyHero", party: partyIndex }, item);
      return;
    }

    if (source.container === "inventory") {
      ctx.state.inventory[source.index] = current;
      setItem({ container: "partyHero", party: partyIndex }, item);
      return;
    }

    if (source.container === "partyHero") {
      setItem(source, current);
      setItem({ container: "partyHero", party: partyIndex }, item);
      return;
    }

    ctx.errorTooltip(ctx.t("error.partySlotOccupied"));
  }

  function moveToItemSlot(source, target) {
    const item = getItem(source);
    if (!item || item.type !== "item") {
      ctx.errorTooltip(ctx.t("error.onlyBuffs"));
      return;
    }
    if (!validateItemPlacement(item, target, { ignoreSources: [source] })) return;
    const current = getItem(target);
    if (!current) {
      setItem(source, null);
      setItem(target, item);
      ctx.telemetry?.log("item_equipped", { itemId: item.itemId, level: item.level, target: target.container });
      return;
    }
    if (canMerge(item, current)) {
      setItem(source, null);
      current.level += 1;
      current.state = {};
      ctx.telemetry?.log("merge", { type: "item", itemId: current.itemId, level: current.level, location: target.container });
      ctx.pendingMergePulse = target;
      ctx.toast(ctx.t("toast.merged", { item: ctx.itemTitle(current), level: ROMAN[current.level] }));
      return;
    }
    if (canSwapItems(source, target, item, current)) {
      setItem(source, current);
      setItem(target, item);
      ctx.telemetry?.log("item_equipped", { itemId: item.itemId, level: item.level, target: target.container });
      return;
    }
    if (current?.type === "item" && !validateItemPlacement(current, source, { ignoreSources: [source, target] })) return;
    ctx.errorTooltip(ctx.t("error.slotOccupied"));
  }

  function validateItemPlacement(item, target, options = {}) {
    const silent = Boolean(options.silent);
    const ignored = options.ignoreSources || (options.ignoreSource ? [options.ignoreSource] : []);
    if (target.container === "inventory") return true;
    const def = ITEMS[item.itemId];
    if (!def) return false;
    if (target.container === "heroSlot" && !ctx.state.partySlots[target.party]?.heroId) {
      if (!silent) ctx.errorTooltip(ctx.t("error.placeHeroFirst"));
      return false;
    }
    if (target.container === "cursorSlot" && def.effect?.type === "statModifier" && def.effect.stat === "attackSpeed") {
      if (!silent) ctx.errorTooltip(ctx.t("error.buffWarriorsOnly"));
      return false;
    }
    if (rowHasSameItem(target, item.itemId, ignored)) {
      if (!silent) ctx.errorTooltip(ctx.t("error.buffAlreadyInRow"));
      return false;
    }
    if (isElementItem(def) && rowHasOtherElement(target, item.itemId, ignored)) {
      if (!silent) ctx.errorTooltip(ctx.t("error.onlyOneElement"));
      return false;
    }
    return true;
  }

  function canSwapItems(source, target, item, current) {
    if (current?.type !== "item") return false;
    const ignored = [source, target];
    return validateItemPlacement(item, target, { silent: true, ignoreSources: ignored })
      && validateItemPlacement(current, source, { silent: true, ignoreSources: ignored });
  }

  function canDropItem(item, target, options = {}) {
    if (!item) return false;
    if (target.container === "inventory" || target.container === "inventoryAuto") return true;
    if (target.container === "partySlot" || target.container === "partyHero") {
      if (item.type !== "hero") return false;
      const current = getItem({ container: "partyHero", party: target.party });
      if (canMerge(item, current)) return true;
      return !heroAlreadyInParty(item.heroId, ignoredParties(options));
    }
    if (target.container === "heroSlot" || target.container === "cursorSlot") {
      return item.type === "item" && validateItemPlacement(item, target, options);
    }
    return false;
  }

  function rowHasSameItem(target, itemId, ignored = []) {
    const slots = target.container === "cursorSlot" ? ctx.state.cursorSlots : ctx.state.partySlots[target.party]?.slots || [];
    return slots.some((slotItem, index) => {
      if (!slotItem || isIgnoredSlot(target, index, ignored)) return false;
      return slotItem.type === "item" && slotItem.itemId === itemId;
    });
  }

  function rowHasOtherElement(target, itemId, ignored = []) {
    const slots = target.container === "cursorSlot" ? ctx.state.cursorSlots : ctx.state.partySlots[target.party]?.slots || [];
    return slots.some((slotItem, index) => {
      if (!slotItem || isIgnoredSlot(target, index, ignored)) return false;
      return slotItem.type === "item" && slotItem.itemId !== itemId && isElementItem(slotItem);
    });
  }

  function heroAlreadyInParty(heroId, ignoredParties = []) {
    return ctx.state.partySlots.some((row, index) => {
      if (ignoredParties.includes(index)) return false;
      return row?.heroId === heroId;
    });
  }

  function ignoredParties(options = {}) {
    const sources = options.ignoreSources || (options.ignoreSource ? [options.ignoreSource] : []);
    return sources
      .filter((source) => source?.container === "partyHero")
      .map((source) => source.party);
  }

  function isIgnoredSlot(target, index, ignored) {
    if (index === target.slot) return true;
    return ignored.some((source) => {
      if (!source) return false;
      if (target.container === "cursorSlot") return source.container === "cursorSlot" && source.slot === index;
      return source.container === "heroSlot" && source.party === target.party && source.slot === index;
    });
  }

  function getItem(source) {
    if (source.container === "inventory") return ctx.state.inventory[source.index];
    if (source.container === "cursorSlot") return ctx.state.cursorSlots[source.slot];
    if (source.container === "heroSlot") return ctx.state.partySlots[source.party]?.slots[source.slot];
    if (source.container === "partyHero") return heroItemFromRow(ctx.state.partySlots[source.party]);
    return null;
  }

  function setItem(source, item) {
    if (item?.type === "item") item.state ||= {};
    if (source.container === "inventory") ctx.state.inventory[source.index] = item;
    if (source.container === "cursorSlot") ctx.state.cursorSlots[source.slot] = item;
    if (source.container === "heroSlot" && ctx.state.partySlots[source.party]) ctx.state.partySlots[source.party].slots[source.slot] = item;
    if (source.container === "partyHero") setPartyHero(source.party, item);
  }

  function setPartyHero(partyIndex, item) {
    const row = ctx.state.partySlots[partyIndex];
    const slots = row?.slots || Array(4).fill(null);
    if (!item) {
      ctx.state.partySlots[partyIndex] = slots.some(Boolean) ? ctx.stateStore.createPartyRow(slots) : null;
      return;
    }
    const hero = ctx.stateStore.normalizeHeroUnit(item);
    ctx.state.partySlots[partyIndex] = {
      ...hero,
      slots,
      cooldown: 0,
      attacks: 0,
      swordmanHits: 0,
    };
  }

  function heroItemFromRow(row) {
    if (!row?.heroId) return null;
    return {
      id: row.id,
      type: "hero",
      heroId: row.heroId,
      level: row.level || 1,
      slots: Array(4).fill(null),
      cooldown: 0,
      attacks: 0,
      swordmanHits: 0,
    };
  }

  function canMerge(a, b) {
    if (!a || !b || a.type !== b.type || a.level >= MAX_LEVEL || b.level >= MAX_LEVEL) return false;
    if (a.type === "item") return a.itemId === b.itemId && a.level === b.level;
    if (a.type === "chest") return a.level === b.level;
    if (a.type === "hero") return a.heroId === b.heroId && a.level === b.level;
    return false;
  }

  function openSelectedChest() {
    if (ctx.selected?.container !== "inventory") return;
    openChest(ctx.selected.index);
  }

  function openChest(index) {
    const item = ctx.state.inventory[index];
    if (!item || item.type !== "chest") return;
    const rewards = CHESTS[item.level].rewards;
    if (freeSlots() + 1 < rewards) {
      ctx.errorTooltip(ctx.t("error.inventoryNotEnoughSpace"));
      return;
    }
    const cell = ctx.elements.inventory.querySelector(`[data-index="${index}"]`);
    ctx.pulseChestOpen(cell, item.level);
    ctx.state.inventory[index] = null;
    const rewardReveals = [];
    for (let i = 0; i < rewards; i += 1) {
      const pulseIndex = firstFreeSlot();
      addToInventory(makeLoot(item.level));
      if (pulseIndex !== -1) rewardReveals.push({ container: "inventory", index: pulseIndex });
    }
    ctx.pendingChestRewardReveals = rewardReveals;
    ctx.selected = null;
    ctx.resetChestClick?.();
    ctx.toast(ctx.t("toast.chestOpened", { chest: ctx.t(CHESTS[item.level].nameKey), count: rewards }));
    ctx.render();
  }

  function makeLoot(chestLevel) {
    const reward = ctx.rewards.makeChestLoot(chestLevel);
    const data = reward.type === "item"
      ? { source: "chest", chestLevel, rewardType: "item", ...ctx.rewards.itemDropInfo(reward.itemId) }
      : { source: "chest", chestLevel, rewardType: "hero", heroId: reward.heroId };
    ctx.telemetry?.log("chest_reward_shown", data);
    ctx.telemetry?.log("reward_taken", data);
    if (reward.type === "hero") return ctx.stateStore.makeItem("hero", { heroId: reward.heroId, level: 1 });
    rememberReward(ctx.state, reward.itemId);
    return ctx.stateStore.makeItem("item", { itemId: reward.itemId, level: 1, state: {} });
  }

  function sellSelected() {
    if (!ctx.selected) return;
    sellItem(ctx.selected);
  }

  function sellItem(source) {
    const item = getItem(source);
    if (!item || item.type === "hero") return;
    const price = sellPrice(item);
    const title = ctx.itemTitle(item);
    ctx.telemetry?.log("item_sold", { type: item.type, itemId: item.itemId, heroId: item.heroId, level: item.level });
    setItem(source, null);
    ctx.state.gold += price;
    ctx.selected = null;
    ctx.toast(ctx.t("toast.sold", { item: title, price }));
    flushRewardQueue();
    ctx.render();
  }

  function sellPrice(item) {
    if (item.type === "chest") return CHESTS[item.level].sell;
    return Math.round(10 * Math.pow(2, item.level - 1));
  }

  function addToInventory(item) {
    const index = firstFreeSlot();
    if (index === -1) {
      ctx.state.rewardQueue.push(item);
      return false;
    }
    ctx.state.inventory[index] = item;
    return true;
  }

  function flushRewardQueue() {
    while (ctx.state.rewardQueue.length && firstFreeSlot() !== -1) {
      addToInventory(ctx.state.rewardQueue.shift());
    }
  }

  function firstFreeSlot() {
    return ctx.state.inventory.findIndex((item) => !item);
  }

  function freeSlots() {
    return ctx.state.inventory.filter((item) => !item).length;
  }

  function sameLocation(a, b) {
    return a.container === b.container && a.index === b.index && a.hero === b.hero && a.party === b.party && a.slot === b.slot;
  }
  return {
    addToInventory,
    canMerge,
    canDropItem,
    firstFreeSlot,
    flushRewardQueue,
    freeSlots,
    getItem,
    moveItem,
    openChest,
    openSelectedChest,
    sellItem,
    sellSelected,
    setItem,
    validateItemPlacement,
    sameLocation,
  };
}
