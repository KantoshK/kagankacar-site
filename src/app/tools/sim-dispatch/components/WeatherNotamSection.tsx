"use client";

import { useState } from 'react';
import { RefreshCw, AlertTriangle, Wind } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import type { AirportWeather, FlightCategory, NotamItem, WindComponents } from '../types/aviation';
import { InfoPopover } from './InfoPopover';

interface WeatherNotamSectionProps {
  depWeather: AirportWeather;
  arrWeather: AirportWeather;
  altnWeather: AirportWeather | null;
  depWindComp: WindComponents | null;
  arrWindComp: WindComponents | null;
  notams: NotamItem[];
  refreshing: boolean;
  onRefreshWeather: () => void;
}

const COPY: Record<
  Locale,
  {
    noData: string;
    depRole: string;
    arrRole: string;
    altnRole: string;
    rawAndSummary: string;
    summaryOnly: string;
    refresh: string;
    notamTitle: string;
    notamEmpty: string;
    sevAlert: string;
    sevCaution: string;
    sevInfo: string;
    windHeadwind: (kts: number) => string;
    windTailwind: (kts: number) => string;
    windNoCross: string;
    windCrossRight: (kts: number) => string;
    windCrossLeft: (kts: number) => string;
  }
> = {
  en: {
    noData: 'NO DATA',
    depRole: 'Departure (DEP)',
    arrRole: 'Arrival (ARR)',
    altnRole: 'Alternate (ALTN)',
    rawAndSummary: 'Raw + Summary',
    summaryOnly: 'Summary Only',
    refresh: 'Refresh',
    notamTitle: 'NOTAM Summary',
    notamEmpty: 'No notable operational NOTAM advisories.',
    sevAlert: 'ALERT',
    sevCaution: 'CAUTION',
    sevInfo: 'INFO',
    windHeadwind: (kts) => `${kts} kt headwind`,
    windTailwind: (kts) => `${kts} kt tailwind`,
    windNoCross: 'no crosswind',
    windCrossRight: (kts) => `${kts} kt crosswind from right`,
    windCrossLeft: (kts) => `${kts} kt crosswind from left`,
  },
  tr: {
    noData: 'VERİ YOK',
    depRole: 'Kalkış (DEP)',
    arrRole: 'Varış (ARR)',
    altnRole: 'Yedek (ALTN)',
    rawAndSummary: 'Ham + Özet',
    summaryOnly: 'Yalnızca Özet',
    refresh: 'Yenile',
    notamTitle: 'NOTAM Özeti',
    notamEmpty: 'Öne çıkan operasyonel NOTAM uyarısı yok.',
    sevAlert: 'KRİTİK',
    sevCaution: 'DİKKAT',
    sevInfo: 'BİLGİ',
    windHeadwind: (kts) => `${kts} kt karşı rüzgâr`,
    windTailwind: (kts) => `${kts} kt arka rüzgâr`,
    windNoCross: 'yan rüzgâr yok',
    windCrossRight: (kts) => `${kts} kt sağdan yan rüzgâr`,
    windCrossLeft: (kts) => `${kts} kt soldan yan rüzgâr`,
  },
  de: {
    noData: 'KEINE DATEN',
    depRole: 'Abflug (DEP)',
    arrRole: 'Ankunft (ARR)',
    altnRole: 'Ausweich (ALTN)',
    rawAndSummary: 'Roh + Übersicht',
    summaryOnly: 'Nur Übersicht',
    refresh: 'Aktualisieren',
    notamTitle: 'NOTAM-Übersicht',
    notamEmpty: 'Keine besonderen betrieblichen NOTAM-Hinweise.',
    sevAlert: 'KRITISCH',
    sevCaution: 'ACHTUNG',
    sevInfo: 'INFO',
    windHeadwind: (kts) => `${kts} kt Gegenwind`,
    windTailwind: (kts) => `${kts} kt Rückenwind`,
    windNoCross: 'kein Seitenwind',
    windCrossRight: (kts) => `${kts} kt Seitenwind von rechts`,
    windCrossLeft: (kts) => `${kts} kt Seitenwind von links`,
  },
};

function categoryMeta(cat: FlightCategory, noDataLabel: string): { label: string; colorClass: string } {
  switch (cat) {
    case 'VFR':
      return { label: 'VFR', colorClass: 'text-[#15803D]' };
    case 'MVFR':
      return { label: 'MVFR', colorClass: 'text-[#B45309]' };
    case 'IFR':
      return { label: 'IFR', colorClass: 'text-[#B91C1C]' };
    case 'LIFR':
      return { label: 'LIFR', colorClass: 'text-[#B91C1C]' };
    default:
      return { label: noDataLabel, colorClass: 'text-[#526071]' };
  }
}

