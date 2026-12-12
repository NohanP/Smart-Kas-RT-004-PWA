import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth-server";
import { FOTO_KAS_URI_PREFIX, fotoKasBucket } from "@/lib/storage-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ALLOWED_FOLDERS = new Set(["kas", "bpkk"]);

export async function POST(request: NextRequest) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Sesi login diperlukan untuk mengunggah foto." },
      { status: 401 }
    );
  }

  let body: { contentType?: string; folder?: string };
  try {
    body = (await request.json()) as { contentType?: string; folder?: string };
  } catch {
    return NextResponse.json(
      { error: "Payload request tidak valid." },
      { status: 400 }
    );
  }

  const normalizedType = (body.contentType || "image/jpeg").toLowerCase().trim();
  const ext = ALLOWED_TYPES[normalizedType];
  if (!ext) {
    return NextResponse.json(
      { error: "Format gambar harus JPG, PNG, atau WEBP." },
      { status: 400 }
    );
  }

  const folder =
    body.folder && ALLOWED_FOLDERS.has(body.folder) ? body.folder : "kas";

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const key = `${folder}/${year}/${month}/${randomUUID()}.${ext}`;
  const contentType = normalizedType === "image/jpg" ? "image/jpeg" : normalizedType;

  try {
    const signed = await fotoKasBucket.signedUploadUrl(key, {
      contentType,
      expiresIn: 300,
    });

    return NextResponse.json({
      key,
      storageRef: `${FOTO_KAS_URI_PREFIX}${key}`,
      viewUrl: `/api/foto-kas/view?key=${encodeURIComponent(key)}`,
      url: signed.url,
      method: signed.method,
      headers: signed.method === "PUT" ? signed.headers ?? { "Content-Type": contentType } : undefined,
      fields: signed.method === "POST" ? signed.fields : undefined,
    });
  } catch (error) {
    console.error("Failed to generate foto-kas upload URL:", error);
    return NextResponse.json(
      { error: "Gagal membuat URL unggah ke bucket foto-kas." },
      { status: 500 }
    );
  }
}
