"use client";

import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { suggestAlternatesForCoords } from '../data/airports';
import { formatDuration, formatWeight } from '../utils/flightMath';
import type {
  AircraftProfile,
  AirportInfo,
  FlightPlanInput,
  FuelAndWeightPlan,
  WeightUnit,
} from '../types/aviation';
import { InfoPopover } from './InfoPopover';

interface FuelWeightPanelProps {
  aircraft: AircraftProfile;
  depAirport: AirportInfo;
  arrAirport: AirportInfo;
  altnAirport: AirportInfo | null;
  input: FlightPlanInput;
  fuelWeight: FuelAndWeightPlan;
  unit: WeightUnit;
  switchingAlternate?: boolean;
  onUnitChange: (unit: WeightUnit) => void;
  onAdjustInput: (patch: Partial<FlightPlanInput>) => void;
  onSwitchAlternate: (icao: string) => void;
}

const COPY: Record<
  Locale,
  {
    title: string;
    limitExceededBadge: string;
    statusAltnExceeded: (nm: number) => string;
    statusLimitExceeded: string;
    statusAltnFar: (nm: number) => string;
    statusAllWithin: string;
    altnFarWithAirport: (icao: string, city: string, nm: number, weight: string) => {
      before: string;
      mid: string;
      after: string;
      end: string;
    };
    altnFarGeneric: (nm: number) => { before: string; after: string };
    updating: string;
    switchNearest: (icao: string, nm: number) => string;
    fuelBreakdownTitle: string;
    taxiSub: (mins: number) => string;
    tripSub: (dur: string) => string;
    contingencyLabel: (pct: number) => string;
    contingencySub: string;
    finalReserveSub: (mins: number) => string;
    extraSub: string;
    blockFuelTotal: string;
    efobLabel: string;
    weightLimitTitle: (icao: string) => string;
    payloadLabel: string;
    cargoLabel: string;
    zfwLabel: string;
    towLabel: string;
    ldwLabel: string;
    tankCapLabel: string;
    liveRecalcTitle: string;
    paxSlider: string;
    extraFuelSlider: string;
    cargoSlider: string;
    contingencySlider: string;
    formatPercent: (pct: number) => string;
  }
