"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Button } from "@/components/ui/Button";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { useBattleBgm } from "@/hooks/useBattleBgm";
import { evaluateTabPenalty, MAX_TAB_WARNINGS } from "@/lib/anti-cheat";
import { generateQuiz, type QuizQuestion } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import type { PublicPvpMatch } from "@/server/pvp/types";
import type { PlayerPvpStats } from "@/server/repos/pvp";
import type { PvpRankingRow } from "@/server/repos/rankings-view";
import type { CefrLevel, VocabWord } from "@/types/content";
import type { SessionUser } from "@/types/user";
import {
  ARENA_FLAT_DAMAGE,
  ARENA_MAX_HP,
  ARENA_TOTAL_ROUNDS,
  BATTLE_HEROES,
  BATTLE_MAPS,
  BOT_PROFILE_BY_LEVEL,
  computeHeroStrike,
  pickOpponentHero,
} from "./battle-data";
import { BattleLobby } from "./BattleLobby";
import { playHurtSfx, playKoSfx, playSkillSfx, playVictorySfx } from "./battle-sfx";
import { MAP_BGM_TRACKS } from "./bgm-tracks";
import { BattleStage } from "./BattleStage";
import { PvpArena } from "./PvpArena";
import { PvpPanel } from "./PvpPanel";
import type { ActiveTurnFx, BattleHero, FighterState } from "./types";

interface ArenaGameProps {
  wordsByLevel: Record<CefrLevel, VocabWord[]>;
  allWords: VocabWord[];
  user: SessionUser | null;
  myPvpStats: PlayerPvpStats | null;
  topRankings: PvpRankingRow[];
}

const ROUND_SECONDS = 8;

type BotRoundStatus = "thinking" | "wrong" | "struck" | "missed";

