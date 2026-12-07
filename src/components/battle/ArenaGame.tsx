"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Button } from "@/components/ui/Button";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { evaluateTabPenalty, MAX_TAB_WARNINGS } from "@/lib/anti-cheat";
import { generateQuiz, type QuizQuestion } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import type { PublicPvpMatch } from "@/server/pvp/types";
import type { PlayerPvpStats } from "@/server/repos/pvp";
import type { PvpRankingRow } from "@/server/repos/rankings-view";
import type { CefrLevel, VocabWord } from "@/types/content";
import type { SessionUser } from "@/types/user";
import {
  BATTLE_HEROES,
  BATTLE_MAPS,
  computeHeroStrike,
  pickOpponentHero,
} from "./battle-data";
import { BattleLobby } from "./BattleLobby";
import { playHurtSfx, playKoSfx, playSkillSfx, playVictorySfx } from "./battle-sfx";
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

const MAX_PLAYER_HP = 100;
const ROUND_SECONDS = 8;
const TOTAL_ROUNDS = 12;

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
  const [phase, setPhase] = useState<"lobby" | "countdown" | "battle" | "over">("lobby");
  const [countdown, setCountdown] = useState<number | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [round, setRound] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [botHp, setBotHp] = useState(BATTLE_MAPS.A1.bossHp);
  const [combo, setCombo] = useState(0);
  const [log, setLog] = useState("Sẵn sàng chiến đấu!");
  const [locked, setLocked] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [hits, setHits] = useState(0);

  // Anti-spam (ref khóa ngay trong cùng 1 frame) & Anti-cheat (chuyển tab)
  const answeredRoundRef = useRef(-1);
  const [tabWarnings, setTabWarnings] = useState(0);
  const tabWarningsRef = useRef(0);
  const [cheatBanner, setCheatBanner] = useState<string | null>(null);
  const [forfeitedByCheat, setForfeitedByCheat] = useState(false);

  // Hoạt ảnh xương 3 pha (dash -> attack/hurt -> return)
  const [playerState, setPlayerState] = useState<FighterState>("idle");
  const [opponentState, setOpponentState] = useState<FighterState>("idle");
  const [playerDashingIn, setPlayerDashingIn] = useState(false);
  const [opponentDashingIn, setOpponentDashingIn] = useState(false);
  const [activeVfx, setActiveVfx] = useState<ActiveTurnFx | null>(null);
  const [shaking, setShaking] = useState(false);

  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  const schedule = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const activeMap = BATTLE_MAPS[level];
  const opponentHero = pickOpponentHero(level, hero.id);
  const current = questions[round];

  const startBotMatch = () => {
    clearTimers();
    const map = BATTLE_MAPS[level];
    const generated = generateQuiz(wordsByLevel[level], allWords, TOTAL_ROUNDS, ["en-vi", "vi-en"]);
    setQuestions(generated);
    setRound(0);
    setTimeLeft(ROUND_SECONDS);
    setElapsedSeconds(0);
    setPlayerHp(MAX_PLAYER_HP);
    setBotHp(map.bossHp);
    setCombo(0);
    setLog(`${hero.name} đối đầu ${pickOpponentHero(level, hero.id).name}!`);
    setLocked(false);
    setPicked(null);
    setHits(0);
    answeredRoundRef.current = -1;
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
    [awardXp, soundOn, schedule],
  );

  const handleAnswer = useCallback(
    (optionIndex: number | null, reason: "choice" | "timeout" | "tab_switch" = "choice") => {
      if (phase !== "battle" || !current) return;
      // CHỐNG SPAM TUYỆT ĐỐI: mỗi câu chỉ nhận ĐÚNG 1 lần chọn
      if (locked || answeredRoundRef.current === round) return;
      answeredRoundRef.current = round;
      setLocked(true);
      setPicked(optionIndex);

      const isCorrect = reason === "choice" && optionIndex === current.answerIndex;
      recordWord(current.wordId, isCorrect);
      const seq = Date.now();

      if (isCorrect) {
        const nextCombo = combo + 1;
        const strike = computeHeroStrike(hero, timeLeft, nextCombo);
        const nextBotHp = Math.max(0, botHp - strike.damage);
        const nextPlayerHp = Math.min(MAX_PLAYER_HP, playerHp + strike.heal);

        setCombo(nextCombo);
        setHits((h) => h + 1);
        setLog(strike.label);

        setPlayerState("dash");
        setPlayerDashingIn(true);

        schedule(() => {
          setPlayerState("attack");
          setOpponentState(nextBotHp <= 0 ? "ko" : "hurt");
          setBotHp(nextBotHp);
          setPlayerHp(nextPlayerHp);
          setActiveVfx({
            seq,
            attacker: "player",
            heroId: hero.id,
            damage: strike.damage,
            heal: strike.heal,
            isCrit: strike.isCrit,
          });
          if (strike.isCrit || hero.id === "axe") {
            setShaking(true);
            schedule(() => setShaking(false), 360);
          }
          if (soundOn) playSkillSfx(hero.id, strike.isCrit);
        }, 190);

        schedule(() => {
          setPlayerDashingIn(false);
          setActiveVfx(null);
          if (nextBotHp <= 0 || round + 1 >= questions.length) {
            finishMatch(nextPlayerHp, nextBotHp);
          } else {
            setPlayerState("idle");
            setOpponentState("idle");
            setRound((r) => r + 1);
            setTimeLeft(ROUND_SECONDS);
            setLocked(false);
            setPicked(null);
          }
        }, 920);
      } else {
        const botDmg = activeMap.bossDamage;
        const nextPlayerHp = Math.max(0, playerHp - botDmg);
        setCombo(0);
        setLog(
          reason === "tab_switch"
            ? `⚠️ Rời tab! Chấm sai câu này — ${opponentHero.name} phản công (-${botDmg} HP).`
            : optionIndex === null
              ? `⏱️ Hết giờ! ${opponentHero.name} tung ${opponentHero.skillName} (-${botDmg} HP).`
              : `💥 Sai rồi! Đáp án: "${current.options[current.answerIndex]}". ${opponentHero.name} phản công (-${botDmg} HP).`,
        );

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
            damage: botDmg,
            heal: 0,
            isCrit: false,
          });
          setShaking(true);
          schedule(() => setShaking(false), 340);
          if (soundOn) playHurtSfx();
        }, 190);

        schedule(() => {
          setOpponentDashingIn(false);
          setActiveVfx(null);
          if (nextPlayerHp <= 0 || round + 1 >= questions.length) {
            finishMatch(nextPlayerHp, botHp);
          } else {
            setPlayerState("idle");
            setOpponentState("idle");
            setRound((r) => r + 1);
            setTimeLeft(ROUND_SECONDS);
            setLocked(false);
            setPicked(null);
          }
        }, 960);
      }
    },
    [
      phase,
      current,
      locked,
      round,
      recordWord,
      combo,
      hero,
      timeLeft,
      botHp,
      playerHp,
      schedule,
      soundOn,
      questions.length,
      finishMatch,
      activeMap.bossDamage,
      opponentHero,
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
      setPlayerHp(0);
      setForfeitedByCheat(true);
      setCheatBanner(`🚫 Bạn đã rời cửa sổ quá ${MAX_TAB_WARNINGS} lần — Tự động xử thua!`);
      finishMatch(0, botHp, true);
      return;
    }

    setCheatBanner(
      `⚠️ Cảnh báo gian lận (${nextCount}/${MAX_TAB_WARNINGS}): Rời tab bị chấm sai câu hiện tại! (Quá ${MAX_TAB_WARNINGS} lần xử thua)`,
    );
    schedule(() => setCheatBanner(null), 3400);
    handleAnswer(null, "tab_switch");
  }, [phase, clearTimers, finishMatch, botHp, schedule, handleAnswer]);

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
          <PvpPanel
            user={user}
            level={level}
            hero={hero}
            myStats={myPvpStats}
            topRankings={topRankings}
            onEnterMatch={(matchId, initial) => setActivePvp({ matchId, initial })}
          />
        ) : null}

        <BattleLobby
          level={level}
          hero={hero}
          totalRounds={TOTAL_ROUNDS}
          roundSeconds={ROUND_SECONDS}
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

  const overlay =
    phase === "battle" && current ? (
      <div className="rounded-xl border-2 border-ink bg-[#FAF6EE]/95 px-3 py-2 text-zinc-950 shadow-neo-sm">
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
          <span>
            Câu {round + 1} / {questions.length}
          </span>
          <span className="rounded border border-ink/70 bg-white px-1.5 py-0.5 text-[10px]">
            {current.kind === "en-vi" ? "Anh → Việt" : "Việt → Anh"} · Chọn 1 lần
          </span>
          <span className="text-emerald-700">Đúng: {hits}</span>
        </div>

        <p className="mt-1 text-center font-display text-xl font-bold leading-tight sm:text-2xl">
          {current.prompt}
        </p>
        <p className="truncate text-center text-[10px] font-medium text-zinc-600">{log}</p>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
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
                  "inline-flex items-center justify-start gap-1.5 rounded-lg border-2 border-ink px-2.5 py-1.5 text-left text-xs font-semibold text-zinc-950 transition active:translate-y-[1px] disabled:cursor-not-allowed",
                  style,
                )}
              >
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-ink bg-paper text-[10px] font-bold">
                  {idx + 1}
                </span>
                <span className="truncate">{opt}</span>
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
          {forfeitedByCheat
            ? `Bạn đã chuyển tab / rời cửa sổ quá ${MAX_TAB_WARNINGS} lần.`
            : (
              <>
                <strong>
                  {hits}/{round + 1}
                </strong>{" "}
                Đúng · <strong>{elapsedSeconds.toFixed(1)}s</strong>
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
        maxPlayerHp={MAX_PLAYER_HP}
        botHp={botHp}
        maxBotHp={activeMap.bossHp}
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
              className="rounded-md border-2 border-ink bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm hover:bg-amber-100"
            >
              ⇄ Đổi trình độ
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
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
