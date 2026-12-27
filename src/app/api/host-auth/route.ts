import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const HOST_COOKIE_NAME = "bday_host_pin_ok";

function expectedPin(): string {
  return process.env.HOST_PIN?.trim() || "1234";
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(HOST_COOKIE_NAME)?.value;
  return NextResponse.json({
    authenticated: token === "authorized",
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pin?: string };
    const provided = (body.pin ?? "").trim();

    if (!provided || provided !== expectedPin()) {
      return NextResponse.json(
        { ok: false, error: "קוד המנחה שגוי. נסו שוב." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(HOST_COOKIE_NAME, "authorized", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "בקשה לא תקינה." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(HOST_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
