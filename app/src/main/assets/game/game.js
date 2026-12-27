/* ==================== DADDY REVENGE — ENHANCED ENGINE ==================== */
/* Mandatory unskippable backstory, 4 guard types, 4 multi-phase bosses, 8 weapons, 12 drafts, Loop 2+ ∞ */

(() => {
  const SAVE_KEY = "daddy_revenge_save_v2";
  const DEFAULT_SAVE = {
    bestLevel: 1,
    bestLoop: 1,
    currentLoop: 1,
    bestKills: 0,
    unlocked: [],
    loopPerks: [],
    equippedPrimary: "default_pistol",
    equippedGadget: "emp",
    muted: false,
    haptics: true
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const p = JSON.parse(raw);
      return {
        bestLevel: Math.max(1, Number(p.bestLevel) || 1),
        bestLoop: Math.max(1, Number(p.bestLoop) || 1),
        currentLoop: Math.max(1, Number(p.currentLoop) || 1),
        bestKills: Math.max(0, Number(p.bestKills) || 0),
        unlocked: Array.isArray(p.unlocked) ? p.unlocked : [],
        loopPerks: Array.isArray(p.loopPerks) ? p.loopPerks : [],
        equippedPrimary: p.equippedPrimary || "default_pistol",
        equippedGadget: p.equippedGadget || "emp",
        muted: Boolean(p.muted),
        haptics: p.haptics !== false
      };
    } catch { return { ...DEFAULT_SAVE }; }
  }

  function persistSave(s) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {}
    if (window.AndroidBridge && typeof window.AndroidBridge.saveProgress === "function") {
      try { window.AndroidBridge.saveProgress(JSON.stringify(s)); } catch {}
    }
  }

  function vibrate(ms) {
    if (!save || !save.haptics) return;
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
      try { window.AndroidBridge.vibrate(ms); return; } catch {}
    }
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch {} }
  }

  function toggleHaptics() {
    save.haptics = !save.haptics;
    persistSave(save);
    syncTitleBadges();
    if (save.haptics) vibrate(12);
    audio.playButton();
  }

  /* ==================== REWARDED AD HOOK (Unity Ads Ready) ==================== */
  let adActive = false;
  function showRewardedAd(onSuccess, onFail) {
    if (adActive) return;
    adActive = true;
    const prevMode = game.mode;
    if (game.mode === "playing") game.mode = "ad";

    if (window.AndroidBridge && typeof window.AndroidBridge.showRewardedAd === "function") {
      window.onRewardedAdComplete = () => window.__onNativeAdResult(true);
      window.__onNativeAdResult = (ok) => {
        adActive = false;
        if (game.mode === "ad") game.mode = prevMode;
        if (ok && onSuccess) onSuccess(); else if (!ok && onFail) onFail();
      };
      try { window.AndroidBridge.showRewardedAd(); return; } catch {}
    }

    const overlay = el("ad-overlay");
    const timerEl = el("ad-timer");
    const fillEl = el("ad-progress-fill");
    overlay.classList.remove("hidden");
    timerEl.textContent = "3s";
    fillEl.style.width = "0%";
    const start = performance.now();
    const tick = setInterval(() => {
      const elapsed = (performance.now() - start) / 1000;
      fillEl.style.width = `${Math.min(100, (elapsed / 3.0) * 100)}%`;
      timerEl.textContent = `${Math.max(1, Math.ceil(3.0 - elapsed))}s`;
      if (elapsed >= 3.0) {
        clearInterval(tick);
        overlay.classList.add("hidden");
        adActive = false;
        if (game.mode === "ad") game.mode = prevMode;
        if (onSuccess) onSuccess();
      }
    }, 60);
  }
  window.showRewardedAd = showRewardedAd;

  const el = (id) => document.getElementById(id);
  const canvas = el("game-canvas");
  const renderer = new window.GameRenderer(canvas);
  const audio = window.soundEngine;

  let save = loadSave();
  audio.setMuted(save.muted);

  const game = {
    mode: "title",
    currentLevel: 1,
    loopCount: 1,
    failuresThisRun: 0,
    coins: 0,
    xp: 0,
    xpLevel: 1,
    xpNext: 55,
    kills: 0,
    upgrades: {},
    time: 0,
    slowMoTimer: 0,
    hitStopTimer: 0,
    comboCount: 0,
    comboTimer: 0,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    lastFrame: performance.now(),
    endingIdx: 0,
    supplyWeaponId: null,
    backstoryIdx: 0,
    backstoryLocked: false,
    backstoryTimerId: null,
    tutorialAutoStart: false,
    tutorialIdx: 0,
    tutorialLocked: false,
    tutorialTimerId: null,
    burstQueue: 0,
    burstTimer: 0,
    burstAngle: -Math.PI / 2,
    dashSwipe: null,
    vigTimer: null,
    world: null,
    joy: { active: false, id: null, centerX: 0, centerY: 0, dx: 0, dy: 0 },
    keys: {}
  };

  /* ==================== MANDATORY UNSKIPPABLE 4-PANEL BACKSTORY ==================== */
  function openBackstory(isMandatoryFirstLaunch = false) {
    game.mode = "backstory";
    game.backstoryIdx = 0;
    game.backstoryLocked = isMandatoryFirstLaunch;
    el("backstory-screen").classList.remove("hidden");
    el("title-screen").classList.remove("active");
    renderBackstoryPanel();
  }

  function renderBackstoryPanel() {
    const panels = window.GAME_DATA.BACKSTORY_PANELS;
    const panel = panels[game.backstoryIdx];
    const img = el("bs-img");
    img.classList.remove("ken-burns");
    void img.offsetWidth; // restart Ken Burns pan/zoom smoothly
    img.src = panel.img;
    img.classList.add("ken-burns");

    el("bs-chapter").textContent = panel.badge;
    el("bs-title").textContent = panel.title;
    el("bs-quote").textContent = panel.quote;

    const dots = el("bs-dots");
    dots.innerHTML = "";
    panels.forEach((_, idx) => {
      const d = document.createElement("div");
      d.className = `bs-dot ${idx <= game.backstoryIdx ? "active" : ""}`;
      dots.appendChild(d);
    });

    if (game.backstoryTimerId) clearInterval(game.backstoryTimerId);
    const btn = el("bs-continue-btn");
    const btnTxt = el("bs-btn-text");
    const fill = el("bs-timer-fill");
    const isLast = game.backstoryIdx === panels.length - 1;

    btn.disabled = true;
    fill.style.width = "0%";
    const waitDur = 3.0;
    const started = performance.now();
    btnTxt.textContent = `WATCH (${waitDur}s)`;

    game.backstoryTimerId = setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      fill.style.width = `${Math.min(100, (elapsed / waitDur) * 100)}%`;
      const rem = Math.max(0, Math.ceil(waitDur - elapsed));
      if (elapsed >= waitDur) {
        clearInterval(game.backstoryTimerId);
        btn.disabled = false;
        btnTxt.textContent = isLast ? (game.backstoryLocked ? "BEGIN MISSION →" : "BACK TO TITLE →") : "CONTINUE →";
      } else {
        btnTxt.textContent = `WATCH (${rem}s)`;
      }
    }, 60);
  }

  el("bs-continue-btn").onclick = () => {
    if (el("bs-continue-btn").disabled) return;
    audio.unlock();
    audio.playButton();
    vibrate(12);
    if (game.backstoryIdx < window.GAME_DATA.BACKSTORY_PANELS.length - 1) {
      game.backstoryIdx++;
      renderBackstoryPanel();
    } else {
      const wasFirstLaunch = game.backstoryLocked;
      try { localStorage.setItem("backstorySeen", "true"); } catch {}
      el("backstory-screen").classList.add("hidden");
      let tutSeen = false;
      try { tutSeen = Boolean(localStorage.getItem("tutorialSeen")); } catch {}
      if (wasFirstLaunch || !tutSeen) {
        openTutorial(wasFirstLaunch, !tutSeen);
      } else {
        el("title-screen").classList.add("active");
        game.mode = "title";
        syncTitleBadges();
      }
    }
  };

  /* ==================== MANDATORY STEP-BY-STEP HOW TO PLAY TUTORIAL ==================== */
  function openTutorial(autoStartRun = false, isMandatory = false) {
    if (game.tutorialTimerId) { clearInterval(game.tutorialTimerId); game.tutorialTimerId = null; }
    game.tutorialAutoStart = autoStartRun;
    game.tutorialLocked = isMandatory;
    game.tutorialIdx = 0;
    game.mode = "tutorial";
    el("title-screen").classList.remove("active");
    el("tutorial-screen").classList.remove("hidden");
    const skipBtn = el("tut-skip-btn");
    if (skipBtn) skipBtn.classList.toggle("hidden", isMandatory);
    const tTrack = el("tut-timer-track");
    if (tTrack) tTrack.classList.toggle("hidden", !isMandatory);
    renderTutorialStep();
  }

  function renderTutorialStep() {
    const steps = document.querySelectorAll("#tut-stage .tut-step");
    const total = steps.length || 4;
    steps.forEach((s, idx) => s.classList.toggle("active", idx === game.tutorialIdx));
    const kicker = el("tut-kicker");
    if (kicker) kicker.textContent = `STEP ${game.tutorialIdx + 1} OF ${total} • TRAINING`;

    const dots = el("tut-dots");
    if (dots) {
      dots.innerHTML = "";
      for (let i = 0; i < total; i++) {
        const d = document.createElement("div");
        d.className = `tut-dot ${i <= game.tutorialIdx ? "active" : ""}`;
        dots.appendChild(d);
      }
    }

    if (game.tutorialTimerId) { clearInterval(game.tutorialTimerId); game.tutorialTimerId = null; }
    const btn = el("btn-tut-play");
    const btnTxt = el("tut-btn-text");
    const fill = el("tut-timer-fill");
    const isLast = game.tutorialIdx === total - 1;
    const readyLabel = isLast ? (game.tutorialAutoStart ? "GOT IT — PLAY!" : "GOT IT — DONE!") : "NEXT →";

    if (!game.tutorialLocked) {
      if (btn) btn.disabled = false;
      if (fill) fill.style.width = "100%";
      if (btnTxt) btnTxt.textContent = readyLabel;
      return;
    }

    if (btn) btn.disabled = true;
    if (fill) fill.style.width = "0%";
    const waitDur = 2.5;
    const started = performance.now();
    if (btnTxt) btnTxt.textContent = `READ (${Math.ceil(waitDur)}s)`;

    game.tutorialTimerId = setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      if (fill) fill.style.width = `${Math.min(100, (elapsed / waitDur) * 100)}%`;
      const rem = Math.max(1, Math.ceil(waitDur - elapsed));
      if (elapsed >= waitDur) {
        clearInterval(game.tutorialTimerId);
        game.tutorialTimerId = null;
        if (btn) btn.disabled = false;
        if (btnTxt) btnTxt.textContent = readyLabel;
      } else if (btnTxt) {
        btnTxt.textContent = `READ (${rem}s)`;
      }
    }, 60);
  }

  function advanceTutorial() {
    const btn = el("btn-tut-play");
    if (btn && btn.disabled) return;
    const total = document.querySelectorAll("#tut-stage .tut-step").length || 4;
    if (game.tutorialIdx < total - 1) {
      audio.playButton();
      vibrate(12);
      game.tutorialIdx++;
      renderTutorialStep();
    } else {
      closeTutorial("start");
    }
  }

  function closeTutorial(playSound = "start") {
    if (game.tutorialTimerId) { clearInterval(game.tutorialTimerId); game.tutorialTimerId = null; }
    game.tutorialLocked = false;
    el("tutorial-screen").classList.add("hidden");
    try { localStorage.setItem("tutorialSeen", "true"); } catch {}
    if (playSound === "start") audio.playStartNext();
    else audio.playButton();
    vibrate(12);
    if (game.tutorialAutoStart) {
      game.tutorialAutoStart = false;
      startNewRun(false);
    } else {
      el("title-screen").classList.add("active");
      game.mode = "title";
      syncTitleBadges();
    }
  }

  /* ==================== HELPERS ==================== */
  function hasUnlock(id) { return save.unlocked.includes(id); }
  function getEquippedPrimary() {
    if (save.equippedPrimary !== "default_pistol" && hasUnlock(save.equippedPrimary)) return save.equippedPrimary;
    return "default_pistol";
  }
  function getEquippedGadget() {
    if (save.equippedGadget === "cryo_grenade" && hasUnlock("cryo_grenade")) return "cryo_grenade";
    if (save.equippedGadget === "berserk_serum" && hasUnlock("berserk_serum")) return "berserk_serum";
    return "emp";
  }
  function normalizeAngle(a) {
    if (!Number.isFinite(a)) return 0;
    const TWO_PI = Math.PI * 2;
    let r = (a + Math.PI) % TWO_PI;
    if (r < 0) r += TWO_PI;
    return r - Math.PI;
  }
  function clearAllLevelTimers() {
    if (game.vigTimer) { clearTimeout(game.vigTimer); game.vigTimer = null; }
    if (audio && typeof audio.clearSfxTimers === "function") audio.clearSfxTimers();
    const glow = el("rage-screen-glow");
    if (glow) glow.classList.remove("active");
    const vig = el("vignette-overlay");
    if (vig) vig.classList.remove("danger");
  }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

  function hasPerk(id) { return Array.isArray(save.loopPerks) && save.loopPerks.includes(id); }
  function unlockLoopPerksFor(loopNum) {
    if (!Array.isArray(save.loopPerks)) save.loopPerks = [];
    (window.GAME_DATA.LOOP_PERKS || []).forEach(pk => {
      if (loopNum >= pk.loop && !save.loopPerks.includes(pk.id)) save.loopPerks.push(pk.id);
    });
  }
  function getEndlessLoopStacks() {
    return hasPerk("endless_power") ? Math.max(0, game.loopCount - 4) : 0;
  }
  function getPlayerDmgMult() {
    return 1 + getEndlessLoopStacks() * 0.12;
  }
  function triggerShake(mag, dirX = null, dirY = null) {
    game.shake = Math.max(game.shake, mag);
    if (dirX !== null && dirY !== null) {
      game.shakeX = dirX * mag * 0.85;
      game.shakeY = dirY * mag * 0.85;
    }
  }
  function registerCombo() {
    game.comboCount++;
    game.comboTimer = 2.45;
    const badge = el("combo-badge");
    if (!badge) return;
    if (game.comboCount >= 2) {
      badge.textContent = `×${game.comboCount} COMBO!`;
      badge.classList.remove("hidden");
      badge.style.animation = "none";
      void badge.offsetWidth;
      badge.style.animation = "";
    }
  }

  /* ==================== LEVEL GENERATION (HIGH DENSITY + 4 BOSSES + LOOPS) ==================== */
  function createPlayer(keepStats = false) {
    const prev = game.world ? game.world.player : null;
    const loopHpBonus = getEndlessLoopStacks() * 15;
    const baseMax = 110 + loopHpBonus;
    const maxHp = keepStats && prev ? Math.max(baseMax, prev.maxHp) : baseMax;
    const hp = keepStats && prev ? Math.min(maxHp, prev.hp + 28) : maxHp;
    return {
      x: 320, y: 865, r: 16, hp, maxHp,
      speed: 215, speedBuff: 0, overdriveTimer: 0,
      rage: keepStats && prev ? Math.min(100, prev.rage || 0) : 0,
      rageTimer: 0,
      slashComboStep: 0, slashComboWindow: 0,
      wasMoving: false, moveTime: 0, stompCd: 0,
      shieldTimer: hasPerk("start_shield") ? 4.0 : 1.0, shieldOrbCd: 14, hurtFlash: 0,
      dashCd: 0, dashMaxCd: 1.55, dashTimer: 0, dashVx: 0, dashVy: 0, dashGhostTick: 0, nearMissCd: 0,
      aimAngle: -Math.PI / 2, moving: false, walkPhase: 0, recoil: 0,
      fireCd: 0, slashCd: 0, slashMaxCd: 0.72, gadgetCd: 0, gadgetMaxCd: 7.5
    };
  }

  function applyLoopStormTint() {
    const tint = el("loop-storm-tint");
    tint.className = "";
    if (game.loopCount === 2) tint.classList.add("loop-2");
    else if (game.loopCount === 3) tint.classList.add("loop-3");
    else if (game.loopCount >= 4) tint.classList.add("loop-4");
  }

  function buildLevel(levelNum, keepPlayerStats = false) {
    clearAllLevelTimers();
    const safeLevel = Math.max(1, Math.min(window.GAME_DATA.CAMPAIGN.length, levelNum || 1));
    const cfg = window.GAME_DATA.CAMPAIGN[safeLevel - 1] || window.GAME_DATA.CAMPAIGN[0];
    if (!cfg) return;
    const W = 640, H = 960;
    const fitScale = Math.max(0.62, Math.min(1.08, window.innerWidth / W));
    const loopMult = 1 + (game.loopCount - 1) * 0.42;
    const extraWave = Math.min(6, (game.loopCount - 1) * 2);

    const obstacles = [], carpets = [], puddles = [], lasers = [], traps = [];

    if (cfg.zone === "compound") {
      carpets.push({ x: W / 2 - 90, y: 120, w: 180, h: 720 });
      if (safeLevel % 2 === 1) {
        obstacles.push({ kind: "desk", shape: "rect", x: 76, y: 240, w: 136, h: 68, rad: 14 });
        obstacles.push({ kind: "desk", shape: "rect", x: W - 212, y: 510, w: 136, h: 68, rad: 14 });
        obstacles.push({ kind: "pillar", shape: "circle", x: 170, y: 690, r: 28 });
        obstacles.push({ kind: "pillar", shape: "circle", x: W - 170, y: 280, r: 28 });
        obstacles.push({ kind: "plant", shape: "circle", x: 64, y: 82, r: 24 });
        obstacles.push({ kind: "plant", shape: "circle", x: W - 64, y: 82, r: 24 });
        obstacles.push({ kind: "bookshelf", shape: "rect", x: 42, y: 430, w: 112, h: 42, rad: 10 });
      } else {
        obstacles.push({ kind: "bookshelf", shape: "rect", x: W - 196, y: 220, w: 142, h: 44, rad: 10 });
        obstacles.push({ kind: "bookshelf", shape: "rect", x: 54, y: 540, w: 142, h: 44, rad: 10 });
        obstacles.push({ kind: "pillar", shape: "circle", x: 165, y: 340, r: 28 });
        obstacles.push({ kind: "pillar", shape: "circle", x: W - 165, y: 610, r: 28 });
        obstacles.push({ kind: "desk", shape: "rect", x: W / 2 - 70, y: 440, w: 140, h: 66, rad: 14 });
        obstacles.push({ kind: "plant", shape: "circle", x: 68, y: 740, r: 24 });
        obstacles.push({ kind: "plant", shape: "circle", x: W - 68, y: 120, r: 24 });
      }
      for (let i = 0; i < (cfg.lasers || 0); i++) {
        lasers.push({ x1: 24, y1: 350 + i * 205, x2: W - 24, y2: 350 + i * 205, phase: i * 1.8, period: 3.2, active: true });
      }
    } else {
      puddles.push({ x: 160, y: 310, rx: 56, ry: 32, rot: 0.2 });
      puddles.push({ x: 470, y: 620, rx: 64, ry: 36, rot: -0.3 });
      puddles.push({ x: 310, y: 490, rx: 46, ry: 24, rot: 0.1 });
      obstacles.push({ kind: "boulder", shape: "circle", x: 118, y: 260, r: 34, seed: 1.2 });
      obstacles.push({ kind: "boulder", shape: "circle", x: W - 124, y: 460, r: 36, seed: 2.7 });
      obstacles.push({ kind: "boulder", shape: "circle", x: 160, y: 670, r: 32, seed: 4.1 });
      obstacles.push({ kind: "log", shape: "rect", x: W - 210, y: 240, w: 140, h: 42, rad: 20 });
      obstacles.push({ kind: "log", shape: "rect", x: 60, y: 470, w: 132, h: 42, rad: 20 });
      for (let i = 0; i < (cfg.traps || 0); i++) {
        traps.push({ x: 110 + ((i * 173 + safeLevel * 67) % (W - 220)), y: 230 + ((i * 149 + safeLevel * 53) % 520), sprung: false });
      }
    }

    const player = createPlayer(keepPlayerStats);
    const enemies = [];
    const findSafeSpot = (prefX, prefY, r) => {
      let sx = Math.max(40, Math.min(W - 40, prefX));
      let sy = Math.max(60, Math.min(H - 180, prefY));
      for (let attempts = 0; attempts < 100; attempts++) {
        const hitOb = obstacles.some(ob => pointHitsObstacle(sx, sy, r + 6, ob));
        const tooCloseToP = dist(sx, sy, player.x, player.y) < 150;
        if (!hitOb && !tooCloseToP) break;
        sx = 48 + Math.random() * (W - 96);
        sy = 72 + Math.random() * (H - 300);
      }
      return [sx, sy];
    };

    const spawnEnemy = (type, x, y) => {
      if (enemies.length >= 24) return;
      const hpScale = (1 + (safeLevel - 1) * 0.12) * loopMult * 1.2; // +20% enemy HP
      const bossHpMult = loopMult * 1.25; // +25% boss HP
      const spdScale = 1 + (game.loopCount - 1) * 0.12;
      const defs = {
        guard:        { r: 16, hp: Math.round(44 * hpScale),    spd: 92 * spdScale,  cd: 1.65, dmg: 11 },
        shotgun:      { r: 17, hp: Math.round(68 * hpScale),    spd: 82 * spdScale,  cd: 1.95, dmg: 10 },
        sniper:       { r: 15, hp: Math.round(46 * hpScale),    spd: 72 * spdScale,  cd: 2.25, dmg: 18 },
        brute:        { r: 20, hp: Math.round(108 * hpScale),   spd: 68 * spdScale,  cd: 1.85, dmg: 15 },
        wolf:         { r: 17, hp: Math.round(52 * hpScale),    spd: 132 * spdScale, cd: 1.4,  dmg: 13 },
        snake:        { r: 15, hp: Math.round(44 * hpScale),    spd: 98 * spdScale,  cd: 1.8,  dmg: 11 },
        ghost:        { r: 16, hp: Math.round(64 * hpScale),    spd: 88 * spdScale,  cd: 1.8,  dmg: 14 },
        imp:          { r: 14, hp: Math.round(48 * hpScale),    spd: 142 * spdScale, cd: 1.5,  dmg: 12 },
        golem:        { r: 22, hp: Math.round(150 * hpScale),   spd: 64 * spdScale,  cd: 2.1,  dmg: 17 },
        wisp:         { r: 15, hp: Math.round(62 * hpScale),    spd: 102 * spdScale, cd: 1.9,  dmg: 14 },
        boss_marco:   { r: 25, hp: Math.round(440 * bossHpMult), spd: 96 * spdScale,  cd: 1.4,  dmg: 16 },
        boss_warden:  { r: 27, hp: Math.round(590 * bossHpMult), spd: 80 * spdScale,  cd: 1.15, dmg: 17 },
        boss_alpha:   { r: 28, hp: Math.round(640 * bossHpMult), spd: 122 * spdScale, cd: 1.35, dmg: 19 },
        boss_reaper:  { r: 28, hp: Math.round(740 * bossHpMult), spd: 94 * spdScale,  cd: 1.1,  dmg: 20 }
      };
      const d = defs[type];
      if (!d) return;
      const isBoss = type.startsWith("boss_");
      const ascended = isBoss && game.loopCount >= 2;
      const [sx, sy] = findSafeSpot(x, y, d.r);
      const tunedCd = d.cd * 0.88 * (ascended ? 0.78 : 1);
      enemies.push({
        type, x: sx, y: sy, r: d.r, hp: d.hp, maxHp: d.hp, speed: d.spd, dmg: d.dmg,
        fireCd: 0.65 + Math.random() * tunedCd, baseFireCd: Math.max(0.45, tunedCd),
        abilityCd: ascended ? 3.3 : 4.5, blinkCd: 2.8 + Math.random() * 1.4,
        angle: Math.PI / 2, patrolDir: Math.random() < 0.5 ? 1 : -1,
        patrolTimer: 1.4 + Math.random() * 1.8,
        alerted: cfg.zone === "jungle" || ["imp", "golem", "wisp"].includes(type),
        alertFlash: 0, aimTelegraph: 0, hurtFlash: 0, frozenTimer: 0, burnTimer: 0, burnTick: 0,
        executable: false, execWarned: false,
        chargeTimer: 0, walkPhase: Math.random() * 10, ascended, orbitAngle: Math.random() * Math.PI * 2
      });
    };

    const slots = [
      [110, 150], [W - 110, 150], [320, 190], [160, 310], [W - 160, 310],
      [90, 460], [W - 90, 460], [260, 420], [380, 420], [150, 590],
      [W - 150, 590], [320, 620], [210, 220], [W - 210, 220], [240, 520], [W - 240, 520]
    ];
    let sIdx = 0;
    const nextSlot = () => slots[(sIdx++) % slots.length];
    const bump = (n) => (n > 0 ? Math.ceil(n * 1.35) : 0); // +35% enemy density

    for (let i = 0; i < bump(cfg.grunts || 0) + (cfg.zone === "compound" ? extraWave : 0); i++) { const [x, y] = nextSlot(); spawnEnemy("guard", x, y); }
    for (let i = 0; i < bump(cfg.shotgunners || 0); i++) { const [x, y] = nextSlot(); spawnEnemy("shotgun", x, y); }
    for (let i = 0; i < (cfg.snipers || 0); i++) { const [x, y] = nextSlot(); spawnEnemy("sniper", x, y); }
    for (let i = 0; i < (cfg.brutes || 0); i++) { const [x, y] = nextSlot(); spawnEnemy("brute", x, y); }
    for (let i = 0; i < bump(cfg.wolves || 0) + (cfg.zone === "jungle" ? extraWave : 0); i++) { const [x, y] = nextSlot(); spawnEnemy("wolf", x, y); }
    for (let i = 0; i < bump(cfg.snakes || 0); i++) { const [x, y] = nextSlot(); spawnEnemy("snake", x, y); }
    for (let i = 0; i < bump(cfg.ghosts || 0); i++) { const [x, y] = nextSlot(); spawnEnemy("ghost", x, y); }

    // Loop 2+ escalating magical/mythical enemies in both Fort & Jungle!
    if (game.loopCount >= 2) {
      const impCount = Math.min(4, 1 + Math.floor((game.loopCount - 1) * 0.9));
      const golemCount = game.loopCount >= 2 ? (safeLevel % 2 === 0 || game.loopCount >= 3 ? 1 : 0) : 0;
      const wispCount = game.loopCount >= 2 ? Math.min(3, Math.floor(game.loopCount / 2) + (safeLevel >= 4 ? 1 : 0)) : 0;
      for (let i = 0; i < impCount; i++) { const [x, y] = nextSlot(); spawnEnemy("imp", x, y); }
      for (let i = 0; i < golemCount; i++) { const [x, y] = nextSlot(); spawnEnemy("golem", x, y); }
      for (let i = 0; i < wispCount; i++) { const [x, y] = nextSlot(); spawnEnemy("wisp", x, y); }
    }

    if (cfg.bossType) {
      spawnEnemy(cfg.bossType, W / 2, 220);
      audio.playBossSpawn();
      triggerShake(13);
      vibrate(90);
    }

    const laptop = cfg.hasLaptop ? { x: W / 2, y: 120, hp: 180, maxHp: 180, destroyed: false } : null;
    const puppy = cfg.hasPuppy ? { x: W / 2, y: 120, freed: false } : null;
    const drone = hasUnlock("auto_drone") ? { x: player.x + 36, y: player.y - 24, angle: 0, fireCd: 0.4, orbit: 0 } : null;
    const orbitBlades = [];
    const bladeCount = (game.upgrades.orbit_blades || 0) > 0 ? 3 : 0;
    for (let i = 0; i < bladeCount; i++) orbitBlades.push({ angle: (i * Math.PI * 2) / bladeCount, x: player.x, y: player.y, hitCd: 0 });
    const magnetRange = 130 + (game.upgrades.magnet_aura || 0) * 190;

    game.world = {
      level: safeLevel, cfg, zone: cfg.zone, worldW: W, worldH: H, scale: fitScale,
      loopCount: game.loopCount, equippedPrimary: getEquippedPrimary(),
      hasGoldenAura: hasPerk("golden_aura"), magnetRange,
      obstacles, carpets, puddles, lasers, traps, player, enemies,
      projectiles: [], bombs: [], dashGhosts: [], koCorpses: [], pickups: [], slashArcs: [], lightningArcs: [], shockwaves: [],
      frostAxes: [],
      particles: [], floatingTexts: [], mirrorClone: null, mirrorAutoCd: 15,
      orbitBlades, timeSlowTimer: 0, barkTimer: 9.0,
      laptop, puppy, hasPuppy: Boolean(cfg.hasPuppy), drone, exitUnlocked: false,
      targetEnemy: null, camX: player.x, camY: player.y - 120, spawnEnemyFn: spawnEnemy
    };

    if (hasPerk("start_shield")) addText(player.x, player.y - 44, "STARTING SHIELD 4s!", "#38e1ff", 16, true);

    applyLoopStormTint();
    audio.setZone(cfg.zone);
    audio.setAlert(false);
    updateHUD();
    updateJourneyMeter(safeLevel, false);
  }

  /* ==================== FX & COLLISION ==================== */
  function spawnParticles(x, y, color, count = 8, speed = 135, shape = "dot") {
    const w = game.world; if (!w) return;
    const maxP = 120;
    for (let i = 0; i < count; i++) {
      if (w.particles.length >= maxP) w.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      w.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: (shape === "ember" ? 2.8 : 2.2) + Math.random() * 3.4,
        color, shape, rot: Math.random() * Math.PI * 2,
        life: 0.25 + Math.random() * 0.3, maxLife: 0.55
      });
    }
  }
  function addText(x, y, text, color = "#fff", size = 15, glow = false) {
    const w = game.world; if (!w) return;
    if (w.floatingTexts.length >= 28) w.floatingTexts.shift();
    w.floatingTexts.push({ x, y, text, color, size, glow, life: 0.85, maxLife: 0.85 });
  }
  function pushProjectile(pr) {
    const w = game.world; if (!w) return;
    if (w.projectiles.length >= 110) {
      if (!pr.friendly) {
        const dropIdx = w.projectiles.findIndex(p => !p.friendly);
        if (dropIdx >= 0) w.projectiles.splice(dropIdx, 1);
        else return;
      } else {
        w.projectiles.shift();
      }
    }
    w.projectiles.push(pr);
  }
  function pushShockwave(sw) {
    const w = game.world; if (!w) return;
    if (w.shockwaves.length >= 10) w.shockwaves.shift();
    w.shockwaves.push(sw);
  }
  function pushLightning(arc) {
    const w = game.world; if (!w) return;
    if (w.lightningArcs.length >= 14) w.lightningArcs.shift();
    w.lightningArcs.push(arc);
  }
  function pushSlashArc(arc) {
    const w = game.world; if (!w) return;
    if (w.slashArcs.length >= 10) w.slashArcs.shift();
    w.slashArcs.push(arc);
  }
  function spawnConfettiBurst(x, y, count = 16) {
    const colors = ["#fde047", "#38e1ff", "#fb923c", "#f472b6", "#4ade80", "#ffffff"];
    const cap = Math.min(26, count);
    for (let i = 0; i < cap; i++) {
      spawnParticles(x, y, colors[i % colors.length], 1, 140 + Math.random() * 140);
    }
  }
  function resolveCircleObstacle(entity, ob) {
    if (ob.shape === "circle") {
      const dx = entity.x - ob.x, dy = entity.y - ob.y, d = Math.hypot(dx, dy), minD = entity.r + ob.r;
      if (d < minD && d > 0.001) { entity.x += (dx / d) * (minD - d); entity.y += (dy / d) * (minD - d); }
    } else {
      const cx = Math.max(ob.x, Math.min(entity.x, ob.x + ob.w)), cy = Math.max(ob.y, Math.min(entity.y, ob.y + ob.h));
      const dx = entity.x - cx, dy = entity.y - cy, d = Math.hypot(dx, dy);
      if (d < entity.r && d > 0.001) { entity.x += (dx / d) * (entity.r - d); entity.y += (dy / d) * (entity.r - d); }
      else if (d === 0) entity.y = ob.y - entity.r;
    }
  }
  function pointHitsObstacle(x, y, r, ob) {
    if (ob.shape === "circle") return Math.hypot(x - ob.x, y - ob.y) < r + ob.r;
    const cx = Math.max(ob.x, Math.min(x, ob.x + ob.w)), cy = Math.max(ob.y, Math.min(y, ob.y + ob.h));
    return Math.hypot(x - cx, y - cy) < r;
  }

  /* ==================== COMBAT ==================== */
  function addRage(amt) {
    const w = game.world; if (!w) return;
    const p = w.player;
    if (p.rageTimer > 0) return;
    const mult = (game.upgrades.rage_boost || 0) > 0 ? 2 : 1;
    const prev = p.rage || 0;
    p.rage = Math.min(100, prev + amt * mult);
    if (prev < 100 && p.rage >= 100) {
      addText(p.x, p.y - 52, "SPARTAN RAGE READY!", "#fb923c", 18, true);
      spawnParticles(p.x, p.y, "#f97316", 12, 160, "ember");
      vibrate(50);
    }
  }

  function activateSpartanRage() {
    const w = game.world; if (!w || game.mode !== "playing") return;
    const p = w.player;
    if (p.rageTimer > 0 || (p.rage || 0) < 100) return;
    p.rage = 0;
    p.rageTimer = 6.0;
    p.speedBuff = Math.max(p.speedBuff, 6.0);
    p.shieldTimer = Math.max(p.shieldTimer, 1.4);
    if (audio && typeof audio.playRageActivate === "function") audio.playRageActivate();
    triggerShake(15); vibrate(95);
    pushShockwave({ x: p.x, y: p.y, maxRadius: 210, color: "#fb923c", life: 0.45, maxLife: 0.45 });
    spawnParticles(p.x, p.y, "#f97316", 22, 240, "ember");
    spawnParticles(p.x, p.y, "#fde047", 14, 190, "ember");
    addText(p.x, p.y - 56, "SPARTAN RAGE!!", "#fde047", 24, true);
    const glow = el("rage-screen-glow");
    if (glow) glow.classList.add("active");
    // Knock back nearby enemies on activation!
    w.enemies.forEach(e => {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d <= 190 && d > 1) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        e.x = Math.max(28, Math.min(w.worldW - 28, e.x + Math.cos(ang) * 52));
        e.y = Math.max(32, Math.min(w.worldH - 30, e.y + Math.sin(ang) * 52));
      }
    });
  }

  function handleEnemyKO(e) {
    const w = game.world; if (!w) return;
    audio.playEnemyKO(); game.kills++; registerCombo();
    if (game.kills > save.bestKills) save.bestKills = game.kills;
    const isBoss = e.type.startsWith("boss_");
    if (w.koCorpses) {
      if (w.koCorpses.length >= 16) w.koCorpses.shift();
      w.koCorpses.push({ x: e.x, y: e.y, type: e.type, angle: e.angle || 0, r: e.r, life: 1.5, maxLife: 1.5 });
    }
    addRage(isBoss ? 30 : 10);
    if (isBoss) {
      game.hitStopTimer = 0.06;
      game.slowMoTimer = 0.85;
      triggerShake(18);
      audio.playExplosion();
      spawnConfettiBurst(e.x, e.y, 26);
      spawnParticles(e.x, e.y, "#f97316", 18, 220, "ember");
      pushShockwave({ x: e.x, y: e.y, maxRadius: 215, color: "#fde047", life: 0.55, maxLife: 0.55 });
      addText(e.x, e.y - 46, "BOSS SHATTERED!", "#fde047", 24, true);
    } else {
      spawnConfettiBurst(e.x, e.y, 10);
    }
    // Vampire Heal upgrade OR Berserk Serum lifesteal
    const vamp = (game.upgrades.vampire_heal || 0) * 6 + (w.player.overdriveTimer > 0 ? 5 : 0);
    if (vamp > 0) {
      w.player.hp = Math.min(w.player.maxHp, w.player.hp + vamp);
      addText(w.player.x, w.player.y - 36, `+${vamp} HP`, "#4ade80", 16, true);
    }
    const isGolem = e.type === "golem";
    if (isGolem) {
      addText(e.x, e.y - 36, "GEM SHATTER!", "#67e8f9", 17, true);
      for (let g = 0; g < 3; g++) {
        w.pickups.push({ kind: "xp", x: e.x + (Math.random() - 0.5) * 34, y: e.y + (Math.random() - 0.5) * 34, val: 22 });
        w.pickups.push({ kind: "coin", x: e.x + (Math.random() - 0.5) * 34, y: e.y + (Math.random() - 0.5) * 34, val: 12 });
      }
    } else {
      w.pickups.push({ kind: "xp", x: e.x - 8, y: e.y + 4, val: isBoss ? 90 : 22 });
      w.pickups.push({ kind: "coin", x: e.x + 10, y: e.y - 2, val: isBoss ? 48 : 10 });
    }
    const roll = Math.random();
    if (roll < 0.14) w.pickups.push({ kind: "heal", x: e.x, y: e.y + 12 });
    else if (roll < 0.22) w.pickups.push({ kind: "speed", x: e.x, y: e.y + 12 });
    else if (roll < 0.29) w.pickups.push({ kind: "shield", x: e.x, y: e.y + 12 });
  }

  function executeBoss(e) {
    const w = game.world; if (!w || !e || e.hp <= 0) return;
    e.executable = false;
    e.hp = 0;
    if (audio && typeof audio.playExecution === "function") audio.playExecution();
    game.hitStopTimer = 0.06;
    game.slowMoTimer = 0.92;
    triggerShake(22); vibrate(140);
    spawnParticles(e.x, e.y, "#f97316", 24, 280, "ember");
    spawnParticles(e.x, e.y, "#fde047", 18, 240, "ember");
    pushShockwave({ x: e.x, y: e.y, maxRadius: 260, color: "#ff3b4e", life: 0.58, maxLife: 0.58 });
    addText(e.x, e.y - 60, "EXECUTION FINISH!", "#ff3b4e", 26, true);
    handleEnemyKO(e);
  }

  function damagePlayer(amount, label = null) {
    const w = game.world; if (!w || game.mode !== "playing") return;
    const p = w.player;
    if (p.dashTimer > 0 || p.shieldTimer > 0 || p.rageTimer > 0) return; // Invulnerable during Dash, Shield, or Spartan Rage!
    p.hp = Math.max(0, p.hp - amount);
    p.hurtFlash = 0.24; p.shieldTimer = 0.55;
    addRage(16);
    game.shake = 10; vibrate(25); audio.playHurt();
    addText(p.x, p.y - 28, label || `-${amount}`, "#ff5a6b", 18);
    spawnParticles(p.x, p.y, "#ff3b4e", 10, 145);
    const vig = el("vignette-overlay");
    if (vig) {
      vig.classList.add("danger");
      if (game.vigTimer) clearTimeout(game.vigTimer);
      game.vigTimer = setTimeout(() => { if (vig) vig.classList.remove("danger"); game.vigTimer = null; }, 260);
    }
    if (p.hp <= 0) handlePlayerDefeat();
  }

  function damageEnemy(e, rawDmg, isBackstab = false, hitAngle = null, isMelee = false, ignoreShield = false) {
    const w = game.world; if (!w || !e || e.hp <= 0) return;

    // Riot-Shield Brute blocks non-melee frontal shots unless armor-shredding!
    if (e.type === "brute" && !isMelee && !ignoreShield && hitAngle !== null) {
      const impactDir = normalizeAngle(hitAngle + Math.PI);
      if (Math.abs(normalizeAngle(impactDir - e.angle)) < 0.9) {
        addText(e.x, e.y - 30, "SHIELDED!", "#94a3b8", 13);
        audio.playRicochet();
        spawnParticles(e.x + Math.cos(e.angle) * 16, e.y + Math.sin(e.angle) * 16, "#38e1ff", 4, 80);
        return;
      }
    }

    const p = w.player;
    const inRage = p.rageTimer > 0;
    const critBonus = game.upgrades.crit_damage || 0;
    const auraCrit = hasPerk("golden_aura") ? 0.15 : 0;
    const isCrit = Math.random() < (0.12 + auraCrit + critBonus * 0.2 + (inRage ? 0.18 : 0));
    let dmg = rawDmg * getPlayerDmgMult() * (inRage ? 1.85 : 1);
    if (isBackstab) dmg *= 2.1 * (1 + (game.upgrades.backstab_bonus || 0) * 0.65);
    if (isCrit) dmg *= 2.15 + critBonus * 0.2;
    dmg = Math.round(dmg);

    e.hp -= dmg; e.hurtFlash = 0.1;
    if (!e.alerted) { e.alerted = true; e.alertFlash = 1.0; }
    audio.playHitMarker();

    addRage(isMelee ? 9 : 4);
    if (inRage && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + 7);
    }

    const dirX = hitAngle !== null ? Math.cos(hitAngle) : 0;
    const dirY = hitAngle !== null ? Math.sin(hitAngle) : 0;

    if (isBackstab) {
      audio.playBackstab();
      addText(e.x, e.y - 40, `BACKSTAB ${dmg}!`, "#38e1ff", 22, true);
      triggerShake(11, dirX, dirY);
      game.hitStopTimer = 0.045;
    } else if (isCrit) {
      addText(e.x, e.y - 36, `CRIT ${dmg}!`, "#fde047", 22, true);
      triggerShake(inRage ? 11 : 8, dirX, dirY);
      game.hitStopTimer = 0.045;
    } else {
      addText(e.x, e.y - 26, `${dmg}`, inRage ? "#fb923c" : "#ffffff", 15, false);
      triggerShake(inRage ? 6.5 : 3, dirX, dirY);
    }

    // Explosive Bullets splash damage
    if (!isMelee && (game.upgrades.explosive_bullets || 0) > 0) {
      const splashDmg = Math.round(dmg * 0.45 * game.upgrades.explosive_bullets);
      spawnParticles(e.x, e.y, "#f97316", 6, 130, "ember");
      audio.playExplosion();
      w.enemies.forEach(o => { if (o !== e && dist(e.x, e.y, o.x, o.y) < 76) o.hp -= splashDmg; });
    }

    // Chain Bolt upgrade arcs electricity from player hits across up to 4 enemies
    if ((game.upgrades.chain_bolt || 0) > 0 && Math.random() < (isMelee ? 0.8 : 0.55)) {
      fireChainLightning(e.x, e.y, e, true);
    }

    spawnParticles(e.x, e.y, e.frozenTimer > 0 ? "#7dd3fc" : isCrit ? "#fde047" : inRage ? "#f97316" : "#fbbf24", isCrit ? 10 : 5, isCrit ? 185 : 115, inRage || isCrit ? "ember" : "dot");

    // Boss Execution prompt below 15% HP
    const isBoss = e.type.startsWith("boss_");
    if (isBoss && e.hp > 0 && e.hp / e.maxHp <= 0.15) {
      e.executable = true;
      if (!e.execWarned) {
        e.execWarned = true;
        addText(e.x, e.y - 58, "EXECUTE! DASH IN!", "#ff3b4e", 21, true);
        vibrate(70);
      }
    }

    if (e.hp <= 0) handleEnemyKO(e);
  }

  function damageLaptop(dmg) {
    const w = game.world; if (!w || !w.laptop || w.laptop.destroyed) return;
    w.laptop.hp -= dmg;
    spawnParticles(w.laptop.x, w.laptop.y - 10, "#38e1ff", 6, 140);
    addText(w.laptop.x, w.laptop.y - 50, `-${dmg}`, "#7dd3fc", 16);
    if (w.laptop.hp <= 0) {
      w.laptop.destroyed = true;
      w.laptop.hp = 0;
      audio.playLaptopSmash(); vibrate(130); triggerShake(18);
      spawnParticles(w.laptop.x, w.laptop.y, "#f5a623", 20, 220, "ember");
      spawnParticles(w.laptop.x, w.laptop.y, "#38e1ff", 16, 190);
      pushShockwave({ x: w.laptop.x, y: w.laptop.y, maxRadius: 170, color: "#38e1ff", life: 0.45, maxLife: 0.45 });
      addText(w.laptop.x, w.laptop.y - 42, "GPS COORDINATES STOLEN!", "#fde047", 20, true);
      updateObjectiveText();
    }
  }

  function fireChainLightning(startX, startY, firstTarget, skipFirst = false) {
    const w = game.world;
    audio.playLightning();
    const hit = new Set();
    let curr = firstTarget;
    let prevX = startX, prevY = startY;
    for (let jump = 0; jump < 4 && curr; jump++) {
      hit.add(curr);
      if (!(skipFirst && jump === 0)) {
        pushLightning({ x1: prevX, y1: prevY, x2: curr.x, y2: curr.y, life: 0.16, maxLife: 0.16 });
        damageEnemy(curr, 24 - jump * 3, false, null, true);
      }
      prevX = curr.x; prevY = curr.y;
      let next = null, bestD = 185;
      w.enemies.forEach(e => {
        if (!hit.has(e) && e.hp > 0) {
          const d = dist(curr.x, curr.y, e.x, e.y);
          if (d < bestD) { bestD = d; next = e; }
        }
      });
      curr = next;
    }
  }

  function spawnShellCasing(x, y, fireAngle) {
    const w = game.world; if (!w || w.particles.length >= 120) return;
    const ejectA = fireAngle + Math.PI / 2 + (Math.random() - 0.5) * 0.55;
    const spd = 70 + Math.random() * 65;
    w.particles.push({
      x: x + Math.cos(fireAngle) * 8,
      y: y + Math.sin(fireAngle) * 8 - 4,
      vx: Math.cos(ejectA) * spd,
      vy: Math.sin(ejectA) * spd,
      r: 3.2,
      color: "#fbbf24",
      shape: "shell",
      rot: Math.random() * Math.PI * 2,
      life: 0.38 + Math.random() * 0.2,
      maxLife: 0.58
    });
  }

  function launchBomb(sx, sy, tx, ty, radius = 78, dmg = 22) {
    const w = game.world; if (!w) return;
    if (w.bombs.length >= 8) w.bombs.shift();
    const clampedX = Math.max(40, Math.min(w.worldW - 40, tx));
    const clampedY = Math.max(60, Math.min(w.worldH - 40, ty));
    w.bombs.push({ sx, sy, tx: clampedX, ty: clampedY, radius, fuse: 1.35, timer: 1.35, dmg });
    audio.playBombLaunch();
  }

  function triggerNearMiss(x, y) {
    const w = game.world; if (!w) return;
    const p = w.player;
    if ((p.nearMissCd || 0) > 0) return;
    p.nearMissCd = 0.7;
    addRage(8);
    audio.playNearMiss();
    vibrate(14);
    addText(p.x, p.y - 50, "NEAR MISS! +8 RAGE", "#38e1ff", 16, true);
    spawnParticles(x, y, "#38e1ff", 6, 120);
  }

  function performDash(dirX = null, dirY = null) {
    const w = game.world; if (!w || game.mode !== "playing") return;
    const p = w.player;
    if ((p.dashCd || 0) > 0 || (p.dashTimer || 0) > 0) return;

    let dx = dirX, dy = dirY;
    if (dx === null || dy === null) {
      dx = game.joy.dx; dy = game.joy.dy;
      if (game.keys.w || game.keys.ArrowUp) dy -= 1;
      if (game.keys.s || game.keys.ArrowDown) dy += 1;
      if (game.keys.a || game.keys.ArrowLeft) dx -= 1;
      if (game.keys.d || game.keys.ArrowRight) dx += 1;
    }
    const len = Math.hypot(dx, dy);
    const angle = len > 0.15 ? Math.atan2(dy, dx) : p.aimAngle;
    p.dashVx = Math.cos(angle) * 680;
    p.dashVy = Math.sin(angle) * 680;
    p.dashTimer = 0.38;
    p.dashCd = p.dashMaxCd || 1.55;
    p.dashGhostTick = 0;
    p.aimAngle = angle;

    audio.playDash();
    vibrate(18);
    spawnParticles(p.x, p.y, "#38e1ff", 8, 145);
    pushShockwave({ x: p.x, y: p.y, maxRadius: 56, color: "#38e1ff", life: 0.25, maxLife: 0.25 });
  }

  function fireBurstRound() {
    const w = game.world; if (!w) return;
    const p = w.player;
    const angle = game.burstAngle + (Math.random() - 0.5) * 0.04;
    const pierce = (game.upgrades.piercing_rounds || 0) > 0;
    const multi = game.upgrades.multishot || 0;
    audio.playShoot("burst");
    const count = 1 + multi;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 9;
      const perp = angle + Math.PI / 2;
      pushProjectile({
        friendly: true, ignoreShield: true,
        x: p.x + Math.cos(perp) * off + Math.cos(angle) * 18,
        y: p.y + Math.sin(perp) * off + Math.sin(angle) * 18,
        vx: Math.cos(angle) * 690, vy: Math.sin(angle) * 690,
        r: 6.2, dmg: 22, pierce, bounces: 0, life: 1.5, color: "#38e1ff"
      });
    }
    spawnShellCasing(p.x, p.y, angle);
    triggerShake(2.2, -Math.cos(angle), -Math.sin(angle));
  }

  function firePlayerVolley() {
    const w = game.world; if (!w) return;
    const p = w.player;
    const primary = getEquippedPrimary();
    const angle = p.aimAngle;
    const pierce = (game.upgrades.piercing_rounds || 0) > 0;
    const multi = game.upgrades.multishot || 0;
    const diag = game.upgrades.diagonal_shot || 0;
    const back = game.upgrades.back_shot || 0;

    p.recoil = 1;
    if (primary === "chain_lightning" && w.targetEnemy && w.targetEnemy.type) {
      fireChainLightning(p.x, p.y - 6, w.targetEnemy);
    } else if (primary === "tactical_smg") {
      audio.playShoot("smg");
      const count = 1 + multi;
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * 0.14 + (i - (count - 1) / 2) * 0.08;
        pushProjectile({ friendly: true, x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, vx: Math.cos(a) * 650, vy: Math.sin(a) * 650, r: 5.2, dmg: 12, pierce, bounces: 0, life: 1.25, color: "#fde047" });
      }
      spawnShellCasing(p.x, p.y, angle);
      triggerShake(1.6, -Math.cos(angle), -Math.sin(angle));
    } else if (primary === "burst_blaster") {
      game.burstAngle = angle;
      fireBurstRound();
      game.burstQueue = 2;
      game.burstTimer = 0.06;
    } else if (primary === "plasma_shotgun") {
      audio.playShoot("shotgun");
      const pellets = 5 + multi;
      for (let i = 0; i < pellets; i++) {
        const a = angle + (i - (pellets - 1) / 2) * 0.15;
        pushProjectile({ friendly: true, x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 6.5, dmg: 16, pierce, bounces: 0, life: 0.72, color: "#fb923c" });
      }
    } else if (primary === "dual_plasma") {
      audio.playShoot("dual");
      const pairs = 1 + multi;
      for (let i = 0; i < pairs; i++) {
        const off = (i - (pairs - 1) / 2) * 10;
        const perp = angle + Math.PI / 2;
        pushProjectile({ friendly: true, x: p.x + Math.cos(perp) * (off - 5), y: p.y + Math.sin(perp) * (off - 5), vx: Math.cos(angle) * 600, vy: Math.sin(angle) * 600, r: 6, dmg: 20, pierce, bounces: 0, life: 1.5, color: "#38e1ff" });
        pushProjectile({ friendly: true, x: p.x + Math.cos(perp) * (off + 5), y: p.y + Math.sin(perp) * (off + 5), vx: Math.cos(angle) * 600, vy: Math.sin(angle) * 600, r: 6, dmg: 20, pierce, bounces: 0, life: 1.5, color: "#fde047" });
      }
    } else if (primary === "ricochet_chakram") {
      audio.playShoot("chakram");
      const count = 1 + multi;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.14;
        pushProjectile({ friendly: true, kind: "chakram", x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, r: 10, dmg: 25, pierce: false, bounces: 3, life: 2.6, color: "#38e1ff" });
      }
    } else {
      audio.playShoot("pistol");
      const count = 1 + multi;
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 10;
        const perp = angle + Math.PI / 2;
        pushProjectile({ friendly: true, x: p.x + Math.cos(perp) * off + Math.cos(angle) * 16, y: p.y + Math.sin(perp) * off + Math.sin(angle) * 16, vx: Math.cos(angle) * 530, vy: Math.sin(angle) * 530, r: 6.5, dmg: 19, pierce, bounces: 0, life: 1.65, color: "#fde047" });
      }
    }

    if (diag > 0) {
      [-0.45, 0.45].forEach(da => {
        const a = angle + da;
        pushProjectile({ friendly: true, x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, vx: Math.cos(a) * 500, vy: Math.sin(a) * 500, r: 5.5, dmg: 15, pierce, bounces: 0, life: 1.4, color: "#7dd3fc" });
      });
    }
    if (back > 0) {
      const ba = angle + Math.PI;
      pushProjectile({ friendly: true, x: p.x + Math.cos(ba) * 14, y: p.y + Math.sin(ba) * 14, vx: Math.cos(ba) * 500, vy: Math.sin(ba) * 500, r: 5.5, dmg: 17, pierce, bounces: 0, life: 1.4, color: "#c084fc" });
    }

    const aspdMult = Math.pow(0.76, game.upgrades.attack_speed || 0) * ((p.overdriveTimer > 0 || p.rageTimer > 0) ? 0.5 : 1);
    const baseCd = primary === "tactical_smg" ? 0.095 : primary === "burst_blaster" ? 0.42 : primary === "dual_plasma" ? 0.22 : primary === "plasma_shotgun" ? 0.46 : primary === "chain_lightning" ? 0.36 : primary === "ricochet_chakram" ? 0.4 : 0.31;
    p.fireCd = baseCd * aspdMult;
  }

  function triggerMeteorStomp(p, w, dmgMult = 1) {
    const lvl = game.upgrades.meteor_stomp || 0;
    if (lvl <= 0) return;
    const waveR = 175 + lvl * 25;
    pushShockwave({ x: p.x, y: p.y, maxRadius: waveR, color: "#fde047", life: 0.42, maxLife: 0.42 });
    audio.playExplosion(); triggerShake(12);
    spawnParticles(p.x, p.y, "#f97316", 14, 190, "ember");
    addText(p.x, p.y - 54, "METEOR STOMP!", "#fde047", 18, true);
    w.enemies.forEach(e => {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d <= waveR && d > 1) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        e.x = Math.max(26, Math.min(w.worldW - 26, e.x + Math.cos(ang) * 58));
        e.y = Math.max(30, Math.min(w.worldH - 28, e.y + Math.sin(ang) * 58));
        damageEnemy(e, Math.round(28 * lvl * dmgMult), false, ang, true);
      }
    });
  }

  function performSlash() {
    const w = game.world; if (!w || game.mode !== "playing") return;
    const p = w.player; if (p.slashCd > 0) return;

    // Check for Boss Execution finisher first!
    const execBoss = w.enemies.find(e => e.executable && dist(p.x, p.y, e.x, e.y) <= 165);
    if (execBoss) {
      executeBoss(execBoss);
      p.slashCd = 0.4;
      return;
    }

    // 3-Hit Blades of Chaos Combo: Left Sweep -> Right Sweep -> Spinning Slam Finisher
    const step = p.slashComboWindow > 0 ? p.slashComboStep : 0;
    p.slashComboStep = (step + 1) % 3;
    p.slashComboWindow = 1.15;

    const isFinisher = step === 2;
    const isCyber = hasUnlock("cyber_katana");
    const hasInferno = (game.upgrades.blade_inferno || 0) > 0;
    const baseRadius = isCyber ? 138 : 112;
    const radius = isFinisher ? baseRadius + 32 : baseRadius;
    const spread = isFinisher ? Math.PI * 2 : (isCyber ? 2.85 : 2.35);

    if (audio && typeof audio.playChainSlash === "function") audio.playChainSlash(step);
    else audio.playSlash(isCyber);
    vibrate(isFinisher ? 65 : 30);
    if (isFinisher || isCyber || p.rageTimer > 0) game.hitStopTimer = 0.045;
    if (isFinisher) {
      triggerShake(p.rageTimer > 0 ? 14 : 10);
      pushShockwave({ x: p.x, y: p.y, maxRadius: radius + 24, color: hasInferno ? "#f97316" : "#fbbf24", life: 0.38, maxLife: 0.38 });
      addText(p.x, p.y - 46, "SLAM FINISHER!", "#fb923c", 18, true);
    }

    pushSlashArc({
      x: p.x, y: p.y, angle: p.aimAngle, radius, spread,
      shock: isCyber || isFinisher, inferno: hasInferno, comboStep: step,
      life: 0.28, maxLife: 0.28
    });

    // Flying ember trail along the arc
    const emberCount = isFinisher ? 16 : 9;
    for (let i = 0; i < emberCount; i++) {
      const a = p.aimAngle - spread / 2 + (i / Math.max(1, emberCount - 1)) * spread;
      const ex = p.x + Math.cos(a) * (radius * 0.85);
      const ey = p.y + Math.sin(a) * (radius * 0.85);
      spawnParticles(ex, ey, hasInferno || p.rageTimer > 0 ? "#f97316" : "#fde047", 1, 95, "ember");
    }

    // Shatter enemy bullets inside chain-slash arc (360° on finisher!)
    let cleared = 0;
    const bulletRange = radius + (isFinisher ? 34 : 18);
    w.projectiles = w.projectiles.filter(pr => {
      if (pr.friendly) return true;
      if (dist(p.x, p.y, pr.x, pr.y) <= bulletRange) {
        spawnParticles(pr.x, pr.y, "#fde047", 3, 95, "ember");
        cleared++;
        return false;
      }
      return true;
    });
    if (cleared > 0) addText(p.x, p.y - 42, `SHATTER ×${cleared}!`, "#38e1ff", 16, true);

    const baseDmg = (isCyber ? 58 : 40) + (isFinisher ? 26 : 0);
    w.enemies.forEach(e => {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d <= radius + e.r) {
        const angTo = Math.atan2(e.y - p.y, e.x - p.x);
        const isBackstab = Math.abs(normalizeAngle(angTo - e.angle)) < 1.3;
        damageEnemy(e, baseDmg, isBackstab, angTo, true);
        if (hasInferno && e.hp > 0) {
          e.burnTimer = Math.max(e.burnTimer || 0, 3.2);
          spawnParticles(e.x, e.y, "#f97316", 4, 100, "ember");
        }
        // Knock enemies backward & check for Wall-Slam bonus damage!
        if (e.hp > 0 && !e.type.startsWith("boss_")) {
          const kb = isFinisher ? 74 : 46;
          const nx = e.x + Math.cos(angTo) * kb;
          const ny = e.y + Math.sin(angTo) * kb;
          const hitWall = nx < 30 || nx > w.worldW - 30 || ny < 34 || ny > w.worldH - 32 ||
            w.obstacles.some(ob => pointHitsObstacle(nx, ny, e.r, ob));
          e.x = Math.max(26, Math.min(w.worldW - 26, nx));
          e.y = Math.max(30, Math.min(w.worldH - 28, ny));
          if (hitWall) {
            damageEnemy(e, 24, false, angTo, true);
            addText(e.x, e.y - 48, "WALL SLAM!", "#fb923c", 16, true);
            triggerShake(9, Math.cos(angTo), Math.sin(angTo));
            spawnParticles(e.x, e.y, "#f97316", 7, 160, "ember");
          }
        }
      }
    });

    // Frost Axe Recall: hurl spinning icy axe that freezes & boomerangs back!
    if ((game.upgrades.frost_axe || 0) > 0 && w.frostAxes.length < 2) {
      if (audio && typeof audio.playAxeThrow === "function") audio.playAxeThrow();
      w.frostAxes.push({
        x: p.x + Math.cos(p.aimAngle) * 18,
        y: p.y + Math.sin(p.aimAngle) * 18,
        vx: Math.cos(p.aimAngle) * 510,
        vy: Math.sin(p.aimAngle) * 510,
        returning: false,
        hitSet: new Set(),
        life: 1.5, maxLife: 1.5
      });
    }

    // Meteor Stomp on finisher slash too!
    if (isFinisher && (game.upgrades.meteor_stomp || 0) > 0) {
      triggerMeteorStomp(p, w, 1.0);
    }

    if (w.laptop && !w.laptop.destroyed && dist(p.x, p.y, w.laptop.x, w.laptop.y) <= radius + 36) damageLaptop(isCyber ? 68 : 48);
    const cdBase = isFinisher ? 0.54 : 0.28;
    const haste = (1 - (game.upgrades.shadow_dash || 0) * 0.12) * (p.rageTimer > 0 ? 0.65 : 1);
    p.slashCd = Math.max(0.18, cdBase * haste);
  }

  function performGadget() {
    const w = game.world; if (!w || game.mode !== "playing") return;
    const p = w.player; if (p.gadgetCd > 0) return;

    // Bonus active abilities from draft upgrades trigger alongside the gadget!
    if ((game.upgrades.mirror_clone || 0) > 0) {
      w.mirrorClone = { x: p.x + Math.cos(p.aimAngle) * 28, y: p.y + Math.sin(p.aimAngle) * 28, life: 5.0, maxLife: 5.0 };
      addText(w.mirrorClone.x, w.mirrorClone.y - 36, "MIRROR CLONE!", "#67e8f9", 16, true);
    }
    if ((game.upgrades.time_slow || 0) > 0) {
      w.timeSlowTimer = 4.0;
      addText(p.x, p.y - 62, "TIME-SLOW 4s!", "#38bdf8", 18, true);
    }

    const gadget = getEquippedGadget();
    if (gadget === "berserk_serum") {
      p.overdriveTimer = 8.0;
      p.speedBuff = 8.0;
      audio.playOverdrive(); vibrate(65); triggerShake(8);
      addText(p.x, p.y - 44, "BERSERK OVERDRIVE 8s!", "#fb923c", 18, true);
      spawnParticles(p.x, p.y, "#fb923c", 24, 220);
      p.gadgetCd = 14.0;
      return;
    }

    audio.playFreeze(); vibrate(55); triggerShake(9);
    const range = gadget === "cryo_grenade" ? 280 : 220;
    const freezeDur = gadget === "cryo_grenade" ? 4.0 : 1.7;
    pushShockwave({ x: p.x, y: p.y, maxRadius: range, color: "#7dd3fc", life: 0.4, maxLife: 0.4 });
    spawnParticles(p.x, p.y, "#7dd3fc", 28, 260);
    addText(p.x, p.y - 44, gadget === "cryo_grenade" ? "CRYO FREEZE 4s!" : "EMP PULSE!", "#bae6fd", 18, true);
    w.projectiles = w.projectiles.filter(pr => pr.friendly || dist(p.x, p.y, pr.x, pr.y) > range);
    w.enemies.forEach(e => {
      if (dist(p.x, p.y, e.x, e.y) <= range) {
        e.frozenTimer = Math.max(e.frozenTimer, freezeDur);
        damageEnemy(e, gadget === "cryo_grenade" ? 26 : 32, false, null, true);
        addText(e.x, e.y - 36, "FROZEN", "#7dd3fc", 13);
      }
    });
    if (w.laptop && !w.laptop.destroyed && dist(p.x, p.y, w.laptop.x, w.laptop.y) <= range) damageLaptop(40);
    p.gadgetCd = p.gadgetMaxCd;
  }

  /* ==================== MAIN TICK ==================== */
  function update(dt) {
    if (game.mode !== "playing") return;
    if (game.hitStopTimer > 0) { game.hitStopTimer = Math.max(0, game.hitStopTimer - dt); return; }
    if (game.slowMoTimer > 0) { game.slowMoTimer -= dt; dt *= 0.28; }
    const w = game.world; if (!w) return;
    const p = w.player;
    game.time += dt;
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 28);
    game.shakeX *= 0.8; game.shakeY *= 0.8;

    // Combo decay timer
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) {
        game.comboCount = 0;
        const badge = el("combo-badge");
        if (badge) badge.classList.add("hidden");
      }
    }

    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.speedBuff = Math.max(0, p.speedBuff - dt);
    p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
    p.stompCd = Math.max(0, (p.stompCd || 0) - dt);
    p.slashComboWindow = Math.max(0, (p.slashComboWindow || 0) - dt);
    if (p.slashComboWindow <= 0) p.slashComboStep = 0;

    if (p.rageTimer > 0) {
      p.rageTimer = Math.max(0, p.rageTimer - dt);
      if (Math.random() < 0.35) spawnParticles(p.x + (Math.random() - 0.5) * 20, p.y + (Math.random() - 0.5) * 16, "#f97316", 1, 75, "ember");
      const glow = el("rage-screen-glow");
      if (glow) glow.classList.toggle("active", p.rageTimer > 0);
    }

    p.recoil = Math.max(0, p.recoil - dt * 6);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.slashCd = Math.max(0, p.slashCd - dt);
    p.gadgetCd = Math.max(0, p.gadgetCd - dt);
    p.dashCd = Math.max(0, (p.dashCd || 0) - dt);
    p.nearMissCd = Math.max(0, (p.nearMissCd || 0) - dt);

    // 3-round Burst Assault Blaster queue
    if (game.burstQueue > 0) {
      game.burstTimer -= dt;
      if (game.burstTimer <= 0) {
        if (w.targetEnemy) game.burstAngle = Math.atan2(w.targetEnemy.y - p.y, w.targetEnemy.x - p.x);
        fireBurstRound();
        game.burstQueue--;
        game.burstTimer = 0.06;
      }
    }

    // Time-Slow Bubble timer (slows enemy bullets, traps, bosses to 40% speed!)
    if (w.timeSlowTimer > 0) w.timeSlowTimer = Math.max(0, w.timeSlowTimer - dt);
    const enemyDt = w.timeSlowTimer > 0 ? dt * 0.4 : dt;

    // Puppy Spirit Bark permanent perk (Loop 3+): stuns nearby enemies every 9s
    if (hasPerk("puppy_bark") && w.enemies.length > 0) {
      w.barkTimer -= dt;
      if (w.barkTimer <= 0) {
        w.barkTimer = 9.0;
        audio.playBark();
        pushShockwave({ x: p.x, y: p.y, maxRadius: 210, color: "#fde047", life: 0.45, maxLife: 0.45 });
        addText(p.x, p.y - 52, "PUPPY SPIRIT BARK!", "#fde047", 17, true);
        w.enemies.forEach(e => {
          if (dist(p.x, p.y, e.x, e.y) <= 210) e.frozenTimer = Math.max(e.frozenTimer, 1.8);
        });
      }
    }

    // Mirror Clone decoy update & auto-refresh
    if (w.mirrorClone) {
      w.mirrorClone.life -= dt;
      if (w.mirrorClone.life <= 0) {
        const mc = w.mirrorClone;
        w.mirrorClone = null;
        audio.playExplosion(); triggerShake(9);
        pushShockwave({ x: mc.x, y: mc.y, maxRadius: 145, color: "#38e1ff", life: 0.38, maxLife: 0.38 });
        spawnConfettiBurst(mc.x, mc.y, 18);
        addText(mc.x, mc.y - 30, "DECOY BLAST!", "#67e8f9", 17, true);
        w.enemies.forEach(e => { if (dist(mc.x, mc.y, e.x, e.y) <= 145) damageEnemy(e, 48 * (game.upgrades.mirror_clone || 1), false, null, true); });
      }
    } else if ((game.upgrades.mirror_clone || 0) > 0) {
      w.mirrorAutoCd -= dt;
      if (w.mirrorAutoCd <= 0) {
        w.mirrorAutoCd = 16;
        w.mirrorClone = { x: p.x + 28, y: p.y - 12, life: 5.0, maxLife: 5.0 };
        addText(w.mirrorClone.x, w.mirrorClone.y - 34, "DECOY READY!", "#67e8f9", 15, true);
      }
    }

    // Orbiting Fire/Ice Blades slice bullets & enemies automatically
    if (w.orbitBlades && w.orbitBlades.length > 0) {
      w.orbitBlades.forEach(b => {
        b.angle += dt * 3.8;
        b.x = p.x + Math.cos(b.angle) * 62;
        b.y = p.y + Math.sin(b.angle) * 62 - 4;
        b.hitCd = Math.max(0, b.hitCd - dt);
        if (b.hitCd <= 0) {
          w.enemies.forEach(e => {
            if (dist(b.x, b.y, e.x, e.y) < e.r + 18) {
              damageEnemy(e, 18 * (game.upgrades.orbit_blades || 1), false, null, true);
              b.hitCd = 0.32;
            }
          });
        }
      });
      w.projectiles = w.projectiles.filter(pr => {
        if (pr.friendly) return true;
        const sliced = w.orbitBlades.some(b => dist(b.x, b.y, pr.x, pr.y) < pr.r + 16);
        if (sliced) spawnParticles(pr.x, pr.y, "#fde047", 3, 70);
        return !sliced;
      });
    }

    // Shield Orb auto-refresh passive
    if ((game.upgrades.shield_orb || 0) > 0) {
      p.shieldOrbCd -= dt;
      if (p.shieldOrbCd <= 0) {
        p.shieldTimer = Math.max(p.shieldTimer, 2.5);
        p.shieldOrbCd = 14;
        addText(p.x, p.y - 38, "SHIELD ORB!", "#38e1ff", 14, true);
      }
    }

    let mx = game.joy.dx, my = game.joy.dy;
    if (game.keys.w || game.keys.ArrowUp) my -= 1;
    if (game.keys.s || game.keys.ArrowDown) my += 1;
    if (game.keys.a || game.keys.ArrowLeft) mx -= 1;
    if (game.keys.d || game.keys.ArrowRight) mx += 1;
    const mLen = Math.hypot(mx, my);
    p.wasMoving = p.moving;
    p.moving = mLen > 0.1;

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.x += p.dashVx * dt;
      p.y += p.dashVy * dt;
      p.dashGhostTick = (p.dashGhostTick || 0) - dt;
      if (p.dashGhostTick <= 0) {
        p.dashGhostTick = 0.045;
        if (w.dashGhosts.length >= 12) w.dashGhosts.shift();
        w.dashGhosts.push({ x: p.x, y: p.y, life: 0.24, maxLife: 0.24 });
      }
      p.moving = true;
    } else if (p.moving) {
      p.moveTime = (p.moveTime || 0) + dt;
      const spdMult = (1 + (game.upgrades.shadow_dash || 0) * 0.16) * (p.speedBuff > 0 ? 1.32 : 1) * (p.rageTimer > 0 ? 1.5 : 1);
      p.x += (mx / Math.max(1, mLen)) * p.speed * spdMult * dt;
      p.y += (my / Math.max(1, mLen)) * p.speed * spdMult * dt;
      p.walkPhase += dt * spdMult;
      p.aimAngle = Math.atan2(my, mx);
    } else {
      // Meteor Stomp heavy ground slam when stopping after a dash/sprint!
      if (p.wasMoving && (p.moveTime || 0) > 0.28 && (p.stompCd || 0) <= 0 && (game.upgrades.meteor_stomp || 0) > 0) {
        p.stompCd = 1.9;
        triggerMeteorStomp(p, w, 0.85);
      }
      p.moveTime = 0;
    }
    p.x = Math.max(26, Math.min(w.worldW - 26, p.x));
    p.y = Math.max(30, Math.min(w.worldH - 28, p.y));
    w.obstacles.forEach(ob => resolveCircleObstacle(p, ob));

    // Auto-execute boss when dashing right into them while EXECUTION flashes!
    const nearExec = w.enemies.find(e => e.executable && dist(p.x, p.y, e.x, e.y) <= 95);
    if (nearExec) executeBoss(nearExec);

    // Update Frost Axe Recall boomerang axes
    if (w.frostAxes && w.frostAxes.length > 0) {
      for (let i = w.frostAxes.length - 1; i >= 0; i--) {
        const ax = w.frostAxes[i];
        ax.life -= dt;
        if (!ax.returning && ax.life < ax.maxLife - 0.45) {
          ax.returning = true;
          ax.hitSet.clear();
        }
        if (ax.returning) {
          const toP = Math.atan2(p.y - ax.y, p.x - ax.x);
          ax.vx = Math.cos(toP) * 580;
          ax.vy = Math.sin(toP) * 580;
          if (dist(ax.x, ax.y, p.x, p.y) < 26) { w.frostAxes.splice(i, 1); continue; }
        }
        ax.x += ax.vx * dt; ax.y += ax.vy * dt;
        w.enemies.forEach(e => {
          if (e.hp > 0 && !ax.hitSet.has(e) && dist(ax.x, ax.y, e.x, e.y) < e.r + 22) {
            ax.hitSet.add(e);
            e.frozenTimer = Math.max(e.frozenTimer, 1.8);
            damageEnemy(e, 28 * (game.upgrades.frost_axe || 1), false, Math.atan2(ax.vy, ax.vx), true);
            spawnParticles(e.x, e.y, "#7dd3fc", 6, 120);
          }
        });
        if (ax.life <= 0) w.frostAxes.splice(i, 1);
      }
    }

    let nearest = null, nearestD = 430;
    w.enemies.forEach(e => { const d = dist(p.x, p.y, e.x, e.y); if (d < nearestD) { nearestD = d; nearest = e; } });
    if (!nearest && w.laptop && !w.laptop.destroyed && dist(p.x, p.y, w.laptop.x, w.laptop.y) < 460) nearest = w.laptop;
    w.targetEnemy = nearest;

    const autoChip = el("autofire-chip");
    if (autoChip) {
      if (!p.moving && nearest) {
        p.aimAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
        autoChip.textContent = p.rageTimer > 0 ? "SPARTAN RAGE!" : p.overdriveTimer > 0 ? "OVERDRIVE!" : "AUTO-FIRING";
        autoChip.classList.add("firing");
        if (p.fireCd <= 0) firePlayerVolley();
      } else {
        autoChip.textContent = nearest ? "STOP TO AUTO-FIRE" : "AUTO-AIM READY";
        autoChip.classList.remove("firing");
      }
    } else if (!p.moving && nearest) {
      p.aimAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
      if (p.fireCd <= 0) firePlayerVolley();
    }

    if (w.drone) {
      w.drone.orbit += dt * 2.4;
      w.drone.x = p.x + Math.cos(w.drone.orbit) * 44;
      w.drone.y = p.y + Math.sin(w.drone.orbit) * 44 - 6;
      w.drone.fireCd -= dt;
      if (nearest && w.drone.fireCd <= 0) {
        w.drone.angle = Math.atan2(nearest.y - w.drone.y, nearest.x - w.drone.x);
        pushProjectile({ friendly: true, x: w.drone.x, y: w.drone.y, vx: Math.cos(w.drone.angle) * 530, vy: Math.sin(w.drone.angle) * 530, r: 4.8, dmg: 13, pierce: false, bounces: 0, life: 1.3, color: "#34d399" });
        w.drone.fireCd = 0.54;
      }
    }

    w.lasers.forEach(l => {
      l.active = (((game.time + l.phase) % l.period) / l.period) < 0.62;
      if (l.active && Math.abs(p.y - l.y1) < p.r + 4 && p.x > l.x1 && p.x < l.x2) damagePlayer(14, "LASER!");
    });
    w.traps.forEach(t => {
      if (!t.sprung && dist(p.x, p.y, t.x, t.y) < p.r + 12) { t.sprung = true; damagePlayer(16, "BEAR TRAP!"); }
    });

    let anyAlert = false;
    const aggroTarget = w.mirrorClone || p;
    w.enemies.forEach(e => {
      e.hurtFlash = Math.max(0, e.hurtFlash - dt);
      e.alertFlash = Math.max(0, e.alertFlash - dt);
      // Blade Inferno burning DoT
      if ((e.burnTimer || 0) > 0 && e.hp > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        e.burnTick = (e.burnTick || 0) - dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.45;
          const bDmg = 10 * (game.upgrades.blade_inferno || 1);
          e.hp -= bDmg;
          spawnParticles(e.x, e.y - 6, "#f97316", 2, 70, "ember");
          if (e.hp <= 0) { handleEnemyKO(e); return; }
        }
      }
      if (e.frozenTimer > 0) { e.frozenTimer -= enemyDt; e.aimTelegraph = 0; return; }

      const dToP = dist(e.x, e.y, aggroTarget.x, aggroTarget.y);
      const angToP = Math.atan2(aggroTarget.y - e.y, aggroTarget.x - e.x);

      if (!e.alerted) {
        e.patrolTimer -= enemyDt;
        if (e.patrolTimer <= 0) { e.patrolDir *= -1; e.patrolTimer = 2.0 + Math.random() * 1.4; }
        e.x += e.patrolDir * e.speed * 0.45 * enemyDt;
        e.angle = e.patrolDir > 0 ? 0 : Math.PI;
        e.walkPhase += enemyDt * 0.6;
        if ((dToP < 165 && Math.abs(normalizeAngle(angToP - e.angle)) < 0.6) || dToP < 82) {
          e.alerted = true; e.alertFlash = 1.0; audio.playAlert();
        }
      }

      if (e.alerted) {
        anyAlert = true;
        e.angle = angToP;

        // Loop 2+ Shadow Imp teleport blink
        if (e.type === "imp") {
          e.blinkCd -= enemyDt;
          if (e.blinkCd <= 0) {
            e.blinkCd = 2.6 + Math.random() * 1.4;
            spawnParticles(e.x, e.y, "#e879f9", 10, 120);
            const ba = Math.random() * Math.PI * 2;
            e.x = Math.max(40, Math.min(w.worldW - 40, aggroTarget.x + Math.cos(ba) * 145));
            e.y = Math.max(60, Math.min(w.worldH - 60, aggroTarget.y + Math.sin(ba) * 145));
            spawnParticles(e.x, e.y, "#fde047", 10, 120);
          }
        }

        // Boss special multi-phase + Ascended bullet-hell abilities
        if (e.type.startsWith("boss_")) {
          e.abilityCd -= enemyDt;
          if (e.abilityCd <= 0) {
            e.abilityCd = e.ascended ? 3.2 : (e.type === "boss_warden" ? 4.2 : 5.4);
            const ringCount = e.ascended ? 10 : 8;
            if (e.type === "boss_marco") {
              e.chargeTimer = 0.7;
              addText(e.x, e.y - 40, "CHARGE!", "#fb923c", 16, true);
              audio.playMissileLaunch();
              pushProjectile({ friendly: false, kind: "missile", homing: true, x: e.x, y: e.y, vx: Math.cos(angToP) * 195, vy: Math.sin(angToP) * 195, r: 9, dmg: 20, color: "#fb923c", life: 3.6 });
              if (e.ascended) {
                for (let k = 0; k < 8; k++) {
                  const a = (k / 8) * Math.PI * 2 + game.time;
                  pushProjectile({ friendly: false, x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 7, dmg: 15, color: "#fb923c", life: 3.0 });
                }
              }
              if (w.enemies.length < 14) w.spawnEnemyFn("guard", Math.max(60, Math.min(w.worldW - 60, e.x + 80)), e.y);
            } else if (e.type === "boss_alpha") {
              e.chargeTimer = 0.65;
              if (w.traps.length < 12) {
                w.traps.push({ x: Math.max(70, Math.min(w.worldW - 70, p.x + (Math.random() - 0.5) * 140)), y: Math.max(120, Math.min(w.worldH - 120, p.y + (Math.random() - 0.5) * 140)), sprung: false });
              }
              addText(e.x, e.y - 40, "HOWL!", "#fde047", 16, true);
              if (e.ascended) {
                for (let k = 0; k < 10; k++) {
                  const a = (k / 10) * Math.PI * 2 + game.time;
                  pushProjectile({ friendly: false, x: e.x, y: e.y, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, r: 7, dmg: 16, color: "#e879f9", life: 3.0 });
                }
              }
            } else if (e.type === "boss_warden") {
              for (let k = 0; k < ringCount; k++) {
                const a = (k / ringCount) * Math.PI * 2 + game.time;
                pushProjectile({ friendly: false, x: e.x, y: e.y, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, r: 7.5, dmg: 15, color: "#ff3b4e", life: 2.8 });
              }
              launchBomb(e.x, e.y, p.x, p.y, 82, 24);
              audio.playMissileLaunch();
              [-0.35, 0.35].forEach(da => {
                const a = angToP + da;
                pushProjectile({ friendly: false, kind: "missile", homing: false, x: e.x, y: e.y, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 9, dmg: 20, color: "#ff3b4e", life: 3.2 });
              });
            } else if (e.type === "boss_reaper") {
              const rc = e.ascended ? 10 : 6;
              for (let k = 0; k < rc; k++) {
                const a = (k / rc) * Math.PI * 2 + game.time;
                pushProjectile({ friendly: false, x: e.x, y: e.y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, r: 8, dmg: 17, color: "#34d399", life: 3.0 });
              }
              launchBomb(e.x, e.y, p.x + (Math.random() - 0.5) * 60, p.y + (Math.random() - 0.5) * 60, 86, 26);
              audio.playMissileLaunch();
              pushProjectile({ friendly: false, kind: "missile", homing: true, x: e.x, y: e.y, vx: Math.cos(angToP) * 205, vy: Math.sin(angToP) * 205, r: 9, dmg: 22, color: "#34d399", life: 3.8 });
            }
          }
        }

        if (e.chargeTimer > 0) {
          e.chargeTimer -= enemyDt;
          e.x += Math.cos(angToP) * e.speed * 2.15 * enemyDt;
          e.y += Math.sin(angToP) * e.speed * 2.15 * enemyDt;
          if (dist(e.x, e.y, p.x, p.y) < e.r + p.r + 6) damagePlayer(e.dmg);
        } else if (e.type === "wolf" || e.type === "imp") {
          e.x += Math.cos(angToP) * e.speed * enemyDt; e.y += Math.sin(angToP) * e.speed * enemyDt;
          e.walkPhase += enemyDt * 1.4;
          if (dist(e.x, e.y, p.x, p.y) < e.r + p.r + 4) damagePlayer(e.dmg);
        } else if (e.type === "wisp") {
          e.orbitAngle += enemyDt * 1.25;
          const tx = aggroTarget.x + Math.cos(e.orbitAngle) * 185;
          const ty = aggroTarget.y + Math.sin(e.orbitAngle) * 185;
          e.x += (tx - e.x) * Math.min(1, enemyDt * 2.6);
          e.y += (ty - e.y) * Math.min(1, enemyDt * 2.6);
          e.fireCd -= enemyDt;
          if (e.fireCd <= 0) {
            e.fireCd = e.baseFireCd;
            pushProjectile({ friendly: false, homing: true, x: e.x, y: e.y, vx: Math.cos(angToP) * 165, vy: Math.sin(angToP) * 165, r: 7, dmg: e.dmg, color: "#fb923c", life: 3.4 });
          }
        } else {
          if (dToP > 195 || e.type === "ghost" || e.type === "brute" || e.type === "golem") {
            e.x += Math.cos(angToP) * e.speed * enemyDt; e.y += Math.sin(angToP) * e.speed * enemyDt;
            e.walkPhase += enemyDt;
          } else if (dToP < 110 && e.type !== "shotgun") {
            e.x -= Math.cos(angToP) * e.speed * 0.5 * enemyDt; e.y -= Math.sin(angToP) * e.speed * 0.5 * enemyDt;
          }
          if ((e.type === "brute" || e.type === "golem") && dist(e.x, e.y, p.x, p.y) < e.r + p.r + 5) damagePlayer(e.dmg);

          e.fireCd -= enemyDt;
          e.aimTelegraph = (e.fireCd < (e.type === "sniper" ? 0.75 : 0.45) && e.fireCd > 0 && dToP < 420) ? 1 : 0;
          if (e.fireCd <= 0 && dToP < 440) {
            if (e.type === "brute" && Math.random() < 0.45) {
              launchBomb(e.x, e.y, p.x, p.y, 70, e.dmg + 6);
            } else if (e.type === "shotgun" && Math.random() < 0.28) {
              audio.playMissileLaunch();
              pushProjectile({ friendly: false, kind: "missile", homing: false, x: e.x + Math.cos(angToP) * 18, y: e.y + Math.sin(angToP) * 18, vx: Math.cos(angToP) * 215, vy: Math.sin(angToP) * 215, r: 8.5, dmg: e.dmg + 8, color: "#fb923c", life: 3.2 });
            } else {
              audio.playEnemyShoot();
              let spread = [0], spd = 225, prR = 6.5, col = "#ff3b4e";
              if (e.type === "shotgun" || e.type === "boss_marco") { spread = [-0.24, 0, 0.24]; spd = 245; col = "#fb923c"; }
              else if (e.type === "sniper") { spd = 390; prR = 5.5; col = "#ff003c"; }
              else if (e.type === "golem") { spread = [-0.28, 0, 0.28]; spd = 215; prR = 8; col = "#67e8f9"; }
              else if (e.type === "boss_warden" || e.type === "boss_reaper") { spread = [-0.3, -0.1, 0.1, 0.3]; spd = 250; prR = 7.5; col = e.type === "boss_reaper" ? "#34d399" : "#ff3b4e"; }
              else if (e.type === "snake") { spread = [-0.14, 0.14]; col = "#a3e635"; }
              else if (e.type === "ghost") { col = "#34d399"; }
              spread.forEach(da => {
                const a = angToP + da;
                pushProjectile({ friendly: false, x: e.x + Math.cos(a) * 16, y: e.y + Math.sin(a) * 16, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: prR, dmg: e.dmg, color: col, life: 3.0 });
              });
            }
            e.fireCd = e.baseFireCd + Math.random() * 0.35;
          }
        }
      }

      e.x = Math.max(26, Math.min(w.worldW - 26, e.x));
      e.y = Math.max(30, Math.min(w.worldH - 28, e.y));
      if (!["ghost", "boss_reaper", "wisp", "imp"].includes(e.type)) w.obstacles.forEach(ob => resolveCircleObstacle(e, ob));
    });

    w.enemies = w.enemies.filter(e => e.hp > 0);
    audio.setAlert(anyAlert);
    const pill = el("hud-stealth-pill");
    if (pill) {
      pill.textContent = anyAlert ? "ALERT!" : "STEALTH";
      pill.className = `stealth-pill ${anyAlert ? "alert" : "stealth"}`;
    }

    for (let i = w.projectiles.length - 1; i >= 0; i--) {
      const pr = w.projectiles[i];
      const pDt = pr.friendly ? dt : enemyDt;
      if (pr.homing && !pr.friendly) {
        const tgt = w.mirrorClone || p;
        const wantA = Math.atan2(tgt.y - pr.y, tgt.x - pr.x);
        const curA = Math.atan2(pr.vy, pr.vx);
        const newA = curA + normalizeAngle(wantA - curA) * Math.min(1, pDt * 2.1);
        const spd = Math.hypot(pr.vx, pr.vy);
        pr.vx = Math.cos(newA) * spd; pr.vy = Math.sin(newA) * spd;
      }
      pr.x += pr.vx * pDt; pr.y += pr.vy * pDt; pr.life -= pDt;
      if (pr.kind === "missile" && Math.random() < 0.48 && w.particles.length < 120) {
        w.particles.push({ x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28, r: 4.5, color: "#cbd5e1", shape: "dot", rot: 0, life: 0.28, maxLife: 0.28 });
      }
      let remove = pr.life <= 0;
      if (pr.x < 14 || pr.x > w.worldW - 14) { if (pr.bounces > 0) { pr.vx *= -1; pr.bounces--; audio.playRicochet(); } else remove = true; }
      if (pr.y < 14 || pr.y > w.worldH - 14) { if (pr.bounces > 0) { pr.vy *= -1; pr.bounces--; audio.playRicochet(); } else remove = true; }
      if (!remove) {
        for (const ob of w.obstacles) {
          if (pointHitsObstacle(pr.x, pr.y, pr.r, ob)) {
            if (pr.bounces > 0) { pr.vx *= -1; pr.vy *= -0.9; pr.bounces--; audio.playRicochet(); }
            else { spawnParticles(pr.x, pr.y, pr.kind === "missile" ? "#f97316" : "#cbd5e1", pr.kind === "missile" ? 8 : 3, pr.kind === "missile" ? 130 : 65); remove = true; }
            break;
          }
        }
      }
      if (!remove && pr.friendly) {
        for (const e of w.enemies) {
          if (dist(pr.x, pr.y, e.x, e.y) < pr.r + e.r) {
            damageEnemy(e, pr.dmg, false, Math.atan2(pr.vy, pr.vx), false, Boolean(pr.ignoreShield));
            if (!pr.pierce) {
              if (pr.bounces > 0) { pr.bounces--; pr.vx = -pr.vx + (Math.random() - 0.5) * 180; pr.vy = -pr.vy + (Math.random() - 0.5) * 180; audio.playRicochet(); }
              else remove = true;
            }
            break;
          }
        }
        if (!remove && w.laptop && !w.laptop.destroyed && dist(pr.x, pr.y, w.laptop.x, w.laptop.y) < pr.r + 32) { damageLaptop(pr.dmg); remove = true; }
      } else if (!remove && !pr.friendly) {
        const dp = dist(pr.x, pr.y, p.x, p.y);
        if (w.mirrorClone && dist(pr.x, pr.y, w.mirrorClone.x, w.mirrorClone.y) < pr.r + 18) {
          spawnParticles(pr.x, pr.y, "#67e8f9", 5, 95); remove = true;
        } else if (dp < pr.r + p.r) {
          if (p.dashTimer > 0) {
            triggerNearMiss(pr.x, pr.y);
          } else if (p.moving && (game.upgrades.shield_parry || 0) > 0) {
            pr.friendly = true;
            pr.vx = -pr.vx * 1.45;
            pr.vy = -pr.vy * 1.45;
            pr.color = "#38e1ff";
            pr.dmg = Math.max(28, Math.round(pr.dmg * 2.2));
            pr.life = 2.0;
            if (audio && typeof audio.playParry === "function") audio.playParry();
            game.hitStopTimer = 0.03;
            spawnParticles(pr.x, pr.y, "#38e1ff", 6, 130);
            addText(p.x, p.y - 40, "PARRY!", "#38e1ff", 16, true);
          } else {
            damagePlayer(pr.dmg, pr.kind === "missile" ? "MISSILE!" : null);
            if (pr.kind === "missile") {
              audio.playBombExplode();
              triggerShake(10);
              spawnParticles(pr.x, pr.y, "#f97316", 12, 175, "ember");
            }
            remove = true;
          }
        } else if (p.dashTimer > 0 && pr.kind === "missile" && dp < pr.r + p.r + 38) {
          triggerNearMiss(pr.x, pr.y);
        }
      }
      if (remove) w.projectiles.splice(i, 1);
    }

    // Update lobbed bombs with pulsing target rings
    for (let i = w.bombs.length - 1; i >= 0; i--) {
      const b = w.bombs[i];
      b.timer -= enemyDt;
      if (b.timer <= 0) {
        audio.playBombExplode();
        triggerShake(13);
        pushShockwave({ x: b.tx, y: b.ty, maxRadius: b.radius + 14, color: "#fb923c", life: 0.42, maxLife: 0.42 });
        spawnParticles(b.tx, b.ty, "#f97316", 16, 210, "ember");
        spawnParticles(b.tx, b.ty, "#fde047", 8, 160, "ember");
        const bd = dist(p.x, p.y, b.tx, b.ty);
        if (bd <= b.radius) {
          if (p.dashTimer > 0) triggerNearMiss(b.tx, b.ty);
          else damagePlayer(b.dmg, "BOMB!");
        } else if (bd <= b.radius + 42) {
          triggerNearMiss(b.tx, b.ty);
        }
        w.bombs.splice(i, 1);
      }
    }

    // Fade out dash ghost afterimages & defeated KO slumped poses
    w.dashGhosts.forEach(g => g.life -= dt);
    w.dashGhosts = w.dashGhosts.filter(g => g.life > 0);
    if (w.koCorpses) {
      w.koCorpses.forEach(c => c.life -= dt);
      w.koCorpses = w.koCorpses.filter(c => c.life > 0);
    }

    const magR = w.magnetRange || 130;
    for (let i = w.pickups.length - 1; i >= 0; i--) {
      const pk = w.pickups[i];
      const d = dist(p.x, p.y, pk.x, pk.y);
      if (d < magR) { pk.x += ((p.x - pk.x) / Math.max(1, d)) * (magR > 200 ? 480 : 320) * dt; pk.y += ((p.y - pk.y) / Math.max(1, d)) * (magR > 200 ? 480 : 320) * dt; }
      if (d < p.r + 14) {
        if (pk.kind === "xp") {
          game.xp += pk.val; audio.playGem(game.comboCount);
          if (game.xp >= game.xpNext) { game.xp -= game.xpNext; game.xpLevel++; game.xpNext = Math.round(game.xpNext * 1.32); audio.playLevelUp(); openDraft("LEVEL UP!", "playing"); }
        } else if (pk.kind === "coin") { game.coins += pk.val; audio.playCoin(); }
        else if (pk.kind === "heal") { p.hp = Math.min(p.maxHp, p.hp + 28); addText(p.x, p.y - 32, "+28 HP", "#4ade80", 17, true); audio.playCoin(); }
        else if (pk.kind === "speed") { p.speedBuff = 4.5; addText(p.x, p.y - 32, "SPEED BOOST!", "#fde047", 16, true); audio.playGem(game.comboCount); }
        else if (pk.kind === "shield") { p.shieldTimer = Math.max(p.shieldTimer, 3.5); addText(p.x, p.y - 32, "SHIELD 3.5s", "#38e1ff", 16, true); audio.playFreeze(); }
        w.pickups.splice(i, 1);
      }
    }

    w.slashArcs.forEach(a => a.life -= dt); w.slashArcs = w.slashArcs.filter(a => a.life > 0);
    w.lightningArcs.forEach(a => a.life -= dt); w.lightningArcs = w.lightningArcs.filter(a => a.life > 0);
    w.shockwaves.forEach(sw => sw.life -= dt); w.shockwaves = w.shockwaves.filter(sw => sw.life > 0);
    w.particles.forEach(pt => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.94; pt.vy *= 0.94; if (pt.shape === "shell") pt.rot += dt * 14; pt.life -= dt; });
    w.particles = w.particles.filter(pt => pt.life > 0);
    w.floatingTexts.forEach(ft => { ft.y -= 32 * dt; ft.life -= dt; });
    w.floatingTexts = w.floatingTexts.filter(ft => ft.life > 0);

    const laptopDone = !w.laptop || w.laptop.destroyed;
    if (w.enemies.length === 0 && laptopDone && !w.exitUnlocked) {
      w.exitUnlocked = true; updateObjectiveText();
      if (w.puppy) { w.puppy.freed = true; audio.playBark(); addText(w.puppy.x, w.puppy.y - 36, "WOOF! WOOF!", "#fde047", 20); }
      else addText(p.x, p.y - 44, "EXIT UNLOCKED ↑", "#34d399", 18);
    }
    if (w.exitUnlocked) {
      if (w.puppy && dist(p.x, p.y, w.puppy.x, w.puppy.y) < 54) { audio.playBark(); startEnding(); }
      else if (!w.puppy && p.y < 64 && Math.abs(p.x - w.worldW / 2) < 64) onFloorCleared();
    }

    const halfViewH = (renderer.height / 2) / w.scale;
    const targetCamX = w.worldW / 2 + (p.x - w.worldW / 2) * 0.25;
    const targetCamY = Math.max(Math.min(w.worldH / 2, halfViewH - 20), Math.min(Math.max(w.worldH / 2, w.worldH - halfViewH + 20), p.y - 60));
    w.camX += (targetCamX - w.camX) * Math.min(1, dt * 6);
    w.camY += (targetCamY - w.camY) * Math.min(1, dt * 6);
    updateHUD();
  }

  /* ==================== HUD & CUTSCENE SYNC ==================== */
  function updateObjectiveText() {
    const w = game.world; if (!w) return;
    const txt = el("hud-objective-text");
    if (w.exitUnlocked) txt.textContent = w.puppy ? "RUN TO YOUR PUPPY!" : "PROCEED THROUGH EXIT ↑";
    else if (w.laptop && !w.laptop.destroyed && w.enemies.length === 0) txt.textContent = "SMASH DADDY'S MAFIA LAPTOP!";
    else txt.textContent = `${w.cfg.objective} (${w.enemies.length})`;
  }

  function updateHUD() {
    const w = game.world; if (!w || !w.cfg) return;
    const p = w.player;
    const setW = (id, pct) => { const n = el(id); if (n) n.style.width = `${pct}%`; };
    const setT = (id, txt) => { const n = el(id); if (n) n.textContent = txt; };

    setW("hud-hp-fill", Math.max(0, (p.hp / p.maxHp) * 100));
    setT("hud-hp-text", `${Math.ceil(p.hp)} / ${p.maxHp}`);
    setW("hud-shield-fill", p.shieldTimer > 0 ? Math.min(100, (p.shieldTimer / 4) * 100) : 0);
    setW("hud-xp-fill", Math.min(100, (game.xp / game.xpNext) * 100));
    setT("hud-lvl-tag", `LV ${game.xpLevel}`);
    setT("hud-floor-name", w.cfg.title || `FLOOR ${w.level}`);
    setT("hud-coins", game.coins);

    // Spartan Rage bar & button
    const rageFill = el("hud-rage-fill");
    const rageText = el("hud-rage-text");
    const rageBtn = el("btn-rage");
    const ragePct = p.rageTimer > 0 ? (p.rageTimer / 6.0) * 100 : Math.min(100, p.rage || 0);
    if (rageFill) {
      rageFill.style.width = `${Math.max(0, ragePct)}%`;
      rageFill.classList.toggle("full", (p.rage || 0) >= 100 || p.rageTimer > 0);
    }
    if (rageText) {
      rageText.textContent = p.rageTimer > 0 ? `GOD ${Math.ceil(p.rageTimer)}s` : (p.rage || 0) >= 100 ? "RAGE READY!" : `RAGE ${Math.floor(p.rage || 0)}%`;
    }
    if (rageBtn) {
      const showBtn = (p.rage || 0) >= 100 || p.rageTimer > 0;
      rageBtn.classList.toggle("hidden", !showBtn);
      const rLbl = el("rage-btn-lbl");
      if (rLbl) rLbl.textContent = p.rageTimer > 0 ? `${Math.ceil(p.rageTimer)}s` : "RAGE!";
    }

    const lp = el("hud-loop-pill");
    if (lp) {
      if (game.loopCount > 1) { lp.classList.remove("hidden"); lp.textContent = `LOOP ${game.loopCount}`; }
      else lp.classList.add("hidden");
    }

    const dRing = el("dash-cd-ring"); if (dRing) dRing.style.strokeDashoffset = String(176 * Math.min(1, (p.dashCd || 0) / (p.dashMaxCd || 1.55)));
    const bDash = el("btn-dash"); if (bDash) bDash.classList.toggle("cooling", (p.dashCd || 0) > 0);
    const sRing = el("slash-cd-ring"); if (sRing) sRing.style.strokeDashoffset = String(176 * Math.min(1, p.slashCd / p.slashMaxCd));
    const bSlash = el("btn-slash"); if (bSlash) bSlash.classList.toggle("cooling", p.slashCd > 0);
    const gRing = el("gadget-cd-ring"); if (gRing) gRing.style.strokeDashoffset = String(176 * Math.min(1, p.gadgetCd / p.gadgetMaxCd));
    const bGad = el("btn-gadget"); if (bGad) bGad.classList.toggle("cooling", p.gadgetCd > 0);

    const comboDots = el("slash-combo-dots");
    if (comboDots) {
      const pips = comboDots.querySelectorAll("i");
      const activeCount = p.slashComboWindow > 0 ? (p.slashComboStep === 0 ? 3 : p.slashComboStep) : 0;
      pips.forEach((pip, idx) => pip.classList.toggle("on", idx < activeCount));
    }

    const g = getEquippedGadget();
    setT("gadget-btn-ico", g === "cryo_grenade" ? "❄" : g === "berserk_serum" ? "🧪" : "⚡");
    setT("gadget-btn-lbl", g === "cryo_grenade" ? "CRYO" : g === "berserk_serum" ? "SERUM" : "EMP");
    setT("slash-btn-ico", hasUnlock("cyber_katana") ? "⚔" : "🔥");

    const boss = w.enemies.find(e => e.type.startsWith("boss_"));
    const bossWrap = el("boss-bar-wrap");
    if (bossWrap) {
      if (boss) {
        bossWrap.classList.remove("hidden");
        setT("boss-name", w.cfg.bossName || "BOSS");
        const bp = el("boss-portrait");
        if (bp) bp.src = boss.type === "boss_alpha" ? "story/puppy_sad.jpg" : boss.type === "boss_reaper" ? "story/story_vow.jpg" : "story/daddy_boss.jpg";
        setW("boss-hp-fill", Math.max(0, (boss.hp / boss.maxHp) * 100));
      } else bossWrap.classList.add("hidden");
    }
    updateObjectiveText();
  }

  function updateJourneyMeter(levelNum, completed) {
    const isJungle = levelNum >= 6;
    const jStart = el("journey-start-lbl"); if (jStart) jStart.textContent = isJungle ? "JUNGLE EDGE" : "ENTRANCE";
    const jEnd = el("journey-end-lbl"); if (jEnd) jEnd.textContent = isJungle ? "PUPPY" : "LAPTOP";
    const step = isJungle ? levelNum - 5 : levelNum;
    const pct = completed ? (step / 5) * 100 : ((step - 1) / 5) * 100 + 8;
    const jFill = el("journey-progress-fill"); if (jFill) jFill.style.width = `${Math.min(100, pct)}%`;
    const jMark = el("journey-marker"); if (jMark) jMark.style.left = `${Math.min(100, pct)}%`;
    const nodesEl = el("journey-nodes");
    if (nodesEl) {
      nodesEl.innerHTML = "";
      for (let i = 1; i <= 5; i++) {
        const n = document.createElement("div");
        n.className = `j-node ${i < step || (completed && i <= step) ? "done" : ""}`;
        nodesEl.appendChild(n);
      }
    }
  }

  function openGpsVictoryCutscene() {
    updateJourneyMeter(5, true);
    const modal = el("gps-victory-modal");
    const layer = el("gps-confetti-layer");
    const img = el("gps-hero-img");
    if (img) {
      img.classList.remove("ken-burns-gps");
      void img.offsetWidth;
      img.classList.add("ken-burns-gps");
    }
    if (layer) {
      layer.innerHTML = "";
      const colors = ["#fde047", "#38e1ff", "#34d399", "#fb923c", "#ffffff", "#f472b6"];
      for (let i = 0; i < 26; i++) {
        const sp = document.createElement("span");
        sp.className = "gps-spark";
        sp.style.left = `${Math.random() * 100}%`;
        sp.style.background = colors[i % colors.length];
        sp.style.animationDelay = `${Math.random() * 2.2}s`;
        sp.style.animationDuration = `${2.2 + Math.random() * 1.8}s`;
        layer.appendChild(sp);
      }
    }
    if (audio && typeof audio.playGpsFoundSwell === "function") audio.playGpsFoundSwell();
    else audio.playVictoryFanfare();
    vibrate(25);
    game.mode = "gps_cutscene";
    if (modal) modal.classList.remove("hidden");
  }

  function onFloorCleared() {
    clearAllLevelTimers();
    if (game.currentLevel > save.bestLevel) save.bestLevel = game.currentLevel;
    persistSave(save);
    if (game.currentLevel >= 10) { startEnding(); return; }
    if (game.currentLevel === 5) { openGpsVictoryCutscene(); return; }

    audio.playVictoryFanfare();
    updateJourneyMeter(game.currentLevel, true);

    const campaign = window.GAME_DATA.CAMPAIGN || [];
    const curCfg = campaign[game.currentLevel - 1] || campaign[0];
    const nextCfg = campaign[game.currentLevel] || curCfg;
    const moods = window.GAME_DATA.PUPPY_MOODS || [];
    const mood = moods[game.currentLevel - 1] || moods[moods.length - 1] || { img: "story/puppy_sad.jpg", mood: "HOPEFUL", note: "Keep going!" };
    const isJungle = game.currentLevel >= 6;
    const step = isJungle ? game.currentLevel - 5 : game.currentLevel;
    const startPct = ((step - 1) / 5) * 100, endPct = (step / 5) * 100;

    const hImg = el("cutscene-hero-img"); if (hImg) hImg.src = (curCfg && curCfg.sceneImg) || "story/story_infiltrate.jpg";
    const cKick = el("cutscene-kicker"); if (cKick) cKick.textContent = curCfg && curCfg.hasLaptop ? "MAFIA EMPIRE DESTROYED" : `MISSION ${game.currentLevel} CLEARED`;
    const cTit = el("cutscene-title"); if (cTit) cTit.textContent = curCfg && curCfg.hasLaptop ? "GPS COORDINATES LOCKED!" : `${((curCfg && curCfg.subtitle) || "SECTOR").toUpperCase()} SECURED`;
    const pmImg = el("puppy-mood-img"); if (pmImg) pmImg.src = mood.img;
    const pmLbl = el("puppy-mood-label"); if (pmLbl) pmLbl.textContent = `PUPPY: ${mood.mood}`;
    const pmNote = el("puppy-mood-note"); if (pmNote) pmNote.textContent = mood.note;
    const cjS = el("cj-start"); if (cjS) cjS.textContent = isJungle ? "JUNGLE EDGE" : "ENTRANCE";
    const cjE = el("cj-end"); if (cjE) cjE.textContent = isJungle ? "PUPPY" : "LAPTOP";
    const cjD = el("cj-dist"); if (cjD) cjD.textContent = `${step} / 5 ${isJungle ? "TO PUPPY" : "TO LAPTOP"}`;
    const cTxt = el("cutscene-text"); if (cTxt) cTxt.textContent = (nextCfg && nextCfg.story) || "The hunt continues...";

    const fill = el("cj-fill"), av = el("cj-avatar");
    if (fill && av) {
      fill.style.transition = "none"; av.style.transition = "none";
      fill.style.width = `${startPct}%`; av.style.left = `${startPct}%`;
    }

    game.mode = "cutscene";
    const modal = el("cutscene-modal");
    if (modal) modal.classList.remove("hidden");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (fill && av) {
        fill.style.transition = "width 1.1s cubic-bezier(.22,.85,.35,1)";
        av.style.transition = "left 1.1s cubic-bezier(.22,.85,.35,1)";
        fill.style.width = `${endPct}%`; av.style.left = `${endPct}%`;
      }
    }));
  }

  function advanceToNextLevel() {
    clearAllLevelTimers();
    const cm = el("cutscene-modal"); if (cm) cm.classList.add("hidden");
    game.currentLevel = Math.min(window.GAME_DATA.CAMPAIGN.length, game.currentLevel + 1);
    if (game.currentLevel > save.bestLevel) { save.bestLevel = game.currentLevel; persistSave(save); }
    const nextCfg = window.GAME_DATA.CAMPAIGN[game.currentLevel - 1] || null;
    openDraft("MISSION CLEAR BONUS", "next_floor", nextCfg);
  }

  function openDraft(kicker, afterAction, nextCfg = null) {
    el("draft-kicker").textContent = kicker;
    const pool = [...window.GAME_DATA.DRAFT_UPGRADES];
    const picks = [];
    for (let i = 0; i < 3; i++) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    const grid = el("draft-cards");
    grid.innerHTML = "";
    picks.forEach(up => {
      const btn = document.createElement("button");
      btn.className = "upgrade-card";
      btn.innerHTML = `<div class="up-ico">${up.icon}</div><div><div class="up-name">${up.name}</div><div class="up-desc">${up.desc}</div></div>`;
      btn.onclick = () => {
        audio.playCardPick();
        vibrate(12);
        game.upgrades[up.id] = (game.upgrades[up.id] || 0) + 1;
        if (up.id === "equip_smg") {
          if (!save.unlocked.includes("tactical_smg")) save.unlocked.push("tactical_smg");
          save.equippedPrimary = "tactical_smg";
          persistSave(save);
          if (game.world) {
            game.world.equippedPrimary = "tactical_smg";
            addText(game.world.player.x, game.world.player.y - 46, "TACTICAL SMG EQUIPPED!", "#fde047", 17, true);
          }
        }
        if (up.id === "equip_burst") {
          if (!save.unlocked.includes("burst_blaster")) save.unlocked.push("burst_blaster");
          save.equippedPrimary = "burst_blaster";
          persistSave(save);
          if (game.world) {
            game.world.equippedPrimary = "burst_blaster";
            addText(game.world.player.x, game.world.player.y - 46, "BURST BLASTER EQUIPPED!", "#38e1ff", 17, true);
          }
        }
        if (game.world) {
          if (up.id === "max_hp_heal") { game.world.player.maxHp += 35; game.world.player.hp = game.world.player.maxHp; }
          if (up.id === "magnet_aura") { game.world.magnetRange = 130 + game.upgrades.magnet_aura * 190; addText(game.world.player.x, game.world.player.y - 44, "MAGNET AURA UP!", "#38e1ff", 16, true); }
          if (up.id === "orbit_blades" && game.world.orbitBlades.length === 0) {
            for (let b = 0; b < 3; b++) game.world.orbitBlades.push({ angle: (b * Math.PI * 2) / 3, x: game.world.player.x, y: game.world.player.y, hitCd: 0 });
          }
          if (up.id === "mirror_clone") {
            game.world.mirrorClone = { x: game.world.player.x + 28, y: game.world.player.y - 12, life: 5.0, maxLife: 5.0 };
          }
          if (up.id === "time_slow") game.world.timeSlowTimer = 4.0;
        }
        el("draft-modal").classList.add("hidden");
        if (afterAction === "next_floor" && nextCfg) {
          if (nextCfg.supplyDrop && !hasUnlock(nextCfg.supplyDrop)) openSupplyDrop(nextCfg.supplyDrop);
          else { buildLevel(game.currentLevel, true); game.mode = "playing"; }
        } else game.mode = "playing";
      };
      grid.appendChild(btn);
    });
    game.mode = "draft";
    el("draft-modal").classList.remove("hidden");
  }

  function openSupplyDrop(weaponId) {
    const wDef = window.GAME_DATA.ARMORY.find(a => a.id === weaponId);
    if (!wDef) { buildLevel(game.currentLevel, true); game.mode = "playing"; return; }
    game.supplyWeaponId = weaponId;
    el("supply-weapon-name").textContent = wDef.name.toUpperCase();
    el("supply-weapon-ico").textContent = wDef.icon;
    el("supply-weapon-desc").textContent = `${wDef.desc} Watch a short ad to permanently unlock it!`;
    game.mode = "supply";
    el("supply-modal").classList.remove("hidden");
  }

  function handlePlayerDefeat() {
    game.failuresThisRun++;
    game.slowMoTimer = 0.5;
    el("vignette-overlay").classList.add("danger");
    if (game.failuresThisRun === 1) {
      game.mode = "revive";
      el("revive-modal").classList.remove("hidden");
    } else showGameOverHardReset();
  }

  function showGameOverHardReset() {
    if (game.currentLevel > save.bestLevel) save.bestLevel = game.currentLevel;
    if (game.kills > save.bestKills) save.bestKills = game.kills;
    persistSave(save);
    el("revive-modal").classList.add("hidden");
    el("go-summary").innerHTML = `
      <div class="stat-box"><div class="stat-lbl">REACHED</div><div class="stat-val">L${game.currentLevel} • LP${game.loopCount}</div></div>
      <div class="stat-box"><div class="stat-lbl">BEST RUN</div><div class="stat-val">LVL ${save.bestLevel}</div></div>
      <div class="stat-box"><div class="stat-lbl">STREAK</div><div class="stat-val">${game.kills} KILLS</div></div>
      <div class="stat-box"><div class="stat-lbl">BEST LOOP</div><div class="stat-val">${save.bestLoop}</div></div>`;
    game.currentLevel = 1;
    game.loopCount = 1;
    game.mode = "gameover";
    el("gameover-modal").classList.remove("hidden");
  }

  function startEnding() {
    save.bestLevel = 10;
    if (game.loopCount > save.bestLoop) save.bestLoop = game.loopCount;
    persistSave(save);
    audio.playVictoryFanfare();
    game.endingIdx = 0;
    game.mode = "ending";
    renderEndingScene();
    el("ending-modal").classList.remove("hidden");
  }

  function renderEndingScene() {
    const s = window.GAME_DATA.ENDING_SCENES[game.endingIdx];
    el("ending-kicker").textContent = s.kicker;
    el("ending-img").src = s.img;
    el("ending-avatar").src = s.avatar;
    el("ending-title").textContent = s.title;
    el("ending-text").textContent = s.text;
    el("ending-cliffhanger").classList.toggle("hidden", !s.cliffhanger);
    el("btn-ending-loop").classList.toggle("hidden", !s.cliffhanger);
    el("btn-ending-loop").textContent = `ENTER LOOP ${game.loopCount + 1} (ESCALATED) ∞`;
    el("btn-ending-next").textContent = s.cliffhanger ? "RETURN TO TITLE" : "NEXT";
  }

  function startNewRun(keepLoop = false) {
    audio.unlock(); audio.playStartNext(); vibrate(12);
    if (!keepLoop) {
      game.loopCount = 1;
      game.coins = 0; game.xp = 0; game.xpLevel = 1; game.xpNext = 55; game.kills = 0; game.upgrades = {};
    }
    game.burstQueue = 0; game.burstTimer = 0;
    game.currentLevel = 1; game.failuresThisRun = 0;
    el("vignette-overlay").classList.remove("danger");
    el("title-screen").classList.remove("active");
    el("hud-layer").classList.remove("hidden");
    ["gameover-modal", "revive-modal", "ending-modal", "gps-victory-modal", "tutorial-screen"].forEach(id => { const n = el(id); if (n) n.classList.add("hidden"); });
    buildLevel(1, keepLoop);
    game.mode = "playing";
  }

  function returnToTitle() {
    clearAllLevelTimers();
    el("hud-layer").classList.add("hidden");
    el("boss-bar-wrap").classList.add("hidden");
    el("vignette-overlay").classList.remove("danger");
    ["pause-modal", "gameover-modal", "revive-modal", "ending-modal", "cutscene-modal", "draft-modal", "supply-modal", "gps-victory-modal", "tutorial-screen"].forEach(id => { const n = el(id); if (n) n.classList.add("hidden"); });
    el("title-screen").classList.add("active");
    syncTitleBadges();
    game.mode = "title";
  }

  function syncTitleBadges() {
    el("title-best-val").textContent = `LVL ${save.bestLevel}`;
    el("title-loop-val").textContent = `LOOP ${save.bestLoop}`;
    el("streak-best-val").textContent = `${save.bestKills} KILLS`;
    el("streak-loop-val").textContent = String(save.bestLoop);
    el("armory-count-pill").textContent = `${save.unlocked.length}/${window.GAME_DATA.ARMORY.length}`;
    el("title-sound-icon").textContent = save.muted ? "🔇" : "🔊";
    el("btn-pause-sound").textContent = `SOUND: ${save.muted ? "OFF" : "ON"}`;
    const hIco = el("title-haptic-icon"); if (hIco) hIco.textContent = save.haptics ? "📳" : "🔕";
    const hBtn = el("btn-pause-haptic"); if (hBtn) hBtn.textContent = `HAPTICS: ${save.haptics ? "ON" : "OFF"}`;
    const pr = el("title-perk-row");
    if (pr) {
      pr.innerHTML = "";
      (window.GAME_DATA.LOOP_PERKS || []).forEach(pk => {
        if (hasPerk(pk.id)) {
          const chip = document.createElement("span");
          chip.className = "perk-chip";
          chip.textContent = `${pk.icon} ${pk.name}`;
          pr.appendChild(chip);
        }
      });
    }
  }

  function renderArmory() {
    const grid = el("armory-grid");
    grid.innerHTML = "";
    window.GAME_DATA.ARMORY.forEach(item => {
      const unlocked = hasUnlock(item.id);
      const equipped =
        (item.slot === "PRIMARY" && save.equippedPrimary === item.id) ||
        (item.slot === "GADGET" && save.equippedGadget === item.id) ||
        ((item.slot === "MELEE" || item.slot === "PASSIVE") && unlocked);
      const card = document.createElement("div");
      card.className = `weapon-card ${unlocked ? "unlocked" : ""} ${equipped ? "equipped" : ""}`;
      card.innerHTML = `<div class="w-ico">${item.icon}</div><div class="w-info"><div class="w-slot">${item.slot}</div><div class="w-name">${item.name}</div><div class="w-desc">${item.desc}</div></div><button class="w-btn ${equipped ? "equipped" : unlocked ? "equip" : ""}">${!unlocked ? "WATCH AD" : equipped ? "ACTIVE" : "EQUIP"}</button>`;
      card.querySelector("button").onclick = () => {
        audio.unlock(); audio.playButton();
        if (!unlocked) {
          showRewardedAd(() => {
            if (!save.unlocked.includes(item.id)) save.unlocked.push(item.id);
            if (item.slot === "PRIMARY") save.equippedPrimary = item.id;
            if (item.slot === "GADGET") save.equippedGadget = item.id;
            if (item.id === "auto_drone" && game.world && !game.world.drone) game.world.drone = { x: game.world.player.x + 36, y: game.world.player.y - 24, angle: 0, fireCd: 0.4, orbit: 0 };
            persistSave(save); syncTitleBadges(); renderArmory(); audio.playLevelUp();
          });
        } else {
          if (item.slot === "PRIMARY") save.equippedPrimary = item.id;
          if (item.slot === "GADGET") save.equippedGadget = item.id;
          persistSave(save); renderArmory();
        }
      };
      grid.appendChild(card);
    });
  }

  /* ==================== INPUT — FIXED BOTTOM-LEFT JOYSTICK ONLY ==================== */
  const joyZone = el("joystick-zone"), joyBase = el("joystick-base"), joyKnob = el("joystick-knob");
  const JOY_MAX_R = 42;
  const updateJoyFromPoint = (clientX, clientY) => {
    let dx = clientX - game.joy.centerX;
    let dy = clientY - game.joy.centerY;
    const d = Math.hypot(dx, dy);
    if (d > JOY_MAX_R) { dx = (dx / d) * JOY_MAX_R; dy = (dy / d) * JOY_MAX_R; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    game.joy.dx = dx / JOY_MAX_R;
    game.joy.dy = dy / JOY_MAX_R;
  };
  joyZone.addEventListener("pointerdown", (e) => {
    audio.unlock();
    if (game.joy.active) return;
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Strict padded touch zone around the bottom-left pad only
    if (Math.hypot(e.clientX - cx, e.clientY - cy) > rect.width * 0.85) return;
    audio.playJoyTap(); vibrate(12);
    game.joy.active = true;
    game.joy.id = e.pointerId;
    game.joy.centerX = cx;
    game.joy.centerY = cy;
    joyBase.classList.add("active");
    joyKnob.classList.remove("spring");
    updateJoyFromPoint(e.clientX, e.clientY);
    joyZone.setPointerCapture(e.pointerId);
  });
  joyZone.addEventListener("pointermove", (e) => {
    if (!game.joy.active || e.pointerId !== game.joy.id) return;
    updateJoyFromPoint(e.clientX, e.clientY);
  });
  const endJoy = (e) => {
    if (!game.joy.active || e.pointerId !== game.joy.id) return;
    game.joy.active = false;
    game.joy.dx = 0;
    game.joy.dy = 0;
    joyBase.classList.remove("active");
    joyKnob.classList.add("spring");
    joyKnob.style.transform = "translate(0px, 0px)";
  };
  joyZone.addEventListener("pointerup", endJoy);
  joyZone.addEventListener("pointercancel", endJoy);

  // Quick swipe on canvas triggers Dash / Dodge!
  canvas.addEventListener("pointerdown", (e) => {
    if (game.mode !== "playing") return;
    game.dashSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  });
  canvas.addEventListener("pointerup", (e) => {
    const sw = game.dashSwipe;
    if (!sw || sw.id !== e.pointerId) return;
    game.dashSwipe = null;
    if (game.mode !== "playing") return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    const elapsed = performance.now() - sw.t;
    if (Math.hypot(dx, dy) > 40 && elapsed < 360) performDash(dx, dy);
  });
  canvas.addEventListener("pointercancel", () => { game.dashSwipe = null; });

  window.addEventListener("keydown", (e) => {
    game.keys[e.key] = true;
    if (e.key === " " || e.key === "Shift") { e.preventDefault(); performDash(); }
    if (e.key === "j" || e.key === "J") performSlash();
    if (e.key === "e" || e.key === "k") performGadget();
    if (e.key === "r" || e.key === "R") activateSpartanRage();
  });
  window.addEventListener("keyup", (e) => { game.keys[e.key] = false; });
  const dashBtnEl = el("btn-dash");
  if (dashBtnEl) dashBtnEl.addEventListener("pointerdown", (e) => { e.preventDefault(); audio.unlock(); performDash(); });
  el("btn-slash").addEventListener("pointerdown", (e) => { e.preventDefault(); audio.unlock(); vibrate(12); performSlash(); });
  el("btn-gadget").addEventListener("pointerdown", (e) => { e.preventDefault(); audio.unlock(); vibrate(12); performGadget(); });
  const rageBtnEl = el("btn-rage");
  if (rageBtnEl) rageBtnEl.addEventListener("pointerdown", (e) => { e.preventDefault(); audio.unlock(); vibrate(18); activateSpartanRage(); });

  el("btn-play").onclick = () => startNewRun(false);
  el("btn-armory").onclick = () => { audio.unlock(); audio.playButton(); vibrate(12); renderArmory(); el("armory-modal").classList.remove("hidden"); };
  el("btn-story").onclick = () => { audio.unlock(); audio.playButton(); vibrate(12); openBackstory(false); };
  const helpBtn = el("title-help-btn"); if (helpBtn) helpBtn.onclick = () => { audio.unlock(); audio.playButton(); vibrate(12); openTutorial(false, false); };
  const hapBtn = el("title-haptic-btn"); if (hapBtn) hapBtn.onclick = () => { audio.unlock(); toggleHaptics(); };
  const tutSkip = el("tut-skip-btn"); if (tutSkip) tutSkip.onclick = () => { if (game.tutorialLocked) return; audio.unlock(); closeTutorial("btn"); };
  const tutPlay = el("btn-tut-play"); if (tutPlay) tutPlay.onclick = () => { audio.unlock(); advanceTutorial(); };
  el("title-sound-btn").onclick = () => { audio.unlock(); save.muted = !save.muted; audio.setMuted(save.muted); persistSave(save); syncTitleBadges(); audio.playButton(); vibrate(12); };
  document.querySelectorAll("[data-close]").forEach(btn => btn.onclick = () => { audio.playButton(); vibrate(12); el(btn.dataset.close).classList.add("hidden"); });

  el("hud-pause-btn").onclick = () => {
    if (game.mode !== "playing") return; audio.playButton(); vibrate(12);
    el("pause-stats").innerHTML = `
      <div class="stat-box"><div class="stat-lbl">LEVEL</div><div class="stat-val">${game.currentLevel}/10</div></div>
      <div class="stat-box"><div class="stat-lbl">LOOP</div><div class="stat-val">${game.loopCount}</div></div>
      <div class="stat-box"><div class="stat-lbl">DEFEATED</div><div class="stat-val">${game.kills}</div></div>
      <div class="stat-box"><div class="stat-lbl">COINS</div><div class="stat-val">${game.coins}</div></div>`;
    game.mode = "paused"; el("pause-modal").classList.remove("hidden");
  };
  el("btn-resume").onclick = () => { audio.playButton(); vibrate(12); el("pause-modal").classList.add("hidden"); game.mode = "playing"; };
  el("btn-pause-armory").onclick = () => { audio.playButton(); vibrate(12); renderArmory(); el("armory-modal").classList.remove("hidden"); };
  el("btn-pause-sound").onclick = () => { save.muted = !save.muted; audio.setMuted(save.muted); persistSave(save); syncTitleBadges(); audio.playButton(); vibrate(12); };
  const pHapBtn = el("btn-pause-haptic"); if (pHapBtn) pHapBtn.onclick = () => toggleHaptics();
  el("btn-quit-title").onclick = () => { audio.playButton(); vibrate(12); returnToTitle(); };

  el("btn-cutscene-next").onclick = () => { audio.playStartNext(); vibrate(12); advanceToNextLevel(); };
  const gpsBtn = el("btn-gps-continue");
  if (gpsBtn) gpsBtn.onclick = () => { audio.playStartNext(); vibrate(12); el("gps-victory-modal").classList.add("hidden"); advanceToNextLevel(); };
  el("btn-supply-ad").onclick = () => {
    audio.playButton(); vibrate(12);
    showRewardedAd(() => {
      if (game.supplyWeaponId && !save.unlocked.includes(game.supplyWeaponId)) {
        save.unlocked.push(game.supplyWeaponId);
        const wDef = window.GAME_DATA.ARMORY.find(a => a.id === game.supplyWeaponId);
        if (wDef && wDef.slot === "PRIMARY") save.equippedPrimary = wDef.id;
        if (wDef && wDef.slot === "GADGET") save.equippedGadget = wDef.id;
        persistSave(save); syncTitleBadges();
      }
      el("supply-modal").classList.add("hidden"); buildLevel(game.currentLevel, true); game.mode = "playing"; audio.playLevelUp();
    });
  };
  el("btn-supply-skip").onclick = () => { audio.playButton(); vibrate(12); el("supply-modal").classList.add("hidden"); buildLevel(game.currentLevel, true); game.mode = "playing"; };

  el("btn-revive-ad").onclick = () => {
    audio.playButton(); vibrate(12);
    showRewardedAd(() => {
      el("revive-modal").classList.add("hidden"); el("vignette-overlay").classList.remove("danger");
      const p = game.world.player; p.hp = p.maxHp; p.shieldTimer = 4.0;
      game.world.projectiles = game.world.projectiles.filter(pr => pr.friendly);
      addText(p.x, p.y - 38, "REVIVED! 4s SHIELD", "#38e1ff", 19);
      audio.playLevelUp(); game.mode = "playing";
    });
  };
  el("btn-give-up").onclick = () => { audio.playButton(); vibrate(12); showGameOverHardReset(); };
  el("btn-retry-l1").onclick = () => startNewRun(false);
  el("btn-go-title").onclick = () => { audio.playButton(); vibrate(12); returnToTitle(); };
  el("btn-ending-loop").onclick = () => {
    game.loopCount++;
    save.currentLoop = game.loopCount;
    if (game.loopCount > save.bestLoop) save.bestLoop = game.loopCount;
    unlockLoopPerksFor(game.loopCount);
    persistSave(save);
    startNewRun(true);
  };
  el("btn-ending-next").onclick = () => {
    audio.playStartNext(); vibrate(12);
    if (game.endingIdx < window.GAME_DATA.ENDING_SCENES.length - 1) {
      game.endingIdx++; renderEndingScene();
      if (game.endingIdx === 3) audio.playBark();
    } else returnToTitle();
  };

  window.handleAndroidBack = () => {
    if (game.mode === "backstory" && game.backstoryLocked) return true; // unskippable on first launch!
    if (game.mode === "tutorial") { if (game.tutorialLocked) return true; closeTutorial("btn"); return true; }
    if (!el("armory-modal").classList.contains("hidden")) { el("armory-modal").classList.add("hidden"); return true; }
    if (game.mode === "playing") { el("hud-pause-btn").click(); return true; }
    if (game.mode === "paused") { el("btn-resume").click(); return true; }
    return false;
  };
  window.addEventListener("resize", () => {
    renderer.resize();
    if (game.world) game.world.scale = Math.max(0.62, Math.min(1.08, window.innerWidth / game.world.worldW));
  });

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - game.lastFrame) / 1000));
    game.lastFrame = now;
    try {
      if (game.mode === "playing") update(dt);
      if (game.world && game.mode !== "title" && game.mode !== "backstory") {
        renderer.render(
          game.world,
          game.world.camX,
          game.world.camY,
          (Math.random() - 0.5) * game.shake + game.shakeX,
          (Math.random() - 0.5) * game.shake + game.shakeY,
          game.time
        );
      }
    } catch (err) {
      console.error("Game loop error:", err);
    }
    requestAnimationFrame(loop);
  }

  renderer.resize();
  syncTitleBadges();

  // FIRST LAUNCH: Mandatory unskippable Backstory -> Mandatory unskippable 4-step Tutorial!
  let seen = false, tutSeen = false;
  try { seen = Boolean(localStorage.getItem("backstorySeen")); } catch {}
  try { tutSeen = Boolean(localStorage.getItem("tutorialSeen")); } catch {}
  if (!seen) openBackstory(true);
  else if (!tutSeen) openTutorial(false, true);

  requestAnimationFrame(loop);
})();
