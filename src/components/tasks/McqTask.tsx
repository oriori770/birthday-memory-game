"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

export function McqTask({ onComplete }: TaskComponentProps) {
  const { question, options, correctOptionId, maxWrongAttempts } =
    BIRTHDAY_CONFIG.mcqTask;

  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);

  const handleSelect = (optionId: string, label: string) => {
    if (resolved || wrongIds.includes(optionId)) return;

    if (optionId === correctOptionId) {
      setResolved(true);
      setMessage("בול! איזו היכרות מרשימה 🎉");
      window.setTimeout(() => {
        onComplete({
          status: "done",
          proofType: "mcq",
          timestamp: new Date().toISOString(),
          summary: `תשובה נכונה בטריוויה: ״${label}״`,
        });
      }, 500);
      return;
    }

    const nextWrong = [...wrongIds, optionId];
    setWrongIds(nextWrong);

    if (nextWrong.length >= maxWrongAttempts) {
      const correctLabel =
        options.find((o) => o.id === correctOptionId)?.label ?? "";
      setResolved(true);
      setMessage(
        `אמנם לא פגעתם הפעם (התשובה: ״${correctLabel}״), אבל זה יום הולדת — מתקדמים בכל זאת! 🥳`
      );
      window.setTimeout(() => {
        onComplete({
          status: "done",
          proofType: "mcq",
          timestamp: new Date().toISOString(),
          summary: "התקדמות אוטומטית לאחר מיצוי ניסיונות בטריוויה",
        });
      }, 1100);
      return;
    }

    setMessage("כמעט! נסו תשובה אחרת 👇");
  };

  return (
    <div className="space-y-4">
      <div className="paper-well rounded-2xl p-4">
        <p className="text-base font-bold leading-snug text-[var(--ink-primary)]">
          {question}
        </p>
      </div>

      <div className="space-y-2.5">
        {options.map((opt) => {
          const isWrong = wrongIds.includes(opt.id);
          const isRightResolved = resolved && opt.id === correctOptionId;

          return (
            <button
              key={opt.id}
              id={`mcq-option-${opt.id}`}
              type="button"
              disabled={isWrong || resolved}
              onClick={() => handleSelect(opt.id, opt.label)}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-start text-sm font-semibold transition active:scale-[0.99] ${
                isRightResolved
                  ? "border-[var(--status-success)] bg-[var(--status-success-soft)] text-[var(--status-success)]"
                  : isWrong
                    ? "border-[var(--status-error)]/30 bg-[var(--status-error-soft)]/60 text-[var(--ink-muted)] line-through"
                    : "border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-coral)]"
              }`}
            >
              <span>{opt.label}</span>
              {isRightResolved && <CheckCircle2 className="h-5 w-5 shrink-0" />}
              {isWrong && (
                <XCircle className="h-5 w-5 shrink-0 text-[var(--status-error)]" />
              )}
            </button>
          );
        })}
      </div>

      {message && (
        <p className="rounded-xl bg-[var(--accent-gold-soft)] px-3.5 py-2.5 text-center text-xs font-semibold text-[var(--ink-primary)]">
          {message}
        </p>
      )}
    </div>
  );
}
