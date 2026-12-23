import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "Storage do Supabase não configurado." },
      { status: 503 }
    );
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Nenhum arquivo enviado." },
      { status: 400 }
    );
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Formato inválido. Use JPG, PNG, WebP ou GIF." },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Arquivo maior que 5 MB." },
      { status: 400 }
    );
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
      ? "webp"
      : file.type === "image/gif"
      ? "gif"
      : "jpg";
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const sb = getServiceSupabase();
  const { error } = await sb.storage
    .from("pulso-media")
    .upload(filename, buffer, {
      contentType: file.type,
      upsert: false
    });

  if (error) {
    return NextResponse.json(
      { error: "Falha ao enviar imagem para o Supabase Storage." },
      { status: 500 }
    );
  }

  const { data } = sb.storage.from("pulso-media").getPublicUrl(filename);
  return NextResponse.json({ url: data.publicUrl });
}
