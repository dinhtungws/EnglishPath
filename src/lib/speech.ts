/** Phát âm tiếng Anh trên trình duyệt bằng Web Speech API (miễn phí, không cần key). */

export interface SpeakOptions {
  accent?: "en-US" | "en-GB";
  rate?: number;
}

let cachedVoices: SpeechSynthesisVoice[] = [];

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) cachedVoices = voices;
  return cachedVoices;
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speakEnglish(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSupported() || !text.trim()) return;
  const accent = options.accent ?? "en-US";
  const rate = options.rate ?? 0.95;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.rate = Math.min(2, Math.max(0.5, rate));

  const voices = loadVoices();
  const exact = voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase());
  const fallback = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  if (exact ?? fallback) utterance.voice = exact ?? fallback ?? null;

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}
