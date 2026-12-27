/* ==================== 10 UNIQUE DISNEY/PIXAR-STYLE BIOMES ==================== */
/* Vibrant, sunlit, warmly lit palettes & rich procedural floor textures + props for every single floor/mission. */

window.BIOME_DEFS = {
  grand_lobby: {
    backdrop: "#19303b", floorA: "#efe7d6", floorB: "#e2d5bd", grout: "rgba(180,145,95,0.28)",
    carpet: "#0f766e", trim: "#f59e0b", wall: "#d6b888", wallRim: "#fef3c7",
    ambient: "rgba(255,220,140,0.16)", style: "marble", propTint: "#f59e0b"
  },
  sunset_library: {
    backdrop: "#361e12", floorA: "#c98b4e", floorB: "#b57438", grout: "rgba(92,50,18,0.28)",
    carpet: "#047857", trim: "#fbbf24", wall: "#8c4a22", wallRim: "#fde68a",
    ambient: "rgba(255,175,90,0.2)", style: "wood", propTint: "#fbbf24"
  },
  neon_arcade: {
    backdrop: "#0f1538", floorA: "#1e295a", floorB: "#281b52", grout: "rgba(232,121,249,0.34)",
    carpet: "#ec4899", trim: "#38bdf8", wall: "#312e81", wallRim: "#f472b6",
    ambient: "rgba(192,132,252,0.18)", style: "checker", propTint: "#38bdf8"
  },
  conservatory: {
    backdrop: "#0f3d3e", floorA: "#d8f3ec", floorB: "#b8e6da", grout: "rgba(20,130,115,0.25)",
    carpet: "#0891b2", trim: "#e879f9", wall: "#14b8a6", wallRim: "#ccfbf1",
    ambient: "rgba(255,250,210,0.22)", style: "glass", propTint: "#ec4899"
  },
  golden_penthouse: {
    backdrop: "#191538", floorA: "#2a2356", floorB: "#362c6e", grout: "rgba(245,180,60,0.34)",
    carpet: "#991b1b", trim: "#fbbf24", wall: "#d97706", wallRim: "#fef08a",
    ambient: "rgba(250,204,21,0.16)", style: "marble", propTint: "#38e1ff"
  },
  emerald_glade: {
    backdrop: "#0f3825", floorA: "#4ade80", floorB: "#22c55e", trail: "#a3e635", trailEdge: "#15803d",
    trim: "#fde047", wall: "#16a34a", wallRim: "#bbf7d0", ambient: "rgba(253,224,71,0.16)",
    style: "jungle", puddle: "#38bdf8", foliageA: "#166534", foliageB: "#4ade80"
  },
  autumn_canyon: {
    backdrop: "#4a1f12", floorA: "#e07a5f", floorB: "#c85a3a", trail: "#f4a261", trailEdge: "#9a3412",
    trim: "#fef08a", wall: "#b45309", wallRim: "#fed7aa", ambient: "rgba(251,146,60,0.2)",
    style: "jungle", puddle: "#2dd4bf", foliageA: "#9a3412", foliageB: "#f59e0b"
  },
  crystal_cavern: {
    backdrop: "#231245", floorA: "#6d4aa3", floorB: "#54358a", trail: "#818cf8", trailEdge: "#38bdf8",
    trim: "#67e8f9", wall: "#7c3aed", wallRim: "#a5f3fc", ambient: "rgba(103,232,249,0.18)",
    style: "crystal", puddle: "#22d3ee", foliageA: "#4c1d95", foliageB: "#a855f7"
  },
  bio_marsh: {
    backdrop: "#082936", floorA: "#0e7490", floorB: "#155e75", trail: "#2dd4bf", trailEdge: "#4c1d95",
    trim: "#c084fc", wall: "#0891b2", wallRim: "#5eead4", ambient: "rgba(192,132,252,0.2)",
    style: "jungle", puddle: "#c084fc", foliageA: "#115e59", foliageB: "#a855f7"
  },
  dawn_sanctuary: {
    backdrop: "#4a2538", floorA: "#fde68a", floorB: "#fbcfe8", trail: "#fed7aa", trailEdge: "#f472b6",
    trim: "#f59e0b", wall: "#f472b6", wallRim: "#fef9c3", ambient: "rgba(255,215,150,0.26)",
    style: "sanctuary", puddle: "#7dd3fc", foliageA: "#be185d", foliageB: "#fbbf24"
  }
};

