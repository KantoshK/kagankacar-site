"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Dices,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { AIRCRAFT_PROFILES, getAircraftById } from '../data/aircraft';
import {
  AIRLINE_PROFILES,
  generateAlphanumericCallsign,
  generateFlightIdentifiers,
  generateFlightNumber,
  getAirlineById,
  type AirlineProfile,
} from '../data/airlines';
import {
  AIRAC_PRESET_OPTIONS,
  DEFAULT_AIRAC_CYCLE,
  getAiracMetadata,
  isValidAiracCycle,
  normalizeAiracCycle,
} from '../data/airac';
import {
  findCatalogAirport,
  suggestAlternatesForCoords,
} from '../data/airports';
import { formatWeight, haversineNm } from '../utils/flightMath';
import type { AirportInfo, FlightPlanInput, WeightUnit } from '../types/aviation';
import { AirportInput } from './AirportInput';
import { InfoPopover } from './InfoPopover';

interface FlightPlannerProps {
  input: FlightPlanInput;
  unit: WeightUnit;
  loading: boolean;
  error: string | null;
  onChange: (next: FlightPlanInput) => void;
  onSubmit: () => void;
}

const MAX_NORMAL_ALTN_NM = 350;

const PLANNER_COPY: Record<
  Locale,
  {
    depLabel: string;
    depPlaceholder: string;
    swapTitle: string;
    arrLabel: string;
    arrPlaceholder: string;
    altnLabel: string;
    altnPlaceholder: string;
    suggestedAlternate: string;
    altnTooFarLead: string;
    altnTooFarMid: string;
    altnTooFarTail: string;
    pickNearest: (icao: string, distNm: number) => string;
    airlineLabel: string;
    selectPlaceholder: string;
    customAirlineName: string;
    flightNumberLabel: string;
    flightNumberPlaceholder: string;
    randomFlightNumberTitle: string;
    callsignLabel: string;
    callsignPlaceholder: string;
    randomCallsignTitle: string;
    simulatorLabel: string;
    aircraftLabel: string;
    radioLabel: string;
    paxLabel: string;
    cargoLabel: string;
    costIndexLabel: string;
    contingencyLabel: string;
    contingencyOption: (pct: number, isStandard?: boolean) => string;
    stdUtcLabel: string;
    airacLabel: string;
    airacCustomOption: string;
    airacCustomPlaceholder: string;
    airacInvalidHint: string;
    greatCircleLabel: string;
    estFlightLabel: string;
    minutesUnit: string;
    numberLocale: string;
    generatingBtn: string;
    generateBtn: string;
  }
