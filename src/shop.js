import { CHESTS, SHOP_LEVELS } from "./data.js?v=hero-merge-v1";

const RAPID_CLICK_WINDOW_MS = 500;

export function createShop(ctx) {
  let pendingChestClick = null;

  function renderShop() {
    ctx.elements.shopGrid.replaceChildren();
    const noSpace = ctx.inventory.firstFreeSlot() === -1;

    SHOP_LEVELS.forEach((level) => {
      const chest = CHESTS[level];
      const item = document.createElement("button");
      item.className = "shop-item";
      item.type = "button";
      item.dataset.level = String(level);
      item.classList.toggle("unavailable", noSpace || ctx.state.gold < chest.price);
      item.setAttribute("aria-label", ctx.t("shop.aria", { chest: ctx.t(chest.nameKey), price: chest.price }));
      item.addEventListener("click", (event) => {
        event.stopPropagation();
        if (consumeChestClick(level)) buyChest(level);
      });
      item.addEventListener("mouseenter", (event) => {
        ctx.showTooltip(event, ctx.t(chest.nameKey), shopDescription(chest, noSpace));
      });
      item.addEventListener("mousemove", ctx.moveTooltip);
      item.addEventListener("mouseleave", ctx.hideTooltip);

      item.innerHTML = `
        <img src="${chest.icon}" alt="" draggable="false">
        <span class="shop-item-price">${chest.price}</span>
      `;
      ctx.elements.shopGrid.appendChild(item);
    });
  }

  function shopDescription(chest, noSpace) {
    const status = noSpace ? ctx.t("error.inventoryNoSpace") : ctx.state.gold < chest.price ? ctx.t("error.notEnoughGold") : ctx.t("shop.doubleClick");
    return ctx.t("shop.description", { count: chest.rewards, price: chest.price, status });
  }

  function consumeChestClick(level) {
    const now = Date.now();
    if (pendingChestClick?.level === level && now - pendingChestClick.clickedAt <= RAPID_CLICK_WINDOW_MS) {
      pendingChestClick = null;
      return true;
    }
    pendingChestClick = { level, clickedAt: now };
    return false;
  }

  function buyChest(level) {
    const chest = CHESTS[level];
    if (ctx.inventory.firstFreeSlot() === -1) {
      ctx.toast(ctx.t("error.inventoryNoSpace"));
      renderShop();
      return;
    }
    if (ctx.state.gold < chest.price) {
      ctx.toast(ctx.t("error.notEnoughGold"));
      renderShop();
      return;
    }
    const index = ctx.inventory.firstFreeSlot();
    ctx.state.gold -= chest.price;
    ctx.state.inventory[index] = ctx.stateStore.makeItem("chest", { level });
    ctx.selected = { container: "inventory", index };
    ctx.toast(ctx.t("toast.bought", { chest: ctx.t(chest.nameKey) }));
    ctx.render();
    const purchased = ctx.elements.shopGrid.querySelector(`.shop-item[data-level="${level}"]`);
    ctx.pulseShopPurchase(purchased, level);
    purchased?.classList.add("shop-purchased");
    setTimeout(() => purchased?.classList.remove("shop-purchased"), 340);
  }

  return {
    buyChest,
    renderShop,
  };
}
