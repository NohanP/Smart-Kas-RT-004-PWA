import { NextRequest, NextResponse } from "next/server";
import {
  AppRole,
  changeRolePin,
  createSessionToken,
  getSession,
  SESSION_COOKIE,
  sessionCookieOptions,
  verifyRolePin,
} from "@/lib/auth-server";

const isRole = (role: unknown): role is AppRole =>
  role === "KETUA_RT" ||
  role === "SEKRETARIS_RT" ||
  role === "BENDAHARA_RT";

export async function POST(request: NextRequest) {
  let body: { action?: string; role?: unknown; pin?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  if (body.action === "logout") {
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    return response;
  }

  if (body.action === "change-pin") {
    const session = getSession(request);
    if (!session || session.role !== "KETUA_RT") {
      return NextResponse.json({ error: "Akses Ketua RT diperlukan." }, { status: 403 });
    }
    if (!isRole(body.role) || typeof body.pin !== "string" || !/^\d{4}$/.test(body.pin)) {
      return NextResponse.json({ error: "PIN harus 4 digit angka." }, { status: 400 });
    }
    try {
      await changeRolePin(body.role, body.pin);
      return NextResponse.json({ ok: true });
    } catch (error) {
      console.error("Gagal memperbarui PIN pengurus.", error);
      return NextResponse.json(
        { error: "PIN tidak dapat disimpan ke Neon. Periksa konfigurasi server." },
        { status: 500 }
      );
    }
  }

  if (
    body.action !== "login" ||
    !isRole(body.role) ||
    typeof body.pin !== "string" ||
    !/^\d{4}$/.test(body.pin)
  ) {
    return NextResponse.json({ error: "Peran atau PIN tidak valid." }, { status: 400 });
  }

  try {
    const verification = await verifyRolePin(body.role, body.pin);
    if (verification === "locked") {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." },
        { status: 429 }
      );
    }
    if (verification !== "valid") {
      return NextResponse.json({ error: "PIN salah." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true, role: body.role });
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(body.role),
      sessionCookieOptions()
    );
    return response;
  } catch (error) {
    console.error("Autentikasi Neon gagal.", error);
    return NextResponse.json(
      { error: "Layanan Neon belum siap. Periksa environment variable server." },
      { status: 503 }
    );
  }
}
