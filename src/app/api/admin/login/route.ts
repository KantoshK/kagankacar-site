import { NextRequest, NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  createSessionToken,
  getSessionCookieOptions,
  isAdminConfigured,
  recordFailedLogin,
  verifyAdminPassword,
  verifySameOrigin,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured on the server." },
      { status: 503 }
    );
  }

  const forwarded = req.headers.get("x-forwarded-for");
  const clientKey = forwarded?.split(",")[0]?.trim() || "local";

  const limit = checkLoginRateLimit(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let password = "";
  try {
    const body = (await req.json()) as { password?: unknown };
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!verifyAdminPassword(password)) {
    recordFailedLogin(clientKey);
    return NextResponse.json({ error: "Invalid password." }, { status: 401 });
  }

  clearFailedLogins(clientKey);
  const token = createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...getSessionCookieOptions(), value: token });
  return res;
}
