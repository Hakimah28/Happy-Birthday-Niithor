/**
 * Direct In-Browser Composite Video Exporter (Works on iPhone Safari, Android Chrome & Desktop)
 * Composites background + 3D Particle Canvas + WebGL Bouquet + Lời Chúc + 3D Photo Album
 * together with Web Audio music stream into a downloadable .mp4 / .webm file.
 */
class DirectVideoExporter {
  constructor(opts) {
    this.sceneCanvas = opts.sceneCanvas;
    this.bouquetCanvas = opts.bouquetCanvas;
    this.audio = opts.audio;
    this.getState = opts.getState;

    this.exportCanvas = document.createElement("canvas");
    this.ctx = this.exportCanvas.getContext("2d");

    this.imgCache = new Map();
    this.isRecording = false;
    this.rafId = null;
    this.recorder = null;
    this.stopTimer = null;
  }

  static isSupported() {
    return (
      typeof MediaRecorder !== "undefined" &&
      typeof HTMLCanvasElement !== "undefined" &&
      typeof HTMLCanvasElement.prototype.captureStream === "function"
    );
  }

  getImage(src) {
    if (!src) return null;
    if (this.imgCache.has(src)) {
      return this.imgCache.get(src);
    }
    const img = new Image();
    img.src = src;
    this.imgCache.set(src, img);
    return img;
  }

  preloadSources(srcs) {
    (srcs || []).forEach((s) => this.getImage(s));
  }

