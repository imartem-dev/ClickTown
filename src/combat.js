import { BUFFS, ELEMENTS, HEROES, HERO_LEVEL_DAMAGE } from "./data.js?v=hero-merge-v1";

export function createCombat(ctx) {
  let lastTime = performance.now();
  let damageWindow = [];
  let defeatInProgress = false;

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
      const interval = attackInterval(partyIndex);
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
  }

  function attackInterval(partyIndex) {
    return heroAttackInterval(ctx.state.partySlots[partyIndex]);
  }

  function heroAttackInterval(unit) {
    if (!unit?.heroId) return Infinity;
    const hero = HEROES[unit.heroId];
    const slots = unit.slots || [];
    const speed = sumBuff(slots, "speed", [0, 0.12, 0.25, 0.45, 0.7, 1]);
    const classSpeed = hero.mergeBonus.type === "attackSpeed" ? hero.mergeBonus.values[unit.level] : 0;
    return hero.baseInterval / (1 + speed + classSpeed + tempoBonus(unit));
  }

  function tempoBonus(heroState) {
    if (!heroState?.heroId) return 0;
    const tempo = strongestBuff(heroState.slots, "tempo");
    if (!tempo) return 0;
    const stack = [0, 0.005, 0.008, 0.011, 0.015, 0.02][tempo.level];
    const cap = [0, 0.125, 0.2, 0.275, 0.375, 0.5][tempo.level];
    return Math.min(cap, heroState.tempoStacks * stack);
  }

  function heroAttack(partyIndex) {
    if (defeatInProgress) return;
    const heroState = ctx.state.partySlots[partyIndex];
    if (!heroState?.heroId) return;
    const hero = HEROES[heroState.heroId];
    ctx.playHeroAttackAnimation(partyIndex, attackInterval(partyIndex));
    performAttack({
      sourceKey: `party-${partyIndex}`,
      partyIndex,
      heroId: heroState.heroId,
      heroLevel: heroState.level,
      label: ctx.t(hero.nameKey),
      slots: heroState.slots,
      baseDamage: hero.baseDamage * HERO_LEVEL_DAMAGE[heroState.level],
      canTempo: true,
    });
  }

  function clickEnemy() {
    if (defeatInProgress) return;
    ctx.state.clickCount += 1;
    performAttack({
      sourceKey: "cursor",
      label: ctx.t("combat.click"),
      slots: ctx.state.cursorSlots,
      baseDamage: 3,
      canTempo: false,
    });
    if (defeatInProgress) return;
    triggerCommandClick();
    ctx.renderEnemyVitals();
  }

  function triggerCommandClick() {
    const buff = strongestBuff(ctx.state.cursorSlots, "clickTeam");
    if (!buff) return;
    const every = buff.level >= 5 ? 3 : buff.level >= 4 ? 4 : 5;
    if (ctx.state.clickCount % every !== 0) return;
    const active = ctx.state.partySlots.map((unit, partyIndex) => (unit?.heroId ? partyIndex : null)).filter((partyIndex) => partyIndex !== null);
    const count = buff.level >= 3 ? active.length : Math.min(buff.level, active.length);
    shuffle(active).slice(0, count).forEach(heroAttack);
    ctx.floatText(ctx.t("combat.commandClick"), true);
  }

  function performAttack(options) {
    if (defeatInProgress) return;
    const slots = options.slots.filter(Boolean);
    strike(options, 1, false, true);
    if (defeatInProgress) return;
    const doubleBuff = strongestBuff(slots, "double_hit");
    if (doubleBuff) {
      const chance = [0, 0.25, 0.4, 0.6, 1, 1][doubleBuff.level];
      const mult = [0, 0.6, 0.65, 0.7, 0.75, 0.9][doubleBuff.level];
      if (Math.random() < chance) {
        ctx.pulseBuff(options.sourceKey, "double_hit", "proc");
        strike(options, mult, false, true);
      }
    }
    if (defeatInProgress) return;
    const shrapnel = strongestBuff(slots, "shrapnel");
    if (shrapnel) {
      const data = [
        null,
        { chance: 0.3, hits: 1, mult: 0.5 },
        { chance: 0.45, hits: 1, mult: 0.6 },
        { chance: 0.6, hits: 2, mult: 0.4 },
        { chance: 0.7, hits: 2, mult: 0.5 },
        { chance: 0.8, hits: 3, mult: 0.35 },
      ][shrapnel.level];
      if (Math.random() < data.chance) {
        ctx.pulseBuff(options.sourceKey, "shrapnel", "proc");
        for (let i = 0; i < data.hits; i += 1) strike(options, data.mult, true, false);
      }
    }
  }

  function strike(options, multiplier, small, canTriggerClassHit) {
    if (defeatInProgress) return;
    const swordmanBonus = canTriggerClassHit ? swordmanFourthHitBonus(options) : 0;
    if (canTriggerClassHit) addTempoStack(options);
    const result = calculateDamage(options, multiplier, swordmanBonus);
    dealDamage(result.damage, { label: options.label, crit: result.crit, smallHit: small, sourceKey: options.sourceKey });
    if (result.statusText) ctx.floatText(result.statusText, true, true, options.sourceKey);
  }

  function addTempoStack(options) {
    if (!options.canTempo || !strongestBuff(options.slots, "tempo")) return;
    ctx.state.partySlots[options.partyIndex].tempoStacks += 1;
    ctx.syncBuffVisualStates();
    ctx.pulseTempoStack(options.sourceKey);
  }

  function swordmanFourthHitBonus(options) {
    if (options.heroId !== "swordman" || options.heroLevel < 2) return 0;
    const heroState = ctx.state.partySlots[options.partyIndex];
    heroState.swordmanHits = (heroState.swordmanHits || 0) + 1;
    if (heroState.swordmanHits % 4 !== 0) return 0;
    return HEROES.swordman.mergeBonus.values[options.heroLevel];
  }

  function calculateDamage(options, multiplier, swordmanBonus = 0) {
    const slots = options.slots.filter(Boolean);
    const enemy = ctx.state.enemy;
    let damage = options.baseDamage * multiplier * damageBuffMultiplier(slots);
    if (enemy.boss) damage *= 1 + sumBuff(slots, "boss_damage", [0, 0.25, 0.5, 0.8, 1.2, 1.8]);
    const execute = strongestBuff(slots, "execute");
    if (execute) {
      const thresholds = [0, 0.25, 0.3, 0.35, 0.4, 0.5];
      const bonuses = [0, 0.25, 0.45, 0.7, 1, 1.5];
      if (enemy.hp / enemy.maxHp <= thresholds[execute.level]) damage *= 1 + bonuses[execute.level];
    }
    const element = activeElement(slots);
    if (element) damage *= elementMultiplier(element.id, element.level, effectiveEnemyElement(), options);
    const critChance = sumBuff(slots, "crit_chance", [0, 0.08, 0.15, 0.25, 0.35, 0.5]);
    const critDamage = strongestBuff(slots, "crit_damage");
    const crit = swordmanBonus > 0 || Math.random() < critChance;
    if (crit) damage *= critDamage ? [0, 2.4, 2.75, 3.2, 3.8, 4.6][critDamage.level] : 2;
    if (swordmanBonus > 0) damage *= 1 + swordmanBonus;

    const sourceCounter = options.sourceKey === "cursor" ? ctx.state : ctx.state.partySlots[options.partyIndex];
    sourceCounter.attacks = (sourceCounter.attacks || 0) + 1;
    const pure = strongestBuff(slots, "pure_damage");
    if (pure) {
      const every = [0, 5, 5, 4, 4, 3][pure.level];
      const percent = [0, 0.005, 0.009, 0.013, 0.018, 0.025][pure.level];
      if (sourceCounter.attacks % every === 0) {
        damage += Math.min(enemy.maxHp * percent, options.baseDamage * 3);
      }
    }

    let statusText = "";
    if (element && element.rawLevel >= 4) statusText = applyElementStatus(element.id, element.rawLevel, options.baseDamage, options.sourceKey);
    return { damage, crit, statusText };
  }

  function activeElement(slots) {
    const item = slots.find((slot) => slot.type === "buff" && BUFFS[slot.buffId].category === "element");
    if (!item) return null;
    return { id: item.buffId, level: Math.min(3, item.level), rawLevel: item.level };
  }

  function applyElementStatus(elementId, rawLevel, baseDamage, sourceKey) {
    if (Math.random() > (rawLevel >= 5 ? 0.45 : 0.25)) return "";
    const enemy = ctx.state.enemy;
    if (enemy.status && enemy.statusUntil > ctx.nowSeconds()) return "";
    const duration = Math.max(1, [3, 2, 1][Math.min(enemy.statusUses, 2)] + (rawLevel >= 5 ? 1 : 0));
    enemy.statusUses += 1;
    enemy.statusUntil = ctx.nowSeconds() + duration;
    if (elementId === "fire") {
      enemy.status = "burn";
      enemy.burnDps = baseDamage * (rawLevel >= 5 ? 0.9 : 0.55);
      ctx.pulseBuff(sourceKey, elementId, "proc");
      return ctx.t("combat.burn");
    }
    enemy.status = { water: "ice", earth: "stone", air: "shock" }[elementId];
    ctx.pulseBuff(sourceKey, elementId, "proc");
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

  function elementMultiplier(attackElement, level, enemyElement, options = {}) {
    if (!enemyElement) return 1;
    const data = ELEMENTS[attackElement];
    if (data.strong === enemyElement) {
      const classBonus = options.heroId === "mage" ? HEROES.mage.mergeBonus.values[options.heroLevel] : 0;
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
    const goldBonusSources = goldBonusSourceKeys();
    const reward = Math.round((16 + ctx.state.stage * 4) * (defeated.boss ? 2.4 : 1) * goldMultiplier());
    const previousGold = ctx.state.gold;
    ctx.goldDisplayOverride = previousGold;
    ctx.state.gold += reward;
    ctx.inventory.addToInventory(ctx.stateStore.makeItem("chest", { level: defeated.boss ? 2 : 1 }));
    ctx.renderInventory();
    ctx.state.partySlots.filter((hero) => hero?.heroId).forEach((hero) => {
      hero.cooldown = 0;
      hero.tempoStacks = 0;
      hero.attacks = 0;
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
        ctx.inventory.flushRewardQueue();
        defeatInProgress = false;
        ctx.goldDisplayOverride = null;
        ctx.render();
        ctx.pulseEnemyEntry();
        if (goldBonusSources.length) {
          goldBonusSources.forEach((sourceKey) => ctx.pulseBuff(sourceKey, "goldBonus", "reward"));
        }
      },
    });
  }

  function goldMultiplier() {
    const buffs = [];
    ctx.state.partySlots.filter((hero) => hero?.heroId).forEach((hero) => hero.slots.forEach((item) => item?.buffId === "goldBonus" && buffs.push(item.level)));
    ctx.state.cursorSlots.forEach((item) => item?.buffId === "goldBonus" && buffs.push(item.level));
    const values = buffs.map((level) => [0, 0.15, 0.3, 0.5, 0.8, 1.2][level]).sort((a, b) => b - a);
    const weights = [1, 0.5, 0.25];
    return 1 + values.slice(0, 3).reduce((sum, value, index) => sum + value * weights[index], 0);
  }

  function goldBonusSourceKeys() {
    const sources = [];
    ctx.state.partySlots.forEach((hero, partyIndex) => {
      if (hero?.heroId && hero.slots.some((item) => item?.buffId === "goldBonus")) sources.push(`party-${partyIndex}`);
    });
    if (ctx.state.cursorSlots.some((item) => item?.buffId === "goldBonus")) sources.push("cursor");
    return sources;
  }

  function updateDps() {
    const now = ctx.nowSeconds();
    damageWindow = damageWindow.filter((entry) => now - entry.t <= 3);
    const dps = damageWindow.reduce((sum, entry) => sum + entry.amount, 0) / 3;
    ctx.elements.dps.textContent = ctx.formatNumber(dps);
  }

  function damageBuffMultiplier(slots) {
    return 1 + sumBuff(slots, "damage", [0, 0.15, 0.3, 0.5, 0.75, 1.1]);
  }

  function heroStats(heroState) {
    const hero = HEROES[heroState.heroId];
    const slots = heroState.slots || [];
    return {
      damage: hero.baseDamage * HERO_LEVEL_DAMAGE[heroState.level] * damageBuffMultiplier(slots),
      attackSpeed: 1 / heroAttackInterval(heroState),
    };
  }

  function sumBuff(slots, buffId, values) {
    return slots.filter((item) => item?.buffId === buffId).reduce((sum, item) => sum + values[item.level], 0);
  }

  function strongestBuff(slots, buffId) {
    return slots.filter((item) => item?.buffId === buffId).sort((a, b) => b.level - a.level)[0] || null;
  }

  function shuffle(list) {
    return list.sort(() => Math.random() - 0.5);
  }

  return {
    clickEnemy,
    heroStats,
    heroAttack,
    start,
  };
}
