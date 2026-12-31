import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { consumeAdminTotpStep, decodeBase32, verifyTotpCode } from "@/lib/totp";

export function getAdminCookieName(): string {
  return process.env.NODE_ENV === "production"
    ? "__Host-kagan_admin_session"
    : "kagan_admin_session";
}

export function getTwoFactorChallengeCookieName(): string {
  return process.env.NODE_ENV === "production"
    ? "__Host-kagan_admin_2fa"
    : "kagan_admin_2fa";
}

export function getTwoFactorSetupCookieName(): string {
  return process.env.NODE_ENV === "production"
    ? "__Host-kagan_admin_2fa_setup"
    : "kagan_admin_2fa_setup";
}

export const ADMIN_COOKIE_NAME = getAdminCookieName();
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const CHALLENGE_TTL_SECONDS = 60 * 5; // 5 minutes
const SETUP_TTL_SECONDS = 60 * 10; // 10 minutes
const TOKEN_VERSION = "v2";
const CHALLENGE_VERSION = "2fa1";

// Bounded in-memory rate limiter for login attempts (per-IP + global cap)
const MAX_TRACKED_KEYS = 1000;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS_PER_IP = 10;
const MAX_ATTEMPTS_GLOBAL = 30;
const WINDOW_MS = 15 * 60 * 1000;
const GLOBAL_BUCKET_KEY = "__global__";

// Bounded in-memory rate limiter for public API routes
const apiRateBuckets = new Map<string, { count: number; resetAt: number }>();

function pruneMap(
  map: Map<string, { count: number; resetAt: number }>,
  now: number,
  maxSize: number
) {
  for (const [k, v] of map.entries()) {
    if (now > v.resetAt) map.delete(k);
  }
  while (map.size >= maxSize) {
    const oldestKey = map.keys().next().value;
    if (!oldestKey) break;
    map.delete(oldestKey);
  }
}

function normalizeRateKey(raw: string): string {
  return raw.trim().slice(0, 64) || "unknown";
}

export function getClientIpKey(req: Request): string {
  // Prefer platform-verified IP header on Vercel, then x-real-ip, then rightmost XFF entry
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return normalizeRateKey(first);
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp?.trim()) return normalizeRateKey(realIp);

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return normalizeRateKey(rightmost);
  }
  return "unknown";
}

export function checkApiRateLimit(
  namespace: string,
  ipKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const key = `${namespace}:${normalizeRateKey(ipKey)}`;
  const entry = apiRateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    pruneMap(apiRateBuckets, now, MAX_TRACKED_KEYS);
    apiRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (entry.count >= maxRequests) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  entry.count += 1;
  return { allowed: true };
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const globalEntry = loginAttempts.get(GLOBAL_BUCKET_KEY);
  if (globalEntry && now <= globalEntry.resetAt && globalEntry.count >= MAX_ATTEMPTS_GLOBAL) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((globalEntry.resetAt - now) / 1000)),
    };
  }

  const safeKey = normalizeRateKey(key);
  if (safeKey === "unknown") {
    return { allowed: true };
  }

  const entry = loginAttempts.get(safeKey);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS_PER_IP) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

