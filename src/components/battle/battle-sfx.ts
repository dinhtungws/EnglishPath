import { getSharedAudioContext, unlockBattleAudio } from "./battle-bgm";
import type { HeroId } from "./types";

/**
 * Hiệu ứng âm thanh tổng hợp bằng Web Audio API cho từng nhân vật & trạng thái trận đấu.
 * Dùng chung 1 AudioContext duy nhất với BGM để không bị khóa âm thanh trên iOS Safari & Android WebView.
 */

function tone(
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType = "triangle",
  gain = 0.11,
  delay = 0,
) {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  const schedule = () => {
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
      amp.gain.setValueAtTime(0.001, start);
      amp.gain.linearRampToValueAtTime(gain, start + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Bỏ qua nếu trình duyệt chặn audio khi chưa có tương tác
    }
  };

  if (ctx.state !== "running") {
    unlockBattleAudio();
    void ctx
      .resume()
      .then(schedule)
      .catch(() => undefined);
    return;
  }

  schedule();
}

export function playSkillSfx(heroId: HeroId, isCrit: boolean): void {
  switch (heroId) {
    case "knight":
      tone(580, 190, 0.16, "sawtooth", 0.09);
      if (isCrit) tone(880, 1320, 0.18, "triangle", 0.11, 0.07);
      break;
    case "axe":
      tone(190, 62, 0.24, "sawtooth", 0.12);
      tone(120, 50, 0.2, "square", 0.08, 0.05);
      break;
    case "assassin":
      tone(980, 420, 0.09, "triangle", 0.09);
      tone(1180, 480, 0.1, "triangle", 0.1, 0.09);
      break;
    case "mage":
      tone(520, 1040, 0.22, "sine", 0.1);
      tone(780, 1560, 0.22, "triangle", 0.09, 0.09);
      break;
  }
}

export function playHurtSfx(): void {
  tone(220, 88, 0.22, "sawtooth", 0.09);
}

export function playKoSfx(): void {
  tone(260, 55, 0.45, "sawtooth", 0.12);
  tone(180, 48, 0.4, "square", 0.09, 0.12);
}

export function playVictorySfx(): void {
  [523, 659, 784, 1046].forEach((note, i) => tone(note, note * 1.02, 0.18, "triangle", 0.1, i * 0.1));
}
