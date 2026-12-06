/**
 * Scene 05: 3D Floating Cosmic Photo Carousel ("Kỷ Niệm")
 * Renders glowing portrait photo cards orbiting inside the 5,200-star universe,
 * supporting drag-to-spin, mouse wheel spin, "+ Thêm Ảnh", and Lightbox preview.
 */
class CosmicMemoriesGallery {
  constructor(stageEl, ringEl) {
    this.stageEl = stageEl;
    this.ringEl = ringEl;
    this.active = false;

    this.photos = [
      {
        src: "640000405_17914650924143002_5895156252843012336_n.jpg",
        caption: "Hạnh phúc bình an ✨"
      },
      {
        src: "655441882_18087410486585179_958527798321782859_n.jpg",
        caption: "Rạng rỡ tuổi mới 🌸"
      },
      {
        src: "656193346_18116479894567233_2432953817321378565_n.jpg",
        caption: " Thật nhiều niềm vui và thành phú bà 💫"
      }
    ];

    this.cards = [];
    this.angle = 0;
    this.targetAngleOffset = 0;
    this.dragVelocity = 0;
    this.isDragging = false;
    this.dragStartX = 0;
    this.movedDist = 0;
    this.rafId = null;
    this.lastTs = 0;

    // Lightbox elements
    this.lightbox = document.getElementById("photo-lightbox");
    this.lightboxImg = document.getElementById("lightbox-img");
    this.lightboxCap = document.getElementById("lightbox-caption");
    this.btnClose = document.getElementById("btn-close-lightbox");
    this.btnPrev = document.getElementById("btn-prev-photo");
    this.btnNext = document.getElementById("btn-next-photo");
    this.btnDownload = document.getElementById("btn-download-photo");
    this.lightboxIndex = 0;

    this.rebuildCards();
    this.bindEvents();
  }

  rebuildCards() {
    this.ringEl.innerHTML = "";
    this.cards = this.photos.map((item, index) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "memory-card";
      card.setAttribute("aria-label", item.caption || `Ảnh kỷ niệm ${index + 1}`);

      const photoWrap = document.createElement("div");
      photoWrap.className = "memory-photo-wrap";

      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.caption || `Kỷ niệm ${index + 1}`;
      img.draggable = false;

      const sheen = document.createElement("div");
      sheen.className = "memory-sheen";

      photoWrap.appendChild(img);
      photoWrap.appendChild(sheen);

      const cap = document.createElement("div");
      cap.className = "memory-caption";
      cap.innerHTML = `<span class="memory-num">${String(index + 1).padStart(2, "0")}</span><span>${this.escapeHtml(item.caption)}</span>`;

      card.appendChild(photoWrap);
      card.appendChild(cap);

      card.addEventListener("click", () => {
        if (this.movedDist > 8) return;
        this.openLightbox(index);
      });

      this.ringEl.appendChild(card);
      return card;
    });
  }

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  bindEvents() {
    this.stageEl.addEventListener("pointerdown", (e) => {
      if (!this.active) return;
      this.isDragging = true;
      this.movedDist = 0;
      this.dragStartX = e.clientX;
      this.dragVelocity = 0;
    });

    window.addEventListener("pointermove", (e) => {
      if (!this.isDragging || !this.active) return;
      const dx = e.clientX - this.dragStartX;
      this.movedDist += Math.abs(dx);
      const deltaAngle = dx * 0.0062;
      this.targetAngleOffset += deltaAngle;
      this.dragVelocity = deltaAngle;
      this.dragStartX = e.clientX;
    });

    window.addEventListener("pointerup", () => {
      this.isDragging = false;
    });

    this.stageEl.addEventListener(
      "wheel",
      (e) => {
        if (!this.active) return;
        e.preventDefault();
        this.targetAngleOffset += (e.deltaY + e.deltaX) * 0.0022;
      },
      { passive: false }
    );

    if (this.btnClose) {
      this.btnClose.addEventListener("click", () => this.closeLightbox());
    }
    if (this.lightbox) {
      this.lightbox.addEventListener("click", (e) => {
        if (e.target === this.lightbox) this.closeLightbox();
      });
    }
    if (this.btnPrev) {
      this.btnPrev.addEventListener("click", () => this.stepLightbox(-1));
    }
    if (this.btnNext) {
      this.btnNext.addEventListener("click", () => this.stepLightbox(1));
    }

    window.addEventListener("keydown", (e) => {
      if (!this.lightbox || this.lightbox.classList.contains("hidden")) return;
      if (e.key === "Escape") this.closeLightbox();
      else if (e.key === "ArrowLeft") this.stepLightbox(-1);
      else if (e.key === "ArrowRight") this.stepLightbox(1);
    });
  }

  addFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return 0;

    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
      this.photos.push({
        src: url,
        caption: cleanName.slice(0, 28) || "Kỷ niệm đẹp ✨"
      });
    });

    this.rebuildCards();
    return files.length;
  }

  openLightbox(idx) {
    if (!this.lightbox || !this.photos.length) return;
    this.lightboxIndex = (idx + this.photos.length) % this.photos.length;
    const item = this.photos[this.lightboxIndex];
    this.lightboxImg.src = item.src;
    this.lightboxCap.textContent = item.caption;
    if (this.btnDownload) {
      this.btnDownload.href = item.src;
      this.btnDownload.download = `ky-niem-${this.lightboxIndex + 1}.jpg`;
    }
    this.lightbox.classList.remove("hidden");
  }

  stepLightbox(dir) {
    this.openLightbox(this.lightboxIndex + dir);
  }

  closeLightbox() {
    if (this.lightbox) {
      this.lightbox.classList.add("hidden");
    }
  }

  setActive(flag) {
    this.active = flag;
    this.stageEl.classList.toggle("hidden", !flag);
    if (!flag) {
      this.closeLightbox();
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      return;
    }

    this.lastTs = 0;
    if (!this.rafId) {
      const loop = (ts) => {
        if (!this.active) return;
        this.render(ts);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  render(ts) {
    if (!this.lastTs) this.lastTs = ts;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    if (!this.isDragging) {
      this.angle += dt * 0.34;
      this.targetAngleOffset += this.dragVelocity;
      this.dragVelocity *= 0.92;
    }

    const totalAngle = this.angle + this.targetAngleOffset;
    const count = this.cards.length;
    if (!count) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;
    const rx = Math.min(isMobile ? vw * 0.34 : 330, vw * 0.35);
    const ryTilt = isMobile ? 22 : 34;

    for (let i = 0; i < count; i++) {
      const card = this.cards[i];
      const theta = totalAngle + (i / count) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta); // 1 = frontmost, -1 = backmost

      const depthNorm = (cosT + 1) * 0.5; // 0..1
      const tx = sinT * rx;
      const ty = -cosT * ryTilt + Math.sin(ts * 0.0016 + i * 1.9) * 8;
      const scale = 0.66 + depthNorm * 0.42;
      const rotY = -sinT * 24;
      const alpha = 0.42 + depthNorm * 0.58;
      const blurPx = depthNorm < 0.35 ? (0.35 - depthNorm) * 4.2 : 0;

      card.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) perspective(900px) rotateY(${rotY.toFixed(1)}deg)`;
      card.style.opacity = alpha.toFixed(3);
      card.style.zIndex = String(Math.round(depthNorm * 100));
      card.style.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : "none";
      card.classList.toggle("is-front", depthNorm > 0.78);
    }
  }
}

window.CosmicMemoriesGallery = CosmicMemoriesGallery;
