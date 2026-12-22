import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/adminAuth";
import { getStorageMode } from "@/lib/contentStorage";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isAdminConfigured();
  const authenticated = configured ? await isAdminAuthenticated() : false;
  return NextResponse.json({
    configured,
    authenticated,
    storage: getStorageMode(),
  });
}
