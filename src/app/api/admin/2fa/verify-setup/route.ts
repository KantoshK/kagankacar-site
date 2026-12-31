import { NextRequest, NextResponse } from "next/server";
import {
  checkApiRateLimit,
  decryptPendingTotpSecret,
  getClientIpKey,
  getTwoFactorSetupCookieName,
  getTwoFactorSetupCookieOptions,
  isAdminAuthenticated,
  isJsonContentType,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/adminAuth";
import { verifyTotpCode } from "@/lib/totp";

export const dynamic = "force-dynamic";
const MAX_BODY_BYTES = 1024;

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE_HEADERS });
  }

  if (!isJsonContentType(req)) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415, headers: NO_STORE_HEADERS }
    );
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const limit = checkApiRateLimit("admin-2fa-verify", getClientIpKey(req), 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${limit.retryAfterSec ?? 60}s.` },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload too large." },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  let code = "";
  try {
    const body = JSON.parse(rawText) as { code?: unknown };
    code = typeof body.code === "string" ? body.code.trim() : "";
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const setupCookie = req.cookies.get(getTwoFactorSetupCookieName())?.value;
  const pendingSecret = decryptPendingTotpSecret(setupCookie);
  if (!pendingSecret) {
    const res = NextResponse.json(
      { error: "Setup session expired. Generate a new QR code and try again.", expired: true },
      { status: 400, headers: NO_STORE_HEADERS }
    );
    res.cookies.set({
      ...getTwoFactorSetupCookieOptions(),
      value: "",
      maxAge: 0,
    });
    return res;
  }

  const result = verifyTotpCode(pendingSecret, code, { window: 1 });
  if (!result.valid) {
    return NextResponse.json(
      { valid: false, error: "Code does not match. Check Google Authenticator and try again." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const res = NextResponse.json({ valid: true }, { headers: NO_STORE_HEADERS });
  res.cookies.set({
    ...getTwoFactorSetupCookieOptions(),
    value: "",
    maxAge: 0,
  });
  return res;
}
