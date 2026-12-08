import type { CefrLevel } from "@/types/content";
import { MAP_BGM_TRACKS, midiToHz, type DrumHit, type MapBgmTrack } from "./bgm-tracks";

/**
 * Bộ phát nhạc nền đấu trường đa lớp (Web Audio API lookahead scheduler).
 * - Không cần tải file MP3 nặng, không vi phạm bản quyền, chạy offline/tunnel tức thì.
 * - Có bộ lọc ấm + echo nhẹ kiểu phòng hòa nhạc, fade-in/fade-out êm tai.
 */

const LOOKAHEAD_SEC = 0.14;
const TICK_MS = 45;
const DEFAULT_VOLUME = 0.42;

class BattleBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private busFilter: BiquadFilterNode | null = null;
  private echoDelay: DelayNode | null = null;
  private echoFeedback: GainNode | null = null;
  private echoWet: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeLevel: CefrLevel | null = null;
  private playing = false;
  private stepIndex = 0;
  private nextStepTime = 0;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private stopTimerId: ReturnType<typeof setTimeout> | null = null;
  private volume = DEFAULT_VOLUME;
  private ducked = false;
  private unlockBound = false;
  private visibilityBound = false;
  private unlockHandler: (() => void) | null = null;

  getContext(): AudioContext | null {
    return this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx && this.ctx.state !== "closed") return this.ctx;

    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 4200;
      filter.Q.value = 0.6;

      // Echo nhẹ tạo độ sâu không gian RPG
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.25;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.22;
      const wet = ctx.createGain();
      wet.gain.value = 0.15;

      filter.connect(master);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.busFilter = filter;
      this.echoDelay = delay;
      this.echoFeedback = feedback;
      this.echoWet = wet;
      this.noiseBuffer = this.buildNoiseBuffer(ctx);
      this.bindVisibility();
      return ctx;
    } catch {
      return null;
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === "undefined") return;
    this.visibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      this.ducked = document.hidden;
      if (!document.hidden && this.playing && this.ctx && this.ctx.state !== "running") {
        void this.ctx.resume().catch(() => undefined);
      }
      if (this.playing) this.applyMasterGain(0.18);
    });
  }

  /** Phát 1 mẫu im lặng để mở khóa Web Audio trên iOS Safari / Android WebView. */
  private primeSilentBuffer(ctx: AudioContext): void {
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Bỏ qua nếu trình duyệt chưa cho phép
    }
  }

  private unbindUnlock(): void {
    if (!this.unlockBound || !this.unlockHandler || typeof window === "undefined") return;
    const events: Array<keyof WindowEventMap> = ["touchstart", "touchend", "click", "pointerdown", "keydown"];
    for (const ev of events) {
      window.removeEventListener(ev, this.unlockHandler, true);
    }
    this.unlockBound = false;
    this.unlockHandler = null;
  }

  private bindUnlockOnce(): void {
    if (this.unlockBound || typeof window === "undefined") return;
    this.unlockBound = true;
    const resume = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.primeSilentBuffer(ctx);
      if (ctx.state !== "running") {
        void ctx
          .resume()
          .then(() => {
            if (this.ctx && this.ctx.state === "running") {
              this.unbindUnlock();
              if (this.playing) {
                this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.04);
                this.applyMasterGain(0.28);
              }
            }
          })
          .catch(() => undefined);
      } else {
        this.unbindUnlock();
      }
    };
    this.unlockHandler = resume;
    const events: Array<keyof WindowEventMap> = ["touchstart", "touchend", "click", "pointerdown", "keydown"];
    for (const ev of events) {
      window.addEventListener(ev, resume, { capture: true, passive: true });
    }
  }

  private targetGain(): number {
    if (!this.playing) return 0.0001;
    return Math.max(0.0001, this.volume * (this.ducked ? 0.25 : 1));
  }

  private applyMasterGain(rampSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(this.targetGain(), now + rampSec);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.primeSilentBuffer(ctx);
    if (ctx.state !== "running") {
      void ctx
        .resume()
        .then(() => {
          if (this.ctx && this.ctx.state === "running") {
            this.unbindUnlock();
            if (this.playing) {
              this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.04);
              this.applyMasterGain(0.25);
            }
          }
        })
        .catch(() => undefined);
      this.bindUnlockOnce();
    } else {
      this.unbindUnlock();
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.playing) this.applyMasterGain(0.12);
  }

  getActiveLevel(): CefrLevel | null {
    return this.playing ? this.activeLevel : null;
  }

  start(level: CefrLevel): void {
    if (this.stopTimerId) {
      clearTimeout(this.stopTimerId);
      this.stopTimerId = null;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const alreadySame = this.playing && this.activeLevel === level;
    if (alreadySame) {
      if (ctx.state !== "running") {
        void ctx.resume().catch(() => undefined);
        this.bindUnlockOnce();
      }
      this.applyMasterGain(0.25);
      return;
    }

    const track = MAP_BGM_TRACKS[level];
    this.activeLevel = level;
    this.playing = true;
    this.stepIndex = 0;

    if (this.echoDelay && this.echoWet) {
      const now = ctx.currentTime;
      this.echoDelay.delayTime.setValueAtTime(track.echoTime, now);
      this.echoWet.gain.setValueAtTime(track.echoWet, now);
    }

    if (ctx.state !== "running") {
      void ctx.resume().catch(() => undefined);
      this.bindUnlockOnce();
    }

    this.nextStepTime = ctx.currentTime + 0.05;
    this.applyMasterGain(0.38);

    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this.schedulerTick(), TICK_MS);
    this.schedulerTick();
  }

  stop(fadeMs = 320): void {
    if (!this.playing && !this.timerId) return;
    this.playing = false;

    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }

    if (this.ctx && this.masterGain) {
      const fadeSec = Math.max(0.04, fadeMs / 1000);
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    }

    if (this.stopTimerId) clearTimeout(this.stopTimerId);
    this.stopTimerId = setTimeout(() => {
      if (!this.playing) this.activeLevel = null;
      this.stopTimerId = null;
    }, fadeMs + 40);
  }

  private schedulerTick(): void {
    if (!this.playing || !this.ctx || !this.activeLevel) return;
    if (this.ctx.state !== "running") return;

    const track = MAP_BGM_TRACKS[this.activeLevel];
    const stepSec = 60 / track.bpm / 2; // 1 bước = nốt móc đơn (1/8)

    // Tránh dồn nốt khi trình duyệt vừa đánh thức tab nền
    if (this.nextStepTime < this.ctx.currentTime - 0.25) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < this.ctx.currentTime + LOOKAHEAD_SEC) {
      this.scheduleStep(track, this.stepIndex, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIndex = (this.stepIndex + 1) % track.stepsPerLoop;
    }
  }

  private scheduleStep(track: MapBgmTrack, step: number, time: number, stepSec: number): void {
    const leadNote = track.lead[step];
    if (leadNote !== null && leadNote !== undefined) {
      // Kéo dài nốt mượt hơn nếu bước ngay sau là dấu lặng
      const nextRest = track.lead[(step + 1) % track.stepsPerLoop] === null;
      const dur = stepSec * (nextRest ? 1.75 : 0.92);
      this.playTone(
        midiToHz(leadNote),
        time,
        dur,
        track.leadWave,
        track.leadGain,
        track.leadCutoff,
        0.018,
      );
      // Thêm hòa âm chuông nhẹ cho map B1 (Sân Thư Viện Cổ)
      if (track.level === "B1") {
        this.playTone(midiToHz(leadNote + 12), time, Math.min(dur, 0.28), "sine", 0.025, 3400, 0.008);
      }
    }

    const arpNote = track.arp[step];
    if (arpNote !== null && arpNote !== undefined) {
      this.playTone(
        midiToHz(arpNote),
        time,
        stepSec * 0.72,
        track.arpWave,
        track.arpGain,
        track.arpCutoff,
        0.008,
      );
    }

    const bassNote = track.bass[step];
    if (bassNote !== null && bassNote !== undefined) {
      const nextRest = track.bass[(step + 1) % track.stepsPerLoop] === null;
      const dur = stepSec * (nextRest ? 1.65 : 0.85);
      this.playTone(
        midiToHz(bassNote),
        time,
        dur,
        track.bassWave,
        track.bassGain,
        track.bassWave === "sawtooth" ? 560 : 900,
        0.012,
      );
    }

    const pad = track.pads[step];
    if (pad) {
      const dur = stepSec * pad.durationSteps * 0.96;
      const gainEach = (pad.gain ?? 0.03) / Math.max(1, pad.notes.length * 0.65);
      for (const n of pad.notes) {
        this.playPad(midiToHz(n), time, dur, gainEach);
      }
    }

    const drum = track.drums[step];
    if (drum) {
      this.playDrum(drum, time);
    }
  }

  private playTone(
    freq: number,
    start: number,
    duration: number,
    wave: OscillatorType,
    peakGain: number,
    cutoffHz: number,
    attackSec: number,
  ): void {
    if (!this.ctx || !this.busFilter) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffHz, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakGain, start + Math.min(attackSec, duration * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.busFilter);

    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private playPad(freq: number, start: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.busFilter) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);

    const attack = Math.min(0.28, duration * 0.3);
    const release = Math.min(0.35, duration * 0.35);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakGain, start + attack);
    env.gain.setValueAtTime(peakGain, Math.max(start + attack, start + duration - release));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(this.busFilter);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  private playDrum(hit: Exclude<DrumHit, null>, start: number): void {
    if (!this.ctx || !this.busFilter) return;

    if (hit === "K") {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(125, start);
      osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
      env.gain.setValueAtTime(0.14, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
      osc.connect(env);
      env.connect(this.busFilter);
      osc.start(start);
      osc.stop(start + 0.15);
      return;
    }

    if (hit === "W" || hit === "T") {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "triangle";
      const base = hit === "W" ? 680 : 1240;
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 0.72, start + 0.035);
      env.gain.setValueAtTime(hit === "W" ? 0.042 : 0.024, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
      osc.connect(env);
      env.connect(this.busFilter);
      osc.start(start);
      osc.stop(start + 0.055);
      return;
    }

    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (hit === "S") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, start);
      filter.Q.value = 0.8;
      env.gain.setValueAtTime(0.055, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.095);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.busFilter);
      src.start(start);
      src.stop(start + 0.11);
    } else {
      // H = soft hi-hat / shaker
      filter.type = "highpass";
      filter.frequency.setValueAtTime(5200, start);
      env.gain.setValueAtTime(0.022, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.busFilter);
      src.start(start);
      src.stop(start + 0.055);
    }
  }
}

const globalBgm = globalThis as unknown as { __epBattleBgm?: BattleBgmEngine };

function getEngine(): BattleBgmEngine {
  return (globalBgm.__epBattleBgm ??= new BattleBgmEngine());
}

export function startBattleBgm(level: CefrLevel): void {
  getEngine().start(level);
}

export function stopBattleBgm(fadeMs = 320): void {
  getEngine().stop(fadeMs);
}

export function setBattleBgmVolume(vol: number): void {
  getEngine().setVolume(vol);
}

export function unlockBattleAudio(): void {
  getEngine().unlock();
}

export function getSharedAudioContext(): AudioContext | null {
  return getEngine().getContext();
}

export function getActiveBgmLevel(): CefrLevel | null {
  return getEngine().getActiveLevel();
}
