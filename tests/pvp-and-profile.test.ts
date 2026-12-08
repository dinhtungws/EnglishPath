import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ARENA_FLAT_DAMAGE,
  ARENA_TOTAL_ROUNDS,
  BATTLE_HEROES,
  computeHeroStrike,
} from "../src/components/battle/battle-data.ts";
import { evaluateTabPenalty, MAX_TAB_WARNINGS } from "../src/lib/anti-cheat.ts";
import {
  detectImageExtension,
  isValidAvatarPreset,
  sanitizeDisplayName,
} from "../src/lib/profile-validate.ts";
import { computeElo, getRankTier, INITIAL_RATING } from "../src/lib/ranking.ts";
import type { QuizQuestion } from "../src/lib/quiz.ts";
import { PvpEngine } from "../src/server/pvp/engine.ts";
import type { PvpParticipantInput } from "../src/server/pvp/types.ts";

function fakeQuestions(count = 4): QuizQuestion[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `q-${i}`,
    kind: "en-vi",
    wordId: `a1-01-0${i + 1}`,
    prompt: `word-${i}`,
    hint: null,
    options: ["wrongA", "right", "wrongB", "wrongC"],
    answerIndex: 1,
  }));
}

const alice: PvpParticipantInput = {
  userId: "u-alice",
  name: "Alice",
  image: "preset:knight",
  rating: INITIAL_RATING,
  heroId: "knight",
};

const bob: PvpParticipantInput = {
  userId: "u-bob",
  name: "Bob",
  image: "preset:assassin",
  rating: INITIAL_RATING,
  heroId: "assassin",
};

const charlie: PvpParticipantInput = {
  userId: "u-charlie",
  name: "Charlie",
  image: null,
  rating: INITIAL_RATING,
  heroId: "mage",
};

describe("Elo ranking & tiers", () => {
  it("tính điểm thắng/thua đối xứng, không âm, và phân bậc chính xác", () => {
    const res = computeElo(1000, 1000, "a", 0, 0);
    assert.equal(res.deltaA, 16);
    assert.equal(res.deltaB, -16);
    assert.equal(res.nextA, 1016);
    assert.equal(res.nextB, 984);

    const floor = computeElo(4, 4, "b", 5, 5);
    assert.equal(floor.nextA, 0);
    assert.equal(floor.deltaA, -4);

    const upsetGuard = computeElo(4, 1500, "b", 5, 5);
    assert.ok(upsetGuard.deltaB >= 5);

    assert.equal(getRankTier(850).id, "bronze");
    assert.equal(getRankTier(1000).id, "silver");
    assert.equal(getRankTier(1250).id, "gold");
    assert.equal(getRankTier(1450).id, "platinum");
    assert.equal(getRankTier(1650).id, "diamond");
    assert.equal(getRankTier(1850).id, "master");
  });
});

describe("anti-cheat rule", () => {
  it("cảnh báo 1..3 và xử thua khi quá 3 lần", () => {
    assert.equal(MAX_TAB_WARNINGS, 3);
    assert.equal(evaluateTabPenalty(1), "wrong_only");
    assert.equal(evaluateTabPenalty(2), "wrong_only");
    assert.equal(evaluateTabPenalty(3), "wrong_only");
    assert.equal(evaluateTabPenalty(4), "forfeit");
  });
});

describe("profile validation & avatar magic bytes", () => {
  it("kiểm tra tên hiển thị & preset avatar", () => {
    assert.deepEqual(sanitizeDisplayName("  Tuấn   Anh  "), { ok: true, value: "Tuấn Anh" });
    assert.equal(sanitizeDisplayName("A").ok, false);
    assert.equal(sanitizeDisplayName("x".repeat(50)).ok, false);
    assert.equal(isValidAvatarPreset("preset:knight"), true);
    assert.equal(isValidAvatarPreset("preset:hacker"), false);
  });

  it("nhận diện PNG/JPEG/WebP bằng magic bytes và từ chối file giả", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const fake = new TextEncoder().encode("<script>alert(1)</script>");
    assert.equal(detectImageExtension(png), "png");
    assert.equal(detectImageExtension(jpg), "jpg");
    assert.equal(detectImageExtension(webp), "webp");
    assert.equal(detectImageExtension(fake), null);
  });
});

