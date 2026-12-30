import { NextResponse } from "next/server";
import { BIRTHDAY_CONFIG } from "@/config/game-config";

export const runtime = "nodejs";

interface GeminiVerificationPayload {
  verified: boolean;
  reason: string;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("image");
    const criteria =
      (formData.get("criteria") as string | null)?.trim() ||
      BIRTHDAY_CONFIG.cameraTask.geminiCriteria;

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { verified: false, reason: "לא התקבלה תמונה לאימות." },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { verified: false, reason: "התמונה גדולה מדי (מעל 4MB)." },
        { status: 413 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        verified: false,
        reason:
          "מפתח GEMINI_API_KEY אינו מוגדר עדיין בשרת — ניתן לשלוח לאישור מנחה.",
        missingConfig: true,
      });
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = file.type || "image/jpeg";

    const prompt = [
      "אתה בודק תמונות ידידותי למשחק יום הולדת של ילדה בת 3.",
      `הקריטריון למשימה: ${criteria}`,
      "אשר (verified: true) רק אם רואים בתמונה לפחות שני פרצופים של אנשים, ואחד מהם נראה כמו ילדה קטנה / פעוטה (בערך בגילאי 2 עד 4).",
      "היה ידידותי ומבין לגבי זווית סלפי, חצי חיוך או תזוזה קלה של ילדה קטנה, כל עוד באמת רואים לפחות שני פרצופים ואחד מהם של ילדה קטנה.",
      "דחה (verified: false) אם יש רק פרצוף אחד או בכלל בלי פרצופים, אם אין ילדה קטנה בתמונה, או אם התמונה שחורה/מטושטשת מדי מכדי לזהות.",
      'החזר אך ורק JSON תקני במבנה: {"verified": boolean, "reason": "הסבר קצר בעברית עד 12 מילים"}.',
    ].join("\n");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!response.ok) {
        const errorBody = await response.text().catch(() => "");
        console.error("[verify-image] Gemini API error:", {
          status: response.status,
          statusText: response.statusText,
          model,
          body: errorBody.slice(0, 500),
        });
        return NextResponse.json(
          {
            verified: false,
            reason: "שירות האימות האוטומטי עמוס כרגע — נסו שוב או שלחו למנחה.",
          },
          { status: 502 }
        );
      }

      const data = await response.json();
      const rawText: string | undefined =
        data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawText) {
        return NextResponse.json({
          verified: false,
          reason: "לא התקבלה תשובה ברורה מהבינה המלאכותית.",
        });
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as Partial<GeminiVerificationPayload>;
      return NextResponse.json({
        verified: Boolean(parsed.verified),
        reason:
          typeof parsed.reason === "string" && parsed.reason.trim()
            ? parsed.reason.trim()
            : parsed.verified
              ? "איזה סלפי נהדר! המשימה אושרה."
              : "לא זוהו שני פרצופים כולל כלת יום ההולדת — נסו שוב.",
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        verified: false,
        reason: isAbort
          ? "האימות ארך יותר מדי זמן — ניתן לנסות שוב או לבקש אישור מנחה."
          : "אירעה שגיאה בעיבוד התמונה.",
      },
      { status: isAbort ? 504 : 500 }
    );
  }
}
