"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { useBattleBgm } from "@/hooks/useBattleBgm";
import { MAX_TAB_WARNINGS } from "@/lib/anti-cheat";
import { getRankTier } from "@/lib/ranking";
import { cn } from "@/lib/utils";
import type { PublicPvpMatch } from "@/server/pvp/types";
import { ARENA_FLAT_DAMAGE, BATTLE_MAPS, HERO_BY_ID } from "./battle-data";
import { playHurtSfx, playKoSfx, playSkillSfx, playVictorySfx } from "./battle-sfx";
import { MAP_BGM_TRACKS } from "./bgm-tracks";
import { BattleStage } from "./BattleStage";
import type { ActiveTurnFx, FighterState } from "./types";

interface PvpArenaProps {
  matchId: string;
  initialMatch?: PublicPvpMatch;
  onExit: () => void;
}

export function PvpArena({ matchId, initialMatch, onExit }: PvpArenaProps) {
  const { awardXp } = useProgress();
  const [match, setMatch] = useState<PublicPvpMatch | null>(initialMatch ?? null);
  const [soundOn, setSoundOn] = useState(true);
  const [copied, setCopied] = useState(false);

  const pvpLevel = match?.level ?? "A1";
  const isLiveBattle = match?.status === "countdown" || match?.status === "active";
  const { bgmOn, toggleBgm } = useBattleBgm({
    level: pvpLevel,
    active: isLiveBattle,
  });
  const activeTrack = MAP_BGM_TRACKS[pvpLevel];
  const [cheatBanner, setCheatBanner] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Khóa chống spam ngay lập tức bằng ref (chặn cả double-click trong cùng 1 frame)
  const answeredRoundRef = useRef<number>(-1);
  const lastEventSeqRef = useRef<number>(initialMatch?.lastEvent?.seq ?? 0);
  const awardedXpRef = useRef(false);

  // Trạng thái hoạt ảnh xương 2D
  const [playerState, setPlayerState] = useState<FighterState>("idle");
  const [opponentState, setOpponentState] = useState<FighterState>("idle");
  const [playerDashingIn, setPlayerDashingIn] = useState(false);
  const [opponentDashingIn, setOpponentDashingIn] = useState(false);
  const [activeVfx, setActiveVfx] = useState<ActiveTurnFx | null>(null);
  const [shaking, setShaking] = useState(false);

  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const schedule = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    return () => timers.current.forEach(clearTimeout);
  }, []);

  // Phát hoạt ảnh khi có sự kiện đánh / phạt chuyển tab mới từ server
  const applyMatchUpdate = useCallback(
    (next: PublicPvpMatch) => {
      setMatch(next);

      if (next.lastEvent && next.lastEvent.seq > lastEventSeqRef.current) {
        const ev = next.lastEvent;
        lastEventSeqRef.current = ev.seq;
        const iAttacked = ev.attackerId === next.me.userId;

        if (ev.reason === "hit" || ev.reason === "tab_penalty") {
          if (iAttacked) {
            setPlayerState("dash");
            setPlayerDashingIn(true);
            schedule(() => {
              setPlayerState("attack");
              setOpponentState(next.opponent && next.opponent.hp <= 0 ? "ko" : "hurt");
              setActiveVfx({
                seq: ev.seq,
                attacker: "player",
                heroId: ev.heroId,
                damage: ev.damage,
                heal: ev.heal,
                isCrit: ev.isCrit,
              });
              if (ev.isCrit) {
                setShaking(true);
                schedule(() => setShaking(false), 340);
              }
              if (soundOn) playSkillSfx(ev.heroId, ev.isCrit);
            }, 180);
            schedule(() => {
              setPlayerDashingIn(false);
              setActiveVfx(null);
              if (next.status !== "finished") {
                setPlayerState("idle");
                setOpponentState("idle");
              }
            }, 820);
          } else {
            setOpponentState("dash");
            setOpponentDashingIn(true);
            schedule(() => {
              setOpponentState("attack");
              setPlayerState(next.me.hp <= 0 ? "ko" : "hurt");
              setActiveVfx({
                seq: ev.seq,
                attacker: "bot",
                heroId: ev.heroId,
                damage: ev.damage,
                heal: ev.heal,
                isCrit: ev.isCrit,
              });
              setShaking(true);
              schedule(() => setShaking(false), 340);
              if (soundOn) playHurtSfx();
            }, 180);
            schedule(() => {
              setOpponentDashingIn(false);
              setActiveVfx(null);
              if (next.status !== "finished") {
                setPlayerState("idle");
                setOpponentState("idle");
              }
            }, 820);
          }
        }
      }

      if (next.status === "finished") {
        const iWon = next.winnerId === next.me.userId;
        const iLost = next.winnerId !== null && !iWon;
        if (next.me.hp <= 0) setPlayerState("ko");
        else if (iWon) setPlayerState("victory");
        if (next.opponent && next.opponent.hp <= 0) setOpponentState("ko");
        else if (iLost) setOpponentState("victory");

        if (!awardedXpRef.current) {
          awardedXpRef.current = true;
          if (iWon) {
            awardXp(25, 4);
            if (soundOn) playVictorySfx();
          } else if (next.me.hp <= 0 || next.endReason === "tab_cheat") {
            if (soundOn) playKoSfx();
          }
        }
      }
    },
    [awardXp, schedule, soundOn],
  );

  // Polling đồng bộ trạng thái PvP từ server
  useEffect(() => {
    let active = true;
    async function fetchState() {
      try {
        const res = await fetch(`/api/pvp/matches/${encodeURIComponent(matchId)}`, { cache: "no-store" });
        if (!res.ok) {
          if (res.status === 404 && active) setError("Trận đấu đã kết thúc hoặc bị huỷ.");
          return;
        }
        const data = (await res.json()) as { match: PublicPvpMatch };
        if (active) applyMatchUpdate(data.match);
      } catch {
        // Bỏ qua lỗi mạng thoáng qua
      }
    }

    void fetchState();
    const id = setInterval(() => {
      if (match?.status !== "finished") void fetchState();
    }, 450);

    return () => {
      active = false;
      clearInterval(id);
    };
  }, [matchId, match?.status, applyMatchUpdate]);

  // Chống gian lận: chuyển tab / rời cửa sổ -> báo server chấm sai câu hiện tại; >3 lần tự động xử thua!
  const handleTabViolation = useCallback(async () => {
    if (!match || match.status !== "active") return;
    answeredRoundRef.current = match.round;
    try {
      const res = await fetch(`/api/pvp/matches/${encodeURIComponent(matchId)}/cheat`, { method: "POST" });
      if (!res.ok) return;
      const data = (await res.json()) as { match: PublicPvpMatch };
      applyMatchUpdate(data.match);
      const count = data.match.me.tabSwitches;
      setCheatBanner(
        count > MAX_TAB_WARNINGS
          ? `🚫 Rời cửa sổ quá ${MAX_TAB_WARNINGS} lần — Bạn đã bị xử thua!`
          : `⚠️ Cảnh báo gian lận (${count}/${MAX_TAB_WARNINGS}): Rời tab bị chấm sai câu hiện tại (-${ARENA_FLAT_DAMAGE} HP)!`,
      );
      schedule(() => setCheatBanner(null), 3500);
    } catch {
      // Sẽ đồng bộ lại ở nhịp poll tiếp theo
    }
  }, [match, matchId, applyMatchUpdate, schedule]);

  useAntiCheat({
    enabled: match?.status === "active",
    onViolation: () => void handleTabViolation(),
  });

  // Gửi đáp án 1 LẦN DUY NHẤT (anti-spam cả client lẫn server)
  const submitChoice = useCallback(
    async (optionIndex: number) => {
      if (!match || match.status !== "active") return;
      if (match.myAnswer || match.roundWinnerId || answeredRoundRef.current === match.round) return;
      answeredRoundRef.current = match.round;

      try {
        const res = await fetch(`/api/pvp/matches/${encodeURIComponent(matchId)}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ round: match.round, optionIndex }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { match: PublicPvpMatch };
        applyMatchUpdate(data.match);
      } catch {
        // Poll sẽ tự cập nhật
      }
    },
    [match, matchId, applyMatchUpdate],
  );

  // Phím tắt 1-4
  useEffect(() => {
    if (match?.status !== "active") return;
    function onKeyDown(e: KeyboardEvent) {
      if (["1", "2", "3", "4"].includes(e.key)) {
        void submitChoice(Number(e.key) - 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [match?.status, submitChoice]);

  async function leaveOrForfeit() {
    if (match && match.status !== "finished") {
      const ok =
        match.status === "waiting" ||
        window.confirm("Rời trận lúc này sẽ bị tính thua và trừ điểm Rank. Bạn chắc chắn?");
      if (!ok) return;
      await fetch(`/api/pvp/matches/${encodeURIComponent(matchId)}/forfeit`, { method: "POST" }).catch(() => undefined);
    }
    onExit();
  }

  if (error) {
    return (
      <Card className="mx-auto max-w-md space-y-4 text-center">
        <p className="font-bold text-bad">{error}</p>
        <Button variant="primary" onClick={onExit}>
          Quay lại sảnh
        </Button>
      </Card>
    );
  }

  if (!match) {
    return <Card className="py-12 text-center text-sm text-muted">Đang kết nối đấu trường PvP...</Card>;
  }

  // Phòng chờ bạn bè nhập mã
  if (match.status === "waiting") {
    return (
      <Card className="mx-auto max-w-lg space-y-5 text-center">
        <Badge className="bg-accent">Phòng riêng · {match.level}</Badge>
        <h2 className="text-2xl font-bold">Đang chờ đối thủ vào phòng...</h2>
        <p className="text-sm text-muted">Gửi mã phòng bên dưới cho bạn bè nhập ở mục PvP 1v1:</p>
        <div className="mx-auto inline-flex items-center gap-3 rounded-2xl border-2 border-ink bg-paper px-6 py-4 shadow-neo">
          <span className="font-mono text-4xl font-bold tracking-[0.22em]">{match.roomCode}</span>
          <Button
            size="sm"
            variant="accent"
            onClick={() => {
              if (match.roomCode) {
                void navigator.clipboard?.writeText(match.roomCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }
            }}
          >
            {copied ? "✓ Đã chép" : "Sao chép"}
          </Button>
        </div>
        <div>
          <Button variant="bad" size="sm" onClick={() => void leaveOrForfeit()}>
            Huỷ phòng
          </Button>
        </div>
      </Card>
    );
  }

  const mapConfig = BATTLE_MAPS[match.level];
  const myHero = HERO_BY_ID[match.me.heroId];
  const oppHero = HERO_BY_ID[match.opponent?.heroId ?? "knight"];
  const countdownNum =
    match.status === "countdown"
      ? match.countdownLeftMs > 900
        ? 2
        : match.countdownLeftMs > 300
          ? 1
          : 0
      : null;

  const isLocked =
    Boolean(match.myAnswer) || Boolean(match.roundWinnerId) || answeredRoundRef.current === match.round;
  const timerPct = Math.max(0, Math.min(100, (match.roundTimeLeft / match.roundSeconds) * 100));
  const iWon = match.winnerId === match.me.userId;
  const isDraw = match.winnerId === null;
  const myNewTier = getRankTier(match.me.newRating ?? match.me.rating);

  const endReasonText =
    match.endReason === "tab_cheat"
      ? iWon
        ? "Đối thủ bị xử thua do chuyển tab quá 3 lần!"
        : `Bạn bị xử thua do chuyển tab quá ${MAX_TAB_WARNINGS} lần!`
      : match.endReason === "forfeit"
        ? iWon
          ? "Đối thủ đã đầu hàng."
          : "Bạn đã đầu hàng."
        : match.endReason === "ko"
          ? "Hạ gục trực tiếp (K.O.)!"
          : `Hết ${match.totalRounds} câu — tính theo HP còn lại.`;

  const pvpRaceStatus =
    match.roundWinnerId === match.me.userId
      ? "⚡ Bạn đúng trước!"
      : match.roundWinnerId
        ? "💥 Đối thủ nhanh hơn!"
        : match.opponent?.answeredCurrent
          ? "🎯 Đối thủ chọn sai!"
          : "⏳ Đua đáp đúng trước...";

  const quizOverlay =
    match.status === "active" && match.question ? (
      <div className="rounded-xl border-2 border-ink bg-[#FAF6EE]/95 px-3 py-2 text-zinc-950 shadow-neo-sm">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold">
          <span className="whitespace-nowrap">
            Câu {match.round + 1}/{match.totalRounds}
          </span>
          <span className="whitespace-nowrap rounded border border-ink/70 bg-white px-1.5 py-0.5 text-[10px]">
            {match.question.kind === "en-vi" ? "Anh → Việt" : "Việt → Anh"} · -{ARENA_FLAT_DAMAGE} HP
          </span>
          <span
            className={cn(
              "whitespace-nowrap",
              match.roundWinnerId === match.me.userId || match.opponent?.answeredCurrent
                ? "text-emerald-700"
                : match.roundWinnerId
                  ? "text-rose-600"
                  : "text-amber-700",
            )}
          >
            {pvpRaceStatus}
          </span>
        </div>

        <p className="mt-1.5 text-center font-display text-xl font-bold leading-tight sm:text-2xl">
          {match.question.prompt}
        </p>
        <p className="mt-0.5 line-clamp-2 text-center text-[11px] font-medium leading-snug text-zinc-600">
          {match.myAnswer?.reason === "tab_switch"
            ? "⚠️ Chấm sai do chuyển tab!"
            : match.lastEvent?.message ?? `Ai trả lời đúng trước sẽ giành quyền tấn công (-${ARENA_FLAT_DAMAGE} HP)!`}
        </p>

        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {match.question.options.map((opt, idx) => {
            const answerIndex = match.question?.answerIndex;
            let style = "bg-white hover:bg-amber-50";
            if (isLocked && answerIndex !== null && answerIndex !== undefined) {
              if (idx === answerIndex) style = "bg-emerald-200 border-dashed";
              else if (match.myAnswer?.picked === idx) style = "bg-rose-200";
              else style = "bg-white/70 opacity-60";
            } else if (isLocked) {
              style = "bg-white/70 opacity-60";
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={isLocked}
                onClick={() => void submitChoice(idx)}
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
              "h-full transition-all duration-200",
              match.roundTimeLeft <= 3 ? "bg-rose-500" : "bg-amber-500",
            )}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </div>
    ) : match.status === "finished" ? (
      <div className="anim-battle-pop rounded-xl border-2 border-ink bg-[#FAF6EE]/95 px-4 py-3 text-center text-zinc-950 shadow-neo">
        <h2 className="font-display text-2xl font-bold">
          {iWon ? "🏆 CHIẾN THẮNG PvP!" : isDraw ? "🤝 HÒA NHAU!" : "🛡️ THUA CUỘC"}
        </h2>
        <p className="mt-0.5 text-xs font-semibold text-zinc-700">{endReasonText}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
          <Badge className={myNewTier.badgeClass}>
            {myNewTier.icon} {myNewTier.name} · {match.me.newRating ?? match.me.rating} RP
          </Badge>
          {match.me.ratingDelta !== null ? (
            <Badge className={match.me.ratingDelta >= 0 ? "bg-emerald-300" : "bg-rose-300"}>
              {match.me.ratingDelta >= 0 ? `+${match.me.ratingDelta}` : match.me.ratingDelta} RP
            </Badge>
          ) : null}
          <span className="text-zinc-600">
            Đúng {match.me.hits} vs {match.opponent?.hits ?? 0}
          </span>
        </div>
        <div className="mt-3 flex justify-center gap-2">
          <Button size="sm" variant="primary" onClick={onExit}>
            Về sảnh PvP
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <div className="mx-auto max-w-5xl">
      <BattleStage
        map={mapConfig}
        playerHero={myHero}
        opponentHero={oppHero}
        playerLabel={`${match.me.name} (${match.me.rating})`}
        playerAvatar={match.me.image}
        opponentLabel={
          match.opponent ? `${match.opponent.name} (${match.opponent.rating})` : "Đối thủ"
        }
        opponentAvatar={match.opponent?.image ?? null}
        playerState={playerState}
        opponentState={opponentState}
        playerDashingIn={playerDashingIn}
        opponentDashingIn={opponentDashingIn}
        playerHp={match.me.hp}
        maxPlayerHp={match.me.maxHp}
        botHp={match.opponent?.hp ?? 100}
        maxBotHp={match.opponent?.maxHp ?? 100}
        elapsedSeconds={match.elapsedSeconds}
        combo={match.me.combo}
        tabWarnings={match.me.tabSwitches}
        maxTabWarnings={match.maxTabWarnings}
        cheatBanner={cheatBanner}
        countdown={countdownNum}
        activeVfx={activeVfx}
        shaking={shaking}
        topControls={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void leaveOrForfeit()}
              className="whitespace-nowrap rounded-md border-2 border-ink bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm hover:bg-rose-100 sm:px-2.5"
            >
              {match.status === "finished" ? "← Về sảnh" : "🏳️ Đầu hàng"}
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
              {bgmOn && isLiveBattle ? (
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
        quizOverlay={quizOverlay}
      />
    </div>
  );
}
