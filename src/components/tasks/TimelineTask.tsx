"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, ShieldAlert } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

const ITEMS_MAP = new Map<string, (typeof BIRTHDAY_CONFIG.timelineTask.items)[number]>(
  BIRTHDAY_CONFIG.timelineTask.items.map((item) => [item.id, item])
);
const EXPECTED_ORDER = BIRTHDAY_CONFIG.timelineTask.items.map((item) => item.id);

function getSafeOrder(rawOrder: readonly string[]): string[] {
  const seen = new Set<string>();
  const valid = rawOrder.filter((id) => {
    if (!ITEMS_MAP.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  if (valid.length === EXPECTED_ORDER.length) {
    return valid;
  }

  const fallbackSeen = new Set<string>();
  const fallback: string[] = [];
  for (const id of [...BIRTHDAY_CONFIG.timelineTask.initialOrder, ...EXPECTED_ORDER]) {
    if (ITEMS_MAP.has(id) && !fallbackSeen.has(id)) {
      fallbackSeen.add(id);
      fallback.push(id);
    }
  }
  return fallback;
}

export function TimelineTask({ onComplete }: TaskComponentProps) {
  const [order, setOrder] = useState<string[]>(() =>
    getSafeOrder(BIRTHDAY_CONFIG.timelineTask.initialOrder)
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const safeOrder = getSafeOrder(order);
  const showYearHint = misses >= 2;

  const swapItems = (i: number, j: number) => {
    setOrder((prev) => {
      const next = [...getSafeOrder(prev)];
      if (i < 0 || i >= next.length || j < 0 || j >= next.length) return next;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setSelectedIdx(null);
    setFeedback(null);
  };

  const handleCardTap = (index: number) => {
    if (selectedIdx === null) {
      setSelectedIdx(index);
      return;
    }
    if (selectedIdx === index) {
      setSelectedIdx(null);
      return;
    }
    swapItems(selectedIdx, index);
  };

  const handleCheckOrder = () => {
    const isExact = safeOrder.every((id, idx) => id === EXPECTED_ORDER[idx]);
    if (isExact) {
      onComplete({
        status: "done",
        proofType: "photo_timeline",
        timestamp: new Date().toISOString(),
        summary: "סידר/ה את ציר הזמן בסדר כרונולוגי מדויק!",
      });
      return;
    }

    const nextMisses = misses + 1;
    setMisses(nextMisses);
    const correctSpots = safeOrder.filter(
      (id, idx) => id === EXPECTED_ORDER[idx]
    ).length;

    setFeedback(
      nextMisses >= 2
        ? `יש ${correctSpots} תמונות במקום הנכון — חשפנו את השנים כדי לעזור! 😉`
        : `כמעט! ${correctSpots} מתוך ${EXPECTED_ORDER.length} תמונות במקום הנכון. הקישו על שתי תמונות כדי להחליף ביניהן.`
    );
  };

  return (
    <div className="space-y-3.5">
      <p className="text-xs font-medium text-[var(--ink-secondary)]">
        הקישו על שתי תמונות כדי להחליף ביניהן, או השתמשו בחצים (למעלה = הכי מוקדם).
      </p>

      <div className="space-y-2.5">
        {safeOrder.map((id, idx) => {
          const item = ITEMS_MAP.get(id);
          if (!item) return null;
          const isSelected = selectedIdx === idx;
          return (
            <div
              key={id}
              id={`timeline-item-${id}`}
              onClick={() => handleCardTap(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleCardTap(idx);
                }
              }}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white p-2.5 transition ${
                isSelected
                  ? "border-[var(--accent-coral)] bg-[var(--accent-coral-soft)]/50 shadow-md"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
              }`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-warm)] text-xs font-bold text-[var(--ink-primary)]">
                {idx + 1}
              </span>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={item.title}
                className="h-14 w-20 shrink-0 rounded-xl object-cover"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-bold text-[var(--ink-primary)]">
                    {item.title}
                  </p>
                  {showYearHint && (
                    <span className="rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-warn)]">
                      {item.year}
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-[var(--ink-secondary)]">
                  {item.caption}
                </p>
              </div>

              <div
                className="flex flex-col gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  disabled={idx === 0}
                  aria-label={`הזז ${item.title} למעלה`}
                  onClick={() => swapItems(idx, idx - 1)}
                  className="rounded-lg bg-[var(--bg-warm)] p-1.5 text-[var(--ink-primary)] transition hover:bg-[var(--bg-warm-deep)] disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === safeOrder.length - 1}
                  aria-label={`הזז ${item.title} למטה`}
                  onClick={() => swapItems(idx, idx + 1)}
                  className="rounded-lg bg-[var(--bg-warm)] p-1.5 text-[var(--ink-primary)] transition hover:bg-[var(--bg-warm-deep)] disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {feedback && (
        <p className="rounded-xl bg-[var(--accent-gold-soft)] px-3.5 py-2.5 text-center text-xs font-semibold text-[var(--status-warn)]">
          {feedback}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          id="timeline-check-btn"
          type="button"
          onClick={handleCheckOrder}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)]"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>בדיקת סדר ציר הזמן</span>
        </button>

        {misses >= 2 && (
          <button
            type="button"
            onClick={() =>
              onComplete({
                status: "needs_host",
                proofType: "photo_timeline",
                timestamp: new Date().toISOString(),
                summary: "ביקש/ה אישור מנחה במשימת ציר הזמן",
              })
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] px-4 py-3 text-xs font-bold text-[var(--status-warn)]"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>אישור מנחה</span>
          </button>
        )}
      </div>
    </div>
  );
}
