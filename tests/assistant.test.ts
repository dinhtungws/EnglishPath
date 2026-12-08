import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkEnglishSentence } from "../src/server/assistant/sentence-check.ts";

describe("Assistant sentence checker", () => {
  it("phát hiện và gợi ý sửa các lỗi tiếng Anh phổ biến", () => {
    const r1 = checkEnglishSentence("he don't go to home");
    assert.ok(r1.issues.length >= 2);
    assert.equal(r1.corrected, "He doesn't go home.");

    const r2 = checkEnglishSentence("I am agree with your advices");
    assert.ok(r2.issues.length >= 2);
    assert.equal(r2.corrected, "I agree with your advice.");

    const r3 = checkEnglishSentence("She listens to music every day.");
    assert.equal(r3.issues.length, 0);
    assert.equal(r3.corrected, "She listens to music every day.");
  });
});
