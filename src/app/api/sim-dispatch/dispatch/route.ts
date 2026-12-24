import { NextRequest, NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/adminAuth";
import type {
  AircraftProfile,
  AirportInfo,
  AirportWeather,
  AtcScriptItem,
  DispatchAIResult,
  NotamItem,
  RunwayInfo,
  WaypointItem,
} from "@/app/tools/sim-dispatch/types/aviation";

export const dynamic = "force-dynamic";

type Lang = "en" | "tr" | "de";

function parseLang(raw: unknown): Lang {
  if (raw === "tr" || raw === "de") return raw;
  return "en";
}

function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 3440.065;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function initialBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function interpolateGreatCircle(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  fraction: number
): { lat: number; lon: number } {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const p1 = toRad(lat1);
  const l1 = toRad(lon1);
  const p2 = toRad(lat2);
  const l2 = toRad(lon2);

  const cosD = Math.min(
    1,
    Math.max(-1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l2 - l1))
  );
  const d = Math.acos(cosD);
  if (d < 1e-6) return { lat: lat1, lon: lon1 };

  const sinD = Math.sin(d);
  const A = Math.sin((1 - fraction) * d) / sinD;
  const B = Math.sin(fraction * d) / sinD;
  const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
  const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
  const z = A * Math.sin(p1) + B * Math.sin(p2);

  return {
    lat: Number(toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))).toFixed(4)),
    lon: Number(toDeg(Math.atan2(y, x)).toFixed(4)),
  };
}

function selectOptimalRunway(
  airport: AirportInfo,
  weather: AirportWeather | null,
  minRunwayFt: number,
  isArrival: boolean,
  lang: Lang
): { ident: string; hasIls: boolean; reason: string } {
  const runways: RunwayInfo[] = Array.isArray(airport.runways) ? airport.runways : [];
  if (runways.length === 0) {
    const windDir = typeof weather?.windDirDeg === "number" ? weather.windDirDeg : 270;
    const num = Math.max(1, Math.min(36, Math.round(windDir / 10) || 36));
    const ident = String(num).padStart(2, "0");
    return {
      ident,
      hasIls: true,
      reason:
        lang === "tr"
          ? `Canlı rüzgâr yönüne (${String(windDir).padStart(3, "0")}°) en uyumlu pist doğrultusu olarak RWY ${ident} belirlendi.`
          : lang === "de"
            ? `RWY ${ident} entsprechend der aktuellen Windrichtung (${String(windDir).padStart(3, "0")}°) gewählt.`
            : `Selected RWY ${ident} aligned with prevailing wind direction (${String(windDir).padStart(3, "0")}°).`,
    };
  }

  const windDir = typeof weather?.windDirDeg === "number" ? weather.windDirDeg : null;
  const windSpd = typeof weather?.windSpeedKts === "number" ? weather.windSpeedKts : 0;

  let best = runways[0];
  let bestScore = -Infinity;
  let bestHeadwind = 0;
  let bestCrosswind = 0;

  for (const rwy of runways) {
    let headwind = 0;
    let crosswind = 0;
    if (windDir !== null && windSpd > 0) {
      const diffRad = ((windDir - rwy.headingDeg) * Math.PI) / 180;
      headwind = windSpd * Math.cos(diffRad);
      crosswind = Math.abs(windSpd * Math.sin(diffRad));
    }
    const meetsLength = rwy.lengthFt >= minRunwayFt ? 25 : -40;
    const ilsBonus = rwy.ils ? (isArrival ? 14 : 4) : 0;
    const lengthBonus = Math.min(10, rwy.lengthFt / 1500);
    const score = headwind * 2.2 - crosswind * 0.6 + meetsLength + ilsBonus + lengthBonus;
    if (score > bestScore) {
      bestScore = score;
      best = rwy;
      bestHeadwind = Math.round(headwind);
      bestCrosswind = Math.round(crosswind);
    }
  }

  const lenLabel = `${best.lengthFt.toLocaleString("en-US")} ft`;
  const ilsText = best.ils ? "ILS" : "RNP/RNAV";

  if (windDir !== null && windSpd >= 3) {
    const dirStr = String(windDir).padStart(3, "0");
    return {
      ident: best.ident,
      hasIls: Boolean(best.ils),
      reason:
        lang === "tr"
          ? `Canlı METAR rüzgârı (${dirStr}°/${windSpd} kt) için ${bestHeadwind >= 0 ? `${bestHeadwind} kt karşı rüzgâr` : `${Math.abs(bestHeadwind)} kt arka rüzgâr`}, ${bestCrosswind} kt yan rüzgâr ve ${lenLabel} (${ilsText}) uzunlukla en uygun pist.`
          : lang === "de"
            ? `Optimal für aktuellen Wind (${dirStr}°/${windSpd} kt): ${bestHeadwind >= 0 ? `${bestHeadwind} kt Gegenwind` : `${Math.abs(bestHeadwind)} kt Rückenwind`}, ${bestCrosswind} kt Seitenwind, ${lenLabel} (${ilsText}).`
            : `Best wind alignment for live METAR (${dirStr}°/${windSpd} kt): ${bestHeadwind >= 0 ? `${bestHeadwind} kt headwind` : `${Math.abs(bestHeadwind)} kt tailwind`}, ${bestCrosswind} kt crosswind, ${lenLabel} (${ilsText}).`,
    };
  }

  return {
    ident: best.ident,
    hasIls: Boolean(best.ils),
    reason:
      lang === "tr"
        ? `Rüzgâr sakin/değişken olduğundan ${lenLabel} uzunluk ve ${ilsText} yaklaşma/kalkış altyapısı ile RWY ${best.ident} seçildi.`
        : lang === "de"
          ? `Bei schwachem/umlaufendem Wind aufgrund von ${lenLabel} Bahnlänge und ${ilsText}-Ausstattung gewählt.`
          : `Calm or variable winds; RWY ${best.ident} selected for ${lenLabel} length and ${ilsText} capability.`,
  };
}

