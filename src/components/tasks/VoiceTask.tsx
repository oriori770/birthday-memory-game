"use client";

import { useState } from "react";
import { Loader2, Mic, ShieldAlert, Volume2 } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import {
  isWebSpeechSupported,
  listenWithWebSpeech,
  recordAndTranscribeExternal,
} from "@/lib/voice-chain";
import type { TaskComponentProps } from "@/types/game";

export function VoiceTask({ onComplete }: TaskComponentProps) {
  const [phase, setPhase] = useState<
    "idle" | "listening_device" | "recording_fallback" | "failed"
  >("idle");
  const [transcript, setTranscript] = useState("");
  const [statusText, setStatusText] = useState<string | null>(null);

  const handleStartVoice = async () => {
    setTranscript("");
    setStatusText(null);

    // שכבה 1: Web Speech API מובנה במכשיר
    if (isWebSpeechSupported()) {
      setPhase("listening_device");
      setStatusText("מקשיב... אמרו בקול: ״לחיים לחיים״ 🥂");

      const first = await listenWithWebSpeech(6000, (interim) => {
        setTranscript(interim);
      });

      if (first.matched) {
        setPhase("idle");
        onComplete({
          status: "done",
          proofType: "voice_stt",
          timestamp: new Date().toISOString(),
          summary: `זיהוי קול: ״${first.transcript || "לחיים לחיים"}״`,
        });
        return;
      }

      setStatusText(
        first.transcript
          ? `שמענו ״${first.transcript}״ — מנסה שכבת גיבוי...`
          : "מנסה הקלטה קצרה דרך שירות התמלול..."
      );
    } else {
      setStatusText("מקליט 4 שניות ושולח לתמלול אוטומטי...");
    }

    // שכבה 2: הקלטת אודיו ושליחה ל-/api/transcribe
    setPhase("recording_fallback");
    const second = await recordAndTranscribeExternal(4000);
    if (second.transcript) {
      setTranscript(second.transcript);
    }

    if (second.matched) {
      setPhase("idle");
      onComplete({
        status: "done",
        proofType: "voice_stt",
        timestamp: new Date().toISOString(),
        summary: `תמלול חיצוני: ״${second.transcript}״`,
      });
      return;
    }

    // שכבה 3: נפילה חיננית לאישור מנחה
    setPhase("failed");
    setStatusText(
      second.errorMessage ||
        "לא הצלחנו לזהות אוטומטית את ״לחיים לחיים״ (רעש רקע או מגבלת דפדפן). אפשר לנסות שוב או לבקש אישור מנחה!"
    );
  };

  const requestHostApproval = () => {
    onComplete({
      status: "needs_host",
      proofType: "voice_stt",
      timestamp: new Date().toISOString(),
      summary: transcript
        ? `משימת קול (נקלט: ״${transcript}״) — דרוש אישור מנחה`
        : "אמר/ה ״לחיים לחיים״ — דרוש אישור מנחה",
    });
  };

  const busy = phase === "listening_device" || phase === "recording_fallback";

  return (
    <div className="space-y-4">
      <div className="paper-well flex items-center justify-between rounded-2xl p-4">
        <div>
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            משפט היעד
          </p>
          <p className="font-display text-2xl font-bold text-[var(--accent-teal)]">
            ״{BIRTHDAY_CONFIG.voiceTask.targetPhrase}״
          </p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
          <Volume2 className="h-6 w-6" />
        </div>
      </div>

      <button
        id="voice-start-btn"
        type="button"
        disabled={busy}
        onClick={handleStartVoice}
        className={`flex w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-4 text-base font-bold text-white shadow-sm transition active:scale-[0.98] ${
          busy
            ? "bg-[var(--accent-teal)] animate-pulse"
            : "bg-[var(--accent-coral)] hover:bg-[var(--accent-coral-hover)]"
        }`}
      >
        {busy ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>
              {phase === "listening_device"
                ? "מקשיב למיקרופון..."
                : "מקליט לגיבוי תמלול (4 שניות)..."}
            </span>
          </>
        ) : (
          <>
            <Mic className="h-5 w-5" />
            <span>
              {phase === "failed" ? "ניסיון הקלטה נוסף" : "לחצו ואמרו: לחיים לחיים"}
            </span>
          </>
        )}
      </button>

      {transcript && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3 text-center text-sm">
          <span className="text-xs text-[var(--ink-muted)]">מה שנקלט: </span>
          <span className="font-semibold text-[var(--ink-primary)]">
            ״{transcript}״
          </span>
        </div>
      )}

      {statusText && (
        <p className="text-center text-sm text-[var(--ink-secondary)]">
          {statusText}
        </p>
      )}

      {phase === "failed" && (
        <button
          id="voice-needs-host-btn"
          type="button"
          onClick={requestHostApproval}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] px-4 py-3 text-sm font-bold text-[var(--status-warn)] transition hover:brightness-95"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>אמרנו לחיים! שליחה לאישור מנחה</span>
        </button>
      )}
    </div>
  );
}
