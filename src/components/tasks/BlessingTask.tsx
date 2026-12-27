"use client";

import { useState } from "react";
import { Heart, Send } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import { saveLocalBlessing } from "@/lib/storage";
import type { TaskComponentProps } from "@/types/game";

export function BlessingTask({ playerName, onComplete }: TaskComponentProps) {
  const { minLength, maxLength, placeholder } = BIRTHDAY_CONFIG.blessingTask;
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const trimmedLength = text.trim().length;
  const isValid = trimmedLength >= minLength && trimmedLength <= maxLength;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (clean.length < minLength) {
      setError(`כתבו לפחות ${minLength} תווים (חסרים עוד ${minLength - clean.length}).`);
      return;
    }
    if (clean.length > maxLength) {
      setError(`הברכה ארוכה מעט — מקסימום ${maxLength} תווים.`);
      return;
    }

    saveLocalBlessing(playerName, clean);
    onComplete({
      status: "done",
      proofType: "blessing_note",
      timestamp: new Date().toISOString(),
      summary: `ברכה: ״${clean}״`,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="relative rounded-2xl border-2 border-[var(--border-subtle)] bg-[#FFFDF8] p-3 focus-within:border-[var(--accent-coral)]">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-coral)]">
            <Heart className="h-3.5 w-3.5 fill-current" />
            לכבוד {BIRTHDAY_CONFIG.celebrantName}
          </span>
          <span
            dir="ltr"
            className={
              trimmedLength > maxLength
                ? "font-bold text-[var(--status-error)]"
                : isValid
                  ? "font-bold text-[var(--status-success)]"
                  : ""
            }
          >
            {trimmedLength} / {maxLength}
          </span>
        </div>

        <textarea
          id="blessing-textarea"
          rows={4}
          value={text}
          maxLength={maxLength + 10}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent text-base leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
        />
      </div>

      {error && (
        <p className="text-xs font-semibold text-[var(--status-error)]">
          {error}
        </p>
      )}

      <button
        id="blessing-submit-btn"
        type="submit"
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)] active:scale-[0.98]"
      >
        <Send className="h-4 w-4" />
        <span>שליחת הברכה ושמירה</span>
      </button>
    </form>
  );
}