export function recordFailedLogin(key: string): void {
  const now = Date.now();
  pruneMap(loginAttempts, now, MAX_TRACKED_KEYS);

  const globalEntry = loginAttempts.get(GLOBAL_BUCKET_KEY);
  if (!globalEntry || now > globalEntry.resetAt) {
    loginAttempts.set(GLOBAL_BUCKET_KEY, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    globalEntry.count += 1;
  }

  const safeKey = normalizeRateKey(key);
  if (safeKey === "unknown") return;

  const entry = loginAttempts.get(safeKey);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(safeKey, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogins(key: string): void {
  const safeKey = normalizeRateKey(key);
  if (safeKey !== "unknown") {
    loginAttempts.delete(safeKey);
  }
}

export function hasDedicatedSessionSecret(): boolean {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || "";
  return secret.length >= 16;
}

export function isAdminConfigured(): boolean {
  const pwd = process.env.ADMIN_PASSWORD?.trim() || "";
  return pwd.length >= 6;
}

// Cache scrypt-derived fallback key in memory per password so requests stay fast
// while preventing fast offline SHA-256 cracking if a cookie is ever leaked.
let cachedFallback: { passwordHash: string; key: Buffer } | null = null;

function getSigningKey(): Buffer {
  const dedicatedSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (dedicatedSecret && dedicatedSecret.length >= 16) {
    return crypto
      .createHash("sha256")
      .update(`kagan-admin-session-${TOKEN_VERSION}:${dedicatedSecret}`)
      .digest();
  }

  const pwd = process.env.ADMIN_PASSWORD || "";
  const pwdDigest = crypto.createHash("sha256").update(pwd).digest("hex");
  if (cachedFallback && cachedFallback.passwordHash === pwdDigest) {
    return cachedFallback.key;
  }
  const derived = crypto.scryptSync(pwd, "kagan-admin-session-v2-fallback-salt", 32, {
    N: 16384,
    r: 8,
    p: 1,
  });
  cachedFallback = { passwordHash: pwdDigest, key: derived };
  return derived;
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !candidate || candidate.length > 256) return false;
  const expectedHash = crypto.createHash("sha256").update(expected).digest();
  const candidateHash = crypto.createHash("sha256").update(candidate).digest();
  return crypto.timingSafeEqual(expectedHash, candidateHash);
}

export function createSessionToken(): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${TOKEN_VERSION}.${iat}.${exp}.${nonce}`;
  const sig = crypto.createHmac("sha256", getSigningKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !isAdminConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 5) return false;

  const [ver, iatStr, expStr, nonce, sig] = parts;
  if (ver !== TOKEN_VERSION) return false;
  if (!/^\d+$/.test(iatStr) || !/^\d+$/.test(expStr) || !/^[a-f0-9]{32}$/.test(nonce) || !sig) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  const iat = Number(iatStr);
  const exp = Number(expStr);
  if (
    !Number.isSafeInteger(iat) ||
    !Number.isSafeInteger(exp) ||
    exp < now ||
    iat > now + 60 ||
    exp > iat + SESSION_TTL_SECONDS + 60
  ) {
    return false;
  }

  const payload = `${ver}.${iatStr}.${expStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(getAdminCookieName())?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  return {
    name: getAdminCookieName(),
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export type TotpConfigStatus = "enabled" | "disabled" | "invalid";

export function getTotpConfigStatus(): TotpConfigStatus {
  const raw = process.env.ADMIN_TOTP_SECRET?.trim() || "";
  if (!raw) return "disabled";
  return decodeBase32(raw) ? "enabled" : "invalid";
}

export function isTotpConfigured(): boolean {
  return getTotpConfigStatus() === "enabled";
}

export function verifyAdminTotpCode(code: string): boolean {
  const secret = process.env.ADMIN_TOTP_SECRET?.trim() || "";
  if (!secret || !code || code.length > 16) return false;
  const result = verifyTotpCode(secret, code, { window: 1 });
  if (!result.valid || result.step === undefined) return false;
  return consumeAdminTotpStep(result.step);
}

function getChallengeSigningKey(): Buffer {
  return crypto
    .createHmac("sha256", getSigningKey())
    .update("kagan-admin-2fa-challenge-v1")
    .digest();
}

function getSetupEncryptionKey(): Buffer {
  return crypto
    .createHmac("sha256", getSigningKey())
    .update("kagan-admin-2fa-setup-aes256gcm-v1")
    .digest();
}

export function createTwoFactorChallengeToken(): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + CHALLENGE_TTL_SECONDS;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${CHALLENGE_VERSION}.${iat}.${exp}.${nonce}`;
  const sig = crypto
    .createHmac("sha256", getChallengeSigningKey())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyTwoFactorChallengeToken(token: string | undefined): boolean {
  if (!token || !isAdminConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 5) return false;

  const [ver, iatStr, expStr, nonce, sig] = parts;
  if (ver !== CHALLENGE_VERSION) return false;
  if (!/^\d+$/.test(iatStr) || !/^\d+$/.test(expStr) || !/^[a-f0-9]{32}$/.test(nonce) || !sig) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  const iat = Number(iatStr);
  const exp = Number(expStr);
  if (
    !Number.isSafeInteger(iat) ||
    !Number.isSafeInteger(exp) ||
    exp < now ||
    iat > now + 60 ||
    exp > iat + CHALLENGE_TTL_SECONDS + 60
  ) {
    return false;
  }

  const payload = `${ver}.${iatStr}.${expStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac("sha256", getChallengeSigningKey())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function getTwoFactorChallengeCookieOptions() {
  return {
    name: getTwoFactorChallengeCookieName(),
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CHALLENGE_TTL_SECONDS,
  };
}

export function getTwoFactorSetupCookieOptions() {
  return {
    name: getTwoFactorSetupCookieName(),
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SETUP_TTL_SECONDS,
  };
}

export function encryptPendingTotpSecret(secretBase32: string): string {
  const key = getSetupEncryptionKey();
  const iv = crypto.randomBytes(12);
  const exp = Math.floor(Date.now() / 1000) + SETUP_TTL_SECONDS;
  const plaintext = JSON.stringify({ secret: secretBase32, exp });
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptPendingTotpSecret(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const ciphertext = Buffer.from(parts[2], "base64url");
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) return null;

    const decipher = crypto.createDecipheriv("aes-256-gcm", getSetupEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
      "utf8"
    );
    const parsed = JSON.parse(decrypted) as { secret?: unknown; exp?: unknown };
    if (typeof parsed.secret !== "string" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!decodeBase32(parsed.secret)) return null;
    return parsed.secret;
  } catch {
    return null;
  }
}

export function isJsonContentType(req: Request): boolean {
  const contentType = req.headers.get("content-type") || "";
  return contentType.toLowerCase().split(";")[0]?.trim() === "application/json";
}

/**
 * Fail-closed same-origin check for state-changing POST/PUT routes.
 * - Rejects cross-site Sec-Fetch-Site headers immediately.
 * - Requires Origin (or Referer fallback) to match the canonical host & protocol.
 */
export function verifySameOrigin(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const hostHeader = req.headers.get("host")?.split(",")[0]?.trim();
  if (!hostHeader) return false;

  const isLocalHost =
    hostHeader.startsWith("localhost:") ||
    hostHeader === "localhost" ||
    hostHeader.startsWith("127.0.0.1");

  const expectedProtocol =
    process.env.NODE_ENV === "production" && !isLocalHost ? "https:" : null;

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.host !== hostHeader) return false;
      if (expectedProtocol && parsed.protocol !== expectedProtocol) return false;
      return true;
    } catch {
      return false;
    }
  }

  // Fallback when Origin is omitted: verify Referer or explicit same-origin fetch metadata
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const parsed = new URL(referer);
      if (parsed.host !== hostHeader) return false;
      if (expectedProtocol && parsed.protocol !== expectedProtocol) return false;
      return true;
    } catch {
      return false;
    }
  }

  return fetchSite === "same-origin";
}

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private",
} as const;
