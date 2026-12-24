import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const AWC_USER_AGENT = "SimDispatch-Briefing/1.0 (+https://kagankacar.vercel.app)";

interface AwcMetarRaw {
  icaoId?: string;
  rawOb?: string;
  fltCat?: string;
  wdir?: number | string | null;
  wspd?: number | null;
  wgst?: number | null;
  visib?: string | number | null;
  clouds?: Array<{ cover?: string; base?: number | null }>;
  temp?: number | null;
  dewp?: number | null;
  altim?: number | null;
  wxString?: string | null;
  reportTime?: string | null;
}

interface AwcTafRaw {
  icaoId?: string;
  rawTAF?: string;
}

type Lang = "en" | "tr" | "de";

function parseLang(raw: string | null): Lang {
  if (raw === "tr" || raw === "de") return raw;
  return "en";
}

function sanitizeAirportCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4}$/.test(cleaned) ? cleaned : null;
}

function normalizeFlightCategory(cat?: string): "VFR" | "MVFR" | "IFR" | "LIFR" | "UNKNOWN" {
  const upper = (cat || "").toUpperCase();
  if (upper === "VFR" || upper === "MVFR" || upper === "IFR" || upper === "LIFR") {
    return upper;
  }
  return "UNKNOWN";
}

function parseCeilingFt(clouds?: Array<{ cover?: string; base?: number | null }>): number | null {
  if (!Array.isArray(clouds) || clouds.length === 0) return null;
  let lowest: number | null = null;
  for (const c of clouds) {
    const cover = (c.cover || "").toUpperCase();
    if ((cover === "BKN" || cover === "OVC" || cover === "VV") && typeof c.base === "number") {
      if (lowest === null || c.base < lowest) lowest = c.base;
    }
  }
  return lowest;
}

function formatCloudsSummary(
  clouds: Array<{ cover?: string; base?: number | null }> | undefined,
  lang: Lang
): string {
  if (!Array.isArray(clouds) || clouds.length === 0) {
    if (lang === "tr") return "Açık (CAVOK/SKC)";
    if (lang === "de") return "Klar (CAVOK/SKC)";
    return "Clear (CAVOK/SKC)";
  }
  return clouds
    .map((c) => {
      if (!c.cover) return "";
      if (typeof c.base === "number") return `${c.cover} ${c.base} ft`;
      return c.cover;
    })
    .filter(Boolean)
    .join(", ");
}

function convertVisibilityToMeters(visib: string | number | null | undefined): number | null {
  if (visib === null || visib === undefined) return null;
  const str = String(visib).trim();
  if (str.endsWith("+")) {
    const val = parseFloat(str.slice(0, -1));
    if (!Number.isNaN(val)) return Math.round(val * 1609.34);
  }
  const num = parseFloat(str);
  if (Number.isNaN(num)) return null;
  return Math.round(num * 1609.34);
}

function buildDecodedSummary(metar: AwcMetarRaw, ceilingFt: number | null, lang: Lang): string {
  const parts: string[] = [];
  if (metar.wdir === "VRB") {
    parts.push(
      lang === "tr"
        ? `Değişken yönlü ${metar.wspd ?? 0} kt rüzgâr`
        : lang === "de"
          ? `Umlaufender Wind ${metar.wspd ?? 0} kt`
          : `Variable wind ${metar.wspd ?? 0} kt`
    );
  } else if (typeof metar.wdir === "number" && typeof metar.wspd === "number") {
    const dir = String(metar.wdir).padStart(3, "0");
    const gust =
      typeof metar.wgst === "number"
        ? lang === "tr"
          ? `, hamle ${metar.wgst} kt`
          : lang === "de"
            ? `, Böen ${metar.wgst} kt`
            : `, gusting ${metar.wgst} kt`
        : "";
    parts.push(
      lang === "tr"
        ? `Rüzgâr ${dir}°/${metar.wspd} kt${gust}`
        : lang === "de"
          ? `Wind ${dir}°/${metar.wspd} kt${gust}`
          : `Wind ${dir}°/${metar.wspd} kt${gust}`
    );
  }
  if (metar.visib !== undefined && metar.visib !== null) {
    const meters = convertVisibilityToMeters(metar.visib);
    if (meters !== null && meters >= 9999) {
      parts.push(lang === "tr" ? "Görüş 10 km+" : lang === "de" ? "Sicht 10 km+" : "Visibility 10 km+");
    } else if (meters !== null) {
      parts.push(
        lang === "tr"
          ? `Görüş ~${meters} m`
          : lang === "de"
            ? `Sicht ~${meters} m`
            : `Visibility ~${meters} m`
      );
    }
  }
  if (ceilingFt !== null) {
    parts.push(
      lang === "tr"
        ? `Tavan ${ceilingFt} ft`
        : lang === "de"
          ? `Untergrenze ${ceilingFt} ft`
          : `Ceiling ${ceilingFt} ft`
    );
  }
  if (typeof metar.temp === "number" && typeof metar.dewp === "number") {
    parts.push(
      lang === "tr"
        ? `Sıcaklık ${metar.temp}°C / Çiğ ${metar.dewp}°C`
        : lang === "de"
          ? `Temp ${metar.temp}°C / Taupunkt ${metar.dewp}°C`
          : `Temp ${metar.temp}°C / Dewpoint ${metar.dewp}°C`
    );
  }
  if (typeof metar.altim === "number") {
    parts.push(`QNH ${Math.round(metar.altim)} hPa`);
  }
  if (metar.wxString) {
    parts.push(
      lang === "tr"
        ? `Hadise: ${metar.wxString}`
        : lang === "de"
          ? `Wetter: ${metar.wxString}`
          : `Weather: ${metar.wxString}`
    );
  }
  if (parts.length > 0) return parts.join(" · ");
  if (lang === "tr") return "Ayrıntılı METAR verisi mevcut değil.";
  if (lang === "de") return "Keine detaillierten METAR-Daten verfügbar.";
  return "Detailed METAR data is not available.";
}

