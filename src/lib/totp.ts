import "server-only";
import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BASE32_LOOKUP = new Map<string, number>(
  BASE32_ALPHABET.split("").map((ch, idx) => [ch, idx])
);

export const TOTP_DIGITS = 6;
export const TOTP_PERIOD_SECONDS = 30;
const MIN_SECRET_BYTES = 16; // 128-bit minimum per RFC 4226

// Bounded in-memory replay protection for recently used admin TOTP steps (best-effort per instance)
const usedTotpSteps = new Map<number, number>(); // step -> expiresAtMs
const MAX_REPLAY_ENTRIES = 64;

export function encodeBase32(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function decodeBase32(input: string): Buffer | null {
  const cleaned = input.replace(/[\s-]+/g, "").replace(/=+$/, "").toUpperCase();
  if (!cleaned) return null;

  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_LOOKUP.get(ch);
    if (idx === undefined) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  if (out.length < MIN_SECRET_BYTES) return null;
  return Buffer.from(out);
}

export function generateTotpSecret(): string {
  // 20 bytes = 160 bits (32 Base32 chars), standard Google Authenticator key length
  return encodeBase32(crypto.randomBytes(20));
}

export function formatSecretForDisplay(secretBase32: string): string {
  const cleaned = secretBase32.replace(/[\s-]+/g, "").toUpperCase();
  return cleaned.match(/.{1,4}/g)?.join(" ") ?? cleaned;
}

export function computeTotpCode(secretBytes: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", secretBytes).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = 10 ** TOTP_DIGITS;
  return String(binary % mod).padStart(TOTP_DIGITS, "0");
}

export function verifyTotpCode(
  secretBase32: string,
  candidateCode: string,
  options?: { window?: number; nowMs?: number }
): { valid: boolean; step?: number } {
  const normalizedCode = candidateCode.replace(/[\s-]+/g, "");
  if (!/^\d{6}$/.test(normalizedCode)) {
    return { valid: false };
  }

  const secretBytes = decodeBase32(secretBase32);
  if (!secretBytes) {
    return { valid: false };
  }

  const window = options?.window ?? 1;
  const nowMs = options?.nowMs ?? Date.now();
  const currentStep = Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
  const candidateBuf = Buffer.from(normalizedCode, "utf8");

  let matchedStep: number | undefined;
  for (let delta = -window; delta <= window; delta += 1) {
    const step = currentStep + delta;
    if (step < 0) continue;
    const expectedBuf = Buffer.from(computeTotpCode(secretBytes, step), "utf8");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      matchedStep = step;
    }
  }

  if (matchedStep === undefined) {
    return { valid: false };
  }
  return { valid: true, step: matchedStep };
}

export function consumeAdminTotpStep(step: number, nowMs = Date.now()): boolean {
  for (const [k, exp] of usedTotpSteps.entries()) {
    if (nowMs > exp) usedTotpSteps.delete(k);
  }
  if (usedTotpSteps.has(step)) {
    return false;
  }
  while (usedTotpSteps.size >= MAX_REPLAY_ENTRIES) {
    const oldest = usedTotpSteps.keys().next().value;
    if (oldest === undefined) break;
    usedTotpSteps.delete(oldest);
  }
  // Keep used step for 3 periods (90s) so it cannot be replayed inside the ±1 window
  usedTotpSteps.set(step, nowMs + TOTP_PERIOD_SECONDS * 3 * 1000);
  return true;
}

export function buildOtpAuthUri(
  secretBase32: string,
  accountLabel = "admin",
  issuer = "KaganKacar Admin"
): string {
  const cleanSecret = secretBase32.replace(/[\s-]+/g, "").toUpperCase();
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountLabel)}`;
  const params = new URLSearchParams({
    secret: cleanSecret,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
