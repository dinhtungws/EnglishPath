/** Phát âm tiếng Anh trên trình duyệt (Web Speech API), Android (AndroidTTS) và iOS (WKWebView iOSTTS). */

export interface SpeakOptions {
  accent?: "en-US" | "en-GB";
  rate?: number;
  onEnd?: () => void;
}

interface AndroidTtsBridge {
  speak: (text: string, accent: string, rate: number) => void;
  stop?: () => void;
}

interface IosMessageHandler {
  postMessage: (payload: { action: "speak" | "stop"; text?: string; accent?: string; rate?: number }) => void;
}

function getAndroidTts(): AndroidTtsBridge | null {
  if (typeof window === "undefined") return null;
  const bridge = (window as unknown as { AndroidTTS?: AndroidTtsBridge }).AndroidTTS;
  return bridge && typeof bridge.speak === "function" ? bridge : null;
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

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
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

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = accent;
  utterance.rate = rate;

  const voices = loadVoices();
  const exact = voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase());
  const fallback = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  if (exact ?? fallback) utterance.voice = exact ?? fallback ?? null;

  if (options.onEnd) {
    utterance.onend = options.onEnd;
    utterance.onerror = options.onEnd;
  }

  window.speechSynthesis.speak(utterance);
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
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
