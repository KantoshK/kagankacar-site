import { NextRequest, NextResponse } from "next/server";
import {
  isAdminAuthenticated,
  isJsonContentType,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/adminAuth";
import {
  readSiteContent,
  saveSiteContent,
  StorageError,
  ValidationError,
} from "@/lib/contentStorage";
import type { SiteContent } from "@/data/items";

export const dynamic = "force-dynamic";
const MAX_PAYLOAD_BYTES = 512 * 1024;

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE_HEADERS });
  }

  try {
    const result = await readSiteContent();
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const status = err instanceof StorageError ? err.status : 500;
    const message =
      err instanceof StorageError ? err.message : "Failed to load site content.";
    return NextResponse.json({ error: message }, { status, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(req: NextRequest) {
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

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json(
      { error: "Failed to read request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_PAYLOAD_BYTES) {
    return NextResponse.json(
      { error: "Payload too large." },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  let body: { content?: SiteContent; sha?: string };
  try {
    body = JSON.parse(rawText) as { content?: SiteContent; sha?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!body.content) {
    return NextResponse.json(
      { error: "Missing content payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await saveSiteContent(
      body.content,
      typeof body.sha === "string" ? body.sha : undefined
    );
    return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    if (err instanceof ValidationError) {
      return NextResponse.json(
        { error: err.message },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (err instanceof StorageError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.status, headers: NO_STORE_HEADERS }
      );
    }
    console.error("[api/admin/content] Unexpected save error:", err);
    return NextResponse.json(
      { error: "Failed to save site content." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
