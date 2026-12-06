import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { ensureNeonSchema, neonQuery } from "./neon-server";

export type AppRole = "KETUA_RT" | "SEKRETARIS_RT" | "BENDAHARA_RT";

export const SESSION_COOKIE = "kasrt_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 8;

type Session = {
  role: AppRole;
  expiresAt: number;
};

function sessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SESSION_SECRET harus berisi minimal 32 karakter.");
  }
  return secret;
}

function signature(payload: string) {
  return createHmac("sha256", sessionSecret())
    .update(payload)
    .digest("base64url");
}

export function createSessionToken(role: AppRole) {
  const session: Session = {
    role,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_LIFETIME_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function getSession(request: NextRequest): Session | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [payload, providedSignature] = token.split(".");
  if (!payload || !providedSignature) return null;

  let expected: Buffer;
  try {
    expected = Buffer.from(signature(payload));
  } catch {
    return null;
  }
  const received = Buffer.from(providedSignature);
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as Session;
    if (
      !["KETUA_RT", "SEKRETARIS_RT", "BENDAHARA_RT"].includes(session.role) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPin(pin: string, storedHash: string) {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = scryptSync(pin, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function verifyRolePin(
  role: AppRole,
  pin: string
): Promise<"valid" | "invalid" | "locked"> {
  await ensureNeonSchema();
  const roles: AppRole[] = ["KETUA_RT", "SEKRETARIS_RT", "BENDAHARA_RT"];
  for (const configuredRole of roles) {
    const configuredPin = process.env[`${configuredRole}_PIN`];
    if (!configuredPin || !/^\d{4}$/.test(configuredPin)) {
      throw new Error(
        `Environment variable ${configuredRole}_PIN harus diisi dengan 4 digit.`
      );
    }
    const existing = await neonQuery<{ role: string }>(
      "SELECT role FROM pwa_credentials WHERE role = $1",
      [configuredRole]
    );
    if (existing.length === 0) {
      await neonQuery(
        `INSERT INTO pwa_credentials (role, pin_hash, updated_at_millis)
         VALUES ($1, $2, $3) ON CONFLICT (role) DO NOTHING`,
        [configuredRole, hashPin(configuredPin), Date.now()]
      );
    }
  }

  const rows = await neonQuery<{
    pin_hash: string;
    failed_attempts: number;
    locked_until_millis: number;
  }>(
    "SELECT pin_hash, failed_attempts, locked_until_millis FROM pwa_credentials WHERE role = $1",
    [role]
  );
  if (rows.length === 0) return "invalid";
  const current = rows[0];
  const now = Date.now();
  if (Number(current.locked_until_millis) > now) return "locked";
  if (verifyPin(pin, current.pin_hash)) {
    await neonQuery(
      "UPDATE pwa_credentials SET failed_attempts = 0, locked_until_millis = 0 WHERE role = $1",
      [role]
    );
    return "valid";
  }
  await neonQuery(
    `UPDATE pwa_credentials
     SET failed_attempts = failed_attempts + 1,
         locked_until_millis = CASE
           WHEN failed_attempts + 1 >= 5 THEN $2
           ELSE locked_until_millis
         END
     WHERE role = $1`,
    [role, now + 15 * 60 * 1000]
  );
  return "invalid";
}

export async function changeRolePin(role: AppRole, pin: string) {
  await ensureNeonSchema();
  await neonQuery(
    `INSERT INTO pwa_credentials (role, pin_hash, updated_at_millis, failed_attempts, locked_until_millis)
     VALUES ($1, $2, $3, 0, 0)
     ON CONFLICT (role) DO UPDATE SET
       pin_hash = EXCLUDED.pin_hash,
       updated_at_millis = EXCLUDED.updated_at_millis,
       failed_attempts = 0,
       locked_until_millis = 0`,
    [role, hashPin(pin), Date.now()]
  );
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_LIFETIME_SECONDS,
  };
}
