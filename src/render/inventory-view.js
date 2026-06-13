import { BAG_TABS, BUFFS, ELEMENTS, INVENTORY_SIZE, PARTY_SIZE } from "../data.js?v=hero-merge-v1";

const RAPID_CLICK_WINDOW_MS = 500;

export function createInventoryView(ctx, api) {
  let pendingChestClick = null;

  function renderInventory() {
    ctx.elements.inventory.replaceChildren();
    ctx.elements.bagTabs.querySelectorAll(".bag-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.tab === ctx.activeBagTab);
    });
    const visibleItems = ctx.activeBagTab === "loot"
      ? ctx.state.inventory.map((item, index) => ({ item, index, physical: true }))
      : ctx.state.inventory
        .map((item, index) => ({ item, index, physical: false }))
        .filter(({ item }) => item && BAG_TABS[ctx.activeBagTab](item));
    for (let visualIndex = 0; visualIndex < INVENTORY_SIZE; visualIndex += 1) {
      const entry = visibleItems[visualIndex];
      const item = entry?.item || null;
      const cell = document.createElement("div");
      cell.className = "cell";
      if (!entry) {
        cell.classList.add("placeholder");
        ctx.elements.inventory.appendChild(cell);
        continue;
      }

      const { index } = entry;
      cell.dataset.index = String(index);
      if (item && ctx.selected?.container === "inventory" && ctx.selected.index === index) cell.classList.add("selected");
      if (entry.physical || item) api.attachDrop(cell, { container: "inventory", index });
      if (item) cell.appendChild(renderItem(item, { container: "inventory", index }));
      ctx.elements.inventory.appendChild(cell);
    }
    ctx.elements.queue.textContent = ctx.state.rewardQueue.length ? ctx.t("ui.queue", { count: ctx.state.rewardQueue.length }) : "";
  }

  function renderBuild() {
    ctx.elements.build.replaceChildren();
    for (let partyIndex = 0; partyIndex < PARTY_SIZE; partyIndex += 1) {
      ctx.elements.build.appendChild(renderBuildRow(partyIndex));
    }
    ctx.elements.build.appendChild(renderBuildRow("cursor"));
  }

  function renderBuildRow(ownerId) {
    const row = document.createElement("div");
    row.className = "build-row";
    row.dataset.owner = ownerId;
    const owner = document.createElement("div");
    owner.className = "owner-slot";
    const isCursor = ownerId === "cursor";
    const partyIndex = isCursor ? -1 : Number(ownerId);
    const unit = isCursor ? null : ctx.state.partySlots[partyIndex];
    if (!isCursor && unit && !unit.heroId) row.classList.add("row-inactive");
    owner.dataset.owner = ownerId;

    if (isCursor) {
      owner.innerHTML = `<img src="webp_icons/clickTeam_1.webp" alt="" draggable="false"><span class="item-name">${ctx.t("ui.click")}</span>`;
    } else {
      owner.classList.toggle("locked", !unit?.heroId);
      api.attachDrop(owner, { container: "partySlot", party: partyIndex });
      if (unit?.heroId) owner.appendChild(renderItem(unit, { container: "partyHero", party: partyIndex }));
    }
    row.appendChild(owner);

    const slots = isCursor ? ctx.state.cursorSlots : unit?.slots || Array(4).fill(null);
    slots.forEach((item, slot) => {
      const cell = document.createElement("div");
      cell.className = "buff-slot";
      const sourceKey = isCursor ? "cursor" : `party-${partyIndex}`;
      cell.dataset.sourceKey = sourceKey;
      cell.dataset.slot = String(slot);
      if (ctx.selected?.container === (isCursor ? "cursorSlot" : "heroSlot") && ctx.selected.slot === slot && ctx.selected.party === partyIndex) {
        cell.classList.add("selected");
      }
      const target = isCursor ? { container: "cursorSlot", slot } : { container: "heroSlot", party: partyIndex, slot };
      api.attachDrop(cell, target);
      if (item) {
        cell.dataset.buffId = item.buffId;
        cell.style.setProperty("--buff-color", buffColor(item));
        if (!isCursor && !unit?.heroId) cell.classList.add("buff-inactive");
        if (isBuffActive(item, sourceKey)) cell.classList.add("buff-active");
        cell.appendChild(renderItem(item, target));
        const stackCount = buffStackCount(item, sourceKey);
        if (stackCount > 0) {
          const badge = document.createElement("span");
          badge.className = "buff-stack-count";
          badge.textContent = String(stackCount);
          cell.appendChild(badge);
        }
      }
      row.appendChild(cell);
    });

    return row;
  }

  function isBuffActive(item, sourceKey) {
    if (item?.type !== "buff") return false;
    if (sourceKey?.startsWith("party-") && !partyHasHero(sourceKey)) return false;
    const enemy = ctx.state.enemy;
    if (BUFFS[item.buffId].category === "element") return true;
    if (["damage", "speed", "pure_damage"].includes(item.buffId)) return true;
    if (item.buffId === "boss_damage") return Boolean(enemy.boss);
    if (item.buffId === "execute") {
      const thresholds = [0, 0.25, 0.3, 0.35, 0.4, 0.5];
      return enemy.hp / enemy.maxHp <= thresholds[item.level];
    }
    return false;
  }

  function buffColor(item) {
    if (item?.type !== "buff") return "#f4e4a4";
    if (BUFFS[item.buffId].category === "element") return ELEMENTS[item.buffId]?.color || "#7fe7dc";
    if (BUFFS[item.buffId].category === "attack") return "#f0c85a";
    if (BUFFS[item.buffId].category === "damage") return "#ff8a5c";
    if (BUFFS[item.buffId].category === "speed") return "#79d4d1";
    if (BUFFS[item.buffId].category === "economy") return "#e4c04f";
    if (BUFFS[item.buffId].category === "click") return "#8dd5ff";
    return "#f4e4a4";
  }

  function buffStackCount(item, sourceKey) {
    if (item?.type !== "buff" || item.buffId !== "tempo" || !sourceKey?.startsWith("party-")) return 0;
    if (!partyHasHero(sourceKey)) return 0;
    const partyIndex = Number(sourceKey.replace("party-", ""));
    return ctx.state.partySlots[partyIndex]?.tempoStacks || 0;
  }

  function partyHasHero(sourceKey) {
    if (!sourceKey?.startsWith("party-")) return true;
    return Boolean(ctx.state.partySlots[Number(sourceKey.replace("party-", ""))]?.heroId);
  }

  function renderItem(item, source) {
    const button = document.createElement("button");
    button.className = "item";
    button.type = "button";
    button.draggable = true;
    button.dataset.itemId = item.id;
    button.innerHTML = `<img src="${api.itemIcon(item)}" alt="" draggable="false"><span class="item-name">${api.itemBadge(item)}</span>`;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (consumeChestClick(item, source)) {
        ctx.inventory.openChest(source.index);
        return;
      }
      if (ctx.selected && !ctx.inventory.sameLocation(ctx.selected, source)) {
        const selectedItem = ctx.inventory.getItem(ctx.selected);
        if (
          ctx.inventory.canMerge(selectedItem, item)
          || api.canHeroSlotExchange(ctx.selected, source, selectedItem, item)
          || api.canBuffSlotExchange(ctx.selected, source, selectedItem, item)
        ) {
          ctx.inventory.moveItem(ctx.selected, source);
          return;
        }
        ctx.selected = null;
        api.errorTooltip(ctx.t("error.itemsDoNotMerge"), event);
        api.render();
        return;
      }
      ctx.selected = source;
      api.render();
    });
    button.addEventListener("dragstart", (event) => {
      resetChestClick();
      event.dataTransfer.setData("application/json", JSON.stringify(source));
      event.dataTransfer.effectAllowed = "move";
      ctx.dragSource = source;
      ctx.dragItem = item;
      ctx.dropHandled = false;
      ctx.elements.bagPanel.classList.add("drag-armed");
      api.hideTooltip();
      api.showDragTargets(source);
      if (api.isEquippedSource(source) && ctx.inventory.firstFreeSlot() === -1) {
        api.showTooltip(event, ctx.t("tooltip.inventoryFull"), ctx.t("error.freeInventorySlot"));
      }
    });
    button.addEventListener("dragend", () => {
      if (!ctx.dropHandled) api.animateItemReturn(source);
      ctx.elements.bagPanel.classList.remove("drag-armed", "drag-open");
      api.clearDragFeedback();
      ctx.dropHandled = false;
    });
    button.addEventListener("dragover", (event) => api.handleItemDragOver(event, source, button));
    button.addEventListener("dragleave", () => {
      ctx.elements.gameShell.querySelectorAll(".item-merge, .item-available, .item-invalid").forEach((node) => {
        node.classList.remove("item-merge", "item-available", "item-invalid");
      });
      ctx.elements.gameShell.querySelectorAll(".drop-invalid").forEach((node) => node.classList.remove("drop-invalid"));
      api.hideTooltip();
    });
    button.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const dragSource = api.parseDrag(event);
      ctx.dropHandled = true;
      api.clearDragFeedback();
      if (dragSource) ctx.inventory.moveItem(dragSource, source);
    });
    button.addEventListener("mouseenter", (event) => api.showTooltip(event, api.itemTitle(item), api.itemDescription(item)));
    button.addEventListener("mousemove", (event) => {
      if (item.type === "hero") {
        api.showTooltip(event, api.itemTitle(item), api.itemDescription(item));
        return;
      }
      api.moveTooltip(event);
    });
    button.addEventListener("mouseleave", api.hideTooltip);
    return button;
  }

  function consumeChestClick(item, source) {
    if (item.type !== "chest" || source.container !== "inventory") {
      resetChestClick();
      return false;
    }
    const now = Date.now();
    if (pendingChestClick?.itemId === item.id && now - pendingChestClick.clickedAt <= RAPID_CLICK_WINDOW_MS) {
      resetChestClick();
      return true;
    }
    pendingChestClick = { itemId: item.id, clickedAt: now };
    return false;
  }

  function resetChestClick() {
    pendingChestClick = null;
  }

  function renderActions() {
    const item = ctx.selected ? ctx.inventory.getItem(ctx.selected) : null;
    ctx.elements.openButton.disabled = !(item?.type === "chest" && ctx.selected.container === "inventory");
    ctx.elements.sellButton.disabled = !item || item.type === "hero";
  }

  return {
    buffStackCount,
    isBuffActive,
    partyHasHero,
    resetChestClick,
    renderActions,
    renderBuild,
    renderInventory,
  };
}
