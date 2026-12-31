"use client";

import { useEffect, useState } from "react";
import { Check, FastForward, Search, Trash2, UserCheck } from "lucide-react";
import { BIRTHDAY_CONFIG, getStageDefinition } from "@/config/game-config";
import { STATUS_LABELS_HE } from "@/lib/state-machine";
import type { PlayerRecord } from "@/types/game";

interface PlayerRosterProps {
  players: PlayerRecord[];
  busyPlayerId: string | null;
  onApprovePlayer: (player: PlayerRecord) => void;
  onBumpOverrideStage: (player: PlayerRecord) => void;
  onDeletePlayer: (player: PlayerRecord) => void;
}

const BADGE_STYLE = {
  neutral: "bg-[var(--bg-warm)] text-[var(--ink-secondary)]",
  coral: "bg-[var(--accent-coral-soft)] text-[var(--accent-coral)]",
  amber: "bg-[var(--status-warn-soft)] text-[var(--status-warn)]",
  teal: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]",
  green: "bg-[var(--status-success-soft)] text-[var(--status-success)]",
} as const;

function formatRelativeHebrew(isoDate: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.round((nowMs - new Date(isoDate).getTime()) / 1000)
  );
  if (diffSec < 10) return "ממש עכשיו";
  if (diffSec < 60) return `לפני ${diffSec} שנ׳`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `לפני ${mins} דק׳`;
  const hours = Math.floor(mins / 60);
  return `לפני ${hours} שע׳`;
}

export function PlayerRoster({
  players,
  busyPlayerId,
  onApprovePlayer,
  onBumpOverrideStage,
  onDeletePlayer,
}: PlayerRosterProps) {
  const [filter, setFilter] = useState<
    "all" | "needs_host" | "active" | "completed"
  >("all");
  const [query, setQuery] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const filtered = players.filter((p) => {
    if (query.trim() && !p.name.toLowerCase().includes(query.trim().toLowerCase())) {
      return false;
    }
    if (filter === "needs_host") return p.status === "needs_host";
    if (filter === "completed") return p.status === "completed";
    if (filter === "active") return p.status !== "completed";
    return true;
  });

  return (
    <section className="paper-card rounded-3xl p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            רשימת השחקנים בזמן אמת ({players.length})
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            מעקב חי אחרי כל לוח, שלב, זוגות והודעות איפוס/משחק חוזר
          </p>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש שחקן..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[#FFFDF9] py-2 pe-3 ps-9 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
          />
        </div>
      </div>

      {/* מסננים */}
      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: `הכול (${players.length})` },
            {
              id: "needs_host",
              label: `ממתינים לאישור (${players.filter((p) => p.status === "needs_host").length})`,
            },
            {
              id: "active",
              label: `פעילים (${players.filter((p) => p.status !== "completed").length})`,
            },
            {
              id: "completed",
              label: `סיימו (${players.filter((p) => p.status === "completed").length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === tab.id
                ? "bg-[var(--ink-primary)] text-white"
                : "bg-[var(--bg-warm)] text-[var(--ink-secondary)] hover:bg-[var(--bg-warm-deep)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="paper-well rounded-2xl p-8 text-center text-sm text-[var(--ink-secondary)]">
          {players.length === 0
            ? "עדיין לא הצטרפו שחקנים. שלחו את הקישור הראשי כדי שיתחילו לשחק!"
            : "אין שחקנים התואמים לסינון שבחרתם."}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const statusMeta = STATUS_LABELS_HE[p.status];
            const stageDef = getStageDefinition(p.current_stage);
            const isBusy = busyPlayerId === p.id;
            const canOverrideComplete =
              p.status === "task_pending" ||
              p.status === "needs_host" ||
              p.status === "bonus_tasks_only";

            return (
              <article
                key={p.id}
                className={`rounded-2xl border p-4 transition ${
                  p.status === "needs_host"
                    ? "border-[var(--status-warn)]/60 bg-[var(--status-warn-soft)]/35"
                    : "border-[var(--border-subtle)] bg-[#FFFDF9]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
                        {p.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${BADGE_STYLE[statusMeta.tone]}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span className="rounded-full bg-[var(--bg-warm)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                        סיבוב #{p.round_number}
                      </span>
                      {p.override_stage && (
                        <span className="rounded-full bg-[var(--accent-teal-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-teal)]">
                          תקרה אישית: שלב {p.override_stage}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-secondary)]">
                      <span>
                        שלב:{" "}
                        <strong className="text-[var(--ink-primary)]">
                          {p.current_stage} ({stageDef.shortTitle})
                        </strong>
                      </span>
                      <span>
                        זוגות:{" "}
                        <strong
                          dir="ltr"
                          className="inline-block text-[var(--accent-coral)]"
                        >
                          {p.matched_pairs} / {BIRTHDAY_CONFIG.totalPairs}
                        </strong>
                      </span>
                      <span>נצפה: {formatRelativeHebrew(p.last_seen_at, nowMs)}</span>
                    </div>

                    {(p.last_proof_summary || p.last_event_note) && (
                      <div className="mt-2 space-y-1 text-xs">
                        {p.last_proof_summary && (
                          <p className="rounded-lg bg-white/80 px-2.5 py-1.5 text-[var(--ink-primary)]">
                            <span className="font-bold text-[var(--ink-muted)]">
                              אימות אחרון:{" "}
                            </span>
                            {p.last_proof_summary}
                          </p>
                        )}
                        {p.last_event_note && (
                          <p className="text-[var(--ink-muted)]">
                            אירוע: {p.last_event_note}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* כפתורי שליטה ועקיפה ממוקדת למנחה */}
                  <div className="flex flex-wrap items-center gap-2">
                    {canOverrideComplete && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onApprovePlayer(p)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition active:scale-[0.98] disabled:opacity-50 ${
                          p.status === "needs_host"
                            ? "bg-[var(--status-success)] hover:brightness-110"
                            : "bg-[var(--accent-coral)] hover:bg-[var(--accent-coral-hover)]"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        <span>
                          {p.status === "needs_host"
                            ? "אשר ופתח 2 קלפים"
                            : "עקוף משימה ופתח קלפים"}
                        </span>
                      </button>
                    )}

                    {p.current_stage < 10 && p.status !== "completed" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onBumpOverrideStage(p)}
                        title="מאפשר לשחקן זה לגשת לשלב הבא גם לפני פתיחה גלובלית"
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-warm)] disabled:opacity-50"
                      >
                        <FastForward className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
                        <span>פתח שלב אישי</span>
                      </button>
                    )}

                    {p.status === "completed" && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--status-success-soft)] px-3 py-2 text-xs font-bold text-[var(--status-success)]">
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>הושלם</span>
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDeletePlayer(p)}
                      aria-label={`מחיקת השחקן ${p.name}`}
                      title="מחיקת שחקן"
                      className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white p-2 text-[var(--ink-muted)] transition hover:border-[var(--status-error)]/40 hover:bg-[var(--status-error-soft)] hover:text-[var(--status-error)] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
