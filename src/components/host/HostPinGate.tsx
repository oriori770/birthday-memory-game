"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";

interface HostPinGateProps {
  onAuthenticated: () => void;
}

export function HostPinGate({ onAuthenticated }: HostPinGateProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/host-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        onAuthenticated();
      } else {
        setError(data.error || "קוד PIN שגוי.");
      }
    } catch {
      setError("שגיאה בבדיקת הקוד. נסו שוב.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="paper-card animate-pop-in rounded-[2rem] p-7">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-black text-[var(--ink-primary)]">
            לוח בקרה למנחה
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            הכניסו את קוד ה-PIN כדי לנהל את קצב השלבים ולאשר שחקנים.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="host-pin-input"
              className="mb-1.5 block text-xs font-bold text-[var(--ink-secondary)]"
            >
              קוד PIN למנחה
            </label>
            <input
              id="host-pin-input"
              type="password"
              inputMode="numeric"
              dir="ltr"
              autoFocus
              required
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-2xl border-2 border-[var(--border-subtle)] bg-[#FFFDF9] px-4 py-3.5 text-center font-mono text-2xl font-bold tracking-[0.4em] text-[var(--ink-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[var(--status-error-soft)] px-3 py-2 text-center text-xs font-semibold text-[var(--status-error)]">
              {error}
            </p>
          )}

          <button
            id="host-pin-submit-btn"
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-teal)] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            <span>{loading ? "מאמת..." : "כניסה ללוח המנחה"}</span>
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--ink-muted)]">
          <span>ברירת מחדל לפני הגדרת HOST_PIN: 1234</span>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-bold text-[var(--accent-coral)] hover:underline"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>למשחק</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
