import { NextResponse } from "next/server";
import { matchesLchaimPhrase } from "@/lib/voice-chain";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const audio = formData.get("audio");

    if (!audio || !(audio instanceof Blob)) {
      return NextResponse.json(
        { transcript: "", matched: false, error: "לא התקבל קובץ שמע." },
        { status: 400 }
      );
    }

    const groqKey = process.env.GROQ_API_KEY?.trim();
    const deepgramKey = process.env.DEEPGRAM_API_KEY?.trim();

    if (!groqKey && !deepgramKey) {
      return NextResponse.json({
        transcript: "",
        matched: false,
        needsHost: true,
        error: "לא הוגדר ספק תמלול חיצוני (GROQ_API_KEY / DEEPGRAM_API_KEY).",
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);

    try {
      let transcript = "";
      let provider = "none";

      if (groqKey) {
        provider = "groq";
        const outbound = new FormData();
        outbound.append("file", audio, "recording.webm");
        outbound.append("model", "whisper-large-v3-turbo");
        outbound.append("language", "he");
        outbound.append("prompt", "לחיים לחיים");

        const res = await fetch(
          "https://api.groq.com/openai/v1/audio/transcriptions",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${groqKey}` },
            body: outbound,
            signal: controller.signal,
          }
        );

        if (res.ok) {
          const json = (await res.json()) as { text?: string };
          transcript = json.text?.trim() ?? "";
        }
      } else if (deepgramKey) {
        provider = "deepgram";
        const buffer = await audio.arrayBuffer();
        const res = await fetch(
          "https://api.deepgram.com/v1/listen?model=nova-2&language=he&smart_format=true",
          {
            method: "POST",
            headers: {
              Authorization: `Token ${deepgramKey}`,
              "Content-Type": audio.type || "audio/webm",
            },
            body: buffer,
            signal: controller.signal,
          }
        );

        if (res.ok) {
          const json = await res.json();
          transcript =
            json?.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() ??
            "";
        }
      }

      const matched = matchesLchaimPhrase(transcript);
      return NextResponse.json({
        transcript,
        matched,
        provider,
        needsHost: !matched,
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return NextResponse.json(
      {
        transcript: "",
        matched: false,
        needsHost: true,
        error: "שירות התמלול החיצוני לא הגיב בזמן.",
      },
      { status: 504 }
    );
  }
}
