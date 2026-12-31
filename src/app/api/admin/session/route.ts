import { NextResponse } from "next/server";
import {
  hasDedicatedSessionSecret,
  isAdminAuthenticated,
  isAdminConfigured,
  isTotpConfigured,
  NO_STORE_HEADERS,
} from "@/lib/adminAuth";
import { getStorageMode } from "@/lib/contentStorage";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isAdminConfigured();
  const authenticated = configured ? await isAdminAuthenticated() : false;

  // Do not disclose internal storage or 2FA configuration to unauthenticated callers
  if (!authenticated) {
    return NextResponse.json(
      { configured, authenticated: false },
      { headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      configured,
      authenticated: true,
      storage: getStorageMode(),
      hasSessionSecret: hasDedicatedSessionSecret(),
      twoFactorEnabled: isTotpConfigured(),
    },
    { headers: NO_STORE_HEADERS }
  );
}
