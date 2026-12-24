import type {
  AircraftProfile,
  AirportInfo,
  AirportWeather,
  DispatchAIResult,
  FlightPlanInput,
  FuelAndWeightPlan,
  WaypointItem,
  WeightUnit,
  WindComponents,
} from '../types/aviation';

export const KG_TO_LBS = 2.2046226218;

export function formatWeight(kg: number, unit: WeightUnit): string {
  const val = unit === 'lbs' ? Math.round(kg * KG_TO_LBS) : Math.round(kg);
  return `${val.toLocaleString('tr-TR')} ${unit}`;
}

export function formatWeightShort(kg: number, unit: WeightUnit): string {
  const val = unit === 'lbs' ? Math.round(kg * KG_TO_LBS) : Math.round(kg);
  return val.toLocaleString('tr-TR');
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 3440.065;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function initialBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function computeWindComponents(
  airport: AirportInfo,
  runwayIdent: string,
  weather: AirportWeather | null
): WindComponents | null {
  if (!weather || !weather.available || weather.windDirDeg === null || weather.windSpeedKts === null) {
    return null;
  }
  if (weather.windDirDeg === 'VRB') {
    return null;
  }
  const normalizedIdent = runwayIdent.trim().toUpperCase().replace(/^RWY\s*/, '');
  const rwy = airport.runways.find((r) => r.ident.toUpperCase() === normalizedIdent);
  const headingDeg = rwy
    ? rwy.headingDeg
    : (() => {
        const match = normalizedIdent.match(/^(\d{2})/);
        return match ? Number(match[1]) * 10 : 0;
      })();

  const diffRad = ((weather.windDirDeg - headingDeg) * Math.PI) / 180;
  const headwindKts = Math.round(weather.windSpeedKts * Math.cos(diffRad));
  const crosswindKts = Math.round(weather.windSpeedKts * Math.sin(diffRad));

  return {
    runwayIdent: normalizedIdent,
    runwayHeadingDeg: headingDeg,
    headwindKts,
    crosswindKts,
  };
}

export function calculateFuelAndWeight(
  input: FlightPlanInput,
  aircraft: AircraftProfile,
  depAirport: AirportInfo,
  arrAirport: AirportInfo,
  altnAirport: AirportInfo | null,
  dispatch: Pick<DispatchAIResult, 'routeFactor' | 'estimatedHeadwindKts' | 'tocDistanceNm'>
): FuelAndWeightPlan {
  const greatCircleNm = Math.round(
    haversineNm(depAirport.lat, depAirport.lon, arrAirport.lat, arrAirport.lon)
  );
  const factor = Math.min(1.2, Math.max(1.02, dispatch.routeFactor || 1.07));
  const routeDistanceNm = Math.max(20, Math.round(greatCircleNm * factor));
  const alternateDistanceNm = altnAirport
    ? Math.max(
        35,
        Math.round(haversineNm(arrAirport.lat, arrAirport.lon, altnAirport.lat, altnAirport.lon) * 1.1)
      )
    : 120;

  // Cost index speed/burn adjustment (±4%)
  const ciDelta = Math.max(-0.04, Math.min(0.05, ((input.costIndex - aircraft.typicalCostIndex) / 100) * 0.04));
  const effectiveTas = Math.round(aircraft.cruiseTasKts * (1 + ciDelta));
  const headwind = Math.max(-110, Math.min(130, dispatch.estimatedHeadwindKts || 0));
  const groundSpeedKts = Math.max(85, effectiveTas - headwind);

  const climbDist = Math.min(routeDistanceNm * 0.45, Math.max(15, dispatch.tocDistanceNm || aircraft.defaultClimbDistNm));
  const cruiseDist = Math.max(0, routeDistanceNm - climbDist);

  // Time in hours
  const climbHours = climbDist / Math.max(70, groundSpeedKts * 0.78);
  const cruiseHours = cruiseDist / groundSpeedKts;
  const enrouteHours = climbHours + cruiseHours;
  const enrouteMinutes = Math.round(enrouteHours * 60 + (aircraft.category === 'GA' ? 6 : 12)); // approach/SID maneuvering allowance

  const taxiOutMinutes = Math.max(5, Math.min(45, input.taxiMinutes || 18));
  const blockMinutes = enrouteMinutes + taxiOutMinutes + 7; // taxi-in

  // Deterministic fuel burn model
  const burnAdjust = 1 + ciDelta * 1.4;
  const climbFuelKg = climbHours * aircraft.cruiseFuelBurnKgHr * aircraft.climbFuelRateFactor * burnAdjust;
  const cruiseFuelKg = cruiseHours * aircraft.cruiseFuelBurnKgHr * burnAdjust;
  const maneuverFuelKg = (aircraft.category === 'GA' ? 0.08 : 0.14) * aircraft.cruiseFuelBurnKgHr;
  const tripFuelKg = Math.round(climbFuelKg + cruiseFuelKg + maneuverFuelKg);

  const taxiFuelKg = Math.round(taxiOutMinutes * aircraft.taxiFuelKgMin);
  const contingencyPercent = Math.max(3, Math.min(15, input.contingencyPercent || 5));
  const contingencyFuelKg = Math.round(
    Math.max(tripFuelKg * (contingencyPercent / 100), aircraft.cruiseFuelBurnKgHr * (5 / 60))
  );
  const alternateFuelKg = Math.round(
    aircraft.alternateBaseFuelKg * 0.45 +
      (alternateDistanceNm / Math.max(100, aircraft.cruiseTasKts * 0.85)) *
        aircraft.cruiseFuelBurnKgHr *
        1.12
  );
  const finalReserveFuelKg = Math.round(
    (aircraft.fuelReserveMinutes / 60) * aircraft.cruiseFuelBurnKgHr * 0.88
  );
  const extraFuelKg = Math.max(0, Math.round(input.extraFuelKg || 0));

  const minTakeoffFuelKg = tripFuelKg + contingencyFuelKg + alternateFuelKg + finalReserveFuelKg;
  const blockFuelKg = minTakeoffFuelKg + taxiFuelKg + extraFuelKg;
  const landingFuelKg = blockFuelKg - taxiFuelKg - tripFuelKg;

  // Weight & balance
  const safePax = Math.max(0, Math.min(aircraft.maxPax, Math.round(input.paxCount)));
  const safeCargo = Math.max(0, Math.round(input.cargoKg));
  const paxWeightKg = Math.round(safePax * aircraft.avgPaxKg);
  const payloadKg = paxWeightKg + safeCargo;
  const oewKg = aircraft.oewKg;
  const zfwKg = oewKg + payloadKg;
  const towKg = zfwKg + (blockFuelKg - taxiFuelKg);
  const ldwKg = towKg - tripFuelKg;

  const isMzfwExceeded = zfwKg > aircraft.mzfwKg;
  const isMtowExceeded = towKg > aircraft.mtowKg;
  const isMlwExceeded = ldwKg > aircraft.mlwKg;
  const isFuelCapExceeded = blockFuelKg > aircraft.maxFuelKg;

  return {
    greatCircleNm,
    routeDistanceNm,
    alternateDistanceNm,
    groundSpeedKts,
    enrouteMinutes,
    taxiOutMinutes,
    blockMinutes,
    taxiFuelKg,
    tripFuelKg,
    contingencyPercent,
    contingencyFuelKg,
    alternateFuelKg,
    finalReserveFuelKg,
    extraFuelKg,
    minTakeoffFuelKg,
    blockFuelKg,
    landingFuelKg,
    paxCount: safePax,
    paxWeightKg,
    cargoWeightKg: safeCargo,
    payloadKg,
    oewKg,
    zfwKg,
    towKg,
    ldwKg,
    isMzfwExceeded,
    isMtowExceeded,
    isMlwExceeded,
    isFuelCapExceeded,
    hasAnyLimitExceeded: isMzfwExceeded || isMtowExceeded || isMlwExceeded || isFuelCapExceeded,
  };
}

export function buildComputedWaypoints(
  depAirport: AirportInfo,
  arrAirport: AirportInfo,
  rawWaypoints: WaypointItem[],
  groundSpeedKts: number
): WaypointItem[] {
  const sanitized = (Array.isArray(rawWaypoints) ? rawWaypoints : []).filter(
    (wp) =>
      typeof wp.lat === 'number' &&
      typeof wp.lon === 'number' &&
      Number.isFinite(wp.lat) &&
      Number.isFinite(wp.lon) &&
      Math.abs(wp.lat) <= 90 &&
      Math.abs(wp.lon) <= 180
  );

  const ordered: WaypointItem[] = [
    {
      ident: depAirport.icao,
      type: 'DEP',
      name: depAirport.name,
      lat: depAirport.lat,
      lon: depAirport.lon,
      airway: 'DEPART',
      altitudeFt: depAirport.elevationFt,
      windLabel: 'SFC',
    },
    ...sanitized,
    {
      ident: arrAirport.icao,
      type: 'ARR',
      name: arrAirport.name,
      lat: arrAirport.lat,
      lon: arrAirport.lon,
      airway: 'ARRIVE',
      altitudeFt: arrAirport.elevationFt,
      windLabel: 'SFC',
    },
  ];

  let cumDist = 0;
  let cumMinutes = 0;

  return ordered.map((wp, idx) => {
    if (idx === 0) {
      return { ...wp, legDistanceNm: 0, cumDistanceNm: 0, eteMinutes: 0, bearingDeg: 0 };
    }
    const prev = ordered[idx - 1];
    const legDist = haversineNm(prev.lat, prev.lon, wp.lat, wp.lon);
    const bearing = initialBearingDeg(prev.lat, prev.lon, wp.lat, wp.lon);
    const legMin = (legDist / Math.max(85, groundSpeedKts * (idx === 1 || idx === ordered.length - 1 ? 0.8 : 1))) * 60;
    cumDist += legDist;
    cumMinutes += legMin;
    return {
      ...wp,
      legDistanceNm: Math.round(legDist),
      cumDistanceNm: Math.round(cumDist),
      eteMinutes: Math.round(cumMinutes),
      bearingDeg: Math.round(bearing),
    };
  });
}

export function generateGreatCircleArc(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  segments = 40
): Array<[number, number]> {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const lam1 = toRad(lon1);
  const phi2 = toRad(lat2);
  const lam2 = toRad(lon2);

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((phi2 - phi1) / 2) ** 2 +
          Math.cos(phi1) * Math.cos(phi2) * Math.sin((lam2 - lam1) / 2) ** 2
      )
    );

  if (d < 1e-6) return [[lat1, lon1], [lat2, lon2]];

  const points: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(phi1) * Math.cos(lam1) + B * Math.cos(phi2) * Math.cos(lam2);
    const y = A * Math.cos(phi1) * Math.sin(lam1) + B * Math.cos(phi2) * Math.sin(lam2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);
    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = toDeg(Math.atan2(y, x));
    points.push([lat, lon]);
  }
  return points;
}