describe("PvpEngine (10 câu, đúng trước được đánh, đồng đều dame, không bạo kích)", () => {
  it("mọi tướng gây sát thương cố định bằng nhau và tuyệt đối không bạo kích", () => {
    assert.equal(ARENA_TOTAL_ROUNDS, 10);
    assert.equal(ARENA_FLAT_DAMAGE, 20);
    for (const hero of BATTLE_HEROES) {
      const strike = computeHeroStrike(hero);
      assert.equal(strike.damage, ARENA_FLAT_DAMAGE);
      assert.equal(strike.heal, 0);
      assert.equal(strike.isCrit, false);
    }
  });

  it("ghép trận 10 câu, giấu đáp án, ai đúng trước được tấn công và khóa đối thủ", () => {
    let clock = 10_000;
    const engine = new PvpEngine((_, n) => fakeQuestions(n), () => clock, () => 0.1);

    const q1 = engine.joinQueue(alice, "A1");
    assert.equal(q1.status, "queued");
    const q2 = engine.joinQueue(bob, "A1");
    assert.equal(q2.status, "matched");
    if (q2.status !== "matched") return;
    assert.equal(q2.match.questions.length, 10);

    const matchId = q2.match.id;
    // Hết thời gian đếm ngược 1.6s -> active
    clock += 2_000;
    const before = engine.getMatch(matchId, alice.userId);
    assert.equal(before.ok, true);
    if (!before.ok) return;
    const pubBefore = engine.toPublicMatch(before.match, alice.userId);
    assert.equal(pubBefore.status, "active");
    assert.equal(pubBefore.totalRounds, 10);
    // Chống gian lận: đáp án PHẢI bị giấu trước khi trả lời
    assert.equal(pubBefore.question?.answerIndex, null);

    // Câu 0: Alice chọn đúng TRƯỚC -> Bob mất đúng 20 HP, không bạo kích!
    const ans1 = engine.submitAnswer(matchId, alice.userId, 0, 1);
    assert.equal(ans1.ok, true);
    if (!ans1.ok) return;
    assert.equal(ans1.match.players[1]?.hp, 80);
    assert.equal(ans1.match.lastEvent?.damage, 20);
    assert.equal(ans1.match.lastEvent?.isCrit, false);
    assert.equal(ans1.match.roundWinnerId, alice.userId);
    // Khi đã có người đúng trước, hé lộ đáp án cho cả 2 và CHẶN đối thủ đánh bồi câu 0!
    assert.equal(engine.toPublicMatch(ans1.match, alice.userId).question?.answerIndex, 1);
    assert.equal(engine.toPublicMatch(ans1.match, bob.userId).question?.answerIndex, 1);

    const bobLate = engine.submitAnswer(matchId, bob.userId, 0, 1);
    assert.equal(bobLate.ok, false);
    if (!bobLate.ok) assert.equal(bobLate.status, 409);
    assert.equal(ans1.match.players[0].hp, 100); // Alice không mất máu

    // Chuyển sang câu 1 sau thời gian chuyển lượt
    clock += 1_200;
    const r1 = engine.getMatch(matchId, alice.userId);
    assert.equal(r1.ok, true);
    if (!r1.ok) return;
    assert.equal(r1.match.round, 1);
    assert.equal(r1.match.roundWinnerId, null);

    // Câu 1: Alice chọn SAI trước -> chưa ai mất máu, Bob vẫn có cơ hội đáp đúng để đánh!
    const aliceWrong = engine.submitAnswer(matchId, alice.userId, 1, 0);
    assert.equal(aliceWrong.ok, true);
    if (!aliceWrong.ok) return;
    assert.equal(aliceWrong.match.players[0].hp, 100);
    assert.equal(aliceWrong.match.players[1]?.hp, 80);
    // Bob chưa trả lời -> đáp án vẫn phải giấu với Bob!
    assert.equal(engine.toPublicMatch(aliceWrong.match, bob.userId).question?.answerIndex, null);

    // CHỐNG SPAM: Alice cố gửi lại câu 1 lần thứ 2 -> từ chối 409!
    const spam = engine.submitAnswer(matchId, alice.userId, 1, 1);
    assert.equal(spam.ok, false);
    if (!spam.ok) assert.equal(spam.status, 409);

    // Bob trả lời đúng câu 1 -> giành quyền tấn công, Alice mất đúng 20 HP!
    const bobHit = engine.submitAnswer(matchId, bob.userId, 1, 1);
    assert.equal(bobHit.ok, true);
    if (!bobHit.ok) return;
    assert.equal(bobHit.match.players[0].hp, 80);
    assert.equal(bobHit.match.lastEvent?.damage, 20);
    assert.equal(bobHit.match.lastEvent?.isCrit, false);
    assert.equal(bobHit.match.roundWinnerId, bob.userId);
  });

  it("tạo phòng riêng bằng mã 6 ký tự và chặn người thứ 3", () => {
    const engine = new PvpEngine((_, n) => fakeQuestions(n), () => 1_000, () => 0.9);
    const room = engine.createRoom(alice, "B1");
    const code = room.roomCode!;
    assert.equal(code.length, 6);

    const joined = engine.joinRoom(code, bob);
    assert.equal(joined.ok, true);

    const third = engine.joinRoom(code, charlie);
    assert.equal(third.ok, false);
  });

  it("chuyển tab tự chấm sai câu hiện tại, debounce double-fire, và quá 3 lần xử thua", () => {
    let clock = 5_000;
    const engine = new PvpEngine((_, n) => fakeQuestions(n), () => clock, () => 0.9);
    const room = engine.createRoom(alice, "A2");
    engine.joinRoom(room.roomCode!, bob);
    clock += 2_000; // active

    // Lần 1: tự chấm sai câu 0 + phạt đồng đều 20 HP (100 -> 80)
    const v1 = engine.reportTabSwitch(room.id, alice.userId);
    assert.equal(v1.ok, true);
    if (!v1.ok) return;
    assert.equal(v1.match.players[0].tabSwitches, 1);
    assert.equal(v1.match.players[0].hp, 80);
    assert.equal(v1.match.players[0].answers[0]?.reason, "tab_switch");
    assert.equal(v1.match.players[0].answers[0]?.correct, false);

    // Bắn trùng sau 100ms (blur + visibilitychange) -> bỏ qua không tăng thành 2
    clock += 100;
    engine.reportTabSwitch(room.id, alice.userId);
    assert.equal(v1.match.players[0].tabSwitches, 1);

    // Alice không thể bấm chọn lại câu 0 sau khi đã bị chấm sai do chuyển tab!
    const retry = engine.submitAnswer(room.id, alice.userId, 0, 1);
    assert.equal(retry.ok, false);

    // Lần 2 & 3 -> vẫn cảnh báo
    clock += 1_000;
    engine.reportTabSwitch(room.id, alice.userId);
    clock += 1_000;
    const v3 = engine.reportTabSwitch(room.id, alice.userId);
    assert.equal(v3.ok, true);
    if (v3.ok) {
      assert.equal(v3.match.players[0].tabSwitches, 3);
      assert.equal(v3.match.status, "active");
    }

    // Lần 4 (QUÁ 3 lần) -> TỰ ĐỘNG XỬ THUA (không crit)!
    clock += 1_000;
    const v4 = engine.reportTabSwitch(room.id, alice.userId);
    assert.equal(v4.ok, true);
    if (v4.ok) {
      assert.equal(v4.match.status, "finished");
      assert.equal(v4.match.endReason, "tab_cheat");
      assert.equal(v4.match.winnerId, bob.userId);
      assert.equal(v4.match.players[0].hp, 0);
      assert.equal(v4.match.lastEvent?.isCrit, false);
    }
  });
});
