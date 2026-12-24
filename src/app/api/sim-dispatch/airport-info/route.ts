import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const AWC_USER_AGENT = "SimDispatch-Briefing/1.0 (+https://kagankacar.vercel.app)";

interface AwcStationRaw {
  icaoId?: string;
  iataId?: string;
  name?: string;
  site?: string;
  state?: string;
  country?: string;
  lat?: number;
  lon?: number;
  elev?: number;
}

function sanitizeAirportCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4}$/.test(cleaned) ? cleaned : null;
}

export async function GET(req: NextRequest) {
  try {
    const icao = sanitizeAirportCode(req.nextUrl.searchParams.get("icao"));
    if (!icao) {
      return NextResponse.json(
        { error: "Please enter a valid 4-character ICAO code." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://aviationweather.gov/api/data/stationinfo?ids=${encodeURIComponent(icao)}&format=json`,
      {
        headers: { "User-Agent": AWC_USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      }
    );

    if (!response.ok || response.status === 204) {
      return NextResponse.json(
        { error: `Station coordinates not found for ${icao}.` },
        { status: 404 }
      );
    }

    const data: AwcStationRaw[] = await response.json();
    const st = Array.isArray(data) ? data.find((x) => x.icaoId?.toUpperCase() === icao) : undefined;
    if (!st || typeof st.lat !== "number" || typeof st.lon !== "number") {
      return NextResponse.json(
        { error: `Valid coordinates not found for ${icao}.` },
        { status: 404 }
      );
    }

    const elevFt = typeof st.elev === "number" ? Math.round(st.elev * 3.28084) : 0;

    return NextResponse.json({
      icao,
      iata: (st.iataId || "").toUpperCase(),
      name: st.site || st.name || `${icao} Airport`,
      city: st.state || st.site || icao,
      country: st.country || "",
      lat: st.lat,
      lon: st.lon,
      elevationFt: elevFt,
      runways: [],
      source: "live",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch airport info";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
