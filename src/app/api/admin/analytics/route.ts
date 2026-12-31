import "server-only";
import { NextRequest, NextResponse } from "next/server";
import {
  checkApiRateLimit,
  getClientIpKey,
  isAdminAuthenticated,
  NO_STORE_HEADERS,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

type RangeKey = "today" | "7d" | "30d";

interface DimensionRow {
  key: string;
  visitors: number;
  pageviews: number;
}

interface DayRow {
  date: string;
  visitors: number;
  pageviews: number;
}

const VERCEL_AGGREGATE_URL = "https://api.vercel.com/v1/query/web-analytics/visits/aggregate";

function formatUtcYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateRange(range: RangeKey): { since: string; until: string } {
  const now = new Date();
  const until = formatUtcYmd(now);
  const start = new Date(now);
  if (range === "7d") {
    start.setUTCDate(start.getUTCDate() - 6);
  } else if (range === "30d") {
    start.setUTCDate(start.getUTCDate() - 29);
  }
  return { since: formatUtcYmd(start), until };
}

function safeInt(val: unknown): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

async function queryVercelAggregate(
  token: string,
  projectId: string,
  teamId: string | undefined,
  since: string,
  until: string,
  by: string,
  limit = 10
): Promise<{ ok: boolean; status: number; rows: Record<string, unknown>[] }> {
  const params = new URLSearchParams({
    projectId,
    since,
    until,
    by,
    limit: String(limit),
  });
  if (teamId) {
    params.set("teamId", teamId);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(`${VERCEL_AGGREGATE_URL}?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!res.ok) {
      return { ok: false, status: res.status, rows: [] };
    }

    const payload = (await res.json().catch(() => null)) as {
      data?: unknown;
    } | null;

    const rows = Array.isArray(payload?.data)
      ? (payload.data.filter(
          (item): item is Record<string, unknown> => Boolean(item && typeof item === "object")
        ))
      : [];

    return { ok: true, status: res.status, rows };
  } catch {
    return { ok: false, status: 502, rows: [] };
  } finally {
    clearTimeout(timeout);
  }
}

function mapDimensionRows(rows: Record<string, unknown>[], field: string): DimensionRow[] {
  return rows
    .map((r) => {
      const rawKey = r[field] ?? r.key ?? "";
      const key = typeof rawKey === "string" ? rawKey.trim() : "";
      return {
        key: key || "—",
        visitors: safeInt(r.visitors),
        pageviews: safeInt(r.pageviews),
      };
    })
    .filter((r) => r.visitors > 0 || r.pageviews > 0)
    .sort((a, b) => b.visitors - a.visitors || b.pageviews - a.pageviews);
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const ipKey = getClientIpKey(req);
  const rate = checkApiRateLimit("admin-analytics", ipKey, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rate.retryAfterSec ?? 20),
        },
      }
    );
  }

  const token = process.env.VERCEL_API_TOKEN?.trim();
  const projectId = process.env.VERCEL_PROJECT_ID?.trim();
  const teamId = process.env.VERCEL_TEAM_ID?.trim() || undefined;

  if (!token || !projectId) {
    return NextResponse.json(
      {
        configured: false,
        missingToken: !token,
        missingProjectId: !projectId,
      },
      { headers: NO_STORE_HEADERS }
    );
  }

  const rawRange = req.nextUrl.searchParams.get("range");
  const range: RangeKey =
    rawRange === "7d" || rawRange === "30d" ? rawRange : "today";
  const { since, until } = getDateRange(range);

  const [dayRes, countryRes, deviceRes, browserRes, pathRes, referrerRes] =
    await Promise.all([
      queryVercelAggregate(token, projectId, teamId, since, until, "day", 31),
      queryVercelAggregate(token, projectId, teamId, since, until, "country", 10),
      queryVercelAggregate(token, projectId, teamId, since, until, "deviceType", 6),
      queryVercelAggregate(token, projectId, teamId, since, until, "browserName", 8),
      queryVercelAggregate(token, projectId, teamId, since, until, "requestPath", 10),
      queryVercelAggregate(token, projectId, teamId, since, until, "referrerHostname", 8),
    ]);

  if (!dayRes.ok && !countryRes.ok && !pathRes.ok) {
    const status = dayRes.status || countryRes.status || 502;
    const clientMsg =
      status === 401 || status === 403
        ? "Vercel API token is invalid or lacks permission for this project."
        : status === 404
          ? "Vercel project was not found or Web Analytics API is unavailable for the given Project ID / Team ID."
          : "Could not load analytics from Vercel right now.";
    return NextResponse.json(
      { configured: true, error: clientMsg },
      { status: status === 401 || status === 403 || status === 404 ? 400 : 502, headers: NO_STORE_HEADERS }
    );
  }

  const days: DayRow[] = dayRes.rows
    .map((r) => {
      const ts = typeof r.timestamp === "string" ? r.timestamp : "";
      const date = ts.length >= 10 ? ts.slice(0, 10) : "";
      return {
        date,
        visitors: safeInt(r.visitors),
        pageviews: safeInt(r.pageviews),
      };
    })
    .filter((d) => Boolean(d.date))
    .sort((a, b) => b.date.localeCompare(a.date));

  const countries = mapDimensionRows(countryRes.rows, "country");
  const devices = mapDimensionRows(deviceRes.rows, "deviceType");
  const browsers = mapDimensionRows(browserRes.rows, "browserName");
  const pages = mapDimensionRows(pathRes.rows, "requestPath");
  const referrers = mapDimensionRows(referrerRes.rows, "referrerHostname").filter(
    (r) => r.key !== "—" && r.key.toLowerCase() !== "direct"
  );

  const totalPageviews = days.reduce((sum, d) => sum + d.pageviews, 0);
  const totalVisitors =
    range === "today"
      ? days.reduce((sum, d) => sum + d.visitors, 0)
      : countries.length > 0
        ? countries.reduce((sum, c) => sum + c.visitors, 0)
        : days.reduce((sum, d) => sum + d.visitors, 0);

  return NextResponse.json(
    {
      configured: true,
      range,
      since,
      until,
      fetchedAt: new Date().toISOString(),
      totals: {
        visitors: totalVisitors,
        pageviews: totalPageviews,
      },
      days,
      countries,
      devices,
      browsers,
      pages,
      referrers,
    },
    { headers: NO_STORE_HEADERS }
  );
}
