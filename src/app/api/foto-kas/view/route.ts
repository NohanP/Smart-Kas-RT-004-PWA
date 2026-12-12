import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth-server";
import { fotoKasBucket } from "@/lib/storage-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isSafeObjectKey(key: string): boolean {
  if (!key || key.length > 512) return false;
  if (key.startsWith("/") || key.includes("..") || key.includes("\0")) {
    return false;
  }
  return /^[a-zA-Z0-9/_\-.]+$/.test(key);
}

export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Sesi login diperlukan untuk melihat foto." },
      { status: 401 }
    );
  }

  const key = request.nextUrl.searchParams.get("key")?.trim() ?? "";
  if (!isSafeObjectKey(key)) {
    return NextResponse.json(
      { error: "Key foto tidak valid." },
      { status: 400 }
    );
  }

  try {
    const signedUrl = await fotoKasBucket.url(key, { expiresIn: 3600 });

    if (request.nextUrl.searchParams.get("format") === "json") {
      return NextResponse.json(
        { url: signedUrl },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const response = NextResponse.redirect(signedUrl, 307);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Failed to sign foto-kas view URL:", error);
    return NextResponse.json(
      { error: "Gagal mengambil foto dari bucket foto-kas." },
      { status: 500 }
    );
  }
}
