import { BIRTHDAY_CONFIG } from "@/config/game-config";

export interface VoiceAttemptOutcome {
  matched: boolean;
  transcript: string;
  tier: "web_speech" | "external_stt" | "failed";
  errorMessage?: string;
}

/**
 * מנרמל טקסט עברי/לועזי לצורך התאמה פונטית גמישה לביטוי "לחיים לחיים".
 */
export function normalizeVoiceText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, "") // הסרת ניקוד
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * בודק אם התמלול תואם ל-"לחיים לחיים" (כולל קירבה פונטית נפוצה בזיהוי דיבור בעברית)
 */
export function matchesLchaimPhrase(transcript: string): boolean {
  const normalized = normalizeVoiceText(transcript);
  if (!normalized) return false;

  // התאמה ישירה לביטויים מקובלים
  for (const token of BIRTHDAY_CONFIG.voiceTask.acceptedTokens) {
    if (normalized.includes(normalizeVoiceText(token))) {
      return true;
    }
  }

  // התאמה פונטית רכה בעברית: מילה שמתחילה ב-לחי / לכיי / להיי / לחימ
  const words = normalized.split(" ");
  const phoneticRegex = /^(לחיי?ם|לחים|לכיי?ם|להיי?ם|לחי|לחייםם|le?c?haim|lachaim)/i;
  return words.some((w) => phoneticRegex.test(w));
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isWebSpeechSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

/**
 * שכבה 1: זיהוי דיבור מובנה במכשיר (Web Speech API) עם timeout קצר
 */
export function listenWithWebSpeech(
  timeoutMs = 6500,
  onInterim?: (text: string) => void
): Promise<VoiceAttemptOutcome> {
  return new Promise((resolve) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      resolve({
        matched: false,
        transcript: "",
        tier: "failed",
        errorMessage: "זיהוי הדיבור המובנה לא נתמך בדפדפן זה",
      });
      return;
    }

    let settled = false;
    let bestTranscript = "";
    const recognition = new Ctor();
    recognition.lang = "he-IL";
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.continuous = false;

    const finish = (outcome: VoiceAttemptOutcome) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        recognition.stop();
      } catch {
        // ignore
      }
      resolve(outcome);
    };

    const timer = window.setTimeout(() => {
      finish({
        matched: matchesLchaimPhrase(bestTranscript),
        transcript: bestTranscript,
        tier: "web_speech",
        errorMessage: bestTranscript ? undefined : "לא זוהה קול בזמן",
      });
    }, timeoutMs);

    recognition.onresult = (event) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          transcripts.push(res[0].transcript);
        }
      }
      bestTranscript = transcripts.join(" ").trim();
      onInterim?.(bestTranscript);

      if (matchesLchaimPhrase(bestTranscript)) {
        finish({
          matched: true,
          transcript: bestTranscript,
          tier: "web_speech",
        });
      }
    };

    recognition.onerror = (event) => {
      finish({
        matched: false,
        transcript: bestTranscript,
        tier: "failed",
        errorMessage:
          event.error === "not-allowed"
            ? "אין הרשאת מיקרופון במכשיר"
            : `שגיאת זיהוי קול (${event.error ?? "unknown"})`,
      });
    };

    recognition.onend = () => {
      if (!settled) {
        finish({
          matched: matchesLchaimPhrase(bestTranscript),
          transcript: bestTranscript,
          tier: bestTranscript ? "web_speech" : "failed",
          errorMessage: bestTranscript ? undefined : "לא נקלט דיבור ברור",
        });
      }
    };

    try {
      recognition.start();
    } catch {
      finish({
        matched: false,
        transcript: "",
        tier: "failed",
        errorMessage: "לא ניתן היה להפעיל את המיקרופון",
      });
    }
  });
}

/**
 * שכבה 2: הקלטת אודיו קצרה ושליחה ל-/api/transcribe (ספק STT חיצוני חינמי)
 */
export async function recordAndTranscribeExternal(
  durationMs = 4000
): Promise<VoiceAttemptOutcome> {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === "undefined"
  ) {
    return {
      matched: false,
      transcript: "",
      tier: "failed",
      errorMessage: "הקלטת אודיו לא נתמכת בדפדפן זה",
    };
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const audioBlob = await new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
      };
      recorder.onerror = () => reject(new Error("שגיאת הקלטה"));
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }, durationMs);
    });

    const formData = new FormData();
    const ext = audioBlob.type.includes("mp4") ? "m4a" : "webm";
    formData.append("audio", audioBlob, `lchaim.${ext}`);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9500);
    const res = await fetch("/api/transcribe", {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!res.ok) {
      return {
        matched: false,
        transcript: "",
        tier: "failed",
        errorMessage: "שירות התמלול החיצוני אינו זמין כרגע",
      };
    }

    const data = (await res.json()) as {
      transcript?: string;
      matched?: boolean;
      error?: string;
    };
    const transcript = data.transcript?.trim() ?? "";
    const matched = Boolean(data.matched || matchesLchaimPhrase(transcript));
    return {
      matched,
      transcript,
      tier: "external_stt",
      errorMessage: data.error,
    };
  } catch {
    return {
      matched: false,
      transcript: "",
      tier: "failed",
      errorMessage: "לא הצלחנו להקליט או לתמלל את האודיו",
    };
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
  }
}
