import { NextRequest, NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  createSessionToken,
  createTwoFactorChallengeToken,
  getClientIpKey,
  getSessionCookieOptions,
  getTotpConfigStatus,
  getTwoFactorChallengeCookieName,
  getTwoFactorChallengeCookieOptions,
  isAdminConfigured,
  isJsonContentType,
  NO_STORE_HEADERS,
  recordFailedLogin,
  verifyAdminPassword,
  verifyAdminTotpCode,
  verifySameOrigin,
  verifyTwoFactorChallengeToken,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
const MAX_LOGIN_BODY_BYTES = 4096;

function clearChallengeCookie(res: NextResponse) {
  res.cookies.set({
    ...getTwoFactorChallengeCookieOptions(),
    value: "",
    maxAge: 0,
  });
}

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

  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin login is not configured on the server." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const totpStatus = getTotpConfigStatus();
  if (totpStatus === "invalid") {
    return NextResponse.json(
      { error: "Server 2FA configuration is invalid. Check ADMIN_TOTP_SECRET." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const clientKey = getClientIpKey(req);
  const limit = checkLoginRateLimit(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${limit.retryAfterSec}s.` },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(limit.retryAfterSec ?? 60),
        },
      }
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

  if (Buffer.byteLength(rawText, "utf8") > MAX_LOGIN_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload too large." },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  let password = "";
  let code = "";
  let cancelChallenge = false;
  try {
    const body = JSON.parse(rawText) as {
      password?: unknown;
      code?: unknown;
      cancelChallenge?: unknown;
    };
    password = typeof body.password === "string" ? body.password : "";
    code = typeof body.code === "string" ? body.code.trim() : "";
    cancelChallenge = body.cancelChallenge === true;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  // Allow cleanly canceling a pending 2FA challenge when returning to password step
  if (cancelChallenge) {
    const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    clearChallengeCookie(res);
    return res;
  }

  // Step 2: Verify TOTP code against the signed HttpOnly 2FA challenge cookie
  if (totpStatus === "enabled" && !password && code) {
    const challengeToken = req.cookies.get(getTwoFactorChallengeCookieName())?.value;
    if (!verifyTwoFactorChallengeToken(challengeToken)) {
      const res = NextResponse.json(
        {
          error: "Verification session expired. Please enter your password again.",
          expiredChallenge: true,
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
      clearChallengeCookie(res);
      return res;
    }

    if (!verifyAdminTotpCode(code)) {
      recordFailedLogin(clientKey);
      return NextResponse.json(
        { error: "Invalid 6-digit verification code." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    clearFailedLogins(clientKey);
    const token = createSessionToken();
    const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    clearChallengeCookie(res);
    res.cookies.set({ ...getSessionCookieOptions(), value: token });
    return res;
  }

  // Step 1: Verify password
  if (!verifyAdminPassword(password)) {
    recordFailedLogin(clientKey);
    return NextResponse.json(
      { error: "Invalid password." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  // If 2FA is enabled, require a valid TOTP code before issuing an admin session cookie
  if (totpStatus === "enabled") {
    if (code) {
      if (!verifyAdminTotpCode(code)) {
        recordFailedLogin(clientKey);
        return NextResponse.json(
          { error: "Invalid 6-digit verification code." },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      clearFailedLogins(clientKey);
      const token = createSessionToken();
      const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
      clearChallengeCookie(res);
      res.cookies.set({ ...getSessionCookieOptions(), value: token });
      return res;
    }

    // Password accepted; issue short-lived HttpOnly 2FA challenge cookie for Step 2
    const challengeToken = createTwoFactorChallengeToken();
    const res = NextResponse.json(
      { requiresTwoFactor: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
    res.cookies.set({ ...getTwoFactorChallengeCookieOptions(), value: challengeToken });
    return res;
  }

  // 2FA disabled: issue session cookie directly
  clearFailedLogins(clientKey);
  const token = createSessionToken();
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  clearChallengeCookie(res);
  res.cookies.set({ ...getSessionCookieOptions(), value: token });
  return res;
}
