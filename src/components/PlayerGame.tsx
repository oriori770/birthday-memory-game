"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  CloudOff,
  Lock,
  PartyPopper,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Board10 } from "@/components/Board10";
import { TaskRunner } from "@/components/tasks/TaskRunner";
import {
  BIRTHDAY_CONFIG,
  STAGES,
  getStageDefinition,
} from "@/config/game-config";
import {
  STATUS_LABELS_HE,
  applyTaskResult,
  applyTwoCardPickResult,
  createInitialPlayer,
  createNewRound,
  finishFromBonusMode,
  isStageUnlockedForPlayer,
  normalizePlayerBoard,
} from "@/lib/state-machine";
import {
  clearLocalPlayer,
  enqueuePlayerSync,
  flushSyncQueue,
  generatePlayerId,
  getSyncQueue,
  loadLocalPlayer,
  removeFromSyncQueue,
  saveLocalPlayer,
} from "@/lib/storage";
import {
  fetchGameConfig,
  fetchPlayerStatus,
  isSupabaseConfigured,
  subscribeToGameConfig,
  subscribeToPlayer,
  upsertPlayer,
} from "@/lib/supabase/client";
import type { PlayerRecord, TaskResult } from "@/types/game";

const STATUS_BADGE_CLASSES = {
  neutral: "bg-[var(--bg-warm)] text-[var(--ink-secondary)]",
  coral: "bg-[var(--accent-coral-soft)] text-[var(--accent-coral)]",
  amber: "bg-[var(--status-warn-soft)] text-[var(--status-warn)]",
  teal: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]",
  green: "bg-[var(--status-success-soft)] text-[var(--status-success)]",
} as const;

