import { searchDictionary } from "../../data/dictionary-search";
import { allLessonWords, dataMeta, grammarTopics, lessons, sounds } from "../../data/index";
import { ARENA_FLAT_DAMAGE, ARENA_TOTAL_ROUNDS } from "../../components/battle/battle-data";
import { MAX_TAB_WARNINGS } from "../../lib/anti-cheat";
import { generateQuiz } from "../../lib/quiz";
import type { CefrLevel, GrammarTopic, PhoneticSound, VocabWord } from "../../types/content";
import { checkEnglishSentence } from "./sentence-check";
import type {
  AssistantReply,
  ChatActionLink,
  ChatCard,
  ChatMiniQuiz,
  ChatTurn,
  ChatUserContext,
} from "./types";

/** Bỏ dấu tiếng Việt để so khớp từ khoá tự nhiên, không phụ thuộc gõ dấu chuẩn. */
function foldText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9/\s:'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectLevel(raw: string): CefrLevel | null {
  const m = raw.toUpperCase().match(/\b(A1|A2|B1|B2)\b/);
  return (m?.[1] as CefrLevel | undefined) ?? null;
}

/** Tạo 1 câu trắc nghiệm từ vựng nhanh ngay trong khung chat. */
function buildMiniQuiz(level: CefrLevel | null): ChatMiniQuiz {
  const targetLevel: CefrLevel = level ?? (["A1", "A2", "B1", "B2"][Math.floor(Math.random() * 4)] as CefrLevel);
  const levelWords = lessons.filter((l) => l.level === targetLevel).flatMap((l) => l.words);
  const pool = levelWords.length >= 4 ? levelWords : allLessonWords;
  const [q] = generateQuiz(pool, allLessonWords, 1, ["en-vi"]);
  const matched = pool.find((w) => w.id === q.wordId) ?? allLessonWords[0];

  return {
    id: `chat-quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level: targetLevel,
    word: matched.word,
    ipa: matched.ipa,
    prompt: `Từ "${matched.word}" (${matched.pos}) nghĩa là gì?`,
    options: q.options,
    answerIndex: q.answerIndex,
    explanation: `"${matched.word}" ${matched.ipa ? `(${matched.ipa}) ` : ""}nghĩa là "${matched.vi}". Ví dụ: ${matched.example}`,
  };
}

/** Tìm chủ điểm ngữ pháp phù hợp nhất từ kho dữ liệu của EnglishPath. */
function findMatchingGrammar(folded: string, level: CefrLevel | null): GrammarTopic[] {
  const scored: Array<{ score: number; topic: GrammarTopic }> = [];

  for (const topic of grammarTopics) {
    let score = 0;
    const tVi = foldText(topic.title);
    const tEn = foldText(topic.titleEn);
    const tSum = foldText(topic.summary);

    if (folded.includes(tVi) || folded.includes(tEn)) score += 10;
    const tokens = folded.split(" ").filter((tok) => tok.length >= 2);
    for (const tok of tokens) {
      if (tVi.includes(tok) || tEn.includes(tok)) score += 3;
      else if (tSum.includes(tok)) score += 1;
    }
    if (level && topic.level === level) score += 2;
    if (score >= 4) scored.push({ score, topic });
  }

  scored.sort((a, b) => b.score - a.score || a.topic.order - b.topic.order);
  return scored.slice(0, 2).map((s) => s.topic);
}

/** Tìm âm IPA phù hợp trong 44 âm chuẩn của nền tảng. */
function findMatchingSounds(raw: string, folded: string): PhoneticSound[] {
  const exact = sounds.filter(
    (s) => raw.includes(s.symbol) || raw.includes(`/${s.symbol}/`) || folded.includes(` ${s.symbol} `),
  );
  if (exact.length > 0) return exact.slice(0, 2);

  if (folded.includes("th")) {
    return sounds.filter((s) => s.symbol === "θ" || s.symbol === "ð");
  }
  if (folded.includes("sh") || folded.includes("ch")) {
    return sounds.filter((s) => s.symbol === "ʃ" || s.symbol === "tʃ");
  }
  if (folded.includes("nguyen am doi") || folded.includes("diphthong")) {
    return sounds.filter((s) => s.type === "diphthong").slice(0, 2);
  }
  if (folded.includes("nguyen am") || folded.includes("vowel")) {
    return sounds.filter((s) => s.type === "vowel").slice(0, 2);
  }
  if (folded.includes("phu am") || folded.includes("consonant")) {
    return sounds.filter((s) => s.type === "consonant").slice(0, 2);
  }
  return [];
}

/** Tách từ khoá cần tra từ câu hỏi tự nhiên tiếng Việt hoặc 1 từ tiếng Anh ngắn. */
function extractLookupWord(raw: string, folded: string): string | null {
  const explicitPatterns = [
    /(?:tra tu|nghia cua tu|nghia cua|tu vung|phat am tu|cach doc tu|dich tu|word)\s*[:"]?\s*([a-zA-ZÀ-ỹ\s'-]{2,32})/i,
    /^([a-zA-Z]{2,24}(?:\s+[a-zA-Z]{2,18})?)\s*(?:la gi|nghia la gi|phat am nhu the nao|doc la gi)\??$/i,
  ];
  for (const pat of explicitPatterns) {
    const m = raw.trim().match(pat);
    if (m?.[1]) return m[1].trim().replace(/[?.!,"']+$/g, "");
  }

  // Nếu người dùng gõ trực tiếp 1 từ tiếng Anh thuần (không phải câu chào/câu dài)
  const trimmed = raw.trim();
  if (/^[a-zA-Z]{2,22}(?:-[a-zA-Z]{2,14})?$/.test(trimmed)) {
    const ignore = new Set(["hi", "hello", "hey", "ok", "thanks", "thank", "bye", "help", "quiz", "test", "pvp", "ipa"]);
    if (!ignore.has(folded)) return trimmed.toLowerCase();
  }
  return null;
}

function lookupWordCards(
  query: string,
  overrides: Record<string, string>,
): { cards: ChatCard[]; exactLessonWord?: VocabWord } {
  const needle = query.trim().toLowerCase();
  const lessonMatch = allLessonWords.find(
    (w) => w.word.toLowerCase() === needle || w.vi.toLowerCase().includes(needle),
  );
  const dictRes = searchDictionary({ q: needle, limit: 3, overrides });

  const cards: ChatCard[] = [];
  if (lessonMatch) {
    cards.push({
      kind: "word",
      word: lessonMatch.word,
      pos: lessonMatch.pos,
      level: lessonMatch.cefr,
      ipa: lessonMatch.ipa,
      vi: lessonMatch.vi,
      definition: lessonMatch.definition,
      example: lessonMatch.example,
      exampleVi: lessonMatch.exampleVi,
    });
  }

  for (const entry of dictRes.results) {
    if (cards.some((c) => c.kind === "word" && c.word === entry.w && c.pos === entry.pos)) continue;
    cards.push({
      kind: "word",
      word: entry.w,
      pos: entry.pos,
      level: entry.level,
      ipa: entry.ipa,
      vi: entry.vi,
      definition: entry.def,
    });
    if (cards.length >= 2) break;
  }

  return { cards, exactLessonWord: lessonMatch };
}

/** Trợ lý tích hợp sẵn (chạy 100% cục bộ, miễn phí, dựa trên toàn bộ dữ liệu thật của EnglishPath). */
export function generateBuiltInReply(
  message: string,
  context: ChatUserContext = {},
  overrides: Record<string, string> = {},
): AssistantReply {
  const raw = message.trim();
  const folded = foldText(raw);
  const level = detectLevel(raw);

  // 1. Chào hỏi / giới thiệu
  if (/^(xin chao|chao|hello|hi|hey|alo|ban la ai|gioi thieu|help|giup toi|ho tro)\b/.test(folded) && folded.length < 36) {
    return {
      reply:
        "Chào bạn! Mình là **Gấu Pathy** 🐻 — trợ lý học tiếng Anh của **EnglishPath**.\nMình có thể hỗ trợ bạn ngay lập tức:\n• **Tra từ vựng & phát âm IPA** (gõ thẳng từ tiếng Anh hoặc `tra từ family`)\n• **Giải thích ngữ pháp A1–B2** (vd: `thì hiện tại hoàn thành`, `câu điều kiện`)\n• **Đố nhanh từ vựng** ngay trong khung chat (`đố tôi 1 câu B1`)\n• **Kiểm tra lỗi câu tiếng Anh** (`sửa câu: He don't go to home`)\n• **Hướng dẫn lộ trình, SRS & Đấu trường PvP**",
      mode: "builtin",
      suggestions: ["Đố tôi 1 câu A1", "Tra từ: family", "Ngữ pháp hiện tại hoàn thành", "Hôm nay nên học gì?"],
    };
  }

  // 2. Yêu cầu sửa / kiểm tra câu tiếng Anh
  const checkMatch = raw.match(/(?:sửa câu|sua cau|kiểm tra câu|kiem tra cau|check|fix)\s*[:\-]?\s*(.+)$/i);
  if (checkMatch?.[1] && checkMatch[1].trim().length >= 3) {
    const sentence = checkMatch[1].trim();
    const result = checkEnglishSentence(sentence);
    if (result.issues.length === 0) {
      return {
        reply: `Câu **"${sentence}"** trông khá ổn về cấu trúc cơ bản rồi! ✅\nNếu bạn muốn mình phân tích ngữ pháp sâu hơn hoặc gợi ý cách diễn đạt tự nhiên chuẩn B2+, bạn có thể gắn thêm \`GEMINI_API_KEY\` vào \`.env.local\` để bật chế độ AI nâng cao.`,
        mode: "builtin",
        links: [{ label: "Ôn Ngữ pháp A1–B2", href: "/grammar" }],
        suggestions: ["Sửa câu: He don't go to home", "Đố tôi 1 câu B1", "Tra từ: accomplish"],
      };
    }
    return {
      reply: `Mình phát hiện **${result.issues.length} điểm cần chỉnh** trong câu của bạn:\n${result.issues.map((i) => `• ${i}`).join("\n")}\n\n✅ **Gợi ý sửa:** \`${result.corrected}\``,
      mode: "builtin",
      links: [{ label: "Xem sổ tay Ngữ pháp", href: "/grammar" }],
      suggestions: ["Ngữ pháp thì quá khứ đơn", "Đố tôi 1 câu A2", "Hôm nay nên học gì?"],
    };
  }

  // 3. Yêu cầu đố vui / quiz nhanh ngay trong chat
  if (/(do toi|do nhanh|kiem tra tu vung|quiz|luyen nhanh|cho 1 cau|ra cau hoi|on nhanh)/.test(folded)) {
    const quiz = buildMiniQuiz(level);
    return {
      reply: `Thử thách nhanh cấp độ **${quiz.level}** đây! Chọn đáp án đúng ngay bên dưới nhé 👇`,
      mode: "builtin",
      quiz,
      suggestions: [`Đố tiếp câu ${quiz.level}`, "Đố câu B2", "Vào Đấu trường 3D"],
    };
  }

  // 4. Hỏi về Đấu trường 3D / PvP 1v1 / luật chơi
  if (/(dau truong|battle|pvp|leo rank|elo|bao kich|chuyen tab|luat choi|dau voi may)/.test(folded)) {
    return {
      reply:
        `⚔️ **Luật Đấu trường 3D & PvP 1v1 hiện tại:**\n• Mỗi lượt gồm **${ARENA_TOTAL_ROUNDS} câu hỏi**, mỗi bên **100 HP**.\n• **Ai trả lời đúng trước** sẽ giành toàn quyền tấn công câu đó!\n• **Đồng đều ${ARENA_FLAT_DAMAGE} sát thương / đòn đánh** và **không có bạo kích** (mọi tướng cân bằng 100%).\n• Mỗi câu chỉ được chọn **1 lần duy nhất**; rời tab/cửa sổ bị chấm sai (-${ARENA_FLAT_DAMAGE} HP), quá **${MAX_TAB_WARNINGS} lần** tự động xử thua.\n• Có 4 bản đồ 3D (A1–B2) kèm nhạc nền riêng từng map!`,
      mode: "builtin",
      links: [
        { label: "⚔️ Vào Đấu trường ngay", href: "/battle" },
        { label: "🏆 Bảng xếp hạng Elo", href: "/leaderboard" },
      ],
      suggestions: ["Đố tôi 1 câu A1", "Hôm nay nên học gì?", "Cách ôn từ SRS"],
    };
  }

  // 5. Tư vấn tiến độ & hôm nay nên học gì (cá nhân hoá từ ProgressProvider!)
  if (/(hom nay nen hoc gi|lo trinh|tien do|hoc nhu the nao|bat dau tu dau|srs|on tap|streak|muc tieu)/.test(folded)) {
    const due = context.dueCount ?? 0;
    const streak = context.streak ?? 0;
    const mastered = context.masteredCount ?? 0;
    const xp = context.xp ?? 0;
    const links: ChatActionLink[] = [];
    const lines: string[] = [];

    if (xp > 0 || mastered > 0 || streak > 0) {
      lines.push(
        `📊 **Tiến độ hiện tại của bạn:** **${xp} XP** · chuỗi **${streak} ngày** · đã thành thạo **${mastered} từ**.`,
      );
    }
    if (due > 0) {
      lines.push(`1. **Ưu tiên số 1:** Bạn đang có **${due} từ đến hạn ôn SRS** — ôn ngay để nhớ lâu gấp 3 lần.`);
      links.push({ label: `🧠 Ôn ${due} từ SRS ngay`, href: "/review" });
    } else {
      lines.push("1. **Học từ vựng mới:** Chọn 1 bài theo trình độ hiện tại (A1 → A2 → B1 → B2) với Flashcard & 6 chế độ luyện.");
      links.push({ label: "🗺️ Mở Lộ trình A1–B2", href: "/roadmap" });
    }
    lines.push("2. **Củng cố ngữ pháp & phát âm:** Học 1 chủ điểm ngữ pháp ngắn hoặc luyện âm IPA hay nhầm.");
    lines.push("3. **Kiểm tra phản xạ:** Làm 1 trận Đấu trường 10 câu (đáp đúng trước được tấn công) để chốt bài!");
    links.push({ label: "⚔️ Đấu trường 10 câu", href: "/battle" });

    return {
      reply: lines.join("\n"),
      mode: "builtin",
      links,
      suggestions: ["Đố tôi 1 câu A2", "Luyện phát âm /θ/ và /ð/", "Ngữ pháp thì hiện tại đơn"],
    };
  }

  // 6. Hỏi về Phát âm IPA
  if (/(ipa|phat am|nguyen am|phu am|cach doc am|\/[a-zθðʃʒŋæɑɔʊʌəː]+\/)/.test(folded) || /\/[^/]{1,4}\//.test(raw)) {
    const matchedSounds = findMatchingSounds(raw, folded);
    if (matchedSounds.length > 0) {
      const cards: ChatCard[] = matchedSounds.map((s) => ({
        kind: "sound",
        symbol: s.symbol,
        group: s.group,
        tipVi: s.tipVi,
        examples: s.examples.slice(0, 3),
      }));
      return {
        reply: `Mình tìm thấy **${matchedSounds.length} âm IPA** khớp với câu hỏi của bạn. Nhấn nút 🔊 trên từng từ mẫu để nghe chuẩn giọng Mỹ nhé!`,
        mode: "builtin",
        cards,
        links: [{ label: "🎙️ Mở Bảng 44 âm IPA", href: "/pronunciation" }],
        suggestions: ["Phát âm /θ/ và /ð/", "Phát âm sh và ch", "Đố tôi 1 câu A1"],
      };
    }
    return {
      reply: `EnglishPath có đầy đủ **${dataMeta.sounds} âm IPA chuẩn** (nguyên âm đơn, nguyên âm đôi và phụ âm) kèm mẹo đặt lưỡi bằng tiếng Việt và giọng đọc mẫu.`,
      mode: "builtin",
      links: [{ label: "🎙️ Học 44 âm IPA", href: "/pronunciation" }],
      suggestions: ["Phát âm th", "Phát âm sh", "Tra từ: pronunciation"],
    };
  }

  // 7. Hỏi về Ngữ pháp
  const grammarMatches = findMatchingGrammar(folded, level);
  const explicitlyGrammar = /(ngu phap|grammar|thi |cau dieu kien|bi dong|passive|so sanh|menh de|gioi tu|mao tu|modal|dong tu|tinh tu)/.test(
    folded,
  );
  if (explicitlyGrammar || grammarMatches.length > 0) {
    if (grammarMatches.length > 0) {
      const top = grammarMatches[0];
      const firstEx = top.sections.find((s) => s.examples && s.examples.length > 0)?.examples?.[0];
      const cards: ChatCard[] = grammarMatches.map((g) => {
        const ex = g.sections.find((s) => s.examples && s.examples.length > 0)?.examples?.[0];
        return {
          kind: "grammar",
          slug: g.slug,
          level: g.level,
          title: g.title,
          titleEn: g.titleEn,
          summary: g.summary,
          tip: g.tips[0],
          exampleEn: ex?.en,
          exampleVi: ex?.vi,
        };
      });
      return {
        reply: `Đây là chủ điểm ngữ pháp phù hợp nhất: **${top.title}** (${top.level} — *${top.titleEn}*).${
          firstEx ? `\nVí dụ nhanh: *"${firstEx.en}"* — ${firstEx.vi}` : ""
        }`,
        mode: "builtin",
        cards,
        links: [{ label: `📘 Học bài ${top.title}`, href: `/grammar/${top.slug}` }],
        suggestions: ["Sửa câu: He don't go to home", "Đố tôi 1 câu B1", "Xem tất cả ngữ pháp"],
      };
    }
    const listText = grammarTopics
      .filter((g) => !level || g.level === level)
      .slice(0, 6)
      .map((g) => `• **${g.level}** — ${g.title} (*${g.titleEn}*)`)
      .join("\n");
    return {
      reply: `Hiện EnglishPath có **${grammarTopics.length} chuyên đề ngữ pháp A1–B2** kèm bài tập giải thích chi tiết:\n${listText}`,
      mode: "builtin",
      links: [{ label: "📘 Mở Sổ tay Ngữ pháp", href: "/grammar" }],
      suggestions: ["Thì hiện tại hoàn thành", "Câu điều kiện", "Câu bị động"],
    };
  }

  // 8. Tra từ vựng trực tiếp (Anh -> Việt / Việt -> Anh)
  const wordQuery = extractLookupWord(raw, folded);
  if (wordQuery) {
    const { cards } = lookupWordCards(wordQuery, overrides);
    if (cards.length > 0) {
      const first = cards[0];
      const wordLabel = first.kind === "word" ? first.word : wordQuery;
      return {
        reply: `Mình tìm thấy kết quả cho **"${wordLabel}"** trong kho từ điển **${dataMeta.dictionary.total.toLocaleString("vi-VN")} từ CEFR-J** của EnglishPath:`,
        mode: "builtin",
        cards,
        links: [{ label: `🔍 Xem thêm "${wordQuery}" trong Từ điển`, href: `/dictionary?q=${encodeURIComponent(wordQuery)}` }],
        suggestions: ["Đố tôi 1 câu A2", "Hôm nay nên học gì?", "Ngữ pháp hiện tại đơn"],
      };
    }
    return {
      reply: `Mình chưa thấy từ **"${wordQuery}"** trong kho CEFR-J A1–B2 cục bộ. Bạn thử kiểm tra lại chính tả hoặc tìm trong trang Từ điển nhé!`,
      mode: "builtin",
      links: [{ label: "📖 Mở Từ điển đầy đủ", href: `/dictionary?q=${encodeURIComponent(wordQuery)}` }],
      suggestions: ["Tra từ: family", "Đố tôi 1 câu A1", "Hôm nay nên học gì?"],
    };
  }

  // 9. Thử tìm gần đúng trong từ điển với từ cuối câu nếu câu ngắn (<= 4 từ)
  const words = folded.split(" ").filter((w) => w.length >= 3);
  if (words.length >= 1 && words.length <= 4) {
    const { cards } = lookupWordCards(words[words.length - 1], overrides);
    if (cards.length > 0) {
      return {
        reply: `Có phải bạn đang tìm hiểu về từ **"${words[words.length - 1]}"**? Mình tra nhanh giúp bạn:`,
        mode: "builtin",
        cards,
        links: [
          {
            label: "📖 Mở Từ điển",
            href: `/dictionary?q=${encodeURIComponent(words[words.length - 1])}`,
          },
        ],
        suggestions: ["Đố tôi 1 câu A1", "Ngữ pháp B1", "Luật Đấu trường 3D"],
      };
    }
  }

  // 10. Mặc định hữu ích
  return {
    reply:
      "Mình chưa hiểu rõ ý bạn lắm 😅 Bạn có thể thử hỏi Gấu Pathy theo các cách sau:\n• Gõ 1 từ tiếng Anh để tra nghĩa & nghe phát âm (vd: `environment`)\n• Hỏi ngữ pháp (vd: `câu điều kiện`, `hiện tại hoàn thành`)\n• Nhờ sửa câu (vd: `sửa câu: I am agree with you`)\n• Đố nhanh từ vựng (vd: `đố tôi 1 câu B1`)\n• Hỏi lộ trình học hoặc luật Đấu trường!",
    mode: "builtin",
    links: [
      { label: "🗺️ Lộ trình A1–B2", href: "/roadmap" },
      { label: "📖 Từ điển", href: "/dictionary" },
      { label: "⚔️ Đấu trường", href: "/battle" },
    ],
    suggestions: ["Đố tôi 1 câu A1", "Tra từ: opportunity", "Sửa câu: I am agree", "Hôm nay nên học gì?"],
  };
}

