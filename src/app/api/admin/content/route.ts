import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { readSiteContent, saveSiteContent } from "@/lib/contentStorage";
import type { SiteContent } from "@/data/items";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await readSiteContent();
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load site content.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { content?: SiteContent; commitMessage?: string };
  try {
    body = (await req.json()) as { content?: SiteContent; commitMessage?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.content) {
    return NextResponse.json({ error: "Missing content payload." }, { status: 400 });
  }

  try {
    const result = await saveSiteContent(
      body.content,
      typeof body.commitMessage === "string" && body.commitMessage.trim()
        ? body.commitMessage.trim()
        : "Update site content via admin panel"
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save site content.";
    const status = message.includes("GitHub") || message.includes("GITHUB_TOKEN") ? 500 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
