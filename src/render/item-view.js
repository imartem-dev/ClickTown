import { CHESTS, HEROES, HERO_LEVEL_DAMAGE, MAX_LEVEL, ROMAN } from "../data.js?v=hero-merge-v1";
import { ITEM_ICON_FRAMES, ITEMS } from "../items.js?v=smart-rewards-v1";

export function createItemView(ctx) {
  function itemIcon(item) {
    if (item.type === "chest") return CHESTS[item.level].icon;
    if (item.type === "hero") return HEROES[item.heroId].icon;
    return "";
  }

  function itemIconHtml(item) {
    if (item.type !== "item") return `<img src="${itemIcon(item)}" alt="" draggable="false">`;
    const def = ITEMS[item.itemId];
    const frame = ITEM_ICON_FRAMES[def?.iconId || item.itemId];
    const style = frame
      ? `--icon-bg-x:${backgroundPercent(frame.x)}%;--icon-bg-y:${backgroundPercent(frame.y)}%;`
      : "";
    return `<span class="item-icon-atlas" style="${style}" aria-hidden="true"></span>`;
  }

  function backgroundPercent(position) {
    return Number(((position / (1254 - 179)) * 100).toFixed(3));
  }

  function itemBadge(item) {
    if (item.type === "hero") return ROMAN[item.level || 1];
    return ROMAN[item.level];
  }

  function itemTitle(item) {
    if (item.type === "chest") return ctx.t(CHESTS[item.level].nameKey);
    if (item.type === "hero") return `${ctx.t(HEROES[item.heroId].nameKey)} ${ROMAN[item.level || 1]}`;
    const def = ITEMS[item.itemId];
    return `${ctx.t(def?.nameKey || "app.title")} ${ROMAN[item.level]}`;
  }

  function itemDescription(item) {
    if (item.type === "chest") return ctx.t("item.chestDescription", { count: CHESTS[item.level].rewards });
    if (item.type === "hero") return heroDescription(item);
    const def = ITEMS[item.itemId];
    return ctx.t(def?.descKey || "app.title");
  }

  function heroDescription(item) {
    const level = item.level || 1;
    const stats = ctx.combat.heroStats(item);
    const rows = [];
    if (level > 1) rows.push({ text: heroLevelDescription(item.heroId, level), inactive: false });
    if (level < MAX_LEVEL) rows.push({ text: heroLevelDescription(item.heroId, level + 1), inactive: true });
    return {
      type: "hero",
      stats: ctx.t("item.heroStats", { damage: ctx.formatNumber(stats.damage), speed: ctx.formatNumber(stats.attackSpeed) }),
      rows,
    };
  }

  function heroLevelDescription(heroId, level) {
    const hero = HEROES[heroId];
    const damage = Math.round((HERO_LEVEL_DAMAGE[level] - 1) * 100);
    const value = hero.mergeBonus.values[level];
    const bonus = hero.mergeBonus.type === "strongElement"
      ? ctx.t(hero.mergeBonus.descriptionKey, { multiplier: formatMultiplier(1 + value) })
      : ctx.t(hero.mergeBonus.descriptionKey, { percent: Math.round(value * 100) });
    return ctx.t("item.heroLevelBonus", { level: ROMAN[level], damage, bonus });
  }

  function formatMultiplier(value) {
    return value.toFixed(2).replace(/0$/, "");
  }

  function itemNode(source) {
    if (source.container === "inventory") return ctx.elements.inventory.querySelector(`.cell[data-index="${source.index}"]`);
    if (source.container === "partyHero") return ctx.elements.build.querySelector(`.owner-slot[data-owner="${source.party}"]`);
    if (source.container === "cursorSlot") return ctx.elements.build.querySelector(`.buff-slot[data-source-key="cursor"][data-slot="${source.slot}"]`);
    if (source.container === "heroSlot") return ctx.elements.build.querySelector(`.buff-slot[data-source-key="party-${source.party}"][data-slot="${source.slot}"]`);
    return null;
  }

  function itemElement(source) {
    return itemNode(source)?.querySelector(".item");
  }

  return {
    itemBadge,
    itemDescription,
    itemElement,
    itemIcon,
    itemIconHtml,
    itemNode,
    itemTitle,
  };
}
