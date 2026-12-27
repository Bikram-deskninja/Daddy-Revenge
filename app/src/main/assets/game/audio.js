/* ==================== SOOTHING MYSTERIOUS STEALTH SYNTH + PUNCHY SFX ==================== */
/* Zero rain/white-noise ASMR. Warm ambient minor pads, gentle hypnotic pulse, crystalline plucks. */

class StealthAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.padFilter = null;
    this.padGain = null;
    this.muted = false;
    this.started = false;
    this.zone = "compound";
    this.alertLevel = 0;
    this.step = 0;
    this.sequencerId = null;
    this.sfxTimers = [];
    this.btnPitchStep = 0;
  }

  schedule(fn, ms) {
    const id = setTimeout(() => {
      this.sfxTimers = this.sfxTimers.filter(t => t !== id);
      try { fn(); } catch {}
    }, ms);
    this.sfxTimers.push(id);
    return id;
  }

  clearSfxTimers() {
    this.sfxTimers.forEach(id => clearTimeout(id));
    this.sfxTimers = [];
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.74;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.48;
      this.musicGain.connect(this.master);

      this.padFilter = this.ctx.createBiquadFilter();
      this.padFilter.type = "lowpass";
      this.padFilter.frequency.value = 390;
      this.padFilter.Q.value = 1.9;

      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = 0.16;
      this.padFilter.connect(this.padGain);
      this.padGain.connect(this.musicGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started && this.ctx) {
      this.started = true;
      this.startScore();
    }
  }

  setMuted(mute) {
    this.muted = mute;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(mute ? 0 : 0.74, this.ctx.currentTime, 0.05);
    }
  }

  setZone(zone) { this.zone = zone; }

  setAlert(isAlert) {
    this.alertLevel = isAlert ? 1 : 0;
    if (!this.ctx || !this.padFilter || !this.padGain) return;
    const now = this.ctx.currentTime;
    this.padFilter.frequency.setTargetAtTime(isAlert ? 980 : 390, now, 0.45);
    this.padGain.gain.setTargetAtTime(isAlert ? 0.24 : 0.15, now, 0.45);
  }

  startScore() {
    if (this.sequencerId) clearInterval(this.sequencerId);
    const bassCompound = [73.42, 0, 73.42, 0, 87.31, 0, 69.30, 0, 65.41, 0, 73.42, 0, 58.27, 0, 65.41, 0];
    const bassJungle   = [65.41, 0, 0, 65.41, 77.78, 0, 65.41, 0, 58.27, 0, 51.91, 0, 58.27, 0, 65.41, 0];
    const padsCompound = [
      [146.83, 174.61, 220.00], // Dm
      [116.54, 174.61, 233.08], // Bb
      [130.81, 164.81, 196.00], // C
      [110.00, 164.81, 220.00]  // Am
    ];
    const padsJungle = [
      [130.81, 155.56, 196.00], // Cm
      [103.83, 155.56, 207.65], // Ab
      [116.54, 146.83, 174.61], // Bb
      [98.00, 146.83, 196.00]   // Gm
    ];
    const plucksCompound = [587.33, 659.25, 523.25, 440.00, 698.46, 587.33, 523.25, 392.00];
    const plucksJungle   = [523.25, 622.25, 466.16, 392.00, 587.33, 523.25, 415.30, 392.00];

    this.sequencerId = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
      const now = this.ctx.currentTime;
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16) % 4;

      // 1. Gentle hypnotic synth bass pulse
      const freq = this.zone === "jungle" ? bassJungle[s] : bassCompound[s];
      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(this.alertLevel ? 520 : 260, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(this.alertLevel ? 0.22 : 0.16, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(flt); flt.connect(g); g.connect(this.musicGain);
        osc.start(now); osc.stop(now + 0.36);
      }

      // 2. Warm minor-key ambient pad chord
      if (s === 0) {
        const chord = this.zone === "jungle" ? padsJungle[bar] : padsCompound[bar];
        chord.forEach((cf, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(cf, now);
          osc.detune.setValueAtTime((i - 1) * 5, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.28, now + 0.85);
          g.gain.linearRampToValueAtTime(0.2, now + 3.4);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
          osc.connect(g); g.connect(this.padFilter);
          osc.start(now); osc.stop(now + 4.55);
        });
      }

      // 3. Delicate crystalline pluck notes (soothing yet mysterious)
      if (s === 2 || s === 6 || s === 10 || s === 14) {
        const plucks = this.zone === "jungle" ? plucksJungle : plucksCompound;
        const pFreq = plucks[(bar * 2 + (s > 8 ? 1 : 0)) % plucks.length];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(pFreq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
        osc.connect(g); g.connect(this.musicGain);
        osc.start(now); osc.stop(now + 0.65);
      }

      // 4. Soft electronic stealth pulse tick on downbeats
      if (s % 4 === 0 || (this.alertLevel && s % 2 === 0)) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(s === 0 ? 112 : 1680, now);
        o.frequency.exponentialRampToValueAtTime(s === 0 ? 40 : 720, now + (s === 0 ? 0.12 : 0.025));
        g.gain.setValueAtTime(s === 0 ? 0.14 : 0.022, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (s === 0 ? 0.14 : 0.03));
        o.connect(g); g.connect(this.musicGain);
        o.start(now); o.stop(now + 0.16);
      }

      this.step++;
    }, 275);
  }

  playTone(f1, f2, dur, type = "triangle", vol = 0.2) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(this.master);
    o.start(now); o.stop(now + dur + 0.02);
  }

  // Crisp Desk Ninja / Mosquito Midnight style pop-click helper
  playPop(baseFreq = 520, lift = 1.45, dur = 0.055, vol = 0.16) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(baseFreq, now);
    o.frequency.exponentialRampToValueAtTime(baseFreq * lift, now + dur * 0.42);
    o.frequency.exponentialRampToValueAtTime(Math.max(80, baseFreq * 0.72), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(this.master);
    o.start(now); o.stop(now + dur + 0.015);
  }

  playClickTick(freq = 2200, vol = 0.08) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(freq * 0.35, now + 0.018);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    o.connect(g); g.connect(this.master);
    o.start(now); o.stop(now + 0.026);
  }

  playShoot(kind = "pistol") {
    if (kind === "smg") {
      const jit = 0.94 + Math.random() * 0.12;
      this.playTone(740 * jit, 180 * jit, 0.048, "sawtooth", 0.11);
      this.playClickTick(2600 * jit, 0.055);
    } else if (kind === "burst") {
      this.playTone(1120, 240, 0.06, "square", 0.11);
      this.playClickTick(3100, 0.05);
    } else if (kind === "dual") {
      this.playTone(980, 290, 0.068, "sawtooth", 0.11);
      this.playClickTick(2400, 0.04);
    } else if (kind === "shotgun") {
      this.playTone(230, 58, 0.15, "sawtooth", 0.22);
      this.playTone(680, 140, 0.08, "square", 0.11);
    } else if (kind === "chakram") {
      this.playTone(1380, 680, 0.09, "triangle", 0.15);
    } else if (kind === "lightning") {
      this.playTone(1900, 480, 0.085, "sawtooth", 0.12);
    } else {
      this.playPop(560, 1.35, 0.05, 0.13);
      this.playTone(580, 165, 0.072, "triangle", 0.13);
    }
  }
  playHitMarker() {
    this.playClickTick(2450, 0.07);
    this.playTone(1280, 640, 0.028, "triangle", 0.065);
  }
  playEnemyShoot() { this.playTone(280, 95, 0.075, "square", 0.065); }
  playMissileLaunch() {
    this.playTone(460, 1180, 0.22, "sawtooth", 0.13);
    this.playClickTick(1650, 0.08);
  }
  playBombLaunch() {
    this.playTone(520, 240, 0.22, "sine", 0.12);
  }
  playBombExplode() {
    this.playTone(165, 28, 0.36, "sawtooth", 0.3);
    this.playTone(95, 22, 0.42, "triangle", 0.26);
  }
  playDash() {
    this.playPop(340, 2.3, 0.09, 0.16);
    this.playTone(920, 260, 0.11, "triangle", 0.14);
  }
  playNearMiss() {
    this.playTone(1180, 2360, 0.09, "sine", 0.15);
    this.schedule(() => this.playTone(1760, 2640, 0.08, "triangle", 0.12), 45);
  }
  playSlash(isCyber = false) {
    this.playTone(isCyber ? 1680 : 880, 150, isCyber ? 0.2 : 0.13, "sawtooth", isCyber ? 0.2 : 0.15);
    if (isCyber) this.playTone(2550, 980, 0.16, "sine", 0.13);
  }
  playChainSlash(comboStep = 0) {
    const pitch = comboStep === 2 ? 1280 : comboStep === 1 ? 1040 : 880;
    this.playTone(pitch, 110, comboStep === 2 ? 0.28 : 0.16, "sawtooth", comboStep === 2 ? 0.28 : 0.2);
    this.playTone(180, 38, comboStep === 2 ? 0.28 : 0.14, "triangle", 0.26);
    this.playClickTick(comboStep === 2 ? 3200 : 2100, 0.08);
    if (comboStep === 2) {
      this.schedule(() => this.playTone(140, 28, 0.34, "sawtooth", 0.28), 35);
    }
  }
  playRageActivate() {
    this.playTone(92, 32, 0.85, "sawtooth", 0.35);
    [220, 277, 330, 440, 660].forEach((f, i) => this.schedule(() => this.playTone(f, f * 1.12, 0.35, "sawtooth", 0.14), i * 50));
  }
  playExecution() {
    this.playTone(180, 26, 0.72, "sawtooth", 0.38);
    this.schedule(() => this.playTone(960, 140, 0.25, "square", 0.22), 60);
    this.schedule(() => this.playTone(120, 24, 0.65, "triangle", 0.34), 160);
  }
  playAxeThrow() {
    this.playTone(1150, 420, 0.14, "triangle", 0.16);
    this.playTone(2100, 920, 0.12, "sine", 0.09);
  }
  playParry() {
    this.playTone(1650, 2900, 0.12, "sine", 0.2);
    this.playTone(980, 1960, 0.1, "triangle", 0.16);
  }
  playLightning() { this.playTone(2100, 320, 0.14, "sawtooth", 0.15); this.playTone(1240, 2600, 0.09, "square", 0.07); }
  playExplosion() { this.playTone(145, 32, 0.26, "sawtooth", 0.22); }
  playRicochet() { this.playTone(1700, 2650, 0.085, "sine", 0.12); }
  playBackstab() { this.playTone(240, 60, 0.2, "sawtooth", 0.26); this.playTone(1180, 560, 0.15, "triangle", 0.18); }
  playEnemyKO() {
    this.playPop(380, 2.0, 0.095, 0.2);
    this.schedule(() => this.playTone(1240, 1860, 0.08, "sine", 0.11), 28);
  }
  playBossSpawn() {
    this.playTone(95, 28, 0.85, "sawtooth", 0.34);
    this.schedule(() => this.playTone(140, 36, 0.6, "triangle", 0.24), 120);
  }
  playOverdrive() {
    [330, 440, 554.37, 659.25, 880].forEach((f, i) => this.schedule(() => this.playTone(f, f * 1.08, 0.18, "sawtooth", 0.12), i * 45));
  }
  playGem(combo = 0) {
    const boost = Math.min(1.8, 1 + combo * 0.06);
    this.playPop(780 * boost, 1.55, 0.065, 0.13);
    this.playTone(1240 * boost, 1680 * boost, 0.085, "sine", 0.09);
  }
  playCoin() {
    this.playTone(1320, 1760, 0.075, "triangle", 0.13);
    this.schedule(() => this.playTone(1760, 2349, 0.1, "sine", 0.12), 48);
  }
  playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.schedule(() => {
      this.playTone(f, f * 1.04, 0.24, "triangle", 0.16);
      this.playTone(f * 2, f * 2, 0.12, "sine", 0.07);
    }, i * 58));
  }
  playVictoryFanfare() {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.schedule(() => this.playTone(f, f, 0.34, "triangle", 0.18), i * 85));
  }
  playGpsFoundSwell() {
    // Emotional warm rising chord swell for Level 5 GPS Coordinates Found!
    const chord = [261.63, 329.63, 392.00, 493.88, 587.33, 783.99];
    chord.forEach((f, i) => {
      this.schedule(() => {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = i < 3 ? "triangle" : "sine";
        o.frequency.setValueAtTime(f * 0.98, now);
        o.frequency.exponentialRampToValueAtTime(f, now + 0.25);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(i < 3 ? 0.14 : 0.11, now + 0.28);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
        o.connect(g); g.connect(this.master);
        o.start(now); o.stop(now + 1.95);
      }, i * 110);
    });
    // Sparkly confirmation pings
    [1046.5, 1318.5, 1568.0, 2093.0].forEach((f, i) =>
      this.schedule(() => this.playTone(f, f * 1.02, 0.22, "sine", 0.11), 620 + i * 95)
    );
  }
  playFreeze() { this.playTone(1950, 420, 0.32, "sine", 0.19); this.playTone(2500, 1020, 0.26, "triangle", 0.11); }
  playAlert() { this.playTone(680, 980, 0.1, "sawtooth", 0.12); }
  playHurt() { this.playTone(175, 50, 0.2, "sawtooth", 0.22); }
  playButton() {
    this.btnPitchStep = (this.btnPitchStep + 1) % 3;
    const base = 520 + this.btnPitchStep * 48;
    this.playPop(base, 1.52, 0.055, 0.16);
    this.playClickTick(2350 + this.btnPitchStep * 220, 0.065);
  }
  playCardPick() {
    this.playPop(620, 1.65, 0.075, 0.19);
    this.schedule(() => this.playTone(1240, 1760, 0.09, "sine", 0.12), 38);
  }
  playStartNext() {
    this.playPop(480, 1.95, 0.09, 0.22);
    this.schedule(() => this.playTone(987.77, 1318.5, 0.14, "triangle", 0.14), 52);
  }
  playJoyTap() {
    this.playPop(390, 1.45, 0.038, 0.09);
  }
  playLaptopSmash() {
    for (let i = 0; i < 6; i++) this.schedule(() => this.playTone(900 + Math.random() * 900, 180, 0.06, "square", 0.13), i * 38);
    this.schedule(() => { this.playTone(150, 28, 0.55, "sawtooth", 0.34); this.playTone(420, 60, 0.45, "square", 0.2); }, 180);
  }
  playBark() {
    this.playTone(490, 720, 0.09, "sawtooth", 0.18);
    this.schedule(() => this.playTone(550, 810, 0.11, "sawtooth", 0.2), 140);
  }
}

window.soundEngine = new StealthAudioEngine();