export function ArenaGame({
  wordsByLevel,
  allWords,
  user,
  myPvpStats,
  topRankings,
}: ArenaGameProps) {
  const { awardXp, recordWord } = useProgress();

  const [arenaMode, setArenaMode] = useState<"bot" | "pvp">("bot");
  const [activePvp, setActivePvp] = useState<{ matchId: string; initial?: PublicPvpMatch } | null>(null);

  const [level, setLevel] = useState<CefrLevel>("A1");
  const [hero, setHero] = useState<BattleHero>(BATTLE_HEROES[0]);
  const [soundOn, setSoundOn] = useState(true);
  const [previewingBgm, setPreviewingBgm] = useState(false);
  const [phase, setPhase] = useState<"lobby" | "countdown" | "battle" | "over">("lobby");

  const { bgmOn, toggleBgm, unlockAudio } = useBattleBgm({
    level,
    active: (phase === "lobby" && previewingBgm) || phase === "countdown" || phase === "battle",
    yieldControl: Boolean(activePvp),
  });
  const activeTrack = MAP_BGM_TRACKS[level];
  const [countdown, setCountdown] = useState<number | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [round, setRound] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [playerHp, setPlayerHp] = useState(ARENA_MAX_HP);
  const [botHp, setBotHp] = useState(ARENA_MAX_HP);
  const [combo, setCombo] = useState(0);
  const [log, setLog] = useState("Trả lời đúng trước máy để giành quyền tấn công!");
  const [botStatus, setBotStatus] = useState<BotRoundStatus>("thinking");
  const [locked, setLocked] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [hits, setHits] = useState(0);

  // Refs khóa lượt & đồng bộ HP tuyệt đối (chống spam, chống đụng độ giữa người & máy)
  const playerHpRef = useRef(ARENA_MAX_HP);
  const botHpRef = useRef(ARENA_MAX_HP);
  const playerAnsweredRef = useRef(-1);
  const roundResolvedRef = useRef(-1);
  const botWrongRoundRef = useRef(-1);
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [tabWarnings, setTabWarnings] = useState(0);
  const tabWarningsRef = useRef(0);
  const [cheatBanner, setCheatBanner] = useState<string | null>(null);
  const [forfeitedByCheat, setForfeitedByCheat] = useState(false);

  // Hoạt ảnh 3D 3 pha (dash -> attack/hurt -> return)
  const [playerState, setPlayerState] = useState<FighterState>("idle");
  const [opponentState, setOpponentState] = useState<FighterState>("idle");
  const [playerDashingIn, setPlayerDashingIn] = useState(false);
  const [opponentDashingIn, setOpponentDashingIn] = useState(false);
  const [activeVfx, setActiveVfx] = useState<ActiveTurnFx | null>(null);
  const [shaking, setShaking] = useState(false);

  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const clearBotTimer = useCallback(() => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }, []);
  const clearTimers = useCallback(() => {
    clearBotTimer();
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, [clearBotTimer]);
  const schedule = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const activeMap = BATTLE_MAPS[level];
  const opponentHero = pickOpponentHero(level, hero.id);
  const current = questions[round];

  const startBotMatch = () => {
    unlockAudio();
    setPreviewingBgm(false);
    clearTimers();
    const generated = generateQuiz(wordsByLevel[level], allWords, ARENA_TOTAL_ROUNDS, ["en-vi", "vi-en"]);
    setQuestions(generated);
    setRound(0);
    setTimeLeft(ROUND_SECONDS);
    setElapsedSeconds(0);
    playerHpRef.current = ARENA_MAX_HP;
    botHpRef.current = ARENA_MAX_HP;
    setPlayerHp(ARENA_MAX_HP);
    setBotHp(ARENA_MAX_HP);
    setCombo(0);
    setBotStatus("thinking");
    setLog(`Ai trả lời đúng trước sẽ tấn công gây ${ARENA_FLAT_DAMAGE} sát thương!`);
    setLocked(false);
    setPicked(null);
    setHits(0);
    playerAnsweredRef.current = -1;
    roundResolvedRef.current = -1;
    botWrongRoundRef.current = -1;
    tabWarningsRef.current = 0;
    setTabWarnings(0);
    setCheatBanner(null);
    setForfeitedByCheat(false);
    setPlayerState("idle");
    setOpponentState("idle");
    setPlayerDashingIn(false);
    setOpponentDashingIn(false);
    setActiveVfx(null);
    setShaking(false);

    setPhase("countdown");
    setCountdown(2);
    schedule(() => setCountdown(1), 500);
    schedule(() => setCountdown(0), 1000);
    schedule(() => {
      setCountdown(null);
      setPhase("battle");
    }, 1380);
  };

  useEffect(() => {
    if (phase !== "battle") return;
    const id = setInterval(() => setElapsedSeconds((s) => Number((s + 0.1).toFixed(1))), 100);
    return () => clearInterval(id);
  }, [phase]);

  const finishMatch = useCallback(
    (finalPlayerHp: number, finalBotHp: number, byCheat = false) => {
      clearBotTimer();
      const won = !byCheat && (finalBotHp <= 0 || finalPlayerHp > finalBotHp);
      setPlayerDashingIn(false);
      setOpponentDashingIn(false);
      setActiveVfx(null);
      if (byCheat || finalPlayerHp <= 0) {
        setPlayerState("ko");
        setOpponentState("victory");
        if (soundOn) playKoSfx();
      } else if (finalBotHp <= 0) {
        setOpponentState("ko");
        setPlayerState("victory");
        if (soundOn) playKoSfx();
      } else {
        setPlayerState(won ? "victory" : "idle");
        setOpponentState(won ? "idle" : "victory");
      }
      if (won) {
        awardXp(15, 3);
        schedule(() => {
          if (soundOn) playVictorySfx();
        }, 250);
      }
      setPhase("over");
    },
    [awardXp, soundOn, schedule, clearBotTimer],
  );

  const advanceOrFinish = useCallback(
    (nextRound: number) => {
      const pHp = playerHpRef.current;
      const bHp = botHpRef.current;
      if (pHp <= 0 || bHp <= 0 || nextRound >= questions.length) {
        finishMatch(pHp, bHp);
      } else {
        setPlayerState("idle");
        setOpponentState("idle");
        setBotStatus("thinking");
        setRound(nextRound);
        setTimeLeft(ROUND_SECONDS);
        setLocked(false);
        setPicked(null);
      }
    },
    [questions.length, finishMatch],
  );

  /** Thực thi đòn tấn công đồng đều 20 sát thương (không bạo kích) cho bên trả lời đúng trước. */
  const executeBotStrike = useCallback(
    (roundIdx: number, message: string) => {
      if (roundResolvedRef.current === roundIdx) return;
      roundResolvedRef.current = roundIdx;
      playerAnsweredRef.current = roundIdx;
      clearBotTimer();
      setLocked(true);
      setCombo(0);
      setBotStatus("struck");
      setLog(message);

      const nextPlayerHp = Math.max(0, playerHpRef.current - ARENA_FLAT_DAMAGE);
      playerHpRef.current = nextPlayerHp;
      const seq = Date.now();

      setOpponentState("dash");
      setOpponentDashingIn(true);

      schedule(() => {
        setOpponentState("attack");
        setPlayerState(nextPlayerHp <= 0 ? "ko" : "hurt");
        setPlayerHp(nextPlayerHp);
        setActiveVfx({
          seq,
          attacker: "bot",
          heroId: opponentHero.id,
          damage: ARENA_FLAT_DAMAGE,
          heal: 0,
          isCrit: false,
        });
        setShaking(true);
        schedule(() => setShaking(false), 300);
        if (soundOn) playHurtSfx();
      }, 190);

      schedule(() => {
        setOpponentDashingIn(false);
        setActiveVfx(null);
        advanceOrFinish(roundIdx + 1);
      }, 940);
    },
    [clearBotTimer, opponentHero.id, schedule, soundOn, advanceOrFinish],
  );

  const executePlayerStrike = useCallback(
    (roundIdx: number) => {
      if (roundResolvedRef.current === roundIdx) return;
      roundResolvedRef.current = roundIdx;
      playerAnsweredRef.current = roundIdx;
      clearBotTimer();
      setLocked(true);
      setBotStatus("missed");

      const strike = computeHeroStrike(hero);
      const nextBotHp = Math.max(0, botHpRef.current - strike.damage);
      botHpRef.current = nextBotHp;
      const seq = Date.now();

      setCombo((c) => c + 1);
      setHits((h) => h + 1);
      setLog(`⚡ Bạn trả lời đúng trước! ${strike.label}`);

      setPlayerState("dash");
      setPlayerDashingIn(true);

      schedule(() => {
        setPlayerState("attack");
        setOpponentState(nextBotHp <= 0 ? "ko" : "hurt");
        setBotHp(nextBotHp);
        setActiveVfx({
          seq,
          attacker: "player",
          heroId: hero.id,
          damage: strike.damage,
          heal: 0,
          isCrit: false,
        });
        if (soundOn) playSkillSfx(hero.id, false);
      }, 190);

      schedule(() => {
        setPlayerDashingIn(false);
        setActiveVfx(null);
        advanceOrFinish(roundIdx + 1);
      }, 920);
    },
    [clearBotTimer, hero, schedule, soundOn, advanceOrFinish],
  );

  const resolveNoAttackRound = useCallback(
    (roundIdx: number, message: string) => {
      if (roundResolvedRef.current === roundIdx) return;
      roundResolvedRef.current = roundIdx;
      playerAnsweredRef.current = roundIdx;
      clearBotTimer();
      setLocked(true);
      setCombo(0);
      setLog(message);
      schedule(() => advanceOrFinish(roundIdx + 1), 850);
    },
    [clearBotTimer, schedule, advanceOrFinish],
  );

  // Máy suy nghĩ & đua trả lời đúng trước trong từng câu hỏi
  useEffect(() => {
    if (phase !== "battle" || !current) return;
    if (roundResolvedRef.current === round) return;

    clearBotTimer();
    const profile = BOT_PROFILE_BY_LEVEL[level];
    const thinkMs = Math.round(profile.minMs + Math.random() * (profile.maxMs - profile.minMs));

    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      if (roundResolvedRef.current === round) return;

      const botCorrect = Math.random() < profile.accuracy;
      if (botCorrect) {
        recordWord(current.wordId, false);
        executeBotStrike(
          round,
          `⚡ ${opponentHero.name} trả lời đúng trước! (${current.options[current.answerIndex]}) — -${ARENA_FLAT_DAMAGE} HP!`,
        );
      } else {
        botWrongRoundRef.current = round;
        setBotStatus("wrong");
        if (playerAnsweredRef.current === round) {
          resolveNoAttackRound(
            round,
            `😅 Cả bạn và ${opponentHero.name} đều chọn sai! Đáp án: "${current.options[current.answerIndex]}".`,
          );
        } else {
          setLog(`🤖 ${opponentHero.name} chọn sai! Cơ hội trả lời đúng để tấn công!`);
        }
      }
    }, thinkMs);

    return () => clearBotTimer();
  }, [phase, round, current, level, opponentHero.name, clearBotTimer, recordWord, executeBotStrike, resolveNoAttackRound]);

  const handleAnswer = useCallback(
    (optionIndex: number | null, reason: "choice" | "timeout" | "tab_switch" = "choice") => {
      if (phase !== "battle" || !current) return;

      if (reason === "timeout") {
        if (roundResolvedRef.current === round) return;
        recordWord(current.wordId, false);
        resolveNoAttackRound(
          round,
          `⏱️ Hết giờ! Không ai trả lời đúng câu này (Đáp án: "${current.options[current.answerIndex]}").`,
        );
        return;
      }

      if (reason === "tab_switch") {
        if (roundResolvedRef.current === round) return;
        recordWord(current.wordId, false);
        executeBotStrike(
          round,
          `⚠️ Rời tab! Chấm sai câu này — ${opponentHero.name} tấn công (-${ARENA_FLAT_DAMAGE} HP).`,
        );
        return;
      }

      // CHỐNG SPAM TUYỆT ĐỐI: mỗi câu chỉ nhận ĐÚNG 1 lần chọn
      if (locked || playerAnsweredRef.current === round || roundResolvedRef.current === round) return;
      playerAnsweredRef.current = round;
      setLocked(true);
      setPicked(optionIndex);

      const isCorrect = optionIndex === current.answerIndex;
      recordWord(current.wordId, isCorrect);

      if (isCorrect) {
        executePlayerStrike(round);
        return;
      }

      // Người chơi chọn sai trước: nếu máy cũng đã chọn sai thì hòa lượt; ngược lại máy chốt đáp án ngay sau 520ms
      setCombo(0);
      if (botWrongRoundRef.current === round) {
        resolveNoAttackRound(
          round,
          `😅 Cả hai đều chọn sai! Đáp án đúng: "${current.options[current.answerIndex]}" — Không ai tấn công.`,
        );
        return;
      }

      setLog(`❌ Sai rồi! Đang chờ ${opponentHero.name} trả lời câu này...`);
      clearBotTimer();
      const profile = BOT_PROFILE_BY_LEVEL[level];
      botTimerRef.current = setTimeout(() => {
        botTimerRef.current = null;
        if (roundResolvedRef.current === round) return;
        const botCorrect = Math.random() < profile.accuracy;
        if (botCorrect) {
          executeBotStrike(
            round,
            `⚡ ${opponentHero.name} trả lời đúng ("${current.options[current.answerIndex]}") và tấn công (-${ARENA_FLAT_DAMAGE} HP)!`,
          );
        } else {
          botWrongRoundRef.current = round;
          setBotStatus("wrong");
          resolveNoAttackRound(
            round,
            `😅 ${opponentHero.name} cũng chọn sai! Đáp án: "${current.options[current.answerIndex]}" — Hòa lượt!`,
          );
        }
      }, 520);
    },
    [
      phase,
      current,
      round,
      locked,
      level,
      recordWord,
      opponentHero.name,
      clearBotTimer,
      executePlayerStrike,
      executeBotStrike,
      resolveNoAttackRound,
    ],
  );

  // Chống gian lận chuyển tab / rời cửa sổ ở chế độ đấu với máy
  const onBotTabViolation = useCallback(() => {
    if (phase !== "battle") return;
    const nextCount = tabWarningsRef.current + 1;
    tabWarningsRef.current = nextCount;
    setTabWarnings(nextCount);

    if (evaluateTabPenalty(nextCount) === "forfeit") {
      clearTimers();
      playerHpRef.current = 0;
      setPlayerHp(0);
      setForfeitedByCheat(true);
      setCheatBanner(`🚫 Bạn đã rời cửa sổ quá ${MAX_TAB_WARNINGS} lần — Tự động xử thua!`);
      finishMatch(0, botHpRef.current, true);
      return;
    }

    setCheatBanner(
      `⚠️ Cảnh báo gian lận (${nextCount}/${MAX_TAB_WARNINGS}): Rời tab bị chấm sai câu hiện tại! (Quá ${MAX_TAB_WARNINGS} lần xử thua)`,
    );
    schedule(() => setCheatBanner(null), 3400);
    handleAnswer(null, "tab_switch");
  }, [phase, clearTimers, finishMatch, schedule, handleAnswer]);

  useAntiCheat({
    enabled: arenaMode === "bot" && phase === "battle",
    onViolation: onBotTabViolation,
  });

  // Đếm ngược câu hỏi
  useEffect(() => {
    if (phase !== "battle" || locked) return;
    if (timeLeft <= 0) {
      handleAnswer(null, "timeout");
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => Math.max(0, Number((t - 0.1).toFixed(1)))), 100);
    return () => clearTimeout(id);
  }, [phase, locked, timeLeft, handleAnswer]);

  // Phím tắt 1-4
  useEffect(() => {
    if (phase !== "battle" || locked) return;
    function onKeyDown(e: KeyboardEvent) {
      if (["1", "2", "3", "4"].includes(e.key)) {
        handleAnswer(Number(e.key) - 1, "choice");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, locked, handleAnswer]);

  // Nếu đang trong trận PvP 1v1
  if (activePvp) {
    return (
      <PvpArena
        matchId={activePvp.matchId}
        initialMatch={activePvp.initial}
        onExit={() => setActivePvp(null)}
      />
    );
  }

  if (phase === "lobby") {
    return (
      <div className="space-y-6">
        {/* Thanh chuyển chế độ: Đấu với Máy vs PvP 1v1 Leo Rank */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setArenaMode("bot")}
            className={cn(
              "neo-btn px-4 py-2 text-sm",
              arenaMode === "bot" ? "bg-ink text-card" : "bg-card text-ink hover:bg-paper",
            )}
          >
            🤖 Đấu với máy (Luyện tập)
          </button>
          <button
            type="button"
            onClick={() => setArenaMode("pvp")}
            className={cn(
              "neo-btn px-4 py-2 text-sm",
              arenaMode === "pvp" ? "bg-brand text-white" : "bg-card text-ink hover:bg-paper",
            )}
          >
            ⚔️ Đấu PvP 1v1 (Leo Rank Elo)
          </button>
        </div>

        {arenaMode === "pvp" ? (
          <div className="motion-panel-in">
            <PvpPanel
              user={user}
              level={level}
              hero={hero}
              myStats={myPvpStats}
              topRankings={topRankings}
              onEnterMatch={(matchId, initial) => {
                unlockAudio();
                setPreviewingBgm(false);
                setActivePvp({ matchId, initial });
              }}
            />
          </div>
        ) : null}

        <BattleLobby
          level={level}
          hero={hero}
          totalRounds={ARENA_TOTAL_ROUNDS}
          roundSeconds={ROUND_SECONDS}
          previewingBgm={previewingBgm && bgmOn}
          onTogglePreviewBgm={() => {
            unlockAudio();
            if (!bgmOn) {
              toggleBgm();
              setPreviewingBgm(true);
            } else {
              setPreviewingBgm((p) => !p);
            }
          }}
          onSelectLevel={setLevel}
          onSelectHero={setHero}
          onStart={startBotMatch}
        />
      </div>
    );
  }

  const won = !forfeitedByCheat && (botHp <= 0 || playerHp > botHp);
  const draw = !forfeitedByCheat && playerHp === botHp && botHp > 0;
  const questionTimerPct = Math.max(0, Math.min(100, (timeLeft / ROUND_SECONDS) * 100));

  const botStatusLabel =
    botStatus === "wrong"
      ? "🤖 Máy chọn sai!"
      : botStatus === "struck"
        ? "⚡ Máy nhanh hơn!"
        : botStatus === "missed"
          ? "⚡ Bạn nhanh hơn!"
          : "🤖 Máy đang suy nghĩ...";

  const overlay =
    phase === "battle" && current ? (
      <div className="rounded-xl border-2 border-ink bg-[#FAF6EE]/95 px-3 py-2 text-zinc-950 shadow-neo-sm">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold">
          <span className="whitespace-nowrap">
            Câu {round + 1}/{questions.length}
          </span>
          <span className="whitespace-nowrap rounded border border-ink/70 bg-white px-1.5 py-0.5 text-[10px]">
            {current.kind === "en-vi" ? "Anh → Việt" : "Việt → Anh"} · -{ARENA_FLAT_DAMAGE} HP
          </span>
          <span
            className={cn(
              "whitespace-nowrap",
              botStatus === "wrong" || botStatus === "missed"
                ? "text-emerald-700"
                : botStatus === "struck"
                  ? "text-rose-600"
                  : "text-amber-700",
            )}
          >
            {botStatusLabel}
          </span>
        </div>

        <p className="mt-1.5 text-center font-display text-xl font-bold leading-tight sm:text-2xl">
          {current.prompt}
        </p>
        <p className="mt-0.5 line-clamp-2 text-center text-[11px] font-medium leading-snug text-zinc-600">{log}</p>

        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {current.options.map((opt, idx) => {
            let style = "bg-white hover:bg-amber-50";
            if (locked) {
              if (idx === current.answerIndex) style = "bg-emerald-200 border-dashed";
              else if (idx === picked) style = "bg-rose-200";
              else style = "bg-white/70 opacity-60";
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={locked}
                onClick={() => handleAnswer(idx, "choice")}
                className={cn(
                  "inline-flex items-center justify-start gap-2 rounded-lg border-2 border-ink px-2.5 py-2 text-left text-xs font-semibold leading-snug text-zinc-950 transition active:translate-y-[1px] disabled:cursor-not-allowed sm:py-1.5",
                  style,
                )}
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-ink bg-paper text-[10px] font-bold sm:h-4 sm:w-4">
                  {idx + 1}
                </span>
                <span className="break-words">{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-300">
          <div
            className={cn(
              "h-full transition-all duration-100",
              timeLeft <= 2.5 ? "bg-rose-500" : "bg-amber-500",
            )}
            style={{ width: `${questionTimerPct}%` }}
          />
        </div>
      </div>
    ) : phase === "over" ? (
      <div className="anim-battle-pop rounded-xl border-2 border-ink bg-[#FAF6EE]/95 px-4 py-3 text-center text-zinc-950 shadow-neo">
        <h2 className="font-display text-2xl font-bold">
          {forfeitedByCheat ? "🚫 XỬ THUA (VI PHẠM)" : won ? "🏆 THẮNG!" : draw ? "🤝 HÒA!" : "🛡️ THUA CUỘC"}
        </h2>
        <p className="mt-0.5 text-xs text-zinc-700">
          {forfeitedByCheat ? (
            `Bạn đã chuyển tab / rời cửa sổ quá ${MAX_TAB_WARNINGS} lần.`
          ) : (
            <>
              Giành quyền đánh{" "}
              <strong>
                {hits}/{Math.min(questions.length, round + 1)}
              </strong>{" "}
              câu · <strong>{elapsedSeconds.toFixed(1)}s</strong>
              {won ? " · Nhận +15 XP!" : ""}
            </>
          )}
        </p>
        <div className="mt-2.5 flex flex-wrap justify-center gap-2">
          <Button size="sm" variant="primary" onClick={startBotMatch}>
            Đấu tiếp
          </Button>
          <Button
            size="sm"
            onClick={() => {
              clearTimers();
              setPhase("lobby");
            }}
          >
            Đổi trình độ
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <div className="mx-auto max-w-5xl">
      <BattleStage
        map={activeMap}
        playerHero={hero}
        opponentHero={opponentHero}
        playerLabel={user ? user.name : `Bạn · ${hero.name}`}
        playerAvatar={user ? user.image : undefined}
        playerState={playerState}
        opponentState={opponentState}
        playerDashingIn={playerDashingIn}
        opponentDashingIn={opponentDashingIn}
        playerHp={playerHp}
        maxPlayerHp={ARENA_MAX_HP}
        botHp={botHp}
        maxBotHp={ARENA_MAX_HP}
        elapsedSeconds={elapsedSeconds}
        combo={combo}
        tabWarnings={tabWarnings}
        maxTabWarnings={MAX_TAB_WARNINGS}
        cheatBanner={cheatBanner}
        countdown={countdown}
        activeVfx={activeVfx}
        shaking={shaking}
        topControls={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setPhase("lobby");
              }}
              className="whitespace-nowrap rounded-md border-2 border-ink bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm hover:bg-amber-100 sm:px-2.5"
            >
              ⇄ <span className="sm:hidden">Đổi</span>
              <span className="hidden sm:inline">Đổi trình độ</span>
            </button>
            <button
              type="button"
              onClick={toggleBgm}
              title={
                bgmOn
                  ? `Tắt nhạc nền (${activeTrack.title})`
                  : `Bật nhạc nền (${activeTrack.title})`
              }
              aria-label="Bật tắt nhạc nền bản đồ"
              className={cn(
                "inline-flex items-center gap-1 rounded-md border-2 border-ink px-2 py-0.5 text-[11px] font-bold shadow-neo-sm transition hover:bg-amber-100",
                bgmOn ? "bg-amber-200/95 text-zinc-950" : "bg-white/95 text-zinc-500",
              )}
            >
              {bgmOn && (phase === "countdown" || phase === "battle") ? (
                <span className="bgm-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <span>🎵</span>
              )}
              <span className="hidden sm:inline">{bgmOn ? activeTrack.title : "Tắt nhạc"}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"}
              aria-label="Bật tắt âm thanh"
              className="rounded-md border-2 border-ink bg-white/95 px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm hover:bg-amber-100"
            >
              {soundOn ? "🔊" : "🔇"}
            </button>
          </div>
        }
        quizOverlay={overlay}
      />
    </div>
  );
}
