document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("scene-canvas");
  const bouquetCanvas = document.getElementById("bouquet-canvas");
  const universe = new ParticleUniverse(canvas);
  let bouquet3D = { active: false, render() {} };
  try {
    bouquet3D = new RoseBouquet3D(bouquetCanvas);
  } catch {
    // Keep page working even if WebGL is disabled in restricted WebViews
  }
  const memories = new CosmicMemoriesGallery(
    document.getElementById("memories-stage"),
    document.getElementById("memories-ring")
  );
  const audio = new BirthdayAudioEngine();

  universe.onRenderFrame = (time, rotY) => {
    bouquet3D.render(time, rotY);
  };

  // Populate blurred code editor backdrop (matching the TikTok video background)
  const sampleCode = `<span class="tok-kw">var</span> Plugin, Particle = (<span class="tok-kw">function</span>() {
  <span class="tok-kw">function</span> <span class="tok-fn">particlesOverlap</span>(p0, p1) {
    <span class="tok-kw">if</span> (p0.x + p0.s &lt; p1.x) <span class="tok-kw">return</span> <span class="tok-num">0</span>;
    <span class="tok-kw">if</span> (p0.x &gt; p1.x + p1.s) <span class="tok-kw">return</span> <span class="tok-num">0</span>;
    <span class="tok-kw">if</span> (p0.y + p0.s &lt; p1.y) <span class="tok-kw">return</span> <span class="tok-num">0</span>;
    <span class="tok-kw">if</span> (p0.y &gt; p1.y + p1.s) <span class="tok-kw">return</span> <span class="tok-num">0</span>;
    <span class="tok-kw">return</span> <span class="tok-num">1</span>;
  }

  <span class="tok-cmt">/**
   * Represents the heart particle plugin.
   * @constructor
   */</span>
  Plugin = (<span class="tok-kw">function</span>() {
    <span class="tok-kw">function</span> <span class="tok-fn">Plugin</span>(element, options) {
      <span class="tok-kw">var</span> _this = <span class="tok-kw">this</span>;

      <span class="tok-prop">_defaults</span> = {
        <span class="tok-prop">responsiveness</span>: <span class="tok-num">null</span>,
        <span class="tok-prop">maxParticles</span>: <span class="tok-num">5200</span>,
        <span class="tok-prop">color</span>: <span class="tok-str">'#6de4ff'</span>,
        <span class="tok-prop">rotateSpeed</span>: <span class="tok-num">0.42</span>,
        <span class="tok-prop">birthdayMode</span>: <span class="tok-kw">true</span>
      };

      <span class="tok-kw">this</span>.<span class="tok-fn">_initScene</span>();
      <span class="tok-kw">this</span>.<span class="tok-fn">_renderParticles</span>();
    }
    <span class="tok-kw">return</span> Plugin;
  })();
})();`;

  document.getElementById("code-lines-left").innerHTML = sampleCode;
  document.getElementById("code-lines-right").innerHTML = sampleCode;

  // Config state (URL params > localStorage > defaults)
  const defaultConfig = {
    name: "Bạn",
    age: "Chúc mừng tuổi mới thật rực rỡ ✨",
    message:
      "Chúc bạn bước sang tuổi mới luôn bình an, rạng rỡ và thật nhiều hạnh phúc.\nMong mọi điều ước hôm nay đều nhẹ nhàng trở thành hiện thực!",
    bg: "cosmos",
    theme: "cyan"
  };

  function loadConfig() {
    const params = new URLSearchParams(window.location.search);
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem("heart_bday_cfg_v6") || "{}");
    } catch {
      saved = {};
    }
    return {
      name: params.get("name") || saved.name || defaultConfig.name,
      age: params.get("age") || saved.age || defaultConfig.age,
      message: params.get("msg") || saved.message || defaultConfig.message,
      bg: params.get("bg") || saved.bg || defaultConfig.bg,
      theme: params.get("theme") || saved.theme || defaultConfig.theme
    };
  }

  let config = loadConfig();

  // DOM Elements
  const badgeText = document.getElementById("scene-badge-text");
  const birthdayCard = document.getElementById("birthday-card");
  const cardNameEl = document.getElementById("card-name");
  const cardAgeEl = document.getElementById("card-age-line");
  const cardMsgEl = document.getElementById("card-message");
  const wishAvatarBtn = document.getElementById("wish-avatar-btn");
  const wishAvatarImg = document.getElementById("wish-avatar-img");

  const dockItems = Array.from(document.querySelectorAll(".dock-item"));
  const btnBlowCandle = document.getElementById("btn-blow-candle");
  const btnMicBlow = document.getElementById("btn-mic-blow");
  const btnFireworks = document.getElementById("btn-fireworks");
  const btnBouquetSparkle = document.getElementById("btn-bouquet-sparkle");
  const btnAddPhotos = document.getElementById("btn-add-photos");
  const btnMemoriesSparkle = document.getElementById("btn-memories-sparkle");
  const inputMemoryFiles = document.getElementById("input-memory-files");

  const btnAutoStory = document.getElementById("btn-auto-story");
  const btnExportVideo = document.getElementById("btn-export-video");
  const btnMusic = document.getElementById("btn-music");
  const musicIcon = document.getElementById("music-icon");
  const btnCustomize = document.getElementById("btn-customize");
  const btnHideUi = document.getElementById("btn-hide-ui");
  const btnShowUi = document.getElementById("btn-show-ui");

  const modal = document.getElementById("customize-modal");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const customizeForm = document.getElementById("customize-form");
  const inputName = document.getElementById("input-name");
  const inputAge = document.getElementById("input-age");
  const inputMessage = document.getElementById("input-message");
  const inputBg = document.getElementById("input-bg");
  const inputTheme = document.getElementById("input-theme");
  const btnCopyLink = document.getElementById("btn-copy-link");

  const btnSendWish = document.getElementById("btn-send-wish");
  const btnReplayCake = document.getElementById("btn-replay-cake");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }

  let typewriterTimer = null;
  function runTypewriter(text) {
    clearInterval(typewriterTimer);
    cardMsgEl.textContent = "";
    let idx = 0;
    typewriterTimer = setInterval(() => {
      cardMsgEl.textContent += text.charAt(idx);
      idx++;
      if (idx >= text.length) {
        clearInterval(typewriterTimer);
      }
    }, 26);
  }

  function applyConfig(nextConfig) {
    config = { ...config, ...nextConfig };
    try {
      localStorage.setItem("heart_bday_cfg_v6", JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }

    document.body.classList.remove("bg-code", "bg-cosmos", "theme-cyan", "theme-rose", "theme-gold", "theme-violet");
    document.body.classList.add(`bg-${config.bg}`, `theme-${config.theme}`);

    universe.setTheme(config.theme);
    universe.setRecipientName(config.name);

    cardNameEl.textContent = config.name;
    cardAgeEl.textContent = config.age;
    if (universe.scene === "card") {
      runTypewriter(config.message);
    }
  }

  const sceneLabels = {
    heart: "Trái Tim 3D",
    cake: "Sinh Nhật & Chúc Mừng",
    card: "Lời Chúc Sinh Nhật",
    bouquet: "Bó Hoa Hồng 3D",
    memories: "Album Kỷ Niệm 3D"
  };

  let micStream = null;
  let micRaf = null;
  function stopMicListening() {
    if (micRaf) cancelAnimationFrame(micRaf);
    micRaf = null;
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    btnMicBlow.classList.remove("listening");
    btnMicBlow.textContent = "🎙️ Thổi Bằng Micro";
  }

  const wishPhotos = [
    "572354632_18114598603543568_1058780734672214687_n.jpg",
    "532017515_18107002981543568_8867015779668176603_n.jpg",
    "509732177_720357650484756_2329037092745095495_n.jpg"
  ];
  let wishPhotoIdx = 0;
  let wishPhotoTimer = null;

  function setWishAvatarPhoto(nextIdx) {
    if (!wishAvatarImg || !wishPhotos.length) return;
    wishPhotoIdx = (nextIdx + wishPhotos.length) % wishPhotos.length;
    const nextSrc = wishPhotos[wishPhotoIdx];
    wishAvatarImg.classList.add("is-switching");
    setTimeout(() => {
      wishAvatarImg.src = nextSrc;
      wishAvatarImg.classList.remove("is-switching");
    }, 160);
  }

  function startWishAvatarCycle() {
    clearInterval(wishPhotoTimer);
    setWishAvatarPhoto(wishPhotoIdx);
    wishPhotoTimer = setInterval(() => {
      if (universe.scene === "card") {
        setWishAvatarPhoto(wishPhotoIdx + 1);
      }
    }, 4200);
  }

  function stopWishAvatarCycle() {
    clearInterval(wishPhotoTimer);
    wishPhotoTimer = null;
  }

  if (wishAvatarBtn) {
    wishAvatarBtn.addEventListener("click", () => {
      setWishAvatarPhoto(wishPhotoIdx + 1);
      if (audio.isPlaying) audio.playSparkleChime();
    });
  }

  function switchScene(sceneName) {
    stopMicListening();
    dockItems.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.scene === sceneName);
    });
    badgeText.textContent = sceneLabels[sceneName] || "Trái Tim 3D";

    if (sceneName === "cake") {
      universe.relightCandles();
    }

    universe.assignTargets(sceneName);

    btnBlowCandle.classList.toggle("hidden", sceneName !== "cake");
    btnMicBlow.classList.toggle("hidden", sceneName !== "cake");
    btnFireworks.classList.toggle("hidden", sceneName !== "cake");
    btnBouquetSparkle.classList.toggle("hidden", sceneName !== "bouquet");
    btnAddPhotos.classList.toggle("hidden", sceneName !== "memories");
    btnMemoriesSparkle.classList.toggle("hidden", sceneName !== "memories");

    const isBouquet = sceneName === "bouquet";
    bouquet3D.active = isBouquet;
    bouquetCanvas.classList.toggle("hidden", !isBouquet);

    memories.setActive(sceneName === "memories");

    if (sceneName === "card") {
      birthdayCard.classList.remove("hidden");
      runTypewriter(config.message);
      startWishAvatarCycle();
      universe.launchFirework();
    } else {
      birthdayCard.classList.add("hidden");
      stopWishAvatarCycle();
    }

    if (sceneName === "memories") {
      setTimeout(() => universe.launchFirework(-160, -140), 400);
      setTimeout(() => universe.launchFirework(160, -140), 750);
    }

    if (sceneName === "cake") {
      setTimeout(() => universe.launchFirework(), 450);
      setTimeout(() => universe.launchFirework(), 950);
    }

    if (sceneName === "bouquet") {
      setTimeout(() => universe.spawnFloatingPetalBurst(), 650);
    }
  }

  dockItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      stopAutoStory();
      switchScene(btn.dataset.scene);
    });
  });

  // Pointer drag to rotate any 3D object + click fireworks in celebratory scenes
  let dragStartX = 0;
  let isDragging = false;
  let movedDist = 0;

  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    movedDist = 0;
    dragStartX = e.clientX;
    universe.pointer.down = true;
  });

  window.addEventListener("pointermove", (e) => {
    universe.pointer.x = e.clientX;
    universe.pointer.y = e.clientY;
    universe.pointer.active = true;
    if (isDragging) {
      const dx = e.clientX - dragStartX;
      movedDist += Math.abs(dx);
      universe.pointer.targetDragRotY += dx * 0.008;
      dragStartX = e.clientX;
    }
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
    universe.pointer.down = false;
  });

  canvas.addEventListener("mouseleave", () => {
    universe.pointer.active = false;
  });

  canvas.addEventListener("click", (e) => {
    if (movedDist > 8) return;
    if (universe.scene === "heart") {
      universe.triggerHeartSurge();
      if (audio.isPlaying) audio.playSparkleChime();
    } else if (universe.scene === "cake" || universe.scene === "card") {
      const x = e.clientX - window.innerWidth / 2;
      const y = e.clientY - window.innerHeight * 0.45;
      universe.launchFirework(x, y);
    } else if (universe.scene === "bouquet") {
      universe.spawnFloatingPetalBurst();
      if (audio.isPlaying) audio.playSparkleChime();
    }
  });

  function handleBlowOut() {
    if (universe.blowOutCandles()) {
      audio.playSparkleChime();
      showToast("🎂 Điều ước đã được gửi đi! Chúc mừng sinh nhật!");
      stopMicListening();
    } else {
      universe.relightCandles();
      showToast("🕯️ Đã thắp lại nến sinh nhật!");
    }
  }

  btnBlowCandle.addEventListener("click", handleBlowOut);

  btnMicBlow.addEventListener("click", async () => {
    if (micStream) {
      stopMicListening();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Trình duyệt không hỗ trợ micro — hãy bấm 'Nhấn Để Thổi Nến'");
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const actx = new (window.AudioContext || window.webkitAudioContext)();
      const src = actx.createMediaStreamSource(micStream);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      btnMicBlow.classList.add("listening");
      btnMicBlow.textContent = "🎙️ Hãy thổi vào micro...";

      const checkBlow = () => {
        if (!micStream) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        if (avg > 48 && universe.candlesLit) {
          handleBlowOut();
          actx.close().catch(() => {});
          return;
        }
        micRaf = requestAnimationFrame(checkBlow);
      };
      checkBlow();
    } catch {
      showToast("Không thể truy cập micro — bạn có thể bấm 'Nhấn Để Thổi Nến'");
    }
  });

  btnFireworks.addEventListener("click", () => {
    universe.launchFirework();
    setTimeout(() => universe.launchFirework(), 220);
    audio.playSparkleChime();
  });

  btnBouquetSparkle.addEventListener("click", () => {
    universe.spawnFloatingPetalBurst();
    audio.playSparkleChime();
    showToast("🌹 Tặng bạn bó hoa hồng rực rỡ ngày sinh nhật!");
  });

  btnAddPhotos.addEventListener("click", () => {
    inputMemoryFiles.click();
  });

  inputMemoryFiles.addEventListener("change", (e) => {
    const added = memories.addFiles(e.target.files);
    if (added > 0) {
      audio.playSparkleChime();
      showToast(`📷 Đã thêm ${added} ảnh mới vào vòng kỷ niệm 3D!`);
    }
    e.target.value = "";
  });

  btnMemoriesSparkle.addEventListener("click", () => {
    universe.launchFirework(-180, -120);
    setTimeout(() => universe.launchFirework(180, -120), 220);
    audio.playSparkleChime();
  });

  btnSendWish.addEventListener("click", () => {
    universe.launchFirework();
    setTimeout(() => universe.launchFirework(), 250);
    setTimeout(() => universe.launchFirework(), 500);
    audio.playSparkleChime();
    showToast("✨ Điều ước sinh nhật đã bay lên bầu trời!");
  });

  btnReplayCake.addEventListener("click", () => {
    stopAutoStory();
    switchScene("cake");
  });

  btnMusic.addEventListener("click", () => {
    const playing = audio.toggle();
    musicIcon.textContent = playing ? "🔊" : "🔇";
    btnMusic.classList.toggle("active", playing);
    showToast(playing ? `🎵 Đang phát: ${audio.getCurrentTrackLabel()}` : "🔇 Đã tắt nhạc");
  });

  let storyTimers = [];
  let isAutoStory = false;

  function stopAutoStory() {
    isAutoStory = false;
    storyTimers.forEach((id) => clearTimeout(id));
    storyTimers = [];
    btnAutoStory.classList.remove("active");
  }

  function startAutoStory() {
    stopAutoStory();
    isAutoStory = true;
    btnAutoStory.classList.add("active");

    if (!audio.isPlaying) {
      audio.start();
      musicIcon.textContent = "🔊";
      btnMusic.classList.add("active");
    }

    switchScene("heart");
    storyTimers.push(setTimeout(() => switchScene("cake"), 5000));
    storyTimers.push(setTimeout(() => universe.blowOutCandles(), 10500));
    storyTimers.push(setTimeout(() => switchScene("card"), 14500));
    storyTimers.push(setTimeout(() => switchScene("bouquet"), 20500));
    storyTimers.push(setTimeout(() => switchScene("memories"), 26000));
    storyTimers.push(
      setTimeout(() => {
        isAutoStory = false;
        btnAutoStory.classList.remove("active");
      }, 32500)
    );
  }

  btnAutoStory.addEventListener("click", () => {
    if (isAutoStory) {
      stopAutoStory();
      showToast("Đã dừng Auto Story");
    } else {
      startAutoStory();
    }
  });

  const mobileExportModal = document.getElementById("mobile-export-modal");
  const btnCloseMobileExport = document.getElementById("btn-close-mobile-export");
  const btnMobileCleanPlay = document.getElementById("btn-mobile-clean-play");
  const btnDirectVideoDl = document.getElementById("btn-direct-video-dl");

  if (btnCloseMobileExport && mobileExportModal) {
    btnCloseMobileExport.addEventListener("click", () => mobileExportModal.classList.add("hidden"));
    mobileExportModal.addEventListener("click", (e) => {
      if (e.target === mobileExportModal) mobileExportModal.classList.add("hidden");
    });
  }

  let cleanPlayTimer = null;
  if (btnMobileCleanPlay && mobileExportModal) {
    btnMobileCleanPlay.addEventListener("click", () => {
      mobileExportModal.classList.add("hidden");
      clearTimeout(cleanPlayTimer);
      document.body.classList.add("recording-clean");
      audio.stop();
      audio.start();
      musicIcon.textContent = "🔊";
      btnMusic.classList.add("active");
      startAutoStory();
      cleanPlayTimer = setTimeout(() => {
        document.body.classList.remove("recording-clean");
        stopAutoStory();
        showToast("✨ Đã chạy xong 5 phần! Bạn tắt quay màn hình để lưu video nhé.");
      }, 33200);
    });
  }

  async function openMobileExportModal() {
    if (!mobileExportModal) return;
    mobileExportModal.classList.remove("hidden");
    if (btnDirectVideoDl && location.protocol !== "file:") {
      for (const fileName of ["chuc-mung-sinh-nhat.mp4", "chuc-mung-sinh-nhat.webm"]) {
        try {
          const res = await fetch(fileName, { method: "HEAD" });
          if (res.ok) {
            btnDirectVideoDl.href = fileName;
            btnDirectVideoDl.download = fileName;
            btnDirectVideoDl.classList.remove("hidden");
            break;
          }
        } catch {
          // Ignore if no pre-rendered video file is hosted
        }
      }
    }
  }

  const exportProgressPill = document.getElementById("export-progress-pill");
  const exportProgressText = document.getElementById("export-progress-text");
  const btnCancelExport = document.getElementById("btn-cancel-export");

  const videoReadyModal = document.getElementById("video-ready-modal");
  const btnCloseVideoReady = document.getElementById("btn-close-video-ready");
  const videoReadyInfo = document.getElementById("video-ready-info");
  const videoReadyPreview = document.getElementById("video-ready-preview");
  const btnSaveReadyVideo = document.getElementById("btn-save-ready-video");
  const btnShareReadyVideo = document.getElementById("btn-share-ready-video");
  const zaloDlTip = document.getElementById("zalo-dl-tip");

  let readyVideoBlobUrl = null;
  let readyVideoFile = null;

  function closeVideoReadyModal() {
    if (videoReadyModal) videoReadyModal.classList.add("hidden");
  }

  if (btnCloseVideoReady && videoReadyModal) {
    btnCloseVideoReady.addEventListener("click", closeVideoReadyModal);
    videoReadyModal.addEventListener("click", (e) => {
      if (e.target === videoReadyModal) closeVideoReadyModal();
    });
  }

  if (btnShareReadyVideo) {
    btnShareReadyVideo.addEventListener("click", async () => {
      if (!readyVideoFile || !navigator.share) return;
      try {
        await navigator.share({
          files: [readyVideoFile],
          title: "Quà Sinh Nhật"
        });
      } catch {
        // User dismissed share sheet
      }
    });
  }

  const exporter =
    typeof DirectVideoExporter !== "undefined"
      ? new DirectVideoExporter({
          sceneCanvas: canvas,
          bouquetCanvas,
          audio,
          getState: () => ({
            scene: universe.scene,
            config,
            wishPhotoSrc: wishPhotos[wishPhotoIdx],
            cardText: cardMsgEl.textContent,
            memories: {
              photos: memories.photos,
              angle: memories.angle + memories.targetAngleOffset
            },
            accent: getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#6de4ff"
          })
        })
      : null;

  if (btnCancelExport && exporter) {
    btnCancelExport.addEventListener("click", () => {
      exporter.cancel();
      document.body.classList.remove("recording-clean");
      if (exportProgressPill) exportProgressPill.classList.add("hidden");
      stopAutoStory();
      showToast("Đã hủy xuất video");
    });
  }

  function showReadyVideo(result) {
    if (readyVideoBlobUrl) {
      URL.revokeObjectURL(readyVideoBlobUrl);
      readyVideoBlobUrl = null;
    }
    readyVideoBlobUrl = URL.createObjectURL(result.blob);
    readyVideoFile = new File([result.blob], result.fileName, { type: result.mimeType });
    const sizeMb = (result.blob.size / (1024 * 1024)).toFixed(1);

    if (videoReadyInfo) {
      videoReadyInfo.textContent = `Đã hoàn tất video (${sizeMb} MB, định dạng ${result.fileName.endsWith(".mp4") ? "MP4" : "WebM"}) gồm đủ 5 phần, ảnh kỷ niệm & nhạc nền.`;
    }
    if (videoReadyPreview) {
      videoReadyPreview.src = readyVideoBlobUrl;
    }
    if (zaloDlTip) {
      const isInAppBrowser = /Zalo|FBAN|FBAV|Messenger|Instagram|Line/i.test(navigator.userAgent);
      zaloDlTip.style.borderColor = isInAppBrowser ? "var(--accent)" : "rgba(255,255,255,0.12)";
    }
    if (btnSaveReadyVideo) {
      btnSaveReadyVideo.href = readyVideoBlobUrl;
      btnSaveReadyVideo.download = result.fileName;
    }
    if (btnShareReadyVideo) {
      const canShareFile =
        typeof navigator.canShare === "function" && navigator.canShare({ files: [readyVideoFile] });
      btnShareReadyVideo.classList.toggle("hidden", !canShareFile);
    }
    if (videoReadyModal) {
      videoReadyModal.classList.remove("hidden");
    }

    // Also auto-trigger download on desktop & Android Chrome
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (!isIOS && btnSaveReadyVideo) {
      btnSaveReadyVideo.click();
    }
  }

  let hostedVideoFile = null;
  if (location.protocol !== "file:") {
    fetch("chuc-mung-sinh-nhat.mp4", { method: "HEAD" })
      .then((res) => {
        if (res.ok) hostedVideoFile = "chuc-mung-sinh-nhat.mp4";
      })
      .catch(() => {});
  }

  function showHostedVideo(fileName) {
    if (videoReadyInfo) {
      videoReadyInfo.textContent =
        "Video sinh nhật đã sẵn sàng! Bấm tải thẳng về máy hoặc lưu vào Thư viện Ảnh.";
    }
    if (videoReadyPreview) {
      videoReadyPreview.src = fileName;
    }
    if (btnSaveReadyVideo) {
      btnSaveReadyVideo.href = fileName;
      btnSaveReadyVideo.download = fileName;
    }
    if (zaloDlTip) {
      const isInAppBrowser = /Zalo|FBAN|FBAV|Messenger|Instagram|Line/i.test(navigator.userAgent);
      zaloDlTip.style.borderColor = isInAppBrowser ? "var(--accent)" : "rgba(255,255,255,0.12)";
    }
    if (videoReadyModal) {
      videoReadyModal.classList.remove("hidden");
    }

    if (btnShareReadyVideo && typeof navigator.share === "function") {
      fetch(fileName)
        .then((r) => r.blob())
        .then((blob) => {
          readyVideoFile = new File([blob], fileName, { type: "video/mp4" });
          const canShareFile =
            typeof navigator.canShare === "function" && navigator.canShare({ files: [readyVideoFile] });
          btnShareReadyVideo.classList.toggle("hidden", !canShareFile);
        })
        .catch(() => {
          btnShareReadyVideo.classList.add("hidden");
        });
    }

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (!isIOS && btnSaveReadyVideo) {
      btnSaveReadyVideo.click();
    }
  }

  if (btnExportVideo) {
    let activeRecorder = null;
    let exportStopTimer = null;

    btnExportVideo.addEventListener("click", async () => {
      if (hostedVideoFile) {
        showHostedVideo(hostedVideoFile);
        return;
      }

      if (activeRecorder && activeRecorder.state === "recording") {
        activeRecorder.stop();
        return;
      }

      if (exporter && exporter.isRecording) {
        return;
      }

      // Direct composite exporter works natively on iPhone, Android & PC over HTTP/HTTPS
      if (exporter && DirectVideoExporter.isSupported() && location.protocol !== "file:") {
        audio.ensureContext();
        document.body.classList.add("recording-clean");
        if (exportProgressPill) exportProgressPill.classList.remove("hidden");
        if (exportProgressText) exportProgressText.textContent = "Đang xuất video... 0%";

        audio.stop();
        audio.start();
        musicIcon.textContent = "🔊";
        btnMusic.classList.add("active");
        startAutoStory();

        exporter.startExport({
          durationMs: 33500,
          onProgress: (pct) => {
            if (exportProgressText) {
              exportProgressText.textContent = `Đang xuất video... ${Math.round(pct * 100)}%`;
            }
          },
          onComplete: (result) => {
            document.body.classList.remove("recording-clean");
            if (exportProgressPill) exportProgressPill.classList.add("hidden");
            stopAutoStory();
            showReadyVideo(result);
          },
          onError: () => {
            document.body.classList.remove("recording-clean");
            if (exportProgressPill) exportProgressPill.classList.add("hidden");
            stopAutoStory();
            openMobileExportModal();
          }
        });
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        openMobileExportModal();
        return;
      }

      try {
        showToast("Chọn 'Thẻ hiện tại (This Tab)' & bật 'Chia sẻ âm thanh của thẻ' để xuất video có nhạc...");
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 60 },
          audio: true,
          preferCurrentTab: true,
          selfBrowserSurface: "include"
        });

        const mimeCandidates = [
          "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
          "video/mp4",
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm"
        ];
        const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
        const chunks = [];
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8000000 })
          : new MediaRecorder(stream);

        activeRecorder = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        const cleanup = () => {
          clearTimeout(exportStopTimer);
          exportStopTimer = null;
          document.body.classList.remove("recording-clean");
          stream.getTracks().forEach((t) => t.stop());
          activeRecorder = null;
        };

        recorder.onstop = () => {
          cleanup();
          stopAutoStory();
          if (chunks.length) {
            const isMp4 = (recorder.mimeType || "").includes("mp4");
            const blob = new Blob(chunks, { type: recorder.mimeType || (isMp4 ? "video/mp4" : "video/webm") });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `chuc-mung-sinh-nhat.${isMp4 ? "mp4" : "webm"}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            showToast("✅ Đã xuất và tải file video về máy!");
          }
        };

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.onended = () => {
            if (recorder.state === "recording") {
              recorder.stop();
            } else {
              cleanup();
            }
          };
        }

        document.body.classList.add("recording-clean");
        audio.stop();
        audio.start();
        musicIcon.textContent = "🔊";
        btnMusic.classList.add("active");
        startAutoStory();

        recorder.start(250);
        exportStopTimer = setTimeout(() => {
          if (recorder.state === "recording") {
            recorder.stop();
          }
        }, 33200);
      } catch (err) {
        document.body.classList.remove("recording-clean");
        if (err && err.name !== "AbortError" && err.name !== "NotAllowedError") {
          showToast("Không thể quay tab — bạn có thể dùng Win + Alt + R rồi bấm 👁 Ẩn UI + ▶ Auto Story!");
        }
      }
    });
  }

  btnHideUi.addEventListener("click", () => {
    document.body.classList.add("ui-hidden");
    btnShowUi.classList.remove("hidden");
  });

  btnShowUi.addEventListener("click", () => {
    document.body.classList.remove("ui-hidden");
    btnShowUi.classList.add("hidden");
  });

  btnCustomize.addEventListener("click", () => {
    inputName.value = config.name;
    inputAge.value = config.age;
    inputMessage.value = config.message;
    inputBg.value = config.bg;
    inputTheme.value = config.theme;
    modal.classList.remove("hidden");
  });

  btnCloseModal.addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  customizeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    applyConfig({
      name: inputName.value.trim() || defaultConfig.name,
      age: inputAge.value.trim() || defaultConfig.age,
      message: inputMessage.value.trim() || defaultConfig.message,
      bg: inputBg.value,
      theme: inputTheme.value
    });
    modal.classList.add("hidden");
    showToast("✅ Đã cập nhật giao diện & lời chúc!");
  });

  btnCopyLink.addEventListener("click", async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("name", inputName.value.trim() || config.name);
    url.searchParams.set("age", inputAge.value.trim() || config.age);
    url.searchParams.set("msg", inputMessage.value.trim() || config.message);
    url.searchParams.set("bg", inputBg.value);
    url.searchParams.set("theme", inputTheme.value);
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast("🔗 Đã copy link sinh nhật để gửi tặng!");
    } catch {
      showToast("Không thể tự copy, hãy copy URL trên thanh địa chỉ.");
    }
  });

  applyConfig(config);
  switchScene("heart");
  universe.start();
});
