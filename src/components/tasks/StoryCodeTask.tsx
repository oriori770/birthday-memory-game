"use client";

import { useState } from "react";
import { KeyRound, Lightbulb, ShieldAlert } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

export function StoryCodeTask({ onComplete }: TaskComponentProps) {
  const { secretCode, prompt, hintAfterTwoMisses } = BIRTHDAY_CONFIG.codeTask;
  const [value, setValue] = useState("");
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim().toLowerCase();
    const expected = secretCode.trim().toLowerCase();

    if (!cleaned) {
      setFeedback("הקלידו את הקוד לפני הבדיקה.");
      return;
    }

    if (cleaned === expected) {
      onComplete({
        status: "done",
        proofType: "story_code",
        timestamp: new Date().toISOString(),
        summary: "פיצח/ה את הקוד הסודי בהצלחה!",
      });
      return;
    }

    const nextMisses = misses + 1;
    setMisses(nextMisses);
    setFeedback(
      nextMisses >= 2
        ? "עדיין לא מדויק — הציצו ברמז למטה או בקשו אישור מנחה."
        : "הקוד לא מדויק, נסו שוב!"
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="paper-well rounded-2xl p-4 text-sm font-medium text-[var(--ink-primary)]">
        {prompt}
      </div>

      <div>
        <label htmlFor="story-code-input" className="sr-only">
          קוד סודי
        </label>
        <input
          id="story-code-input"
          type="text"
          inputMode="text"
          dir="ltr"
          maxLength={6}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (feedback) setFeedback(null);
          }}
          placeholder="____"
          className="w-full rounded-2xl border-2 border-[var(--border-subtle)] bg-white px-4 py-4 text-center font-mono text-3xl font-bold tracking-[0.45em] text-[var(--ink-primary)] focus:border-[var(--accent-coral)] focus:outline-none"
        />
      </div>

      {misses >= 2 && (
        <div className="flex items-start gap-2 rounded-2xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] p-3.5 text-sm font-semibold text-[var(--ink-primary)]">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
          <span>{hintAfterTwoMisses}</span>
        </div>
      )}

      {feedback && (
        <p className="text-center text-xs font-semibold text-[var(--status-error)]">
          {feedback}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          id="story-code-submit-btn"
          type="submit"
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)]"
        >
          <KeyRound className="h-5 w-5" />
          <span>בדיקת הקוד</span>
        </button>

        {misses >= 2 && (
          <button
            type="button"
            onClick={() =>
              onComplete({
                status: "needs_host",
                proofType: "story_code",
                timestamp: new Date().toISOString(),
                summary: "ביקש/ה עזרת מנחה בפיצוח הקוד הסודי",
              })
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] px-4 py-3 text-xs font-bold text-[var(--status-warn)]"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>אישור מנחה</span>
          </button>
        )}
      </div>
    </form>
  );
}
