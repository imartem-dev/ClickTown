import { CHESTS, ELEMENTS, HEROES, HERO_LEVEL_DAMAGE, MAX_LEVEL, ROMAN } from "../data.js?v=hero-merge-v1";
import { ITEM_ICON_FRAMES, ITEMS, itemLevelValue } from "../items.js?v=smart-rewards-v1";

export function createItemView(ctx) {
  function itemIcon(item) {
    if (item.type === "chest") return CHESTS[item.level].icon;
    if (item.type === "hero") return HEROES[item.heroId].icon;
    return "";
  }

  function itemIconHtml(item) {
    if (item.type === "chest") return chestIconHtml(item.level);
    if (item.type !== "item") return `<img src="${itemIcon(item)}" alt="" draggable="false">`;
    const def = ITEMS[item.itemId];
    const frame = ITEM_ICON_FRAMES[def?.iconId || item.itemId];
    const style = frame
      ? `--icon-bg-x:${backgroundPercent(frame.x)}%;--icon-bg-y:${backgroundPercent(frame.y)}%;`
      : "";
    return `<span class="item-icon-atlas" style="${style}" aria-hidden="true"></span>`;
  }

  function chestIconHtml(level) {
    const frame = CHESTS[level]?.atlasFrame ?? Math.max(0, (level || 1) - 1);
    const style = `--chest-bg-x:${atlasPercent(frame, 5)}%;--chest-bg-y:0%;`;
    return `<span class="chest-icon-atlas" style="${style}" aria-hidden="true"></span>`;
  }

  function atlasPercent(index, count) {
    return Number(((index / Math.max(1, count - 1)) * 100).toFixed(3));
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
    return itemMechanicDescription(item, def);
  }

  function itemMechanicDescription(item, def) {
    if (!def) return ctx.t("app.title");
    const trigger = triggerText(item, def);
    const condition = conditionText(def.condition);
    const effect = effectText(item, def);
    const state = stateText(item, def);
    return [trigger, condition, effect, state].filter(Boolean).join(" ");
  }

  function triggerText(item, def) {
    const trigger = def.trigger || { type: "always" };
    const counter = trigger.counter;
    const counterNow = item.state?.counters?.[trigger.type] || 0;
    if (counter) {
      const progress = counterNow ? ` Счётчик сейчас: ${counterNow}/${counter.threshold}.` : "";
      if (trigger.type === "onAttack") return `Каждая ${counter.threshold}-я атака.${progress}`;
      if (trigger.type === "onCrit") return `Каждый ${counter.threshold}-й крит.${progress}`;
      if (trigger.type === "onItemProc") return `Каждое ${counter.threshold}-е срабатывание ${sourceText(trigger)}.${progress}`;
      if (trigger.type === "onClick") return `Каждый ${counter.threshold}-й ручной клик.${progress}`;
      return `Каждый ${counter.threshold}-й раз.${progress}`;
    }
    if (trigger.type === "always") return "Пока предмет экипирован.";
    const chance = effectiveTriggerChance(item, def);
    const chancePart = chance < 1 ? ` с шансом ${formatPercent(chance)}` : "";
    if (trigger.type === "onAttack") return `При атаке${chancePart}.`;
    if (trigger.type === "onCrit") return `При критической атаке${chancePart}.`;
    if (trigger.type === "onClick") return `При ручном клике${chancePart}.`;
    if (trigger.type === "onItemProc") return `Когда срабатывает ${sourceText(trigger)}${chancePart}.`;
    return `При срабатывании ${trigger.type}${chancePart}.`;
  }

  function effectiveTriggerChance(item, def) {
    if (def.effect?.type === "forceAttack") return itemLevelValue(def, item.level);
    return def.trigger?.chance ?? 1;
  }

  function sourceText(trigger) {
    if (trigger.source === "adjacent") return "соседнего предмета";
    if (trigger.source && ITEMS[trigger.source]) return ctx.t(ITEMS[trigger.source].nameKey);
    return trigger.source || "предмета";
  }

  function conditionText(condition = { type: "none" }) {
    if (!condition || condition.type === "none") return "";
    if (condition.type === "enemyHasStatus") return `Если на враге есть статус ${statusName(condition.status)}.`;
    if (condition.type === "ownerHasElement") return `Если у героя есть стихия ${elementName(condition.element)}.`;
    if (condition.type === "teamHasElement") return `Если в команде есть герой со стихией ${elementName(condition.element)}.`;
    if (condition.type === "isBoss") return condition.value === false ? "Если враг не босс." : "Если враг босс.";
    if (condition.type === "sameTagCount") return `Если рядом минимум ${condition.min || 1} предмет(а) с тегом ${condition.tag}.`;
    return "";
  }

  function effectText(item, def) {
    const value = itemLevelValue(def, item.level);
    const effect = def.effect || {};
    if (effect.type === "grantElement") return `Герой получает стихию ${elementName(effect.element)}.${elementUnlockText(def)}`;
    if (effect.type === "statModifier") return statModifierText(def, value);
    if (effect.type === "stackingStat") return stackingStatText(item, def, value);
    if (effect.type === "extraHit") return `Наносит дополнительный удар на ${formatPercent(value)} от урона атаки.`;
    if (effect.type === "damage") return damageText(def, value);
    if (effect.type === "multiHit") return `Наносит ${effect.hits || 1} слабых попадания по ${formatPercent(value)} от урона атаки.`;
    if (effect.type === "forceAttack") return "Все герои сразу выполняют автоатаку.";
    if (effect.type === "goldBonus") return goldBonusText(item, def, value);
    if (effect.type === "procChanceModifier") return `Усиливает шанс срабатывания соседнего предмета на ${formatPercent(value)}.`;
    return ctx.t(def.descKey || "app.title");
  }

  function statModifierText(def, value) {
    const target = statTargetText(def.target);
    const per = def.effect?.per === "sameTagItem" ? ` за каждый предмет с тегом ${def.condition?.tag}` : "";
    return `${target} +${formatPercent(value)} к ${statName(def.effect.stat)}${per}.`;
  }

  function stackingStatText(item, def, value) {
    const stacks = item.state?.stacks || 0;
    const maxStacks = def.effect.maxStacks || 99;
    const current = stacks * value;
    return `${statTargetText(def.target)} +${formatPercent(value)} к ${statName(def.effect.stat)} за стак, максимум ${maxStacks}. Сейчас ${stacks}/${maxStacks}: +${formatPercent(current)}.`;
  }

  function damageText(def, value) {
    if (def.effect.valueProfile === "maxHpPercent") return `Наносит ${formatPercent(value)} от максимального HP врага.`;
    if (def.effect.valueProfile === "bigPayoff") return `Наносит мощный удар x${formatNumber(value)} от урона атаки.`;
    if (def.effect.delivery === "damageOverTime") return `Накладывает урон за время: всего x${formatNumber(value)} от урона атаки за 4 сек.`;
    return `Наносит дополнительный урон на ${formatPercent(value)} от урона атаки.`;
  }

  function goldBonusText(item, def, value) {
    if (def.effect.mode === "perClick") return `Даёт +${Math.round(value)} золота.`;
    if (def.effect.mode === "markReward") {
      const current = item.state?.markReward || 0;
      return `Фиксирует +${formatPercent(value)} золота за текущего врага до его смерти. Сейчас: +${formatPercent(current)}.`;
    }
    if (def.effect.mode === "stackToReward") {
      const stacks = item.state?.stacks || 0;
      const maxStacks = def.effect.maxStacks || 99;
      return `Копит стаки и даёт +${formatPercent(value)} золота за стак при смерти врага. Сейчас ${stacks}/${maxStacks}: +${formatPercent(stacks * value)}.`;
    }
    return `Даёт +${formatPercent(value)} золота.`;
  }

  function stateText(item, def) {
    if (def.effect?.type === "stackingStat" || def.effect?.type === "goldBonus") return "";
    if (item.state?.stacks) return `Сейчас стаков: ${item.state.stacks}.`;
    return "";
  }

  function elementUnlockText(def) {
    const t4 = def.scaling?.unlocks?.[4];
    const t5 = def.scaling?.unlocks?.[5];
    if (!t4 && !t5) return "";
    const parts = [];
    if (t4) parts.push(` На IV уровне: ${statusName(t4.status)} ${formatPercent(t4.chance)}.`);
    if (t5) parts.push(` На V уровне: ${statusName(t5.status)} ${formatPercent(t5.chance)}.`);
    return parts.join("");
  }

  function statTargetText(target) {
    if (target === "allHeroes") return "Все герои получают";
    if (target === "neighbor") return "Соседний предмет получает";
    if (target === "row") return "Ряд получает";
    return "Герой получает";
  }

  function statName(stat) {
    return {
      damage: "урону",
      attackSpeed: "скорости атаки",
      critChance: "шансу крита",
      critDamage: "урону крита",
      bossDamage: "урону по боссам",
    }[stat] || stat;
  }

  function elementName(element) {
    return element === "any" ? "любой" : ctx.t(ELEMENTS[element]?.nameKey || "enemy.neutral");
  }

  function statusName(status) {
    const normalized = { freeze: "ice" }[status] || status;
    return ctx.t(`status.${normalized}`);
  }

  function formatPercent(value) {
    return `${formatNumber(value * 100)}%`;
  }

  function formatNumber(value) {
    const rounded = Math.abs(value) >= 10 ? Number(value).toFixed(0) : Number(value).toFixed(1);
    return rounded.replace(/\.0$/, "");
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
    chestIconHtml,
    itemIcon,
    itemIconHtml,
    itemNode,
    itemTitle,
  };
}