> = {
  en: {
    depLabel: 'Departure (DEP)',
    depPlaceholder: 'e.g. LTFM',
    swapTitle: 'Swap departure and arrival airports',
    arrLabel: 'Arrival (ARR)',
    arrPlaceholder: 'e.g. EDDF',
    altnLabel: 'Alternate (ALTN)',
    altnPlaceholder: 'e.g. EDDM',
    suggestedAlternate: 'Suggested alternate:',
    altnTooFarLead: 'Alternate airport',
    altnTooFarMid: 'is',
    altnTooFarTail: 'from destination — Alternate Fuel may be high.',
    pickNearest: (icao, distNm) => `Use nearest (${icao} · ${distNm} NM)`,
    airlineLabel: 'Airline',
    selectPlaceholder: 'Select',
    customAirlineName: 'Custom / Free Entry',
    flightNumberLabel: 'Flight Number',
    flightNumberPlaceholder: 'e.g. TK1587',
    randomFlightNumberTitle: 'Generate random flight number',
    callsignLabel: 'Callsign',
    callsignPlaceholder: 'e.g. THY4KA',
    randomCallsignTitle: 'Generate random callsign',
    simulatorLabel: 'Simulator',
    aircraftLabel: 'Aircraft',
    radioLabel: 'Radio:',
    paxLabel: 'Passengers (PAX)',
    cargoLabel: 'Cargo (kg)',
    costIndexLabel: 'Cost Index (CI)',
    contingencyLabel: 'Contingency (%)',
    contingencyOption: (pct, isStandard) => (isStandard ? `${pct}% (Standard)` : `${pct}%`),
    stdUtcLabel: 'Departure (UTC)',
    airacLabel: 'AIRAC Cycle',
    airacCustomOption: 'Custom (YYCC)…',
    airacCustomPlaceholder: 'e.g. 1802',
    airacInvalidHint: 'Enter 4 digits (YY 10–35, CC 01–13)',
    greatCircleLabel: 'Great circle:',
    estFlightLabel: 'Est. flight:',
    minutesUnit: 'min',
    numberLocale: 'en-US',
    generatingBtn: 'Generating…',
    generateBtn: 'Generate Briefing',
  },
  tr: {
    depLabel: 'Kalkış (DEP)',
    depPlaceholder: 'ör. LTFM',
    swapTitle: 'Kalkış ve varış havalimanlarını değiştir',
    arrLabel: 'Varış (ARR)',
    arrPlaceholder: 'ör. EDDF',
    altnLabel: 'Yedek (ALTN)',
    altnPlaceholder: 'ör. EDDM',
    suggestedAlternate: 'Önerilen yedek:',
    altnTooFarLead: 'Yedek meydan',
    altnTooFarMid: 'varış meydanına',
    altnTooFarTail: 'uzaklıkta — Alternate Fuel yüksek çıkabilir.',
    pickNearest: (icao, distNm) => `En yakın yedeği seç (${icao} · ${distNm} NM)`,
    airlineLabel: 'Havayolu',
    selectPlaceholder: 'Seçin',
    customAirlineName: 'Özel / Serbest Giriş',
    flightNumberLabel: 'Uçuş Numarası',
    flightNumberPlaceholder: 'ör. TK1587',
    randomFlightNumberTitle: 'Rastgele uçuş numarası üret',
    callsignLabel: 'Çağrı Kodu (Callsign)',
    callsignPlaceholder: 'ör. THY4KA',
    randomCallsignTitle: 'Rastgele çağrı kodu üret',
    simulatorLabel: 'Simülatör',
    aircraftLabel: 'Uçak',
    radioLabel: 'Telsiz:',
    paxLabel: 'Yolcu (PAX)',
    cargoLabel: 'Kargo (kg)',
    costIndexLabel: 'Cost Index (CI)',
    contingencyLabel: 'Contingency (%)',
    contingencyOption: (pct, isStandard) => (isStandard ? `%${pct} (Standart)` : `%${pct}`),
    stdUtcLabel: 'Kalkış (UTC)',
    airacLabel: 'AIRAC Döngüsü',
    airacCustomOption: 'Özel (YYCC)…',
    airacCustomPlaceholder: 'ör. 1802',
    airacInvalidHint: '4 hane girin (YY 10–35, CC 01–13)',
    greatCircleLabel: 'Büyük çember:',
    estFlightLabel: 'Tahmini uçuş:',
    minutesUnit: 'dk',
    numberLocale: 'tr-TR',
    generatingBtn: 'Hazırlanıyor…',
    generateBtn: 'Briefing Oluştur',
  },
  de: {
    depLabel: 'Abflug (DEP)',
    depPlaceholder: 'z. B. LTFM',
    swapTitle: 'Abflug- und Zielflughafen tauschen',
    arrLabel: 'Ziel (ARR)',
    arrPlaceholder: 'z. B. EDDF',
    altnLabel: 'Ausweich (ALTN)',
    altnPlaceholder: 'z. B. EDDM',
    suggestedAlternate: 'Vorgeschlagener Ausweichflughafen:',
    altnTooFarLead: 'Ausweichflughafen',
    altnTooFarMid: 'ist',
    altnTooFarTail: 'vom Ziel entfernt — Alternate Fuel kann hoch ausfallen.',
    pickNearest: (icao, distNm) => `Nächsten wählen (${icao} · ${distNm} NM)`,
    airlineLabel: 'Fluggesellschaft',
    selectPlaceholder: 'Auswählen',
    customAirlineName: 'Benutzerdefiniert / Freie Eingabe',
    flightNumberLabel: 'Flugnummer',
    flightNumberPlaceholder: 'z. B. TK1587',
    randomFlightNumberTitle: 'Zufällige Flugnummer erzeugen',
    callsignLabel: 'Rufzeichen (Callsign)',
    callsignPlaceholder: 'z. B. THY4KA',
    randomCallsignTitle: 'Zufälliges Rufzeichen erzeugen',
    simulatorLabel: 'Simulator',
    aircraftLabel: 'Flugzeug',
    radioLabel: 'Funk:',
    paxLabel: 'Passagiere (PAX)',
    cargoLabel: 'Fracht (kg)',
    costIndexLabel: 'Cost Index (CI)',
    contingencyLabel: 'Contingency (%)',
    contingencyOption: (pct, isStandard) => (isStandard ? `${pct} % (Standard)` : `${pct} %`),
    stdUtcLabel: 'Abflug (UTC)',
    airacLabel: 'AIRAC-Zyklus',
    airacCustomOption: 'Eigener (YYCC)…',
    airacCustomPlaceholder: 'z. B. 1802',
    airacInvalidHint: '4 Ziffern eingeben (YY 10–35, CC 01–13)',
    greatCircleLabel: 'Großkreis:',
    estFlightLabel: 'Gesch. Flugzeit:',
    minutesUnit: 'Min.',
    numberLocale: 'de-DE',
    generatingBtn: 'Wird erstellt…',
    generateBtn: 'Briefing erstellen',
  },
};

