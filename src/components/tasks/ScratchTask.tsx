"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldAlert, Sparkles } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

export function ScratchTask({ onComplete }: TaskComponentProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const completedRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [percent, setPercent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    BIRTHDAY_CONFIG.scratchTask.revealTimeoutSeconds
  );

  const threshold = BIRTHDAY_CONFIG.scratchTask.thresholdPercent;

  // ציור שכבת הגירוד הזהובה
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#E5AE32");
    grad.addColorStop(0.5, "#D99714");
    grad.addColorStop(1, "#C47D18");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // טקסטורה חגיגית עדינה על שכבת הגירוד
    ctx.fillStyle = "rgba(255, 250, 240, 0.2)";
    for (let x = 18; x < w; x += 36) {
      for (let y = 18; y < h; y += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = "#FFFBF5";
    ctx.font = "bold 22px Heebo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("גרדו כאן עם האצבע ✨", w / 2, h / 2);
  }, []);

  // טיימר fallback לחשיפה אוטומטית במקרה של קושי במגע
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const finishScratch = (summary: string) => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPercent(100);
    onComplete({
      status: "done",
      proofType: "scratch_card",
      timestamp: new Date().toISOString(),
      summary,
    });
  };

  const calculateScratchedPercent = () => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return 0;

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let transparent = 0;
    let total = 0;
    // דגימה כל 4 פיקסלים לביצועים חלקים במובייל
    for (let i = 3; i < data.length; i += 16) {
      total += 1;
      if (data[i] < 128) transparent += 1;
    }
    return total > 0 ? Math.round((transparent / total) * 100) : 0;
  };

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const scratchAt = (pt: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 44;

    ctx.beginPath();
    if (lastPointRef.current) {
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    } else {
      ctx.moveTo(pt.x, pt.y);
    }
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 22, 0, Math.PI * 2);
    ctx.fill();

    lastPointRef.current = pt;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getLocalPoint(e);
    lastPointRef.current = pt;
    scratchAt(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || completedRef.current) return;
    scratchAt(getLocalPoint(e));
    const nextPct = calculateScratchedPercent();
    setPercent(nextPct);
    if (nextPct >= threshold) {
      finishScratch(`גירד/ה ${nextPct}% מהכרטיס`);
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const nextPct = calculateScratchedPercent();
    setPercent(nextPct);
    if (nextPct >= threshold) {
      finishScratch(`גירד/ה ${nextPct}% מהכרטיס`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-secondary)]">
        <span>התקדמות גירוד: {percent}%</span>
        <span>יעד: {threshold}%</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-warm)]">
        <div
          className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-150"
          style={{ width: `${Math.min(100, Math.round((percent / threshold) * 100))}%` }}
        />
      </div>

      <div className="relative overflow-hidden rounded-2xl border-2 border-[var(--accent-gold)]/40 bg-gradient-to-br from-[#FFFDF7] to-[#FEF2D6] shadow-inner">
        {/* המסר החבוי מתחת לשכבת הגירוד */}
        <div className="flex h-48 flex-col items-center justify-center px-6 text-center">
          <Sparkles className="mb-2 h-8 w-8 text-[var(--accent-coral)]" />
          <p className="font-display text-2xl font-bold text-[var(--ink-primary)]">
            {BIRTHDAY_CONFIG.scratchTask.hiddenHeadline}
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            {BIRTHDAY_CONFIG.scratchTask.hiddenMessage}
          </p>
        </div>

        {/* קנבס הגירוד עם PointerEvent + touch-action: none */}
        <canvas
          ref={canvasRef}
          id="scratch-canvas"
          width={520}
          height={240}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="touch-surface absolute inset-0 h-full w-full cursor-crosshair"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {secondsLeft === 0 ? (
          <button
            id="scratch-reveal-fallback-btn"
            type="button"
            onClick={() => finishScratch("חשיפה אוטומטית לאחר המתנה")}
            className="flex-1 rounded-xl bg-[var(--accent-teal)] px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            חשוף את כל הכרטיס ✨
          </button>
        ) : (
          <span className="text-xs text-[var(--ink-muted)]">
            כפתור חשיפה מהירה ייפתח בעוד {secondsLeft} שניות
          </span>
        )}

        <button
          type="button"
          onClick={() =>
            onComplete({
              status: "needs_host",
              proofType: "scratch_card",
              timestamp: new Date().toISOString(),
              summary: "ביקש/ה אישור מנחה בכרטיס הגירוד",
            })
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-warm)] px-3 py-2 text-xs font-semibold text-[var(--ink-secondary)]"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>אישור מנחה</span>
        </button>
      </div>
    </div>
  );
}
