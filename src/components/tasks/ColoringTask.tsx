"use client";

import { useState } from "react";
import { Check, Palette, RotateCcw, ShieldAlert } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

const REGIONS = [
  {
    id: "balloon-left",
    label: "בלון שמאלי",
    d: "M62 115 C32 115 24 82 32 54 C40 28 76 26 88 52 C98 78 90 115 62 115 Z",
  },
  {
    id: "balloon-right",
    label: "בלון ימני",
    d: "M298 112 C270 112 262 78 272 50 C282 24 318 26 326 54 C334 82 326 112 298 112 Z",
  },
  {
    id: "candles",
    label: "נרות",
    d: "M138 68 H152 V118 H138 Z M173 56 H187 V118 H173 Z M208 68 H222 V118 H208 Z",
  },
  {
    id: "flames",
    label: "להבות",
    d: "M145 42 C152 52 152 63 145 66 C138 63 138 52 145 42 Z M180 30 C187 40 187 51 180 54 C173 51 173 40 180 30 Z M215 42 C222 52 222 63 215 66 C208 63 208 52 215 42 Z",
  },
  {
    id: "frosting-top",
    label: "זיגוג העוגה",
    d: "M98 122 C98 114 106 112 118 112 H242 C254 112 262 114 262 122 V146 C250 156 238 156 230 144 C220 158 204 158 196 144 C186 160 174 160 164 144 C156 158 140 158 130 144 C122 156 110 156 98 146 Z",
  },
  {
    id: "cake-upper",
    label: "קומה עליונה",
    d: "M100 146 C110 156 122 156 130 144 C140 158 156 158 164 144 C174 160 186 160 196 144 C204 158 220 158 230 144 C238 156 250 156 260 146 V192 H100 Z",
  },
  {
    id: "cake-lower",
    label: "קומה תחתונה",
    d: "M78 192 H282 V252 C282 258 276 262 268 262 H92 C84 262 78 258 78 252 Z",
  },
  {
    id: "cake-stand",
    label: "מעמד העוגה",
    d: "M58 262 H302 C302 272 292 278 278 278 H206 L216 296 H244 C244 303 238 308 228 308 H132 C122 308 116 303 116 296 H144 L154 278 H82 C68 278 58 272 58 262 Z",
  },
] as const;

export function ColoringTask({ onComplete }: TaskComponentProps) {
  const palette = BIRTHDAY_CONFIG.coloringTask.palette;
  const minRequired = BIRTHDAY_CONFIG.coloringTask.minRegionsColored;

  const [selectedColor, setSelectedColor] = useState<string>(palette[0].hex);
  const [fills, setFills] = useState<Record<string, string>>({});

  const coloredCount = Object.keys(fills).length;
  const readyToFinish = coloredCount >= minRequired;

  const paintRegion = (regionId: string) => {
    setFills((prev) => ({ ...prev, [regionId]: selectedColor }));
  };

  const handleFinish = () => {
    onComplete({
      status: "done",
      proofType: "svg_coloring",
      timestamp: new Date().toISOString(),
      summary: `צבע/ה ${coloredCount} אזורים בעוגת יום ההולדת`,
    });
  };

  return (
    <div className="space-y-4">
      {/* סרגל צבעים */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <Palette className="h-4 w-4 text-[var(--accent-coral)]" />
          <span>
            נצבעו {coloredCount} מתוך {minRequired} אזורים נדרשים
          </span>
        </div>

        <button
          type="button"
          onClick={() => setFills({})}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-warm)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>איפוס</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {palette.map((swatch) => {
          const active = selectedColor === swatch.hex;
          return (
            <button
              key={swatch.id}
              type="button"
              onClick={() => setSelectedColor(swatch.hex)}
              aria-label={`בחר צבע ${swatch.name}`}
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform ${
                active
                  ? "scale-110 border-[var(--ink-primary)] shadow-md"
                  : "border-white shadow-sm"
              }`}
              style={{ backgroundColor: swatch.hex }}
            >
              {active && <Check className="h-4 w-4 text-white drop-shadow" />}
            </button>
          );
        })}
      </div>

      {/* איור SVG אינטראקטיבי עם touch-action: none */}
      <div className="touch-surface overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#FFFDF9] p-2">
        <svg
          viewBox="0 0 360 320"
          className="mx-auto h-auto max-h-64 w-full"
          role="img"
          aria-label="ציור עוגת יום הולדת לצביעה"
        >
          {/* חוטי בלונים */}
          <path
            d="M62 115 Q58 148 72 175"
            stroke="#241C18"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M298 112 Q302 145 286 175"
            stroke="#241C18"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          {REGIONS.map((region) => (
            <path
              key={region.id}
              id={`color-region-${region.id}`}
              d={region.d}
              fill={fills[region.id] ?? "#FFFFFF"}
              stroke="#241C18"
              strokeWidth="3.2"
              strokeLinejoin="round"
              onPointerDown={(e) => {
                e.preventDefault();
                paintRegion(region.id);
              }}
              className="cursor-pointer transition-colors duration-150 hover:opacity-90"
            />
          ))}
        </svg>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          id="coloring-submit-btn"
          type="button"
          disabled={!readyToFinish}
          onClick={handleFinish}
          className="flex-1 rounded-2xl bg-[var(--accent-coral)] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {readyToFinish
            ? "סיימתי לצבוע — המשך לקלפים 🎨"
            : `צבעו עוד ${minRequired - coloredCount} אזורים כדי להמשיך`}
        </button>

        <button
          type="button"
          onClick={() =>
            onComplete({
              status: "needs_host",
              proofType: "svg_coloring",
              timestamp: new Date().toISOString(),
              summary: `שלח/ה צביעה (${coloredCount} אזורים) לאישור מנחה`,
            })
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-warm)] px-4 py-3 text-xs font-semibold text-[var(--ink-secondary)]"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>אישור מנחה</span>
        </button>
      </div>
    </div>
  );
}
