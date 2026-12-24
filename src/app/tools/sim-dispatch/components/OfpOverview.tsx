"use client";

import { useState } from 'react';
import { Copy, Check, Printer, BookmarkCheck, Bookmark, Map as MapIcon } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { formatDuration, formatWeight } from '../utils/flightMath';
import type { FlightBriefing, FlightPlanInput, WeightUnit } from '../types/aviation';
import { FuelWeightPanel } from './FuelWeightPanel';
import { WeatherNotamSection } from './WeatherNotamSection';
import { InfoPopover } from './InfoPopover';

interface OfpOverviewProps {
  briefing: FlightBriefing;
  unit: WeightUnit;
  isSaved: boolean;
  refreshingWeather: boolean;
  switchingAlternate?: boolean;
  onUnitChange: (unit: WeightUnit) => void;
  onAdjustInput: (patch: Partial<FlightPlanInput>) => void;
  onRefreshWeather: () => void;
  onSwitchAlternate: (icao: string) => void;
  onSaveBriefing: () => void;
  onOpenMap: () => void;
}

const COPY: Record<
  Locale,
  {
    alternatePrefix: string;
    viewOnMap: string;
    copyOfp: string;
    copied: string;
    print: string;
    savePlan: string;
    saved: string;
    kpiRouteDistance: string;
    kpiFlightTime: string;
    kpiCruiseLevel: string;
    kpiBlockFuel: string;
    kpiZfw: string;
    kpiTow: string;
    routeSectionTitle: string;
    copyRoute: string;
    routeCopied: string;
    depRunwaySid: string;
    arrRunwayStar: string;
    cruiseWind: string;
    stepClimb: string;
    avgWind: string;
    headwind: (kts: number) => string;
    tailwind: (kts: number) => string;
    calm: string;
    dispatcherNote: string;
    navLogTitle: string;
    colWaypoint: string;
    colType: string;
    colAirway: string;
    colHeading: string;
    colLeg: string;
    colTotal: string;
    colAltitude: string;
    colEte: string;
    colWind: string;
    summaryHeader: string;
    summaryRoute: string;
    summaryAircraft: string;
    summaryDistance: string;
    summaryBlockTime: string;
    summaryFuel: string;
    summaryWeight: string;
  }