export function PlayerGame() {
  const [hydrated, setHydrated] = useState(false);
  const [player, setPlayer] = useState<PlayerRecord | null>(null);
  const [maxUnlockedStage, setMaxUnlockedStage] = useState(1);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [replayStage, setReplayStage] = useState<number | null>(null);

  // Onboarding form state
  const [nameInput, setNameInput] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const playerRef = useRef<PlayerRecord | null>(null);
  const demoMode = !isSupabaseConfigured();

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const persistAndSync = useCallback(async (nextPlayer: PlayerRecord) => {
    setPlayer(nextPlayer);
    saveLocalPlayer(nextPlayer);

    const ok = await upsertPlayer(nextPlayer);
    if (ok) {
      removeFromSyncQueue(nextPlayer.id);
    } else {
      enqueuePlayerSync(nextPlayer);
    }
    setPendingSyncCount(getSyncQueue().length);
  }, []);

  // טעינה ראשונית מ-localStorage + סנכרון הגדרות משחק גלובליות
  useEffect(() => {
    let mounted = true;

    async function init() {
      const local = loadLocalPlayer();
      const config = await fetchGameConfig();
      if (!mounted) return;

      setMaxUnlockedStage(config.max_unlocked_stage);
      if (local) {
        // בדיקה מול השרת אם השחקן קיים, עודכן על ידי המנחה או נמחק
        const remoteResult = await fetchPlayerStatus(local.id);
        if (!mounted) return;

        if (remoteResult.status === "found") {
          const { player: remote, changed: remoteBoardChanged } =
            normalizePlayerBoard(remoteResult.player);
          const remoteTs = new Date(remote.last_seen_at).getTime();
          const localTs = new Date(local.last_seen_at).getTime();
          if (remoteTs > localTs) {
            setPlayer(remote);
            saveLocalPlayer(remote);
            if (remoteBoardChanged) {
              await upsertPlayer(remote);
            }
          } else {
            setPlayer(local);
            await upsertPlayer(local);
          }
        } else if (remoteResult.status === "missing") {
          const isQueued = getSyncQueue().some((item) => item.id === local.id);
          if (isQueued) {
            setPlayer(local);
          } else {
            clearLocalPlayer();
          }
        } else {
          // שגיאת רשת — שומרים על המצב המקומי כדי לא לפגוע בעמידות לאופליין
          setPlayer(local);
        }
      }
      setPendingSyncCount(getSyncQueue().length);
      setHydrated(true);
    }

    void init();

    const unsubConfig = subscribeToGameConfig((cfg) => {
      setMaxUnlockedStage(cfg.max_unlocked_stage);
    });

    const handleOnline = () => {
      void flushSyncQueue(upsertPlayer).then(() => {
        setPendingSyncCount(getSyncQueue().length);
      });
    };
    window.addEventListener("online", handleOnline);

    return () => {
      mounted = false;
      unsubConfig();
      window.removeEventListener("online", handleOnline);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // האזנה בזמן אמת לעדכוני מנחה (אישור משימה / עקיפה ממוקדת / מחיקה) עבור השחקן הנוכחי
  useEffect(() => {
    if (!player?.id) return;
    const unsub = subscribeToPlayer(
      player.id,
      (rawRemotePlayer) => {
        const { player: remotePlayer } = normalizePlayerBoard(rawRemotePlayer);
        const prev = playerRef.current;
        if (!prev) {
          saveLocalPlayer(remotePlayer);
          setPlayer(remotePlayer);
          return;
        }

        const remoteTime = new Date(remotePlayer.last_seen_at).getTime();
        const prevTime = new Date(prev.last_seen_at).getTime();
        if (remoteTime >= prevTime) {
          if (
            prev.status !== "cards_ready" &&
            remotePlayer.status === "cards_ready"
          ) {
            showToast("המנחה אישר את השלב! אפשר לבחור 2 קלפים 🎉");
          }
          saveLocalPlayer(remotePlayer);
          setPlayer(remotePlayer);
        }
      },
      () => {
        clearLocalPlayer();
        removeFromSyncQueue(player.id);
        setPlayer(null);
        setReplayStage(null);
        setPendingSyncCount(getSyncQueue().length);
        showToast("המשחק אופס על ידי המנחה — אפשר להצטרף מחדש!");
      }
    );

    return () => unsub();
  }, [player?.id, showToast]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (cleanName.length < 2) {
      setJoinError("כתבו שם תצוגה (לפחות 2 תווים) כדי להתחיל.");
      return;
    }

    if (
      BIRTHDAY_CONFIG.optionalEventCode &&
      roomInput.trim().toLowerCase() !==
        BIRTHDAY_CONFIG.optionalEventCode.toLowerCase()
    ) {
      setJoinError("קוד האירוע לא תואם — בדקו עם המנחה.");
      return;
    }

    setJoining(true);
    setJoinError(null);
    try {
      const fresh = createInitialPlayer(
        generatePlayerId(),
        cleanName,
        roomInput.trim() || null
      );
      await persistAndSync(fresh);
      showToast(`ברוכים הבאים למשחק, ${fresh.name}! 🎉`);
    } finally {
      setJoining(false);
    }
  };

  const handleTaskComplete = async (result: TaskResult) => {
    if (!player) return;

    // אם זה משחק חוזר של משימה מסוימת לאחר סיום — נעדכן רק הודעה למנחה ונחזור למסך הסיום
    if (replayStage !== null) {
      const updated: PlayerRecord = {
        ...player,
        last_proof_summary: result.summary ?? `שיחק/ה מחדש משימה #${replayStage}`,
        last_event_note: `סיים/ה משחק חוזר במשימה #${replayStage}`,
        last_seen_at: new Date().toISOString(),
      };
      setReplayStage(null);
      await persistAndSync(updated);
      showToast(`איזה כיף! סיימתם מחדש את משימה #${replayStage} ✨`);
      return;
    }

    const next = applyTaskResult(player, result);
    await persistAndSync(next);

    if (next.status === "needs_host") {
      showToast("הבקשה נשלחה למנחה — נעדכן אוטומטית ברגע שיאושר.");
    } else if (next.status === "cards_ready") {
      showToast("כל הכבוד! עכשיו הפכו 2 קלפים בלוח הזיכרון 👇");
    } else if (next.status === "bonus_tasks_only") {
      showToast("משימת הבונוס הושלמה בהצלחה! ✨");
    } else if (next.status === "completed") {
      showToast("וואו! סיימתם את כל המשחק! 🏆");
    }
  };

  const handleResolvePair = async (cardAId: string, cardBId: string) => {
    if (!player) return;
    const { nextPlayer, isMatch } = applyTwoCardPickResult(
      player,
      cardAId,
      cardBId
    );
    await persistAndSync(nextPlayer);

    if (nextPlayer.status === "completed") {
      showToast("מדהים!! מצאתם את כל 5 הזוגות וסיימתם את הלוח 🏆");
    } else if (nextPlayer.status === "bonus_tasks_only") {
      showToast("כל 5 הזוגות נמצאו! ממשיכים למשימות בונוס 🌟");
    } else if (nextPlayer.status === "free_match") {
      showToast("סיימתם 10 שלבים — מעכשיו מצב התאמה חופשית ללא הגבלה!");
    } else if (isMatch) {
      showToast(`בול! מצאתם זוג (${nextPlayer.matched_pairs}/5) 🎉`);
    } else {
      showToast("לא נורא — זכרו איפה הקלפים היו לסיבוב הבא!");
    }
  };

  const handleResetNewRound = async () => {
    if (!player) return;
    setReplayStage(null);
    const nextRound = createNewRound(player);
    await persistAndSync(nextRound);
    showToast(`סיבוב #${nextRound.round_number} יצא לדרך! הלוח עורבב מחדש 🎲`);
  };

  const handleStartReplay = async (stageNum: number) => {
    if (!player) return;
    setReplayStage(stageNum);
    const updated: PlayerRecord = {
      ...player,
      last_event_note: `משחק/ת מחדש משימה #${stageNum}`,
      last_seen_at: new Date().toISOString(),
    };
    await persistAndSync(updated);
  };

  const handleSwitchPlayer = () => {
    clearLocalPlayer();
    setPlayer(null);
    setReplayStage(null);
    setNameInput("");
    setRoomInput("");
  };

  if (!hydrated) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center px-4">
        <div className="paper-card rounded-3xl px-8 py-6 text-center">
          <p className="text-sm font-semibold text-[var(--ink-secondary)]">
            טוען את לוח המשחק...
          </p>
        </div>
      </main>
    );
  }

  /* ==========================================================================
   * מסך כניסה מהירה (Onboarding)
   * ========================================================================== */
  if (!player) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-10">
        <div className="paper-card animate-pop-in rounded-[2rem] p-6 sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-coral-soft)] text-3xl shadow-xs">
              🎂
            </div>
            <p className="text-xs font-bold tracking-wide text-[var(--accent-teal)]">
              {BIRTHDAY_CONFIG.eventTitle} של {BIRTHDAY_CONFIG.celebrantName}
            </p>
            <h1 className="font-display mt-1 text-3xl font-black text-[var(--ink-primary)] sm:text-4xl">
              {BIRTHDAY_CONFIG.eventSubtitle}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              משלימים משימות קצרות ומצחיקות, פותחים זוגות בלוח הזיכרון האישי שלכם
              וחוגגים ביחד!
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label
                htmlFor="player-name-input"
                className="mb-1.5 block text-sm font-bold text-[var(--ink-primary)]"
              >
                איך קוראים לך?
              </label>
              <input
                id="player-name-input"
                type="text"
                required
                autoFocus
                maxLength={28}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (joinError) setJoinError(null);
                }}
                placeholder="למשל: דנה, יואב או משפחת כהן"
                className="w-full rounded-2xl border-2 border-[var(--border-subtle)] bg-[#FFFDF9] px-4 py-3.5 text-base font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-coral)] focus:outline-none"
              />
            </div>

            {/* <div>
              <label
                htmlFor="room-code-input"
                className="mb-1.5 block text-sm font-semibold text-[var(--ink-secondary)]"
              >
                קוד חדר / אירוע{" "}
                <span className="font-normal text-[var(--ink-muted)]">
                  ({BIRTHDAY_CONFIG.optionalEventCode ? "נדרש" : "אופציונלי"})
                </span>
              </label>
              <input
                id="room-code-input"
                type="text"
                maxLength={20}
                value={roomInput}
                onChange={(e) => {
                  setRoomInput(e.target.value);
                  if (joinError) setJoinError(null);
                }}
                placeholder="השאירו ריק לכניסה ישירה"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[#FFFDF9] px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-teal)] focus:outline-none"
              />
            </div> */}

            {joinError && (
              <p className="rounded-xl bg-[var(--status-error-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--status-error)]">
                {joinError}
              </p>
            )}

            <button
              id="join-game-btn"
              type="submit"
              disabled={joining}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-[var(--accent-coral-hover)] active:scale-[0.98] disabled:opacity-60"
            >
              <PartyPopper className="h-5 w-5" />
              <span>{joining ? "נכנס למשחק..." : "מתחילים לשחק!"}</span>
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--ink-muted)]">
            <span>הלוח האישי נשמר אוטומטית גם ברענון</span>
            <Link
              href="/host"
              className="inline-flex items-center gap-1 font-bold text-[var(--accent-teal)] hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>מסך מנחה</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  /* ==========================================================================
   * מסך המשחק הראשי
   * ========================================================================== */
  const currentStageDef = getStageDefinition(player.current_stage);
  const stageUnlocked = isStageUnlockedForPlayer(player, maxUnlockedStage);
  const statusMeta = STATUS_LABELS_HE[player.status];
  const boardIsInteractive =
    replayStage === null &&
    (player.status === "cards_ready" || player.status === "free_match");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-3.5 pb-12 pt-4 sm:px-5 sm:pt-6">
      {/* סרגל עליון (Top Bar) */}
      <header className="paper-card sticky top-2 z-20 rounded-3xl px-4 py-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display truncate text-lg font-black text-[var(--ink-primary)] sm:text-xl">
                שלום, {player.name}
              </h1>
              <span className="rounded-full bg-[var(--bg-warm)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-secondary)]">
                סיבוב {player.round_number}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
              <span className="rounded-lg bg-[var(--bg-warm)]/75 px-2 py-0.5">
                שלב{" "}
                <strong dir="ltr" className="inline-block text-[var(--ink-primary)]">
                  {player.current_stage} / 10
                </strong>
              </span>
              <span className="rounded-lg bg-[var(--accent-teal-soft)]/70 px-2 py-0.5">
                פתוח עד{" "}
                <strong className="text-[var(--accent-teal)]">
                  שלב {maxUnlockedStage}
                </strong>
              </span>
              <span className="rounded-lg bg-[var(--accent-coral-soft)]/70 px-2 py-0.5">
                זוגות{" "}
                <strong dir="ltr" className="inline-block text-[var(--accent-coral)]">
                  {player.matched_pairs} / {BIRTHDAY_CONFIG.totalPairs}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_BADGE_CLASSES[statusMeta.tone]}`}
            >
              {statusMeta.label}
            </span>
          </div>
        </div>

        {(pendingSyncCount > 0 || demoMode) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--ink-muted)]">
            {pendingSyncCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-warn)]">
                <CloudOff className="h-3.5 w-3.5" />
                ממתין לסנכרון ברשת — נשמר מקומית במכשיר
              </span>
            ) : (
              <span>מצב הדגמה מקומי (ללא מפתחות Supabase — מסונכרן בין לשוניות)</span>
            )}
            <Link
              href="/host"
              className="font-bold text-[var(--accent-teal)] hover:underline"
            >
              מסך מנחה ↗
            </Link>
          </div>
        )}
      </header>

      {/* התראת Toast */}
      {toast && (
        <div
          role="status"
          className="animate-pop-in rounded-2xl border border-[var(--accent-teal)]/25 bg-[var(--accent-teal)] px-4 py-3 text-center text-sm font-bold text-white shadow-md"
        >
          {toast}
        </div>
      )}

      {/* ====================================================================
       * מצב משחק חוזר למשימה מסוימת (Replay)
       * ==================================================================== */}
      {replayStage !== null && (
        <TaskRunner
          stage={getStageDefinition(replayStage)}
          playerName={player.name}
          isReplay
          onComplete={handleTaskComplete}
          onCancelReplay={() => setReplayStage(null)}
        />
      )}

      {/* ====================================================================
       * אזור משימה / סטטוס מרכזי (כשלא במשחק חוזר)
       * ==================================================================== */}
      {replayStage === null && (
        <>
          {/* 1. מצב סיום מלא (COMPLETED) */}
          {player.status === "completed" && (
            <section className="paper-card animate-pop-in rounded-3xl p-6 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--status-success-soft)] text-[var(--status-success)]">
                <Award className="h-9 w-9" />
              </div>
              <h2 className="font-display text-2xl font-black text-[var(--ink-primary)] sm:text-3xl">
                כל הכבוד, {player.name}! 🎉
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                סיימתם בהצלחה את סיבוב #{player.round_number} עם{" "}
                <strong dir="ltr" className="inline-block">
                  {player.matched_pairs} / {BIRTHDAY_CONFIG.totalPairs}
                </strong>{" "}
                זוגות בלוח הזיכרון!
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  id="reset-board-btn"
                  type="button"
                  onClick={handleResetNewRound}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)]"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>איפוס לוח / סיבוב חדש</span>
                </button>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-start">
                <p className="mb-3 text-xs font-bold text-[var(--ink-secondary)]">
                  רוצים לשחק שוב משימה שאהבתם? (המנחה יקבל עדכון)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {STAGES.map((s) => (
                    <button
                      key={s.stage}
                      type="button"
                      onClick={() => handleStartReplay(s.stage)}
                      className="flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[#FFFDF9] p-2.5 text-start transition hover:border-[var(--accent-coral)]"
                    >
                      <span className="text-[11px] font-bold text-[var(--accent-teal)]">
                        שלב {s.stage}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-xs font-semibold text-[var(--ink-primary)]">
                        {s.shortTitle}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* 2. מצב בחירת 2 קלפים (CARDS_READY) */}
          {player.status === "cards_ready" && (
            <section className="animate-pop-in rounded-3xl border-2 border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] p-4 text-center">
              <p className="inline-flex items-center gap-2 text-base font-extrabold text-[var(--accent-coral)]">
                <Sparkles className="h-5 w-5" />
                <span>המשימה אושרה! בחרו עכשיו 2 קלפים בלוח למטה</span>
              </p>
              {player.last_proof_summary && (
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  {player.last_proof_summary}
                </p>
              )}
            </section>
          )}

          {/* 3. מצב התאמה חופשית (FREE_MATCH — אחרי 10 שלבים אם נותרו קלפים) */}
          {player.status === "free_match" && (
            <section className="animate-pop-in rounded-3xl border-2 border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] p-4 text-center">
              <p className="inline-flex items-center gap-2 text-base font-extrabold text-[var(--accent-teal)]">
                <CheckCircle2 className="h-5 w-5" />
                <span>מצב התאמה חופשית! הפכו זוגות עד שכל 5 הזוגות ייחשפו</span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                השלמתם את כל 10 המשימות — עכשיו פשוט נהנים ומסיימים את הלוח!
              </p>
            </section>
          )}

          {/* 4. מצב ממתין לאישור מנחה (NEEDS_HOST) */}
          {player.status === "needs_host" && (
            <section className="paper-card animate-pop-in rounded-3xl border-2 border-[var(--status-warn)]/40 p-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-warn-soft)] text-[var(--status-warn)]">
                <Clock className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                הבקשה ממתינה לאישור המנחה
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                המנחה רואה אתכם עכשיו בזמן אמת. ברגע שהשלב יאושר, הקלפים ייפתחו
                אצלכם אוטומטית!
              </p>
              {player.last_proof_summary && (
                <p className="mt-3 rounded-xl bg-[var(--bg-warm)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)]">
                  {player.last_proof_summary}
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  void persistAndSync({
                    ...player,
                    status: "task_pending",
                    last_event_note: `חזר/ה לנסות שוב את שלב ${player.current_stage}`,
                    last_seen_at: new Date().toISOString(),
                  })
                }
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-warm)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-warm-deep)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>רוצה לנסות את המשימה שוב בינתיים</span>
              </button>
            </section>
          )}

          {/* 5. מצב משימות בונוס (BONUS_TASKS_ONLY — כל 5 הזוגות נמצאו) */}
          {player.status === "bonus_tasks_only" && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--accent-teal)]/30 bg-[var(--accent-teal-soft)] px-4 py-3.5">
              <div>
                <p className="text-sm font-extrabold text-[var(--accent-teal)]">
                  🌟 מצב משימות בונוס — כל 5 הזוגות כבר נמצאו!
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  אפשר להמשיך למשימות הבאות בשביל הכיף (ללא הפיכת קלפים) או לסיים.
                </p>
              </div>
              <button
                id="finish-bonus-btn"
                type="button"
                onClick={() => void persistAndSync(finishFromBonusMode(player))}
                className="rounded-xl bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-bold text-white"
              >
                סיום המשחק
              </button>
            </div>
          )}

          {/* 6. הצגת המשימה הפעילה (ב-task_pending או bonus_tasks_only) */}
          {(player.status === "task_pending" ||
            player.status === "bonus_tasks_only") &&
            (stageUnlocked ? (
              <TaskRunner
                stage={currentStageDef}
                playerName={player.name}
                onComplete={handleTaskComplete}
              />
            ) : (
              <section className="paper-card animate-pop-in rounded-3xl p-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-warm)] text-[var(--ink-secondary)]">
                  <Lock className="h-6 w-6" />
                </div>
                <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                  שלב {player.current_stage} ייפתח בקרוב
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                  המנחה פתח כרגע עד <strong>שלב {maxUnlockedStage}</strong>. ברגע
                  שהשלב הבא ייפתח, המשימה תופיע כאן אוטומטית בלי צורך לרענן!
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--accent-teal-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-teal)]">
                  <UserCheck className="h-4 w-4" />
                  <span>המשימה הבאה: {currentStageDef.title}</span>
                </div>
              </section>
            ))}
        </>
      )}

      {/* לוח 10 הקלפים — מוצג תמיד כדי שהשחקן יראה את ההתקדמות ויוכל לזכור */}
      <Board10
        cards={player.board_json}
        interactive={boardIsInteractive}
        modeLabel={
          player.status === "completed"
            ? "כל 5 הזוגות נחשפו! 🎉"
            : player.status === "bonus_tasks_only"
              ? "הלוח הושלם — משימות בונוס"
              : player.status === "needs_host"
                ? "ממתין לאישור מנחה לפני בחירת קלפים"
                : "השלימו את המשימה כדי לבחור 2 קלפים"
        }
        onResolvePair={handleResolvePair}
      />

      {/* פוטר קומפקטי */}
      <footer className="flex flex-wrap items-center justify-between gap-2 px-2 pt-2 text-xs text-[var(--ink-muted)]">
        <button
          type="button"
          onClick={handleSwitchPlayer}
          className="hover:text-[var(--ink-primary)] hover:underline"
        >
          החלפת שחקן
        </button>
        <Link
          href="/host"
          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-teal)] hover:underline"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>כניסת מנחה</span>
        </Link>
      </footer>
    </main>
  );
}
