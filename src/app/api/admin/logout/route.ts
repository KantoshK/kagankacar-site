import { NextRequest, NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  getTwoFactorChallengeCookieOptions,
  getTwoFactorSetupCookieOptions,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  res.cookies.set({
    ...getSessionCookieOptions(),
    value: "",
    maxAge: 0,
  });
  res.cookies.set({
    ...getTwoFactorChallengeCookieOptions(),
    value: "",
    maxAge: 0,
  });
  res.cookies.set({
    ...getTwoFactorSetupCookieOptions(),
    value: "",
    maxAge: 0,
  });
  return res;
}
