"use client";

import { useRef, useState } from "react";
import { Camera, CheckCircle2, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { BIRTHDAY_CONFIG } from "@/config/game-config";
import { compressImageToJpeg } from "@/lib/image-utils";
import type { TaskComponentProps } from "@/types/game";

export function CameraTask({ onComplete }: TaskComponentProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [canAskHost, setCanAskHost] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setMessage("דוחס תמונה ושולח לאימות חכם...");

    try {
      const { blob, previewUrl: url } = await compressImageToJpeg(file, 1024, 0.75);
      setPreviewUrl(url);

      const formData = new FormData();
      formData.append("image", blob, "birthday-photo.jpg");
      formData.append("criteria", BIRTHDAY_CONFIG.cameraTask.geminiCriteria);

      const controller = new AbortController();
      const timer = window.setTimeout(
        () => controller.abort(),
        BIRTHDAY_CONFIG.cameraTask.timeoutMs
      );

      let data: { verified?: boolean; reason?: string; missingConfig?: boolean } = {};
      try {
        const res = await fetch("/api/verify-image", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        data = await res.json();
      } finally {
        window.clearTimeout(timer);
      }

      if (data.verified) {
        setMessage(data.reason || "התמונה אושרה בהצלחה!");
        onComplete({
          status: "done",
          proofType: "camera_ai",
          timestamp: new Date().toISOString(),
          summary: `אימות צילום AI: ${data.reason || "אושר"}`,
        });
        return;
      }

      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setMessage(
        data.reason || "לא הצלחנו לאמת אוטומטית את התמונה. אפשר לנסות שוב או לבקש אישור מנחה."
      );
      if (nextAttempts >= 1 || data.missingConfig) {
        setCanAskHost(true);
      }
    } catch {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setMessage("החיבור התעכב או נקטע. ניתן לצלם שוב או לבקש אישור מהיר מהמנחה.");
      setCanAskHost(true);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const requestHostApproval = () => {
    onComplete({
      status: "needs_host",
      proofType: "camera_ai",
      timestamp: new Date().toISOString(),
      summary: "צילם/ה סלפי עם כלת יום ההולדת — ממתין לאישור מנחה",
    });
  };

  return (
    <div className="space-y-4">
      <div className="paper-well rounded-2xl p-3.5 text-sm text-[var(--ink-secondary)]">
        <p className="font-medium text-[var(--ink-primary)]">
          💡 {BIRTHDAY_CONFIG.cameraTask.promptHint}
        </p>
      </div>

      {previewUrl && (
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black/5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="תצוגה מקדימה של הסלפי שצולם"
            className="max-h-60 w-full object-cover"
          />
          {busy && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#241C18]/55 text-white backdrop-blur-[2px]">
              <Loader2 className="h-7 w-7 animate-spin" />
              <span className="text-sm font-medium">מאמת תמונה...</span>
            </div>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        id="camera-file-input"
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        id="camera-capture-btn"
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent-coral)] px-5 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[var(--accent-coral-hover)] active:scale-[0.98] disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>בודק את התמונה...</span>
          </>
        ) : attempts > 0 ? (
          <>
            <RefreshCw className="h-5 w-5" />
            <span>צלמו סלפי נוסף</span>
          </>
        ) : (
          <>
            <Camera className="h-5 w-5" />
            <span>פתיחת מצלמה לסלפי</span>
          </>
        )}
      </button>

      {message && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-warm)]/60 p-3 text-sm text-[var(--ink-primary)]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" />
          <span>{message}</span>
        </div>
      )}

      {canAskHost && !busy && (
        <button
          id="camera-needs-host-btn"
          type="button"
          onClick={requestHostApproval}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] px-4 py-3 text-sm font-bold text-[var(--status-warn)] transition hover:brightness-95"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>שליחה לאישור מהיר של המנחה</span>
        </button>
      )}
    </div>
  );
}
