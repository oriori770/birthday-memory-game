"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Unlock,
  Users,
} from "lucide-react";
import { HostPinGate } from "@/components/host/HostPinGate";
import { PlayerRoster } from "@/components/host/PlayerRoster";
import { BIRTHDAY_CONFIG, STAGES } from "@/config/game-config";
import { applyHostApproval } from "@/lib/state-machine";
import {
  fetchAllPlayers,
  fetchGameConfig,
  isSupabaseConfigured,
  patchPlayer,
  subscribeToAllPlayers,
  subscribeToGameConfig,
  updateMaxUnlockedStage,
} from "@/lib/supabase/client";
import type { PlayerRecord } from "@/types/game";

export function HostDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const [maxUnlockedStage, setMaxUnlockedStage] = useState(1);
  const [players, setPlayers] = useState<PlayerRecord[]>([]);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [busyPlayerId, setBusyPlayerId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const demoMode = !isSupabaseConfigured();

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  useEffect(() => {
    fetch("/api/host-auth")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        setAuthenticated(Boolean(data.authenticated));
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, []);

  const refreshData = useCallback(async () => {
    const [cfg, list] = await Promise.all([
      fetchGameConfig(),
      fetchAllPlayers(),
    ]);
    setMaxUnlockedStage(cfg.max_unlocked_stage);
    setPlayers(list);
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;

    async function loadInitial() {
      const [cfg, list] = await Promise.all([
        fetchGameConfig(),
        fetchAllPlayers(),
      ]);
      if (cancelled) return;
      setMaxUnlockedStage(cfg.max_unlocked_stage);
      setPlayers(list);
    }

    void loadInitial();
    const unsubCfg = subscribeToGameConfig((cfg) => {
      setMaxUnlockedStage(cfg.max_unlocked_stage);
    });
    const unsubPlayers = subscribeToAllPlayers(() => {
      void fetchAllPlayers().then(setPlayers);
    });

    return () => {
      cancelled = true;
      unsubCfg();
      unsubPlayers();
    };
  }, [authenticated]);

  const handleSetMaxStage = async (targetStage: number) => {
    setUpdatingStage(true);
    try {
      const updated = await updateMaxUnlockedStage(targetStage);
      setMaxUnlockedStage(updated.max_unlocked_stage);
      flashNotice(`תקרת השלב הגלובלית עודכנה לשלב ${updated.max_unlocked_stage}!`);
    } catch {
      flashNotice("שגיאה בעדכון השלב הגלובלי.");
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleApprovePlayer = async (player: PlayerRecord) => {
    setBusyPlayerId(player.id);
    try {
      const next = applyHostApproval(player);
      await patchPlayer(player.id, {
        override_stage: next.override_stage,
        current_stage: next.current_stage,
        completed_stages: next.completed_stages,
        status: next.status,
        last_proof_summary: next.last_proof_summary,
        last_event_note: next.last_event_note,
      });
      await refreshData();
      flashNotice(`אושר עבור ${player.name} — הקלפים נפתחו מיידית!`);
    } finally {
      setBusyPlayerId(null);
    }
  };

  const handleBumpOverrideStage = async (player: PlayerRecord) => {
    setBusyPlayerId(player.id);
    try {
      const nextCeiling = Math.min(
        10,
        Math.max(maxUnlockedStage, player.override_stage ?? 0, player.current_stage) + 1
      );
      await patchPlayer(player.id, {
        override_stage: nextCeiling,
        last_event_note: `המנחה פתח גישה אישית עד שלב ${nextCeiling}`,
      });
      await refreshData();
      flashNotice(`נפתחה תקרה אישית לשלב ${nextCeiling} עבור ${player.name}`);
    } finally {
      setBusyPlayerId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/host-auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  if (!authChecked) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-4">
        <div className="paper-card rounded-3xl px-8 py-6 text-sm font-semibold text-[var(--ink-secondary)]">
          בודק הרשאת מנחה...
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return <HostPinGate onAuthenticated={() => setAuthenticated(true)} />;
  }

  const needsHostPlayers = players.filter((p) => p.status === "needs_host");
  const cardsReadyCount = players.filter((p) => p.status === "cards_ready").length;
  const completedCount = players.filter((p) => p.status === "completed").length;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pb-14 pt-5 sm:px-6">
      {/* כותרת עליונה */}
      <header className="paper-card flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-black text-[var(--ink-primary)] sm:text-2xl">
              לוח בקרה למנחה — {BIRTHDAY_CONFIG.eventTitle}
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              {demoMode
                ? "מצב הדגמה מקומי פעיל (מסונכרן בזמן אמת מול לשונית השחקן)"
                : "מחובר בזמן אמת ל-Supabase Realtime"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-warm)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-warm-deep)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>רענון</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-bold text-[var(--accent-coral)] hover:bg-[var(--accent-coral-soft)]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>מסך שחקן</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="יציאה ממסך מנחה"
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-warm)] px-3 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--status-error-soft)] hover:text-[var(--status-error)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>יציאה</span>
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className="animate-pop-in rounded-2xl bg-[var(--accent-teal)] px-4 py-3 text-center text-sm font-bold text-white shadow-sm"
        >
          {notice}
        </div>
      )}

      {/* שורת מדדים מהירה */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="paper-card rounded-2xl p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            שחקנים מחוברים
          </p>
          <p className="mt-1 flex items-center gap-2 font-display text-3xl font-black text-[var(--ink-primary)]">
            <Users className="h-5 w-5 text-[var(--accent-teal)]" />
            <span>{players.length}</span>
          </p>
        </div>

        <div className="paper-card rounded-2xl p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            תקרת שלב גלובלית
          </p>
          <p
            dir="ltr"
            className="mt-1 inline-block font-display text-3xl font-black text-[var(--accent-teal)]"
          >
            {maxUnlockedStage} / 10
          </p>
        </div>

        <div
          className={`paper-card rounded-2xl p-4 ${
            needsHostPlayers.length > 0
              ? "border-[var(--status-warn)] bg-[var(--status-warn-soft)]/50"
              : ""
          }`}
        >
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            ממתינים לאישור
          </p>
          <p className="mt-1 font-display text-3xl font-black text-[var(--status-warn)]">
            {needsHostPlayers.length}
          </p>
        </div>

        <div className="paper-card rounded-2xl p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            סיימו / בוחרים קלפים
          </p>
          <p
            dir="ltr"
            className="mt-1 inline-block font-display text-3xl font-black text-[var(--status-success)]"
          >
            {completedCount}{" "}
            <span className="text-base font-bold text-[var(--ink-muted)]">
              / {cardsReadyCount}
            </span>
          </p>
        </div>
      </section>

      {/* תור אישורים ידני (מופיע בראש העמוד כשיש שחקנים ב-needs_host) */}
      {needsHostPlayers.length > 0 && (
        <section className="animate-pop-in rounded-3xl border-2 border-[var(--status-warn)] bg-[var(--status-warn-soft)] p-5">
          <div className="mb-3 flex items-center gap-2 text-[var(--status-warn)]">
            <AlertTriangle className="h-5 w-5" />
            <h2 className="font-display text-lg font-black">
              תור אישורים ידניים ({needsHostPlayers.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {needsHostPlayers.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-xs"
              >
                <div>
                  <p className="text-sm font-extrabold text-[var(--ink-primary)]">
                    {p.name} — שלב {p.current_stage}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {p.last_proof_summary || "ביקש/ה אישור ידני להמשך"}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyPlayerId === p.id}
                  onClick={() => void handleApprovePlayer(p)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--status-success)] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-110 disabled:opacity-50"
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>אשר ופתח 2 קלפים</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* שליטה בתקרת השלב הגלובלית (max_unlocked_stage) */}
      <section className="paper-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              פתיחת שלבים גלובלית (תקרת שלב)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              העלאת התקרה מאפשרת לשחקנים להתחיל את השלב הבא,{" "}
              <strong>מבלי לקפוץ בכוח</strong> על שחקן שעדיין באמצע משימה קודמת.
            </p>
          </div>

          {maxUnlockedStage < 10 && (
            <button
              id="unlock-next-stage-btn"
              type="button"
              disabled={updatingStage}
              onClick={() => void handleSetMaxStage(maxUnlockedStage + 1)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)] active:scale-[0.98] disabled:opacity-50"
            >
              <Unlock className="h-4 w-4" />
              <span>פתח שלב {maxUnlockedStage + 1} לכולם</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STAGES.map((stage) => {
            const isUnlocked = stage.stage <= maxUnlockedStage;
            const isCurrentCeiling = stage.stage === maxUnlockedStage;
            return (
              <button
                key={stage.stage}
                id={`host-stage-btn-${stage.stage}`}
                type="button"
                disabled={updatingStage}
                onClick={() => void handleSetMaxStage(stage.stage)}
                className={`flex flex-col items-start rounded-2xl border-2 p-3 text-start transition ${
                  isCurrentCeiling
                    ? "border-[var(--accent-coral)] bg-[var(--accent-coral-soft)]"
                    : isUnlocked
                      ? "border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50"
                      : "border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-black text-[var(--ink-primary)]">
                    שלב {stage.stage}
                  </span>
                  <span
                    className={`text-[10px] font-bold ${
                      isUnlocked
                        ? "text-[var(--accent-teal)]"
                        : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {isUnlocked ? "פתוח" : "נעול"}
                  </span>
                </div>
                <span className="mt-1 line-clamp-1 text-xs font-medium text-[var(--ink-secondary)]">
                  {stage.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* רשימת השחקנים בזמן אמת */}
      <PlayerRoster
        players={players}
        busyPlayerId={busyPlayerId}
        onApprovePlayer={(p) => void handleApprovePlayer(p)}
        onBumpOverrideStage={(p) => void handleBumpOverrideStage(p)}
      />
    </main>
  );
}
