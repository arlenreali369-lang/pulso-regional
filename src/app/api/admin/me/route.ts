import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ configured: false, admin: null });
  }
  const admin = await getVerifiedAdmin();
  return NextResponse.json({ configured: true, admin });
}
