/* ==================== 2.5D PROCEDURAL CANVAS RENDERER ==================== */
/* Non-blocky rounded architecture, offscreen textured floors, soft layered shadows, detailed characters. */

class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.floorPatterns = {};
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.buildPatterns();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  buildPatterns() {
    this.floorPatterns = {};
    if (window.BIOME_DEFS && window.buildBiomePattern) {
      Object.keys(window.BIOME_DEFS).forEach(k => {
        this.floorPatterns[k] = window.buildBiomePattern(this.ctx, k);
      });
    }
  }

  roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  render(state, camX, camY, shakeX, shakeY, time) {
    const ctx = this.ctx;
    ctx.save();
    const bKey = (state.cfg && state.cfg.biome) || "grand_lobby";
    const biome = (window.BIOME_DEFS && window.BIOME_DEFS[bKey]) || { backdrop: "#19303b", ambient: "rgba(255,220,140,0.12)" };
    ctx.fillStyle = biome.backdrop;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle 2.5D camera framing
    const scale = state.scale;
    ctx.translate(
      Math.round(this.width / 2 - camX * scale + shakeX),
      Math.round(this.height / 2 - camY * scale + shakeY)
    );
    ctx.scale(scale, scale);

    this.drawArenaFloor(ctx, state, biome, time);
    if (window.drawBiomeExtras) window.drawBiomeExtras(ctx, state, biome, time);
    this.drawGroundDecor(ctx, state, time);
    this.drawExitDoor(ctx, state, time);
    this.drawTraps(ctx, state, time);
    this.drawObstacles(ctx, state, time);
    this.drawPickups(ctx, state, time);
    this.drawLasers(ctx, state, time);

    if (state.laptop && !state.laptop.destroyed) this.drawLaptop(ctx, state.laptop, time);
    if (state.puppy) this.drawPuppy(ctx, state.puppy, time);
    if (state.mirrorClone) this.drawMirrorClone(ctx, state.mirrorClone, time);

    // Time-Slow Bubble dome
    if (state.timeSlowTimer > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.strokeStyle = `rgba(165, 243, 252, ${0.65 + 0.3 * Math.sin(time * 10)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(state.player.x, state.player.y, 290, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    if (state.bombs && state.bombs.length > 0) this.drawBombs(ctx, state.bombs, time);
    if (state.koCorpses && state.koCorpses.length > 0) this.drawKoCorpses(ctx, state.koCorpses);
    if (state.dashGhosts && state.dashGhosts.length > 0) this.drawDashGhosts(ctx, state.dashGhosts);

    // Y-sorted entities
    const renderList = [];
    state.enemies.forEach(e => renderList.push({ y: e.y, type: "enemy", obj: e }));
    renderList.push({ y: state.player.y, type: "player", obj: state.player });
    renderList.sort((a, b) => a.y - b.y);
    renderList.forEach(item => {
      if (item.type === "player") this.drawPlayer(ctx, item.obj, state, time);
      else this.drawEnemy(ctx, item.obj, state, time);
    });

    // Orbiting Fire/Ice Blades
    if (state.orbitBlades && state.orbitBlades.length > 0) {
      this.drawOrbitBlades(ctx, state.orbitBlades, time);
    }
    if (state.drone) this.drawDrone(ctx, state.drone, time);

    this.drawShockwaves(ctx, state.shockwaves);
    this.drawSlashArcs(ctx, state.slashArcs);
    if (state.frostAxes && state.frostAxes.length > 0) this.drawFrostAxes(ctx, state.frostAxes, time);
    this.drawLightningArcs(ctx, state.lightningArcs);
    this.drawProjectiles(ctx, state.projectiles, time);
    this.drawParticles(ctx, state.particles);
    this.drawFloatingTexts(ctx, state.floatingTexts);
    this.drawOverhangAtmosphere(ctx, state, biome, time);
    this.drawOuterWalls(ctx, state, biome);

    ctx.restore();

    // Warm radiant Disney/Pixar soft light vignette (never muddy dark!)
    const grad = ctx.createRadialGradient(
      this.width / 2, this.height * 0.42, Math.min(this.width, this.height) * 0.28,
      this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, biome.ambient || "rgba(255,255,255,0.06)");
    grad.addColorStop(1, "rgba(8,14,22,0.34)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawArenaFloor(ctx, state, biome, time) {
    const W = state.worldW, H = state.worldH;
    const bKey = (state.cfg && state.cfg.biome) || "grand_lobby";
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    this.roundRectPath(ctx, -18, -18, W + 36, H + 36, 30);
    ctx.fill();

    ctx.save();
    this.roundRectPath(ctx, 0, 0, W, H, 22);
    ctx.clip();
    ctx.fillStyle = this.floorPatterns[bKey] || "#38bdf8";
    ctx.fillRect(0, 0, W, H);

    if (state.zone === "jungle") {
      ctx.strokeStyle = biome.trailEdge || "rgba(84,63,44,0.5)";
      ctx.lineWidth = 108; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(W * 0.5, H - 40);
      ctx.bezierCurveTo(W * 0.25, H * 0.72, W * 0.78, H * 0.42, W * 0.5, 90);
      ctx.stroke();

      ctx.strokeStyle = biome.trail || "rgba(180,145,100,0.65)";
      ctx.lineWidth = 72; ctx.stroke();

      state.puddles.forEach(p => {
        ctx.fillStyle = biome.puddle || "#38bdf8";
        ctx.globalAlpha = 0.46;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(255,255,255,0.48)"; ctx.lineWidth = 2;
        const rip = (time * 0.7 + p.x * 0.01) % 1;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * rip * 0.75, p.ry * rip * 0.75, p.rot, 0, Math.PI * 2); ctx.stroke();
      });
    } else {
      state.carpets.forEach(c => {
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        this.roundRectPath(ctx, c.x + 3, c.y + 4, c.w, c.h, 8); ctx.fill();
        ctx.fillStyle = biome.trim || "#fbbf24";
        for (let fy = c.y + 8; fy < c.y + c.h - 4; fy += 8) {
          ctx.fillRect(c.x - 6, fy, 6, 3); ctx.fillRect(c.x + c.w, fy, 6, 3);
        }
        ctx.fillStyle = biome.carpet || "#0f766e";
        this.roundRectPath(ctx, c.x, c.y, c.w, c.h, 6); ctx.fill();
        ctx.strokeStyle = biome.trim || "#fbbf24"; ctx.lineWidth = 3;
        this.roundRectPath(ctx, c.x + 8, c.y + 8, c.w - 16, c.h - 16, 4); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.34)"; ctx.lineWidth = 2;
        const cx = c.x + c.w / 2, cy = c.y + c.h / 2, dr = Math.min(c.w, c.h) * 0.26;
        ctx.beginPath(); ctx.moveTo(cx, cy - dr); ctx.lineTo(cx + dr * 1.4, cy);
        ctx.lineTo(cx, cy + dr); ctx.lineTo(cx - dr * 1.4, cy); ctx.closePath(); ctx.stroke();
      });
      // Warm ambient pools from desk lamps
      state.obstacles.forEach(ob => {
        if (ob.kind === "desk") {
          const lg = ctx.createRadialGradient(ob.x + ob.w * 0.28, ob.y + ob.h * 0.35, 6, ob.x + ob.w * 0.28, ob.y + ob.h * 0.35, 130);
          lg.addColorStop(0, "rgba(255, 210, 110, 0.30)");
          lg.addColorStop(1, "rgba(255, 210, 110, 0)");
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(ob.x + ob.w * 0.28, ob.y + ob.h * 0.35, 130, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    ctx.restore();
  }

  drawGroundDecor(ctx, state, time) {
    // subtle corner ambient shadow
    if (state.zone === "compound") {
      ctx.strokeStyle = "rgba(255, 220, 160, 0.08)";
      ctx.lineWidth = 2;
      this.roundRectPath(ctx, 18, 18, state.worldW - 36, state.worldH - 36, 14);
      ctx.stroke();
    } else {
      // softly twinkling fireflies near edges
      for (let i = 0; i < 10; i++) {
        const fx = (Math.sin(time * 0.4 + i * 2.1) * 0.45 + 0.5) * state.worldW;
        const fy = (Math.cos(time * 0.33 + i * 1.7) * 0.45 + 0.5) * state.worldH;
        const alpha = 0.25 + 0.35 * Math.sin(time * 2.6 + i);
        ctx.fillStyle = `rgba(180, 255, 175, ${alpha})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  drawExitDoor(ctx, state, time) {
    if (state.hasPuppy) return;
    const dx = state.worldW / 2;
    const dy = 12;
    const unlocked = state.exitUnlocked;

    ctx.save();
    // Arched doorway frame
    ctx.fillStyle = unlocked ? "rgba(52, 211, 153, 0.22)" : "rgba(255, 59, 78, 0.14)";
    ctx.beginPath();
    ctx.ellipse(dx, dy + 22, 66, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Door arch base
    ctx.fillStyle = "#1c2a36";
    this.roundRectPath(ctx, dx - 44, -22, 88, 44, 16);
    ctx.fill();
    ctx.strokeStyle = unlocked ? "#34d399" : "#ff5a6b";
    ctx.lineWidth = 3.5;
    this.roundRectPath(ctx, dx - 44, -22, 88, 44, 16);
    ctx.stroke();

    // Double door leaves
    ctx.fillStyle = unlocked ? "#0f3a2e" : "#2b1d24";
    this.roundRectPath(ctx, dx - 36, -14, 34, 30, 6); ctx.fill();
    this.roundRectPath(ctx, dx + 2, -14, 34, 30, 6); ctx.fill();

    // Pulsing arrow chevron when unlocked
    if (unlocked) {
      const bob = Math.sin(time * 6) * 5;
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(dx - 16, 48 + bob);
      ctx.lineTo(dx, 30 + bob);
      ctx.lineTo(dx + 16, 48 + bob);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ff4757";
      ctx.beginPath(); ctx.arc(dx, 2, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawTraps(ctx, state, time) {
    state.traps.forEach(t => {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath(); ctx.ellipse(0, 3, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
      // Jagged iron jaws
      ctx.strokeStyle = t.sprung ? "#5a3333" : "#7e95a3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, t.sprung ? 9 : 18, t.sprung ? 6 : 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      // subtle glint
      if (!t.sprung && Math.sin(time * 3 + t.x) > 0.78) {
        ctx.fillStyle = "rgba(255, 220, 160, 0.8)";
        ctx.beginPath(); ctx.arc(-6, -4, 3, 0, Math.PI * 2); ctx.fill();
      }
      // center pressure plate
      ctx.fillStyle = t.sprung ? "#7f1d1d" : "#27323a";
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  drawObstacles(ctx, state, time) {
    state.obstacles.forEach(ob => {
      ctx.save();
      // Soft 2.5D drop shadow
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      if (ob.shape === "circle") {
        ctx.beginPath(); ctx.ellipse(ob.x + 5, ob.y + 8, ob.r * 1.04, ob.r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        this.roundRectPath(ctx, ob.x + 6, ob.y + 9, ob.w, ob.h, ob.rad || 14);
        ctx.fill();
      }

      if (ob.kind === "desk") {
        // Rounded mahogany executive desk
        ctx.fillStyle = "#5c3420";
        this.roundRectPath(ctx, ob.x, ob.y, ob.w, ob.h, 14); ctx.fill();
        // beveled top surface
        ctx.fillStyle = "#7a462b";
        this.roundRectPath(ctx, ob.x + 5, ob.y + 4, ob.w - 10, ob.h - 12, 10); ctx.fill();
        // leather blotter
        ctx.fillStyle = "#1d3530";
        this.roundRectPath(ctx, ob.x + ob.w * 0.34, ob.y + 11, ob.w * 0.44, ob.h - 24, 6); ctx.fill();
        // scattered papers
        ctx.fillStyle = "#e8e3d5";
        ctx.save();
        ctx.translate(ob.x + ob.w * 0.62, ob.y + ob.h * 0.44);
        ctx.rotate(0.18);
        ctx.fillRect(-10, -7, 18, 14);
        ctx.restore();
        // glowing brass desk lamp
        const lx = ob.x + ob.w * 0.22, ly = ob.y + ob.h * 0.35;
        ctx.fillStyle = "#d4a853";
        ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffe6a3";
        ctx.beginPath(); ctx.arc(lx, ly, 5.5, 0, Math.PI * 2); ctx.fill();
      } else if (ob.kind === "bookshelf") {
        ctx.fillStyle = "#3f2618";
        this.roundRectPath(ctx, ob.x, ob.y, ob.w, ob.h, 10); ctx.fill();
        ctx.fillStyle = "#5e3823";
        this.roundRectPath(ctx, ob.x + 4, ob.y + 3, ob.w - 8, ob.h - 10, 7); ctx.fill();
        // colorful book spines
        const colors = ["#b91c1c", "#1d4ed8", "#15803d", "#b45309", "#6d28d9", "#e2e8f0"];
        for (let bx = ob.x + 10; bx < ob.x + ob.w - 16; bx += 11) {
          ctx.fillStyle = colors[Math.floor(bx) % colors.length];
          this.roundRectPath(ctx, bx, ob.y + 8, 8, ob.h - 20, 2); ctx.fill();
        }
      } else if (ob.kind === "pillar") {
        // Fluted architectural pillar
        const grad = ctx.createRadialGradient(ob.x - 8, ob.y - 8, 4, ob.x, ob.y, ob.r);
        grad.addColorStop(0, "#8aa0ad");
        grad.addColorStop(0.55, "#4c616e");
        grad.addColorStop(1, "#25343d");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r - 6, 0, Math.PI * 2); ctx.stroke();
      } else if (ob.kind === "plant") {
        // Terracotta pot + individual curved leaves
        ctx.fillStyle = "#8a4628";
        ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#2d1d14";
        ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r * 0.48, 0, Math.PI * 2); ctx.fill();
        const leafCount = 7;
        for (let i = 0; i < leafCount; i++) {
          const ang = (i / leafCount) * Math.PI * 2 + Math.sin(time * 1.4 + ob.x) * 0.05;
          ctx.save();
          ctx.translate(ob.x, ob.y);
          ctx.rotate(ang);
          ctx.fillStyle = i % 2 === 0 ? "#2e7d47" : "#3fa15d";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(ob.r * 0.6, -ob.r * 0.34, ob.r * 1.08, 0);
          ctx.quadraticCurveTo(ob.r * 0.6, ob.r * 0.34, 0, 0);
          ctx.fill();
          ctx.strokeStyle = "rgba(180,255,190,0.28)";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(ob.r * 0.85, 0); ctx.stroke();
          ctx.restore();
        }
      } else if (ob.kind === "boulder") {
        // Irregular curved mossy boulder
        ctx.save();
        ctx.translate(ob.x, ob.y);
        const grad = ctx.createRadialGradient(-ob.r * 0.3, -ob.r * 0.3, 4, 0, 0, ob.r * 1.15);
        grad.addColorStop(0, "#647a80");
        grad.addColorStop(0.65, "#3a4b52");
        grad.addColorStop(1, "#202c31");
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rad = ob.r * (0.88 + 0.16 * Math.sin(i * 2.4 + ob.seed));
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad * 0.86;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.quadraticCurveTo(px * 1.08, py * 1.08, px, py);
        }
        ctx.closePath(); ctx.fill();
        // moss cap
        ctx.fillStyle = "rgba(48, 128, 72, 0.55)";
        ctx.beginPath();
        ctx.ellipse(-ob.r * 0.2, -ob.r * 0.25, ob.r * 0.45, ob.r * 0.28, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (ob.kind === "log") {
        // Mossy fallen log with bark ridges & tiny glowing mushrooms
        ctx.fillStyle = "#47301e";
        this.roundRectPath(ctx, ob.x, ob.y, ob.w, ob.h, ob.h * 0.48); ctx.fill();
        ctx.fillStyle = "#61422a";
        this.roundRectPath(ctx, ob.x + 6, ob.y + 4, ob.w - 12, ob.h * 0.5, ob.h * 0.25); ctx.fill();
        // moss patch
        ctx.fillStyle = "#2d7d46";
        ctx.beginPath();
        ctx.ellipse(ob.x + ob.w * 0.42, ob.y + ob.h * 0.3, ob.w * 0.18, ob.h * 0.3, 0.15, 0, Math.PI * 2);
        ctx.fill();
        // tiny mushrooms
        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.72, ob.y + ob.h * 0.25, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.79, ob.y + ob.h * 0.34, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  drawLasers(ctx, state, time) {
    state.lasers.forEach(l => {
      if (!l.active) {
        // faint emitter standby warning
        ctx.strokeStyle = "rgba(255, 59, 78, 0.22)";
        ctx.setLineDash([6, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // sweeping hot red laser beam
        ctx.save();
        ctx.strokeStyle = "rgba(255, 45, 68, 0.38)";
        ctx.lineWidth = 10 + Math.sin(time * 28) * 2;
        ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
        ctx.restore();
      }
      // emitter nodes
      [[l.x1, l.y1], [l.x2, l.y2]].forEach(([ex, ey]) => {
        ctx.fillStyle = "#2b3740";
        ctx.beginPath(); ctx.arc(ex, ey, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = l.active ? "#ff3b4e" : "#7a2c33";
        ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    });
  }

  drawLaptop(ctx, lap, time) {
    ctx.save();
    ctx.translate(lap.x, lap.y);
    // glowing target ring
    const pulse = 1 + Math.sin(time * 5) * 0.1;
    ctx.strokeStyle = "rgba(56, 225, 255, 0.72)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 42 * pulse, 0, Math.PI * 2); ctx.stroke();

    // executive stand table
    ctx.fillStyle = "#2a1b12";
    this.roundRectPath(ctx, -34, -22, 68, 44, 12); ctx.fill();
    // laptop body
    ctx.fillStyle = "#1e293b";
    this.roundRectPath(ctx, -24, -12, 48, 28, 5); ctx.fill();
    // keyboard grid
    ctx.fillStyle = "#475569";
    for (let ky = -3; ky <= 8; ky += 5) {
      ctx.fillRect(-17, ky, 34, 3);
    }
    // glowing blue syndicate screen
    ctx.fillStyle = "#0ea5e9";
    this.roundRectPath(ctx, -22, -26, 44, 18, 4); ctx.fill();
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(-17, -21, 22 + Math.sin(time * 12) * 8, 2.5);
    ctx.fillRect(-17, -15, 16, 2.5);

    // HP bar above laptop
    const pct = Math.max(0, lap.hp / lap.maxHp);
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    this.roundRectPath(ctx, -28, -42, 56, 8, 4); ctx.fill();
    ctx.fillStyle = "#38e1ff";
    this.roundRectPath(ctx, -27, -41, 54 * pct, 6, 3); ctx.fill();

    // label
    ctx.fillStyle = "#fff";
    ctx.font = "700 10px OswaldLocal, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("MAFIA LAPTOP", 0, -47);
    ctx.restore();
  }

  /* ==================== ILLUSTRATED 2.5D CHARACTERS ==================== */
  drawPuppy(ctx, pup, time) {
    ctx.save();
    ctx.translate(pup.x, pup.y);
    const lvlSpeed = pup.freed ? 24 : 7.5 + ((this._lastLevel || 6) * 1.1);
    const hop = pup.freed ? Math.abs(Math.sin(time * 9.5)) * 10 : Math.sin(time * 3.2) * 1.8;

    // Warm rescue beacon aura
    const glowGrad = ctx.createRadialGradient(0, -2, 8, 0, -2, 48 + Math.sin(time * 4) * 5);
    glowGrad.addColorStop(0, pup.freed ? "rgba(52, 211, 153, 0.34)" : "rgba(253, 224, 71, 0.32)");
    glowGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = glowGrad;
    ctx.beginPath(); ctx.arc(0, -2, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pup.freed ? "#34d399" : "#fde047";
    ctx.lineWidth = 2.4; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 35, time * 1.2, time * 1.2 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Real interlocking oval iron chain links if still captured
    if (!pup.freed) {
      ctx.save();
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(-8 - i * 6.5, 4 + i * 2.8);
        ctx.rotate(i % 2 === 0 ? 0.38 : -0.42);
        ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 2.3, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Soft elliptical ground contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(0, 11, 18 - hop * 0.4, 9.5 - hop * 0.2, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, -hop);

    // Bushy animated wagging golden-brown tail
    ctx.save();
    ctx.translate(-12, -1);
    ctx.rotate(Math.sin(time * lvlSpeed) * 0.62 - 0.35);
    const tailGrad = ctx.createLinearGradient(0, 0, -14, -6);
    tailGrad.addColorStop(0, "#b87433"); tailGrad.addColorStop(1, "#f0bd7c");
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.quadraticCurveTo(-8, -9, -15, -3);
    ctx.quadraticCurveTo(-12, 4, -5, 4);
    ctx.quadraticCurveTo(-2, 4, 0, 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6e4017"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();

    // Cute tucked front & back paws with soft shading
    ctx.fillStyle = "#e8be8c";
    [[-9, 8.5], [-3, 9.5], [7, 9.5], [12, 8]].forEach(([px, py]) => {
      ctx.beginPath(); ctx.ellipse(px, py, 4.2, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#8a5321"; ctx.lineWidth = 1; ctx.stroke();
    });

    // Scalloped fluffy body with layered fur gradient
    const bodyGrad = ctx.createRadialGradient(2, -1, 2, 0, 2, 18);
    bodyGrad.addColorStop(0, "#eab472"); bodyGrad.addColorStop(0.65, "#c9833d"); bodyGrad.addColorStop(1, "#854c1e");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-14, 1);
    ctx.quadraticCurveTo(-17, -6, -9, -9);
    ctx.quadraticCurveTo(0, -12, 10, -8);
    ctx.quadraticCurveTo(18, -3, 14, 5);
    ctx.quadraticCurveTo(10, 11, 0, 10);
    ctx.quadraticCurveTo(-10, 11, -15, 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5f3412"; ctx.lineWidth = 1.3; ctx.stroke();

    // Soft cream chest fluff tuft
    ctx.fillStyle = "#f7dcb8";
    ctx.beginPath();
    ctx.moveTo(1, 0); ctx.quadraticCurveTo(6, -3, 11, 0);
    ctx.quadraticCurveTo(9, 7, 5.5, 9); ctx.quadraticCurveTo(2, 6, 1, 0);
    ctx.closePath(); ctx.fill();

    // Tiny red leather collar with gleaming gold tag
    ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(4, -2, 8.2, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(5, 5.8, 2.5, 0, Math.PI * 2); ctx.fill();

    // Bouncy floppy velvet-brown ears (back layer behind head)
    const earBounce = Math.sin(time * (pup.freed ? 12 : 4)) * 0.14;
    [[-8.5, -11, 0.35 + earBounce], [16.5, -11, -0.35 - earBounce]].forEach(([ex, ey, erot]) => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(erot);
      const eg = ctx.createLinearGradient(-4, -5, 4, 10);
      eg.addColorStop(0, "#7c471b"); eg.addColorStop(1, "#4e2b0e");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(-7, -3, -8, 10, -2, 12);
      ctx.bezierCurveTo(4, 13, 6, 3, 2, -5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#3c1f09"; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.restore();
    });

    // Rounded fluffy puppy head with cheek fur tufts
    const headGrad = ctx.createRadialGradient(3, -15, 2, 4, -10, 15);
    headGrad.addColorStop(0, "#f5cc96"); headGrad.addColorStop(0.65, "#d8944f"); headGrad.addColorStop(1, "#9a5d25");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(-7, -11);
    ctx.quadraticCurveTo(-10, -18, -2, -22);
    ctx.quadraticCurveTo(4, -25, 10, -22);
    ctx.quadraticCurveTo(18, -18, 15, -11);
    ctx.quadraticCurveTo(17, -6, 12, -3);
    ctx.quadraticCurveTo(4, 1, -4, -3);
    ctx.quadraticCurveTo(-9, -6, -7, -11);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#613612"; ctx.lineWidth = 1.3; ctx.stroke();

    // Cute forehead fur tuft highlight
    ctx.fillStyle = "#fce4c2";
    ctx.beginPath();
    ctx.moveTo(1, -22); ctx.quadraticCurveTo(4, -26, 7, -21); ctx.quadraticCurveTo(4, -19, 1, -22);
    ctx.closePath(); ctx.fill();

    // Soft cream muzzle
    ctx.fillStyle = "#f9e3c6";
    ctx.beginPath(); ctx.ellipse(4.5, -6, 7, 4.6, 0, 0, Math.PI * 2); ctx.fill();

    // Happy tiny pink tongue when freed!
    if (pup.freed) {
      ctx.fillStyle = "#fb7185";
      ctx.beginPath(); ctx.ellipse(4.8, -1.8, 2.2, 3.2, 0.12, 0, Math.PI * 2); ctx.fill();
    }

    // Shiny rounded black nose
    ctx.fillStyle = "#1c100a";
    ctx.beginPath(); ctx.ellipse(4.5, -7.8, 3, 2.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.beginPath(); ctx.arc(3.6, -8.5, 0.9, 0, Math.PI * 2); ctx.fill();

    // Glossy blinking dark eyes with crisp white specular dots
    const blink = (time % 3.6) > 3.47;
    if (blink) {
      ctx.strokeStyle = "#1f120b"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
      [[-1, -12.5], [9.5, -12.5]].forEach(([ex, ey]) => {
        ctx.beginPath(); ctx.moveTo(ex - 2.3, ey); ctx.lineTo(ex + 2.3, ey); ctx.stroke();
      });
    } else {
      [[-1, -12.5], [9.5, -12.5]].forEach(([ex, ey]) => {
        ctx.fillStyle = "#1a0e07";
        ctx.beginPath(); ctx.arc(ex, ey, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex - 0.9, ey - 1, 1.05, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + 0.9, ey + 0.8, 0.5, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.restore();
  }

  drawPlayer(ctx, p, state, time) {
    this._lastLevel = state.level || this._lastLevel;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Magnet Aura ring
    if (state.magnetRange > 150) {
      ctx.strokeStyle = `rgba(56, 225, 255, ${0.18 + 0.1 * Math.sin(time * 5)})`;
      ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.arc(0, 0, Math.min(180, state.magnetRange * 0.55), time * 0.8, time * 0.8 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Golden Aura permanent perk (Loop 4+)
    if (state.hasGoldenAura) {
      const ga = ctx.createRadialGradient(0, -4, 10, 0, -4, 40);
      ga.addColorStop(0, "rgba(253, 224, 71, 0.36)"); ga.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = ga; ctx.beginPath(); ctx.arc(0, -4, 40, 0, Math.PI * 2); ctx.fill();
    }

    // Spartan Rage GOD MODE fiery aura!
    if (p.rageTimer > 0) {
      const rr = 44 + Math.sin(time * 28) * 6;
      const rg = ctx.createRadialGradient(0, -6, 8, 0, -6, rr);
      rg.addColorStop(0, "rgba(254, 240, 138, 0.68)");
      rg.addColorStop(0.5, "rgba(249, 115, 22, 0.48)");
      rg.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, -6, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.72 + 0.28 * Math.sin(time * 32)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.stroke();
      for (let f = 0; f < 6; f++) {
        const fa = (f / 6) * Math.PI * 2 + time * 7;
        ctx.fillStyle = f % 2 === 0 ? "#fde047" : "#ef4444";
        ctx.beginPath();
        ctx.moveTo(Math.cos(fa) * 24, Math.sin(fa) * 18 - 8);
        ctx.quadraticCurveTo(Math.cos(fa + 0.25) * 38, Math.sin(fa + 0.25) * 28 - 14, Math.cos(fa) * 28, Math.sin(fa) * 22 - 4);
        ctx.closePath(); ctx.fill();
      }
    }

    // Overdrive aura
    if (p.overdriveTimer > 0) {
      ctx.fillStyle = "rgba(251, 146, 60, 0.22)";
      ctx.strokeStyle = `rgba(253, 186, 116, ${0.65 + 0.3 * Math.sin(time * 24)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Shield dome aura
    if (p.shieldTimer > 0 || p.dashTimer > 0) {
      ctx.fillStyle = p.dashTimer > 0 ? "rgba(52, 211, 153, 0.22)" : "rgba(56, 225, 255, 0.2)";
      ctx.strokeStyle = p.dashTimer > 0 ? "#6ee7b7" : `rgba(125, 240, 255, ${0.65 + 0.3 * Math.sin(time * 18)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -4, 31, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Soft grounded elliptical contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.44)";
    ctx.beginPath(); ctx.ellipse(0, 16, 18, 9, 0, 0, Math.PI * 2); ctx.fill();

    const walk = p.moving ? Math.sin(p.walkPhase * 12.5) : 0;
    const bob = p.moving ? Math.abs(Math.cos(p.walkPhase * 12.5)) * 2.8 : Math.sin(time * 3.1) * 0.9;
    const hurt = p.hurtFlash > 0;
    const ax = Math.cos(p.aimAngle);
    const ay = Math.sin(p.aimAngle);

    // Subtle body tilt during dash / movement
    if (p.dashTimer > 0) ctx.rotate(ax * 0.24);
    else if (p.moving) ctx.rotate(ax * 0.06);

    // Articulated swinging left & right legs (dark denim jeans + white-soled navy sneakers)
    [[-5.5, walk], [5.5, -walk]].forEach(([lx, swing]) => {
      const ly = 7 + swing * 5.2;
      // Jeans leg curve
      ctx.fillStyle = "#1e3a5f";
      ctx.beginPath();
      ctx.moveTo(lx - 3.6, 5);
      ctx.quadraticCurveTo(lx - 4.4, ly, lx - 3.4, ly + 4);
      ctx.lineTo(lx + 3.4, ly + 4);
      ctx.quadraticCurveTo(lx + 4.2, ly, lx + 3.6, 5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1; ctx.stroke();
      // White sneaker sole
      ctx.fillStyle = "#f1f5f9";
      ctx.beginPath(); ctx.ellipse(lx + ax * 1.6, ly + 6.2, 5.2, 2.7, 0, 0, Math.PI * 2); ctx.fill();
      // Navy sneaker upper + toe cap
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath(); ctx.ellipse(lx + ax * 1.3, ly + 4.7, 4.6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath(); ctx.ellipse(lx + ax * 3.4, ly + 4.9, 1.9, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    });

    ctx.translate(0, -bob);

    // Olive-green tactical backpack behind torso (with flap, brass clasp & depth shadow)
    ctx.save();
    ctx.translate(-ax * 5.5, -ay * 3.5);
    const packGrad = ctx.createLinearGradient(-11, -9, 11, 9);
    packGrad.addColorStop(0, "#637044"); packGrad.addColorStop(1, "#394225");
    ctx.fillStyle = packGrad;
    ctx.beginPath();
    ctx.moveTo(-10, -7); ctx.quadraticCurveTo(0, -10, 10, -7);
    ctx.quadraticCurveTo(12, 1, 10, 9); ctx.quadraticCurveTo(0, 11, -10, 9);
    ctx.quadraticCurveTo(-12, 1, -10, -7);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#232917"; ctx.lineWidth = 1.2; ctx.stroke();
    // Backpack flap & brass buckle
    ctx.fillStyle = "#525e37";
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(0, -8, 9, -6); ctx.quadraticCurveTo(8, 0, 0, 1); ctx.quadraticCurveTo(-8, 0, -9, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d4a853";
    ctx.fillRect(-2, -1, 4, 3);
    ctx.restore();

    // Dynamic flowing cyan/blue scarf tail
    ctx.save();
    const scGrad = ctx.createLinearGradient(0, -8, -ax * 26, 6);
    scGrad.addColorStop(0, "#38bdf8"); scGrad.addColorStop(1, "#0284c7");
    ctx.strokeStyle = scGrad; ctx.lineWidth = 4.5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-ax * 2, -8);
    ctx.bezierCurveTo(-ax * 12, -3 + Math.sin(time * 10) * 5, -ax * 19, 3 - Math.cos(time * 9) * 5, -ax * 25, 6 + Math.sin(time * 8) * 6);
    ctx.stroke();
    ctx.restore();

    // Shaded curved dark-blue hoodie torso (folds, zipper seam, kangaroo pocket, rim highlight)
    const hoodGrad = ctx.createRadialGradient(-4, -8, 3, 0, 2, 20);
    hoodGrad.addColorStop(0, hurt ? "#fca5a5" : "#3a628a");
    hoodGrad.addColorStop(0.55, hurt ? "#dc2626" : "#1e3a5f");
    hoodGrad.addColorStop(1, hurt ? "#7f1d1d" : "#0e1d2e");
    ctx.fillStyle = hoodGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.quadraticCurveTo(0, -12, 12, -8);
    ctx.bezierCurveTo(15, -2, 14, 7, 11, 11);
    ctx.quadraticCurveTo(0, 14, -11, 11);
    ctx.bezierCurveTo(-14, 7, -15, -2, -12, -8);
    ctx.closePath(); ctx.fill();
    // Crisp cyan-white top rim highlight
    ctx.strokeStyle = hurt ? "#fecaca" : "rgba(125, 224, 255, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-11, -7.5); ctx.quadraticCurveTo(0, -11.5, 11, -7.5); ctx.stroke();
    ctx.strokeStyle = "#0a1521"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.bezierCurveTo(-14, -2, -14, 7, -11, 11); ctx.quadraticCurveTo(0, 14, 11, 11); ctx.bezierCurveTo(14, 7, 14, -2, 12, -8); ctx.stroke();

    // Hoodie folds, zipper seam & kangaroo pocket
    ctx.strokeStyle = "rgba(10, 20, 32, 0.55)"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, 4); ctx.quadraticCurveTo(0, 2, 7, 4); ctx.lineTo(6, 9); ctx.quadraticCurveTo(0, 10, -6, 9); ctx.closePath(); ctx.stroke();

    // Olive tactical crossbody backpack straps
    ctx.strokeStyle = "#6c7848"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-8.5, -7.5); ctx.lineTo(8.5, 10.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8.5, -7.5); ctx.lineTo(9.5, -2); ctx.stroke();

    // Hoodie collar cowl wrinkles
    ctx.fillStyle = hurt ? "#ef4444" : "#182f4a";
    ctx.beginPath();
    ctx.moveTo(-9, -8); ctx.quadraticCurveTo(0, -4, 9, -8);
    ctx.quadraticCurveTo(5, -13, 0, -13); ctx.quadraticCurveTo(-5, -13, -9, -8);
    ctx.closePath(); ctx.fill();

    // Support arm (subtle swing on opposite side)
    const offArmX = -ax * 6 - 11 * (1 - Math.abs(ax) * 0.4);
    const offArmY = 1 - walk * 3.5;
    ctx.strokeStyle = hurt ? "#dc2626" : "#1d3859"; ctx.lineWidth = 6.2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.quadraticCurveTo(offArmX - 2, 0, offArmX, offArmY); ctx.stroke();
    ctx.fillStyle = "#ecc09d";
    ctx.beginPath(); ctx.arc(offArmX, offArmY, 3.6, 0, Math.PI * 2); ctx.fill();

    // Primary aiming arm + glowing cyan tactical watch + detailed weapon / fiery Chain-Blade
    const hx = ax * 16;
    const hy = ay * 15 - 2;
    ctx.strokeStyle = hurt ? "#ef4444" : "#224269"; ctx.lineWidth = 6.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(ax * 5, -3); ctx.quadraticCurveTo(hx * 0.55, hy * 0.5 - 2, hx, hy); ctx.stroke();

    // Glowing cyan watch on wrist
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath(); ctx.arc(hx * 0.72, hy * 0.72, 3.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#a5f3fc";
    ctx.beginPath(); ctx.arc(hx * 0.72, hy * 0.72, 1.8, 0, Math.PI * 2); ctx.fill();

    // Articulated hand gripping weapon
    ctx.fillStyle = "#ecc09d";
    ctx.beginPath(); ctx.arc(hx, hy, 4.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#9c6b49"; ctx.lineWidth = 0.8; ctx.stroke();

    // Weapon silhouette OR fiery Chain-Blade during slash!
    const isSlashing = state.slashArcs && state.slashArcs.length > 0;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(p.aimAngle);
    const recoil = p.recoil * 4.2;
    if (isSlashing) {
      // Glowing Blades of Chaos chain-blade hilt & ember edge
      ctx.fillStyle = "#451a03";
      this.roundRectPath(ctx, -2, -2.5, 9, 5, 1.5); ctx.fill();
      const bGrad = ctx.createLinearGradient(5, 0, 26, 0);
      bGrad.addColorStop(0, "#f97316"); bGrad.addColorStop(0.65, "#fde047"); bGrad.addColorStop(1, "#ffffff");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(6, -3); ctx.quadraticCurveTo(18, -7, 27, 0);
      ctx.quadraticCurveTo(18, 4, 6, 3); ctx.closePath(); ctx.fill();
    } else if (state.equippedPrimary === "ricochet_chakram") {
      ctx.strokeStyle = "#38e1ff"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(7 - recoil, 0, 6.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath(); ctx.arc(7 - recoil, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (state.equippedPrimary === "dual_plasma") {
      [-5, 1.6].forEach(oy => {
        ctx.fillStyle = "#334155"; this.roundRectPath(ctx, 0 - recoil, oy, 14, 3.8, 1.4); ctx.fill();
        ctx.fillStyle = "#38e1ff"; ctx.fillRect(6 - recoil, oy + 1, 7, 1.8);
      });
    } else if (state.equippedPrimary === "tactical_smg") {
      // Stock, body, vertical mag, suppressor barrel & flash
      ctx.fillStyle = "#0f172a"; this.roundRectPath(ctx, -4 - recoil, -3.5, 20, 7, 2); ctx.fill();
      ctx.fillStyle = "#475569"; ctx.fillRect(1 - recoil, -2.5, 12, 2.2);
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(5 - recoil, 3, 3.6, 5.5); // curved magazine
      ctx.fillStyle = "#1e293b"; ctx.fillRect(15 - recoil, -1.8, 7, 3.6); // suppressor barrel
    } else if (state.equippedPrimary === "burst_blaster") {
      ctx.fillStyle = "#1e293b"; this.roundRectPath(ctx, -2 - recoil, -3.8, 22, 7.6, 2); ctx.fill();
      ctx.fillStyle = "#38e1ff"; ctx.fillRect(3 - recoil, -1.8, 14, 3.6);
      ctx.fillStyle = "#e0f2fe"; ctx.fillRect(18 - recoil, -1.8, 5, 3.6);
    } else if (state.equippedPrimary === "plasma_shotgun") {
      ctx.fillStyle = "#292524"; this.roundRectPath(ctx, -2 - recoil, -4, 21, 8, 2); ctx.fill();
      ctx.fillStyle = "#b45309"; ctx.fillRect(4 - recoil, 1, 8, 3);
      ctx.fillStyle = "#fb923c"; ctx.fillRect(16 - recoil, -2.5, 4, 5);
    } else {
      // Detailed semi-auto pistol with slide & grip
      ctx.fillStyle = "#1f2937"; this.roundRectPath(ctx, -1 - recoil, -2.8, 15, 5.6, 1.8); ctx.fill();
      ctx.fillStyle = "#94a3b8"; ctx.fillRect(2 - recoil, -2.2, 11, 2.2);
      ctx.fillStyle = "#cbd5e1"; ctx.fillRect(13 - recoil, -1.4, 3, 2.6);
    }
    // Crisp muzzle flash burst when shooting!
    if (p.recoil > 0.65 && !isSlashing) {
      const mfGrad = ctx.createRadialGradient(21 - recoil, 0, 1, 21 - recoil, 0, 9);
      mfGrad.addColorStop(0, "#ffffff"); mfGrad.addColorStop(0.45, "#fde047"); mfGrad.addColorStop(1, "rgba(251,146,60,0)");
      ctx.fillStyle = mfGrad;
      ctx.beginPath(); ctx.arc(21 - recoil, 0, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Head with natural radial skin gradient, ears, directional turn & tousled curved brown hair
    const headX = ax * 1.6;
    const headY = -17.5 + ay * 0.8;
    // Ears
    ctx.fillStyle = "#e3b28b";
    ctx.beginPath(); ctx.ellipse(headX - 10.6, headY + 1, 2.4, 3.4, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(headX + 10.6, headY + 1, 2.4, 3.4, 0.2, 0, Math.PI * 2); ctx.fill();

    // Face radial gradient
    const skinGrad = ctx.createRadialGradient(headX - 2.5, headY - 3, 2, headX, headY, 12.5);
    skinGrad.addColorStop(0, hurt ? "#fecaca" : "#f7d6b8");
    skinGrad.addColorStop(0.7, hurt ? "#fca5a5" : "#e5b68f");
    skinGrad.addColorStop(1, hurt ? "#dc2626" : "#b8825a");
    ctx.fillStyle = skinGrad;
    ctx.beginPath(); ctx.arc(headX, headY, 10.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7a4d2f"; ctx.lineWidth = 1.1; ctx.stroke();

    // Subtle expressive eyes (blinking!) + determined eyebrows
    const ex = Math.max(-2.6, Math.min(2.6, ax * 2.8));
    const ey = Math.max(-1.4, Math.min(1.8, ay * 1.8));
    const blink = (time % 4.1) > 3.97;
    if (blink) {
      ctx.strokeStyle = "#1e1b18"; ctx.lineWidth = 1.6;
      [[-3.6, 1.8], [3.6, 1.8]].forEach(([ox, oy]) => {
        ctx.beginPath(); ctx.moveTo(headX + ox + ex - 2, headY + oy + ey); ctx.lineTo(headX + ox + ex + 2, headY + oy + ey); ctx.stroke();
      });
    } else {
      [[-3.6, 1.8], [3.6, 1.8]].forEach(([ox, oy]) => {
        // White sclera
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.ellipse(headX + ox + ex, headY + oy + ey, 2.5, 2.1, 0, 0, Math.PI * 2); ctx.fill();
        // Dark iris & glint
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.arc(headX + ox + ex + ax * 0.6, headY + oy + ey + ay * 0.4, 1.45, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(headX + ox + ex - 0.6, headY + oy + ey - 0.6, 0.55, 0, Math.PI * 2); ctx.fill();
      });
      // Focused eyebrows
      ctx.strokeStyle = "#3f2718"; ctx.lineWidth = 1.7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(headX - 6.2 + ex, headY - 1.4 + ey); ctx.lineTo(headX - 1.4 + ex, headY - 0.4 + ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(headX + 6.2 + ex, headY - 1.4 + ey); ctx.lineTo(headX + 1.4 + ex, headY - 0.4 + ey); ctx.stroke();
    }
    // Tiny nose hint
    ctx.strokeStyle = "#a36c47"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(headX + ex * 0.9, headY + 4.4 + ey * 0.6, 1.2, 0.1, Math.PI - 0.1); ctx.stroke();

    // Layered tousled brown hair strands drawn with smooth curved Bézier locks
    const hairGrad = ctx.createLinearGradient(headX - 10, headY - 13, headX + 8, headY - 1);
    hairGrad.addColorStop(0, "#6e4b30"); hairGrad.addColorStop(0.55, "#4a301e"); hairGrad.addColorStop(1, "#2b190d");
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(headX - 11, headY - 1);
    ctx.bezierCurveTo(headX - 13, headY - 11, headX - 5, headY - 15, headX + 1, headY - 14);
    ctx.bezierCurveTo(headX + 7, headY - 15, headX + 13, headY - 10, headX + 11, headY - 1);
    ctx.quadraticCurveTo(headX + 7, headY - 6, headX + 4, headY - 2.8);
    ctx.quadraticCurveTo(headX + 2, headY - 6.5, headX - 1.5, headY - 3.2);
    ctx.quadraticCurveTo(headX - 5, headY - 7.5, headX - 8, headY - 2.5);
    ctx.closePath(); ctx.fill();
    // Hair rim shine strand
    ctx.strokeStyle = "rgba(253, 212, 165, 0.32)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(headX - 6, headY - 9.5); ctx.quadraticCurveTo(headX, headY - 12.5, headX + 6.5, headY - 9); ctx.stroke();

    ctx.restore();

    // Subtle target dashed sightline while auto-aiming
    if (!p.moving && state.targetEnemy) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 190, 60, 0.36)";
      ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(state.targetEnemy.x, state.targetEnemy.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawEnemy(ctx, e, state, time) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Glowing Ascended Boss Aura (Loop 2+)
    if (e.ascended || (e.type.startsWith("boss_") && state.loopCount >= 2)) {
      const auraR = e.r * 1.9 + Math.sin(time * 7) * 5;
      const ag = ctx.createRadialGradient(0, -4, e.r * 0.5, 0, -4, auraR);
      ag.addColorStop(0, "rgba(250, 204, 21, 0.45)");
      ag.addColorStop(0.55, "rgba(168, 85, 247, 0.32)");
      ag.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, -4, auraR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 + 0.35 * Math.sin(time * 9)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, -4, e.r * 1.48, time * 2, time * 2 + Math.PI * 1.4); ctx.stroke();
    }

    // Stealth vision cone for unaware guards
    if (["guard", "shotgun", "sniper", "brute"].includes(e.type) && !e.alerted && e.frozenTimer <= 0) {
      ctx.save();
      ctx.rotate(e.angle);
      const vg = ctx.createRadialGradient(0, 0, 8, 0, 0, 150);
      vg.addColorStop(0, "rgba(255, 220, 100, 0.22)");
      vg.addColorStop(1, "rgba(255, 220, 100, 0)");
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 150, -0.46, 0.46); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Telegraph laser sight
    if (e.aimTelegraph > 0 && e.frozenTimer <= 0) {
      ctx.save();
      ctx.strokeStyle = e.type === "sniper" ? `rgba(255, 0, 60, ${0.7 + 0.3 * Math.sin(time * 40)})` : `rgba(255, 40, 65, ${0.42 + 0.4 * Math.sin(time * 30)})`;
      ctx.lineWidth = e.type === "sniper" ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(0, -4);
      ctx.lineTo(Math.cos(e.angle) * (e.type === "sniper" ? 420 : 270), Math.sin(e.angle) * (e.type === "sniper" ? 420 : 270));
      ctx.stroke();
      ctx.restore();
    }

    // Grounded elliptical shadow
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath(); ctx.ellipse(0, 15, e.r * 1.02, e.r * 0.54, 0, 0, Math.PI * 2); ctx.fill();

    const hurt = e.hurtFlash > 0;
    const walk = Math.sin(e.walkPhase * 10);
    // Knockback lean on hit
    if (hurt) ctx.rotate(-Math.cos(e.angle || 0) * 0.16);

    if (["guard", "shotgun", "sniper", "brute", "boss_marco", "boss_warden"].includes(e.type)) {
      const isBoss = e.type.startsWith("boss_");
      const sc = isBoss ? 1.44 : e.type === "brute" ? 1.22 : e.type === "shotgun" ? 1.12 : 1;
      ctx.save();
      ctx.scale(sc, sc);

      // Pulsing floor energy aura for bosses
      if (isBoss) {
        const bg = ctx.createRadialGradient(0, 8, 4, 0, 8, 28);
        bg.addColorStop(0, e.type === "boss_warden" ? "rgba(255,59,78,0.42)" : "rgba(245,166,35,0.42)");
        bg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.ellipse(0, 10, 28, 13, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Flowing armored cape for Bosses!
      if (isBoss) {
        const capeSway = Math.sin(time * 5 + e.x) * 4;
        const cg = ctx.createLinearGradient(0, -10, 0, 20);
        cg.addColorStop(0, e.type === "boss_warden" ? "#991b1b" : "#7c2d12");
        cg.addColorStop(1, "#1e090a");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(-13, -7); ctx.lineTo(13, -7);
        ctx.quadraticCurveTo(18 + capeSway, 12, 12 + capeSway, 18);
        ctx.quadraticCurveTo(0, 14, -12 + capeSway, 18);
        ctx.quadraticCurveTo(-18 + capeSway, 12, -13, -7);
        ctx.closePath(); ctx.fill();
      }

      // Articulated legs & dark boots
      [[-5.5, walk], [5.5, -walk]].forEach(([lx, sw]) => {
        ctx.fillStyle = "#181d26";
        ctx.beginPath(); ctx.moveTo(lx - 3.6, 5); ctx.lineTo(lx + 3.6, 5); ctx.lineTo(lx + 3.3, 10 + sw * 3.5); ctx.lineTo(lx - 3.3, 10 + sw * 3.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#0b0f14";
        ctx.beginPath(); ctx.ellipse(lx, 12 + sw * 3.5, 4.8, 3, 0, 0, Math.PI * 2); ctx.fill();
      });

      // Tailored flared trench coat / vest with curved shoulders
      const coatTop = hurt ? "#ffffff"
        : e.type === "boss_warden" ? "#5c0f15"
        : e.type === "boss_marco" ? "#593018"
        : e.type === "brute" ? "#334155"
        : e.type === "shotgun" ? "#473021"
        : e.type === "sniper" ? "#1e2e3d"
        : "#2b3340";
      const coatBot = hurt ? "#fecaca"
        : e.type === "boss_warden" ? "#1e0507"
        : e.type === "boss_marco" ? "#211108"
        : "#11161d";
      const cg = ctx.createLinearGradient(-14, -10, 14, 14);
      cg.addColorStop(0, coatTop); cg.addColorStop(1, coatBot);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-14, -7); ctx.quadraticCurveTo(0, -12, 14, -7);
      ctx.bezierCurveTo(16, -1, 16, 8, 13, 12);
      ctx.quadraticCurveTo(0, 15, -13, 12);
      ctx.bezierCurveTo(-16, 8, -16, -1, -14, -7);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = isBoss ? (e.type === "boss_warden" ? "#ff3b4e" : "#f5a623") : "#090d12";
      ctx.lineWidth = isBoss ? 1.8 : 1.1; ctx.stroke();

      // Lapels, shirt collar & colored tie
      ctx.fillStyle = hurt ? "#fff" : "#d8e0e8";
      ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(0, 2); ctx.lineTo(5, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = isBoss ? "#dc2626" : e.type === "shotgun" ? "#d97706" : e.type === "sniper" ? "#0891b2" : "#7f1d1d";
      ctx.beginPath(); ctx.moveTo(-1.8, -6); ctx.lineTo(1.8, -6); ctx.lineTo(2.4, 3); ctx.lineTo(0, 6.5); ctx.lineTo(-2.4, 3); ctx.closePath(); ctx.fill();

      // Armored shoulder pauldrons for Brutes & Bosses
      if (isBoss || e.type === "brute") {
        ctx.fillStyle = hurt ? "#fff" : e.type === "boss_warden" ? "#f59e0b" : e.type === "boss_marco" ? "#92400e" : "#475569";
        [[-13, -7], [13, -7]].forEach(([px, py]) => {
          ctx.beginPath(); ctx.ellipse(px, py, 6.2, 4.4, px < 0 ? -0.35 : 0.35, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 0.9; ctx.stroke();
        });
      }

      // Articulated weapon arm & detailed firearm / riot shield
      ctx.save();
      ctx.rotate(e.angle);
      ctx.fillStyle = "#181f29";
      ctx.beginPath(); ctx.arc(10, 4, 3.6, 0, Math.PI * 2); ctx.fill();
      const gunLen = e.type === "sniper" ? 27 : e.type === "shotgun" ? 20 : isBoss ? 22 : 16;
      ctx.fillStyle = "#0f172a";
      this.roundRectPath(ctx, 7, -2.6, gunLen, e.type === "shotgun" || isBoss ? 6.2 : 4.4, 1.8); ctx.fill();
      ctx.fillStyle = "#64748b"; ctx.fillRect(10, -2, gunLen - 8, 1.8);
      if (e.type === "sniper") { ctx.fillStyle = "#ff003c"; ctx.fillRect(12, -5.2, 8, 2.6); }
      if (isBoss) { ctx.fillStyle = e.type === "boss_warden" ? "#ff3b4e" : "#fb923c"; ctx.fillRect(gunLen - 1, -2.2, 7, 4.4); }
      // Curved translucent riot shield for Brutes
      if (e.type === "brute") {
        ctx.fillStyle = "rgba(56, 225, 255, 0.34)";
        ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(13, -16); ctx.quadraticCurveTo(21, 0, 13, 16);
        ctx.lineTo(10, 14); ctx.quadraticCurveTo(16, 0, 10, -14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();

      // Head with shaded skin or ski mask + distinct hats/visors
      const headGrad = ctx.createRadialGradient(-2, -19, 2, 0, -16, 11);
      if (e.type === "guard" || e.type === "brute") {
        headGrad.addColorStop(0, hurt ? "#fff" : "#374151"); headGrad.addColorStop(1, "#0f172a");
      } else {
        headGrad.addColorStop(0, hurt ? "#fecaca" : "#f0c8a4"); headGrad.addColorStop(1, "#b48158");
      }
      ctx.fillStyle = headGrad;
      ctx.beginPath(); ctx.arc(0, -16, 9.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1; ctx.stroke();

      // Headgear & visors
      if (e.type === "boss_marco") {
        // Scarred beard + glowing amber tactical visor + fedora rim
        ctx.fillStyle = "#29180c"; ctx.beginPath(); ctx.arc(0, -13, 8.2, 0.2, Math.PI - 0.2); ctx.fill();
        ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.ellipse(0, -22, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fbbf24"; this.roundRectPath(ctx, -6.5, -18, 13, 3.6, 1.5); ctx.fill();
      } else if (e.type === "boss_warden") {
        // Sleek armored crown-visor glowing crimson
        ctx.fillStyle = "#180608"; ctx.beginPath(); ctx.arc(0, -18, 10.6, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#ff3b4e"; this.roundRectPath(ctx, -7, -18, 14, 4, 1.5); ctx.fill();
        ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(0, -23.5, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === "sniper") {
        // Dark hooded cowl + glowing cyan scope goggles
        ctx.fillStyle = "#16202a"; ctx.beginPath(); ctx.arc(0, -17.5, 11, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
        ctx.fillStyle = "#38e1ff"; ctx.beginPath(); ctx.arc(-3.6, -16, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(3.6, -16, 2.6, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === "shotgun") {
        // Mafia fedora + amber sunglasses
        ctx.fillStyle = "#291c14"; ctx.beginPath(); ctx.ellipse(0, -22, 13, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-7, -28, 14, 7);
        ctx.fillStyle = "#fbbf24"; this.roundRectPath(ctx, -6, -17.5, 12, 3.2, 1); ctx.fill();
      } else if (e.type === "brute") {
        // Ballistic riot helmet + glowing blue visor strip
        ctx.fillStyle = "#334155"; ctx.beginPath(); ctx.arc(0, -18, 10.8, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
        ctx.fillStyle = "#38e1ff"; ctx.fillRect(-6.5, -17.5, 13, 3);
      } else {
        // Guard sunglasses glowing crimson
        ctx.fillStyle = "#ff4757"; this.roundRectPath(ctx, -6, -17.5, 12, 3.2, 1.2); ctx.fill();
      }
      ctx.restore();
    } else if (e.type === "wolf" || e.type === "boss_alpha") {
      const isAlpha = e.type === "boss_alpha";
      const sc = isAlpha ? 1.6 : 1.05;
      const run = Math.sin(time * 13 + e.x) * 5;
      ctx.save();
      ctx.scale(sc, sc);
      ctx.rotate(e.angle);
      // 4 articulated running legs
      ctx.strokeStyle = isAlpha ? "#2d1216" : "#374151"; ctx.lineWidth = 4; ctx.lineCap = "round";
      [[-9, -7, run], [-9, 7, -run], [8, -6.5, -run], [8, 6.5, run]].forEach(([lx, ly, sw]) => {
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + sw * 0.7, ly + (ly < 0 ? -4 : 4)); ctx.stroke();
      });
      // Bushy swaying tail
      ctx.fillStyle = hurt ? "#fff" : isAlpha ? "#3b171f" : "#4b5563";
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(-24, Math.sin(time * 11) * 6 - 4, -29, Math.sin(time * 11) * 8);
      ctx.quadraticCurveTo(-22, Math.sin(time * 11) * 6 + 5, -14, 3);
      ctx.closePath(); ctx.fill();
      // Sleek tapered wolf body with radial fur shading
      const wg = ctx.createRadialGradient(2, -2, 3, 0, 0, 20);
      wg.addColorStop(0, hurt ? "#fff" : isAlpha ? "#6d232c" : "#64748b");
      wg.addColorStop(1, isAlpha ? "#2a0e13" : "#1f2937");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(-16, -3); ctx.quadraticCurveTo(-4, -12, 11, -9);
      ctx.quadraticCurveTo(18, 0, 11, 9); ctx.quadraticCurveTo(-4, 12, -16, 3);
      ctx.closePath(); ctx.fill();
      // Layered jagged fur ruff mane
      ctx.fillStyle = hurt ? "#fff" : isAlpha ? "#47161e" : "#475569";
      ctx.beginPath();
      ctx.moveTo(4, -11); ctx.lineTo(10, -14); ctx.lineTo(12, -8); ctx.lineTo(18, -5);
      ctx.lineTo(24, 0); ctx.lineTo(18, 5); ctx.lineTo(12, 8); ctx.lineTo(10, 14); ctx.lineTo(4, 11);
      ctx.quadraticCurveTo(8, 0, 4, -11); ctx.closePath(); ctx.fill();
      // Pointed ears with inner shade
      [[-1, 1], [1, -1]].forEach(([, side]) => {
        ctx.fillStyle = isAlpha ? "#2b0d12" : "#334155";
        ctx.beginPath(); ctx.moveTo(9, side * 6); ctx.lineTo(15, side * 14); ctx.lineTo(17, side * 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#f472b6";
        ctx.beginPath(); ctx.moveTo(11, side * 6); ctx.lineTo(14.5, side * 11); ctx.lineTo(15.5, side * 5); ctx.closePath(); ctx.fill();
      });
      // Tiny fangs & glowing amber/crimson eyes
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath(); ctx.moveTo(21, -2.5); ctx.lineTo(24, -1); ctx.lineTo(21, -0.2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(21, 2.5); ctx.lineTo(24, 1); ctx.lineTo(21, 0.2); ctx.fill();
      ctx.fillStyle = isAlpha ? "#ff3b4e" : "#fbbf24";
      ctx.beginPath(); ctx.arc(16, -3.2, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, 3.2, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (e.type === "snake") {
      // Sinuous curving Bézier snake with flared cobra hood, diamond scales & forked tongue
      ctx.save();
      ctx.rotate(e.angle);
      const w1 = Math.sin(time * 10 + e.x) * 7;
      const w2 = Math.cos(time * 10 + e.x) * 7;
      // Dark outline spine
      ctx.lineCap = "round";
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 11.5;
      ctx.beginPath(); ctx.moveTo(-2, 0); ctx.bezierCurveTo(-12, w1, -24, -w2, -34, w1 * 0.6); ctx.stroke();
      // Main emerald gradient body
      const sg = ctx.createLinearGradient(0, 0, -34, 0);
      sg.addColorStop(0, hurt ? "#fff" : "#4ade80"); sg.addColorStop(1, "#15803d");
      ctx.strokeStyle = sg; ctx.lineWidth = 8.2;
      ctx.beginPath(); ctx.moveTo(-2, 0); ctx.bezierCurveTo(-12, w1, -24, -w2, -34, w1 * 0.6); ctx.stroke();
      // Diamond scale pattern along back
      ctx.fillStyle = "#fef08a";
      for (let i = 1; i <= 3; i++) {
        const dx = -i * 8.5, dy = (i % 2 === 1 ? w1 : -w2) * 0.42;
        ctx.beginPath(); ctx.moveTo(dx + 3, dy); ctx.lineTo(dx, dy - 2.6); ctx.lineTo(dx - 3, dy); ctx.lineTo(dx, dy + 2.6); ctx.closePath(); ctx.fill();
      }
      // Flared cobra hood
      ctx.fillStyle = hurt ? "#fff" : "#16a34a";
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, 0); ctx.bezierCurveTo(-1, -13, 9, -11, 10, 0);
      ctx.bezierCurveTo(9, 11, -1, 13, -4, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Head + glowing slit eyes + flickering forked tongue
      ctx.fillStyle = hurt ? "#fff" : "#22c55e";
      ctx.beginPath(); ctx.ellipse(5, 0, 7.5, 5.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.arc(6.5, -2.7, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6.5, 2.7, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#052e16";
      ctx.fillRect(6.2, -3.9, 0.9, 2.4); ctx.fillRect(6.2, 1.5, 0.9, 2.4);
      if (Math.sin(time * 9) > 0.25) {
        ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(17, 0);
        ctx.moveTo(17, 0); ctx.lineTo(20, -2.6);
        ctx.moveTo(17, 0); ctx.lineTo(20, 2.6); ctx.stroke();
      }
      ctx.restore();
    } else if (e.type === "ghost" || e.type === "boss_reaper") {
      const isReaper = e.type === "boss_reaper";
      const sc = isReaper ? 1.68 : 1.05;
      const hover = Math.sin(time * 4 + e.x * 0.05) * 6;
      const sway = Math.sin(time * 5.2 + e.y) * 4;
      ctx.save();
      ctx.translate(0, -10 + hover);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 0.94;
      // Wispy outer tattered robe trail
      const outerGrad = ctx.createLinearGradient(0, -18, 0, 22);
      outerGrad.addColorStop(0, hurt ? "#fff" : isReaper ? "#38bdf8" : "#6ee7b7");
      outerGrad.addColorStop(0.6, isReaper ? "rgba(14,116,144,0.68)" : "rgba(16,185,129,0.52)");
      outerGrad.addColorStop(1, "rgba(14,165,233,0)");
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.bezierCurveTo(-15, -18, 15, -18, 14, -4);
      ctx.quadraticCurveTo(16, 8, 12 + sway * 0.6, 17);
      ctx.quadraticCurveTo(6, 9, 2 + sway, 19);
      ctx.quadraticCurveTo(-4, 10, -8 - sway * 0.5, 17);
      ctx.quadraticCurveTo(-14, 11, -14, -4);
      ctx.closePath(); ctx.fill();
      // Glowing hood & hollow spectral eyes
      ctx.fillStyle = isReaper ? "#082f49" : "#064e3b";
      ctx.beginPath(); ctx.ellipse(0, -5, 8.5, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isReaper ? "#38e1ff" : "#a7f3d0";
      ctx.beginPath(); ctx.ellipse(-3.5, -5.5, 2.2, 3, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3.5, -5.5, 2.2, 3, 0.15, 0, Math.PI * 2); ctx.fill();
      if (isReaper) {
        // Towering ornate crescent scythe
        ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(11, 14); ctx.lineTo(18, -19); ctx.stroke();
        ctx.fillStyle = "#e0f2fe"; ctx.strokeStyle = "#38e1ff"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(18, -19); ctx.quadraticCurveTo(32, -16, 26, 2);
        ctx.quadraticCurveTo(22, -10, 12, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else if (e.type === "imp") {
      // Curved bat-winged Shadow Imp
      const hop = Math.abs(Math.sin(time * 12 + e.x * 0.1)) * 6;
      const flap = Math.sin(time * 22) * 5;
      ctx.save();
      ctx.translate(0, -6 - hop);
      ctx.fillStyle = hurt ? "#fff" : "#7e22ce";
      [[-1, 1], [1, -1]].forEach(([, side]) => {
        ctx.beginPath();
        ctx.moveTo(side * 6, -2); ctx.quadraticCurveTo(side * 22, -14 + flap, side * 18, 4 + flap * 0.4);
        ctx.quadraticCurveTo(side * 12, 2, side * 6, 4); ctx.closePath(); ctx.fill();
      });
      const ig = ctx.createRadialGradient(-2, -4, 2, 0, -2, 16);
      ig.addColorStop(0, hurt ? "#fff" : "#f0abfc"); ig.addColorStop(1, "#4c1d95");
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.ellipse(0, -2, 11.5, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(-13, -17, -11, -22); ctx.lineTo(-2, -12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, -10); ctx.quadraticCurveTo(13, -17, 11, -22); ctx.lineTo(2, -12); ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(-4.2, -3, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.2, -3, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (e.type === "golem") {
      // Shaded faceted Crystal Golem with glowing core rune
      ctx.save();
      ctx.translate(0, -4);
      const gg = ctx.createLinearGradient(-18, -22, 18, 18);
      gg.addColorStop(0, hurt ? "#fff" : "#9333ea"); gg.addColorStop(0.55, "#4c1d95"); gg.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = gg; ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(18, -10); ctx.lineTo(15, 14);
      ctx.lineTo(0, 18); ctx.lineTo(-15, 14); ctx.lineTo(-18, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hurt ? "#fff" : "#22d3ee";
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(8, 0); ctx.lineTo(0, 10); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c084fc";
      ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(-24, -22); ctx.lineTo(-10, -16); ctx.fill();
      ctx.beginPath(); ctx.moveTo(16, -10); ctx.lineTo(24, -22); ctx.lineTo(10, -16); ctx.fill();
      ctx.restore();
    } else if (e.type === "wisp") {
      const bob = Math.sin(time * 7 + e.y * 0.04) * 5;
      ctx.save();
      ctx.translate(0, -10 + bob);
      const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      wg.addColorStop(0, "#ffffff"); wg.addColorStop(0.35, hurt ? "#fff" : "#fb923c");
      wg.addColorStop(0.75, "rgba(236, 72, 153, 0.55)"); wg.addColorStop(1, "rgba(236, 72, 153, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const sa = time * 5.2 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = "#fef08a";
        ctx.beginPath(); ctx.arc(Math.cos(sa) * 14, Math.sin(sa) * 10, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    if (e.burnTimer > 0) {
      const fl = Math.sin(time * 26 + e.x) * 4;
      ctx.fillStyle = "rgba(249, 115, 22, 0.85)";
      ctx.beginPath(); ctx.moveTo(-9, -8); ctx.quadraticCurveTo(-4, -28 + fl, 0, -14); ctx.quadraticCurveTo(6, -32 - fl, 10, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(0, -12 + fl * 0.4, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    if (e.frozenTimer > 0) {
      ctx.fillStyle = "rgba(125, 211, 252, 0.55)";
      ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2;
      this.roundRectPath(ctx, -18, -26, 36, 40, 8);
      ctx.fill(); ctx.stroke();
    }

    if (e.executable) {
      const pulse = 1 + Math.sin(time * 18) * 0.16;
      ctx.save();
      ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -4, e.r * 1.65 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.translate(0, -54 - Math.abs(Math.sin(time * 12)) * 8);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2.5;
      this.roundRectPath(ctx, -56, -15, 112, 26, 13); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 13px OswaldLocal, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("EXECUTE / FINISH", 0, 3);
      ctx.restore();
    } else if (e.alertFlash > 0) {
      ctx.fillStyle = "#ff3b4e";
      ctx.font = "700 18px OswaldLocal, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("!", 0, -34);
    }

    if (e.hp < e.maxHp && !e.type.startsWith("boss_")) {
      const bw = 30, pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(-bw / 2, -34, bw, 5);
      ctx.fillStyle = e.frozenTimer > 0 ? "#38bdf8" : "#ef4444";
      ctx.fillRect(-bw / 2 + 1, -33, (bw - 2) * pct, 3);
    }
    ctx.restore();
  }

  drawKoCorpses(ctx, corpses) {
    corpses.forEach(c => {
      const alpha = Math.max(0, Math.min(1, c.life / c.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha * 0.72;
      ctx.translate(c.x, c.y + 8);
      ctx.rotate(c.angle + Math.PI * 0.42);
      // Ground slumped shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath(); ctx.ellipse(0, 2, c.r * 1.15, c.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      // Slumped silhouette
      const col = c.type === "wolf" || c.type === "boss_alpha" ? "#374151"
        : c.type === "snake" ? "#15803d"
        : c.type === "ghost" || c.type === "boss_reaper" ? "#10b981"
        : "#1e293b";
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(-4, 0, c.r * 0.9, c.r * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.beginPath(); ctx.arc(c.r * 0.62, -2, c.r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  drawDrone(ctx, d, time) {
    const hover = Math.sin(time * 8) * 3;
    ctx.save();
    ctx.translate(d.x, d.y + hover);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(0, 16 - hover, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    // glowing thruster ring
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#38e1ff";
    ctx.beginPath(); ctx.arc(Math.cos(d.angle) * 3, Math.sin(d.angle) * 3, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawMirrorClone(ctx, clone, time) {
    ctx.save();
    ctx.translate(clone.x, clone.y);
    const pulse = 0.72 + 0.25 * Math.sin(time * 12);
    ctx.globalAlpha = pulse * Math.min(1, clone.life / 1.2);
    // holographic decoy ring
    ctx.strokeStyle = "#a5f3fc";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(0, -4, 24, time * 3, time * 3 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // glowing cyan silhouette of the boy
    ctx.fillStyle = "#38e1ff";
    ctx.shadowColor = "#38e1ff"; ctx.shadowBlur = 14;
    this.roundRectPath(ctx, -11, -8, 22, 20, 8); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(-3, -15, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -15, 2, 0, Math.PI * 2); ctx.fill();
    // countdown timer bar
    const pct = Math.max(0, clone.life / clone.maxLife);
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(-16, -33, 32, 4);
    ctx.fillStyle = "#67e8f9"; ctx.fillRect(-15, -32, 30 * pct, 2);
    ctx.restore();
  }

  drawOrbitBlades(ctx, blades, time) {
    blades.forEach((b, idx) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(time * 14 + idx * 2.1);
      const isFire = idx % 2 === 0;
      const col = isFire ? "#fb923c" : "#38e1ff";
      ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -16); ctx.quadraticCurveTo(8, -4, 4, 8);
      ctx.lineTo(0, 14); ctx.lineTo(-4, 8); ctx.quadraticCurveTo(-8, -4, 0, -16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(2.5, 4); ctx.lineTo(-2.5, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
  }

  drawShockwaves(ctx, waves) {
    if (!waves) return;
    waves.forEach(sw => {
      const p = 1 - sw.life / sw.maxLife;
      const rad = sw.maxRadius * (0.2 + p * 0.8);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = sw.color || "#fde047";
      ctx.lineWidth = Math.max(2, 18 * (1 - p));
      ctx.shadowColor = sw.color || "#fde047";
      ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1, 5 * (1 - p));
      ctx.beginPath(); ctx.arc(sw.x, sw.y, rad * 0.92, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });
  }

  drawPickups(ctx, state, time) {
    state.pickups.forEach(pk => {
      const bob = Math.sin(time * 6 + pk.x) * 3;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      if (pk.kind === "xp") {
        ctx.fillStyle = "#38e1ff";
        ctx.shadowColor = "#38e1ff"; ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0);
        ctx.closePath(); ctx.fill();
      } else if (pk.kind === "coin") {
        ctx.fillStyle = "#f5a623";
        ctx.shadowColor = "#f5a623"; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath(); ctx.arc(-2, -2, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (pk.kind === "heal") {
        ctx.fillStyle = "#22c55e";
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillRect(-2, -5, 4, 10);
        ctx.fillRect(-5, -2, 10, 4);
      } else if (pk.kind === "shield") {
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2; ctx.stroke();
      } else if (pk.kind === "speed") {
        ctx.fillStyle = "#eab308";
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "700 11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("»", 0, 0);
      }
      ctx.restore();
    });
  }

  drawSlashArcs(ctx, arcs) {
    arcs.forEach(a => {
      const p = 1 - a.life / a.maxLife;
      const rad = a.radius * (0.7 + p * 0.36);
      const isFinisher = a.comboStep === 2;
      const startA = isFinisher ? 0 : -a.spread / 2;
      const endA = isFinisher ? Math.PI * 2 : a.spread / 2;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle + (a.comboStep === 1 ? Math.sin(p * 3) * 0.12 : 0));
      ctx.globalAlpha = Math.max(0, 1 - p * 0.92);

      // Outer crimson-amber Blades of Chaos fiery ribbon
      ctx.strokeStyle = a.inferno ? "#dc2626" : a.shock ? "#0ea5e9" : "#ea580c";
      ctx.lineWidth = (isFinisher ? 26 : 20) * (1 - p * 0.45);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, rad, startA, endA);
      ctx.stroke();

      // Mid molten gold ribbon
      ctx.strokeStyle = a.shock ? "#38e1ff" : "#fbbf24";
      ctx.lineWidth = (isFinisher ? 13 : 10) * (1 - p * 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, rad, startA, endA);
      ctx.stroke();

      // Chain-link notches along the whip arc
      const links = isFinisher ? 12 : 7;
      ctx.fillStyle = "#451a03";
      for (let i = 0; i <= links; i++) {
        const la = startA + ((endA - startA) * i) / links;
        ctx.beginPath();
        ctx.arc(Math.cos(la) * (rad - 6), Math.sin(la) * (rad - 6), 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hot white blade core
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, rad + 2, isFinisher ? 0 : -a.spread * 0.4, isFinisher ? Math.PI * 2 : a.spread * 0.4);
      ctx.stroke();
      ctx.restore();
    });
  }

  drawFrostAxes(ctx, axes, time) {
    axes.forEach(ax => {
      ctx.save();
      ctx.translate(ax.x, ax.y);
      ctx.rotate(time * 22);
      // Icy aura ring
      ctx.fillStyle = "rgba(56, 189, 248, 0.34)";
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      // Handle
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-3, -18, 6, 34);
      // Glowing crystalline axe blades
      ctx.fillStyle = "#e0f2fe";
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.quadraticCurveTo(18, -12, 16, 2); ctx.quadraticCurveTo(6, -1, 0, -3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.quadraticCurveTo(-18, -12, -16, 2); ctx.quadraticCurveTo(-6, -1, 0, -3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  }

  drawLightningArcs(ctx, arcs) {
    if (!arcs) return;
    arcs.forEach(a => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, a.life / a.maxLife);
      ctx.strokeStyle = "#38e1ff";
      ctx.lineWidth = 6;
      ctx.shadowColor = "#38e1ff";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      const midX = (a.x1 + a.x2) / 2 + (Math.random() - 0.5) * 26;
      const midY = (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 26;
      ctx.lineTo(midX, midY);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    });
  }

  drawProjectiles(ctx, projectiles, time) {
    projectiles.forEach(pr => {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      if (pr.kind === "chakram") {
        ctx.rotate(time * 18);
        ctx.strokeStyle = "#38e1ff";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#e0f2fe";
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(15, 0); ctx.lineTo(8, 2); ctx.fill();
        }
      } else if (pr.kind === "missile") {
        // Telegraphed enemy missile with glowing warhead & warning flare
        ctx.rotate(Math.atan2(pr.vy, pr.vx));
        ctx.fillStyle = "rgba(251, 146, 60, 0.55)";
        ctx.beginPath(); ctx.ellipse(-13, 0, 8 + Math.sin(time * 36) * 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1f2937";
        this.roundRectPath(ctx, -9, -4, 15, 8, 3); ctx.fill();
        ctx.fillStyle = "#ff3b4e";
        ctx.beginPath(); ctx.moveTo(6, -4.5); ctx.lineTo(14, 0); ctx.lineTo(6, 4.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-5, -2, 6, 4);
      } else if (pr.friendly) {
        ctx.rotate(Math.atan2(pr.vy, pr.vx));
        ctx.fillStyle = pr.color || "#38e1ff";
        this.roundRectPath(ctx, -9, -3.5, 18, 7, 3.5); ctx.fill();
        ctx.fillStyle = "#fff";
        this.roundRectPath(ctx, -5, -1.8, 10, 3.6, 2); ctx.fill();
      } else {
        // Enemy bullet / ghost orb (fast layered glow without expensive shadowBlur)
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = pr.color || "#ff3b4e";
        ctx.beginPath(); ctx.arc(0, 0, pr.r * 1.55, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(0, 0, pr.r * 0.45, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  drawDashGhosts(ctx, ghosts) {
    ghosts.forEach(g => {
      const a = Math.max(0, (g.life / g.maxLife) * 0.52);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(g.x, g.y);
      ctx.fillStyle = "#34d399";
      // Articulated hooded boy silhouette afterimage
      ctx.beginPath();
      ctx.moveTo(-11, -7); ctx.quadraticCurveTo(0, -11, 11, -7);
      ctx.bezierCurveTo(13, 0, 12, 7, 10, 11); ctx.quadraticCurveTo(0, 13, -10, 11);
      ctx.bezierCurveTo(-12, 7, -13, 0, -11, -7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -17, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  drawBombs(ctx, bombs, time) {
    bombs.forEach(b => {
      const prog = Math.max(0, Math.min(1, 1 - b.timer / b.fuse));
      // Pulsing red target blast ring
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${0.12 + prog * 0.24})`;
      ctx.beginPath(); ctx.arc(b.tx, b.ty, b.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255, 75, 92, ${0.65 + 0.35 * Math.sin(time * 24)})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(b.tx, b.ty, b.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Growing inner danger ring
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(b.tx, b.ty, Math.max(4, b.radius * prog), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Arching lobbed bomb body
      const bx = b.sx + (b.tx - b.sx) * prog;
      const by = b.sy + (b.ty - b.sy) * prog;
      const arcH = Math.sin(prog * Math.PI) * 115;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath(); ctx.ellipse(bx, by + 4, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(bx, by - arcH);
      ctx.fillStyle = "#111827";
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = prog > 0.72 && Math.floor(time * 20) % 2 === 0 ? "#ffffff" : "#fde047";
      ctx.beginPath(); ctx.arc(3, -3, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  drawParticles(ctx, particles) {
    particles.forEach(pt => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.shape === "ember") {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillRect(-pt.r, -pt.r * 0.55, pt.r * 2, pt.r * 1.1);
      } else if (pt.shape === "shell") {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-3.4, -1.6, 6.8, 3.2);
      } else {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  drawFloatingTexts(ctx, texts) {
    texts.forEach(ft => {
      const lifeRatio = Math.max(0, ft.life / ft.maxLife);
      const pop = ft.life > ft.maxLife - 0.14 ? 1 + ((ft.life - (ft.maxLife - 0.14)) / 0.14) * 0.45 : 1;
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, lifeRatio * 1.35);
      ctx.font = `700 ${ft.size || 15}px OswaldLocal, sans-serif`;
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,0,0,0.88)";
      ctx.lineWidth = ft.size >= 18 ? 4.5 : 3.5;
      if (ft.glow) { ctx.shadowColor = ft.color || "#fde047"; ctx.shadowBlur = 12; }
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color || "#fff";
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    });
  }

  drawOverhangAtmosphere(ctx, state, biome, time) {
    if (state.zone !== "jungle") return;
    // Soft luminous drifting mist
    for (let i = 0; i < 4; i++) {
      const fx = ((time * (16 + i * 5) + i * 240) % (state.worldW + 260)) - 130;
      const fy = 150 + i * 200;
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.beginPath(); ctx.ellipse(fx, fy, 130, 56, 0.08, 0, Math.PI * 2); ctx.fill();
    }
    const fA = (biome && biome.foliageA) || "#166534";
    const fB = (biome && biome.foliageB) || "#4ade80";
    const canopyPts = [
      [0, 60], [0, 320], [0, 610], [0, 880],
      [state.worldW, 90], [state.worldW, 380], [state.worldW, 690], [state.worldW, 920]
    ];
    canopyPts.forEach(([cx, cy], idx) => {
      const sway = Math.sin(time * 1.1 + idx) * 6;
      ctx.fillStyle = fA;
      ctx.beginPath(); ctx.arc(cx + sway, cy, 56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fB;
      ctx.globalAlpha = 0.72;
      ctx.beginPath(); ctx.arc(cx + sway + (cx === 0 ? 18 : -18), cy - 12, 32, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  drawOuterWalls(ctx, state, biome) {
    const W = state.worldW;
    const H = state.worldH;
    ctx.strokeStyle = (biome && biome.wall) || "#3a4f5e";
    ctx.lineWidth = 14;
    this.roundRectPath(ctx, 0, 0, W, H, 22);
    ctx.stroke();

    ctx.strokeStyle = (biome && biome.wallRim) || "rgba(255, 220, 160, 0.45)";
    ctx.lineWidth = 3;
    this.roundRectPath(ctx, 7, 7, W - 14, H - 14, 18);
    ctx.stroke();
  }
}

window.GameRenderer = GameRenderer;