> = {
  en: {
    alternatePrefix: 'Alternate',
    viewOnMap: 'View on Map',
    copyOfp: 'Copy OFP',
    copied: 'Copied',
    print: 'Print',
    savePlan: 'Save Plan',
    saved: 'Saved',
    kpiRouteDistance: 'Route Distance',
    kpiFlightTime: 'Flight Time (EET)',
    kpiCruiseLevel: 'Cruise Level',
    kpiBlockFuel: 'Block Fuel',
    kpiZfw: 'ZFW',
    kpiTow: 'TOW',
    routeSectionTitle: 'Route, Runways & Procedures',
    copyRoute: 'Copy Route String',
    routeCopied: 'Route Copied',
    depRunwaySid: 'Departure Runway & SID',
    arrRunwayStar: 'Arrival Runway, STAR & Approach',
    cruiseWind: 'Cruise Profile & Wind',
    stepClimb: 'Step Climb',
    avgWind: 'Avg. Wind:',
    headwind: (kts) => `${kts} kt headwind`,
    tailwind: (kts) => `${kts} kt tailwind`,
    calm: 'Calm',
    dispatcherNote: 'Dispatcher Note',
    navLogTitle: 'Waypoints & Nav Log',
    colWaypoint: 'Waypoint',
    colType: 'Type',
    colAirway: 'Airway',
    colHeading: 'Heading',
    colLeg: 'Leg',
    colTotal: 'Total',
    colAltitude: 'Altitude',
    colEte: 'ETE',
    colWind: 'Wind',
    summaryHeader: 'SIMDISPATCH OFP BRIEFING',
    summaryRoute: 'Route',
    summaryAircraft: 'Aircraft',
    summaryDistance: 'Distance',
    summaryBlockTime: 'Block Time',
    summaryFuel: 'Fuel',
    summaryWeight: 'Weight',
  },
  tr: {
    alternatePrefix: 'Yedek',
    viewOnMap: 'Haritada Gör',
    copyOfp: 'OFP Kopyala',
    copied: 'Kopyalandı',
    print: 'Yazdır',
    savePlan: 'Planı Kaydet',
    saved: 'Kaydedildi',
    kpiRouteDistance: 'Rota Mesafesi',
    kpiFlightTime: 'Uçuş Süresi (EET)',
    kpiCruiseLevel: 'Seyir İrtifası',
    kpiBlockFuel: 'Block Fuel',
    kpiZfw: 'ZFW',
    kpiTow: 'TOW',
    routeSectionTitle: 'Rota, Pist ve Prosedür Önerileri',
    copyRoute: 'Rota Dizilimini Kopyala',
    routeCopied: 'Rota Kopyalandı',
    depRunwaySid: 'Kalkış Pisti & SID',
    arrRunwayStar: 'Varış Pisti, STAR & Yaklaşma',
    cruiseWind: 'Seyir Profili & Rüzgâr',
    stepClimb: 'Step Climb',
    avgWind: 'Ortalama Rüzgâr:',
    headwind: (kts) => `${kts} kt karşı`,
    tailwind: (kts) => `${kts} kt arka`,
    calm: 'Sakin',
    dispatcherNote: 'Dispatcher Notu',
    navLogTitle: 'Seyir Noktaları & Nav Log',
    colWaypoint: 'Waypoint',
    colType: 'Tür',
    colAirway: 'Airway',
    colHeading: 'Başlık',
    colLeg: 'Bacak',
    colTotal: 'Toplam',
    colAltitude: 'İrtifa',
    colEte: 'ETE',
    colWind: 'Rüzgâr',
    summaryHeader: 'SIMDISPATCH OFP BRIEFING',
    summaryRoute: 'Rota',
    summaryAircraft: 'Uçak',
    summaryDistance: 'Mesafe',
    summaryBlockTime: 'Blok Süre',
    summaryFuel: 'Yakıt',
    summaryWeight: 'Ağırlık',
  },
  de: {
    alternatePrefix: 'Ausweich',
    viewOnMap: 'Auf Karte',
    copyOfp: 'OFP kopieren',
    copied: 'Kopiert',
    print: 'Drucken',
    savePlan: 'Plan speichern',
    saved: 'Gespeichert',
    kpiRouteDistance: 'Routendistanz',
    kpiFlightTime: 'Flugzeit (EET)',
    kpiCruiseLevel: 'Reiseflughöhe',
    kpiBlockFuel: 'Block Fuel',
    kpiZfw: 'ZFW',
    kpiTow: 'TOW',
    routeSectionTitle: 'Route, Pisten & Verfahren',
    copyRoute: 'Route kopieren',
    routeCopied: 'Route kopiert',
    depRunwaySid: 'Startbahn & SID',
    arrRunwayStar: 'Landebahn, STAR & Anflug',
    cruiseWind: 'Reiseflugprofil & Wind',
    stepClimb: 'Step Climb',
    avgWind: 'Ø Wind:',
    headwind: (kts) => `${kts} kt Gegenwind`,
    tailwind: (kts) => `${kts} kt Rückenwind`,
    calm: 'Windstill',
    dispatcherNote: 'Dispatcher-Hinweis',
    navLogTitle: 'Wegpunkte & Nav-Log',
    colWaypoint: 'Wegpunkt',
    colType: 'Typ',
    colAirway: 'Luftstraße',
    colHeading: 'Kurs',
    colLeg: 'Abschnitt',
    colTotal: 'Gesamt',
    colAltitude: 'Höhe',
    colEte: 'ETE',
    colWind: 'Wind',
    summaryHeader: 'SIMDISPATCH OFP BRIEFING',
    summaryRoute: 'Route',
    summaryAircraft: 'Flugzeug',
    summaryDistance: 'Distanz',
    summaryBlockTime: 'Blockzeit',
    summaryFuel: 'Treibstoff',
    summaryWeight: 'Gewicht',
  },
};

