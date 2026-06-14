import { createBattlefieldRenderer } from "./render/battlefield.js?v=hero-merge-v1";
import { createDragDrop } from "./render/drag-drop.js?v=hero-merge-v1";
import { createEffects } from "./render/effects.js?v=comic-impact-vfx-cooldown";
import { createFormatHelpers } from "./render/format.js?v=hero-merge-v1";
import { createInventoryView } from "./render/inventory-view.js?v=hero-merge-v1";
import { createItemView } from "./render/item-view.js?v=items-atlas-position-fix";

export function createRenderer(ctx) {
  const renderer = {
    ...createFormatHelpers(ctx),
    ...createItemView(ctx),
  };

  Object.assign(renderer, createEffects(ctx, renderer));
  Object.assign(renderer, createDragDrop(ctx, renderer));
  Object.assign(renderer, createInventoryView(ctx, renderer));
  Object.assign(renderer, createBattlefieldRenderer(ctx, renderer));

  function render() {
    ctx.elements.gold.textContent = Math.floor(ctx.goldDisplayOverride ?? ctx.state.gold).toString();
    ctx.elements.premium.textContent = "0";
    ctx.elements.stage.textContent = ctx.state.stage.toString();
    renderer.renderLocationProgress();
    renderer.renderEnemy();
    renderer.renderHeroSprites();
    renderer.renderInventory();
    renderer.renderBuild();
    renderer.renderActions();
    ctx.shop?.renderShop();
    renderer.flushPendingItemPulse();
    ctx.stateStore.queueSave(ctx.state);
  }

  renderer.render = render;
  return renderer;
}