> = {
  en: {
    title: 'Fuel, Weight & Balance',
    limitExceededBadge: 'LIMIT EXCEEDED',
    statusAltnExceeded: (nm) =>
      `Alternate airport is very far (${nm} NM) — Alternate Fuel causes a weight or fuel limit exceedance`,
    statusLimitExceeded: 'Weight or fuel limit exceeded — reduce payload or extra fuel',
    statusAltnFar: (nm) =>
      `Alternate airport is far (${nm} NM) — Alternate Fuel is higher than usual`,
    statusAllWithin: 'Within all weight and fuel limits',
    altnFarWithAirport: () => ({
      before: 'Current alternate ',
      mid: ' is ',
      after: ' from destination, adding ',
      end: ' of alternate fuel.',
    }),
    altnFarGeneric: () => ({
      before: 'Calculated alternate distance (',
      after: ') is unusually high.',
    }),
    updating: 'Updating…',
    switchNearest: (icao, nm) => `Switch to nearest (${icao} · ${nm} NM)`,
    fuelBreakdownTitle: 'Fuel Breakdown (OFP Fuel Plan)',
    taxiSub: (mins) => `${mins} min taxi`,
    tripSub: (dur) => `${dur} flight`,
    contingencyLabel: (pct) => `Contingency (${pct}%)`,
    contingencySub: 'Enroute reserve',
    finalReserveSub: (mins) => `${mins} min holding`,
    extraSub: 'Optional extra fuel',
    blockFuelTotal: 'Block Fuel (Total)',
    efobLabel: 'Estimated Landing Fuel (EFOB)',
    weightLimitTitle: (icao) => `Weight & Limit Check (${icao})`,
    payloadLabel: 'Payload',
    cargoLabel: 'Cargo',
    zfwLabel: 'ZFW (Zero Fuel)',
    towLabel: 'TOW (Takeoff)',
    ldwLabel: 'LDW (Landing)',
    tankCapLabel: 'Fuel Tank Capacity',
    liveRecalcTitle: 'Live Recalculation',
    paxSlider: 'Passengers (PAX)',
    extraFuelSlider: 'Extra Fuel',
    cargoSlider: 'Cargo',
    contingencySlider: 'Contingency',
    formatPercent: (pct) => `${pct}%`,
  },
  tr: {
    title: 'Yakıt, Ağırlık ve Denge (Fuel & W/B)',
    limitExceededBadge: 'LİMİT AŞIMI',
    statusAltnExceeded: (nm) =>
      `Yedek meydan çok uzak (${nm} NM) — Alternate Fuel limit aşımına neden oluyor`,
    statusLimitExceeded: 'Ağırlık veya yakıt limiti aşıldı — yükü azaltın',
    statusAltnFar: (nm) =>
      `Yedek meydan uzak (${nm} NM) — Alternate Fuel normalden yüksek`,
    statusAllWithin: 'Tüm ağırlık limitleri dahilinde',
    altnFarWithAirport: () => ({
      before: 'Mevcut yedek meydan ',
      mid: ' varıştan ',
      after: ' uzakta olduğu için ',
      end: ' yakıt ekleniyor.',
    }),
    altnFarGeneric: () => ({
      before: 'Yedek meydan mesafesi (',
      after: ') çok yüksek hesaplanıyor.',
    }),
    updating: 'Güncelleniyor…',
    switchNearest: (icao, nm) => `En yakın yedeğe geç (${icao} · ${nm} NM)`,
    fuelBreakdownTitle: 'Yakıt Kırılımı (OFP Fuel Plan)',
    taxiSub: (mins) => `${mins} dk taksi`,
    tripSub: (dur) => `${dur} uçuş`,
    contingencyLabel: (pct) => `Contingency (%${pct})`,
    contingencySub: 'Enroute rezerv',
    finalReserveSub: (mins) => `${mins} dk bekleme`,
    extraSub: 'İsteğe bağlı ek yakıt',
    blockFuelTotal: 'Block Fuel (Toplam)',
    efobLabel: 'Tahmini İniş Yakıtı (EFOB)',
    weightLimitTitle: (icao) => `Ağırlık & Limit Kontrolü (${icao})`,
    payloadLabel: 'Payload',
    cargoLabel: 'Kargo',
    zfwLabel: 'ZFW (Sıfır Yakıt)',
    towLabel: 'TOW (Kalkış)',
    ldwLabel: 'LDW (İniş)',
    tankCapLabel: 'Yakıt Tank Kapasitesi',
    liveRecalcTitle: 'Anlık Yeniden Hesaplama',
    paxSlider: 'Yolcu (PAX)',
    extraFuelSlider: 'Ekstra Yakıt',
    cargoSlider: 'Kargo',
    contingencySlider: 'Contingency',
    formatPercent: (pct) => `%${pct}`,
  },
  de: {
    title: 'Treibstoff, Gewicht & Balance',
    limitExceededBadge: 'LIMIT ÜBERSCHRITTEN',
    statusAltnExceeded: (nm) =>
      `Ausweichflughafen sehr weit entfernt (${nm} NM) — Alternate Fuel überschreitet ein Limit`,
    statusLimitExceeded: 'Gewichts- oder Treibstofflimit überschritten — Zuladung reduzieren',
    statusAltnFar: (nm) =>
      `Ausweichflughafen weit entfernt (${nm} NM) — Alternate Fuel höher als üblich`,
    statusAllWithin: 'Innerhalb aller Gewichts- und Treibstofflimits',
    altnFarWithAirport: () => ({
      before: 'Aktueller Ausweichflughafen ',
      mid: ' liegt ',
      after: ' vom Ziel entfernt und erfordert ',
      end: ' Ausweichtreibstoff.',
    }),
    altnFarGeneric: () => ({
      before: 'Berechnete Ausweichdistanz (',
      after: ') ist ungewöhnlich hoch.',
    }),
    updating: 'Wird aktualisiert…',
    switchNearest: (icao, nm) => `Zum nächsten wechseln (${icao} · ${nm} NM)`,
    fuelBreakdownTitle: 'Treibstoffaufschlüsselung (OFP)',
    taxiSub: (mins) => `${mins} Min. Rollen`,
    tripSub: (dur) => `${dur} Flugzeit`,
    contingencyLabel: (pct) => `Contingency (${pct} %)`,
    contingencySub: 'Streckenreserve',
    finalReserveSub: (mins) => `${mins} Min. Holding`,
    extraSub: 'Optionaler Zusatztreibstoff',
    blockFuelTotal: 'Block Fuel (Gesamt)',
    efobLabel: 'Geschätzter Landetreibstoff (EFOB)',
    weightLimitTitle: (icao) => `Gewichts- & Limitprüfung (${icao})`,
    payloadLabel: 'Nutzlast',
    cargoLabel: 'Fracht',
    zfwLabel: 'ZFW (Leertank)',
    towLabel: 'TOW (Startgewicht)',
    ldwLabel: 'LDW (Landegewicht)',
    tankCapLabel: 'Tankkapazität',
    liveRecalcTitle: 'Live-Neuberechnung',
    paxSlider: 'Passagiere (PAX)',
    extraFuelSlider: 'Zusatztreibstoff',
    cargoSlider: 'Fracht',
    contingencySlider: 'Contingency',
    formatPercent: (pct) => `${pct} %`,
  },
};