function buildLocalizedSummaryText(
  briefing: FlightBriefing,
  unit: WeightUnit,
  t: (typeof COPY)[Locale]
): string {
  const {
    input,
    depAirport,
    arrAirport,
    altnAirport,
    aircraft,
    dispatch,
    fuelWeight,
    depWeather,
    arrWeather,
  } = briefing;

  return [
    `${t.summaryHeader} — ${input.callsign}`,
    `${input.simulator ? `Sim: ${input.simulator} | ` : ''}STD: ${input.departureTimeUtc}`,
    `${t.summaryRoute}: ${depAirport.icao} (${dispatch.recommendedDepRunway}) -> ${arrAirport.icao} (${dispatch.recommendedArrRunway})${altnAirport ? ` | ALTN: ${altnAirport.icao}` : ''}`,
    `${t.summaryAircraft}: ${aircraft.name} (${aircraft.icao}) | CI: ${input.costIndex} | FL${dispatch.cruiseFlightLevel}`,
    `SID: ${dispatch.sid} | STAR: ${dispatch.star} | APPR: ${dispatch.approachType}`,
    `Enroute: ${dispatch.routeString}`,
    `${t.summaryDistance}: ${fuelWeight.routeDistanceNm} NM | EET: ${formatDuration(fuelWeight.enrouteMinutes)} | ${t.summaryBlockTime}: ${formatDuration(fuelWeight.blockMinutes)}`,
    `${t.summaryFuel}: Block ${formatWeight(fuelWeight.blockFuelKg, unit)} | Trip ${formatWeight(fuelWeight.tripFuelKg, unit)} | Cont ${formatWeight(fuelWeight.contingencyFuelKg, unit)} | Altn ${formatWeight(fuelWeight.alternateFuelKg, unit)} | Res ${formatWeight(fuelWeight.finalReserveFuelKg, unit)}`,
    `${t.summaryWeight}: PAX ${fuelWeight.paxCount} | ZFW ${formatWeight(fuelWeight.zfwKg, unit)} | TOW ${formatWeight(fuelWeight.towKg, unit)} | LDW ${formatWeight(fuelWeight.ldwKg, unit)}`,
    `METAR DEP (${depAirport.icao}): ${depWeather.rawMetar || 'N/A'}`,
    `METAR ARR (${arrAirport.icao}): ${arrWeather.rawMetar || 'N/A'}`,
  ].join('\n');
}