function getLocalizedAirlineName(al: AirlineProfile, locale: Locale, customLabel: string): string {
  if (al.id === 'custom') return customLabel;
  if (al.id === 'thy' && locale !== 'tr') return 'Turkish Airlines';
  return al.name;
}

export function FlightPlanner({
  input,
  unit,
  loading,
  error,
  onChange,
  onSubmit,
}: FlightPlannerProps) {
  const { locale } = useLanguage();
  const copy = PLANNER_COPY[locale] ?? PLANNER_COPY.en;

  const aircraft = useMemo(
    () => (input.aircraftId ? getAircraftById(input.aircraftId) : undefined),
    [input.aircraftId]
  );
  const airline = useMemo(
    () => (input.airlineId ? getAirlineById(input.airlineId) : undefined),
    [input.airlineId]
  );
  const depCatalog = useMemo(() => findCatalogAirport(input.depIcao), [input.depIcao]);
  const arrCatalog = useMemo(() => findCatalogAirport(input.arrIcao), [input.arrIcao]);
  const altnCatalog = useMemo(() => findCatalogAirport(input.altnIcao), [input.altnIcao]);

  const [liveArr, setLiveArr] = useState<AirportInfo | null>(null);
  const [liveAltn, setLiveAltn] = useState<AirportInfo | null>(null);
  const [fieldsTouched, setFieldsTouched] = useState<{ pax: boolean; cargo: boolean; ci: boolean }>({
    pax: Boolean(input.aircraftId),
    cargo: Boolean(input.aircraftId),
    ci: Boolean(input.aircraftId),
  });

  // Resolve custom non-catalog ARR airport coordinates automatically (debounced)
  useEffect(() => {
    const code = input.arrIcao.trim().toUpperCase();
    if (code.length !== 4 || arrCatalog) {
      setLiveArr(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetch(`/api/sim-dispatch/airport-info?icao=${encodeURIComponent(code)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data && typeof data.lat === 'number' && typeof data.lon === 'number') {
            setLiveArr(data as AirportInfo);
          }
        })
        .catch(() => {
          if (!cancelled) setLiveArr(null);
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [input.arrIcao, arrCatalog]);

  // Resolve custom non-catalog ALTN airport coordinates automatically (debounced)
  useEffect(() => {
    const code = input.altnIcao.trim().toUpperCase();
    if (code.length !== 4 || altnCatalog) {
      setLiveAltn(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetch(`/api/sim-dispatch/airport-info?icao=${encodeURIComponent(code)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data && typeof data.lat === 'number' && typeof data.lon === 'number') {
            setLiveAltn(data as AirportInfo);
          }
        })
        .catch(() => {
          if (!cancelled) setLiveAltn(null);
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [input.altnIcao, altnCatalog]);

  const resolvedArr =
    arrCatalog || (liveArr?.icao === input.arrIcao.trim().toUpperCase() ? liveArr : null);
  const resolvedAltn =
    altnCatalog || (liveAltn?.icao === input.altnIcao.trim().toUpperCase() ? liveAltn : null);

  const alternateSuggestions = useMemo(() => {
    if (!resolvedArr) return [];
    return suggestAlternatesForCoords(
      resolvedArr.lat,
      resolvedArr.lon,
      input.depIcao,
      resolvedArr.icao,
      3
    );
  }, [resolvedArr, input.depIcao]);

  const altnDistanceNm = useMemo(() => {
    if (!resolvedArr || !resolvedAltn) return null;
    return Math.round(
      haversineNm(resolvedArr.lat, resolvedArr.lon, resolvedAltn.lat, resolvedAltn.lon)
    );
  }, [resolvedArr, resolvedAltn]);

  const latestInputRef = useRef(input);
  const latestResolvedAltnRef = useRef(resolvedAltn);
  const latestOnChangeRef = useRef(onChange);
  latestInputRef.current = input;
  latestResolvedAltnRef.current = resolvedAltn;
  latestOnChangeRef.current = onChange;

  // Auto-fix stale far-away alternate when ARR resolves from live lookup
  useEffect(() => {
    const currentInput = latestInputRef.current;
    const currentResolvedAltn = latestResolvedAltnRef.current;
    if (!liveArr || liveArr.icao !== currentInput.arrIcao.trim().toUpperCase()) return;
    if (!currentInput.altnIcao) {
      const best = suggestAlternatesForCoords(liveArr.lat, liveArr.lon, currentInput.depIcao, liveArr.icao, 1)[0];
      if (best) {
        latestOnChangeRef.current({ ...currentInput, altnIcao: best.icao });
      }
      return;
    }
    if (currentResolvedAltn) {
      const dist = haversineNm(liveArr.lat, liveArr.lon, currentResolvedAltn.lat, currentResolvedAltn.lon);
      if (dist > MAX_NORMAL_ALTN_NM) {
        const best = suggestAlternatesForCoords(liveArr.lat, liveArr.lon, currentInput.depIcao, liveArr.icao, 1)[0];
        if (best && best.icao !== currentInput.altnIcao) {
          latestOnChangeRef.current({ ...currentInput, altnIcao: best.icao });
        }
      }
    }
  }, [liveArr]);

  const previewDistanceNm = useMemo(() => {
    if (!depCatalog || !resolvedArr || depCatalog.icao === resolvedArr.icao) return null;
    return Math.round(haversineNm(depCatalog.lat, depCatalog.lon, resolvedArr.lat, resolvedArr.lon));
  }, [depCatalog, resolvedArr]);

  const updateField = <K extends keyof FlightPlanInput>(key: K, value: FlightPlanInput[K]) => {
    onChange({ ...input, [key]: value });
  };

  const handleAirportChange = (field: 'depIcao' | 'arrIcao', val: string) => {
    const next = { ...input, [field]: val };
    const nextDep = (field === 'depIcao' ? val : input.depIcao).trim().toUpperCase();
    const nextArr = (field === 'arrIcao' ? val : input.arrIcao).trim().toUpperCase();
    const nextAltn = input.altnIcao.trim().toUpperCase();

    if (nextArr.length === 4 && nextDep !== nextArr) {
      const arrInfo = findCatalogAirport(nextArr);
      const altnInfo = findCatalogAirport(nextAltn);

      if (arrInfo) {
        const currentDist =
          altnInfo ? haversineNm(arrInfo.lat, arrInfo.lon, altnInfo.lat, altnInfo.lon) : null;
        const isStale =
          !nextAltn ||
          nextAltn === nextDep ||
          nextAltn === nextArr ||
          (currentDist !== null && currentDist > MAX_NORMAL_ALTN_NM);

        if (isStale || field === 'arrIcao') {
          const best = suggestAlternatesForCoords(arrInfo.lat, arrInfo.lon, nextDep, nextArr, 1)[0];
          next.altnIcao = best ? best.icao : '';
        }
      } else if (field === 'arrIcao') {
        next.altnIcao = '';
      }
    } else if (field === 'arrIcao' && nextArr.length < 4) {
      next.altnIcao = '';
    }
    onChange(next);
  };

  const handleSwap = () => {
    const nextDep = input.arrIcao;
    const nextArr = input.depIcao;
    const arrInfo = findCatalogAirport(nextArr);
    const bestAltn = arrInfo
      ? suggestAlternatesForCoords(arrInfo.lat, arrInfo.lon, nextDep, nextArr, 1)[0]?.icao || ''
      : '';
    onChange({
      ...input,
      depIcao: nextDep,
      arrIcao: nextArr,
      altnIcao: bestAltn,
    });
  };

  const handleAirlineChange = (nextAirlineId: string) => {
    if (!nextAirlineId) {
      onChange({
        ...input,
        airlineId: '',
        radioCallsign: '',
        callsign: '',
        flightNumber: '',
      });
      return;
    }
    const nextAirline = getAirlineById(nextAirlineId);
    if (!nextAirline || nextAirline.id === 'custom') {
      onChange({
        ...input,
        airlineId: 'custom',
        radioCallsign: '',
        callsign: '',
        flightNumber: '',
      });
      return;
    }
    const generated = generateFlightIdentifiers(nextAirline);
    onChange({
      ...input,
      airlineId: nextAirline.id,
      radioCallsign: nextAirline.radioCallsign,
      callsign: generated.callsign,
      flightNumber: generated.flightNumber,
    });
  };

  const handleRegenerateFlightNumber = () => {
    const nextNumber = generateFlightNumber(airline);
    onChange({
      ...input,
      flightNumber: nextNumber,
    });
  };

  const handleRegenerateCallsign = () => {
    const nextCallsign = generateAlphanumericCallsign(airline);
    onChange({
      ...input,
      radioCallsign: airline && airline.id !== 'custom' ? airline.radioCallsign : input.radioCallsign,
      callsign: nextCallsign,
    });
  };

  const handleAircraftChange = (nextId: string) => {
    if (!nextId) {
      setFieldsTouched({ pax: false, cargo: false, ci: false });
      onChange({
        ...input,
        aircraftId: '',
        paxCount: 0,
        cargoKg: 0,
        costIndex: 0,
      });
      return;
    }
    const profile = getAircraftById(nextId);
    setFieldsTouched({ pax: true, cargo: true, ci: true });
    onChange({
      ...input,
      aircraftId: nextId,
      paxCount: Math.min(profile.maxPax, Math.round(profile.maxPax * 0.82)),
      cargoKg: Math.round(profile.maxCargoKg * 0.3),
      costIndex: profile.typicalCostIndex,
    });
  };

  const isAltnTooFar = altnDistanceNm !== null && altnDistanceNm > MAX_NORMAL_ALTN_NM;
  const nearestSuggestion = alternateSuggestions[0] || null;

  return (
    <div className="w-full min-w-0">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="bg-white border border-[#D8E0EA] rounded-lg p-4 sm:p-6"
      >
        {/* Route Selection: DEP <-> ARR */}
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 sm:gap-4 items-end">
          <AirportInput
            id="dep-icao"
            label={copy.depLabel}
            infoKey="depArr"
            value={input.depIcao}
            placeholder={copy.depPlaceholder}
            onChange={(val) => handleAirportChange('depIcao', val)}
          />

          <button
            type="button"
            onClick={handleSwap}
            title={copy.swapTitle}
            aria-label={copy.swapTitle}
            className="h-10 w-full sm:w-10 px-3 rounded-md border border-[#D8E0EA] bg-[#F4F6F9] text-[#526071] hover:text-[#0F1B2D] hover:bg-[#EDF1F6] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <AirportInput
            id="arr-icao"
            label={copy.arrLabel}
            infoKey="depArr"
            value={input.arrIcao}
            placeholder={copy.arrPlaceholder}
            onChange={(val) => handleAirportChange('arrIcao', val)}
          />
        </div>

        {/* Alternate Airport & Auto-suggestions */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <AirportInput
            id="altn-icao"
            label={copy.altnLabel}
            infoKey="alternate"
            value={input.altnIcao}
            placeholder={copy.altnPlaceholder}
            optional
            onChange={(val) => updateField('altnIcao', val)}
          />

          {alternateSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs md:pb-2.5 min-w-0">
              <span className="text-[#526071] font-medium">{copy.suggestedAlternate}</span>
              {alternateSuggestions.map((sug) => {
                const selected = input.altnIcao.toUpperCase() === sug.icao;
                return (
                  <button
                    key={sug.icao}
                    type="button"
                    onClick={() => updateField('altnIcao', sug.icao)}
                    className={`font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'text-[#0F1B2D] underline underline-offset-2'
                        : 'text-[#1D4ED8] hover:text-[#1E40AF] hover:underline'
                    }`}
                  >
                    <span className="font-mono">{sug.icao}</span>{' '}
                    <span className="text-[#526071] font-normal">
                      ({sug.city} · {sug.distNm} NM)
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Far-away alternate distance warning */}
        {isAltnTooFar && (
          <div className="mt-3 px-3.5 py-2.5 rounded-md border border-[#FDE68A] bg-[#FFF7ED] text-[#B45309] text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {copy.altnTooFarLead} (<strong className="font-mono">{input.altnIcao}</strong>){' '}
                {copy.altnTooFarMid}{' '}
                <strong className="font-mono tabular-nums">{altnDistanceNm} NM</strong>{' '}
                {copy.altnTooFarTail}
              </span>
            </div>
            {nearestSuggestion && (
              <button
                type="button"
                onClick={() => updateField('altnIcao', nearestSuggestion.icao)}
                className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 whitespace-nowrap cursor-pointer"
              >
                {copy.pickNearest(nearestSuggestion.icao, nearestSuggestion.distNm)}
              </button>
            )}
          </div>
        )}

        {/* Airline, Flight Number, Callsign & Simulator (2x2 on tablet/desktop, 1 col on mobile) */}
        <div className="mt-6 pt-5 border-t border-[#EDF1F6] grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="min-w-0">
            <label htmlFor="airline-select" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.airlineLabel}</span>
              <InfoPopover termKey="airline" />
            </label>
            <select
              id="airline-select"
              value={input.airlineId}
              onChange={(e) => handleAirlineChange(e.target.value)}
              className={`w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white text-sm focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                input.airlineId ? 'text-[#0F1B2D]' : 'text-[#8492A6]'
              }`}
            >
              <option value="">{copy.selectPlaceholder}</option>
              {AIRLINE_PROFILES.map((al) => (
                <option key={al.id} value={al.id} className="text-[#0F1B2D]">
                  {getLocalizedAirlineName(al, locale, copy.customAirlineName)}
                  {al.icao ? ` (${al.icao} / ${al.iata})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="simulator" className="block text-xs font-medium text-[#526071] mb-1.5">
              {copy.simulatorLabel}
            </label>
            <select
              id="simulator"
              value={input.simulator}
              onChange={(e) => updateField('simulator', e.target.value as FlightPlanInput['simulator'])}
              className={`w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white text-sm focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                input.simulator ? 'text-[#0F1B2D]' : 'text-[#8492A6]'
              }`}
            >
              <option value="">{copy.selectPlaceholder}</option>
              <option value="X-Plane 11" className="text-[#0F1B2D]">X-Plane 11</option>
              <option value="X-Plane 12" className="text-[#0F1B2D]">X-Plane 12</option>
              <option value="MSFS 2020/2024" className="text-[#0F1B2D]">MSFS 2020/2024</option>
              <option value="Prepar3D" className="text-[#0F1B2D]">Prepar3D</option>
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="flight-number" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.flightNumberLabel}</span>
              <InfoPopover termKey="flightNumber" />
            </label>
            <div className="flex gap-1.5">
              <input
                id="flight-number"
                type="text"
                value={input.flightNumber}
                onChange={(e) =>
                  updateField('flightNumber', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))
                }
                placeholder={copy.flightNumberPlaceholder}
                className="w-full min-w-0 h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm font-medium text-[#0F1B2D] placeholder:font-sans placeholder:font-normal placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
              <button
                type="button"
                onClick={handleRegenerateFlightNumber}
                title={copy.randomFlightNumberTitle}
                aria-label={copy.randomFlightNumberTitle}
                className="h-10 w-10 rounded-md border border-[#D8E0EA] bg-[#F4F6F9] hover:bg-[#EDF1F6] text-[#526071] hover:text-[#0F1B2D] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Dices className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="min-w-0">
            <label htmlFor="callsign" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.callsignLabel}</span>
              <InfoPopover termKey="callsign" />
            </label>
            <div className="flex gap-1.5">
              <input
                id="callsign"
                type="text"
                value={input.callsign}
                onChange={(e) =>
                  updateField('callsign', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))
                }
                placeholder={copy.callsignPlaceholder}
                className="w-full min-w-0 h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm font-medium text-[#0F1B2D] placeholder:font-sans placeholder:font-normal placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
              <button
                type="button"
                onClick={handleRegenerateCallsign}
                title={copy.randomCallsignTitle}
                aria-label={copy.randomCallsignTitle}
                className="h-10 w-10 rounded-md border border-[#D8E0EA] bg-[#F4F6F9] hover:bg-[#EDF1F6] text-[#526071] hover:text-[#0F1B2D] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Dices className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Aircraft Row */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="min-w-0">
            <label htmlFor="aircraft-select" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.aircraftLabel}</span>
              <InfoPopover termKey="aircraft" />
            </label>
            <select
              id="aircraft-select"
              value={input.aircraftId}
              onChange={(e) => handleAircraftChange(e.target.value)}
              className={`w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white text-sm focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                input.aircraftId ? 'text-[#0F1B2D]' : 'text-[#8492A6]'
              }`}
            >
              <option value="">{copy.selectPlaceholder}</option>
              {AIRCRAFT_PROFILES.map((ac) => (
                <option key={ac.id} value={ac.id} className="text-[#0F1B2D]">
                  {ac.name} ({ac.icao})
                </option>
              ))}
            </select>
          </div>

          {(aircraft || (airline && airline.id !== 'custom')) && (
            <div className="text-xs text-[#526071] font-mono tabular-nums md:pb-2.5 leading-relaxed min-w-0">
              {aircraft && (
                <span>
                  MZFW {formatWeight(aircraft.mzfwKg, unit)} · MTOW {formatWeight(aircraft.mtowKg, unit)} · Max {aircraft.maxPax} PAX
                </span>
              )}
              {aircraft && airline && airline.id !== 'custom' && <span> · </span>}
              {airline && airline.id !== 'custom' && (
                <span className="font-sans">
                  {copy.radioLabel}{' '}
                  <strong className="font-mono text-[#0F1B2D]">{airline.radioCallsign}</strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Payload & Performance Inputs (1 col phone, 2 cols tablet, 3 cols desktop) */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          <div className="min-w-0">
            <label htmlFor="pax-count" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.paxLabel}</span>
              <InfoPopover termKey="pax" />
            </label>
            <input
              id="pax-count"
              type="number"
              min={0}
              max={aircraft?.maxPax ?? 500}
              placeholder="—"
              value={fieldsTouched.pax ? input.paxCount : ''}
              onChange={(e) => {
                const raw = e.target.value;
                setFieldsTouched((prev) => ({ ...prev, pax: raw !== '' }));
                const max = aircraft?.maxPax ?? 500;
                updateField('paxCount', raw === '' ? 0 : Math.max(0, Math.min(max, Number(raw) || 0)));
              }}
              className="w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums text-[#0F1B2D] placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="cargo-kg" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.cargoLabel}</span>
              <InfoPopover termKey="cargo" />
            </label>
            <input
              id="cargo-kg"
              type="number"
              min={0}
              max={aircraft?.maxCargoKg ?? 50000}
              step={100}
              placeholder="—"
              value={fieldsTouched.cargo ? input.cargoKg : ''}
              onChange={(e) => {
                const raw = e.target.value;
                setFieldsTouched((prev) => ({ ...prev, cargo: raw !== '' }));
                const max = aircraft?.maxCargoKg ?? 50000;
                updateField('cargoKg', raw === '' ? 0 : Math.max(0, Math.min(max, Number(raw) || 0)));
              }}
              className="w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums text-[#0F1B2D] placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="cost-index" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.costIndexLabel}</span>
              <InfoPopover termKey="costIndex" align="center" />
            </label>
            <input
              id="cost-index"
              type="number"
              min={0}
              max={120}
              placeholder="—"
              value={fieldsTouched.ci ? input.costIndex : ''}
              onChange={(e) => {
                const raw = e.target.value;
                setFieldsTouched((prev) => ({ ...prev, ci: raw !== '' }));
                updateField('costIndex', raw === '' ? 0 : Math.max(0, Math.min(120, Number(raw) || 0)));
              }}
              className="w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums text-[#0F1B2D] placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="cont-pct" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.contingencyLabel}</span>
              <InfoPopover termKey="contingency" />
            </label>
            <select
              id="cont-pct"
              value={input.contingencyPercent}
              onChange={(e) => updateField('contingencyPercent', Number(e.target.value))}
              className={`w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums focus:outline-none focus:border-[#1D4ED8] ${
                input.contingencyPercent ? 'text-[#0F1B2D]' : 'font-sans text-[#8492A6]'
              }`}
            >
              <option value={0} className="font-sans">{copy.selectPlaceholder}</option>
              <option value={3} className="text-[#0F1B2D]">{copy.contingencyOption(3)}</option>
              <option value={5} className="text-[#0F1B2D]">{copy.contingencyOption(5, true)}</option>
              <option value={10} className="text-[#0F1B2D]">{copy.contingencyOption(10)}</option>
              <option value={15} className="text-[#0F1B2D]">{copy.contingencyOption(15)}</option>
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="std-utc" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.stdUtcLabel}</span>
              <InfoPopover termKey="stdUtc" align="center" />
            </label>
            <input
              id="std-utc"
              type="time"
              value={input.departureTimeUtc ? input.departureTimeUtc.replace('Z', '') : ''}
              onChange={(e) => updateField('departureTimeUtc', e.target.value ? `${e.target.value}Z` : '')}
              className="w-full h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums text-[#0F1B2D] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="airac-cycle" className="flex items-center text-xs font-medium text-[#526071] mb-1.5">
              <span>{copy.airacLabel}</span>
              <InfoPopover termKey="airac" align="right" />
            </label>
            {(() => {
              const rawAirac = input.airacCycle ?? DEFAULT_AIRAC_CYCLE;
              const isPreset = AIRAC_PRESET_OPTIONS.some((opt) => opt.code === rawAirac);
              const valid = isValidAiracCycle(rawAirac);
              const meta = valid ? getAiracMetadata(rawAirac) : null;
              return (
                <div className="space-y-1">
                  <div className="flex gap-1.5">
                    <select
                      id="airac-cycle"
                      value={isPreset ? rawAirac : '__custom__'}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__custom__') {
                          updateField('airacCycle', isPreset ? '' : rawAirac);
                        } else {
                          updateField('airacCycle', normalizeAiracCycle(val));
                        }
                      }}
                      className="w-full min-w-0 h-10 px-3 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums text-[#0F1B2D] focus:outline-none focus:border-[#1D4ED8]"
                    >
                      {AIRAC_PRESET_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code} className="text-[#0F1B2D]">
                          {opt.label[locale]}
                        </option>
                      ))}
                      <option value="__custom__" className="font-sans text-[#0F1B2D]">
                        {copy.airacCustomOption}
                      </option>
                    </select>

                    {!isPreset && (
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={copy.airacLabel}
                        value={rawAirac}
                        maxLength={4}
                        placeholder={copy.airacCustomPlaceholder}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                          updateField('airacCycle', digits);
                        }}
                        className="w-24 shrink-0 h-10 px-2.5 rounded-md border border-[#D8E0EA] bg-white font-mono text-sm tabular-nums text-[#0F1B2D] placeholder:font-sans placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    )}
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-[#526071] truncate">
                    {meta
                      ? `${meta.effectiveStart} – ${meta.effectiveEnd}`
                      : copy.airacInvalidHint}
                  </p>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Validation / Server Error */}
        {error && (
          <div className="mt-5 p-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Footer Submit Row */}
        <div className="mt-6 pt-5 border-t border-[#EDF1F6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#526071] font-mono tabular-nums min-h-[16px]">
            {previewDistanceNm !== null && (
              <span>
                {copy.greatCircleLabel}{' '}
                <strong className="text-[#0F1B2D]">
                  {previewDistanceNm.toLocaleString(copy.numberLocale)} NM
                </strong>
                {aircraft && (
                  <>
                    {' · '}
                    {copy.estFlightLabel}{' '}
                    <strong className="text-[#0F1B2D]">
                      ~{Math.round((previewDistanceNm / aircraft.cruiseTasKts) * 60 + 18)} {copy.minutesUnit}
                    </strong>
                  </>
                )}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-10 px-5 sm:min-w-[180px] rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{copy.generatingBtn}</span>
              </>
            ) : (
              <span>{copy.generateBtn}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