function chooseCruiseFlightLevel(
  gcDistNm: number,
  bearingDeg: number,
  aircraft: AircraftProfile,
  lang: Lang
): { fl: number; rationale: string; stepClimb: string } {
  const isEastbound = bearingDeg >= 0 && bearingDeg < 180;
  const maxFl = Math.floor(aircraft.serviceCeilingFt / 100);
  let targetFl = aircraft.typicalCruiseFl || 340;

  if (aircraft.category === "GA") {
    targetFl = gcDistNm < 120 ? 75 : Math.min(maxFl, 115);
  } else if (aircraft.category === "Turboprop") {
    targetFl = gcDistNm < 180 ? 180 : Math.min(maxFl, 240);
  } else {
    if (gcDistNm < 180) targetFl = Math.min(targetFl, 240);
    else if (gcDistNm < 350) targetFl = Math.min(targetFl, 300);
    else if (gcDistNm < 700) targetFl = Math.min(targetFl, 350);
    else targetFl = Math.min(maxFl - 20, Math.max(targetFl, 360));
  }

  // Enforce RVSM Eastbound (odd FL: 290,310,330,350,370,390) / Westbound (even FL: 280,300,320,340,360,380)
  let fl = Math.round(targetFl / 10) * 10;
  if (fl >= 100) {
    const tens = Math.floor(fl / 10);
    const shouldBeOdd = isEastbound;
    if ((tens % 2 === 1) !== shouldBeOdd) {
      fl = fl + 10 <= maxFl ? fl + 10 : Math.max(100, fl - 10);
    }
  }
  fl = Math.max(60, Math.min(maxFl, fl));

  const dirEn = isEastbound ? "Eastbound (odd RVSM)" : "Westbound (even RVSM)";
  const dirTr = isEastbound ? "Doğu yönlü (tek RVSM)" : "Batı yönlü (çift RVSM)";
  const dirDe = isEastbound ? "Ostkurs (ungerade RVSM)" : "Westkurs (gerade RVSM)";

  const rationale =
    lang === "tr"
      ? `${Math.round(gcDistNm)} NM mesafe, ${dirTr} yarı-dairesel kuralı ve ${aircraft.icao} tavan limiti (FL${maxFl}) doğrultusunda FL${fl} seçildi.`
      : lang === "de"
        ? `Basierend auf ${Math.round(gcDistNm)} NM Distanz, ${dirDe}-Halbkreisregel und Dienstgipfelhöhe der ${aircraft.icao} (FL${maxFl}) wurde FL${fl} gewählt.`
        : `Selected FL${fl} based on ${Math.round(gcDistNm)} NM distance, ${dirEn} semicircular rule, and ${aircraft.icao} ceiling (FL${maxFl}).`;

  const needsStep = gcDistNm > 2200 && fl + 20 <= maxFl;
  const stepClimb = needsStep
    ? lang === "tr"
      ? `Seyir ortasında yakıt hafifledikçe FL${fl + 20} basamaklı tırmanış önerilir.`
      : lang === "de"
        ? `Step Climb auf FL${fl + 20} nach Treibstoffabnahme im Reiseflug empfohlen.`
        : `Step climb to FL${fl + 20} recommended mid-cruise as aircraft weight decreases.`
    : lang === "tr"
      ? "Gerekli değil"
      : lang === "de"
        ? "Nicht erforderlich"
        : "Not required";

  return { fl, rationale, stepClimb };
}

