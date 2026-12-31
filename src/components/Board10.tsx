"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Lock, Sparkles } from "lucide-react";
import type { BoardCard } from "@/types/game";

interface Board10Props {
  cards: BoardCard[];
  interactive: boolean;
  modeLabel?: string;
  onResolvePair: (cardAId: string, cardBId: string) => void;
}

export function Board10({
  cards,
  interactive,
  modeLabel,
  onResolvePair,
}: Board10Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [resolving, setResolving] = useState(false);
  const [feedback, setFeedback] = useState<"match" | "mismatch" | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const activeSelectedIds = interactive ? selectedIds : [];
  const activeFeedback = interactive ? feedback : null;
  const activeResolving = interactive && resolving;

  const handleCardTap = (card: BoardCard) => {
    if (!interactive || activeResolving || card.matched) return;
    if (activeSelectedIds.includes(card.id)) return;

    const next = [...activeSelectedIds, card.id];
    setSelectedIds(next);

    if (next.length === 2) {
      setResolving(true);
      const first = cards.find((c) => c.id === next[0]);
      const second = cards.find((c) => c.id === next[1]);
      const isMatch = Boolean(first && second && first.pairId === second.pairId);

      setFeedback(isMatch ? "match" : "mismatch");

      const delayMs = isMatch ? 750 : 1200;
      timerRef.current = window.setTimeout(() => {
        onResolvePair(next[0], next[1]);
        setSelectedIds([]);
        setResolving(false);
        setFeedback(null);
      }, delayMs);
    }
  };

  return (
    <section
      aria-label="לוח זיכרון בן 10 קלפים"
      className="paper-card rounded-3xl p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
            לוח הזיכרון האישי
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {interactive
              ? activeSelectedIds.length === 0
                ? "בחרו שני קלפים כדי לחפש זוג תואם"
                : activeSelectedIds.length === 1
                  ? "מעולה! עכשיו בחרו קלף שני"
                  : activeFeedback === "match"
                    ? "יש!! מצאתם זוג תואם 🎉"
                    : "כמעט! זכרו את המיקום לסיבוב הבא"
              : modeLabel || "השלימו את המשימה כדי לפתוח בחירת 2 קלפים"}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            interactive
              ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral)]"
              : "bg-[var(--bg-warm)] text-[var(--ink-secondary)]"
          }`}
        >
          {interactive ? (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>פתוח לבחירה</span>
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span>נעול זמנית</span>
            </>
          )}
        </span>
      </div>

      <div
        className={`grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-3 transition-opacity ${
          !interactive ? "opacity-80" : "opacity-100"
        }`}
      >
        {cards.map((card, index) => {
          const isSelected = activeSelectedIds.includes(card.id);
          const isFlipped = card.matched || isSelected;
          const isMatchPulse =
            activeFeedback === "match" && isSelected;
          const isMismatchShake =
            activeFeedback === "mismatch" && isSelected;

          return (
            <button
              key={card.id}
              id={`memory-card-${index + 1}`}
              type="button"
              onClick={() => handleCardTap(card)}
              disabled={!interactive || activeResolving || card.matched}
              aria-label={
                isFlipped
                  ? `קלף ${index + 1}: ${card.label}`
                  : `קלף הפוך מספר ${index + 1}`
              }
              className={`card-scene relative aspect-[4/3] sm:aspect-square w-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] ${
                interactive && !card.matched && !activeResolving
                  ? "cursor-pointer active:scale-[0.97]"
                  : "cursor-default"
              } ${isMatchPulse ? "animate-match" : ""} ${
                isMismatchShake ? "animate-shake" : ""
              }`}
            >
              <div className={`card-flipper ${isFlipped ? "is-flipped" : ""}`}>
                {/* גב הקלף */}
                <div
                  className={`card-face card-back-pattern flex flex-col items-center justify-center border-2 transition-all ${
                    interactive && !card.matched
                      ? "border-[#E3A018]/60 shadow-md hover:border-[#E3A018]"
                      : "border-white/25"
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FBF6EE]/40 bg-[#FBF6EE]/15 text-base font-bold text-[#FBF6EE] backdrop-blur-xs">
                    {index + 1}
                  </div>
                  <span className="mt-1.5 text-[11px] font-medium tracking-wide text-[#FBF6EE]/80">
                    {interactive ? "לחצו להפוך" : "זיכרון"}
                  </span>
                </div>

                {/* פני הקלף */}
                <div
                  className={`card-face card-face-front flex flex-col bg-[#FFFBF5] border-2 ${
                    card.matched
                      ? "border-[var(--status-success)] shadow-sm"
                      : "border-[var(--accent-coral)] shadow-md"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image}
                    alt={card.label}
                    className="h-full w-full object-cover object-[center_20%]"
                    draggable={false}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#241C18]/80 via-[#241C18]/45 to-transparent px-2 pb-1.5 pt-4 text-center">
                    <span className="block truncate text-[11px] font-semibold text-white">
                      {card.label}
                    </span>
                  </div>
                  {card.matched && (
                    <span className="absolute top-1.5 start-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--status-success)] text-white shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
