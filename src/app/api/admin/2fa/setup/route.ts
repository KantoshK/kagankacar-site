import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import {
  checkApiRateLimit,
  encryptPendingTotpSecret,
  getClientIpKey,
  getTwoFactorSetupCookieOptions,
  isAdminAuthenticated,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/adminAuth";
import { buildOtpAuthUri, formatSecretForDisplay, generateTotpSecret } from "@/lib/totp";

export const dynamic = "force-dynamic";

const ISSUER = "KaganKacar Admin";
const ACCOUNT = "admin";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE_HEADERS });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const limit = checkApiRateLimit("admin-2fa-setup", getClientIpKey(req), 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${limit.retryAfterSec ?? 60}s.` },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  const secret = generateTotpSecret();
  const otpauthUri = buildOtpAuthUri(secret, ACCOUNT, ISSUER);
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 224,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });

  const encryptedCookie = encryptPendingTotpSecret(secret);
  const res = NextResponse.json(
    {
      secret,
      formattedSecret: formatSecretForDisplay(secret),
      qrDataUrl,
      issuer: ISSUER,
      account: ACCOUNT,
    },
    { headers: NO_STORE_HEADERS }
  );
  res.cookies.set({
    ...getTwoFactorSetupCookieOptions(),
    value: encryptedCookie,
  });
  return res;
}
