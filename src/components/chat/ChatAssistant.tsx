"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MascotSvg } from "@/components/layout/MascotSvg";
import { useProgress } from "@/components/providers/ProgressProvider";
import { speakEnglish as speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type {
  AssistantReply,
  ChatActionLink,
  ChatCard,
  ChatMiniQuiz,
} from "@/server/assistant/types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "ai" | "builtin";
  cards?: ChatCard[];
  quiz?: ChatMiniQuiz;
  links?: ChatActionLink[];
  suggestions?: string[];
}

const STORAGE_KEY = "englishpath.chat.v1";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  mode: "builtin",
  content:
    "Chào bạn! Mình là **Gấu Pathy** 🐻 — trợ lý học tiếng Anh 24/7 của bạn.\nBạn có thể tra từ vựng & nghe phát âm, hỏi ngữ pháp A1–B2, nhờ sửa câu tiếng Anh hoặc thử đố nhanh ngay tại đây!",
  suggestions: [
    "Hôm nay nên học gì?",
    "Đố tôi 1 câu A1",
    "Tra từ: family",
    "Ngữ pháp thì hiện tại hoàn thành",
  ],
};

/** Render text có **in đậm**, *in nghiêng* và `code` an toàn bằng React (không dùng dangerouslySetInnerHTML). */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border border-ink/20 bg-paper px-1 py-0.5 font-mono text-[11px] font-semibold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1 text-[13px] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function QuizBubbleCard({
  quiz,
  picked,
  onPick,
}: {
  quiz: ChatMiniQuiz;
  picked: number | undefined;
  onPick: (idx: number) => void;
}) {
  const answered = picked !== undefined;
  const isRight = answered && picked === quiz.answerIndex;

  return (
    <div className="mt-2 rounded-xl border-2 border-ink bg-paper p-2.5 text-ink shadow-neo-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded border border-ink bg-accent px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
          MINI QUIZ · {quiz.level}
        </span>
        <button
          type="button"
          onClick={() => speak(quiz.word)}
          className="inline-flex items-center gap-1 rounded border border-ink bg-card px-1.5 py-0.5 text-[10px] font-bold hover:bg-amber-100 hover:text-zinc-950"
          title={`Nghe phát âm ${quiz.word}`}
        >
          🔊 {quiz.word}
        </button>
      </div>
      <p className="mt-1.5 text-xs font-bold">{quiz.prompt}</p>
      <div className="mt-2 grid grid-cols-1 gap-1.5">
        {quiz.options.map((opt, idx) => {
          let cls = "bg-card text-ink hover:bg-amber-50 hover:text-zinc-950";
          if (answered) {
            if (idx === quiz.answerIndex) cls = "bg-emerald-200 text-zinc-950 border-dashed";
            else if (idx === picked) cls = "bg-rose-200 text-zinc-950";
            else cls = "bg-card/60 opacity-60";
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={answered}
              onClick={() => onPick(idx)}
              className={cn(
                "flex items-center gap-2 rounded-lg border-2 border-ink px-2.5 py-1.5 text-left text-xs font-semibold transition disabled:cursor-not-allowed",
                cls,
              )}
            >
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-ink bg-paper text-[10px] font-bold text-ink">
                {String.fromCharCode(65 + idx)}
              </span>
              <span className="truncate">{opt}</span>
            </button>
          );
        })}
      </div>
      {answered ? (
        <p
          className={cn(
            "mt-2 rounded-lg border border-ink/30 px-2 py-1.5 text-[11px] font-medium leading-snug",
            isRight ? "bg-emerald-100 text-zinc-950" : "bg-rose-100 text-zinc-950",
          )}
        >
          {isRight ? "✅ Chính xác! " : "❌ Chưa đúng! "}
          {quiz.explanation}
        </p>
      ) : null}
    </div>
  );
}

