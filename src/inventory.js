import { BUFF_LINES, BUFFS, CHESTS, HEROES, INVENTORY_SIZE, MAX_LEVEL, ROMAN } from "./data.js?v=hero-merge-v1";

export function createInventory(ctx) {
  function moveItem(source, target) {
    if (sameLocation(source, target)) return;
    if (target.container === "inventoryAuto") moveToInventory(source, firstFreeSlot());
    if (target.container === "inventory") moveToInventory(source, target.index);
    if (target.container === "heroSlot" || target.container === "cursorSlot") moveToBuffSlot(source, target);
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
    if (!current) {
      setItem(source, null);
      setItem({ container: "partyHero", party: partyIndex }, item);
      return;
    }

    if (canMerge(item, current)) {
      setItem(source, null);
      const row = ctx.state.partySlots[partyIndex];
      row.level += 1;
      row.cooldown = 0;
      row.tempoStacks = 0;
      row.attacks = 0;
      row.swordmanHits = 0;
      ctx.pendingMergePulse = { container: "partyHero", party: partyIndex };
      ctx.toast(ctx.t("toast.merged", { item: ctx.itemTitle(row), level: ROMAN[row.level] }));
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

  function moveToBuffSlot(source, target) {
    const item = getItem(source);
    if (!item || item.type !== "buff") {
      ctx.errorTooltip(ctx.t("error.onlyBuffs"));
      return;
    }
    if (!validateBuffPlacement(item, target, { ignoreSources: [source] })) return;
    const current = getItem(target);
    if (!current) {
      setItem(source, null);
      setItem(target, item);
      return;
    }
    if (canMerge(item, current)) {
      setItem(source, null);
      current.level += 1;
      ctx.pendingMergePulse = target;
      ctx.toast(ctx.t("toast.merged", { item: ctx.itemTitle(current), level: ROMAN[current.level] }));
      return;
    }
    if (canSwapBuffs(source, target, item, current)) {
      setItem(source, current);
      setItem(target, item);
      return;
    }
    if (current?.type === "buff" && !validateBuffPlacement(current, source, { ignoreSources: [source, target] })) return;
    ctx.errorTooltip(ctx.t("error.slotOccupied"));
  }

  function validateBuffPlacement(item, target, options = {}) {
    const silent = Boolean(options.silent);
    const ignored = options.ignoreSources || (options.ignoreSource ? [options.ignoreSource] : []);
    if (target.container === "inventory") return true;
    const buff = BUFFS[item.buffId];
    if (target.container === "cursorSlot" && buff.noCursor) {
      if (!silent) ctx.errorTooltip(ctx.t("error.buffWarriorsOnly"));
      return false;
    }
    if (target.container === "heroSlot" && buff.cursorOnly) {
      if (!silent) ctx.errorTooltip(ctx.t("error.commandClickCursorOnly"));
      return false;
    }
    if (target.container === "heroSlot" && !ctx.state.partySlots[target.party]?.heroId) {
      if (!silent) ctx.errorTooltip(ctx.t("error.placeHeroFirst"));
      return false;
    }
    if (rowHasSameBuff(target, item.buffId, ignored)) {
      if (!silent) ctx.errorTooltip(ctx.t("error.buffAlreadyInRow"));
      return false;
    }
    if (buff.category === "element" && rowHasOtherElement(target, item.buffId, ignored)) {
      if (!silent) ctx.errorTooltip(ctx.t("error.onlyOneElement"));
      return false;
    }
    return true;
  }

  function canSwapBuffs(source, target, item, current) {
    if (current?.type !== "buff") return false;
    const ignored = [source, target];
    return validateBuffPlacement(item, target, { silent: true, ignoreSources: ignored })
      && validateBuffPlacement(current, source, { silent: true, ignoreSources: ignored });
  }

  function canDropItem(item, target, options = {}) {
    if (!item) return false;
    if (target.container === "inventory" || target.container === "inventoryAuto") return true;
    if (target.container === "partySlot" || target.container === "partyHero") return item.type === "hero";
    if (target.container === "heroSlot" || target.container === "cursorSlot") {
      return item.type === "buff" && validateBuffPlacement(item, target, options);
    }
    return false;
  }

  function rowHasSameBuff(target, buffId, ignored = []) {
    const slots = target.container === "cursorSlot" ? ctx.state.cursorSlots : ctx.state.partySlots[target.party]?.slots || [];
    return slots.some((slotItem, index) => {
      if (!slotItem || isIgnoredSlot(target, index, ignored)) return false;
      return slotItem.type === "buff" && slotItem.buffId === buffId;
    });
  }

  function rowHasOtherElement(target, buffId, ignored = []) {
    const slots = target.container === "cursorSlot" ? ctx.state.cursorSlots : ctx.state.partySlots[target.party]?.slots || [];
    return slots.some((slotItem, index) => {
      if (!slotItem || isIgnoredSlot(target, index, ignored)) return false;
      return slotItem.type === "buff" && BUFFS[slotItem.buffId].category === "element" && slotItem.buffId !== buffId;
    });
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
    if (source.container === "inventory") ctx.state.inventory[source.index] = item;
    if (source.container === "cursorSlot") ctx.state.cursorSlots[source.slot] = item;
    if (source.container === "heroSlot" && ctx.state.partySlots[source.party]) {
      const row = ctx.state.partySlots[source.party];
      const hadTempo = row.slots.some((slotItem) => slotItem?.buffId === "tempo");
      row.slots[source.slot] = item;
      const hasTempo = row.slots.some((slotItem) => slotItem?.buffId === "tempo");
      if (hadTempo !== hasTempo) row.tempoStacks = 0;
    }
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
      tempoStacks: 0,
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
      tempoStacks: 0,
      attacks: 0,
      swordmanHits: 0,
    };
  }

  function canMerge(a, b) {
    if (!a || !b || a.type !== b.type || a.level >= MAX_LEVEL || b.level >= MAX_LEVEL) return false;
    if (a.type === "buff") return a.buffId === b.buffId && a.level === b.level;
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
      addToInventory(makeLoot());
      if (pulseIndex !== -1) rewardReveals.push({ container: "inventory", index: pulseIndex });
    }
    ctx.pendingChestRewardReveals = rewardReveals;
    ctx.selected = null;
    ctx.resetChestClick?.();
    ctx.toast(ctx.t("toast.chestOpened", { chest: ctx.t(CHESTS[item.level].nameKey), count: rewards }));
    ctx.render();
  }

  function makeLoot() {
    const pool = [
      ...Object.keys(HEROES).map((heroId) => ({ type: "hero", heroId })),
      ...BUFF_LINES.map((buff) => ({ type: "buff", buffId: buff.id })),
    ];
    const reward = randomOf(pool);
    if (reward.type === "hero") return ctx.stateStore.makeItem("hero", { heroId: reward.heroId, level: 1 });
    return ctx.stateStore.makeItem("buff", { buffId: reward.buffId, level: 1 });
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

  function randomOf(list) {
    return list[Math.floor(Math.random() * list.length)];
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
    validateBuffPlacement,
    sameLocation,
  };
}
