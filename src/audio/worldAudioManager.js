import { soundtrack } from './soundtrackManager';
import { trackMedia } from './temporaryMute';

/**
 * Shared persistent audio controller exclusively for Section 12 — Our Little World.
 * Guarantees only one audio instance exists and never overlaps the cinematic soundtrack.
 */
class WorldAudioManager {
  constructor() {
    this.audio = null;
    this.url = null;
    this.repeat = true;
    this.volume = 0.65;
    this.listeners = new Set();
  }

  init({ audioUrl, repeat = true, volume = 0.65 } = {}) {
    this.repeat = repeat;
    this.volume = volume;
    if (!audioUrl) return null;

    if (this.audio && this.url === audioUrl) {
      this.audio.loop = this.repeat;
      this.audio.volume = this.volume;
      return this.audio;
    }

    this.stop();
    this.url = audioUrl;
    const audio = new Audio(audioUrl);
    audio.preload = 'metadata';
    audio.loop = this.repeat;
    audio.volume = this.volume;

    const notify = () => this.emit();
    audio.addEventListener('play', notify);
    audio.addEventListener('pause', notify);
    audio.addEventListener('timeupdate', notify);
    audio.addEventListener('loadedmetadata', notify);
    audio.addEventListener('ended', notify);

    this.audio = audio;
    this.untrack = trackMedia(audio);
    this.emit();
    return audio;
  }

  getState() {
    return {
      hasSource: Boolean(this.url),
      isPlaying: Boolean(this.audio && !this.audio.paused),
      currentTime: this.audio ? this.audio.currentTime : 0,
      duration: this.audio && Number.isFinite(this.audio.duration) ? this.audio.duration : 0,
      repeat: this.repeat,
      volume: this.volume,
    };
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  async play() {
    if (!this.audio) return { ok: false, reason: 'NO_SOURCE' };
    // Always silence the cinematic proposal soundtrack before starting Our Little World audio
    soundtrack.stop();
    try {
      await this.audio.play();
      this.emit();
      return { ok: true };
    } catch {
      return { ok: false, reason: 'AUTOPLAY_BLOCKED' };
    }
  }

  pause() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
      this.emit();
    }
  }

  setRepeat(next) {
    this.repeat = Boolean(next);
    if (this.audio) this.audio.loop = this.repeat;
    this.emit();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v)));
    if (this.audio) this.audio.volume = this.volume;
    this.emit();
  }

  seek(timeSec) {
    if (this.audio && Number.isFinite(timeSec)) {
      this.audio.currentTime = Math.max(0, Math.min(this.audio.duration || 0, timeSec));
      this.emit();
    }
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio.src = '';
      this.audio = null;
      this.untrack();
    }
    this.url = null;
    this.emit();
  }
}

export const worldAudio = new WorldAudioManager();
