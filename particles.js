/**
 * Unified Pure-Particle 3D Hologram Engine (5 Scenes)
 * Every foreground object shares the EXACT luminous starlight aesthetic of Part 1 (Trái Tim),
 * floating inside the persistent 5,200-star Part 4 Cosmic Halo background:
 * - Part 1 (heart)  : Full, plump 3D rotating Heart
 * - Part 2 (cake)   : Clean 3-tier Holographic 3D Birthday Cake + 5 glowing candles
 * - Part 3 (text)   : Crisp Holographic "HAPPY BIRTHDAY" + Name (NO heart)
 * - Part 4 (card)   : Frameless floating wishes inside the 5,200-star halo
 * - Part 5 (bouquet): Sculpted 5-Rose 3D Holographic Particle Bouquet (NO text)
 */
class ParticleUniverse {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = 0;
    this.height = 0;

    this.scene = "heart"; // 'heart' | 'cake' | 'text' | 'card' | 'bouquet'
    this.themeName = "cyan";
    this.recipientName = "Bạn";
    this.candlesLit = true;

    // 5,200 persistent Part 4 Cosmic Halo background stars across ALL scenes
    this.bgHaloCount = 5200;
    this.bgHalo = [];

    // 6,400 foreground 3D hologram particles that morph smoothly across scenes
    this.particleCount = 6400;
    this.particles = [];
    this.fireworks = [];
    this.smokeParticles = [];
    this.floatingPetals = [];

    this.time = 0;
    this.lastTimestamp = 0;
    this.heartbeatPulse = 1;

    this.pointer = { x: 0, y: 0, active: false, down: false, dragRotY: 0, targetDragRotY: 0 };

    this.themes = {
      cyan: {
        core: "#ffffff",
        primary: "#9beeff",
        secondary: "#38b2ff",
        mist: "#968aff"
      },
      rose: {
        core: "#ffffff",
        primary: "#ffb8d5",
        secondary: "#ff4f93",
        mist: "#d99bff"
      },
      gold: {
        core: "#ffffff",
        primary: "#ffe8a3",
        secondary: "#ffa229",
        mist: "#ffd470"
      },
      violet: {
        core: "#ffffff",
        primary: "#e2ccff",
        secondary: "#9466ff",
        mist: "#7cd8ff"
      }
    };

    this.heartArcTable = this.buildHeartArcTable(1000);
    this.dots = {};
    this.sprites = {};
    this.buildSprites();
    this.resize();
    this.initBgHalo();
    this.initParticles();
    this.initHeartVortex();
    this.assignTargets("heart");

