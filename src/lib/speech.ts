/** Phát âm tiếng Anh trên trình duyệt (Web Speech API), Android (AndroidTTS) và iOS (WKWebView iOSTTS). */

export interface SpeakOptions {
  accent?: "en-US" | "en-GB";
  rate?: number;
  onEnd?: () => void;
}

interface AndroidTtsBridge {
  speak: (text: string, accent: string, rate: number) => void;
  stop?: () => void;
  isReady?: () => boolean;
}

interface IosMessageHandler {
  postMessage: (payload: { action: "speak" | "stop"; text?: string; accent?: string; rate?: number }) => void;
}

function getAndroidTts(): AndroidTtsBridge | null {
  if (typeof window === "undefined") return null;
  const bridge = (window as unknown as { AndroidTTS?: AndroidTtsBridge }).AndroidTTS;
  if (!bridge || typeof bridge.speak !== "function") return null;
  // Nếu APK mới có isReady() và TTS bản địa chưa cài gói giọng tiếng Anh -> fallback sang Web Speech
  if (typeof bridge.isReady === "function") {
    try {
      if (!bridge.isReady()) return null;
    } catch {
      return null;
    }
  }
  return bridge;
}

function getIosTts(): IosMessageHandler | null {
  if (typeof window === "undefined") return null;
  const wk = (
    window as unknown as {
      webkit?: { messageHandlers?: { iOSTTS?: IosMessageHandler } };
    }
  ).webkit;
  const handler = wk?.messageHandlers?.iOSTTS;
  return handler && typeof handler.postMessage === "function" ? handler : null;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerBound = false;
// Giữ tham chiếu utterance đang đọc để tránh Chrome/Android GC cắt ngang giọng nói
let activeUtterance: SpeechSynthesisUtterance | null = null;

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  if (!voicesListenerBound) {
    voicesListenerBound = true;
    try {
      window.speechSynthesis.addEventListener?.("voiceschanged", () => {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) cachedVoices = list;
      });
    } catch {
      // Một số trình duyệt cũ không hỗ trợ addEventListener trên speechSynthesis
    }
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) cachedVoices = voices;
  return cachedVoices;
}

export function isSpeechSupported(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(getAndroidTts() || getIosTts()) || "speechSynthesis" in window;
}

export function speakEnglish(text: string, options: SpeakOptions = {}): void {
  const clean = text.trim();
  if (!clean) return;
  const accent = options.accent ?? "en-US";
  const rate = Math.min(2, Math.max(0.5, options.rate ?? 0.95));

  const androidTts = getAndroidTts();
  if (androidTts) {
    androidTts.speak(clean, accent, rate);
    if (options.onEnd) {
      const estimatedMs = Math.max(600, Math.min(4000, clean.length * 75));
      window.setTimeout(options.onEnd, estimatedMs);
    }
    return;
  }

  const iosTts = getIosTts();
  if (iosTts) {
    iosTts.postMessage({ action: "speak", text: clean, accent, rate });
    if (options.onEnd) {
      const estimatedMs = Math.max(600, Math.min(4000, clean.length * 75));
      window.setTimeout(options.onEnd, estimatedMs);
    }
    return;
  }

  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  const synth = window.speechSynthesis;
  // Tránh lỗi Safari iOS / Chrome Android: chỉ cancel khi thực sự đang đọc hoặc đang xếp hàng
  if (synth.speaking || synth.pending) {
    synth.cancel();
  }
  if (synth.paused) {
    synth.resume();
  }

  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = accent;
  utterance.rate = rate;
  utterance.volume = 1;

  const voices = loadVoices();
  const norm = accent.toLowerCase();
  const exact =
    voices.find((v) => v.lang.toLowerCase() === norm && v.localService) ??
    voices.find((v) => v.lang.toLowerCase() === norm);
  const fallback =
    voices.find((v) => v.lang.toLowerCase().startsWith("en") && v.localService) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  if (exact ?? fallback) utterance.voice = exact ?? fallback ?? null;

  activeUtterance = utterance;
  const finish = () => {
    if (activeUtterance === utterance) activeUtterance = null;
    options.onEnd?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;

  synth.speak(utterance);
}

export function stopSpeaking(): void {
  const androidTts = getAndroidTts();
  if (androidTts?.stop) {
    androidTts.stop();
    return;
  }
  const iosTts = getIosTts();
  if (iosTts) {
    iosTts.postMessage({ action: "stop" });
    return;
  }
  activeUtterance = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
