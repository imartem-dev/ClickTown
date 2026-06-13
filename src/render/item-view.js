import { BUFFS, CHESTS, HEROES, HERO_LEVEL_DAMAGE, MAX_LEVEL, ROMAN } from "../data.js?v=hero-merge-v1";

export function createItemView(ctx) {
  function itemIcon(item) {
    if (item.type === "chest") return CHESTS[item.level].icon;
    if (item.type === "hero") return HEROES[item.heroId].icon;
    return `webp_icons/${BUFFS[item.buffId].icon}_${item.level}.webp`;
  }

  function itemBadge(item) {
    if (item.type === "hero") return ROMAN[item.level || 1];
    return ROMAN[item.level];
  }

  function itemTitle(item) {
    if (item.type === "chest") return ctx.t(CHESTS[item.level].nameKey);
    if (item.type === "hero") return `${ctx.t(HEROES[item.heroId].nameKey)} ${ROMAN[item.level || 1]}`;
    return `${ctx.t(BUFFS[item.buffId].nameKey)} ${ROMAN[item.level]}`;
  }

  function itemDescription(item) {
    if (item.type === "chest") return ctx.t("item.chestDescription", { count: CHESTS[item.level].rewards });
    if (item.type === "hero") return heroDescription(item);
    return buffDescription(item);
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

  function buffDescription(item) {
    const level = item.level;
    if (["fire", "water", "earth", "air"].includes(item.buffId)) {
      const effectKey = level >= 4 ? `buff.effect.${item.buffId}Status` : `buff.effect.${item.buffId}`;
      return ctx.t(`buff.desc.${item.buffId}`, { effect: ctx.t(effectKey, { level }) });
    }
    if (item.buffId === "double_hit") return ctx.t("buff.desc.double_hit", { chance: [0, 25, 40, 60, 100, 100][level] });
    if (item.buffId === "shrapnel") return ctx.t("buff.desc.shrapnel", { level: ROMAN[level] });
    if (item.buffId === "damage") return ctx.t("buff.desc.damage", { percent: [0, 15, 30, 50, 75, 110][level] });
    if (item.buffId === "crit_chance") return ctx.t("buff.desc.crit_chance", { percent: [0, 8, 15, 25, 35, 50][level] });
    if (item.buffId === "crit_damage") return ctx.t("buff.desc.crit_damage", { percent: [0, 240, 275, 320, 380, 460][level] });
    if (item.buffId === "boss_damage") return ctx.t("buff.desc.boss_damage", { percent: [0, 25, 50, 80, 120, 180][level] });
    if (item.buffId === "speed") return ctx.t("buff.desc.speed", { percent: [0, 12, 25, 45, 70, 100][level] });
    if (item.buffId === "goldBonus") return ctx.t("buff.desc.goldBonus", { percent: [0, 15, 30, 50, 80, 120][level] });
    return ctx.t(`buff.desc.${item.buffId}`);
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
    itemNode,
    itemTitle,
  };
}