function RichCard({ card, onNavigate }: { card: ChatCard; onNavigate: () => void }) {
  if (card.kind === "word") {
    return (
      <div className="mt-2 rounded-xl border-2 border-ink bg-paper p-2.5 text-ink shadow-neo-sm">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-base font-bold">{card.word}</span>
            <span className="rounded border border-ink/40 bg-card px-1.5 py-0.5 text-[10px] font-bold text-muted">
              {card.pos}
            </span>
            {card.level ? (
              <span className="rounded border border-ink bg-accent px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
                {card.level}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => speak(card.word)}
            className="inline-flex items-center gap-1 rounded-md border-2 border-ink bg-card px-2 py-0.5 text-[11px] font-bold hover:bg-amber-100 hover:text-zinc-950"
            title={`Nghe phát âm ${card.word}`}
          >
            🔊 Nghe
          </button>
        </div>
        {card.ipa ? <p className="mt-0.5 font-mono text-[11px] text-muted">{card.ipa}</p> : null}
        {card.vi ? <p className="mt-1 text-xs font-bold text-brand">Nghĩa: {card.vi}</p> : null}
        {card.definition ? (
          <p className="mt-0.5 text-[11px] leading-snug text-muted">{card.definition}</p>
        ) : null}
        {card.example ? (
          <div className="mt-1.5 rounded-lg border border-ink/20 bg-card px-2 py-1.5 text-[11px]">
            <p className="font-semibold">“{card.example}”</p>
            {card.exampleVi ? <p className="text-muted">{card.exampleVi}</p> : null}
          </div>
        ) : null}
      </div>
    );
  }

  if (card.kind === "grammar") {
    return (
      <div className="mt-2 rounded-xl border-2 border-ink bg-paper p-2.5 text-ink shadow-neo-sm">
        <div className="flex items-center justify-between gap-1.5">
          <span className="rounded border border-ink bg-accent px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
            NGỮ PHÁP · {card.level}
          </span>
          <Link
            href={`/grammar/${card.slug}`}
            onClick={onNavigate}
            className="text-[11px] font-bold text-brand underline"
          >
            Mở bài →
          </Link>
        </div>
        <p className="mt-1 font-display text-sm font-bold">{card.title}</p>
        <p className="text-[11px] italic text-muted">{card.titleEn}</p>
        <p className="mt-1 text-xs leading-snug">{card.summary}</p>
        {card.exampleEn ? (
          <div className="mt-1.5 rounded-lg border border-ink/20 bg-card px-2 py-1 text-[11px]">
            <p className="font-semibold">{card.exampleEn}</p>
            {card.exampleVi ? <p className="text-muted">{card.exampleVi}</p> : null}
          </div>
        ) : null}
        {card.tip ? <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">💡 {card.tip}</p> : null}
      </div>
    );
  }

  return (
    <div className="mt-2 rounded-xl border-2 border-ink bg-paper p-2.5 text-ink shadow-neo-sm">
      <div className="flex items-center gap-2">
        <span className="rounded-lg border-2 border-ink bg-accent px-2 py-0.5 font-mono text-sm font-bold text-zinc-950">
          /{card.symbol}/
        </span>
        <span className="text-[11px] font-bold text-muted">{card.group}</span>
      </div>
      <p className="mt-1.5 text-xs leading-snug">{card.tipVi}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {card.examples.map((ex) => (
          <button
            key={ex.word}
            type="button"
            onClick={() => speak(ex.word)}
            className="inline-flex items-center gap-1 rounded-md border border-ink bg-card px-2 py-0.5 text-[11px] font-semibold hover:bg-amber-100 hover:text-zinc-950"
          >
            <span>🔊 {ex.word}</span>
            {ex.ipa ? <span className="font-mono text-[10px] text-muted">{ex.ipa}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Chatbot trợ lý học tập "Gấu Pathy" nổi góc phải dưới màn hình:
 * - Chạy ngay không cần API key (tra từ CEFR-J, IPA, ngữ pháp, sửa câu, mini-quiz, tư vấn lộ trình cá nhân hoá).
 * - Tự động nâng cấp lên AI (Gemini / OpenAI) nếu cấu hình API key trong .env.local.
 */
export function ChatAssistant() {
  const pathname = usePathname();
  const { progress, streak, dueCount, masteredCount } = useProgress();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [aiMode, setAiMode] = useState<"ai" | "builtin">("builtin");

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Khôi phục lịch sử chat trong phiên duyệt web hiện tại
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-30));
        }
      }
    } catch {
      // Bỏ qua lỗi sessionStorage
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Bỏ qua khi quota đầy
    }
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 140);
    return () => clearTimeout(t);
  }, [open]);

  async function sendText(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory
            .filter((m) => m.id !== "welcome")
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
          context: {
            pathname,
            xp: progress.xp,
            streak,
            dueCount,
            masteredCount,
            completedLessons: progress.lessonsDone.length,
          },
        }),
      });

      const data = (await res.json()) as Partial<AssistantReply> & { error?: string };
      if (!res.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: data.error ?? "Mình gặp chút trục trặc kết nối, bạn thử hỏi lại nhé!",
          },
        ]);
        return;
      }

      if (data.mode) setAiMode(data.mode);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
          mode: data.mode,
          cards: data.cards,
          quiz: data.quiz,
          links: data.links,
          suggestions: data.suggestions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Không thể kết nối tới trợ lý lúc này. Bạn kiểm tra mạng và thử lại nhé!",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendText(input);
  }

  function clearChat() {
    setMessages([WELCOME_MESSAGE]);
    setQuizAnswers({});
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Bỏ qua
    }
  }

  return (
    <div
      className="fixed bottom-[76px] right-3 z-50 flex flex-col items-end gap-3 sm:right-5 lg:bottom-5"
      onKeyDown={(e) => {
        if (open) e.stopPropagation();
        if (e.key === "Escape" && open) setOpen(false);
      }}
    >
      {/* Khung cửa sổ chat */}
      {open ? (
        <section
          aria-label="Trợ lý học tập Gấu Pathy"
          className="motion-panel-in flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border-2 border-ink bg-card text-ink shadow-neo-lg sm:w-[392px]"
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-2 border-b-2 border-ink bg-accent px-3.5 py-2.5 text-zinc-950">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-neo-sm">
                <MascotSvg className="h-8 w-8" />
              </div>
              <div className="leading-tight">
                <p className="font-display text-base font-bold">Gấu Pathy</p>
                <p className="flex items-center gap-1 text-[11px] font-semibold text-zinc-800">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
                  {aiMode === "ai" ? "Trợ lý AI · EnglishPath" : "Trợ lý học tập · Sẵn sàng"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={clearChat}
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="rounded-lg border-2 border-ink bg-white/90 px-2 py-1 text-xs font-bold hover:bg-amber-100"
              >
                🗑️
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Đóng hộp thoại (Esc)"
                aria-label="Đóng hộp thoại"
                className="rounded-lg border-2 border-ink bg-white/90 px-2.5 py-1 text-xs font-bold hover:bg-rose-100"
              >
                ✕
              </button>
            </div>
          </header>

          {/* Danh sách tin nhắn */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-paper/70 px-3.5 py-3">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div key={msg.id} className={cn("flex flex-col", isUser ? "items-end" : "items-start")}>
                  <div
                    className={cn(
                      "max-w-[90%] rounded-2xl border-2 border-ink px-3 py-2 shadow-neo-sm",
                      isUser ? "rounded-br-sm bg-ink text-card" : "rounded-bl-sm bg-card text-ink",
                    )}
                  >
                    <FormattedText text={msg.content} />

                    {msg.cards?.map((card, i) => (
                      <RichCard key={i} card={card} onNavigate={() => setOpen(false)} />
                    ))}

                    {msg.quiz ? (
                      <QuizBubbleCard
                        quiz={msg.quiz}
                        picked={quizAnswers[msg.quiz.id]}
                        onPick={(idx) =>
                          setQuizAnswers((prev) => ({
                            ...prev,
                            [msg.quiz!.id]: idx,
                          }))
                        }
                      />
                    ) : null}

                    {msg.links && msg.links.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.links.map((lk) => (
                          <Link
                            key={lk.href}
                            href={lk.href}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-accent px-2.5 py-1 text-[11px] font-bold text-zinc-950 shadow-neo-sm transition hover:-translate-y-[1px]"
                          >
                            {lk.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Gợi ý hỏi nhanh sau tin nhắn trợ lý */}
                  {!isUser && msg.suggestions && msg.suggestions.length > 0 ? (
                    <div className="mt-1.5 flex max-w-[95%] flex-wrap gap-1">
                      {msg.suggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          disabled={sending}
                          onClick={() => void sendText(sug)}
                          className="rounded-full border border-ink/60 bg-card px-2.5 py-0.5 text-[11px] font-semibold text-ink transition hover:border-ink hover:bg-amber-100 hover:text-zinc-950 disabled:opacity-50"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {sending ? (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border-2 border-ink bg-card px-3.5 py-2.5 text-xs font-semibold text-muted shadow-neo-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand" />
                  <span className="ml-1">Gấu Pathy đang trả lời...</span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Ô nhập câu hỏi */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t-2 border-ink bg-card px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              maxLength={600}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi từ vựng, ngữ pháp, sửa câu..."
              className="neo-input min-w-0 flex-1 rounded-xl border-2 border-ink bg-paper px-3 py-2 text-xs font-medium text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="neo-btn shrink-0 bg-brand px-3.5 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Gửi
            </button>
          </form>
        </section>
      ) : null}

      {/* Nút nổi mở Chatbot hình chú Gấu mascot */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Đóng trợ lý Gấu Pathy" : "Mở trợ lý học tập Gấu Pathy"}
        title="Hỏi trợ lý Gấu Pathy"
        className={cn(
          "neo-btn group relative flex items-center gap-2 rounded-full border-2 border-ink px-3.5 py-2 shadow-neo transition hover:-translate-y-0.5 hover:shadow-neo-lg",
          open ? "bg-ink text-card" : "bg-accent text-zinc-950",
        )}
      >
        <MascotSvg className="h-8 w-8 shrink-0" />
        <span className="hidden pr-1 font-display text-sm font-bold sm:inline">
          {open ? "Thu gọn" : "Hỏi Gấu Pathy"}
        </span>
        {!open && dueCount > 0 ? (
          <span
            className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-ink bg-rose-500 px-1 text-[10px] font-bold text-white"
            title={`Bạn có ${dueCount} từ cần ôn SRS`}
          >
            {dueCount > 99 ? "99+" : dueCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
