import { BALANCE, ELEMENTS, HEROES, HERO_LEVEL_DAMAGE } from "./data.js?v=balance-v1";
import { ITEMS, isElementItem, itemLevelValue, itemTags } from "./items.js?v=smart-rewards-v1";

export function createCombat(ctx) {
  let lastTime = performance.now();
  let damageWindow = [];
  let defeatInProgress = false;
  let enemyStartedAt = performance.now();

  function start() {
    requestAnimationFrame(gameLoop);
  }

  function gameLoop(time) {
    const dt = Math.min(0.08, (time - lastTime) / 1000);
    lastTime = time;
    tickStatuses(dt);
    tickHeroes(dt);
    updateDps();
    ctx.renderEnemyVitals();
    requestAnimationFrame(gameLoop);
  }

  function tickHeroes(dt) {
    if (defeatInProgress) return;
    ctx.state.partySlots.forEach((unit, partyIndex) => {
      if (!unit?.heroId) return;
      unit.cooldown += dt;
      const interval = heroAttackInterval(unit);
      while (unit.cooldown >= interval) {
        unit.cooldown -= interval;
        heroAttack(partyIndex);
      }
    });
  }

  function tickStatuses(dt) {
    if (defeatInProgress) return;
    const enemy = ctx.state.enemy;
    const now = ctx.nowSeconds();
    if (enemy.status && enemy.statusUntil <= now) {
      enemy.status = null;
      enemy.burnDps = 0;
    }
    if (enemy.status === "burn" && enemy.burnDps > 0) {
      dealDamage(enemy.burnDps * dt, { label: ctx.t("combat.burning"), status: true });
    }
    tickItemDots(dt);
  }

  function tickItemDots(dt) {
    const enemy = ctx.state.enemy;
    if (!Array.isArray(enemy.itemDots)) return;
    const now = ctx.nowSeconds();
    enemy.itemDots = enemy.itemDots.filter((dot) => {
      if (dot.until <= now) return false;
      dealDamage(dot.dps * dt, { label: dot.label, status: true, sourceKey: dot.sourceKey });
      return !defeatInProgress;
    });
  }

  function heroAttackInterval(unit) {
    if (!unit?.heroId) return Infinity;
    const hero = HEROES[unit.heroId];
    const classSpeed = hero.mergeBonus.type === "attackSpeed" ? hero.mergeBonus.values[unit.level] : 0;
    const owner = ownerContextForHero(unit, ctx.state.partySlots.indexOf(unit));
    return hero.baseInterval / (1 + classSpeed + statBonus(owner, "attackSpeed"));
  }

  function heroAttack(partyIndex, options = {}) {
    if (defeatInProgress) return;
    const heroState = ctx.state.partySlots[partyIndex];
    if (!heroState?.heroId) return;
    const hero = HEROES[heroState.heroId];
    ctx.playHeroAttackAnimation(partyIndex, heroAttackInterval(heroState));
    performAttack(ownerContextForHero(heroState, partyIndex), {
      label: ctx.t(hero.nameKey),
      baseDamage: hero.baseDamage * HERO_LEVEL_DAMAGE[heroState.level],
      generated: Boolean(options.generated),
    });
  }

  function clickEnemy() {
    if (defeatInProgress) return;
    ctx.state.clickCount += 1;
    const owner = ownerContextForCursor();
    performAttack(owner, { label: ctx.t("combat.click"), baseDamage: 3 });
    if (!defeatInProgress) runTrigger(owner, "onClick", { baseDamage: 3, depth: 0 });
    ctx.renderEnemyVitals();
  }

  function performAttack(owner, options) {
    if (defeatInProgress) return;
    const result = calculateDamage(owner, options.baseDamage, 1, options.generated);
    dealDamage(result.damage, { label: options.label, crit: result.crit, sourceKey: owner.sourceKey });
    if (result.statusText) ctx.floatText(result.statusText, true, true, owner.sourceKey);
    if (defeatInProgress) return;
    if (result.crit && !options.generated) runTrigger(owner, "onCrit", { baseDamage: options.baseDamage, crit: true, depth: 0 });
    if (!options.generated) runTrigger(owner, "onAttack", { baseDamage: options.baseDamage, depth: 0 });
  }

  function calculateDamage(owner, baseDamage, multiplier = 1, generated = false) {
    const enemy = ctx.state.enemy;
    let damage = baseDamage * multiplier;
    damage *= 1 + statBonus(owner, "damage");
    if (enemy.boss) damage *= 1 + statBonus(owner, "bossDamage");
    const critChance = statBonus(owner, "critChance");
    const crit = !generated && (owner.forceCrit || Math.random() < critChance);
    if (crit) damage *= 2 + statBonus(owner, "critDamage");
    const element = activeElement(owner.slots);
    if (element) damage *= elementMultiplier(element.id, element.level, effectiveEnemyElement(), owner);
    let statusText = "";
    if (element && element.rawLevel >= 4) statusText = applyElementStatus(element, baseDamage, owner);
    return { damage, crit, statusText };
  }

  function runTrigger(owner, triggerType, event) {
    for (const itemCtx of owner.items) {
      const def = itemCtx.def;
      if (def.trigger?.type !== triggerType) continue;
      if (!triggerSourceMatches(def.trigger, itemCtx, event)) continue;
      if (!conditionMet(def.condition, owner, itemCtx)) continue;
      if (!passesCounter(itemCtx.item, triggerType, def.trigger)) continue;
      if (Math.random() > triggerChance(itemCtx)) continue;
      applyEffect(owner, itemCtx, event);
    }
  }

  function triggerChance(itemCtx) {
    const chance = itemCtx.def.trigger?.chance ?? 1;
    if (chance >= 1) return chance;
    if (itemCtx.def.effect?.type !== "forceAttack") return chance;
    const scaled = itemLevelValue(itemCtx.def, itemCtx.item.level);
    return scaled > 0 && scaled <= 1 ? scaled : chance;
  }

  function triggerSourceMatches(trigger, itemCtx, event) {
    if (trigger.source === "adjacent") return Math.abs((itemCtx.slotIndex ?? -10) - (event.sourceSlotIndex ?? -99)) === 1;
    if (trigger.source) return event.procItemId === trigger.source;
    return true;
  }

  function passesCounter(item, triggerType, trigger) {
    if (!trigger.counter) return true;
    item.state ||= {};
    item.state.counters ||= {};
    const key = triggerType;
    item.state.counters[key] = (item.state.counters[key] || 0) + (trigger.counter.add || 1);
    if (item.state.counters[key] < trigger.counter.threshold) return false;
    if (trigger.counter.consume) item.state.counters[key] = 0;
    return true;
  }

  function applyEffect(owner, itemCtx, event) {
    const def = itemCtx.def;
    const effect = def.effect;
    const value = itemLevelValue(def, itemCtx.item.level);
    let procced = false;

    if (effect.type === "extraHit") {
      strikeGenerated(owner, event.baseDamage, value, itemCtx);
      procced = true;
    } else if (effect.type === "damage") {
      applyDamageEffect(owner, itemCtx, event.baseDamage, value);
      procced = true;
    } else if (effect.type === "multiHit") {
      const hits = Math.max(1, effect.hits || 1);
      for (let i = 0; i < hits && !defeatInProgress; i += 1) strikeGenerated(owner, event.baseDamage, value, itemCtx, true);
      procced = true;
    } else if (effect.type === "forceAttack") {
      forceAttacks(def.target);
      procced = true;
    } else if (effect.type === "stackingStat") {
      addItemStack(itemCtx.item, owner, itemCtx, effect.maxStacks);
      procced = true;
    } else if (effect.type === "goldBonus") {
      applyGoldEffect(itemCtx.item, effect, value);
      procced = true;
    }

    if (!procced) return;
    ctx.pulseBuff(owner.sourceKey, itemCtx.item.itemId, effect.type === "goldBonus" ? "reward" : "proc");
    emitItemProc(owner, itemCtx, event);
  }

  function applyDamageEffect(owner, itemCtx, baseDamage, value) {
    const effect = itemCtx.def.effect;
    const amount = effect.valueProfile === "maxHpPercent"
      ? ctx.state.enemy.maxHp * value
      : baseDamage * value;
    if (effect.delivery === "damageOverTime") {
      const duration = 4;
      ctx.state.enemy.itemDots ||= [];
      ctx.state.enemy.itemDots.push({
        dps: amount / duration,
        until: ctx.nowSeconds() + duration,
        sourceKey: owner.sourceKey,
        label: ctx.itemTitle(itemCtx.item),
      });
      return;
    }
    dealDamage(amount, { label: ctx.itemTitle(itemCtx.item), sourceKey: owner.sourceKey, smallHit: value < 0.5 });
  }

  function strikeGenerated(owner, baseDamage, value, itemCtx, smallHit = false) {
    const result = calculateDamage(owner, baseDamage, value, true);
    dealDamage(result.damage, {
      label: ctx.itemTitle(itemCtx.item),
      sourceKey: owner.sourceKey,
      smallHit,
    });
  }

  function forceAttacks(target) {
    const active = ctx.state.partySlots.map((unit, partyIndex) => (unit?.heroId ? partyIndex : null)).filter((partyIndex) => partyIndex !== null);
    const targets = target === "allHeroes" ? active : active.slice(0, 1);
    targets.forEach((partyIndex) => heroAttack(partyIndex, { generated: true }));
  }

  function addItemStack(item, owner, itemCtx, maxStacks) {
    item.state ||= {};
    item.state.stacks = Math.min(maxStacks || 99, (item.state.stacks || 0) + 1);
    ctx.syncBuffVisualStates();
    ctx.pulseItemStack(owner.sourceKey, itemCtx.item.itemId);
  }

  function applyGoldEffect(item, effect, value) {
    item.state ||= {};
    if (effect.mode === "perClick") {
      ctx.state.gold += Math.round(value);
      ctx.pulseGold();
      return;
    }
    if (effect.mode === "markReward") {
      item.state.markReward = Math.max(item.state.markReward || 0, value);
      return;
    }
    if (effect.mode === "stackToReward") {
      item.state.stacks = Math.min(effect.maxStacks || 99, (item.state.stacks || 0) + 1);
    }
  }

  function emitItemProc(owner, itemCtx, event) {
    const depth = (event.depth || 0) + 1;
    if (depth > 4) return;
    const chainKey = itemCtx.item.id || itemCtx.item.itemId;
    const chain = new Set(event.chain || []);
    if (chain.has(chainKey)) return;
    chain.add(chainKey);
    runTrigger(owner, "onItemProc", {
      ...event,
      depth,
      chain,
      procItemId: itemCtx.item.itemId,
      sourceSlotIndex: itemCtx.slotIndex,
    });
  }

  function statBonus(owner, stat) {
    let total = 0;
    const addFromOwner = (sourceOwner, def, item) => {
      if (def.effect?.type !== "statModifier" || def.effect.stat !== stat || def.trigger?.type !== "always") return;
      if (!conditionMet(def.condition, sourceOwner, sourceOwner.items.find((ctxItem) => ctxItem.item === item))) return;
      if (def.target === "owner" && sourceOwner.sourceKey !== owner.sourceKey) return;
      if (def.target === "allHeroes" && owner.sourceKey === "cursor") return;
      const base = itemLevelValue(def, item.level);
      const count = def.effect.per === "sameTagItem" ? sameTagCount(def.condition?.tag, sourceOwner.slots) : 1;
      total += base * count;
    };

    equippedOwners().forEach((sourceOwner) => {
      sourceOwner.items.forEach((itemCtx) => addFromOwner(sourceOwner, itemCtx.def, itemCtx.item));
    });
    owner.items.forEach((itemCtx) => {
      if (itemCtx.def.effect?.type !== "stackingStat" || itemCtx.def.effect.stat !== stat) return;
      total += (itemCtx.item.state?.stacks || 0) * itemLevelValue(itemCtx.def, itemCtx.item.level);
    });
    return total;
  }

  function conditionMet(condition = { type: "none" }, owner, itemCtx) {
    if (!condition || condition.type === "none") return true;
    if (condition.type === "enemyHasStatus") return ctx.state.enemy.status === normalizeStatus(condition.status);
    if (condition.type === "ownerHasElement") {
      const element = activeElement(owner.slots)?.id;
      return condition.element === "any" ? Boolean(element) : element === condition.element;
    }
    if (condition.type === "teamHasElement") return equippedOwners().some((teamOwner) => activeElement(teamOwner.slots)?.id === condition.element);
    if (condition.type === "isBoss") return Boolean(ctx.state.enemy.boss) === (condition.value !== false);
    if (condition.type === "sameTagCount") return sameTagCount(condition.tag, owner.slots) >= (condition.min || 1);
    return true;
  }

  function sameTagCount(tag, slots) {
    return slots.filter((item) => item?.type === "item" && itemTags(item).includes(tag)).length;
  }

  function activeElement(slots) {
    const item = slots.find((slot) => slot?.type === "item" && isElementItem(slot));
    if (!item) return null;
    const def = ITEMS[item.itemId];
    const rawLevel = item.level || 1;
    return { id: def.effect.element, level: Math.min(3, itemLevelValue(def, rawLevel)), rawLevel, itemId: item.itemId };
  }

  function applyElementStatus(element, baseDamage, owner) {
    const def = ITEMS[owner.slots.find((item) => item?.itemId === element.itemId)?.itemId];
    const unlock = def?.scaling?.unlocks?.[element.rawLevel] || (element.rawLevel >= 5 ? def?.scaling?.unlocks?.[5] : def?.scaling?.unlocks?.[4]);
    if (!unlock || Math.random() > (unlock.chance || 0)) return "";
    const enemy = ctx.state.enemy;
    if (enemy.status && enemy.statusUntil > ctx.nowSeconds()) return "";
    const duration = Math.max(1, [3, 2, 1][Math.min(enemy.statusUses, 2)] + (element.rawLevel >= 5 ? 1 : 0));
    enemy.statusUses += 1;
    enemy.statusUntil = ctx.nowSeconds() + duration;
    if (element.id === "fire") {
      enemy.status = "burn";
      enemy.burnDps = baseDamage * (element.rawLevel >= 5 ? 0.9 : 0.55);
      ctx.pulseBuff(owner.sourceKey, element.itemId, "proc");
      return ctx.t("combat.burn");
    }
    enemy.status = { water: "ice", earth: "stone", air: "shock" }[element.id];
    ctx.pulseBuff(owner.sourceKey, element.itemId, "proc");
    return ctx.statusName(enemy.status);
  }

  function effectiveEnemyElement() {
    const enemy = ctx.state.enemy;
    if (!enemy.status || enemy.statusUntil <= ctx.nowSeconds()) return enemy.element;
    if (enemy.status === "ice") return "water";
    if (enemy.status === "stone") return "earth";
    if (enemy.status === "shock") return "air";
    return enemy.element;
  }

  function elementMultiplier(attackElement, level, enemyElement, owner = {}) {
    if (!enemyElement) return 1;
    const data = ELEMENTS[attackElement];
    if (data.strong === enemyElement) {
      const classBonus = owner.heroId === "mage" ? HEROES.mage.mergeBonus.values[owner.heroLevel] : 0;
      return [1, 1.25, 1.5, 1.85][level] * (1 + classBonus);
    }
    if (data.weak === enemyElement) return [1, 0.8, 0.7, 0.6][level];
    return 1;
  }

  function dealDamage(amount, meta) {
    if (defeatInProgress) return;
    const enemy = ctx.state.enemy;
    enemy.hp -= amount;
    damageWindow.push({ t: ctx.nowSeconds(), amount });
    ctx.flashEnemy();
    if (!meta.status) {
      ctx.playImpactEffect({ crit: meta.crit, smallHit: meta.smallHit });
      ctx.playAttackPuff({ crit: meta.crit, smallHit: meta.smallHit });
    }
    ctx.floatText(`${meta.crit ? ctx.t("combat.crit") : ""}${Math.round(amount)}`, meta.crit, meta.status, meta.sourceKey, meta.smallHit ? "small-hit" : "");
    if (enemy.hp <= 0) killEnemy();
  }

  function killEnemy() {
    if (defeatInProgress) return;
    defeatInProgress = true;
    const defeated = ctx.state.enemy;
    const goldPulses = goldBonusSourceKeys();
    const baseReward = BALANCE.economy.goldBase * Math.pow(BALANCE.economy.goldGrowth, ctx.state.stage - 1);
    const reward = Math.round(baseReward * (defeated.boss ? BALANCE.economy.bossGoldMultiplier : 1) * goldMultiplier());
    const killTimeSeconds = Number(((performance.now() - enemyStartedAt) / 1000).toFixed(2));
    ctx.telemetry?.log("enemy_killed", { stage: ctx.state.stage, boss: defeated.boss, strongBoss: defeated.strongBoss, reward, killTimeSeconds });
    const previousGold = ctx.state.gold;
    ctx.goldDisplayOverride = previousGold;
    ctx.state.gold += reward;
    ctx.inventory.addToInventory(ctx.stateStore.makeItem("chest", { level: defeated.boss ? 2 : 1 }));
    ctx.renderInventory();
    resetItemCombatState();
    ctx.state.partySlots.filter((hero) => hero?.heroId).forEach((hero) => {
      hero.cooldown = 0;
      hero.attacks = 0;
      hero.swordmanHits = 0;
    });
    ctx.state.attacks = 0;
    ctx.pulseEnemyDefeat({
      boss: defeated.boss,
      reward,
      onCollect(collected) {
        ctx.goldDisplayOverride = previousGold + collected;
        ctx.elements.gold.textContent = Math.floor(ctx.goldDisplayOverride).toString();
      },
      onComplete() {
        ctx.state.stage += 1;
        ctx.state.enemy = ctx.stateStore.createEnemy(ctx.state.stage);
        enemyStartedAt = performance.now();
        ctx.shop?.rotateItemShop?.("enemy_killed");
        ctx.inventory.flushRewardQueue();
        defeatInProgress = false;
        ctx.goldDisplayOverride = null;
        ctx.render();
        ctx.pulseEnemyEntry();
        goldPulses.forEach(({ sourceKey, itemId }) => ctx.pulseBuff(sourceKey, itemId, "reward"));
      },
    });
  }

  function goldMultiplier() {
    let bonus = 0;
    equippedOwners().forEach((owner) => {
      owner.items.forEach((itemCtx) => {
        const effect = itemCtx.def.effect;
        if (effect?.type !== "goldBonus") return;
        if (effect.mode === "markReward") bonus += itemCtx.item.state?.markReward || 0;
        if (effect.mode === "stackToReward") bonus += (itemCtx.item.state?.stacks || 0) * itemLevelValue(itemCtx.def, itemCtx.item.level);
      });
    });
    return 1 + bonus;
  }

  function goldBonusSourceKeys() {
    const sources = [];
    equippedOwners().forEach((owner) => {
      owner.items.forEach((itemCtx) => {
        if (itemCtx.def.effect?.type === "goldBonus" && (itemCtx.item.state?.markReward || itemCtx.item.state?.stacks)) {
          sources.push({ sourceKey: owner.sourceKey, itemId: itemCtx.item.itemId });
        }
      });
    });
    return sources;
  }

  function resetItemCombatState() {
    equippedOwners().forEach((owner) => {
      owner.items.forEach(({ item }) => {
        item.state = {};
      });
    });
  }

  function updateDps() {
    const now = ctx.nowSeconds();
    damageWindow = damageWindow.filter((entry) => now - entry.t <= 3);
    const dps = damageWindow.reduce((sum, entry) => sum + entry.amount, 0) / 3;
    ctx.elements.dps.textContent = ctx.formatNumber(dps);
  }

  function heroStats(heroState) {
    const hero = HEROES[heroState.heroId];
    const owner = ownerContextForHero(heroState, ctx.state.partySlots.indexOf(heroState));
    return {
      damage: hero.baseDamage * HERO_LEVEL_DAMAGE[heroState.level] * (1 + statBonus(owner, "damage")),
      attackSpeed: 1 / heroAttackInterval(heroState),
    };
  }

  function ownerContextForHero(unit, partyIndex) {
    return {
      sourceKey: `party-${partyIndex}`,
      partyIndex,
      heroId: unit.heroId,
      heroLevel: unit.level,
      slots: unit.slots || [],
      items: itemContexts(unit.slots || []),
    };
  }

  function ownerContextForCursor() {
    return {
      sourceKey: "cursor",
      partyIndex: -1,
      heroId: null,
      heroLevel: 1,
      slots: ctx.state.cursorSlots,
      items: itemContexts(ctx.state.cursorSlots),
    };
  }

  function equippedOwners() {
    return [
      ...ctx.state.partySlots.map((unit, partyIndex) => (unit?.heroId ? ownerContextForHero(unit, partyIndex) : null)).filter(Boolean),
      ownerContextForCursor(),
    ];
  }

  function itemContexts(slots) {
    return slots
      .map((item, slotIndex) => ({ item, slotIndex, def: ITEMS[item?.itemId] }))
      .filter((entry) => entry.item?.type === "item" && entry.def);
  }

  function normalizeStatus(status) {
    return { freeze: "ice" }[status] || status;
  }

  return {
    clickEnemy,
    heroStats,
    heroAttack,
    resetItemCombatState,
    start,
  };
}
