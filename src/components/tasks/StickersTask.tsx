"use client";

import { useRef, useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

interface PlacedSticker {
  uid: string;
  stickerId: string;
  emoji: string;
  xPct: number;
  yPct: number;
}

export function StickersTask({ onComplete }: TaskComponentProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const nextUidRef = useRef(1);
  const { sceneImage, stickers, minStickers } = BIRTHDAY_CONFIG.stickersTask;

  const [activeStickerId, setActiveStickerId] = useState<string>(stickers[0].id);
  const [placed, setPlaced] = useState<PlacedSticker[]>([]);
  const [draggingUid, setDraggingUid] = useState<string | null>(null);

  const clampPct = (val: number) => Math.max(8, Math.min(92, val));

  const getPctFromEvent = (e: React.PointerEvent<HTMLElement>) => {
    const container = stageRef.current;
    if (!container) return { xPct: 50, yPct: 50 };
    const rect = container.getBoundingClientRect();
    const xPct = clampPct(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = clampPct(((e.clientY - rect.top) / rect.height) * 100);
    return { xPct, yPct };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // אם לוחצים על הרקע (לא על מדבקה קיימת) — מדביקים מדבקה במקום הלחיצה (tap-to-place fallback + quick UX)
    if (draggingUid) return;
    const chosen = stickers.find((s) => s.id === activeStickerId) ?? stickers[0];
    const { xPct, yPct } = getPctFromEvent(e);
    const uid = `${chosen.id}-${nextUidRef.current++}`;
    setPlaced((prev) => [
      ...prev.slice(-7),
      { uid, stickerId: chosen.id, emoji: chosen.emoji, xPct, yPct },
    ]);
  };

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    uid: string
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingUid(uid);
  };

  const handleStickerPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    uid: string
  ) => {
    if (draggingUid !== uid) return;
    e.stopPropagation();
    const { xPct, yPct } = getPctFromEvent(e);
    setPlaced((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, xPct, yPct } : item))
    );
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setDraggingUid(null);
  };

  const handleQuickAddCenter = () => {
    const chosen = stickers.find((s) => s.id === activeStickerId) ?? stickers[0];
    const seq = nextUidRef.current++;
    const xOffset = ((seq * 11) % 24) - 12;
    const yOffset = ((seq * 7) % 20) - 10;
    setPlaced((prev) => [
      ...prev.slice(-7),
      {
        uid: `${chosen.id}-${seq}`,
        stickerId: chosen.id,
        emoji: chosen.emoji,
        xPct: clampPct(50 + xOffset),
        yPct: clampPct(48 + yOffset),
      },
    ]);
  };

  const canFinish = placed.length >= minStickers;

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--ink-secondary)]">
          בחרו מדבקה והקישו על התמונה (אפשר גם לגרור להזזה)
        </span>
        {placed.length > 0 && (
          <button
            type="button"
            onClick={() => setPlaced([])}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-warm)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>נקה</span>
          </button>
        )}
      </div>

      {/* מגש מדבקות */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {stickers.map((s) => {
          const selected = activeStickerId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveStickerId(s.id)}
              className={`flex items-center gap-1.5 rounded-2xl border-2 px-3 py-2 text-sm font-semibold transition ${
                selected
                  ? "border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] shadow-xs"
                  : "border-[var(--border-subtle)] bg-white hover:bg-[var(--bg-warm)]"
              }`}
            >
              <span className="text-lg">{s.emoji}</span>
              <span className="text-xs">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* משטח התמונה עם touch-action: none */}
      <div
        ref={stageRef}
        id="stickers-photo-stage"
        onPointerDown={handleStagePointerDown}
        className="touch-surface relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--bg-warm)] shadow-inner"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sceneImage}
          alt="רקע צילום לקישוט במדבקות"
          className="h-full w-full object-cover pointer-events-none"
          draggable={false}
        />

        {placed.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-[#241C18]/65 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
              הקישו בכל מקום על התמונה להדבקה ✨
            </span>
          </div>
        )}

        {placed.map((item) => (
          <button
            key={item.uid}
            type="button"
            onPointerDown={(e) => handleStickerPointerDown(e, item.uid)}
            onPointerMove={(e) => handleStickerPointerMove(e, item.uid)}
            onPointerUp={handleStickerPointerUp}
            onPointerCancel={handleStickerPointerUp}
            style={{
              left: `${item.xPct}%`,
              top: `${item.yPct}%`,
            }}
            aria-label="מדבקה מודבקת — גררו להזזה"
            className="touch-surface absolute -translate-x-1/2 -translate-y-1/2 cursor-grab text-4xl drop-shadow-md transition-transform active:scale-125 active:cursor-grabbing"
          >
            {item.emoji}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleQuickAddCenter}
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-warm)] px-4 py-3 text-xs font-bold text-[var(--ink-primary)]"
        >
          <Sparkles className="h-4 w-4 text-[var(--accent-gold)]" />
          <span>הדבקה מהירה במרכז</span>
        </button>

        <button
          id="stickers-submit-btn"
          type="button"
          disabled={!canFinish}
          onClick={() =>
            onComplete({
              status: "done",
              proofType: "sticker_placement",
              timestamp: new Date().toISOString(),
              summary: `הדביק/ה ${placed.length} מדבקות על תמונת החגיגה`,
            })
          }
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--accent-coral)] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)] disabled:opacity-45"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>
            {canFinish
              ? `שמירת התמונה (${placed.length} מדבקות)`
              : "הדביקו לפחות מדבקה אחת"}
          </span>
        </button>
      </div>
    </div>
  );
}
