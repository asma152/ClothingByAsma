import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { locale } = (await request.json()) as { locale?: unknown };
    if (locale !== "fr" && locale !== "en") {
      return NextResponse.json({ error: "Langue invalide." }, { status: 400 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set("cba-locale", locale, {
      httpOnly: true,
      secure: new URL(request.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
