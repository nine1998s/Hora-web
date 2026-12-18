import crypto from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { RoleName, SessionUser } from "@/types";

export const SESSION_COOKIE_NAME = "armkanghora_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }
  return "dev-only-armkanghora-local-secret-change-in-prod";
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(user: SessionUser, ttlSeconds = SESSION_TTL_SECONDS): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = JSON.stringify({ ...user, exp });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  return `${payloadB64}.${signPayload(payloadB64)}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  try {
    const expectedSig = signPayload(payloadB64);
    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SessionUser & {
      exp?: number;
    };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    if (!decoded.id || !decoded.email || !Array.isArray(decoded.roles)) return null;
    return {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name || decoded.email,
      roles: decoded.roles,
      provider: decoded.provider || "local",
    };
  } catch {
    return null;
  }
}

export function hasAnyRole(user: SessionUser | null, allowed: RoleName[]): boolean {
  if (!user) return false;
  return user.roles.some((r) => allowed.includes(r));
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getAdminSession(): Promise<SessionUser | null> {
  const session = await getSession();
  return hasAnyRole(session, ["super_admin", "admin", "editor"]) ? session : null;
}

export async function getAstrologerSession(): Promise<SessionUser | null> {
  const session = await getSession();
  return hasAnyRole(session, ["astrologer", "admin", "super_admin"]) ? session : null;
}

function shouldUseSecureCookie(): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
  if (siteUrl.startsWith("http://localhost") || siteUrl.startsWith("http://127.0.0.1")) {
    return false;
  }
  return siteUrl.startsWith("https://") || Boolean(process.env.VERCEL);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

export function isLocalAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      (process.env.ADMIN_PASSWORD_HASH ||
        (process.env.NODE_ENV !== "production" && process.env.ADMIN_PASSWORD))
  );
}

export async function verifyEnvAdminCredentials(
  email: string,
  password: string
): Promise<SessionUser | null> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredEmail || email.trim().toLowerCase() !== configuredEmail) return null;

  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const configuredPlain =
    process.env.NODE_ENV !== "production" ? process.env.ADMIN_PASSWORD?.trim() : undefined;

  if (configuredHash) {
    const ok = await bcrypt.compare(password, configuredHash);
    if (!ok) return null;
  } else if (configuredPlain) {
    const a = Buffer.from(password, "utf8");
    const b = Buffer.from(configuredPlain, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  } else {
    return null;
  }

  return {
    id: "env-super-admin",
    email: configuredEmail,
    name: "ARMKANGHORA Admin",
    roles: ["super_admin", "admin", "astrologer"],
    provider: "env_admin",
  };
}
