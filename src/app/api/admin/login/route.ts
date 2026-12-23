import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/auth";
import { getPublicSupabase, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY antes de fazer login."
      },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;

  const email = (body?.email || "").trim().toLowerCase();
  const password = body?.password || "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Informe e-mail e senha." },
      { status: 400 }
    );
  }

  const allowedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (allowedEmail && email !== allowedEmail) {
    return NextResponse.json(
      { error: "Acesso negado para este e-mail." },
      { status: 403 }
    );
  }

  const sb = getPublicSupabase();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });

  if (error || !data.session?.access_token) {
    return NextResponse.json(
      { error: "E-mail ou senha inválidos." },
      { status: 401 }
    );
  }

  const res = NextResponse.json({
    ok: true,
    user: { id: data.user.id, email: data.user.email }
  });

  res.cookies.set(ADMIN_COOKIE_NAME, data.session.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });

  return res;
}