export async function GET(req: NextRequest) {
  try {
    const rawIds = req.nextUrl.searchParams.get("ids") || "";
    const lang = parseLang(req.nextUrl.searchParams.get("locale"));
    const stations = Array.from(
      new Set(
        rawIds
          .split(",")
          .map((s) => sanitizeAirportCode(s))
          .filter((s): s is string => Boolean(s))
      )
    ).slice(0, 6);

    if (stations.length === 0) {
      return NextResponse.json(
        {
          error:
            lang === "tr"
              ? "Geçerli en az bir ICAO kodu gerekli."
              : lang === "de"
                ? "Mindestens ein gültiger ICAO-Code erforderlich."
                : "At least one valid ICAO code is required.",
        },
        { status: 400 }
      );
    }

    const idsParam = stations.join(",");
    const [metarRes, tafRes] = await Promise.all([
      fetch(
        `https://aviationweather.gov/api/data/metar?ids=${encodeURIComponent(idsParam)}&format=json`,
        {
          headers: { "User-Agent": AWC_USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(9000),
          cache: "no-store",
        }
      ),
      fetch(
        `https://aviationweather.gov/api/data/taf?ids=${encodeURIComponent(idsParam)}&format=json`,
        {
          headers: { "User-Agent": AWC_USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(9000),
          cache: "no-store",
        }
      ),
    ]);

    if (!metarRes.ok && !tafRes.ok) {
      return NextResponse.json(
        {
          error:
            lang === "tr"
              ? `Aviation Weather servisinden yanıt alınamadı (HTTP ${metarRes.status}).`
              : lang === "de"
                ? `Keine Antwort vom Aviation-Weather-Dienst (HTTP ${metarRes.status}).`
                : `Aviation Weather service unavailable (HTTP ${metarRes.status}).`,
        },
        { status: 502 }
      );
    }

    const metarData: AwcMetarRaw[] =
      metarRes.ok && metarRes.status !== 204 ? await metarRes.json() : [];
    const tafData: AwcTafRaw[] =
      tafRes.ok && tafRes.status !== 204 ? await tafRes.json() : [];

    const metarMap = new Map<string, AwcMetarRaw>();
    for (const m of Array.isArray(metarData) ? metarData : []) {
      if (m.icaoId) metarMap.set(m.icaoId.toUpperCase(), m);
    }

    const tafMap = new Map<string, AwcTafRaw>();
    for (const t of Array.isArray(tafData) ? tafData : []) {
      if (t.icaoId) tafMap.set(t.icaoId.toUpperCase(), t);
    }

    const noDataClouds = lang === "tr" ? "Veri yok" : lang === "de" ? "Keine Daten" : "No data";
    const noDataSummary =
      lang === "tr"
        ? "Bu meydan için aktif canlı METAR/TAF raporu bulunamadı."
        : lang === "de"
          ? "Kein aktueller METAR/TAF-Bericht für diesen Flughafen gefunden."
          : "No active live METAR/TAF report found for this station.";
    const tafOnlySummary =
      lang === "tr" ? "Yalnızca TAF mevcut." : lang === "de" ? "Nur TAF verfügbar." : "TAF only available.";

    const results = stations.map((icao) => {
      const metar = metarMap.get(icao);
      const taf = tafMap.get(icao);
      if (!metar && !taf) {
        return {
          icao,
          available: false,
          rawMetar: null,
          rawTaf: null,
          flightCategory: "UNKNOWN",
          windDirDeg: null,
          windSpeedKts: null,
          windGustKts: null,
          visibilitySm: null,
          visibilityMeters: null,
          ceilingFt: null,
          cloudsSummary: noDataClouds,
          tempC: null,
          dewpointC: null,
          qnhHpa: null,
          wxString: null,
          obsTime: null,
          decodedSummaryTr: noDataSummary,
        };
      }

      const ceilingFt = parseCeilingFt(metar?.clouds);
      const windDirRaw = metar?.wdir;
      const windDirDeg =
        windDirRaw === "VRB" ? "VRB" : typeof windDirRaw === "number" ? windDirRaw : null;

      return {
        icao,
        available: true,
        rawMetar: metar?.rawOb ?? null,
        rawTaf: taf?.rawTAF ?? null,
        flightCategory: normalizeFlightCategory(metar?.fltCat),
        windDirDeg,
        windSpeedKts: typeof metar?.wspd === "number" ? metar.wspd : null,
        windGustKts: typeof metar?.wgst === "number" ? metar.wgst : null,
        visibilitySm:
          metar?.visib !== undefined && metar?.visib !== null ? String(metar.visib) : null,
        visibilityMeters: convertVisibilityToMeters(metar?.visib),
        ceilingFt,
        cloudsSummary: formatCloudsSummary(metar?.clouds, lang),
        tempC: typeof metar?.temp === "number" ? metar.temp : null,
        dewpointC: typeof metar?.dewp === "number" ? metar.dewp : null,
        qnhHpa: typeof metar?.altim === "number" ? Math.round(metar.altim) : null,
        wxString: metar?.wxString ?? null,
        obsTime: metar?.reportTime ?? null,
        decodedSummaryTr: metar ? buildDecodedSummary(metar, ceilingFt, lang) : tafOnlySummary,
      };
    });

    return NextResponse.json({ stations: results, fetchedAt: new Date().toISOString() });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown weather error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
