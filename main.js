import { STORAGE_KEY } from "./src/data.js?v=hero-merge-v1";
import { createCombat } from "./src/combat.js?v=smart-rewards-v1";
import { createI18n } from "./src/i18n.js?v=hero-merge-v1";
import { createInventory } from "./src/inventory.js?v=smart-rewards-v1";
import { createRenderer } from "./src/render.js?v=items-atlas-position-fix";
import { createRewardGenerator } from "./src/rewards.js?v=smart-rewards-v1";
import { createShop } from "./src/shop.js?v=smart-rewards-v1";
import { createStateStore } from "./src/state.js?v=smart-rewards-v1";
import { createTelemetry } from "./src/telemetry.js?v=smart-rewards-v1";

const stateStore = createStateStore();
const { applyStaticTranslations, t } = createI18n();
applyStaticTranslations();

const ctx = {
  t,
  activeBagTab: "loot",
  elements: {
    gameShell: document.getElementById("gameShell"),
    gold: document.getElementById("goldValue"),
    premium: document.getElementById("premiumValue"),
    shopGrid: document.getElementById("shopGrid"),
    shopItemGrid: document.getElementById("shopItemGrid"),
    locationProgress: document.getElementById("locationProgress"),
    enemyButton: document.getElementById("enemyButton"),
    enemyImage: document.getElementById("enemyImage"),
    enemyFlashImage: document.getElementById("enemyFlashImage"),
    heroLayer: document.getElementById("heroLayer"),
    enemyName: document.getElementById("enemyName"),
    enemyBadge: document.getElementById("enemyBadge"),
    statusBadge: document.getElementById("statusBadge"),
    hitLayer: document.getElementById("hitLayer"),
    hpText: document.getElementById("hpText"),
    hpBackFill: document.getElementById("hpBackFill"),
    hpFill: document.getElementById("hpFill"),
    stage: document.getElementById("stageValue"),
    dps: document.getElementById("dpsValue"),
    inventory: document.getElementById("inventoryGrid"),
    bagPanel: document.getElementById("bagPanel"),
    build: document.getElementById("buildRows"),
    bagTabs: document.getElementById("bagTabs"),
    queue: document.getElementById("queueValue"),
    openButton: document.getElementById("openButton"),
    sellButton: document.getElementById("sellButton"),
    sellZone: document.getElementById("sellZone"),
    tooltip: document.getElementById("tooltip"),
    toast: document.getElementById("toast"),
    reset: document.getElementById("resetButton"),
    shopButton: document.getElementById("shopButton"),
    shopDrawer: document.getElementById("shopDrawer"),
    closeShopModal: document.getElementById("closeShopModal"),
  },
  selected: null,
  lastPointer: null,
  state: null,
  stateStore,
};

ctx.state = stateStore.initState();
ctx.telemetry = createTelemetry(ctx);
ctx.rewards = createRewardGenerator(ctx);
ctx.inventory = createInventory(ctx);
Object.assign(ctx, createRenderer(ctx));
ctx.shop = createShop(ctx);
ctx.combat = createCombat(ctx);

ctx.elements.enemyButton.addEventListener("click", ctx.combat.clickEnemy);
ctx.elements.openButton.addEventListener("click", ctx.inventory.openSelectedChest);
ctx.elements.sellButton.addEventListener("click", ctx.inventory.sellSelected);
ctx.elements.bagTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".bag-tab");
  if (!tab) return;
  ctx.activeBagTab = tab.dataset.tab;
  ctx.selected = null;
  ctx.render();
});

function openShop() {
  ctx.elements.shopDrawer.classList.add("shop-open");
  ctx.elements.shopDrawer.setAttribute("aria-hidden", "false");
  ctx.shop.renderShop();
}

function closeShop() {
  ctx.elements.shopDrawer.classList.remove("shop-open");
  ctx.elements.shopDrawer.setAttribute("aria-hidden", "true");
}

ctx.elements.shopButton.addEventListener("click", (event) => {
  event.stopPropagation();
  openShop();
});
ctx.elements.closeShopModal.addEventListener("click", closeShop);
ctx.elements.reset.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  ctx.state = stateStore.createInitialState();
  ctx.telemetry.startRun("reset_button");
  ctx.selected = null;
  ctx.render();
});

ctx.attachDrop(ctx.elements.sellZone, { container: "sell" });
document.addEventListener("pointermove", (event) => {
  ctx.lastPointer = event;
});
ctx.elements.gameShell.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});
ctx.elements.bagPanel.addEventListener("dragenter", ctx.openBagForDrag);
ctx.elements.bagPanel.addEventListener("dragover", ctx.openBagForDrag);
ctx.elements.bagPanel.addEventListener("dragleave", ctx.closeBagForDrag);
ctx.elements.bagPanel.addEventListener("drop", (event) => {
  event.preventDefault();
  if (ctx.unequipDraggedToInventory(event)) {
    ctx.dropHandled = true;
    ctx.clearDragFeedback();
  }
  ctx.elements.bagPanel.classList.remove("drag-armed", "drag-open");
});
document.addEventListener("dragover", (event) => {
  if (ctx.dragSource && !event.target.closest(".owner-slot, .buff-slot, .cell, .sell-zone, .item")) {
    if (["partyHero", "heroSlot", "cursorSlot"].includes(ctx.dragSource.container)) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    }
    ctx.showDragInventoryFullHint(event);
  }
  const rect = ctx.elements.bagPanel.getBoundingClientRect();
  const inBagWakeZone = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= window.innerHeight - 96;
  if (!inBagWakeZone) return;
  ctx.openBagForDrag(event);
});
document.addEventListener("drop", (event) => {
  event.preventDefault();
  if (ctx.unequipDraggedToInventory(event)) {
    ctx.dropHandled = true;
    ctx.clearDragFeedback();
  }
  ctx.elements.bagPanel.classList.remove("drag-armed", "drag-open");
});
ctx.elements.sellZone.addEventListener("drop", (event) => {
  event.preventDefault();
  ctx.dropHandled = true;
  ctx.elements.sellZone.classList.remove("drop-ok");
  const source = ctx.parseDrag(event);
  if (source) ctx.inventory.sellItem(source);
});
document.addEventListener("click", (event) => {
  const clickedOutsideShop = !event.target.closest(".shop-drawer") && !event.target.closest("#shopButton");
  if (clickedOutsideShop) closeShop();
  if (!event.target.closest(".item") && !event.target.closest(".actions-row") && !event.target.closest(".bag-tab") && !event.target.closest(".shop-drawer")) {
    ctx.selected = null;
    ctx.render();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeShop();
});

createAmbientDust();
ctx.render();
ctx.combat.start();

function createAmbientDust() {
  const layer = document.createElement("div");
  layer.className = "ambient-dust";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 18; i += 1) {
    const particle = document.createElement("span");
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.top = `${Math.random() * 100}%`;
    particle.style.setProperty("--drift-x", `${Math.round((Math.random() - 0.5) * 90)}px`);
    particle.style.setProperty("--drift-y", `${Math.round(-80 - Math.random() * 120)}px`);
    particle.style.setProperty("--dur", `${Math.round(8 + Math.random() * 9)}s`);
    particle.style.setProperty("--delay", `${Math.round(-Math.random() * 14)}s`);
    layer.appendChild(particle);
  }
  ctx.elements.gameShell.prepend(layer);
}
