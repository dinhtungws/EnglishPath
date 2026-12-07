import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canAccessLesson, isLessonFree } from "../src/lib/access.ts";
import { addDays, diffDays, isValidDayKey } from "../src/lib/dates.ts";
import { mergeProgress } from "../src/lib/progress-merge.ts";
import { completeLesson, levelFromXp, recordAnswer } from "../src/lib/progress-ops.ts";
import { sanitizeProgress } from "../src/lib/progress-validate.ts";
import { generateQuiz } from "../src/lib/quiz.ts";
import { isEnvAdmin, parseEmailList, resolveRole } from "../src/lib/roles.ts";
import { bucketOf, isDue, MAX_BOX, reviewCard } from "../src/lib/srs.ts";
import { activeStreak, touchStreak } from "../src/lib/streak.ts";
import { hintMask, isSameAnswer, makeCloze } from "../src/lib/text.ts";
import { createEmptyProgress } from "../src/types/progress.ts";
import type { VocabLesson, VocabWord } from "../src/types/content.ts";

describe("dates", () => {
  it("cộng trừ ngày và kiểm tra định dạng chuẩn", () => {
    assert.equal(addDays("2026-01-31", 1), "2026-02-01");
    assert.equal(diffDays("2026-03-01", "2026-03-10"), 9);
    assert.equal(isValidDayKey("2026-02-28"), true);
    assert.equal(isValidDayKey("2026-02-31"), false);
  });
});

describe("SRS Leitner", () => {
  it("tăng hộp khi đúng và quay về hộp 1 khi sai", () => {
    const c1 = reviewCard(undefined, true, "2026-05-01");
    assert.equal(c1.box, 1);
    assert.equal(c1.due, "2026-05-02");
    assert.equal(isDue(c1, "2026-05-01"), false);
    assert.equal(isDue(c1, "2026-05-02"), true);

    const c2 = reviewCard(c1, true, "2026-05-02");
    assert.equal(c2.box, 2);
    assert.equal(c2.due, "2026-05-05");

    const wrong = reviewCard(c2, false, "2026-05-05");
    assert.equal(wrong.box, 1);
    assert.equal(wrong.due, "2026-05-05");
    assert.equal(bucketOf(wrong, "2026-05-05"), "due");

    const mastered = { box: MAX_BOX, due: "2026-06-01", seen: 5, correct: 5 };
    assert.equal(bucketOf(mastered, "2026-05-05"), "mastered");
  });
});

describe("streak", () => {
  it("cộng chuỗi liên tiếp và reset khi bỏ lỡ hơn 1 ngày", () => {
    let s = touchStreak({ current: 0, best: 0, lastDay: "" }, "2026-05-01");
    assert.equal(s.current, 1);
    s = touchStreak(s, "2026-05-01"); // cùng ngày không tăng
    assert.equal(s.current, 1);
    s = touchStreak(s, "2026-05-02");
    assert.equal(s.current, 2);
    assert.equal(activeStreak(s, "2026-05-03"), 2);
    assert.equal(activeStreak(s, "2026-05-04"), 0);
  });
});

describe("text & cloze", () => {
  it("chuẩn hoá câu trả lời và tạo câu điền khuyết", () => {
    assert.equal(isSameAnswer("  Hello, World! ", "hello world"), true);
    const cloze = makeCloze("He studies English every evening.", "study");
    assert.ok(cloze);
    assert.equal(cloze.answer, "studies");
    assert.ok(cloze.text.includes("_______"));
    assert.equal(hintMask("apple", 2), "a p _ _ _");
  });
});

describe("quiz generation", () => {
  const words: VocabWord[] = ["apple", "bread", "rice", "water", "milk"].map((w, i) => ({
    id: `a1-01-0${i + 1}`,
    word: w,
    pos: "noun",
    ipa: null,
    cefr: "A1",
    vi: `nghia-${w}`,
    definition: null,
    example: `I like ${w}.`,
    exampleVi: `Toi thich ${w}.`,
  }));

  it("tạo đủ 4 lựa chọn không trùng và đáp án đúng khớp", () => {
    const questions = generateQuiz(words, words, 4);
    assert.equal(questions.length, 4);
    for (const q of questions) {
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.answerIndex >= 0 && q.answerIndex < 4);
    }
  });
});

describe("roles & access control", () => {
  it("phân tích ADMIN_EMAILS và bảo vệ vai trò admin", () => {
    const admins = parseEmailList("Admin@Gmail.com, boss@example.com ; admin@gmail.com");
    assert.deepEqual(admins, ["admin@gmail.com", "boss@example.com"]);
    assert.equal(isEnvAdmin("ADMIN@gmail.com", admins), true);
    assert.equal(resolveRole("admin@gmail.com", "user", admins), "admin");
    assert.equal(resolveRole("guest@gmail.com", "user", admins), "user");
    assert.equal(resolveRole("mod@gmail.com", "admin", admins), "admin");
  });

  it("chỉ mở bài 1 miễn phí cho khách, mở toàn bộ khi đã đăng nhập", () => {
    const list: VocabLesson[] = [
      { id: "a1-01", level: "A1", title: "1", titleEn: "1", icon: "👋", words: [] },
      { id: "a1-02", level: "A1", title: "2", titleEn: "2", icon: "🏠", words: [] },
    ];
    assert.equal(isLessonFree(list[0], list), true);
    assert.equal(isLessonFree(list[1], list), false);
    assert.equal(canAccessLesson(list[1], list, false), false);
    assert.equal(canAccessLesson(list[1], list, true), true);
  });
});

describe("progress ops, sanitize & merge", () => {
  it("cập nhật, làm sạch và gộp tiến độ an toàn", () => {
    let a = createEmptyProgress();
    a = recordAnswer(a, "a1-01-01", true, "2026-05-01");
    a = completeLesson(a, "a1-01", "2026-05-01");
    assert.equal(a.xp, 11);
    assert.equal(levelFromXp(50).level, 2);

    const b = completeLesson(createEmptyProgress(), "a1-02", "2026-05-02");
    const merged = mergeProgress(a, b);
    assert.deepEqual(merged.lessonsDone.sort(), ["a1-01", "a1-02"]);
    assert.equal(sanitizeProgress(merged)?.xp, 11);
    assert.equal(sanitizeProgress({ version: 99 }), null);
  });
});