/** Gọi Gemini API nếu có GEMINI_API_KEY trong .env.local (giữ ngữ cảnh từ dữ liệu thật của EnglishPath). */
async function tryGeminiReply(
  message: string,
  history: ChatTurn[],
  context: ChatUserContext,
  groundedHint: string,
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = [
    "Bạn là Gấu Pathy 🐻, trợ lý học tiếng Anh thân thiện và súc tích của nền tảng EnglishPath (CEFR A1 đến B2) dành cho người Việt.",
    "Trả lời bằng tiếng Việt tự nhiên, ngắn gọn (tối đa ~160 từ trừ khi giải thích ngữ pháp), rõ ràng với gạch đầu dòng và ví dụ tiếng Anh chuẩn.",
    `Thông tin nền tảng: Đấu trường 3D & PvP 1v1 gồm ${ARENA_TOTAL_ROUNDS} câu, ai trả lời đúng trước được tấn công, đồng đều ${ARENA_FLAT_DAMAGE} sát thương, không bạo kích; có Lộ trình /roadmap, Từ điển /dictionary, Ngữ pháp /grammar, 44 âm IPA /pronunciation, Ôn tập SRS /review.`,
    context.pathname ? `Trang người dùng đang mở: ${context.pathname}.` : "",
    context.dueCount ? `Người dùng đang có ${context.dueCount} từ cần ôn SRS và chuỗi ${context.streak ?? 0} ngày.` : "",
    groundedHint ? `Dữ liệu khớp từ kho EnglishPath:\n${groundedHint}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const contents = [
    ...history.slice(-6).map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.content.slice(0, 600) }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.6, maxOutputTokens: 450 },
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    return text || null;
  } catch {
    return null;
  }
}

/** Gọi OpenAI-compatible API nếu có OPENAI_API_KEY trong .env.local. */
async function tryOpenAiReply(
  message: string,
  history: ChatTurn[],
  context: ChatUserContext,
  groundedHint: string,
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const systemPrompt = [
    "Bạn là Gấu Pathy 🐻, trợ lý học tiếng Anh thân thiện và súc tích của EnglishPath (CEFR A1–B2) dành cho người Việt.",
    "Trả lời bằng tiếng Việt ngắn gọn, dễ hiểu, có ví dụ tiếng Anh cụ thể.",
    context.pathname ? `Trang hiện tại: ${context.pathname}.` : "",
    groundedHint ? `Dữ liệu khớp từ kho EnglishPath:\n${groundedHint}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 450,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-6).map((t) => ({ role: t.role, content: t.content.slice(0, 600) })),
          { role: "user", content: message },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Điểm vào chính của Chatbot Hybrid:
 * 1) Luôn tra cứu dữ liệu thật của EnglishPath (từ vựng, IPA, ngữ pháp, mini-quiz) trước.
 * 2) Nếu câu hỏi không phải mini-quiz và có GEMINI_API_KEY / OPENAI_API_KEY -> nâng cấp lời giải bằng LLM,
 *    đồng thời giữ nguyên các thẻ tra từ / ngữ pháp / link điều hướng giàu tương tác!
 * 3) Nếu chưa cấu hình API key hoặc lỗi mạng -> phản hồi mượt ngay bằng bộ máy thông minh tích hợp sẵn.
 */