export function WeatherNotamSection({
  depWeather,
  arrWeather,
  altnWeather,
  depWindComp,
  arrWindComp,
  notams,
  refreshing,
  onRefreshWeather,
}: WeatherNotamSectionProps) {
  const { locale } = useLanguage();
  const t = COPY[locale] ?? COPY.en;
  const [showRaw, setShowRaw] = useState(true);

  const windComponentText = (wc: WindComponents | null): string | null => {
    if (!wc) return null;
    const hw =
      wc.headwindKts >= 0
        ? t.windHeadwind(wc.headwindKts)
        : t.windTailwind(Math.abs(wc.headwindKts));
    const xw =
      wc.crosswindKts === 0
        ? t.windNoCross
        : wc.crosswindKts > 0
          ? t.windCrossRight(Math.abs(wc.crosswindKts))
          : t.windCrossLeft(Math.abs(wc.crosswindKts));
    return `RWY ${wc.runwayIdent}: ${hw} · ${xw}`;
  };

  const stations: Array<{ role: string; wx: AirportWeather; wc: WindComponents | null }> = [
    { role: t.depRole, wx: depWeather, wc: depWindComp },
    { role: t.arrRole, wx: arrWeather, wc: arrWindComp },
  ];
  if (altnWeather) {
    stations.push({ role: t.altnRole, wx: altnWeather, wc: null });
  }

  return (
    <div className="space-y-6">
      {/* Live METAR / TAF */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat print-break-avoid">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDF1F6]">
          <div>
            <h2 className="text-base font-semibold text-[#0F1B2D] flex items-center">
              <span>METAR / TAF</span>
              <InfoPopover termKey="metarTaf" size="sm" />
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <div className="flex items-center h-8 p-0.5 bg-[#F4F6F9] border border-[#DCE3EC] rounded-lg">
              <button
                type="button"
                onClick={() => setShowRaw(true)}
                className={`h-7 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  showRaw ? 'bg-white text-[#0F1B2D] shadow-sm' : 'text-[#526071] hover:text-[#0F1B2D]'
                }`}
              >
                {t.rawAndSummary}
              </button>
              <button
                type="button"
                onClick={() => setShowRaw(false)}
                className={`h-7 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !showRaw ? 'bg-white text-[#0F1B2D] shadow-sm' : 'text-[#526071] hover:text-[#0F1B2D]'
                }`}
              >
                {t.summaryOnly}
              </button>
            </div>

            <button
              type="button"
              onClick={onRefreshWeather}
              disabled={refreshing}
              className="h-8 px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{t.refresh}</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#EDF1F6]">
          {stations.map(({ role, wx, wc }) => {
            const cat = categoryMeta(wx.flightCategory, t.noData);
            const wcLine = windComponentText(wc);
            return (
              <div key={wx.icao} className="py-4 first:pt-4 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="font-mono text-sm font-semibold text-[#0F1B2D]">
                      {wx.icao}
                    </span>
                    <span className="text-xs text-[#526071]">{role}</span>
                    <span className="text-[#DCE3EC]" aria-hidden="true">·</span>
                    <span className={`font-mono text-xs font-semibold ${cat.colorClass}`}>
                      {cat.label}
                    </span>
                  </div>
                  <div className="text-xs text-[#526071] font-mono tabular-nums flex flex-wrap items-center">
                    <span>{wx.qnhHpa ? `QNH ${wx.qnhHpa} hPa` : 'QNH —'}</span>
                    <InfoPopover termKey="qnh" align="right" />
                    <span>
                      {wx.tempC !== null ? ` · ${wx.tempC}°C` : ''}
                      {wx.cloudsSummary && wx.available ? ` · ${wx.cloudsSummary}` : ''}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#0F1B2D]">{wx.decodedSummaryTr}</p>

                {wcLine && (
                  <p className="mt-1 text-xs text-[#526071] flex items-center gap-1.5 font-mono tabular-nums">
                    <Wind className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span>{wcLine}</span>
                  </p>
                )}

                {showRaw && wx.rawMetar && (
                  <div className="mt-2.5 space-y-1.5 font-mono text-xs leading-relaxed">
                    <div className="px-3 py-2 rounded-md bg-[#F4F6F9] text-[#0F1B2D] break-all">
                      <span className="text-[#526071] mr-2 select-none">METAR</span>
                      {wx.rawMetar}
                    </div>
                    {wx.rawTaf && (
                      <div className="px-3 py-2 rounded-md bg-[#F4F6F9] text-[#526071] break-words">
                        <span className="text-[#526071] mr-2 select-none font-medium">TAF</span>
                        {wx.rawTaf}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* NOTAM Summary */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat print-break-avoid">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EDF1F6]">
          <h2 className="text-base font-semibold text-[#0F1B2D] flex items-center">
            <span>{t.notamTitle}</span>
            <InfoPopover termKey="notam" size="sm" />
          </h2>
        </div>

        {notams.length === 0 ? (
          <p className="pt-4 text-sm text-[#526071]">{t.notamEmpty}</p>
        ) : (
          <ul className="divide-y divide-[#EDF1F6]">
            {notams.map((n, idx) => {
              const sevColor =
                n.severity === 'ALERT'
                  ? 'text-[#B91C1C]'
                  : n.severity === 'CAUTION'
                    ? 'text-[#B45309]'
                    : 'text-[#526071]';
              const sevLabel =
                n.severity === 'ALERT'
                  ? t.sevAlert
                  : n.severity === 'CAUTION'
                    ? t.sevCaution
                    : t.sevInfo;
              return (
                <li key={`${n.id}-${idx}`} className="py-3.5 first:pt-4 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                    {n.severity !== 'INFO' && (
                      <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${sevColor}`} />
                    )}
                    <span className="font-mono font-semibold text-[#0F1B2D]">{n.station}</span>
                    <span aria-hidden="true" className="text-[#DCE3EC]">·</span>
                    <span className="font-mono text-[#526071]">{n.id}</span>
                    <span aria-hidden="true" className="text-[#DCE3EC]">·</span>
                    <span className="text-[#526071]">{n.scope}</span>
                    <span aria-hidden="true" className="text-[#DCE3EC]">·</span>
                    <span className={`font-semibold ${sevColor}`}>{sevLabel}</span>
                  </div>
                  <p className="text-sm text-[#0F1B2D]">{n.summaryTr}</p>
                  {n.rawHint && (
                    <p className="mt-1 font-mono text-[11px] text-[#526071] break-words">
                      {n.rawHint}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
