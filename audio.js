/**
 * Single-track Video Audio Engine ("Nhạc Video Mới") + Interactive Sparkle Chime
 * Plays the original birthday audio directly from the MP4 video,
 * looping 0.02s -> 22.55s cleanly so the TikTok outro jingle is skipped.
 */
class BirthdayAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbBus = null;
    this.streamDest = null;
    this.videoSourceNode = null;
    this.videoGainNode = null;
    this.isPlaying = false;
    this.videoLoopTimer = null;

    this.trackLabel = "Nhạc Video Mới";
    this.loopStartSec = 0.02;
    this.loopEndSec = 22.55;

    this.videoAudio = new Audio("1796505910019_2220321430962950585_6976873621926030779.mp4");
    this.videoAudio.preload = "metadata";
    this.videoAudio.volume = 0.85;
    this.videoAudio.playsInline = true;

    this.videoAudio.addEventListener("timeupdate", () => {
      if (this.isPlaying && this.videoAudio.currentTime >= this.loopEndSec) {
        this.videoAudio.currentTime = this.loopStartSec;
      }
    });

    this.videoAudio.addEventListener("ended", () => {
      if (this.isPlaying) {
        this.videoAudio.currentTime = this.loopStartSec;
        this.videoAudio.play().catch(() => {});
      }
    });
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.52;

      const delayL = this.ctx.createDelay();
      delayL.delayTime.value = 0.24;
      const delayR = this.ctx.createDelay();
      delayR.delayTime.value = 0.36;
      const fbGain = this.ctx.createGain();
      fbGain.gain.value = 0.32;
      const wetFilter = this.ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 2600;

      this.reverbBus = this.ctx.createGain();
      this.reverbBus.gain.value = 0.38;

      this.reverbBus.connect(delayL);
      delayL.connect(delayR);
      delayR.connect(wetFilter);
      wetFilter.connect(fbGain);
      fbGain.connect(delayL);
      wetFilter.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playPianoNote(freq, durationSec = 1.0, volume = 0.14) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.35);

    osc.connect(env);
    env.connect(this.masterGain);
    env.connect(this.reverbBus);

    osc.start(now);
    osc.stop(now + durationSec + 0.45);
  }

  playSparkleChime() {
    this.ensureContext();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        if (this.ctx) {
          this.playPianoNote(freq, 0.55, 0.11);
        }
      }, idx * 75);
    });
  }

  getExportAudioStream() {
    this.ensureContext();
    if (!this.streamDest && typeof this.ctx.createMediaStreamDestination === "function") {
      this.streamDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.streamDest);
    }
    if (!this.videoSourceNode && this.streamDest) {
      try {
        this.videoSourceNode = this.ctx.createMediaElementSource(this.videoAudio);
        this.videoGainNode = this.ctx.createGain();
        this.videoGainNode.gain.value = 1.0;
        this.videoSourceNode.connect(this.videoGainNode);
        this.videoGainNode.connect(this.ctx.destination);
        this.videoGainNode.connect(this.streamDest);
      } catch {
        // Fallback silently if WebView restricts media element routing
      }
    }
    return this.streamDest ? this.streamDest.stream : null;
  }

  getCurrentTrackLabel() {
    return this.trackLabel;
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    if (this.videoAudio.currentTime >= this.loopEndSec || this.videoAudio.currentTime < this.loopStartSec) {
      this.videoAudio.currentTime = this.loopStartSec;
    }
    this.videoAudio.play().catch(() => {});
    this.videoLoopTimer = setInterval(() => {
      if (this.isPlaying && this.videoAudio.currentTime >= this.loopEndSec) {
        this.videoAudio.currentTime = this.loopStartSec;
      }
    }, 60);
  }

  stop() {
    this.isPlaying = false;
    if (this.videoLoopTimer) {
      clearInterval(this.videoLoopTimer);
      this.videoLoopTimer = null;
    }
    this.videoAudio.pause();
  }
}

window.BirthdayAudioEngine = BirthdayAudioEngine;