export function OfpOverview({
  briefing,
  unit,
  isSaved,
  refreshingWeather,
  switchingAlternate = false,
  onUnitChange,
  onAdjustInput,
  onRefreshWeather,
  onSwitchAlternate,
  onSaveBriefing,
  onOpenMap,
}: OfpOverviewProps) {
  const { locale } = useLanguage();
  const t = COPY[locale] ?? COPY.en;

  const [copiedRoute, setCopiedRoute] = useState(false);
  const [copiedOfp, setCopiedOfp] = useState(false);

  const {
    input,
    depAirport,
    arrAirport,
    altnAirport,
    aircraft,
    dispatch,
    fuelWeight,
    depWeather,
    arrWeather,
    altnWeather,
    waypointsComputed,
    depWindComponents,
    arrWindComponents,
  } = briefing;

  const copyText = async (text: string, which: 'route' | 'ofp') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'route') {
        setCopiedRoute(true);
        setTimeout(() => setCopiedRoute(false), 1800);
      } else {
        setCopiedOfp(true);
        setTimeout(() => setCopiedOfp(false), 1800);
      }
    } catch {
      // Ignore clipboard failure
    }
  };

  const fullRouteString = `${depAirport.icao}/${dispatch.recommendedDepRunway} ${dispatch.sid} ${dispatch.routeString} ${dispatch.star} ${arrAirport.icao}/${dispatch.recommendedArrRunway}`;

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat">
        <div className="flex flex-col gap-4 pb-5 border-b border-[#EDF1F6]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F1B2D] font-mono">
                {depAirport.icao} → {arrAirport.icao}
              </h2>
              <span className="text-sm font-mono font-medium text-[#1D4ED8]">
                {input.callsign}
              </span>
              <span className="text-[#DCE3EC]" aria-hidden="true">·</span>
              <span className="text-xs text-[#526071]">
                {aircraft.name} ({aircraft.icao})
              </span>
              {input.simulator && (
                <>
                  <span className="text-[#DCE3EC]" aria-hidden="true">·</span>
                  <span className="text-xs text-[#526071]">{input.simulator}</span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-[#526071] break-words">
              {depAirport.name} ({depAirport.city}) — {arrAirport.name} ({arrAirport.city})
              {altnAirport ? ` · ${t.alternatePrefix}: ${altnAirport.icao} (${altnAirport.city})` : ''}
              {' · '}STD {input.departureTimeUtc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={onOpenMap}
              className="h-9 px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.viewOnMap}</span>
            </button>
            <button
              type="button"
              onClick={() => copyText(buildLocalizedSummaryText(briefing, unit, t), 'ofp')}
              className="h-9 px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {copiedOfp ? (
                <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{copiedOfp ? t.copied : t.copyOfp}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>{t.print}</span>
            </button>
            <button
              type="button"
              onClick={onSaveBriefing}
              className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isSaved
                  ? 'border border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Bookmark className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isSaved ? t.saved : t.savePlan}</span>
            </button>
          </div>
        </div>

        {/* Balanced 2x3 / 3x2 KPI grid (never cramped inside 864px) */}
        <div className="pt-5 grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.kpiRouteDistance}</span>
              <InfoPopover termKey="routeDist" />
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F1B2D]">
              {fuelWeight.routeDistanceNm} <span className="text-xs font-normal text-[#526071]">NM</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.kpiFlightTime}</span>
              <InfoPopover termKey="eet" />
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F1B2D]">
              {formatDuration(fuelWeight.enrouteMinutes)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.kpiCruiseLevel}</span>
              <InfoPopover termKey="flightLevel" align="right" />
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F1B2D]">
              FL{dispatch.cruiseFlightLevel}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.kpiBlockFuel}</span>
              <InfoPopover termKey="blockFuel" />
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1D4ED8]">
              {formatWeight(fuelWeight.blockFuelKg, unit)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.kpiZfw}</span>
              <InfoPopover termKey="zfw" align="center" />
            </div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                fuelWeight.isMzfwExceeded ? 'text-[#B91C1C]' : 'text-[#0F1B2D]'
              }`}
            >
              {formatWeight(fuelWeight.zfwKg, unit)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.kpiTow}</span>
              <InfoPopover termKey="tow" align="right" />
            </div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                fuelWeight.isMtowExceeded ? 'text-[#B91C1C]' : 'text-[#0F1B2D]'
              }`}
            >
              {formatWeight(fuelWeight.towKg, unit)}
            </div>
          </div>
        </div>
      </section>

      {/* Route, Runways, SID/STAR & Dispatcher Notes */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat print-break-avoid">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDF1F6]">
          <h2 className="text-base font-semibold text-[#0F1B2D]">
            {t.routeSectionTitle}
          </h2>
          <button
            type="button"
            onClick={() => copyText(fullRouteString, 'route')}
            className="h-8 px-2.5 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer no-print"
          >
            {copiedRoute ? (
              <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
            ) : (
              <Copy className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{copiedRoute ? t.routeCopied : t.copyRoute}</span>
          </button>
        </div>

        <div className="mt-4 px-4 py-3 rounded-lg bg-[#F4F6F9] font-mono text-xs sm:text-sm text-[#0F1B2D] leading-relaxed break-words">
          {fullRouteString}
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="min-w-0 pb-4 lg:pb-0 border-b lg:border-b-0 lg:border-r border-[#EDF1F6] lg:pr-5">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.depRunwaySid}</span>
              <InfoPopover termKey="sidStar" />
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[#0F1B2D] break-words">
              RWY {dispatch.recommendedDepRunway} · {dispatch.sid}
            </div>
            <p className="mt-1.5 text-xs text-[#526071] leading-relaxed">
              {dispatch.depRunwayReason}
            </p>
          </div>

          <div className="min-w-0 pb-4 lg:pb-0 border-b lg:border-b-0 lg:border-r border-[#EDF1F6] lg:pr-5">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.arrRunwayStar}</span>
              <InfoPopover termKey="sidStar" align="center" />
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[#0F1B2D] break-words">
              RWY {dispatch.recommendedArrRunway} · {dispatch.star}
            </div>
            <div className="mt-0.5 font-mono text-xs text-[#1D4ED8]">{dispatch.approachType}</div>
            <p className="mt-1.5 text-xs text-[#526071] leading-relaxed">
              {dispatch.arrRunwayReason}
            </p>
          </div>

          <div className="min-w-0">
            <div className="text-xs text-[#526071] flex items-center">
              <span>{t.cruiseWind}</span>
              <InfoPopover termKey="flightLevel" align="right" />
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[#0F1B2D] tabular-nums">
              FL{dispatch.cruiseFlightLevel} · CI {input.costIndex} · GS {fuelWeight.groundSpeedKts} kt
            </div>
            <p className="mt-1.5 text-xs text-[#526071] leading-relaxed">
              {dispatch.cruiseRationale}
            </p>
            <p className="mt-1 text-xs text-[#526071] flex flex-wrap items-center gap-x-1">
              <span>{t.stepClimb}</span>
              <InfoPopover termKey="stepClimb" align="right" />
              <span>:</span>
              <span className="text-[#0F1B2D]">{dispatch.stepClimb}</span>
              <span>· {t.avgWind}</span>
              <span className="font-mono text-[#0F1B2D]">
                {dispatch.estimatedHeadwindKts > 0
                  ? t.headwind(dispatch.estimatedHeadwindKts)
                  : dispatch.estimatedHeadwindKts < 0
                    ? t.tailwind(Math.abs(dispatch.estimatedHeadwindKts))
                    : t.calm}
              </span>
            </p>
          </div>
        </div>

        {dispatch.dispatcherNotesTr && (
          <div className="mt-5 pt-4 border-t border-[#EDF1F6]">
            <h3 className="text-xs font-semibold text-[#526071] mb-1">
              {t.dispatcherNote}
            </h3>
            <p className="text-sm text-[#0F1B2D] leading-relaxed">
              {dispatch.dispatcherNotesTr}
            </p>
          </div>
        )}
      </section>

      {/* Fuel & Weight-Balance Panel */}
      <FuelWeightPanel
        aircraft={aircraft}
        depAirport={depAirport}
        arrAirport={arrAirport}
        altnAirport={altnAirport}
        input={input}
        fuelWeight={fuelWeight}
        unit={unit}
        switchingAlternate={switchingAlternate}
        onUnitChange={onUnitChange}
        onAdjustInput={onAdjustInput}
        onSwitchAlternate={onSwitchAlternate}
      />

      {/* Live Weather & NOTAMs */}
      <WeatherNotamSection
        depWeather={depWeather}
        arrWeather={arrWeather}
        altnWeather={altnWeather}
        depWindComp={depWindComponents}
        arrWindComp={arrWindComponents}
        notams={dispatch.notams}
        refreshing={refreshingWeather}
        onRefreshWeather={onRefreshWeather}
      />

      {/* Waypoint Navigation Log Table */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat print-break-avoid">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EDF1F6]">
          <h2 className="text-base font-semibold text-[#0F1B2D] flex items-center">
            <span>{t.navLogTitle}</span>
            <InfoPopover termKey="navLog" size="sm" />
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#526071]">
            TOC ~{dispatch.tocDistanceNm} NM · TOD -{dispatch.todDistanceNm} NM · GC {fuelWeight.greatCircleNm} NM
          </span>
        </div>

        <div className="mt-1 w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#DCE3EC] text-[11px] font-semibold text-[#526071]">
                <th className="py-2.5 pr-3 whitespace-nowrap">{t.colWaypoint}</th>
                <th className="py-2.5 pr-3 whitespace-nowrap">{t.colType}</th>
                <th className="py-2.5 pr-3 whitespace-nowrap">{t.colAirway}</th>
                <th className="py-2.5 pr-3 text-right whitespace-nowrap">{t.colHeading}</th>
                <th className="py-2.5 pr-3 text-right whitespace-nowrap">{t.colLeg}</th>
                <th className="py-2.5 pr-3 text-right whitespace-nowrap">{t.colTotal}</th>
                <th className="py-2.5 pr-3 text-right whitespace-nowrap">{t.colAltitude}</th>
                <th className="py-2.5 pr-3 text-right whitespace-nowrap">{t.colEte}</th>
                <th className="py-2.5 text-right whitespace-nowrap">{t.colWind}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6] text-xs font-mono tabular-nums">
              {waypointsComputed.map((wp, idx) => (
                <tr key={`${wp.ident}-${idx}`} className="hover:bg-[#F4F6F9] transition-colors">
                  <td className="py-2.5 pr-3 font-semibold text-[#0F1B2D] whitespace-nowrap">{wp.ident}</td>
                  <td className="py-2.5 pr-3 font-sans text-[#526071] whitespace-nowrap">{wp.type}</td>
                  <td className="py-2.5 pr-3 text-[#526071] whitespace-nowrap">{wp.airway}</td>
                  <td className="py-2.5 pr-3 text-right text-[#0F1B2D] whitespace-nowrap">
                    {idx === 0 ? '—' : `${String(wp.bearingDeg ?? 0).padStart(3, '0')}°`}
                  </td>
                  <td className="py-2.5 pr-3 text-right text-[#0F1B2D] whitespace-nowrap">
                    {idx === 0 ? '—' : `${wp.legDistanceNm} NM`}
                  </td>
                  <td className="py-2.5 pr-3 text-right text-[#526071] whitespace-nowrap">
                    {wp.cumDistanceNm} NM
                  </td>
                  <td className="py-2.5 pr-3 text-right text-[#0F1B2D] whitespace-nowrap">
                    {wp.altitudeFt >= 10000
                      ? `FL${Math.round(wp.altitudeFt / 100)}`
                      : `${wp.altitudeFt} ft`}
                  </td>
                  <td className="py-2.5 pr-3 text-right text-[#0F1B2D] whitespace-nowrap">
                    {formatDuration(wp.eteMinutes ?? 0)}
                  </td>
                  <td className="py-2.5 text-right text-[#526071] whitespace-nowrap">{wp.windLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