interface LimitRowProps {
  label: string;
  infoKey?: string;
  actualKg: number;
  limitKg: number;
  unit: WeightUnit;
  exceeded: boolean;
  exceededLabel: string;
}

function LimitRow({
  label,
  infoKey,
  actualKg,
  limitKg,
  unit,
  exceeded,
  exceededLabel,
}: LimitRowProps) {
  const pct = Math.min(100, Math.round((actualKg / Math.max(1, limitKg)) * 100));
  const barColor = exceeded
    ? 'bg-[#B91C1C]'
    : pct >= 92
      ? 'bg-[#B45309]'
      : 'bg-[#1D4ED8]';

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
        <span className="font-medium text-[#0F1B2D] flex items-center">
          <span>{label}</span>
          {infoKey && <InfoPopover termKey={infoKey} />}
        </span>
        <div className="font-mono tabular-nums text-right">
          <span className={exceeded ? 'text-[#B91C1C] font-semibold' : 'text-[#0F1B2D] font-medium'}>
            {formatWeight(actualKg, unit)}
          </span>
          <span className="text-[#526071]"> / {formatWeight(limitKg, unit)}</span>
          {exceeded && (
            <span className="ml-2 text-[#B91C1C] font-semibold">{exceededLabel}</span>
          )}
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#EDF1F6] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-150 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function FuelWeightPanel({
  aircraft,
  depAirport,
  arrAirport,
  altnAirport,
  input,
  fuelWeight,
  unit,
  switchingAlternate = false,
  onUnitChange,
  onAdjustInput,
  onSwitchAlternate,
}: FuelWeightPanelProps) {
  const { locale } = useLanguage();
  const t = COPY[locale] ?? COPY.en;

  const nearestAlternate = useMemo(() => {
    const list = suggestAlternatesForCoords(
      arrAirport.lat,
      arrAirport.lon,
      depAirport.icao,
      arrAirport.icao,
      3
    );
    return list.find((s) => s.icao !== altnAirport?.icao) || list[0] || null;
  }, [arrAirport, depAirport.icao, altnAirport?.icao]);

  const isAlternateTooFar =
    fuelWeight.alternateDistanceNm > 350 ||
    (fuelWeight.alternateFuelKg > fuelWeight.tripFuelKg * 0.6 &&
      fuelWeight.alternateDistanceNm > 260);

  const fuelRows = [
    {
      key: 'taxi',
      label: 'Taxi Fuel',
      infoKey: 'taxiFuel',
      sub: t.taxiSub(fuelWeight.taxiOutMinutes),
      value: fuelWeight.taxiFuelKg,
    },
    {
      key: 'trip',
      label: 'Trip Fuel',
      infoKey: 'tripFuel',
      sub: t.tripSub(formatDuration(fuelWeight.enrouteMinutes)),
      value: fuelWeight.tripFuelKg,
    },
    {
      key: 'contingency',
      label: t.contingencyLabel(fuelWeight.contingencyPercent),
      infoKey: 'contingency',
      sub: t.contingencySub,
      value: fuelWeight.contingencyFuelKg,
    },
    {
      key: 'alternate',
      label: 'Alternate Fuel',
      infoKey: 'alternateFuel',
      sub: `${fuelWeight.alternateDistanceNm} NM${altnAirport ? ` (${altnAirport.icao})` : ''}`,
      value: fuelWeight.alternateFuelKg,
    },
    {
      key: 'finalReserve',
      label: 'Final Reserve',
      infoKey: 'finalReserve',
      sub: t.finalReserveSub(aircraft.fuelReserveMinutes),
      value: fuelWeight.finalReserveFuelKg,
    },
    {
      key: 'extra',
      label: 'Extra / Tankering',
      infoKey: 'extraFuel',
      sub: t.extraSub,
      value: fuelWeight.extraFuelKg,
    },
  ];

  const altnWithAirportCopy = altnAirport
    ? t.altnFarWithAirport(
        altnAirport.icao,
        altnAirport.city,
        fuelWeight.alternateDistanceNm,
        formatWeight(fuelWeight.alternateFuelKg, unit)
      )
    : null;
  const altnGenericCopy = t.altnFarGeneric(fuelWeight.alternateDistanceNm);

  return (
    <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat print-break-avoid">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDF1F6]">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#0F1B2D]">{t.title}</h2>
          <p className="text-xs text-[#526071] mt-0.5 flex flex-wrap items-center gap-1.5">
            {fuelWeight.hasAnyLimitExceeded ? (
              isAlternateTooFar ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                  <span className="text-[#B91C1C] font-medium">
                    {t.statusAltnExceeded(fuelWeight.alternateDistanceNm)}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                  <span className="text-[#B91C1C] font-medium">{t.statusLimitExceeded}</span>
                </>
              )
            ) : isAlternateTooFar ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                <span className="text-[#B45309] font-medium">
                  {t.statusAltnFar(fuelWeight.alternateDistanceNm)}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                <span className="text-[#15803D] font-medium">{t.statusAllWithin}</span>
              </>
            )}
          </p>
        </div>

        {/* Unit toggle */}
        <div className="flex items-center h-8 p-0.5 bg-[#F4F6F9] border border-[#DCE3EC] rounded-lg shrink-0 no-print">
          <button
            type="button"
            onClick={() => onUnitChange('kg')}
            className={`h-7 px-2.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              unit === 'kg' ? 'bg-white text-[#0F1B2D] shadow-sm' : 'text-[#526071] hover:text-[#0F1B2D]'
            }`}
          >
            kg
          </button>
          <button
            type="button"
            onClick={() => onUnitChange('lbs')}
            className={`h-7 px-2.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              unit === 'lbs' ? 'bg-white text-[#0F1B2D] shadow-sm' : 'text-[#526071] hover:text-[#0F1B2D]'
            }`}
          >
            lbs
          </button>
        </div>
      </div>

      {isAlternateTooFar && (
        <div className="mt-4 px-3.5 py-2.5 rounded-lg border border-[#FDE68A] bg-[#FFF7ED] text-[#92400E] text-xs flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            {altnAirport && altnWithAirportCopy ? (
              <>
                {altnWithAirportCopy.before}
                <strong className="font-mono">{altnAirport.icao}</strong> ({altnAirport.city})
                {altnWithAirportCopy.mid}
                <strong className="font-mono tabular-nums">{fuelWeight.alternateDistanceNm} NM</strong>
                {altnWithAirportCopy.after}
                <strong className="font-mono tabular-nums">
                  {formatWeight(fuelWeight.alternateFuelKg, unit)}
                </strong>
                {altnWithAirportCopy.end}
              </>
            ) : (
              <>
                {altnGenericCopy.before}
                <strong className="font-mono tabular-nums">{fuelWeight.alternateDistanceNm} NM</strong>
                {altnGenericCopy.after}
              </>
            )}
          </span>
          {nearestAlternate && (
            <button
              type="button"
              disabled={switchingAlternate}
              onClick={() => onSwitchAlternate(nearestAlternate.icao)}
              className="h-8 px-2.5 rounded-md font-semibold text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {switchingAlternate
                ? t.updating
                : t.switchNearest(nearestAlternate.icao, nearestAlternate.distNm)}
            </button>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Fuel Breakdown Table */}
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-[#526071] mb-3">
            {t.fuelBreakdownTitle}
          </h3>
          <div className="divide-y divide-[#EDF1F6]">
            {fuelRows.map((row) => (
              <div key={row.key} className="py-2.5 flex items-baseline justify-between gap-4">
                <div className="flex items-center flex-wrap min-w-0">
                  <span className="text-sm text-[#0F1B2D]">{row.label}</span>
                  <InfoPopover termKey={row.infoKey} />
                  <span className="ml-2 text-xs text-[#526071]">{row.sub}</span>
                </div>
                <span className="font-mono text-sm tabular-nums text-[#0F1B2D] text-right whitespace-nowrap shrink-0">
                  {formatWeight(row.value, unit)}
                </span>
              </div>
            ))}
            <div className="py-3 flex items-baseline justify-between gap-4 bg-[#F4F6F9] -mx-2 px-2 rounded-md mt-1">
              <span className="text-sm font-semibold text-[#0F1B2D] flex items-center">
                <span>{t.blockFuelTotal}</span>
                <InfoPopover termKey="blockFuel" />
              </span>
              <span className="font-mono text-base font-semibold tabular-nums text-[#1D4ED8] whitespace-nowrap shrink-0">
                {formatWeight(fuelWeight.blockFuelKg, unit)}
              </span>
            </div>
            <div className="pt-2.5 flex items-baseline justify-between gap-4 text-xs text-[#526071]">
              <span className="flex items-center">
                <span>{t.efobLabel}</span>
                <InfoPopover termKey="efob" />
              </span>
              <span className="font-mono tabular-nums text-[#0F1B2D] font-medium whitespace-nowrap shrink-0">
                {formatWeight(fuelWeight.landingFuelKg, unit)}
              </span>
            </div>
          </div>
        </div>

        {/* Weight & Balance Limits + Live Adjustments */}
        <div className="min-w-0 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#526071]">
              {t.weightLimitTitle(aircraft.icao)}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs pb-3 border-b border-[#EDF1F6]">
              <div className="flex justify-between items-center gap-2">
                <span className="text-[#526071] flex items-center">
                  <span>OEW</span>
                  <InfoPopover termKey="oew" />
                </span>
                <span className="font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                  {formatWeight(fuelWeight.oewKg, unit)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[#526071] flex items-center">
                  <span>{t.payloadLabel}</span>
                  <InfoPopover termKey="payload" align="right" />
                </span>
                <span className="font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                  {formatWeight(fuelWeight.payloadKg, unit)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[#526071]">PAX ({fuelWeight.paxCount})</span>
                <span className="font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                  {formatWeight(fuelWeight.paxWeightKg, unit)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[#526071]">{t.cargoLabel}</span>
                <span className="font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                  {formatWeight(fuelWeight.cargoWeightKg, unit)}
                </span>
              </div>
            </div>

            <LimitRow
              label={t.zfwLabel}
              infoKey="zfw"
              actualKg={fuelWeight.zfwKg}
              limitKg={aircraft.mzfwKg}
              unit={unit}
              exceeded={fuelWeight.isMzfwExceeded}
              exceededLabel={t.limitExceededBadge}
            />
            <LimitRow
              label={t.towLabel}
              infoKey="tow"
              actualKg={fuelWeight.towKg}
              limitKg={aircraft.mtowKg}
              unit={unit}
              exceeded={fuelWeight.isMtowExceeded}
              exceededLabel={t.limitExceededBadge}
            />
            <LimitRow
              label={t.ldwLabel}
              infoKey="ldw"
              actualKg={fuelWeight.ldwKg}
              limitKg={aircraft.mlwKg}
              unit={unit}
              exceeded={fuelWeight.isMlwExceeded}
              exceededLabel={t.limitExceededBadge}
            />
            <LimitRow
              label={t.tankCapLabel}
              infoKey="blockFuel"
              actualKg={fuelWeight.blockFuelKg}
              limitKg={aircraft.maxFuelKg}
              unit={unit}
              exceeded={fuelWeight.isFuelCapExceeded}
              exceededLabel={t.limitExceededBadge}
            />
          </div>

          {/* Live Sliders */}
          <div className="pt-4 border-t border-[#EDF1F6] space-y-3 no-print">
            <h3 className="text-xs font-semibold text-[#526071]">
              {t.liveRecalcTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <div className="flex justify-between text-xs mb-1 gap-2">
                  <span className="text-[#526071]">{t.paxSlider}</span>
                  <span className="font-mono tabular-nums text-[#0F1B2D] font-medium">
                    {input.paxCount}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={aircraft.maxPax}
                  value={input.paxCount}
                  onChange={(e) => onAdjustInput({ paxCount: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs mb-1 gap-2">
                  <span className="text-[#526071]">{t.extraFuelSlider}</span>
                  <span className="font-mono tabular-nums text-[#0F1B2D] font-medium whitespace-nowrap">
                    {formatWeight(input.extraFuelKg, unit)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.round(aircraft.maxFuelKg * 0.2)}
                  step={Math.max(10, Math.round(aircraft.maxFuelKg * 0.005))}
                  value={input.extraFuelKg}
                  onChange={(e) => onAdjustInput({ extraFuelKg: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs mb-1 gap-2">
                  <span className="text-[#526071]">{t.cargoSlider}</span>
                  <span className="font-mono tabular-nums text-[#0F1B2D] font-medium whitespace-nowrap">
                    {formatWeight(input.cargoKg, unit)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={aircraft.maxCargoKg}
                  step={Math.max(5, Math.round(aircraft.maxCargoKg * 0.02))}
                  value={input.cargoKg}
                  onChange={(e) => onAdjustInput({ cargoKg: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs mb-1 gap-2">
                  <span className="text-[#526071]">{t.contingencySlider}</span>
                  <span className="font-mono tabular-nums text-[#0F1B2D] font-medium">
                    {t.formatPercent(input.contingencyPercent)}
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={15}
                  step={1}
                  value={input.contingencyPercent}
                  onChange={(e) => onAdjustInput({ contingencyPercent: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
