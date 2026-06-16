import { itemColor } from "../items.js?v=hero-merge-v1";

export function createEffects(ctx, api) {
  const pulseTimers = {};
  let enemyFlashTimer = null;
  let lastImpactAt = 0;
  const comboTotals = new Map();
  const HIT_FLOAT_MS = 1700;
  const COMBO_TOTAL_FADE_MS = 420;
  const COMBO_TOTAL_HOLD_MS = HIT_FLOAT_MS + 120;
  const impactStarImages = ["star_yel.webp", "star_red.webp", "star_blue.webp"];
  const impactAngles = [-72, -42, -18, 18, 44, 72];
  const impactCooldownMs = 3500;
  const puffVfx = {
    coin: { sheet: "VFX/coinPUFF_9frames.webp", cols: 3, rows: 3, frames: 9, duration: 702, scale: 1.1, className: "coin-puff" },
    star: { sheet: "VFX/starPUFF_9frames.webp", cols: 3, rows: 3, frames: 9, duration: 702, scale: 2.2, className: "star-puff" },
    default: { sheet: "VFX/defultPUFF_8frames.webp", cols: 8, rows: 1, frames: 8, duration: 480, scale: 1.8, className: "default-puff" },
    buff: { sheet: "VFX/buffPUFF_8frames.webp", cols: 8, rows: 1, frames: 8, duration: 480, scale: 1.65, className: "buff-puff" },
  };

  function playSpritePuff({ targetRect, sheet, cols, rows, frames, duration, scale = 1, className = "", frameSequence = null }) {
    if (!targetRect?.width || !targetRect?.height) return;
    const sequence = frameSequence?.length ? frameSequence : Array.from({ length: frames }, (_, index) => index);
    const size = Math.max(targetRect.width, targetRect.height) * scale;
    const puff = document.createElement("span");
    puff.className = `sprite-puff ${className}`.trim();
    puff.style.left = `${targetRect.left + targetRect.width / 2 - size / 2}px`;
    puff.style.top = `${targetRect.top + targetRect.height / 2 - size / 2}px`;
    puff.style.width = `${size}px`;
    puff.style.height = `${size}px`;
    puff.style.backgroundImage = `url("${sheet}")`;
    puff.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    document.body.appendChild(puff);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setSpritePuffFrame(puff, cols, rows, sequence[Math.floor(sequence.length / 2)]);
      setTimeout(() => puff.remove(), 180);
      return;
    }

    let sequenceIndex = 0;
    const frameMs = duration / sequence.length;
    setSpritePuffFrame(puff, cols, rows, sequence[sequenceIndex]);
    const advance = () => {
      sequenceIndex += 1;
      if (sequenceIndex >= sequence.length) {
        puff.remove();
        return;
      }
      setSpritePuffFrame(puff, cols, rows, sequence[sequenceIndex]);
      setTimeout(advance, frameMs);
    };
    setTimeout(advance, frameMs);
  }

  function setSpritePuffFrame(node, cols, rows, frame) {
    const col = frame % cols;
    const row = Math.floor(frame / cols);
    const x = cols === 1 ? 0 : (col / (cols - 1)) * 100;
    const y = rows === 1 ? 0 : (row / (rows - 1)) * 100;
    node.style.backgroundPosition = `${x}% ${y}%`;
  }

  function showTooltip(event, title, description) {
    ctx.elements.tooltip.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = title;
    ctx.elements.tooltip.appendChild(heading);
    if (typeof description === "string") {
      const text = document.createElement("span");
      text.textContent = description;
      ctx.elements.tooltip.appendChild(text);
    } else if (description?.type === "hero") {
      const stats = document.createElement("div");
      stats.className = "tooltip-hero-stats";
      stats.textContent = description.stats;
      ctx.elements.tooltip.appendChild(stats);
      description.rows.forEach((row) => {
        const bonus = document.createElement("div");
        bonus.className = `tooltip-hero-bonus${row.inactive ? " inactive" : ""}`;
        bonus.textContent = row.text;
        ctx.elements.tooltip.appendChild(bonus);
      });
    }
    ctx.elements.tooltip.style.display = "block";
    moveTooltip(event);
  }

  function moveTooltip(event) {
    const margin = 8;
    const rect = ctx.elements.tooltip.getBoundingClientRect();
    ctx.elements.tooltip.style.left = `${Math.max(margin, Math.min(window.innerWidth - rect.width - margin, event.clientX + 14))}px`;
    ctx.elements.tooltip.style.top = `${Math.max(margin, Math.min(window.innerHeight - rect.height - margin, event.clientY + 14))}px`;
  }

  function hideTooltip() {
    ctx.elements.tooltip.style.display = "none";
  }

  function flashEnemy() {
    clearTimeout(enemyFlashTimer);
    ctx.elements.enemyButton.classList.remove("damage-flash");
    void ctx.elements.enemyButton.offsetWidth;
    ctx.elements.enemyButton.classList.add("damage-flash");
    enemyFlashTimer = setTimeout(() => {
      ctx.elements.enemyButton.classList.remove("damage-flash");
      enemyFlashTimer = null;
    }, 140);
  }

  function floatText(payload, crit = false, status = false, sourceKey = null, variant = "") {
    const options = typeof payload === "object" && payload !== null
      ? payload
      : { text: payload, type: status ? "status" : crit ? "crit" : "normal", sourceKey, variant };
    if (options.type === "combo-hit") {
      showComboHit(options);
      return;
    }
    if (options.type === "crit") {
      showCritHit(options);
      return;
    }
    const span = document.createElement("span");
    const isStatus = options.type === "status";
    span.className = `hit-float ${isStatus ? "status" : "hit-normal"}${options.smallHit ? " small-hit" : ""}${options.variant ? ` ${options.variant}` : ""}`;
    span.textContent = options.text;
    positionFloat(span, options);
    const target = floatTarget(options.sourceKey, options.type);
    target.appendChild(span);
    setTimeout(() => span.remove(), HIT_FLOAT_MS);
  }

  function showComboHit(options) {
    if (options.delayMs > 0) {
      setTimeout(() => showComboHit({ ...options, delayMs: 0 }), options.delayMs);
      return;
    }
    const group = comboGroup(options);
    const span = document.createElement("span");
    span.className = `hit-float combo-hit${options.smallHit ? " small-hit" : ""}`;
    span.textContent = options.text;
    positionFloat(span, { ...options, ...group.origin, path: group.path });
    group.target.appendChild(span);
    updateComboTotal(group, options);
    setTimeout(() => span.remove(), HIT_FLOAT_MS);
  }

  function showCritHit(options) {
    const span = document.createElement("span");
    span.className = "hit-float hit-crit";
    positionFloat(span, options);

    const shape = document.createElement("span");
    shape.className = "hit-crit-shape";
    const number = document.createElement("span");
    number.className = "hit-crit-number";
    number.textContent = options.text;
    span.append(shape, number);

    floatTarget(options.sourceKey, options.type).appendChild(span);
    setTimeout(() => span.remove(), HIT_FLOAT_MS);
  }

  function comboGroup(options) {
    const key = options.comboKey || `combo:${options.sourceKey || "enemy"}`;
    const existing = comboTotals.get(key);
    if (existing) return existing;
    const target = floatTarget(options.sourceKey, "combo-hit");
    const origin = floatOrigin(options, target);
    const group = {
      key,
      target,
      total: 0,
      origin,
      path: floatPath(),
      totalLeft: Math.min(88, origin.left + 18),
      totalTop: Math.max(10, origin.top - 20),
      node: null,
      timer: null,
    };
    comboTotals.set(key, group);
    return group;
  }

  function updateComboTotal(group, options) {
    group.total += Number(options.amount) || Number(options.text) || 0;
    if (!group.node) {
      group.node = document.createElement("span");
      group.node.className = "hit-total";
      group.node.style.left = `${group.totalLeft}%`;
      group.node.style.top = `${group.totalTop}%`;
      group.target.appendChild(group.node);
    }
    group.node.textContent = Math.max(1, Math.round(group.total)).toString();
    group.node.classList.remove("hit-total-pop");
    void group.node.offsetWidth;
    group.node.classList.add("hit-total-pop");
    clearTimeout(group.timer);
    group.timer = setTimeout(() => {
      group.node?.classList.add("hit-total-out");
      setTimeout(() => group.node?.remove(), COMBO_TOTAL_FADE_MS);
      comboTotals.delete(group.key);
    }, COMBO_TOTAL_HOLD_MS);
  }

  function positionFloat(node, options = {}) {
    const target = floatTarget(options.sourceKey, options.type);
    const origin = floatOrigin(options, target);
    const path = options.path || floatPath();
    node.style.setProperty("--peak-x", `${path.peakX}px`);
    node.style.setProperty("--peak-y", `${path.peakY}px`);
    node.style.setProperty("--fall-x", `${path.fallX}px`);
    node.style.setProperty("--fall-y", `${path.fallY}px`);
    node.style.setProperty("--end-x", `${path.endX}px`);
    node.style.setProperty("--end-y", `${path.endY}px`);
    node.style.left = `${origin.left}%`;
    node.style.top = `${origin.top}%`;
  }

  function floatOrigin(options = {}, target = ctx.elements.hitLayer) {
    if (Number.isFinite(options.left) && Number.isFinite(options.top)) return { left: options.left, top: options.top };
    if (options.origin && Number.isFinite(options.origin.clientX) && Number.isFinite(options.origin.clientY)) {
      const rect = target.getBoundingClientRect();
      if (rect.width && rect.height) {
        return {
          left: clamp(((options.origin.clientX - rect.left) / rect.width) * 100, 12, 86),
          top: clamp(((options.origin.clientY - rect.top) / rect.height) * 100, 12, 82),
        };
      }
    }
    return { left: 40 + Math.random() * 12, top: 38 + Math.random() * 12 };
  }

  function floatPath() {
    return {
      peakX: Math.round(34 + Math.random() * 16),
      peakY: Math.round(-82 - Math.random() * 20),
      fallX: Math.round(82 + Math.random() * 18),
      fallY: Math.round(-2 + Math.random() * 16),
      endX: Math.round(118 + Math.random() * 26),
      endY: Math.round(38 + Math.random() * 20),
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function playImpactEffect({ crit = false, smallHit = false } = {}) {
    const layer = ctx.elements.hitLayer;
    if (!layer) return;
    if (layer.querySelector(".impact-burst")) return;

    const now = Date.now();
    if (now - lastImpactAt < impactCooldownMs) return;

    const chance = crit ? 0.35 : smallHit ? 0.08 : 0.22;
    if (Math.random() > chance) return;
    lastImpactAt = now;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = 30 + Math.random() * 40;
    const y = 24 + Math.random() * 34;
    const scale = (smallHit ? 0.9 : 1.18) + Math.random() * (crit ? 0.28 : 0.2);
    const angle = Math.round(Math.random() * 34 - 17);
    const shapeFrame = Math.floor(Math.random() * 4);

    const burst = document.createElement("span");
    burst.className = `impact-burst${crit ? " crit" : ""}${smallHit ? " small-hit" : ""}${reducedMotion ? " reduced" : ""}`;
    burst.style.left = `${x}%`;
    burst.style.top = `${y}%`;
    layer.appendChild(burst);

    const shape = document.createElement("span");
    shape.className = "impact-sprite impact-shape";
    shape.style.setProperty("--impact-rotate", `${angle}deg`);
    shape.style.setProperty("--impact-end-rotate", `${Math.round(angle * -0.75)}deg`);
    shape.style.setProperty("--sprite-x", `${(shapeFrame * 100) / 3}%`);
    shape.style.setProperty("--burst-scale", scale.toFixed(2));
    shape.style.setProperty("--impact-start-scale", (scale * 0.25).toFixed(2));
    shape.style.setProperty("--impact-peak-scale", (scale * 1.24).toFixed(2));
    shape.style.setProperty("--impact-mid-scale", (scale * 1.02).toFixed(2));
    shape.style.setProperty("--impact-end-scale", (scale * 0.72).toFixed(2));
    burst.appendChild(shape);

    if (!reducedMotion) {
      const wordAngle = angle + Math.round(Math.random() * 18 - 9);
      const word = document.createElement("span");
      word.className = "impact-sprite impact-word";
      word.style.setProperty("--impact-rotate", `${wordAngle}deg`);
      word.style.setProperty("--impact-end-rotate", `${Math.round(wordAngle * 0.25)}deg`);
      word.style.setProperty("--word-y-end", `${Math.round(-12 - Math.random() * 8)}px`);
      word.style.setProperty("--sprite-x", `${(Math.floor(Math.random() * 4) * 100) / 3}%`);
      word.style.setProperty("--burst-scale", scale.toFixed(2));
      word.style.setProperty("--impact-start-scale", (scale * 0.2).toFixed(2));
      word.style.setProperty("--impact-peak-scale", (scale * 0.82).toFixed(2));
      word.style.setProperty("--impact-mid-scale", (scale * 0.7).toFixed(2));
      word.style.setProperty("--impact-end-scale", (scale * 0.56).toFixed(2));
      burst.appendChild(word);
    }

    if (!reducedMotion) {
      const starCount = crit ? 5 : smallHit ? 3 : 4 + Math.floor(Math.random() * 2);
      for (let i = 0; i < starCount; i += 1) {
        const star = document.createElement("span");
        const angleBase = impactAngles[Math.min(impactAngles.length - 1, Math.floor((i * impactAngles.length) / starCount))];
        const starAngle = angleBase + Math.round(Math.random() * 14 - 7);
        const distance = 90 + Math.random() * 80;
        const radians = (starAngle * Math.PI) / 180;
        star.className = "impact-star";
        star.style.backgroundImage = `url("VFX/${impactStarImages[Math.floor(Math.random() * impactStarImages.length)]}")`;
        star.style.setProperty("--star-x", `${Math.round(Math.sin(radians) * distance)}px`);
        star.style.setProperty("--star-y", `${Math.round(-Math.cos(radians) * distance)}px`);
        star.style.setProperty("--star-rotate", `${140 + Math.round(Math.random() * 220)}deg`);
        star.style.setProperty("--star-delay", `${80 + Math.round(Math.random() * 80)}ms`);
        star.style.setProperty("--star-duration", `${1220 + Math.round(Math.random() * 260)}ms`);
        star.style.setProperty("--star-size", `${22 + Math.round(Math.random() * (crit ? 16 : 12))}px`);
        burst.appendChild(star);
      }
    }

    setTimeout(() => burst.remove(), 1520);
  }

  function playAttackPuff({ crit = false, smallHit = false } = {}) {
    const enemyRect = ctx.elements.enemyImage?.getBoundingClientRect();
    if (!enemyRect?.width || !enemyRect?.height) return;
    const chance = crit ? 0.45 : smallHit ? 0.18 : 0.35;
    if (Math.random() > chance) return;

    const centerX = enemyRect.left + enemyRect.width * (0.3 + Math.random() * 0.4);
    const centerY = enemyRect.top + enemyRect.height * (0.24 + Math.random() * 0.34);
    const targetRect = {
      left: centerX - enemyRect.width / 2,
      top: centerY - enemyRect.height / 2,
      width: enemyRect.width,
      height: enemyRect.height,
    };
    playSpritePuff({ ...puffVfx.default, targetRect, scale: smallHit ? 0.27 : 0.36 });
  }

  function floatTarget(sourceKey, type = "normal") {
    if (type !== "status") return ctx.elements.hitLayer;
    if (sourceKey?.startsWith("party-")) {
      return ctx.elements.heroLayer.querySelector(`[data-party="${sourceKey.replace("party-", "")}"]`) || ctx.elements.hitLayer;
    }
    if (sourceKey === "cursor") {
      return ctx.elements.build.querySelector('.owner-slot[data-owner="cursor"]') || ctx.elements.hitLayer;
    }
    return ctx.elements.hitLayer;
  }

  function pulseBuff(sourceKey, itemId, variant = "proc") {
    const selector = `.buff-slot[data-source-key="${sourceKey}"][data-item-id="${itemId}"]`;
    const nodes = [...ctx.elements.build.querySelectorAll(selector)];
    if (!nodes.length) return;
    const className = variant === "reward" ? "buff-reward" : "buff-proc";
    const key = `${sourceKey}:${itemId}:${className}`;
    clearTimeout(pulseTimers[key]);
    nodes.forEach((node) => node.classList.remove(className));
    void nodes[0].offsetWidth;
    nodes.forEach((node) => {
      node.classList.add(className);
      playSpritePuff({ ...puffVfx.buff, targetRect: node.getBoundingClientRect() });
    });
    pulseTimers[key] = setTimeout(() => {
      nodes.forEach((node) => node.classList.remove(className));
      delete pulseTimers[key];
    }, 340);
  }

  function pulseGold() {
    ctx.elements.gold.classList.remove("gold-pulse");
    void ctx.elements.gold.offsetWidth;
    ctx.elements.gold.classList.add("gold-pulse");
    clearTimeout(pulseGold.timer);
    pulseGold.timer = setTimeout(() => ctx.elements.gold.classList.remove("gold-pulse"), 420);
  }

  function pulseEnemyDefeat({ reward, boss = false, onCollect, onComplete }) {
    document.querySelector(".enemy-defeat-burst")?.remove();
    ctx.elements.enemyButton.classList.add("enemy-defeated");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      onCollect?.(reward);
      pulseGold();
      setTimeout(() => {
        ctx.elements.enemyButton.classList.remove("enemy-defeated");
        onComplete?.();
      }, 180);
      return;
    }

    const enemyRect = ctx.elements.enemyImage.getBoundingClientRect();
    const goldRect = ctx.elements.gold.getBoundingClientRect();
    const originX = enemyRect.left + enemyRect.width / 2;
    const originY = enemyRect.top + enemyRect.height / 2;
    const targetX = goldRect.left + goldRect.width / 2 - originX;
    const targetY = goldRect.top + goldRect.height / 2 - originY;
    playSpritePuff({ ...puffVfx.coin, targetRect: enemyRect, scale: boss ? 0.72 : 0.58 });
    const burst = document.createElement("span");
    burst.className = "enemy-defeat-burst";
    burst.innerHTML = `
      <span class="enemy-defeat-haze" aria-hidden="true"></span>
      <span class="enemy-defeat-dust" aria-hidden="true"></span>
      <span class="enemy-defeat-coins" aria-hidden="true"></span>
    `;

    const image = ctx.elements.enemyImage.cloneNode();
    image.removeAttribute("id");
    image.className = "enemy-defeat-image";
    image.style.left = `${enemyRect.left}px`;
    image.style.top = `${enemyRect.top}px`;
    image.style.width = `${enemyRect.width}px`;
    image.style.height = `${enemyRect.height}px`;
    burst.appendChild(image);

    const haze = burst.querySelector(".enemy-defeat-haze");
    [
      [-26, -9, 74, 0], [18, -18, 88, 36], [-8, 24, 82, 72], [34, 17, 68, 108], [-38, 19, 64, 54],
    ].forEach(([x, y, size, delay]) => {
      const puff = document.createElement("span");
      puff.className = "enemy-defeat-haze-puff";
      puff.style.left = `${originX + x}px`;
      puff.style.top = `${originY + y}px`;
      puff.style.setProperty("--puff-size", `${size}px`);
      puff.style.setProperty("--puff-delay", `${delay}ms`);
      haze.appendChild(puff);
    });

    const dust = burst.querySelector(".enemy-defeat-dust");
    const dustCount = boss ? 28 : 18;
    for (let i = 0; i < dustCount; i += 1) {
      const particle = document.createElement("span");
      const angle = (i * 137 + 18) * Math.PI / 180;
      const distance = 36 + (i * 17) % (boss ? 112 : 84);
      particle.className = "enemy-defeat-dust-particle";
      particle.style.left = `${originX}px`;
      particle.style.top = `${originY}px`;
      particle.style.setProperty("--dust-x", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--dust-y", `${Math.sin(angle) * distance * 0.68}px`);
      particle.style.setProperty("--dust-size", `${2 + (i % 4)}px`);
      particle.style.setProperty("--dust-delay", `${110 + (i % 7) * 22}ms`);
      dust.appendChild(particle);
    }

    const coins = burst.querySelector(".enemy-defeat-coins");
    const coinCount = boss ? 32 : 20;
    let arrived = 0;
    let lastArrival = 0;
    for (let i = 0; i < coinCount; i += 1) {
      const angle = (i * 137 + 18) * Math.PI / 180;
      const distance = 38 + (i * 23) % (boss ? 132 : 104);
      const scatterX = Math.cos(angle) * distance * 0.82;
      const scatterY = Math.sin(angle) * distance * 1.18 - 38;
      const spinDirection = Math.cos(angle) < 0 ? -1 : 1;
      const delay = 110 + (i % 7) * 22;
      const duration = 1040 + (i % 5) * 34;
      const arrival = delay + duration;
      const coin = document.createElement("img");
      coin.className = "enemy-defeat-coin";
      coin.src = "webp_icons/goldCoin.svg";
      coin.alt = "";
      coin.draggable = false;
      coin.style.left = `${originX}px`;
      coin.style.top = `${originY}px`;
      coin.style.setProperty("--coin-scatter-x", `${scatterX}px`);
      coin.style.setProperty("--coin-scatter-y", `${scatterY}px`);
      coin.style.setProperty("--coin-target-x", `${targetX}px`);
      coin.style.setProperty("--coin-target-y", `${targetY}px`);
      coin.style.setProperty("--coin-size", `${14 + (i * 7) % 11}px`);
      coin.style.setProperty("--coin-delay", `${delay}ms`);
      coin.style.setProperty("--coin-duration", `${duration}ms`);
      coin.style.setProperty("--coin-spin", `${spinDirection * (145 + (i * 47) % 250)}deg`);
      coins.appendChild(coin);
      lastArrival = Math.max(lastArrival, arrival);
      setTimeout(() => {
        arrived += 1;
        onCollect?.(Math.round(reward * arrived / coinCount));
        if (arrived !== coinCount) return;
        pulseGold();
        ctx.elements.enemyButton.classList.remove("enemy-defeated");
        burst.remove();
        onComplete?.();
      }, arrival);
    }
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), lastArrival + 120);
  }

  function pulseEnemyEntry() {
    ctx.elements.enemyButton.classList.remove("enemy-entering");
    void ctx.elements.enemyButton.offsetWidth;
    ctx.elements.enemyButton.classList.add("enemy-entering");
    setTimeout(() => ctx.elements.enemyButton.classList.remove("enemy-entering"), 360);
  }

  function pulseItemStack(sourceKey, itemId) {
    const cell = ctx.elements.build.querySelector(`.buff-slot[data-source-key="${sourceKey}"][data-item-id="${itemId}"]`);
    if (!cell) return;
    const gain = document.createElement("span");
    gain.className = "tempo-stack-gain";
    gain.textContent = ctx.t("combat.tempoStack");
    const gainIndex = cell.querySelectorAll(".tempo-stack-gain").length;
    gain.style.setProperty("--stack-gain-drift", `${gainIndex % 2 === 0 ? 10 : -10}px`);
    cell.appendChild(gain);
    setTimeout(() => gain.remove(), 520);
  }

  function pulseItem(source) {
    const node = api.itemNode(source);
    if (!node) return;
    node.classList.remove("item-pulse");
    void node.offsetWidth;
    node.classList.add("item-pulse");
    setTimeout(() => node.classList.remove("item-pulse"), 340);
  }

  function pulseChestOpen(cell, chestLevel) {
    if (!cell) return;
    const rect = cell.getBoundingClientRect();
    playSpritePuff({ ...puffVfx.star, targetRect: rect });
  }

  function pulseChestReward(source, delay = 0) {
    const node = api.itemNode(source);
    if (!node) return;
    node.classList.add("chest-reward-hidden");
    setTimeout(() => {
      if (!node.isConnected) return;
      node.classList.remove("chest-reward-hidden");
      node.classList.remove("chest-reward-reveal");
      void node.offsetWidth;
      node.classList.add("chest-reward-reveal");
      setTimeout(() => node.classList.remove("chest-reward-reveal"), 980);
    }, delay);
  }

  function pulseInventoryItemAppear(source, delay = 0) {
    if (source.container !== "inventory") return;
    setTimeout(() => {
      const node = api.itemNode(source);
      if (!node) return;
      playSpritePuff({
        ...puffVfx.default,
        targetRect: node.getBoundingClientRect(),
        duration: 180,
        scale: 1.15,
        className: "item-appear-puff",
        frameSequence: [4, 5, 6],
      });
    }, delay);
  }

  function pulseShopPurchase(node, level) {
    if (!node) return;
    const rect = node.getBoundingClientRect();
    playSpritePuff({ ...puffVfx.coin, targetRect: rect, duration: 913, scale: 1.45 });
    const burst = document.createElement("span");
    burst.className = "shop-purchase-burst";
    burst.style.left = `${rect.left}px`;
    burst.style.top = `${rect.top}px`;
    burst.style.width = `${rect.width}px`;
    burst.style.height = `${rect.height}px`;
    burst.innerHTML = '<span class="shop-purchase-glow" aria-hidden="true"></span><span class="shop-purchase-coins" aria-hidden="true"></span><span class="shop-purchase-sparks" aria-hidden="true"></span>';
    const coins = burst.querySelector(".shop-purchase-coins");
    const count = [0, 6, 7, 8, 10][level] || 6;
    [
      [-42, -55, -58, -72, 46, 18, 0, 620, -125],
      [31, -68, 42, 57, 81, 22, 22, 790, 145],
      [-18, -76, -9, -3, 61, 16, 46, 710, -185],
      [55, -48, 72, 91, 96, 20, 68, 880, 115],
      [-63, -37, -80, -98, 53, 17, 94, 665, -155],
      [12, -84, 25, 39, 108, 23, 116, 940, 205],
      [72, -29, 89, 112, 72, 15, 142, 760, -95],
      [-74, -24, -91, -116, 118, 19, 166, 1010, 165],
      [45, -72, 51, 68, 88, 18, 188, 850, -215],
      [-35, -66, -47, -62, 132, 21, 212, 1080, 135],
    ].slice(0, count).forEach(([x, lift, midX, endX, fall, size, delay, duration, spin]) => {
      const coin = document.createElement("img");
      coin.className = "shop-purchase-coin";
      coin.src = "webp_icons/goldCoin.svg";
      coin.alt = "";
      coin.draggable = false;
      coin.style.setProperty("--coin-x", `${x}px`);
      coin.style.setProperty("--coin-lift", `${lift}px`);
      coin.style.setProperty("--coin-mid-x", `${midX}px`);
      coin.style.setProperty("--coin-end-x", `${endX}px`);
      coin.style.setProperty("--coin-fall", `${fall}px`);
      coin.style.setProperty("--coin-size", `${size}px`);
      coin.style.setProperty("--coin-delay", `${delay}ms`);
      coin.style.setProperty("--coin-duration", `${duration}ms`);
      coin.style.setProperty("--coin-spin", `${spin}deg`);
      coins.appendChild(coin);
    });
    const sparks = burst.querySelector(".shop-purchase-sparks");
    [
      [-46, -24, 4, 20], [-23, -43, 3, 86], [4, -52, 4, 42], [29, -37, 3, 118],
      [51, -18, 4, 64], [-57, 7, 3, 142], [61, 12, 3, 96], [-7, -31, 3, 166],
    ].forEach(([x, y, size, delay]) => {
      const spark = document.createElement("span");
      spark.className = "shop-purchase-spark";
      spark.style.setProperty("--spark-x", `${x}px`);
      spark.style.setProperty("--spark-y", `${y}px`);
      spark.style.setProperty("--spark-size", `${size}px`);
      spark.style.setProperty("--spark-delay", `${delay}ms`);
      sparks.appendChild(spark);
    });
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 1400);
  }

  function pulseMergeItem(source) {
    const node = api.itemNode(source);
    const item = ctx.inventory.getItem(source);
    if (!node || !item) return;
    const color = mergeColor(item);
    node.style.setProperty("--merge-color", color);
    node.classList.remove("merge-reward");
    node.querySelector(".merge-burst")?.remove();
    playSpritePuff({ ...puffVfx.default, targetRect: node.getBoundingClientRect() });
    void node.offsetWidth;
    node.classList.add("merge-reward");
    setTimeout(() => {
      node.classList.remove("merge-reward");
    }, 1300);
  }

  function chestColor(level) {
    return ["", "#d59cff", "#9edcff", "#ff9a50", "#de7cff", "#ff625f"][level] || "#79d4d1";
  }

  function mergeColor(item) {
    if (item.type === "item") return itemColor(item);
    if (item.type === "hero") return "#4ff4ee";
    if (item.type === "chest") return chestColor(item.level);
    return "#79d4d1";
  }

  function animateItemReturn(source) {
    const node = api.itemElement(source);
    if (!node) return;
    node.classList.remove("item-return");
    void node.offsetWidth;
    node.classList.add("item-return");
    setTimeout(() => node.classList.remove("item-return"), 300);
  }

  function flushPendingItemPulse() {
    flushPendingItemFly();
    if (ctx.pendingChestRewardReveals?.length) {
      const sources = ctx.pendingChestRewardReveals;
      ctx.pendingChestRewardReveals = [];
      sources.forEach((source, index) => {
        const delay = index * 110;
        pulseChestReward(source, delay);
        pulseInventoryItemAppear(source, delay);
      });
    }
    if (ctx.pendingItemPulses?.length) {
      const sources = ctx.pendingItemPulses;
      ctx.pendingItemPulses = [];
      sources.forEach((source, index) => {
        const delay = index * 45;
        setTimeout(() => pulseItem(source), delay);
        pulseInventoryItemAppear(source, delay);
      });
    }
    if (ctx.pendingItemPulse) {
      const source = ctx.pendingItemPulse;
      ctx.pendingItemPulse = null;
      pulseItem(source);
      pulseInventoryItemAppear(source);
    }
    if (ctx.pendingMergePulse) {
      const mergeSource = ctx.pendingMergePulse;
      ctx.pendingMergePulse = null;
      pulseMergeItem(mergeSource);
    }
  }

  function flushPendingItemFly() {
    if (!ctx.pendingItemFly) return;
    const fly = ctx.pendingItemFly;
    ctx.pendingItemFly = null;
    requestAnimationFrame(() => animateItemFly(fly));
  }

  function animateItemFly(fly) {
    const targetNode = api.itemElement(fly.target);
    if (!targetNode || !fly.fromRect || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pulseItem(fly.target);
      return;
    }
    const toRect = targetNode.getBoundingClientRect();
    const clone = document.createElement("div");
    clone.className = "item-fly";
    clone.innerHTML = fly.html;
    clone.style.left = `${fly.fromRect.left}px`;
    clone.style.top = `${fly.fromRect.top}px`;
    clone.style.width = `${fly.fromRect.width}px`;
    clone.style.height = `${fly.fromRect.height}px`;
    document.body.appendChild(clone);
    const dx = toRect.left + toRect.width / 2 - (fly.fromRect.left + fly.fromRect.width / 2);
    const dy = toRect.top + toRect.height / 2 - (fly.fromRect.top + fly.fromRect.height / 2);
    const lift = Math.min(92, Math.max(42, Math.abs(dy) * 0.22));
    clone.animate([
      { opacity: 0.95, transform: "translate(0, 0) scale(1)" },
      { opacity: 0.9, transform: `translate(${dx * 0.2}px, ${dy * 0.12 - lift}px) scale(0.96)` },
      { opacity: 0.68, transform: `translate(${dx * 0.72}px, ${dy * 0.58 - lift * 0.46}px) scale(0.78)` },
      { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(0.56)` },
    ], {
      duration: 560,
      easing: "cubic-bezier(0.2, 0.82, 0.18, 1)",
    }).finished.finally(() => {
      clone.remove();
      pulseItem(fly.target);
    });
  }

  function errorTooltip(message, event = ctx.lastPointer) {
    if (!event) {
      toast(message);
      return;
    }
    showTooltip(event, ctx.t("tooltip.cannot"), message);
    clearTimeout(errorTooltip.timer);
    errorTooltip.timer = setTimeout(hideTooltip, 1600);
  }

  function toast(message) {
    ctx.elements.toast.textContent = message;
    ctx.elements.toast.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => ctx.elements.toast.classList.remove("show"), 1900);
  }

  return {
    animateItemReturn,
    errorTooltip,
    flashEnemy,
    floatText,
    playImpactEffect,
    playAttackPuff,
    flushPendingItemPulse,
    hideTooltip,
    moveTooltip,
    pulseBuff,
    pulseChestOpen,
    pulseEnemyDefeat,
    pulseEnemyEntry,
    pulseGold,
    pulseItem,
    pulseShopPurchase,
    pulseItemStack,
    showTooltip,
    toast,
  };
}
