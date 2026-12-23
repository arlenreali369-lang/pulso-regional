import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getPublicSupabase, isSupabaseConfigured } from "./supabase";

export const ADMIN_COOKIE_NAME = "pulso_admin_token";
export const VOTER_COOKIE_NAME = "pulso_voter_id";

export interface VerifiedAdmin {
  id: string;
  email: string;
}

export async function getVerifiedAdmin(): Promise<VerifiedAdmin | null> {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const sb = getPublicSupabase();
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data.user || !data.user.email) return null;

    const allowedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (!allowedEmail || data.user.email.toLowerCase() !== allowedEmail) {
      return null;
    }

    return { id: data.user.id, email: data.user.email };
  } catch {
    return null;
  }
}

export function hashVoterId(rawId: string): string {
  const salt = process.env.CRON_SECRET || "pulso-regional-voter-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${rawId}`)
    .digest("hex");
}

export async function getExistingVoterHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(VOTER_COOKIE_NAME)?.value;
  if (!raw) return null;
  return hashVoterId(raw);
}

export async function ensureVoterCookie(
  res: NextResponse
): Promise<string> {
  const cookieStore = await cookies();
  let raw = cookieStore.get(VOTER_COOKIE_NAME)?.value;
  if (!raw) {
    raw = crypto.randomBytes(24).toString("hex");
    res.cookies.set(VOTER_COOKIE_NAME, raw, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365
    });
  }
  return hashVoterId(raw);
}

export async function getOrCreateVoterRaw(): Promise<{
  raw: string;
  isNew: boolean;
  hash: string;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(VOTER_COOKIE_NAME)?.value;
  if (existing) {
    return { raw: existing, isNew: false, hash: hashVoterId(existing) };
  }
  const raw = crypto.randomBytes(24).toString("hex");
  return { raw, isNew: true, hash: hashVoterId(raw) };
}

export function attachVoterCookie(res: NextResponse, raw: string): void {
  res.cookies.set(VOTER_COOKIE_NAME, raw, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365
  });
}

export function safeExternalUrl(raw: string | null | undefined): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}