export function buildFlightPlanSummaryText(briefing: {
  input: FlightPlanInput;
  depAirport: AirportInfo;
  arrAirport: AirportInfo;
  altnAirport: AirportInfo | null;
  aircraft: AircraftProfile;
  dispatch: DispatchAIResult;
  fuelWeight: FuelAndWeightPlan;
  depWeather: AirportWeather;
  arrWeather: AirportWeather;
}, unit: WeightUnit): string {
  const { input, depAirport, arrAirport, altnAirport, aircraft, dispatch, fuelWeight, depWeather, arrWeather } = briefing;
  return [
    `DISPATCHONSIM OFP BRIEFING — ${input.callsign}`,
    `Sim: ${input.simulator} | STD: ${input.departureTimeUtc}`,
    `Rota: ${depAirport.icao} (${dispatch.recommendedDepRunway}) -> ${arrAirport.icao} (${dispatch.recommendedArrRunway})${altnAirport ? ` | ALTN: ${altnAirport.icao}` : ''}`,
    `Uçak: ${aircraft.name} (${aircraft.icao}) | CI: ${input.costIndex} | FL${dispatch.cruiseFlightLevel}`,
    `SID: ${dispatch.sid} | STAR: ${dispatch.star} | APPR: ${dispatch.approachType}`,
    `Enroute: ${dispatch.routeString}`,
    `Mesafe: ${fuelWeight.routeDistanceNm} NM | EET: ${formatDuration(fuelWeight.enrouteMinutes)} | Blok Süre: ${formatDuration(fuelWeight.blockMinutes)}`,
    `Yakıt: Block ${formatWeight(fuelWeight.blockFuelKg, unit)} | Trip ${formatWeight(fuelWeight.tripFuelKg, unit)} | Cont ${formatWeight(fuelWeight.contingencyFuelKg, unit)} | Altn ${formatWeight(fuelWeight.alternateFuelKg, unit)} | Res ${formatWeight(fuelWeight.finalReserveFuelKg, unit)}`,
    `Ağırlık: PAX ${fuelWeight.paxCount} | ZFW ${formatWeight(fuelWeight.zfwKg, unit)} | TOW ${formatWeight(fuelWeight.towKg, unit)} | LDW ${formatWeight(fuelWeight.ldwKg, unit)}`,
    `METAR DEP (${depAirport.icao}): ${depWeather.rawMetar || 'N/A'}`,
    `METAR ARR (${arrAirport.icao}): ${arrWeather.rawMetar || 'N/A'}`,
  ].join('\n');
}