function deterministicCode(seed: string, length = 5): string {
  const consonants = "BCDFGHKLMNPRSTVWZ";
  const vowels = "AEIOU";
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = "";
  for (let i = 0; i < length; i++) {
    const pool = i % 2 === 1 ? vowels : consonants;
    const idx = Math.abs((hash >> (i * 5)) + i * 7) % pool.length;
    out += pool[idx];
  }
  return out;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: {
    locale?: Lang;
    airlineName?: string;
    radioCallsign?: string;
    flightNumber?: string;
    callsign?: string;
    simulator?: string;
    depAirport?: AirportInfo;
    arrAirport?: AirportInfo;
    altnAirport?: AirportInfo | null;
    aircraft?: AircraftProfile;
    costIndex?: number;
    depWeather?: AirportWeather | null;
    arrWeather?: AirportWeather | null;
    altnWeather?: AirportWeather | null;
    paxCount?: number;
    departureTimeUtc?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const lang = parseLang(body.locale);
  const { depAirport, arrAirport, altnAirport, aircraft, depWeather, arrWeather, altnWeather } = body;

  if (!depAirport?.icao || !arrAirport?.icao || !aircraft?.icao) {
    return NextResponse.json(
      {
        error:
          lang === "tr"
            ? "Kalkış, varış havalimanı ve uçak bilgileri zorunludur."
            : lang === "de"
              ? "Abflug-, Zielflughafen und Flugzeugprofil sind erforderlich."
              : "Departure, arrival airport, and aircraft profile are required.",
      },
      { status: 400 }
    );
  }

  const gcDist = Math.max(
    20,
    Math.round(haversineNm(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon))
  );
  const bearing = Math.round(
    initialBearingDeg(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon)
  );
  const isEastbound = bearing >= 0 && bearing < 180;

  const depRwy = selectOptimalRunway(depAirport, depWeather ?? null, aircraft.minRunwayFt, false, lang);
  const arrRwy = selectOptimalRunway(arrAirport, arrWeather ?? null, aircraft.minRunwayFt, true, lang);
  const cruise = chooseCruiseFlightLevel(gcDist, bearing, aircraft, lang);
  const cruiseFt = cruise.fl * 100;

  // Estimate realistic upper-air wind component (prevailing westerly jetstream at altitude)
  const jetBase = cruise.fl >= 280 ? 28 : cruise.fl >= 180 ? 16 : 8;
  const jetAngleRad = ((270 - bearing) * Math.PI) / 180;
  const estimatedHeadwindKts = Math.round(jetBase * Math.cos(jetAngleRad));
  const upperWindLabel = `${270 + ((bearing % 30) - 15)}/${Math.max(12, Math.abs(jetBase) + 14)}`;

  const routeFactor = Number((gcDist < 300 ? 1.09 : gcDist < 1200 ? 1.06 : 1.04).toFixed(2));
  const tocDistanceNm = Math.min(Math.round(gcDist * 0.35), aircraft.defaultClimbDistNm || 95);
  const todDistanceNm = Math.min(
    Math.round(gcDist * 0.35),
    Math.max(25, Math.round((cruiseFt / 1000) * (aircraft.defaultDescentRatio || 3.1)))
  );

  // Realistic SID / STAR / Waypoints along spherical great-circle corridor
  const sidFix = deterministicCode(`${depAirport.icao}-${depRwy.ident}-SID`);
  const mid1Fix = deterministicCode(`${depAirport.icao}-${arrAirport.icao}-M1`);
  const mid2Fix = deterministicCode(`${depAirport.icao}-${arrAirport.icao}-M2`);
  const starFix = deterministicCode(`${arrAirport.icao}-${arrRwy.ident}-STAR`);

  const sid = `${sidFix}1${depRwy.ident.replace(/\D/g, "").slice(-1) || "A"}`;
  const star = `${starFix}2${arrRwy.ident.replace(/\D/g, "").slice(-1) || "A"}`;
  const approachType = arrRwy.hasIls ? `ILS Z RWY ${arrRwy.ident}` : `RNP RWY ${arrRwy.ident}`;

  const airwayMain = isEastbound ? "UM859" : "UN616";
  const airwaySecond = isEastbound ? "UL610" : "UT32";

  const tocFrac = Math.min(0.32, Math.max(0.14, tocDistanceNm / gcDist));
  const todFrac = Math.max(0.68, Math.min(0.86, 1 - todDistanceNm / gcDist));
  const sidFrac = Math.min(tocFrac * 0.55, 0.12);
  const starFrac = Math.max(todFrac + (1 - todFrac) * 0.45, 0.88);
  const mid1Frac = tocFrac + (todFrac - tocFrac) * 0.35;
  const mid2Frac = tocFrac + (todFrac - tocFrac) * 0.7;

  const ptSid = interpolateGreatCircle(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon, sidFrac);
  const ptToc = interpolateGreatCircle(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon, tocFrac);
  const ptM1 = interpolateGreatCircle(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon, mid1Frac);
  const ptM2 = interpolateGreatCircle(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon, mid2Frac);
  const ptTod = interpolateGreatCircle(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon, todFrac);
  const ptStar = interpolateGreatCircle(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon, starFrac);

  const waypoints: WaypointItem[] = [
    {
      ident: sidFix,
      type: "SID",
      name: `${depAirport.icao} SID Exit`,
      lat: ptSid.lat,
      lon: ptSid.lon,
      airway: sid,
      altitudeFt: Math.min(cruiseFt, Math.max(6000, Math.round(cruiseFt * 0.42 / 500) * 500)),
      windLabel: upperWindLabel,
    },
    {
      ident: "TOC",
      type: "TOC",
      name: "Top of Climb",
      lat: ptToc.lat,
      lon: ptToc.lon,
      airway: airwayMain,
      altitudeFt: cruiseFt,
      windLabel: upperWindLabel,
    },
    {
      ident: mid1Fix,
      type: "ENROUTE",
      name: `${mid1Fix} Reporting Point`,
      lat: ptM1.lat,
      lon: ptM1.lon,
      airway: airwayMain,
      altitudeFt: cruiseFt,
      windLabel: upperWindLabel,
    },
    {
      ident: mid2Fix,
      type: "ENROUTE",
      name: `${mid2Fix} Reporting Point`,
      lat: ptM2.lat,
      lon: ptM2.lon,
      airway: airwaySecond,
      altitudeFt: cruiseFt,
      windLabel: upperWindLabel,
    },
    {
      ident: "TOD",
      type: "TOD",
      name: "Top of Descent",
      lat: ptTod.lat,
      lon: ptTod.lon,
      airway: airwaySecond,
      altitudeFt: cruiseFt,
      windLabel: upperWindLabel,
    },
    {
      ident: starFix,
      type: "STAR",
      name: `${arrAirport.icao} STAR Entry`,
      lat: ptStar.lat,
      lon: ptStar.lon,
      airway: star,
      altitudeFt: Math.min(cruiseFt, Math.max(5000, Math.round(cruiseFt * 0.32 / 500) * 500)),
      windLabel: upperWindLabel,
    },
  ];

  const routeString = `${sid} ${sidFix} ${airwayMain} ${mid1Fix} ${airwaySecond} ${mid2Fix} ${starFix} ${star}`;

  // Operational simulator NOTAM hints derived from live METAR/route
  const notams: NotamItem[] = [
    {
      id: `A${depAirport.icao.slice(-2)}01/26`,
      station: depAirport.icao,
      scope: "RWY",
      severity: "INFO",
      summaryTr:
        lang === "tr"
          ? `Aktif kalkış pisti RWY ${depRwy.ident} ve ${sid} çıkış prosedürü simülatör brifingi için planlandı.`
          : lang === "de"
            ? `Aktive Startbahn RWY ${depRwy.ident} mit Abflugverfahren ${sid} für Simulator-Briefing geplant.`
            : `Active departure RWY ${depRwy.ident} and ${sid} departure planned for simulator briefing.`,
      rawHint: `SIM BRIEFING HINT // ${depAirport.icao} DEP RWY ${depRwy.ident} SID ${sid} EXPECT INITIAL CLIMB FL060`,
    },
    {
      id: `A${arrAirport.icao.slice(-2)}02/26`,
      station: arrAirport.icao,
      scope: arrWeather?.flightCategory === "IFR" || arrWeather?.flightCategory === "LIFR" ? "WX" : "NAVAID",
      severity:
        arrWeather?.flightCategory === "LIFR"
          ? "ALERT"
          : arrWeather?.flightCategory === "IFR" || (arrWeather?.windGustKts ?? 0) >= 20
            ? "CAUTION"
            : "INFO",
      summaryTr:
        arrWeather?.flightCategory === "IFR" || arrWeather?.flightCategory === "LIFR"
          ? lang === "tr"
            ? `${arrAirport.icao} meydanında düşük görüş/tavan (${arrWeather.flightCategory}); ${approachType} minimumlarını önceden kontrol edin.`
            : lang === "de"
              ? `Geringe Sicht/Untergrenze an ${arrAirport.icao} (${arrWeather.flightCategory}); Minima für ${approachType} prüfen.`
              : `Low ceiling/visibility at ${arrAirport.icao} (${arrWeather.flightCategory}); review ${approachType} minima before TOD.`
          : lang === "tr"
            ? `${arrAirport.icao} için ${approachType} yaklaşması ve ${star} gelişi aktif.`
            : lang === "de"
              ? `${approachType} Anflug und ${star} Arrival für ${arrAirport.icao} aktiv.`
              : `${approachType} approach and ${star} arrival active for ${arrAirport.icao}.`,
      rawHint: `SIM BRIEFING HINT // ${arrAirport.icao} EXP ${approachType} VIA ${star}`,
    },
  ];

  if (altnAirport) {
    notams.push({
      id: `A${altnAirport.icao.slice(-2)}03/26`,
      station: altnAirport.icao,
      scope: "OPS",
      severity: altnWeather?.flightCategory === "LIFR" ? "CAUTION" : "INFO",
      summaryTr:
        lang === "tr"
          ? `Yedek meydan ${altnAirport.icao} (${altnWeather?.flightCategory || "VFR"}) divert yakıtı plana dâhil edildi.`
          : lang === "de"
            ? `Ausweichflughafen ${altnAirport.icao} (${altnWeather?.flightCategory || "VFR"}) im Treibstoffplan berücksichtigt.`
            : `Alternate ${altnAirport.icao} (${altnWeather?.flightCategory || "VFR"}) factored into diversion fuel reserves.`,
      rawHint: `SIM BRIEFING HINT // ALTN ${altnAirport.icao} AVAILABLE FOR SIM DIVERSION OPS`,
    });
  }

  // Exact 5 ICAO ATC radio callout scripts
  const cs = (body.callsign || "SIM101").trim().toUpperCase();
  const radio = (body.radioCallsign || cs).trim();
  const depQnh = depWeather?.qnhHpa ?? 1013;
  const arrQnh = arrWeather?.qnhHpa ?? 1013;
  const initClimb = depAirport.transitionAltFt && depAirport.transitionAltFt >= 6000 ? "6,000 feet" : "FL060";

  const atcScripts: AtcScriptItem[] = [
    {
      phase: "Clearance Delivery",
      frequencyHint: "121.800",
      stationCall: `${depAirport.city} Delivery`,
      readbackEnglish: `${depAirport.city} Delivery, ${radio} (${cs}), stand ready for IFR clearance to ${arrAirport.icao}, information Alpha, QNH ${depQnh}. — Readback: Cleared to ${arrAirport.icao} via ${sid} departure, RWY ${depRwy.ident}, initial climb ${initClimb}, squawk 4215.`,
      noteTr:
        lang === "tr"
          ? `FMC/MCDU içine ${sid} çıkışını ve RWY ${depRwy.ident} pistini girdikten sonra QNH ${depQnh} hPa ayarlayın.`
          : lang === "de"
            ? `${sid} und RWY ${depRwy.ident} im FMC/MCDU prüfen und QNH ${depQnh} hPa setzen.`
            : `Verify ${sid} and RWY ${depRwy.ident} in FMC/MCDU and set QNH ${depQnh} hPa.`,
    },
    {
      phase: "Push & Start",
      frequencyHint: "121.900",
      stationCall: `${depAirport.city} Apron / Ground`,
      readbackEnglish: `${depAirport.city} Ground, ${radio}, request pushback and engine start. — Readback: Push and start approved facing west, QNH ${depQnh}.`,
      noteTr:
        lang === "tr"
          ? "Beacon ışığını açın, park frenini kontrol edin ve pushback sonrası motor çalıştırın."
          : lang === "de"
            ? "Beacon einschalten, Parkbremse prüfen und Triebwerke nach Freigabe starten."
            : "Turn on Beacon light, verify parking brake, and start engines once cleared.",
    },
    {
      phase: "Taxi",
      frequencyHint: "121.750",
      stationCall: `${depAirport.city} Ground`,
      readbackEnglish: `${depAirport.city} Ground, ${radio}, ready to taxi. — Readback: Taxi to holding point RWY ${depRwy.ident}, monitor Tower approaching holding point.`,
      noteTr:
        lang === "tr"
          ? "Taksi sırasında uçuş kontrollerini, flap ayarını ve kalkış brifingini tamamlayın."
          : lang === "de"
            ? "Während des Rollens Flugsteuerung, Klappenstellung und Takeoff-Briefing prüfen."
            : "Complete flight control check, flap configuration, and takeoff briefing during taxi.",
    },
    {
      phase: "Takeoff",
      frequencyHint: "118.100",
      stationCall: `${depAirport.city} Tower`,
      readbackEnglish: `${depAirport.city} Tower, ${radio}, ready for departure RWY ${depRwy.ident}. — Readback: Wind checked, cleared for takeoff RWY ${depRwy.ident}, ${radio}.`,
      noteTr:
        lang === "tr"
          ? `Transponder TA/RA, iniş ışıkları ON; ${sid} rotasında FL${cruise.fl} seyir seviyesine tırmanın.`
          : lang === "de"
            ? `Transponder TA/RA, Landelichter EIN; entlang ${sid} auf FL${cruise.fl} steigen.`
            : `Transponder TA/RA, landing lights ON; follow ${sid} climbing toward FL${cruise.fl}.`,
    },
    {
      phase: "Approach",
      frequencyHint: "119.400",
      stationCall: `${arrAirport.city} Approach`,
      readbackEnglish: `${arrAirport.city} Approach, ${radio}, descending via ${star} for ${approachType}, QNH ${arrQnh}. — Readback: Cleared ${approachType}, report established.`,
      noteTr:
        lang === "tr"
          ? `TOD'a ${todDistanceNm} NM kala alçalma hazırlığını yapın, varış QNH ${arrQnh} hPa ve oto-fren ayarını doğrulayın.`
          : lang === "de"
            ? `Sinkflug ${todDistanceNm} NM vor Ziel vorbereiten, QNH ${arrQnh} hPa und Autobrake prüfen.`
            : `Prepare descent ${todDistanceNm} NM before arrival; verify QNH ${arrQnh} hPa and autobrake setting.`,
    },
  ];

  const dispatcherNotesTr =
    lang === "tr"
      ? `${depAirport.icao} → ${arrAirport.icao} (${gcDist} NM) uçuşu için ${aircraft.icao} ile FL${cruise.fl} seyir seviyesi ve ${depRwy.ident}/${arrRwy.ident} pistleri planlandı. Ortalama ${estimatedHeadwindKts >= 0 ? `${estimatedHeadwindKts} kt karşı rüzgâr` : `${Math.abs(estimatedHeadwindKts)} kt arka rüzgâr`} bekleniyor; ${altnAirport ? `yedek meydan ${altnAirport.icao} yakıtı hesaba eklendi.` : "yedek meydan seçilmedi."}`
      : lang === "de"
        ? `Für ${depAirport.icao} → ${arrAirport.icao} (${gcDist} NM) mit ${aircraft.icao} wurden FL${cruise.fl} sowie die Bahnen ${depRwy.ident}/${arrRwy.ident} geplant. Erwartete Windkomponente: ${estimatedHeadwindKts >= 0 ? `${estimatedHeadwindKts} kt Gegenwind` : `${Math.abs(estimatedHeadwindKts)} kt Rückenwind`}${altnAirport ? `; Ausweichflughafen ${altnAirport.icao} ist im Treibstoffplan enthalten.` : "."}`
        : `Planned ${depAirport.icao} → ${arrAirport.icao} (${gcDist} NM) on ${aircraft.icao} at FL${cruise.fl} via RWY ${depRwy.ident}/${arrRwy.ident}. Expected enroute wind: ${estimatedHeadwindKts >= 0 ? `${estimatedHeadwindKts} kt headwind` : `${Math.abs(estimatedHeadwindKts)} kt tailwind`}${altnAirport ? `, with alternate ${altnAirport.icao} factored into reserves.` : "."}`;

  const dispatch: DispatchAIResult = {
    recommendedDepRunway: depRwy.ident,
    recommendedArrRunway: arrRwy.ident,
    depRunwayReason: depRwy.reason,
    arrRunwayReason: arrRwy.reason,
    sid,
    star,
    approachType,
    routeString,
    cruiseFlightLevel: cruise.fl,
    cruiseRationale: cruise.rationale,
    stepClimb: cruise.stepClimb,
    estimatedHeadwindKts,
    tocDistanceNm,
    todDistanceNm,
    routeFactor,
    waypoints,
    notams,
    atcScripts,
    dispatcherNotesTr,
  };

  return NextResponse.json({ dispatch });
}