  pickMimeType() {
    const candidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ];
    for (const m of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(m)) return m;
      } catch {
        // Ignore unsupported check
      }
    }
    return "";
  }

  roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  drawImageCover(ctx, img, x, y, w, h, focusY = 0.2) {
    if (!img || !img.complete || !img.naturalWidth) return;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const targetRatio = w / h;
    const srcRatio = iw / ih;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;
    if (srcRatio > targetRatio) {
      sw = ih * targetRatio;
      sx = (iw - sw) * 0.5;
    } else {
      sh = iw / targetRatio;
      sy = (ih - sh) * focusY;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  wrapTextLines(ctx, text, maxWidth) {
    const paragraphs = String(text || "").split("\n");
    const lines = [];
    paragraphs.forEach((para) => {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push("");
        return;
      }
      let cur = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = `${cur} ${words[i]}`;
        if (ctx.measureText(test).width <= maxWidth) {
          cur = test;
        } else {
          lines.push(cur);
          cur = words[i];
        }
      }
      lines.push(cur);
    });
    return lines;
  }

  drawCardOverlay(ctx, w, h, state, elapsedSec) {
    const scale = Math.min(w, h) / 720;
    const accent = state.accent || "#6de4ff";
    const cx = w * 0.5;
    const centerY = h * 0.46;

    // 1. Circular glowing avatar with rotating conic-like arc
    const avatarSize = Math.round(Math.max(88, Math.min(132, 122 * scale)));
    const avatarR = avatarSize / 2;
    const avatarY = centerY - Math.round(145 * scale);

    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24;
    ctx.fillStyle = "rgba(10, 15, 28, 0.72)";
    ctx.beginPath();
    ctx.arc(cx, avatarY, avatarR + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const img = this.getImage(state.wishPhotoSrc);
    if (img && img.complete && img.naturalWidth) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, avatarY, avatarR, 0, Math.PI * 2);
      ctx.clip();
      this.drawImageCover(ctx, img, cx - avatarR, avatarY - avatarR, avatarSize, avatarSize, 0.2);
      ctx.restore();
    }

    // Rotating luminous ring around avatar
    ctx.save();
    ctx.translate(cx, avatarY);
    ctx.rotate(elapsedSec * 0.9);
    const ringGrad = ctx.createLinearGradient(-avatarR, -avatarR, avatarR, avatarR);
    ringGrad.addColorStop(0, accent);
    ringGrad.addColorStop(0.5, "#ffffff");
    ringGrad.addColorStop(1, "#968aff");
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = Math.max(2, 2.8 * scale);
    ctx.beginPath();
    ctx.arc(0, 0, avatarR + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. SPECIAL WISHES tag
    let cursorY = avatarY + avatarR + Math.round(28 * scale);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 12;

    ctx.font = `700 ${Math.round(Math.max(10, 12 * scale))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = accent;
    ctx.fillText("✨  S P E C I A L   W I S H E S  ✨", cx, cursorY);

    // 3. Title: Happy Birthday, Name!
    cursorY += Math.round(36 * scale);
    const titleSize = Math.round(Math.max(24, Math.min(48, 42 * scale)));
    ctx.font = `700 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
    const prefix = "Happy Birthday, ";
    const nameStr = `${state.config.name || "Bạn"}!`;
    const wPre = ctx.measureText(prefix).width;
    const wName = ctx.measureText(nameStr).width;
    const startX = cx - (wPre + wName) / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(prefix, startX, cursorY);
    ctx.fillStyle = accent;
    ctx.fillText(nameStr, startX + wPre, cursorY);

    // 4. Subtitle
    cursorY += Math.round(28 * scale);
    ctx.textAlign = "center";
    ctx.font = `500 ${Math.round(Math.max(12, 15 * scale))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "rgba(235, 244, 255, 0.9)";
    ctx.fillText(state.config.age || "", cx, cursorY);

    // 5. Divider line
    cursorY += Math.round(20 * scale);
    const divGrad = ctx.createLinearGradient(cx - 52, cursorY, cx + 52, cursorY);
    divGrad.addColorStop(0, "transparent");
    divGrad.addColorStop(0.5, accent);
    divGrad.addColorStop(1, "transparent");
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 52, cursorY);
    ctx.lineTo(cx + 52, cursorY);
    ctx.stroke();

    // 6. Typewriter Message
    cursorY += Math.round(28 * scale);
    const msgSize = Math.round(Math.max(13, Math.min(18, 16 * scale)));
    ctx.font = `400 ${msgSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "rgba(248, 251, 255, 0.96)";
    const maxW = Math.min(w * 0.84, 560 * scale);
    const lines = this.wrapTextLines(ctx, state.cardText || state.config.message || "", maxW);
    const lineH = msgSize * 1.7;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, cx, cursorY + idx * lineH);
    });
    ctx.restore();
  }

  drawMemoriesOverlay(ctx, w, h, state, elapsedSec) {
    const mem = state.memories;
    if (!mem || !mem.photos || !mem.photos.length) return;
    const photos = mem.photos;
    const count = photos.length;
    const isMobile = w < 640;
    const rx = Math.min(isMobile ? w * 0.34 : 300, w * 0.35);
    const ryTilt = isMobile ? 22 : 34;
    const baseW = isMobile ? Math.round(w * 0.36) : 220;
    const baseH = Math.round(baseW * 1.38);
    const accent = state.accent || "#6de4ff";

    const items = photos.map((p, i) => {
      const theta = mem.angle + (i / count) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const depthNorm = (cosT + 1) * 0.5;
      return {
        photo: p,
        index: i,
        depthNorm,
        tx: w * 0.5 + sinT * rx,
        ty: h * 0.46 - cosT * ryTilt + Math.sin(elapsedSec * 1.6 + i * 1.9) * 8,
        scale: 0.66 + depthNorm * 0.42,
        alpha: 0.45 + depthNorm * 0.55
      };
    });

    items.sort((a, b) => a.depthNorm - b.depthNorm);

    items.forEach((it) => {
      const cw = baseW * it.scale;
      const ch = baseH * it.scale;
      const pad = 9 * it.scale;
      const capH = 26 * it.scale;
      const x = it.tx - cw / 2;
      const y = it.ty - ch / 2;

      ctx.save();
      ctx.globalAlpha = it.alpha;
      ctx.shadowColor = it.depthNorm > 0.78 ? accent : "rgba(0,0,0,0.65)";
      ctx.shadowBlur = it.depthNorm > 0.78 ? 26 : 18;

      this.roundRectPath(ctx, x, y, cw, ch, 18 * it.scale);
      ctx.fillStyle = "rgba(12, 18, 34, 0.82)";
      ctx.fill();
      ctx.lineWidth = it.depthNorm > 0.78 ? 1.8 : 1;
      ctx.strokeStyle = it.depthNorm > 0.78 ? accent : "rgba(255,255,255,0.22)";
      ctx.stroke();

      const img = this.getImage(it.photo.src);
      if (img && img.complete && img.naturalWidth) {
        const px = x + pad;
        const py = y + pad;
        const pw = cw - pad * 2;
        const ph = ch - pad * 2 - capH;
        ctx.save();
        this.roundRectPath(ctx, px, py, pw, ph, 12 * it.scale);
        ctx.clip();
        this.drawImageCover(ctx, img, px, py, pw, ph, 0.2);
        ctx.restore();
      }

      ctx.shadowBlur = 0;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `500 ${Math.max(10, Math.round(12 * it.scale))}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "rgba(242, 248, 255, 0.94)";
      ctx.fillText(it.photo.caption || "", it.tx, y + ch - pad - capH * 0.42, cw - pad * 2);
      ctx.restore();
    });
  }

  drawCompositeFrame(elapsedSec) {
    const w = this.exportCanvas.width;
    const h = this.exportCanvas.height;
    const ctx = this.ctx;
    const state = this.getState();

    // 1. Deep cosmos backdrop matching style.css
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, "#10182e");
    bgGrad.addColorStop(0.55, "#070b16");
    bgGrad.addColorStop(1, "#03050b");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Main 2D Particle Canvas (Stars + Heart Vortex + Cake + Fireworks + Petals)
    try {
      if (this.sceneCanvas && this.sceneCanvas.width > 0) {
        ctx.drawImage(this.sceneCanvas, 0, 0, w, h);
      }
      if (state.scene === "bouquet" && this.bouquetCanvas && this.bouquetCanvas.width > 0) {
        ctx.drawImage(this.bouquetCanvas, 0, 0, w, h);
      }
    } catch {
      // Ignore single-frame canvas copy error
    }

    // 4. Frameless Portrait + Birthday Wishes (Scene 03)
    if (state.scene === "card") {
      this.drawCardOverlay(ctx, w, h, state, elapsedSec);
    }

    // 5. 3D Cosmic Photo Carousel (Scene 05)
    if (state.scene === "memories") {
      this.drawMemoriesOverlay(ctx, w, h, state, elapsedSec);
    }
  }

  startExport({ durationMs = 33000, onProgress, onComplete, onError }) {
    if (this.isRecording) return;
    if (!DirectVideoExporter.isSupported()) {
      onError && onError(new Error("UNSUPPORTED"));
      return;
    }

    const vw = Math.max(360, window.innerWidth || 390);
    const vh = Math.max(480, window.innerHeight || 844);
    const isSmallScreen = Math.min(vw, vh) < 640;
    const maxSide = isSmallScreen ? 1080 : 1920;
    const scale = Math.min(1, maxSide / Math.max(vw, vh));
    // Align to 16px macroblocks to prevent green bottom bar in H.264 MP4 encoders
    this.exportCanvas.width = Math.max(16, Math.floor((vw * scale) / 16) * 16);
    this.exportCanvas.height = Math.max(16, Math.floor((vh * scale) / 16) * 16);

    const state = this.getState();
    const preloadList = [];
    if (state.wishPhotoSrc) preloadList.push(state.wishPhotoSrc);
    if (state.memories && state.memories.photos) {
      state.memories.photos.forEach((p) => preloadList.push(p.src));
    }
    this.preloadSources(preloadList);

    const startTime = performance.now();
    this.drawCompositeFrame(0);

    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";

    let videoStream;
    let combinedStream;
    try {
      const targetFps = isSmallScreen ? 30 : 60;
      videoStream = this.exportCanvas.captureStream(targetFps);
      const tracks = [...videoStream.getVideoTracks()];
      const audioStream = this.audio ? this.audio.getExportAudioStream() : null;
      if (audioStream) {
        audioStream.getAudioTracks().forEach((t) => tracks.push(t));
      }
      combinedStream = new MediaStream(tracks);
    } catch (err) {
      onError && onError(err);
      return;
    }

    const mimeType = this.pickMimeType();
    const targetBitrate = isSmallScreen ? 6500000 : 14000000;
    const createRecorder = (streamToUse) => {
      if (mimeType) {
        try {
          return new MediaRecorder(streamToUse, { mimeType, videoBitsPerSecond: targetBitrate });
        } catch {
          // Fall through to default options
        }
      }
      return new MediaRecorder(streamToUse);
    };

    let recorder;
    try {
      recorder = createRecorder(combinedStream);
    } catch {
      try {
        combinedStream = videoStream;
        recorder = createRecorder(videoStream);
      } catch (err) {
        onError && onError(err);
        return;
      }
    }

    this.recorder = recorder;
    this.isRecording = true;
    this.cancelled = false;
    const chunks = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      this.isRecording = false;
      cancelAnimationFrame(this.rafId);
      clearTimeout(this.stopTimer);
      combinedStream.getTracks().forEach((t) => t.stop());

      if (this.cancelled) {
        return;
      }

      if (!chunks.length) {
        onError && onError(new Error("EMPTY_RECORDING"));
        return;
      }

      const finalType = recorder.mimeType || mimeType || "video/webm";
      const isMp4 = finalType.includes("mp4");
      const blob = new Blob(chunks, { type: finalType });
      onComplete &&
        onComplete({
          blob,
          mimeType: finalType,
          fileName: `chuc-mung-sinh-nhat.${isMp4 ? "mp4" : "webm"}`
        });
    };

    const tick = (now) => {
      if (!this.isRecording) return;
      const elapsedMs = now - startTime;
      try {
        this.drawCompositeFrame(elapsedMs / 1000);
      } catch (err) {
        this.cancel();
        onError && onError(err);
        return;
      }
      if (onProgress) {
        onProgress(Math.min(1, elapsedMs / durationMs));
      }
      this.rafId = requestAnimationFrame(tick);
    };

    try {
      recorder.start(300);
    } catch (err) {
      this.isRecording = false;
      onError && onError(err);
      return;
    }

    this.rafId = requestAnimationFrame(tick);
    this.stopTimer = setTimeout(() => {
      if (this.recorder && this.recorder.state === "recording") {
        this.recorder.stop();
      }
    }, durationMs);
  }

  cancel() {
    this.cancelled = true;
    this.isRecording = false;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.stopTimer);
    if (this.recorder && this.recorder.state === "recording") {
      try {
        this.recorder.stop();
      } catch {
        // Ignore stop race
      }
    }
  }
}

window.DirectVideoExporter = DirectVideoExporter;
