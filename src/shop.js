import { CHESTS, SHOP_LEVELS } from "./data.js?v=hero-merge-v1";
import { rememberReward } from "./rewards.js?v=smart-rewards-v1";

const RAPID_CLICK_WINDOW_MS = 500;
const EXTRA_PIN_COST = 25;

export function createShop(ctx) {
  let pendingChestClick = null;

  function renderShop() {
    ensureItemRotation();
    renderChestShop();
    renderItemShop();
  }

  function renderChestShop() {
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
        ${ctx.chestIconHtml(level)}
        <span class="shop-item-price">${chest.price}</span>
      `;
      ctx.elements.shopGrid.appendChild(item);
    });
  }

  function renderItemShop() {
    ctx.elements.shopItemGrid.replaceChildren();
    ctx.state.shop.itemRotation.forEach((offer, index) => {
      const node = document.createElement("div");
      node.className = "shop-offer";
      node.dataset.shopIndex = String(index);
      if (!offer || offer.purchased) {
        node.classList.add("shop-offer-empty");
        node.innerHTML = `<span class="shop-purchased-stamp">${ctx.t("shop.purchased")}</span>`;
        ctx.elements.shopItemGrid.appendChild(node);
        return;
      }

      const viewItem = offer.type === "hero"
        ? { type: "hero", heroId: offer.heroId, level: 1 }
        : { type: "item", itemId: offer.itemId, level: 1 };
      const title = offer.type === "hero" ? ctx.itemTitle(viewItem) : ctx.itemTitle(viewItem);
      const description = offer.type === "hero" ? ctx.itemDescription(viewItem) : ctx.itemDescription(viewItem);
      const cannotBuy = ctx.inventory.firstFreeSlot() === -1 || ctx.state.gold < offer.price;

      const buy = document.createElement("button");
      buy.className = "shop-offer-buy";
      buy.type = "button";
      buy.classList.toggle("unavailable", cannotBuy);
      buy.setAttribute("aria-label", ctx.t("shop.itemAria", { item: title, price: offer.price }));
      buy.innerHTML = `${ctx.itemIconHtml(viewItem)}<span class="shop-offer-price">${offer.price}</span>`;
      buy.addEventListener("click", (event) => {
        event.stopPropagation();
        buyShopOffer(index);
      });
      buy.addEventListener("mouseenter", (event) => {
        ctx.showTooltip(event, title, shopOfferDescription(description, offer));
      });
      buy.addEventListener("mousemove", ctx.moveTooltip);
      buy.addEventListener("mouseleave", ctx.hideTooltip);

      const pin = document.createElement("button");
      pin.className = "shop-offer-pin";
      pin.type = "button";
      pin.classList.toggle("pinned", offer.pinned);
      pin.innerHTML = '<span class="shop-lock-icon" aria-hidden="true"></span>';
      pin.setAttribute("aria-label", ctx.t(offer.pinned ? "shop.unpin" : "shop.pin"));
      pin.addEventListener("click", (event) => {
        event.stopPropagation();
        togglePin(index);
      });
      pin.addEventListener("mouseenter", (event) => {
        ctx.showTooltip(event, ctx.t(offer.pinned ? "shop.unpin" : "shop.pin"), pinDescription());
      });
      pin.addEventListener("mousemove", ctx.moveTooltip);
      pin.addEventListener("mouseleave", ctx.hideTooltip);

      node.append(buy, pin);
      ctx.elements.shopItemGrid.appendChild(node);
    });
    logVisibleShopOffers();
  }

  function ensureItemRotation() {
    ctx.state.shop ||= { itemRotation: [], rotationStage: 0, pinCount: 0 };
    if (ctx.state.shop.itemRotation?.length) return;
    rotateItemShop("initial");
  }

  function rotateItemShop(reason = "enemy_killed") {
    ctx.state.shop ||= { itemRotation: [], rotationStage: 0, pinCount: 0 };
    ctx.state.shop.itemRotation = ctx.rewards.buildShopRotation(ctx.state.shop.itemRotation || []);
    ctx.state.shop.rotationStage = ctx.state.stage;
    ctx.state.shop.pinCount = 0;
  }

  function logVisibleShopOffers() {
    if (!ctx.elements.shopDrawer.classList.contains("shop-open")) return;
    ctx.state.shop.itemRotation.forEach((offer, index) => {
      if (!offer || offer.purchased) return;
      if (offer.shown) return;
      const data = offer.type === "item"
        ? { source: "shop", slot: index, slotRole: offer.slotRole, price: offer.price, ...ctx.rewards.itemDropInfo(offer.itemId) }
        : { source: "shop", slot: index, slotRole: offer.slotRole, price: offer.price, rewardType: "hero", heroId: offer.heroId };
      ctx.telemetry?.log("shop_reward_shown", data);
      offer.shown = true;
    });
  }

  function shopDescription(chest, noSpace) {
    const status = noSpace ? ctx.t("error.inventoryNoSpace") : ctx.state.gold < chest.price ? ctx.t("error.notEnoughGold") : ctx.t("shop.doubleClick");
    return ctx.t("shop.description", { count: chest.rewards, price: chest.price, status });
  }

  function shopOfferDescription(description, offer) {
    const body = typeof description === "string" ? description : "";
    return `${body} ${ctx.t("shop.offerPrice", { price: offer.price })}`;
  }

  function pinDescription() {
    const key = ctx.state.shop.pinCount > 0 ? "shop.pinPaid" : "shop.pinFree";
    return ctx.t(key, { price: EXTRA_PIN_COST });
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
    ctx.telemetry?.log("shop_purchase", { type: "chest", level, price: chest.price });
    ctx.toast(ctx.t("toast.bought", { chest: ctx.t(chest.nameKey) }));
    ctx.render();
    const purchased = ctx.elements.shopGrid.querySelector(`.shop-item[data-level="${level}"]`);
    ctx.pulseShopPurchase(purchased, level);
    purchased?.classList.add("shop-purchased");
    setTimeout(() => purchased?.classList.remove("shop-purchased"), 340);
  }

  function buyShopOffer(index) {
    const offer = ctx.state.shop?.itemRotation?.[index];
    if (!offer || offer.purchased) return;
    if (ctx.inventory.firstFreeSlot() === -1) {
      ctx.toast(ctx.t("error.inventoryNoSpace"));
      renderShop();
      return;
    }
    if (ctx.state.gold < offer.price) {
      ctx.toast(ctx.t("error.notEnoughGold"));
      renderShop();
      return;
    }
    const inventoryIndex = ctx.inventory.firstFreeSlot();
    const item = offer.type === "hero"
      ? ctx.stateStore.makeItem("hero", { heroId: offer.heroId, level: 1 })
      : ctx.stateStore.makeItem("item", { itemId: offer.itemId, level: 1, state: {} });
    ctx.state.gold -= offer.price;
    ctx.state.inventory[inventoryIndex] = item;
    ctx.selected = { container: "inventory", index: inventoryIndex };
    offer.purchased = true;
    offer.pinned = false;
    const data = offer.type === "item"
      ? { source: "shop", slot: index, slotRole: offer.slotRole, price: offer.price, ...ctx.rewards.itemDropInfo(offer.itemId) }
      : { source: "shop", slot: index, slotRole: offer.slotRole, price: offer.price, rewardType: "hero", heroId: offer.heroId };
    ctx.telemetry?.log("shop_purchase", data);
    ctx.telemetry?.log("reward_taken", data);
    if (offer.type === "item") rememberReward(ctx.state, offer.itemId);
    ctx.toast(ctx.t("toast.shopItemBought", { item: ctx.itemTitle(item) }));
    ctx.render();
    const purchased = ctx.elements.shopItemGrid.querySelector(`.shop-offer[data-shop-index="${index}"]`);
    ctx.pulseShopPurchase(purchased, 1);
  }

  function togglePin(index) {
    const offer = ctx.state.shop?.itemRotation?.[index];
    if (!offer || offer.purchased) return;
    if (offer.pinned) {
      offer.pinned = false;
      ctx.telemetry?.log("shop_pin", { action: "unpin", slot: index, itemId: offer.itemId, heroId: offer.heroId });
      ctx.render();
      return;
    }
    const cost = ctx.state.shop.pinCount > 0 ? EXTRA_PIN_COST : 0;
    if (ctx.state.gold < cost) {
      ctx.toast(ctx.t("error.notEnoughGold"));
      return;
    }
    ctx.state.gold -= cost;
    ctx.state.shop.pinCount += 1;
    offer.pinned = true;
    ctx.telemetry?.log("shop_pin", { action: "pin", slot: index, cost, itemId: offer.itemId, heroId: offer.heroId });
    ctx.toast(ctx.t("toast.shopPinned", { item: offerTitle(offer) }));
    ctx.render();
  }

  function offerTitle(offer) {
    if (offer.type === "hero") return ctx.itemTitle({ type: "hero", heroId: offer.heroId, level: 1 });
    return ctx.itemTitle({ type: "item", itemId: offer.itemId, level: 1 });
  }

  return {
    buyChest,
    renderShop,
    rotateItemShop,
  };
}
