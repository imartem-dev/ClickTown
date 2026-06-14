import { BAG_TABS, INVENTORY_SIZE, PARTY_SIZE } from "../data.js?v=hero-merge-v1";
import { ITEMS, isElementItem, itemColor } from "../items.js?v=smart-rewards-v1";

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
        cell.dataset.itemId = item.itemId;
        cell.style.setProperty("--buff-color", itemColor(item));
        if (!isCursor && !unit?.heroId) cell.classList.add("buff-inactive");
        if (isItemActive(item, sourceKey)) cell.classList.add("buff-active");
        cell.appendChild(renderItem(item, target));
        const stackCount = itemStackCount(item, sourceKey);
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

  function isItemActive(item, sourceKey) {
    if (item?.type !== "item") return false;
    if (sourceKey?.startsWith("party-") && !partyHasHero(sourceKey)) return false;
    const def = ITEMS[item.itemId];
    if (!def) return false;
    const enemy = ctx.state.enemy;
    if (isElementItem(def)) return true;
    if (def.trigger?.type !== "always") return false;
    if (def.condition?.type === "none") return true;
    if (def.condition?.type === "isBoss") return Boolean(enemy.boss);
    if (def.condition?.type === "enemyHasStatus") return enemy.status === normalizeStatus(def.condition.status);
    return true;
  }

  function itemStackCount(item, sourceKey) {
    if (item?.type !== "item" || !sourceKey?.startsWith("party-")) return 0;
    if (!partyHasHero(sourceKey)) return 0;
    return item.state?.stacks || 0;
  }

  function normalizeStatus(status) {
    return { freeze: "ice" }[status] || status;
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
    button.innerHTML = `${api.itemIconHtml(item)}<span class="item-name">${api.itemBadge(item)}</span>`;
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
        ctx.selected = source;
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
    itemStackCount,
    isItemActive,
    partyHasHero,
    resetChestClick,
    renderActions,
    renderBuild,
    renderInventory,
  };
}
