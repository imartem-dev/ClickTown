import { ELEMENTS, HEROES } from "../data.js?v=hero-merge-v1";

export function createBattlefieldRenderer(ctx, api) {
  const heroAnimationTimers = {};

  function renderLocationProgress() {
    const assetUrl = new URL(locationAsset(ctx.state.stage), window.location.href).href;
    ctx.elements.gameShell.style.setProperty("--location-bg", `url("${assetUrl}")`);
    ctx.elements.locationProgress.replaceChildren();
    const current = ((ctx.state.stage - 1) % 10) + 1;
    for (let i = 1; i <= 10; i += 1) {
      const mark = document.createElement("span");
      mark.className = `milestone${i <= current ? " done" : ""}${i === current ? " current" : ""}${i === 10 ? " boss" : ""}`;
      ctx.elements.locationProgress.appendChild(mark);
    }
  }

  function locationAsset(stage) {
    if (stage % 10 === 0) return "ui/loca_boss_arena.webp";
    const phase = ((stage - 1) % 10) + 1;
    return phase <= 5 ? "ui/loca_forest_01.webp" : "ui/loca_dungeon_exit.webp";
  }

  function renderEnemy() {
    const enemy = ctx.state.enemy;
    ctx.elements.enemyImage.src = enemy.image;
    ctx.elements.enemyFlashImage.src = enemy.image;
    ctx.elements.enemyName.textContent = enemy.boss ? ctx.t(enemy.strongBoss ? "enemy.strongBoss" : "enemy.boss") : ctx.t("enemy.monster");
    ctx.elements.enemyBadge.textContent = enemy.element ? ctx.t(ELEMENTS[enemy.element].nameKey) : ctx.t("enemy.neutral");
    ctx.elements.enemyBadge.style.color = enemy.element ? ELEMENTS[enemy.element].color : "#f2ead4";
    renderEnemyVitals();
  }

  function renderEnemyVitals() {
    const enemy = ctx.state.enemy;
    const hp = Math.max(0, enemy.hp);
    const hpScale = Math.max(0, Math.min(1, hp / enemy.maxHp));
    ctx.elements.hpText.textContent = `${api.formatNumber(hp)} / ${api.formatNumber(enemy.maxHp)} HP`;
    ctx.elements.hpFill.style.transform = `scaleX(${hpScale})`;
    ctx.elements.hpBackFill.style.transform = `scaleX(${hpScale})`;
    if (enemy.status && enemy.statusUntil > api.nowSeconds()) {
      ctx.elements.statusBadge.textContent = api.statusName(enemy.status);
      ctx.elements.statusBadge.classList.add("active");
    } else {
      ctx.elements.statusBadge.classList.remove("active");
    }
    syncBuffVisualStates();
  }

  function syncBuffVisualStates() {
    ctx.elements.build.querySelectorAll(".buff-slot[data-source-key]").forEach((cell) => {
      const item = getItemSlotItem(cell.dataset.sourceKey, Number(cell.dataset.slot));
      cell.classList.toggle("buff-active", api.isItemActive(item, cell.dataset.sourceKey));
      cell.classList.toggle("buff-inactive", Boolean(item) && cell.dataset.sourceKey?.startsWith("party-") && !api.partyHasHero(cell.dataset.sourceKey));
      let badge = cell.querySelector(".buff-stack-count");
      const stackCount = api.itemStackCount(item, cell.dataset.sourceKey);
      if (stackCount > 0) {
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "buff-stack-count";
          cell.appendChild(badge);
        }
        if (badge.textContent !== String(stackCount)) {
          badge.textContent = String(stackCount);
          badge.classList.remove("stack-pulse");
          void badge.offsetWidth;
          badge.classList.add("stack-pulse");
        }
      } else {
        badge?.remove();
      }
    });
  }

  function getItemSlotItem(sourceKey, slot) {
    if (sourceKey === "cursor") return ctx.state.cursorSlots[slot];
    if (sourceKey?.startsWith("party-")) return ctx.state.partySlots[Number(sourceKey.replace("party-", ""))]?.slots[slot];
    return null;
  }

  function renderHeroSprites() {
    const active = new Set();
    ctx.state.partySlots.forEach((unit, partyIndex) => {
      if (!unit?.heroId) return;
      const hero = HEROES[unit.heroId];
      const sprite = hero.sprite;
      const key = String(partyIndex);
      active.add(key);
      let node = ctx.elements.heroLayer.querySelector(`[data-party="${key}"]`);
      if (!node) {
        node = document.createElement("div");
        node.className = "hero-sprite";
        node.dataset.party = key;
        ctx.elements.heroLayer.appendChild(node);
      }
      node.dataset.hero = unit.heroId;
      node.style.backgroundImage = `url("${sprite.sheet}")`;
      node.style.backgroundSize = `${sprite.cols * 100}% ${sprite.rows * 100}%`;
      node.style.setProperty("--sprite-cols", sprite.cols);
      node.style.setProperty("--sprite-rows", sprite.rows);
      if (!heroAnimationTimers[key]) setHeroFrame(node, sprite, 0);
    });

    ctx.elements.heroLayer.querySelectorAll(".hero-sprite").forEach((node) => {
      if (active.has(node.dataset.party)) return;
      clearTimeout(heroAnimationTimers[node.dataset.party]);
      delete heroAnimationTimers[node.dataset.party];
      node.remove();
    });
  }

  function setHeroFrame(node, sprite, frame) {
    const col = frame % sprite.cols;
    const row = Math.floor(frame / sprite.cols);
    const x = sprite.cols === 1 ? 0 : (col / (sprite.cols - 1)) * 100;
    const y = sprite.rows === 1 ? 0 : (row / (sprite.rows - 1)) * 100;
    node.style.backgroundPosition = `${x}% ${y}%`;
  }

  function playHeroAttackAnimation(partyIndex, attackIntervalSeconds) {
    const unit = ctx.state.partySlots[partyIndex];
    if (!unit?.heroId) return;
    const hero = HEROES[unit.heroId];
    const sprite = hero.sprite;
    const key = String(partyIndex);
    let node = ctx.elements.heroLayer.querySelector(`[data-party="${key}"]`);
    if (!node) {
      renderHeroSprites();
      node = ctx.elements.heroLayer.querySelector(`[data-party="${key}"]`);
    }
    if (!node) return;

    clearTimeout(heroAnimationTimers[key]);
    let frame = 0;
    const duration = effectiveAnimationDuration(sprite, attackIntervalSeconds);
    const frameDurations = heroFrameDurations(sprite, duration);
    setHeroFrame(node, sprite, frame);

    const advance = () => {
      frame += 1;
      if (frame >= sprite.frames) {
        setHeroFrame(node, sprite, 0);
        delete heroAnimationTimers[key];
        return;
      }
      setHeroFrame(node, sprite, frame);
      heroAnimationTimers[key] = setTimeout(advance, frameDurations[frame]);
    };

    heroAnimationTimers[key] = setTimeout(advance, frameDurations[frame]);
  }

  function effectiveAnimationDuration(sprite, attackIntervalSeconds) {
    const intervalDuration = attackIntervalSeconds * 1000 * 0.9;
    return Math.max(1, Math.min(sprite.duration, intervalDuration));
  }

  function heroFrameDurations(sprite, duration) {
    const weights = sprite.frameWeights?.length === sprite.frames
      ? sprite.frameWeights
      : Array(sprite.frames).fill(1);
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    return weights.map((weight) => (duration * weight) / totalWeight);
  }

  return {
    playHeroAttackAnimation,
    renderEnemy,
    renderEnemyVitals,
    renderHeroSprites,
    renderLocationProgress,
    syncBuffVisualStates,
  };
}
