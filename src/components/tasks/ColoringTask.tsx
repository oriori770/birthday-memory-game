"use client";

import { useState } from "react";
import { Check, Palette, RotateCcw, ShieldAlert } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type { TaskComponentProps } from "@/types/game";

const REGIONS = [
  {
    id: "balloon-left",
    label: "בלון שמאלי",
    d: "M58 134 C28 134 20 100 28 72 C36 46 72 44 84 70 C94 96 86 134 58 134 Z",
  },
  {
    id: "balloon-right",
    label: "בלון ימני",
    d: "M302 134 C274 134 266 100 276 72 C286 46 322 48 330 76 C338 104 330 134 302 134 Z",
  },
  {
    id: "candles",
    label: "נרות",
    d: "M104 102 H118 V154 H104 Z M242 102 H256 V154 H242 Z",
  },
  {
    id: "flames",
    label: "להבות",
    d: "M111 76 C118 86 118 97 111 100 C104 97 104 86 111 76 Z M249 76 C256 86 256 97 249 100 C242 97 242 86 249 76 Z",
  },
  {
    id: "frosting-top",
    label: "זיגוג העוגה",
    d: "M96 158 C96 150 104 148 116 148 H244 C256 148 264 150 264 158 V182 C252 192 240 192 232 180 C222 194 206 194 198 180 C188 196 172 196 162 180 C154 194 138 194 128 180 C120 192 108 192 96 182 Z",
  },
  {
    id: "cake-upper",
    label: "קומה עליונה",
    d: "M98 182 C108 192 120 192 128 180 C138 194 154 194 162 180 C172 196 188 196 198 180 C206 194 222 194 232 180 C240 192 252 192 262 182 V232 H98 Z",
  },
  {
    id: "cake-lower",
    label: "קומה תחתונה",
    d: "M76 232 H284 V294 C284 300 278 304 270 304 H90 C82 304 76 300 76 294 Z",
  },
  {
    id: "cake-stand",
    label: "מעמד העוגה",
    d: "M56 304 H304 C304 314 294 320 280 320 H206 L216 338 H244 C244 345 238 350 228 350 H132 C122 350 116 345 116 338 H144 L154 320 H80 C66 320 56 314 56 304 Z",
  },
] as const;

const CROWN_PATH =
  "M148 56 L142 26 L164 40 L180 14 L196 40 L218 26 L212 56 Q180 48 148 56 Z";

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
          viewBox="0 0 360 360"
          className="mx-auto h-auto max-h-72 w-full"
          role="img"
          aria-label={`ציור עוגת יום ההולדת של ${BIRTHDAY_CONFIG.celebrantName} לצביעה`}
        >
          <defs>
            <clipPath id="celebrant-portrait-clip">
              <circle cx="180" cy="102" r="52" />
            </clipPath>
          </defs>

          {/* חוטי בלונים */}
          <path
            d="M58 134 Q54 168 72 198"
            stroke="#241C18"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M302 134 Q306 168 288 198"
            stroke="#241C18"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* רקע עגול לצביעה מאחורי הפנים של כלת יום ההולדת */}
          <circle
            id="color-region-portrait-halo"
            cx="180"
            cy="102"
            r="52"
            fill={fills["portrait-halo"] ?? "#FFF6E5"}
            stroke="#241C18"
            strokeWidth="3.2"
            onPointerDown={(e) => {
              e.preventDefault();
              paintRegion("portrait-halo");
            }}
            className="cursor-pointer transition-colors duration-150 hover:opacity-95"
          />

          {/* תמונת הפנים של מושקי מציצה מעל העוגה */}
          <image
            href="/game/coloring/mushki-face.png"
            x="120"
            y="48"
            width="112"
            height="110"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#celebrant-portrait-clip)"
            pointerEvents="none"
          />
          <circle
            cx="180"
            cy="102"
            r="52"
            fill="none"
            stroke="#241C18"
            strokeWidth="3.2"
            pointerEvents="none"
          />

          {/* כתר יום הולדת לצביעה מעל הראש */}
          <g
            id="color-region-crown"
            onPointerDown={(e) => {
              e.preventDefault();
              paintRegion("crown");
            }}
            className="cursor-pointer transition-colors duration-150 hover:opacity-90"
          >
            <path
              d={CROWN_PATH}
              fill={fills["crown"] ?? "#FFFFFF"}
              stroke="#241C18"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <circle
              cx="142"
              cy="23"
              r="4"
              fill={fills["crown"] ?? "#FFFFFF"}
              stroke="#241C18"
              strokeWidth="2.5"
            />
            <circle
              cx="180"
              cy="11"
              r="4.5"
              fill={fills["crown"] ?? "#FFFFFF"}
              stroke="#241C18"
              strokeWidth="2.5"
            />
            <circle
              cx="218"
              cy="23"
              r="4"
              fill={fills["crown"] ?? "#FFFFFF"}
              stroke="#241C18"
              strokeWidth="2.5"
            />
          </g>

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

          {/* שלט קטן על העוגה */}
          <g pointerEvents="none">
            <rect
              x="122"
              y="254"
              width="116"
              height="28"
              rx="14"
              fill="#FFFDF9"
              stroke="#241C18"
              strokeWidth="2.5"
            />
            <text
              x="180"
              y="273"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill="#241C18"
            >
              {BIRTHDAY_CONFIG.celebrantName} בת 3
            </text>
          </g>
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
