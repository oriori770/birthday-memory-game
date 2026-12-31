"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Timer } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

export function TapBurstTask({ onComplete }: TaskComponentProps) {
  const { durationSeconds, targetTaps } = BIRTHDAY_CONFIG.tapBurstTask;
  const [started, setStarted] = useState(false);
  const [taps, setTaps] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(durationSeconds);
  const finishedRef = useRef(false);
  const tapsRef = useRef(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishBurst = useCallback((finalTaps: number, reason: string) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCompleteRef.current({
      status: "done",
      proofType: "tap_burst",
      timestamp: new Date().toISOString(),
      summary: `${finalTaps} מחיאות כפיים (${reason})`,
    });
  }, []);

  const isRunning = started && timeLeft > 0;

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (!started || timeLeft > 0) return;
    // Fallback מובטח: משלים אוטומטית בסיום הטיימר (PLAN.md §3)
    finishBurst(tapsRef.current, "הושלם בסיום הספירה");
  }, [started, timeLeft, finishBurst]);

  const handleTap = () => {
    if (finishedRef.current) return;
    if (!started) setStarted(true);

    const next = tapsRef.current + 1;
    tapsRef.current = next;
    setTaps(next);

    if (next >= targetTaps) {
      finishBurst(next, "הגעה ליעד!");
    }
  };

  const progressPct = Math.min(100, Math.round((taps / targetTaps) * 100));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-coral)]">
          <Flame className="h-4 w-4" />
          <span>
            <span dir="ltr" className="inline-block">
              {taps} / {targetTaps}
            </span>{" "}
            מחיאות
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-teal)]">
          <Timer className="h-4 w-4" />
          <span>{timeLeft} שניות</span>
        </span>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-warm)]">
        <div
          className="h-full rounded-full bg-[var(--accent-coral)] transition-all duration-100"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <button
        id="tap-burst-btn"
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          handleTap();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleTap();
          }
        }}
        className="touch-surface flex h-44 w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-[var(--accent-coral)] bg-gradient-to-b from-[#FFF5F2] to-[#FDE4DC] text-[var(--ink-primary)] shadow-md transition active:scale-[0.95]"
      >
        <span className="text-6xl select-none">👏</span>
        <span className="font-display text-2xl font-bold text-[var(--accent-coral)]">
          {started ? "המשיכו להקיש!!" : "הקישו מהר כדי להתחיל!"}
        </span>
      </button>
    </div>
  );
}
