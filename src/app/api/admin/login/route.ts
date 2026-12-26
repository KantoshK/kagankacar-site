import { NextRequest, NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  createSessionToken,
  getClientIpKey,
  getSessionCookieOptions,
  isAdminConfigured,
  isJsonContentType,
  NO_STORE_HEADERS,
  recordFailedLogin,
  verifyAdminPassword,
  verifySameOrigin,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
const MAX_LOGIN_BODY_BYTES = 4096;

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
  try {
    const body = JSON.parse(rawText) as { password?: unknown };
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!verifyAdminPassword(password)) {
    recordFailedLogin(clientKey);
    return NextResponse.json(
      { error: "Invalid password." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  clearFailedLogins(clientKey);
  const token = createSessionToken();
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  res.cookies.set({ ...getSessionCookieOptions(), value: token });
  return res;
}