window.buildBiomePattern = function (ctx, biomeKey) {
  const b = window.BIOME_DEFS[biomeKey] || window.BIOME_DEFS.grand_lobby;
  const c = document.createElement("canvas");
  c.width = 160; c.height = 160;
  const g = c.getContext("2d");

  if (b.style === "marble" || b.style === "glass") {
    g.fillStyle = b.floorA; g.fillRect(0, 0, 160, 160);
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 2; col++) {
        g.fillStyle = (r + col) % 2 === 0 ? b.floorA : b.floorB;
        g.fillRect(col * 80 + 1, r * 80 + 1, 78, 78);
        g.strokeStyle = b.grout; g.lineWidth = 2;
        g.strokeRect(col * 80 + 1, r * 80 + 1, 78, 78);
        // subtle diagonal shine
        g.strokeStyle = "rgba(255,255,255,0.22)";
        g.lineWidth = 6;
        g.beginPath(); g.moveTo(col * 80 + 12, r * 80 + 68); g.lineTo(col * 80 + 68, r * 80 + 12); g.stroke();
      }
    }
  } else if (b.style === "checker") {
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = (r + col) % 2 === 0 ? b.floorA : b.floorB;
        g.fillRect(col * 40, r * 40, 40, 40);
        g.strokeStyle = b.grout; g.lineWidth = 1.2;
        g.strokeRect(col * 40 + 0.5, r * 40 + 0.5, 39, 39);
      }
    }
  } else if (b.style === "wood") {
    g.fillStyle = b.floorA; g.fillRect(0, 0, 160, 160);
    for (let r = 0; r < 4; r++) {
      const y = r * 40;
      const off = (r % 2) * 40;
      for (let col = -1; col < 3; col++) {
        const x = col * 80 + off;
        g.fillStyle = (r + col) % 2 === 0 ? b.floorA : b.floorB;
        g.fillRect(x + 1, y + 1, 78, 38);
        g.strokeStyle = "rgba(255,240,200,0.16)";
        g.beginPath(); g.moveTo(x + 4, y + 12); g.quadraticCurveTo(x + 40, y + 16, x + 76, y + 10); g.stroke();
        g.strokeStyle = b.grout; g.lineWidth = 1.5;
        g.strokeRect(x + 1, y + 1, 78, 38);
      }
    }
  } else if (b.style === "crystal" || b.style === "sanctuary") {
    const grad = g.createLinearGradient(0, 0, 160, 160);
    grad.addColorStop(0, b.floorA); grad.addColorStop(1, b.floorB);
    g.fillStyle = grad; g.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 6; i++) {
      const cx = (i * 53 + 20) % 150;
      const cy = (i * 71 + 18) % 150;
      g.fillStyle = b.style === "crystal" ? "rgba(165,243,252,0.22)" : "rgba(255,255,255,0.28)";
      g.beginPath();
      g.moveTo(cx, cy - 16); g.lineTo(cx + 12, cy); g.lineTo(cx, cy + 16); g.lineTo(cx - 12, cy);
      g.closePath(); g.fill();
    }
  } else {
    g.fillStyle = b.floorA; g.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 8; i++) {
      const x = (i * 47 + 12) % 150;
      const y = (i * 63 + 16) % 150;
      g.fillStyle = i % 2 === 0 ? b.floorB : "rgba(255,255,255,0.12)";
      g.beginPath(); g.ellipse(x, y, 28, 20, i * 0.4, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 14; i++) {
      const px = (i * 37) % 154 + 3;
      const py = (i * 89) % 154 + 3;
      g.fillStyle = b.trim; g.globalAlpha = 0.25;
      g.beginPath(); g.arc(px, py, 3, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
  }
  return ctx.createPattern(c, "repeat");
};

window.drawBiomeExtras = function (ctx, state, b, time) {
  const W = state.worldW, H = state.worldH;
  const k = state.cfg.biome;

  // Floor 1 Grand Lobby: shimmering golden chandelier glow pools
  if (k === "grand_lobby") {
    [[W * 0.5, 250], [W * 0.5, 650]].forEach(([x, y]) => {
      const lg = ctx.createRadialGradient(x, y, 10, x, y, 150);
      lg.addColorStop(0, "rgba(254, 243, 199, 0.36)"); lg.addColorStop(1, "rgba(254, 243, 199, 0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, 150, 0, Math.PI * 2); ctx.fill();
    });
  } else if (k === "neon_arcade") {
    // Glowing cobalt/magenta wall neon strips
    const pulse = 0.65 + 0.35 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(244, 114, 182, ${pulse})`; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(16, 120); ctx.lineTo(16, H - 120); ctx.stroke();
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.beginPath(); ctx.moveTo(W - 16, 120); ctx.lineTo(W - 16, H - 120); ctx.stroke();
  } else if (k === "conservatory") {
    // Sunlit glasshouse turquoise fountain pool in upper-left/right
    [[140, 260], [W - 140, 620]].forEach(([x, y]) => {
      ctx.fillStyle = "rgba(6, 182, 212, 0.45)";
      ctx.beginPath(); ctx.arc(x, y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#f9a8d4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2); ctx.stroke();
    });
  } else if (k === "golden_penthouse") {
    // Red velvet side drapes accent
    ctx.fillStyle = "rgba(153, 27, 27, 0.55)";
    ctx.fillRect(0, 120, 26, 200); ctx.fillRect(W - 26, 120, 26, 200);
    ctx.fillRect(0, 560, 26, 200); ctx.fillRect(W - 26, 560, 26, 200);
  } else if (k === "autumn_canyon") {
    // Drifting amber autumn leaves
    for (let i = 0; i < 12; i++) {
      const lx = ((i * 83 + time * 18) % W);
      const ly = ((i * 117 + Math.sin(time * 2 + i) * 30) % H);
      ctx.fillStyle = i % 2 === 0 ? "#fb923c" : "#fde047";
      ctx.beginPath(); ctx.ellipse(lx, ly, 6, 3.2, time + i, 0, Math.PI * 2); ctx.fill();
    }
  } else if (k === "bio_marsh") {
    // Floating bright glowing lanterns
    for (let i = 0; i < 8; i++) {
      const lx = 70 + ((i * 97) % (W - 140)) + Math.sin(time * 1.4 + i) * 14;
      const ly = 110 + ((i * 131) % (H - 220)) + Math.cos(time * 1.1 + i) * 10;
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
      lg.addColorStop(0, "rgba(250, 204, 21, 0.7)"); lg.addColorStop(1, "rgba(192, 132, 252, 0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (k === "dawn_sanctuary" && state.puppy) {
    // Blooming glowing lotus petals surrounding the puppy!
    const px = state.puppy.x, py = state.puppy.y;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + time * 0.35;
      ctx.save();
      ctx.translate(px + Math.cos(a) * 62, py + Math.sin(a) * 62);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? "#f9a8d4" : "#fef08a";
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
};