    window.addEventListener("resize", () => this.resize());
  }

  buildHeartArcTable(steps = 1000) {
    const pts = [];
    let totalLen = 0;
    let prevX = 0;
    let prevY = 0;

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      if (i > 0) totalLen += Math.hypot(x - prevX, y - prevY);
      pts.push({ x, y, len: totalLen });
      prevX = x;
      prevY = y;
    }

    const uniform = [];
    const sampleCount = 900;
    let ptr = 0;
    for (let s = 0; s < sampleCount; s++) {
      const targetLen = (s / sampleCount) * totalLen;
      while (ptr < pts.length - 2 && pts[ptr + 1].len < targetLen) ptr++;
      const p0 = pts[ptr];
      const p1 = pts[ptr + 1];
      const seg = Math.max(1e-6, p1.len - p0.len);
      const alpha = (targetLen - p0.len) / seg;
      uniform.push({
        x: p0.x + (p1.x - p0.x) * alpha,
        y: p0.y + (p1.y - p0.y) * alpha
      });
    }
    return uniform;
  }

  makeRoundDotSprite(colorHex, size = 16) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gctx = c.getContext("2d");
    const half = size / 2;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, colorHex);
    grad.addColorStop(0.45, this.hexToRgba(colorHex, 0.92));
    grad.addColorStop(0.76, this.hexToRgba(colorHex, 0.24));
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
    return c;
  }

  makeCrispStarSprite(coreColor, haloColor, size = 32) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gctx = c.getContext("2d");
    const half = size / 2;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, coreColor);
    grad.addColorStop(0.22, coreColor);
    grad.addColorStop(0.42, haloColor);
    grad.addColorStop(0.72, this.withAlpha(haloColor, 0.08));
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
    return c;
  }

  withAlpha(rgbaOrHex, alpha) {
    if (rgbaOrHex.startsWith("#")) return this.hexToRgba(rgbaOrHex, alpha);
    const parts = rgbaOrHex.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return rgbaOrHex;
    return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`;
  }

  hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  buildSprites() {
    const t = this.themes[this.themeName];
    this.dots.core = this.makeRoundDotSprite("#ffffff");
    this.dots.primary = this.makeRoundDotSprite(t.primary);
    this.dots.secondary = this.makeRoundDotSprite(t.secondary);
    this.dots.mist = this.makeRoundDotSprite(t.mist);
    this.dots.gold = this.makeRoundDotSprite("#ffe694");
    this.dots.flame = this.makeRoundDotSprite("#ffbe55");
    this.dots.roseDeep = this.makeRoundDotSprite("#ff3b7f");
    this.dots.roseMid = this.makeRoundDotSprite("#ff85b3");
    this.dots.roseRim = this.makeRoundDotSprite("#ffe0ee");
    this.dots.leaf = this.makeRoundDotSprite("#6ee7b7");

    this.sprites.core = this.makeCrispStarSprite("rgba(255,255,255,1)", this.hexToRgba(t.primary, 0.48));
    this.sprites.primary = this.makeCrispStarSprite("rgba(240,252,255,0.96)", this.hexToRgba(t.primary, 0.44));
    this.sprites.secondary = this.makeCrispStarSprite(this.hexToRgba(t.primary, 0.92), this.hexToRgba(t.secondary, 0.42));
    this.sprites.mist = this.makeCrispStarSprite(this.hexToRgba(t.mist, 0.48), this.hexToRgba(t.mist, 0.14));
    this.sprites.flame = this.makeCrispStarSprite("rgba(255,252,225,1)", "rgba(255,156,32,0.72)");
    this.sprites.gold = this.makeCrispStarSprite("rgba(255,250,225,1)", "rgba(255,204,77,0.52)");
    this.sprites.roseDeep = this.makeCrispStarSprite("rgba(255,190,215,1)", "rgba(255,59,127,0.48)");
    this.sprites.roseMid = this.makeCrispStarSprite("rgba(255,230,242,1)", "rgba(255,133,179,0.46)");
    this.sprites.roseRim = this.makeCrispStarSprite("rgba(255,255,255,1)", "rgba(255,200,225,0.46)");
    this.sprites.leaf = this.makeCrispStarSprite("rgba(220,255,240,1)", "rgba(110,231,183,0.40)");
  }

  setTheme(themeName) {
    if (!this.themes[themeName]) return;
    this.themeName = themeName;
    this.buildSprites();
  }

  setRecipientName(name) {
    this.recipientName = (name || "Bạn").trim() || "Bạn";
    if (this.scene === "cake") {
      this.assignTargets("cake");
    }
  }

  resize() {
    this.width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 390);
    this.height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 844);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.width < 640 ? 1.35 : 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Persistent Part 4 Cosmic Star Halo (5,200 stars: rx = 290-500, ry = 190-345, ~25% gold, ~30% mist)
   */
  initBgHalo() {
    this.bgHalo = [];
    for (let i = 0; i < this.bgHaloCount; i++) {
      const isGold = Math.random() < 0.25;
      const isMist = Math.random() < 0.30;
      let spriteKey = "primary";
      if (isGold) spriteKey = "gold";
      else if (isMist) spriteKey = "mist";
      else if (Math.random() < 0.35) spriteKey = "core";
      else if (Math.random() < 0.45) spriteKey = "secondary";

      this.bgHalo.push({
        angle: Math.random() * Math.PI * 2,
        rx: 290 + Math.random() * 210,
        ry: 190 + Math.random() * 155,
        z: (Math.random() - 0.5) * 260,
        orbitSpeed: (0.012 + Math.random() * 0.022) * (i % 2 === 0 ? 1 : -0.6),
        size: 0.78 + Math.random() * 0.95,
        alpha: isMist ? 0.24 + Math.random() * 0.26 : 0.42 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.5 + Math.random() * 2.8,
        isMist,
        hasGlow: Math.random() < 0.09,
        spriteKey
      });
    }
  }

  initParticles() {
    this.particles = [];
    for (let i = 0; i < this.particleCount; i++) {
      const roleRand = Math.random();
      let spriteKey = "primary";
      if (roleRand < 0.28) spriteKey = "core";
      else if (roleRand < 0.68) spriteKey = "primary";
      else if (roleRand < 0.92) spriteKey = "secondary";
      else spriteKey = "mist";

      const hasGlow = roleRand < 0.14;
      const baseSize = hasGlow
        ? 1.45 + Math.random() * 0.75
        : 1.0 + Math.random() * 0.95;

      this.particles.push({
        x: (Math.random() - 0.5) * 420,
        y: (Math.random() - 0.5) * 420,
        z: (Math.random() - 0.5) * 200,
        tx: 0,
        ty: 0,
        tz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: baseSize,
        alpha: 0.62 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.8 + Math.random() * 3.0,
        spriteKey,
        activeSprite: spriteKey,
        hasGlow,
        sizeScale: 1,
        isMist: false,
        isFlame: false,
        isStaticText: false
      });
    }
  }

  getUnitScale() {
    const minDim = Math.min(this.width, this.height);
    return Math.max(0.55, Math.min(1.25, minDim / 740));
  }

  sampleUniformHeartBoundary() {
    return this.heartArcTable[Math.floor(Math.random() * this.heartArcTable.length)];
  }

  /**
   * PART 1: Full, Plump, Crystal-Clear 3D Rotating Heart (above bottom vortex pool)
   */
  generateHeartTargets() {
    const u = this.getUnitScale();
    const scaleX = 11.4 * u;
    const scaleY = 11.8 * u;
    const maxDepth = 96 * u;
    const targets = [];

    for (let i = 0; i < this.particleCount; i++) {
      const ratio = i / this.particleCount;
      const pt = this.sampleUniformHeartBoundary();
      const isLeftMist = ratio > 0.87;

      let rFactor;
      let z;

      if (isLeftMist) {
        rFactor = 0.88 + Math.random() * 0.26;
        z = (Math.random() - 0.5) * 76 * u;
      } else if (ratio < 0.60) {
        rFactor = 0.48 + Math.pow(Math.random(), 0.45) * 0.52;
        const dome = Math.sqrt(Math.max(0.02, 1.0 - rFactor * rFactor));
        const sideSign = i % 2 === 0 ? 1 : -1;
        z = sideSign * dome * maxDepth * (0.86 + Math.random() * 0.14);
      } else {
        rFactor = Math.sqrt(Math.random()) * 0.92;
        const dome = Math.sqrt(Math.max(0.04, 1.0 - rFactor * rFactor));
        z = (Math.random() * 2 - 1) * dome * maxDepth * 0.9;
      }

      let x = pt.x * rFactor * scaleX;
      let y = pt.y * rFactor * scaleY - 30 * u;

      if (isLeftMist) {
        const drift = Math.pow(Math.random(), 1.2);
        x = -Math.abs(x) * (0.68 + drift * 0.25) - drift * 38 * u;
        y += drift * 28 * u;
      }

      const isRim = !isLeftMist && rFactor > 0.92;
      targets.push({
        tx: x,
        ty: y,
        tz: z,
        isMist: isLeftMist,
        isFlame: false,
        sizeScale: isLeftMist ? 1.12 : isRim ? 1.08 : 0.96,
        customSprite: isLeftMist ? "mist" : isRim && Math.random() < 0.5 ? "core" : null
      });
    }
    return targets;
  }

  initHeartVortex() {
    this.heartSurgeClock = 0.2;
    this.heartCycleLen = 9.0;

    this.vortexPool = [];
    for (let i = 0; i < 420; i++) {
      const rNorm = Math.pow(Math.random(), 0.72);
      const r = 16 + rNorm * 116;
      const roll = Math.random();
      this.vortexPool.push({
        r,
        rNorm,
        angle: Math.random() * Math.PI * 2,
        speed: 2.1 + (1 - rNorm) * 2.9 + Math.random() * 0.6,
        yJitter: (Math.random() - 0.5) * 14,
        size: 1.0 + Math.random() * 1.75,
        phase: Math.random() * Math.PI * 2,
        spriteKey: roll < 0.28 ? "core" : roll < 0.76 ? "primary" : "secondary"
      });
    }

    this.heartStreaks = [];
    for (let i = 0; i < 95; i++) {
      this.heartStreaks.push({
        angle: Math.random() * Math.PI * 2,
        angSpeed: 2.8 + Math.random() * 2.8,
        phase: Math.random(),
        maxH: 0.42 + Math.random() * 0.58,
        rScale: 0.78 + Math.random() * 0.42,
        size: 1.2 + Math.random() * 1.4,
        ambient: i < 16,
        spriteKey: i % 3 === 0 ? "core" : "primary",
        trail: []
      });
    }
  }

  triggerHeartSurge() {
    this.heartSurgeClock = 1.25;
    for (let i = 0; i < this.heartStreaks.length; i++) {
      this.heartStreaks[i].trail.length = 0;
    }
  }

  getHeartSurgeAmount() {
    const c = this.heartSurgeClock % this.heartCycleLen;
    if (c < 1.2 || c > 6.2) return 0;
    const t = (c - 1.2) / 5.0;
    return Math.pow(Math.sin(t * Math.PI), 1.3);
  }

  drawHeartVortex(dt, u, rotY, surge) {
    const ctx = this.ctx;
    const theme = this.themes[this.themeName];
    const poolYWorld = 205 * u;
    const centerProj = this.project(0, poolYWorld, 0, 0);
    const ps = centerProj.scale;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Glowing elliptical cyan vortex pool & spinning plasma arcs
    ctx.save();
    ctx.translate(centerProj.sx, centerProj.sy);
    ctx.scale(1, 0.24);

    const outerR = (146 + surge * 22) * u * ps;
    const poolGrad = ctx.createRadialGradient(0, 0, 6 * u * ps, 0, 0, outerR);
    poolGrad.addColorStop(0, this.hexToRgba(theme.core, 0.52 + surge * 0.22));
    poolGrad.addColorStop(0.32, this.hexToRgba(theme.primary, 0.42 + surge * 0.18));
    poolGrad.addColorStop(0.66, this.hexToRgba(theme.secondary, 0.22 + surge * 0.12));
    poolGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    for (let ring = 0; ring < 7; ring++) {
      const rArc = (34 + ring * 13.5) * u * ps;
      const dir = ring % 2 === 0 ? 1 : -1;
      const a0 = this.time * dir * (1.8 + ring * 0.35) + ring * 1.1;
      const span = 1.6 + (ring % 3) * 0.7;
      ctx.strokeStyle = this.hexToRgba(ring < 3 ? theme.core : theme.primary, 0.34 + surge * 0.24);
      ctx.lineWidth = (2.4 - ring * 0.18) * ps;
      ctx.beginPath();
      ctx.arc(0, 0, rArc, a0, a0 + span);
      ctx.stroke();

      ctx.strokeStyle = this.hexToRgba(theme.secondary, 0.24 + surge * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, rArc + 3 * ps, a0 + Math.PI, a0 + Math.PI + span * 0.78);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Orbiting glowing particles inside the bottom vortex ring
    for (let i = 0; i < this.vortexPool.length; i++) {
      const vp = this.vortexPool[i];
      const ang = vp.angle + this.time * vp.speed * (1 + surge * 0.45);
      const lift = surge * (1 - vp.rNorm) * 24 * u;
      const vx = Math.cos(ang) * vp.r * u;
      const vz = Math.sin(ang) * vp.r * u;
      const vy = poolYWorld + vp.yJitter * u - lift;
      const proj = this.project(vx, vy, vz, rotY * 0.25);

      const tw = 0.65 + 0.35 * Math.sin(this.time * 4 + vp.phase);
      ctx.globalAlpha = Math.min(1, (0.55 + surge * 0.35) * tw);

      const glowR = vp.size * 1.45 * proj.scale;
      const sprite = this.sprites[vp.spriteKey] || this.sprites.primary;
      ctx.drawImage(sprite, proj.sx - glowR, proj.sy - glowR, glowR * 2, glowR * 2);

      const dotR = Math.max(0.9, vp.size * 1.1 * proj.scale);
      const dotImg = this.dots[vp.spriteKey] || this.dots.primary;
      ctx.drawImage(dotImg, proj.sx - dotR, proj.sy - dotR, dotR * 2, dotR * 2);
    }

    // 3. Sweeping upward vortex comet ribbons curling around the heart
    const c = this.heartSurgeClock % this.heartCycleLen;
    const surgePhase = c >= 1.2 && c <= 6.2 ? (c - 1.2) / 5.0 : -1;

    for (let i = 0; i < this.heartStreaks.length; i++) {
      const st = this.heartStreaks[i];
      let h = 0;
      let visAlpha = 0;

      if (surgePhase >= 0) {
        const localT = (surgePhase + st.phase * 0.45) % 1.0;
        const arc = Math.sin(localT * Math.PI);
        h = Math.pow(arc, 0.85) * st.maxH;
        visAlpha = surge * Math.min(1, arc * 1.45);
      } else if (st.ambient) {
        const ambT = (this.time * 0.42 + st.phase) % 1.0;
        h = ambT * 0.28;
        visAlpha = Math.sin(ambT * Math.PI) * 0.55;
      }

      if (visAlpha <= 0.03 || h <= 0.015) {
        st.trail.length = 0;
        continue;
      }

      const ang = st.angle + this.time * st.angSpeed + h * 7.2;
      const heartRadius = (46 + 126 * Math.sin(Math.min(1, h * 1.15) * Math.PI * 0.82)) * st.rScale * u;
      const sx = Math.cos(ang) * heartRadius;
      const sz = Math.sin(ang) * heartRadius * 0.72;
      const sy = (205 - h * 355) * u;

      const proj = this.project(sx, sy, sz, rotY * 0.45);
      st.trail.push({ x: proj.sx, y: proj.sy });
      if (st.trail.length > 12) st.trail.shift();

      if (st.trail.length > 1) {
        for (let k = 1; k < st.trail.length; k++) {
          const frac = k / st.trail.length;
          ctx.beginPath();
          ctx.moveTo(st.trail[k - 1].x, st.trail[k - 1].y);
          ctx.lineTo(st.trail[k].x, st.trail[k].y);
          ctx.strokeStyle = this.hexToRgba(k > st.trail.length - 4 ? theme.core : theme.primary, visAlpha * frac * 0.82);
          ctx.lineWidth = (0.5 + frac * 1.9) * proj.scale;
          ctx.stroke();
        }
      }

      const headR = st.size * 1.75 * proj.scale;
      ctx.globalAlpha = Math.min(1, visAlpha * 0.95);
      const sprite = this.sprites[st.spriteKey] || this.sprites.core;
      ctx.drawImage(sprite, proj.sx - headR, proj.sy - headR, headR * 2, headR * 2);

      const dotR = Math.max(1.0, st.size * 1.15 * proj.scale);
      const dotImg = this.dots[st.spriteKey] || this.dots.core;
      ctx.drawImage(dotImg, proj.sx - dotR, proj.sy - dotR, dotR * 2, dotR * 2);
    }

    ctx.restore();
  }

  /**
   * PART 2+3 MERGED ("02 Sinh Nhật"): OH-WOW 3D Holographic Celebration
   * - Top: Crisp front-facing particle "HAPPY BIRTHDAY" + Golden Recipient Name (NO heart)
   * - Center: 360-degree rotating 3-tier Holographic Cake + Golden Spiral Helix + 5 Candles
   * - Around Cake: Tilted Saturn-style orbiting starlight ring
   */
  generateCakeTargets() {
    const u = this.getUnitScale();
    const targets = [];

    // 1. Top "HAPPY BIRTHDAY" + <NAME> particle banner (32% = ~2,048 crisp dots, front-facing)
    const off = document.createElement("canvas");
    const w = 1100;
    const h = 300;
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    octx.clearRect(0, 0, w, h);
    octx.fillStyle = "#ffffff";
    octx.textAlign = "center";
    octx.textBaseline = "middle";

    octx.font = "800 68px 'Plus Jakarta Sans', Arial, sans-serif";
    octx.fillText("HAPPY BIRTHDAY", w / 2, 78);

    const upperName = this.recipientName.toUpperCase();
    const nameSize = upperName.length > 14 ? 54 : upperName.length > 9 ? 66 : 78;
    octx.font = `800 ${nameSize}px 'Plus Jakarta Sans', Arial, sans-serif`;
    octx.fillText(upperName, w / 2, 184);

    const imgData = octx.getImageData(0, 0, w, h).data;
    const sampled = [];
    for (let y = 0; y < h; y += 3) {
      for (let x = 0; x < w; x += 3) {
        if (imgData[(y * w + x) * 4 + 3] > 165) {
          sampled.push({ x: x - w / 2, y: y - h / 2, isName: y > 130 });
        }
      }
    }
    for (let i = sampled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = sampled[i];
      sampled[i] = sampled[j];
      sampled[j] = tmp;
    }

    const textCount = Math.floor(this.particleCount * 0.32);
    const spreadScale = Math.min(0.48, (this.width * 0.80) / w);
    for (let i = 0; i < textCount; i++) {
      if (sampled.length > 0) {
        const pt = sampled[i % sampled.length];
        targets.push({
          tx: pt.x * spreadScale + (Math.random() - 0.5) * 0.3,
          ty: pt.y * spreadScale - 168 * u + (Math.random() - 0.5) * 0.3,
          tz: (Math.random() - 0.5) * 4 * u,
          isMist: false,
          isFlame: false,
          isStaticText: true,
          sizeScale: 0.68,
          customSprite: pt.isName ? "gold" : i % 3 === 0 ? "core" : "primary"
        });
      }
    }

    // 2. Glowing Double-Ring Pedestal Platter (6%)
    const plateCount = Math.floor(this.particleCount * 0.06);
    for (let k = 0; k < plateCount; k++) {
      const a = (k / plateCount) * Math.PI * 2;
      const ringType = k % 4;
      const r = ringType === 0 ? 164 * u : ringType === 1 ? 148 * u : (50 + Math.random() * 96) * u;
      targets.push({
        tx: Math.cos(a) * r,
        ty: 144 * u,
        tz: Math.sin(a) * r,
        isMist: false,
        isFlame: false,
        isStaticText: false,
        sizeScale: ringType < 2 ? 0.96 : 0.72,
        customSprite: ringType === 0 ? "gold" : ringType === 1 ? "core" : "primary"
      });
    }

    // 3. Three Clean Holographic Starlight Tiers (38%)
    const tiers = [
      { r: 128 * u, yTop: 74 * u, yBot: 138 * u, w: 0.16 },
      { r: 92 * u, yTop: 12 * u, yBot: 68 * u, w: 0.13 },
      { r: 60 * u, yTop: -44 * u, yBot: 6 * u, w: 0.09 }
    ];

    tiers.forEach((tier) => {
      const count = Math.floor(this.particleCount * tier.w);
      for (let k = 0; k < count; k++) {
        const sub = k / count;
        const ang = (k * 2.39996) % (Math.PI * 2);

        if (sub < 0.24) {
          const a = (sub / 0.24) * Math.PI * 2;
          const wave = Math.sin(a * 12) * 3.5 * u;
          targets.push({
            tx: Math.cos(a) * tier.r,
            ty: tier.yTop + Math.max(0, wave),
            tz: Math.sin(a) * tier.r,
            isMist: false,
            isFlame: false,
            isStaticText: false,
            sizeScale: 0.96,
            customSprite: "core"
          });
        } else if (sub < 0.38) {
          const a = ((sub - 0.24) / 0.14) * Math.PI * 2;
          targets.push({
            tx: Math.cos(a) * tier.r,
            ty: tier.yBot,
            tz: Math.sin(a) * tier.r,
            isMist: false,
            isFlame: false,
            isStaticText: false,
            sizeScale: 0.94,
            customSprite: "gold"
          });
        } else if (sub < 0.54) {
          const rr = Math.sqrt(Math.random()) * (tier.r - 4 * u);
          targets.push({
            tx: Math.cos(ang) * rr,
            ty: tier.yTop,
            tz: Math.sin(ang) * rr,
            isMist: false,
            isFlame: false,
            isStaticText: false,
            sizeScale: 0.74,
            customSprite: "primary"
          });
        } else {
          const yFrac = (sub - 0.54) / 0.46;
          targets.push({
            tx: Math.cos(ang) * tier.r,
            ty: tier.yTop + yFrac * (tier.yBot - tier.yTop),
            tz: Math.sin(ang) * tier.r,
            isMist: false,
            isFlame: false,
            isStaticText: false,
            sizeScale: 0.80,
            customSprite: null
          });
        }
      }
    });

    // 4. Golden Spiral Ribbon Helix wrapping upward around the cake (6%)
    const helixCount = Math.floor(this.particleCount * 0.06);
    for (let k = 0; k < helixCount; k++) {
      const f = k / helixCount; // 0 bottom -> 1 top
      const ang = f * Math.PI * 5.0; // 2.5 turns around cake
      const rad = (135 * (1 - f) + 65 * f) * u;
      const y = (136 * (1 - f) + -42 * f) * u;
      targets.push({
        tx: Math.cos(ang) * rad,
        ty: y,
        tz: Math.sin(ang) * rad,
        isMist: false,
        isFlame: false,
        isStaticText: false,
        sizeScale: 0.92,
        customSprite: k % 4 === 0 ? "core" : "gold"
      });
    }

    // 5. Tilted Saturn-Style Orbiting Starlight Ring around Cake (10%)
    const ringCount = Math.floor(this.particleCount * 0.10);
    const ringTilt = 0.34;
    const cosT = Math.cos(ringTilt), sinT = Math.sin(ringTilt);
    for (let k = 0; k < ringCount; k++) {
      const a = (k / ringCount) * Math.PI * 2;
      const rr = (176 + (Math.random() - 0.5) * 24) * u;
      const rx = Math.cos(a) * rr;
      const rz = Math.sin(a) * rr;
      const ry = 46 * u + rx * sinT;
      const rxT = rx * cosT;
      targets.push({
        tx: rxT,
        ty: ry,
        tz: rz,
        isMist: false,
        isFlame: false,
        isStaticText: false,
        sizeScale: k % 3 === 0 ? 0.94 : 0.72,
        customSprite: k % 2 === 0 ? "gold" : "core"
      });
    }

    // 6. Five Candles in a ring on top tier + Teardrop Flames (remaining ~8%)
    const candlePts = [];
    for (let c = 0; c < 5; c++) {
      const ca = (c / 5) * Math.PI * 2 + 0.3;
      candlePts.push({ x: Math.cos(ca) * 34 * u, z: Math.sin(ca) * 34 * u });
    }

    const remaining = this.particleCount - targets.length;
    const candleBodyCount = Math.floor(remaining * 0.56);
    const flameCount = remaining - candleBodyCount;

    for (let k = 0; k < candleBodyCount; k++) {
      const c = candlePts[k % candlePts.length];
      const ang = (k * 1.7) % (Math.PI * 2);
      const cr = 3.8 * u;
      const hFrac = Math.random();
      targets.push({
        tx: c.x + Math.cos(ang) * cr,
        ty: -44 * u - hFrac * 42 * u,
        tz: c.z + Math.sin(ang) * cr,
        isMist: false,
        isFlame: false,
        isStaticText: false,
        sizeScale: 0.84,
        customSprite: hFrac > 0.5 ? "core" : "primary"
      });
    }

    for (let k = 0; k < flameCount; k++) {
      const c = candlePts[k % candlePts.length];
      const h = Math.random();
      const profile = Math.sin(h * Math.PI) * (1 - h * 0.42);
      const ang = Math.random() * Math.PI * 2;
      const flameR = profile * 5.2 * u;
      targets.push({
        tx: c.x + Math.cos(ang) * flameR,
        ty: (-90 - h * 24) * u,
        tz: c.z + Math.sin(ang) * flameR,
        isMist: false,
        isFlame: true,
        isStaticText: false,
        sizeScale: 1.05,
        customSprite: h < 0.45 ? "core" : "flame"
      });
    }

    return targets;
  }

  /**
   * PART 3: Crisp Holographic Particle Typography ("HAPPY BIRTHDAY" + Name, NO heart)
   * - Evenly shuffled pixel sampling (zero striping gaps) + clean framing outside text
   */
  generateTextTargets() {
    const u = this.getUnitScale();
    const off = document.createElement("canvas");
    const w = 1200;
    const h = 500;
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");

    octx.clearRect(0, 0, w, h);
    octx.fillStyle = "#ffffff";
    octx.textAlign = "center";
    octx.textBaseline = "middle";

    octx.font = "800 88px 'Plus Jakarta Sans', Arial, sans-serif";
    octx.fillText("HAPPY", w / 2, 112);

    octx.font = "800 104px 'Plus Jakarta Sans', Arial, sans-serif";
    octx.fillText("BIRTHDAY", w / 2, 232);

    const upperName = this.recipientName.toUpperCase();
    const nameSize = upperName.length > 14 ? 62 : upperName.length > 9 ? 78 : 92;
    octx.font = `800 ${nameSize}px 'Plus Jakarta Sans', Arial, sans-serif`;
    octx.fillText(upperName, w / 2, 372);

    const imgData = octx.getImageData(0, 0, w, h).data;
    const sampled = [];
    const step = 3;

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4 + 3;
        if (imgData[idx] > 165) {
          sampled.push({
            x: x - w / 2,
            y: y - h / 2,
            isNameRow: y > 304
          });
        }
      }
    }

    // Shuffle sampled points evenly so letters have uniform star density without horizontal banding
    for (let i = sampled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = sampled[i];
      sampled[i] = sampled[j];
      sampled[j] = tmp;
    }

    const spreadScale = Math.min(0.64, (this.width * 0.86) / w);
    const targets = [];
    const textBudget = Math.floor(this.particleCount * 0.92);
    const lineBudget = Math.floor(this.particleCount * 0.96);

    for (let i = 0; i < this.particleCount; i++) {
      if (sampled.length > 0 && i < textBudget) {
        const pt = sampled[i % sampled.length];
        targets.push({
          tx: pt.x * spreadScale + (Math.random() - 0.5) * 0.35,
          ty: pt.y * spreadScale + (Math.random() - 0.5) * 0.35,
          tz: (Math.random() - 0.5) * 6 * u,
          isMist: false,
          isFlame: false,
          sizeScale: 0.72,
          customSprite: pt.isNameRow ? "gold" : i % 3 === 0 ? "core" : "primary"
        });
      } else if (i < lineBudget) {
        // Clean luminous underline accent well below the Name
        const frac = (i - textBudget) / Math.max(1, lineBudget - textBudget);
        targets.push({
          tx: (frac - 0.5) * 260 * u,
          ty: 184 * u + (Math.random() - 0.5) * 2 * u,
          tz: 0,
          isMist: false,
          isFlame: false,
          sizeScale: 0.78,
          customSprite: "gold"
        });
      } else {
        // Subtle outer corner sparkles completely clear of the text
        const a = Math.random() * Math.PI * 2;
        const rx = (310 + Math.random() * 80) * u;
        const ry = (205 + Math.random() * 45) * u;
        targets.push({
          tx: Math.cos(a) * rx,
          ty: Math.sin(a) * ry,
          tz: (Math.random() - 0.5) * 40 * u,
          isMist: false,
          isFlame: false,
          sizeScale: 0.80,
          customSprite: i % 2 === 0 ? "gold" : "core"
        });
      }
    }
    return targets;
  }

  /**
   * PART 5: Pure Holographic 3D Particle Rose Bouquet — 24 Roses (EXACT same starlight style as Heart, NO text!)
   * - 24 Sculpted Spiral Roses arranged in a lush 3D dome (1 + 5 + 8 + 10 = 24 blooms)
   * - 24 slender glowing stems & 10 sculpted leaves
   * - Luminous conical wrap shell & crisp golden ribbon bow
   */
  generateBouquetTargets() {
    const u = this.getUnitScale();
    const targets = [];

    // 24 Roses in a 4-tier spherical dome: 1 + 5 + 8 + 10 = 24 blooms
    const blooms = [
      { cx: 0, cy: -132 * u, cz: 0, rx: 0.06, rz: 0, rScale: 1.0 }
    ];

    const domeRings = [
      { count: 5, rad: 40 * u, cy: -118 * u, tilt: 0.24, rScale: 0.92, offset: 0.2 },
      { count: 8, rad: 76 * u, cy: -94 * u, tilt: 0.48, rScale: 0.86, offset: 0.45 },
      { count: 10, rad: 106 * u, cy: -58 * u, tilt: 0.72, rScale: 0.82, offset: 0.1 }
    ];

    domeRings.forEach((ring) => {
      for (let b = 0; b < ring.count; b++) {
        const ang = (b / ring.count) * Math.PI * 2 + ring.offset;
        blooms.push({
          cx: Math.cos(ang) * ring.rad,
          cy: ring.cy,
          cz: Math.sin(ang) * ring.rad,
          rx: Math.sin(ang) * ring.tilt,
          rz: -Math.cos(ang) * ring.tilt,
          rScale: ring.rScale
        });
      }
    });

    // 1. 24 Sculpted 3D Particle Roses (68% -> ~181 crisp particles per rose)
    const roseBudget = Math.floor(this.particleCount * 0.68);
    const perBloom = Math.floor(roseBudget / blooms.length);

    blooms.forEach((bl) => {
      const cosX = Math.cos(bl.rx), sinX = Math.sin(bl.rx);
      const cosZ = Math.cos(bl.rz), sinZ = Math.sin(bl.rz);

      for (let k = 0; k < perBloom; k++) {
        const ringIdx = k % 4; // 4 tight concentric rose petal spirals
        const fracInRing = Math.floor(k / 4) / Math.max(1, Math.floor(perBloom / 4));
        const theta = fracInRing * Math.PI * 2 + ringIdx * 0.75;

        const baseR = ((ringIdx + 0.75) / 4.35) * 23 * u * bl.rScale;
        const petalWave = Math.abs(Math.sin(theta * 2.5 + ringIdx * 0.9));
        const r = baseR * (0.76 + 0.30 * petalWave);
        const cupHeight = (1 - ringIdx / 4.2) * 15 * u + petalWave * 5 * u;

        const lx = Math.cos(theta) * r;
        const ly = -cupHeight;
        const lz = Math.sin(theta) * r;

        const y1 = ly * cosX - lz * sinX;
        const z1 = ly * sinX + lz * cosX;
        const x2 = lx * cosZ - y1 * sinZ;
        const y2 = lx * sinZ + y1 * cosZ;

        const isOuterLip = (k % 8) < 3 && ringIdx >= 2;
        let sprite = "roseDeep";
        if (isOuterLip) sprite = "roseRim";
        else if (ringIdx >= 2) sprite = "roseMid";

        targets.push({
          tx: bl.cx + x2,
          ty: bl.cy + y2,
          tz: bl.cz + z1,
          isMist: false,
          isFlame: false,
          sizeScale: isOuterLip ? 0.84 : 0.72,
          customSprite: sprite
        });
      }
    });

    // 2. 24 Stems & 10 Sculpted Leaves (10%)
    const greenBudget = Math.floor(this.particleCount * 0.10);
    const stemCount = Math.floor(greenBudget * 0.45);
    const leafCount = greenBudget - stemCount;

    for (let k = 0; k < stemCount; k++) {
      const bl = blooms[k % blooms.length];
      const t = k / stemCount;
      let sx, sy, sz;
      if (t < 0.64) {
        const f = t / 0.64;
        sx = bl.cx * (1 - f * 0.86);
        sy = bl.cy + 12 * u + f * (74 * u - (bl.cy + 12 * u));
        sz = bl.cz * (1 - f * 0.86);
      } else {
        const f = (t - 0.64) / 0.36;
        sx = bl.cx * 0.14 * (1 + f * 0.7);
        sy = 74 * u + f * 94 * u;
        sz = bl.cz * 0.14 * (1 + f * 0.7);
      }
      targets.push({
        tx: sx,
        ty: sy,
        tz: sz,
        isMist: false,
        isFlame: false,
        sizeScale: 0.76,
        customSprite: "leaf"
      });
    }

    for (let k = 0; k < leafCount; k++) {
      const leafIdx = k % 10;
      const baseAng = (leafIdx / 10) * Math.PI * 2 + 0.32;
      const lenFrac = Math.floor(k / 10) / Math.max(1, Math.floor(leafCount / 10));
      const side = k % 3 === 0 ? 0 : k % 3 === 1 ? 1 : -1;
      const dist = (84 + lenFrac * 58) * u;
      const spread = side * Math.sin(lenFrac * Math.PI) * 16 * u;
      targets.push({
        tx: Math.cos(baseAng) * dist - Math.sin(baseAng) * spread,
        ty: -34 * u + lenFrac * 24 * u + Math.abs(side) * 4 * u,
        tz: Math.sin(baseAng) * dist + Math.cos(baseAng) * spread,
        isMist: false,
        isFlame: false,
        sizeScale: 0.82,
        customSprite: "leaf"
      });
    }

    // 3. Clean Luminous Cone Wrap (14%)
    const wrapCount = Math.floor(this.particleCount * 0.14);
    for (let k = 0; k < wrapCount; k++) {
      const ang = (k * 2.39996) % (Math.PI * 2);
      const hFrac = Math.random();
      let r, y;
      if (hFrac < 0.62) {
        const f = hFrac / 0.62;
        r = (128 * (1 - f) + 28 * f) * u;
        y = (-34 + f * 108) * u;
      } else {
        const f = (hFrac - 0.62) / 0.38;
        r = (28 + f * 28) * u;
        y = (74 + f * 94) * u;
      }
      const isRim = hFrac < 0.06;
      targets.push({
        tx: Math.cos(ang) * r,
        ty: y,
        tz: Math.sin(ang) * r,
        isMist: false,
        isFlame: false,
        sizeScale: isRim ? 0.94 : 0.76,
        customSprite: isRim ? "core" : "roseRim"
      });
    }

    // 4. Clean Glowing Ribbon Bow at Waist (remaining ~8%)
    const bowCount = this.particleCount - targets.length;
    for (let k = 0; k < bowCount; k++) {
      const sub = k / bowCount;
      if (sub < 0.25) {
        const a = (sub / 0.25) * Math.PI * 2;
        targets.push({
          tx: Math.cos(a) * 30 * u,
          ty: 74 * u,
          tz: Math.sin(a) * 30 * u,
          isMist: false,
          isFlame: false,
          sizeScale: 0.90,
          customSprite: "gold"
        });
      } else if (sub < 0.72) {
        const t = ((sub - 0.25) / 0.47) * Math.PI * 2;
        targets.push({
          tx: Math.sin(t) * 40 * u,
          ty: 74 * u - Math.sin(t * 2) * 16 * u,
          tz: 32 * u + Math.cos(t) * 5 * u,
          isMist: false,
          isFlame: false,
          sizeScale: 0.94,
          customSprite: "gold"
        });
      } else {
        const side = k % 2 === 0 ? 1 : -1;
        const f = (sub - 0.72) / 0.28;
        targets.push({
          tx: side * (8 + f * 36 + Math.sin(f * 5) * 5) * u,
          ty: (76 + f * 82) * u,
          tz: (34 + f * 8) * u,
          isMist: false,
          isFlame: false,
          sizeScale: 0.90,
          customSprite: "gold"
        });
      }
    }

    return targets;
  }

  assignTargets(sceneName) {
    this.scene = sceneName;
    if (sceneName === "card" || sceneName === "memories") {
      this.pointer.targetDragRotY = 0;
      this.pointer.dragRotY = 0;
      return;
    }

    let targets = [];
    if (sceneName === "heart") {
      targets = this.generateHeartTargets();
      this.heartSurgeClock = 0.2;
      for (let i = 0; i < this.heartStreaks.length; i++) {
        this.heartStreaks[i].trail.length = 0;
      }
    } else if (sceneName === "cake") targets = this.generateCakeTargets();
    else if (sceneName === "bouquet") targets = this.generateBouquetTargets();

    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      const t = targets[i];
      p.tx = t.tx;
      p.ty = t.ty;
      p.tz = t.tz;
      p.isMist = t.isMist;
      p.isFlame = t.isFlame;
      p.isStaticText = !!t.isStaticText;
      p.sizeScale = t.sizeScale;
      p.activeSprite = t.customSprite || p.spriteKey;
    }
  }

  blowOutCandles() {
    if (!this.candlesLit) return false;
    this.candlesLit = false;
    const u = this.getUnitScale();

    for (let c = 0; c < 5; c++) {
      const ca = (c / 5) * Math.PI * 2 + 0.3;
      const kx = Math.cos(ca) * 34 * u;
      const kz = Math.sin(ca) * 34 * u;
      for (let k = 0; k < 14; k++) {
        this.smokeParticles.push({
          x: kx + (Math.random() - 0.5) * 6,
          y: -90 * u,
          z: kz,
          vx: (Math.random() - 0.5) * 22,
          vy: -(30 + Math.random() * 35),
          life: 0,
          maxLife: 1.5 + Math.random() * 1.0,
          size: 4 + Math.random() * 8
        });
      }
    }

    setTimeout(() => this.launchFirework(-180 * u, -170 * u), 100);
    setTimeout(() => this.launchFirework(180 * u, -180 * u), 240);
    setTimeout(() => this.launchFirework(-90 * u, -230 * u), 400);
    setTimeout(() => this.launchFirework(90 * u, -220 * u), 560);
    return true;
  }

  relightCandles() {
    this.candlesLit = true;
  }

  launchFirework(cx = null, cy = null) {
    const u = this.getUnitScale();
    const ox = cx !== null ? cx : (Math.random() - 0.5) * this.width * 0.55;
    const oy = cy !== null ? cy : (-80 - Math.random() * 160) * u;
    const palette =
      this.scene === "bouquet"
        ? ["roseMid", "roseRim", "gold", "core"]
        : ["core", "primary", "gold", "mist"];
    const spriteKey = palette[Math.floor(Math.random() * palette.length)];

    const count = 78;
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (95 + Math.random() * 165) * u;
      this.fireworks.push({
        x: ox,
        y: oy,
        z: (Math.random() - 0.5) * 80,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed,
        vz: Math.sin(phi) * Math.sin(theta) * speed * 0.6,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.75,
        size: 1.35 + Math.random() * 1.4,
        spriteKey,
        trail: []
      });
    }
  }

  spawnFloatingPetalBurst() {
    const u = this.getUnitScale();
    for (let i = 0; i < 42; i++) {
      this.floatingPetals.push({
        x: (Math.random() - 0.5) * 260 * u,
        y: (60 + Math.random() * 80) * u,
        vx: (Math.random() - 0.5) * 65 * u,
        vy: -(55 + Math.random() * 75) * u,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.3,
        size: 1.6 + Math.random() * 1.8,
        spriteKey: Math.random() < 0.7 ? "roseMid" : "gold"
      });
    }
    this.launchFirework(-160 * u, -140 * u);
    setTimeout(() => this.launchFirework(160 * u, -160 * u), 220);
  }

  project(x, y, z, rotY, tiltX = 0) {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const rx = x * cosR - z * sinR;
    let rz = x * sinR + z * cosR;
    let ry = y;

    if (tiltX !== 0) {
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const ty = ry * cosX - rz * sinX;
      const tz = ry * sinX + rz * cosX;
      ry = ty;
      rz = tz;
    }

    const fov = 780;
    const scale = fov / Math.max(120, fov + rz + 120);
    const cx = this.width / 2;
    const cy = this.height * 0.46;

    return {
      sx: cx + rx * scale,
      sy: cy + ry * scale,
      scale,
      rz
    };
  }

  /**
   * Draw the persistent 5,200-star Part 4 Cosmic Halo across ALL scenes
   */
  drawBgHalo(u) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < this.bgHaloCount; i++) {
      const s = this.bgHalo[i];
      const ang = s.angle + this.time * s.orbitSpeed;
      const x = Math.cos(ang) * s.rx * u;
      const y = Math.sin(ang) * s.ry * u;
      const proj = this.project(x, y, s.z, 0);

      const twinkle = 0.65 + 0.35 * Math.sin(this.time * s.twinkleSpeed + s.phase);
      const depthAlpha = Math.max(0.28, Math.min(1, proj.scale * 1.05));
      ctx.globalAlpha = s.alpha * twinkle * depthAlpha;

      if (s.hasGlow || s.isMist) {
        const glowR = s.size * 1.45 * proj.scale * (s.isMist ? 1.45 : 1);
        const sprite = this.sprites[s.spriteKey] || this.sprites.primary;
        ctx.drawImage(sprite, proj.sx - glowR, proj.sy - glowR, glowR * 2, glowR * 2);
      }

      if (!s.isMist) {
        const dotR = Math.max(0.9, s.size * 1.15 * proj.scale);
        const dotImg = this.dots[s.spriteKey] || this.dots.primary;
        ctx.drawImage(dotImg, proj.sx - dotR, proj.sy - dotR, dotR * 2, dotR * 2);
      }
    }

    ctx.restore();
  }

  updateAndDrawExtras(dt, rotY, u) {
    const ctx = this.ctx;
    const theme = this.themes[this.themeName];

    if (this.scene === "bouquet" && Math.random() < 0.35) {
      this.floatingPetals.push({
        x: (Math.random() - 0.5) * 240 * u,
        y: (90 + Math.random() * 50) * u,
        vx: (Math.random() - 0.5) * 26 * u,
        vy: -(32 + Math.random() * 38) * u,
        life: 0,
        maxLife: 2.6 + Math.random() * 1.4,
        size: 1.4 + Math.random() * 1.4,
        spriteKey: Math.random() < 0.72 ? "roseRim" : "gold"
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = this.floatingPetals.length - 1; i >= 0; i--) {
      const fp = this.floatingPetals[i];
      fp.life += dt;
      if (fp.life >= fp.maxLife) {
        this.floatingPetals.splice(i, 1);
        continue;
      }
      fp.x += (fp.vx + Math.sin(this.time * 3 + i) * 16 * u) * dt;
      fp.y += fp.vy * dt;
      const proj = this.project(fp.x, fp.y, 0, 0);
      const alpha = Math.sin((fp.life / fp.maxLife) * Math.PI) * 0.85;
      const rad = fp.size * 1.7 * proj.scale;
      ctx.globalAlpha = alpha;
      const sprite = this.sprites[fp.spriteKey] || this.sprites.roseRim;
      ctx.drawImage(sprite, proj.sx - rad, proj.sy - rad, rad * 2, rad * 2);
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const f = this.fireworks[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.fireworks.splice(i, 1);
        continue;
      }

      f.vy += 120 * dt;
      f.vx *= 0.985;
      f.vy *= 0.985;
      f.vz *= 0.985;

      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;

      const proj = this.project(f.x, f.y, f.z, rotY * 0.25);
      f.trail.push({ x: proj.sx, y: proj.sy });
      if (f.trail.length > 8) f.trail.shift();

      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      if (f.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(f.trail[0].x, f.trail[0].y);
        for (let k = 1; k < f.trail.length; k++) {
          ctx.lineTo(f.trail[k].x, f.trail[k].y);
        }
        ctx.strokeStyle = this.hexToRgba(theme.primary, alpha * 0.65);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      const sz = f.size * 1.75 * proj.scale;
      ctx.globalAlpha = alpha;
      const sprite = this.sprites[f.spriteKey] || this.sprites.core;
      ctx.drawImage(sprite, proj.sx - sz, proj.sy - sz, sz * 2, sz * 2);
    }

    ctx.globalCompositeOperation = "source-over";
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const s = this.smokeParticles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      s.x += (s.vx + Math.sin(this.time * 4 + i) * 14) * dt;
      s.y += s.vy * dt;
      const proj = this.project(s.x, s.y, s.z, rotY);
      const alpha = (1 - s.life / s.maxLife) * 0.26;
      ctx.fillStyle = `rgba(210, 225, 245, ${alpha})`;
      ctx.beginPath();
      ctx.arc(proj.sx, proj.sy, s.size * proj.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  renderFrame(timestamp) {
    const cw = window.innerWidth || document.documentElement.clientWidth;
    const ch = window.innerHeight || document.documentElement.clientHeight;
    if (cw > 0 && ch > 0 && (cw !== this.width || ch !== this.height)) {
      this.resize();
    }
    if (!this.lastTimestamp) this.lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;
    this.time += dt;

    this.heartbeatPulse =
      this.scene === "heart"
        ? 1 + 0.018 * Math.pow(Math.sin(this.time * 2.2), 4)
        : 1;

    this.pointer.dragRotY += (this.pointer.targetDragRotY - this.pointer.dragRotY) * 0.08;

    const autoRot =
      this.scene === "heart"
        ? this.time * 0.42
        : this.scene === "bouquet"
          ? this.time * 0.44
          : this.scene === "cake"
            ? this.time * 0.34
            : Math.sin(this.time * 0.3) * 0.05;

    const rotY = autoRot + this.pointer.dragRotY;
    const textRotY = Math.sin(this.time * 0.4) * 0.04;
    const tiltX = this.scene === "bouquet" ? 0.20 : 0;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const u = this.getUnitScale();

    // 1. Always draw the 5,200-star Part 4 Cosmic Halo background across ALL scenes
    this.drawBgHalo(u);

    let heartSurge = 0;
    if (this.scene === "heart") {
      this.heartSurgeClock += dt;
      heartSurge = this.getHeartSurgeAmount();
    }

    // Subtle warm glow behind candles (cake) or rose-gold nebula behind bouquet
    if (this.scene === "cake" && this.candlesLit) {
      const glowPt = this.project(0, -96 * u, 0, 0);
      const cGlow = ctx.createRadialGradient(glowPt.sx, glowPt.sy, 4, glowPt.sx, glowPt.sy, 110 * u);
      cGlow.addColorStop(0, "rgba(255, 200, 95, 0.24)");
      cGlow.addColorStop(0.5, "rgba(255, 140, 40, 0.08)");
      cGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = cGlow;
      ctx.beginPath();
      ctx.arc(glowPt.sx, glowPt.sy, 110 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.scene === "bouquet") {
      const bPt = this.project(0, -20 * u, 0, 0);
      const bGlow = ctx.createRadialGradient(bPt.sx, bPt.sy, 12, bPt.sx, bPt.sy, 240 * u);
      bGlow.addColorStop(0, "rgba(255, 95, 155, 0.22)");
      bGlow.addColorStop(0.55, "rgba(180, 110, 255, 0.09)");
      bGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(bPt.sx, bPt.sy, 240 * u, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Render pure 3D Hologram Particles for Parts 1 & 2 (Part 4 uses WebGL 3D Bouquet, Parts 3 & 5 overlay UI)
    if (this.scene !== "card" && this.scene !== "bouquet" && this.scene !== "memories") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const spring = this.scene === "cake" ? 7.6 : this.scene === "heart" ? 5.8 - heartSurge * 1.9 : 5.8;
      const damping = 0.84;

      for (let i = 0; i < this.particleCount; i++) {
        const p = this.particles[i];

        let targetX = p.tx * this.heartbeatPulse;
        let targetY = p.ty * this.heartbeatPulse;
        let targetZ = p.tz * this.heartbeatPulse;

        if (this.scene === "heart" && heartSurge > 0.005) {
          const normY = Math.max(0, Math.min(1, (190 * u - p.ty) / (340 * u)));
          const twist = heartSurge * (1.25 + (1 - normY) * 2.25 + Math.sin(p.phase * 2) * 0.35);
          const cosT = Math.cos(twist);
          const sinT = Math.sin(twist);
          const flare = 1 + heartSurge * (0.12 + 0.16 * Math.sin(p.phase + this.time * 4.5));
          const sx = (targetX * cosT - targetZ * sinT) * flare;
          const sz = (targetX * sinT + targetZ * cosT) * flare;
          targetX = sx;
          targetZ = sz;
          targetY -= heartSurge * 22 * u * (1 - normY * 0.7);
        }

        if (this.scene === "cake" && p.isFlame) {
          if (!this.candlesLit) {
            targetY += 26 * u;
          } else {
            targetX += Math.sin(this.time * 12 + p.phase) * 2.2 * u;
            targetY += Math.cos(this.time * 15 + p.phase) * 2.0 * u;
          }
        }

        const floatAmt = p.isStaticText
          ? 0.22
          : this.scene === "cake"
            ? 0.42
            : p.isMist
              ? 4.0
              : 1.05;
        targetX += Math.sin(this.time * 1.4 + p.phase) * floatAmt;
        targetY += Math.cos(this.time * 1.1 + p.phase) * floatAmt;

        p.vx += (targetX - p.x) * spring * dt;
        p.vy += (targetY - p.y) * spring * dt;
        p.vz += (targetZ - p.z) * spring * dt;

        const activeRot = p.isStaticText ? textRotY : rotY;
        const projPre = this.project(p.x, p.y, p.z, activeRot, tiltX);
        if (this.pointer.active && !this.pointer.down) {
          const dx = projPre.sx - this.pointer.x;
          const dy = projPre.sy - this.pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 6000 && distSq > 1) {
            const force = (1 - distSq / 6000) * 11;
            p.vx += (dx / Math.sqrt(distSq)) * force;
            p.vy += (dy / Math.sqrt(distSq)) * force;
          }
        }

        p.vx *= damping;
        p.vy *= damping;
        p.vz *= damping;

        p.x += p.vx * dt * 10;
        p.y += p.vy * dt * 10;
        p.z += p.vz * dt * 10;

        if (this.scene === "cake" && p.isFlame && !this.candlesLit) {
          continue;
        }

        const proj = this.project(p.x, p.y, p.z, activeRot, tiltX);

        let depthDim = 1.0;
        if (this.scene === "cake" && !p.isFlame && !p.isStaticText) {
          depthDim = proj.rz > 14 ? 0.26 : 1.0;
        } else if (this.scene === "heart") {
          depthDim = proj.rz > 20 ? 0.52 : 1.0;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(this.time * p.twinkleSpeed + p.phase);
        const depthAlpha = Math.max(0.28, Math.min(1, proj.scale * 1.06));
        const finalAlpha = Math.min(
          1.0,
          p.alpha * 0.84 * twinkle * depthAlpha * depthDim * (p.isMist ? 0.52 : 1)
        );

        ctx.globalAlpha = finalAlpha;

        if ((p.hasGlow && !p.isStaticText) || p.isFlame || p.isMist) {
          const glowRadius = p.size * 1.6 * p.sizeScale * proj.scale * (p.isFlame ? 1.4 : p.isMist ? 1.5 : 1);
          const sprite = this.sprites[p.activeSprite] || this.sprites.primary;
          ctx.drawImage(sprite, proj.sx - glowRadius, proj.sy - glowRadius, glowRadius * 2, glowRadius * 2);
        }

        if (!p.isMist) {
          const dotRad = Math.max(1.0, p.size * 1.3 * p.sizeScale * proj.scale);
          const dotImg = this.dots[p.activeSprite] || this.dots.primary;
          ctx.drawImage(dotImg, proj.sx - dotRad, proj.sy - dotRad, dotRad * 2, dotRad * 2);
        }
      }

      ctx.restore();
    }

    if (this.scene === "heart") {
      this.drawHeartVortex(dt, u, rotY, heartSurge);
    }

    this.updateAndDrawExtras(dt, rotY, u);

    if (typeof this.onRenderFrame === "function") {
      this.onRenderFrame(this.time, rotY);
    }

    requestAnimationFrame((ts) => this.renderFrame(ts));
  }

  start() {
    requestAnimationFrame((ts) => this.renderFrame(ts));
  }
}

window.ParticleUniverse = ParticleUniverse;