export async function generateAssistantReply(
  message: string,
  history: ChatTurn[] = [],
  context: ChatUserContext = {},
  overrides: Record<string, string> = {},
): Promise<AssistantReply> {
  const builtIn = generateBuiltInReply(message, context, overrides);

  // Mini-quiz dùng thẳng thẻ tương tác 4 đáp án không cần gọi LLM
  if (builtIn.quiz) return builtIn;

  const hasAiKey = Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim());
  if (!hasAiKey) return builtIn;

  const groundedHint = builtIn.cards
    ?.map((c) => {
      if (c.kind === "word") {
        return `- Word: ${c.word} (${c.pos}, ${c.level ?? "CEFR"}) ${c.ipa ?? ""} | VI: ${c.vi ?? "N/A"} | Def: ${c.definition ?? ""}`;
      }
      if (c.kind === "grammar") {
        return `- Grammar: ${c.title} (${c.titleEn}, ${c.level}) -> /grammar/${c.slug} | ${c.summary}`;
      }
      return `- IPA /${c.symbol}/ (${c.group}): ${c.tipVi}`;
    })
    .join("\n") ?? "";

  const aiText =
    (await tryGeminiReply(message, history, context, groundedHint)) ??
    (await tryOpenAiReply(message, history, context, groundedHint));

  if (!aiText) return builtIn;

  return {
    ...builtIn,
    reply: aiText,
    mode: "ai",
  };
}
