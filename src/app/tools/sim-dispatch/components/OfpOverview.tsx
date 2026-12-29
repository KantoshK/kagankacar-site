"use client";

import { useEffect, useState } from 'react';
import {
  BatteryFull,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Loader2,
  Map as MapIcon,
  Printer,
  Wifi,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import {
  AIRAC_PRESET_OPTIONS,
  getAiracMetadata,
  normalizeAiracCycle,
} from '../data/airac';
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
  switchingAirac?: boolean;
  onUnitChange: (unit: WeightUnit) => void;
  onAdjustInput: (patch: Partial<FlightPlanInput>) => void;
  onRefreshWeather: () => void;
  onSwitchAlternate: (icao: string) => void;
  onSwitchAirac?: (cycle: string) => void;
  onSaveBriefing: () => void;
  onOpenMap: () => void;
}

const COPY: Record<
  Locale,
  {
    efbLabel: string;
    airacAria: string;
    legacyTag: string;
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
    efbLabel: 'EFB · OFP',
    airacAria: 'Switch active AIRAC cycle',
    legacyTag: 'LEGACY',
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
    efbLabel: 'EFB · OFP',
    airacAria: 'Aktif AIRAC döngüsünü değiştir',
    legacyTag: 'ESKİ',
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
    efbLabel: 'EFB · OFP',
    airacAria: 'Aktiven AIRAC-Zyklus wechseln',
    legacyTag: 'ALT',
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

function formatUtcClock(): string {
  const now = new Date();
  return `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}Z`;
}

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

  const airacCode = normalizeAiracCycle(dispatch.airacCycle || input.airacCycle);
  const airacMeta = getAiracMetadata(airacCode);

  return [
    `${t.summaryHeader} — ${input.callsign}`,
    `AIRAC: ${airacMeta.code} (${airacMeta.effectiveStart} – ${airacMeta.effectiveEnd}) | ${input.simulator ? `Sim: ${input.simulator} | ` : ''}STD: ${input.departureTimeUtc}`,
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
  switchingAirac = false,
  onUnitChange,
  onAdjustInput,
  onRefreshWeather,
  onSwitchAlternate,
  onSwitchAirac,
  onSaveBriefing,
  onOpenMap,
}: OfpOverviewProps) {
  const { locale } = useLanguage();
  const t = COPY[locale] ?? COPY.en;

  const [copiedRoute, setCopiedRoute] = useState(false);
  const [copiedOfp, setCopiedOfp] = useState(false);
  const [zuluTime, setZuluTime] = useState<string>(() => formatUtcClock());

  useEffect(() => {
    setZuluTime(formatUtcClock());
    const id = setInterval(() => setZuluTime(formatUtcClock()), 30000);
    return () => clearInterval(id);
  }, []);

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

  const activeAirac = normalizeAiracCycle(dispatch.airacCycle || input.airacCycle);
  const airacMeta = getAiracMetadata(activeAirac);
  const airacWindow =
    dispatch.airacEffectiveLabel || `${airacMeta.effectiveStart} – ${airacMeta.effectiveEnd}`;
  const isPresetAirac = AIRAC_PRESET_OPTIONS.some((opt) => opt.code === activeAirac);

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

  const routeParts = [
    `${depAirport.icao}/${dispatch.recommendedDepRunway}`,
    dispatch.routeString.startsWith(dispatch.sid) ? null : dispatch.sid,
    dispatch.routeString,
    dispatch.routeString.endsWith(dispatch.star) ? null : dispatch.star,
    `${arrAirport.icao}/${dispatch.recommendedArrRunway}`,
  ].filter(Boolean);
  const fullRouteString = routeParts.join(' ');

  return (
    <div className="efb-tablet-bezel rounded-[20px] sm:rounded-[30px] p-1.5 sm:p-3.5 md:p-4">
      {/* Subtle hardware side accents (desktop/tablet only) */}
      <span
        aria-hidden="true"
        className="no-print hidden md:block absolute -right-[3px] top-16 h-10 w-[3px] rounded-r bg-[#3A3F4E]"
      />
      <span
        aria-hidden="true"
        className="no-print hidden md:block absolute -right-[3px] top-28 h-10 w-[3px] rounded-r bg-[#3A3F4E]"
      />
      <span
        aria-hidden="true"
        className="no-print hidden md:block absolute left-14 -top-[3px] h-[3px] w-11 rounded-t bg-[#3A3F4E]"
      />

      {/* Top bezel front camera & sensor strip */}
      <div
        aria-hidden="true"
        className="no-print hidden sm:flex items-center justify-center gap-2 pb-2"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#2E3340]" />
        <span className="h-2 w-2 rounded-full bg-[#0C0E13] ring-1 ring-white/15" />
      </div>

      {/* Inner EFB Display Glass */}
      <div className="efb-tablet-screen rounded-[14px] sm:rounded-[20px] overflow-hidden">
        {/* EFB System Status Bar */}
        <div className="efb-status-bar no-print flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 sm:px-4 py-2 text-[11px] font-mono tabular-nums">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-[#0F1B2D]">{zuluTime}</span>
            <span className="text-[#8492A6]" aria-hidden="true">·</span>
            <span className="font-sans font-medium tracking-wide uppercase text-[10px] text-[#526071]">
              {t.efbLabel}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-[#526071] truncate">
            <span className="font-semibold text-[#0F1B2D]">
              {depAirport.icao} → {arrAirport.icao}
            </span>
            <span aria-hidden="true">·</span>
            <span>{input.callsign}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              {switchingAirac && (
                <Loader2 className="w-3 h-3 animate-spin text-[#526071]" aria-hidden="true" />
              )}
              {onSwitchAirac ? (
                <select
                  aria-label={t.airacAria}
                  value={activeAirac}
                  disabled={switchingAirac}
                  onChange={(e) => onSwitchAirac(e.target.value)}
                  className="efb-airac-select h-6 rounded border px-1.5 font-mono text-[11px] font-semibold cursor-pointer focus:outline-none disabled:opacity-60"
                >
                  {!isPresetAirac && (
                    <option value={activeAirac}>AIRAC {activeAirac}</option>
                  )}
                  {AIRAC_PRESET_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      AIRAC {opt.code}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="rounded border border-[#DCE3EC] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0F1B2D]">
                  AIRAC {activeAirac}
                </span>
              )}
              {airacMeta.isLegacy && (
                <span className="hidden sm:inline-block rounded bg-[#FFF7ED] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#B45309]">
                  {t.legacyTag}
                </span>
              )}
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 text-[#526071]" aria-hidden="true">
              <Wifi className="w-3.5 h-3.5" />
              <BatteryFull className="w-4 h-4" />
              <span className="text-[10px]">100%</span>
            </span>
          </div>
        </div>

        {/* EFB Screen Body */}
        <div className="efb-screen-body p-2.5 sm:p-4 md:p-5 space-y-5">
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
              <span className="text-[#DCE3EC]" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-[#526071]">
                AIRAC {activeAirac}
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
              {' · '}
              <span className="font-mono">{airacWindow}</span>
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

        {/* Bottom EFB screen home bar */}
        <div
          aria-hidden="true"
          className="no-print flex items-center justify-center pb-2.5 pt-1"
        >
          <span className="h-1 w-24 sm:w-32 rounded-full bg-[#CBD5E1] opacity-60" />
        </div>
      </div>
    </div>
  );
}
