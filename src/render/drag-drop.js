import { BAG_TABS, BUFFS } from "../data.js?v=hero-merge-v1";

export function createDragDrop(ctx, api) {
  function attachDrop(node, target) {
    node.addEventListener("click", (event) => {
      if (!ctx.selected || target.container === "sell" || ctx.inventory.sameLocation(ctx.selected, target)) return;
      event.stopPropagation();
      const selectedItem = ctx.inventory.getItem(ctx.selected);
      const targetItem = ctx.inventory.getItem(target);
      if (target.container === "partySlot" && selectedItem?.type === "hero") {
        ctx.inventory.moveItem(ctx.selected, target);
        return;
      }
      if (target.container !== "inventory" && !targetItem && ctx.inventory.canDropItem(selectedItem, target, { silent: true })) {
        ctx.inventory.moveItem(ctx.selected, target);
        return;
      }
      if (targetItem && ctx.inventory.canMerge(selectedItem, targetItem)) {
        ctx.inventory.moveItem(ctx.selected, target);
        return;
      }
      ctx.selected = null;
      if (target.container !== "inventory" && !ctx.inventory.canDropItem(selectedItem, target, { silent: true })) {
        api.errorTooltip(invalidDropMessage(selectedItem, target), event);
      } else if (targetItem) {
        api.errorTooltip(ctx.t("error.itemsDoNotMerge"), event);
      }
      api.render();
    });
    node.addEventListener("dragover", (event) => {
      event.preventDefault();
      handleSlotDragOver(event, node, target);
    });
    node.addEventListener("dragleave", () => {
      node.classList.remove("drop-invalid");
      api.hideTooltip();
    });
    node.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const source = parseDrag(event);
      ctx.dropHandled = true;
      clearDragFeedback();
      if (source) ctx.inventory.moveItem(source, target);
    });
  }

  function showDragTargets(source) {
    clearDragFeedback({ keepDragState: true });
    const item = ctx.inventory.getItem(source);
    if (!item) return;
    if (item.type === "hero") {
      ctx.elements.build.querySelectorAll('.owner-slot[data-owner]:not([data-owner="cursor"])').forEach((slot) => {
        const party = Number(slot.dataset.owner);
        if (!ctx.state.partySlots[party]?.heroId) markDragTarget(slot, "available");
      });
      return;
    }
    if (item.type !== "buff") return;
    ctx.state.partySlots.forEach((row, partyIndex) => {
      if (!row?.heroId || row.slots.some((slotItem) => slotItem?.buffId === item.buffId)) return;
      const slot = firstAvailableBuffSlot(item, row.slots, (index) => ({ container: "heroSlot", party: partyIndex, slot: index }));
      if (slot !== -1) {
        const node = ctx.elements.build.querySelector(`.buff-slot[data-source-key="party-${partyIndex}"][data-slot="${slot}"]`);
        if (node) markDragTarget(node, "available");
      }
    });
    if (!ctx.state.cursorSlots.some((slotItem) => slotItem?.buffId === item.buffId)) {
      const cursorSlot = firstAvailableBuffSlot(item, ctx.state.cursorSlots, (index) => ({ container: "cursorSlot", slot: index }));
      if (cursorSlot !== -1) {
        const node = ctx.elements.build.querySelector(`.buff-slot[data-source-key="cursor"][data-slot="${cursorSlot}"]`);
        if (node) markDragTarget(node, "available");
      }
    }
  }

  function firstAvailableBuffSlot(item, slots, targetForIndex) {
    for (let slot = 0; slot < slots.length; slot += 1) {
      if (slots[slot]) continue;
      if (ctx.inventory.canDropItem(item, targetForIndex(slot), { silent: true })) return slot;
    }
    return -1;
  }

  function handleSlotDragOver(event, node, target) {
    clearHoverFeedback();
    const item = ctx.dragItem;
    if (!item) return;
    event.dataTransfer.dropEffect = "move";
    if (target.container === "sell") return;
    if (item.type === "hero" && (target.container === "heroSlot" || target.container === "cursorSlot")) {
      markDragTarget(node, "invalid");
      api.showTooltip(event, ctx.t("tooltip.cannotPut"), ctx.t("error.onlyBuffs"));
      return;
    }
    if (item.type === "buff" && target.container === "partySlot") {
      markDragTarget(node, "invalid");
      api.showTooltip(event, ctx.t("tooltip.cannotPut"), ctx.t("error.onlyHeroes"));
      return;
    }
    if (!ctx.inventory.canDropItem(item, target, { silent: true })) {
      markDragTarget(node, "invalid");
      api.showTooltip(event, ctx.t("tooltip.cannot"), invalidDropMessage(item, target));
    }
  }

  function invalidDropMessage(item, target) {
    if (item?.type === "hero" && (target.container === "heroSlot" || target.container === "cursorSlot")) return ctx.t("error.onlyBuffs");
    if (item?.type === "buff" && target.container === "partySlot") return ctx.t("error.onlyHeroes");
    if (item?.type === "buff" && target.container === "heroSlot" && !ctx.state.partySlots[target.party]?.heroId) return ctx.t("error.placeHeroFirst");
    if (item?.type === "buff" && target.container === "cursorSlot" && BUFFS[item.buffId]?.noCursor) return ctx.t("error.buffWarriorsOnly");
    if (item?.type === "buff" && target.container === "heroSlot" && BUFFS[item.buffId]?.cursorOnly) return ctx.t("error.commandClickCursorOnly");
    return ctx.t("error.itemCannotBePlaced");
  }

  function handleItemDragOver(event, targetSource, targetNode) {
    if (!ctx.dragSource || !ctx.dragItem || ctx.inventory.sameLocation(ctx.dragSource, targetSource)) return;
    event.preventDefault();
    event.stopPropagation();
    clearHoverFeedback();
    const targetItem = ctx.inventory.getItem(targetSource);
    if (!targetItem) return;
    const state = itemHoverState(ctx.dragSource, targetSource, ctx.dragItem, targetItem);
    markItemHover(ctx.dragSource, targetNode, state);
    if (state === "invalid") api.showTooltip(event, ctx.t("tooltip.cannot"), ctx.t("error.itemsDoNotMerge"));
  }

  function itemHoverState(source, target, sourceItem, targetItem) {
    if (ctx.inventory.canMerge(sourceItem, targetItem)) return "merge";
    if (canHeroSlotExchange(source, target, sourceItem, targetItem)) return "available";
    if (canBuffSlotExchange(source, target, sourceItem, targetItem)) return "available";
    return "invalid";
  }

  function canHeroSlotExchange(source, target, sourceItem, targetItem) {
    if (sourceItem?.type !== "hero" || targetItem?.type !== "hero") return false;
    return source.container === "partyHero" || target.container === "partyHero";
  }

  function canBuffSlotExchange(source, target, sourceItem, targetItem) {
    if (sourceItem?.type !== "buff" || targetItem?.type !== "buff") return false;
    if (!isBuffSlotSource(source) && !isBuffSlotSource(target)) return false;
    const ignored = [source, target];
    return ctx.inventory.canDropItem(sourceItem, target, { silent: true, ignoreSources: ignored })
      && ctx.inventory.canDropItem(targetItem, source, { silent: true, ignoreSources: ignored });
  }

  function markDragTarget(node, state) {
    node.classList.toggle("drop-available", state === "available");
    node.classList.toggle("drop-invalid", state === "invalid");
  }

  function markItemHover(source, targetNode, state) {
    const sourceNode = api.itemElement(source);
    const className = state === "merge" ? "item-merge" : state === "available" ? "item-available" : "item-invalid";
    sourceNode?.classList.add(className);
    targetNode.classList.add(className);
  }

  function clearHoverFeedback() {
    ctx.elements.gameShell.querySelectorAll(".item-merge, .item-available, .item-invalid").forEach((node) => {
      node.classList.remove("item-merge", "item-available", "item-invalid");
    });
    ctx.elements.gameShell.querySelectorAll(".drop-invalid").forEach((node) => node.classList.remove("drop-invalid"));
    api.hideTooltip();
  }

  function clearDragFeedback(options = {}) {
    ctx.elements.gameShell.querySelectorAll(".drop-available, .drop-invalid, .drop-ok, .item-merge, .item-available, .item-invalid").forEach((node) => {
      node.classList.remove("drop-available", "drop-invalid", "drop-ok", "item-merge", "item-available", "item-invalid");
    });
    api.hideTooltip();
    if (!options.keepDragState) {
      ctx.dragSource = null;
      ctx.dragItem = null;
      ctx.dragHoverTarget = null;
    }
  }

  function parseDrag(event) {
    try {
      return JSON.parse(event.dataTransfer.getData("application/json"));
    } catch {
      return null;
    }
  }

  function openBagForDrag(event) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    ctx.elements.bagPanel.classList.add("drag-open");
  }

  function closeBagForDrag(event) {
    if (event?.relatedTarget && ctx.elements.bagPanel.contains(event.relatedTarget)) return;
    ctx.elements.bagPanel.classList.remove("drag-open");
  }

  function unequipDraggedToInventory(event) {
    const source = ctx.dragSource || parseDrag(event);
    if (!isEquippedSource(source)) return false;
    const item = ctx.inventory.getItem(source);
    if (!item) return false;
    const index = ctx.inventory.firstFreeSlot();
    if (index === -1) {
      showInventoryFullTooltip(event);
      return false;
    }
    const fromNode = api.itemElement(source);
    ctx.pendingItemFly = {
      fromRect: fromNode?.getBoundingClientRect(),
      html: fromNode?.innerHTML || `<img src="${api.itemIcon(item)}" alt="" draggable="false"><span class="item-name">${api.itemBadge(item)}</span>`,
      target: { container: "inventory", index },
    };
    if (ctx.activeBagTab !== "loot" && !BAG_TABS[ctx.activeBagTab](item)) ctx.activeBagTab = "loot";
    ctx.inventory.moveItem(source, { container: "inventory", index });
    return true;
  }

  function showDragInventoryFullHint(event) {
    if (!isEquippedSource(ctx.dragSource) || ctx.inventory.firstFreeSlot() !== -1) return false;
    showInventoryFullTooltip(event);
    return true;
  }

  function showInventoryFullTooltip(event) {
    api.showTooltip(event, ctx.t("tooltip.inventoryFull"), ctx.t("error.freeInventorySlot"));
  }

  function isEquippedSource(source) {
    return source?.container === "partyHero" || isBuffSlotSource(source);
  }

  function isBuffSlotSource(source) {
    return source?.container === "heroSlot" || source?.container === "cursorSlot";
  }

  return {
    attachDrop,
    canBuffSlotExchange,
    canHeroSlotExchange,
    clearDragFeedback,
    closeBagForDrag,
    handleItemDragOver,
    isEquippedSource,
    openBagForDrag,
    parseDrag,
    showDragInventoryFullHint,
    showDragTargets,
    unequipDraggedToInventory,
  };
}
