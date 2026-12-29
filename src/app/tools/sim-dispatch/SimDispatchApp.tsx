"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  History,
  ListChecks,
  Map as MapIcon,
  PlaneTakeoff,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import type { Locale } from "@/lib/i18n";
import { getAircraftById } from "./data/aircraft";
import { getAirlineById } from "./data/airlines";
import { DEFAULT_AIRAC_CYCLE, normalizeAiracCycle } from "./data/airac";
import { findCatalogAirport } from "./data/airports";
import {
  buildComputedWaypoints,
  calculateFuelAndWeight,
  computeWindComponents,
} from "./utils/flightMath";
import {
  loadActiveBriefingId,
  loadSavedBriefings,
  loadWeightUnit,
  saveActiveBriefingId,
  saveBriefingsList,
  saveWeightUnit,
} from "./utils/storage";
import type {
  AirportInfo,
  AirportWeather,
  AppTab,
  DispatchAIResult,
  FlightBriefing,
  FlightPlanInput,
  WeightUnit,
} from "./types/aviation";
import { FlightPlanner } from "./components/FlightPlanner";
import { OfpOverview } from "./components/OfpOverview";
import { RouteMapView } from "./components/RouteMapView";
import { ChecklistAtcView } from "./components/ChecklistAtcView";
import { SavedHistoryView } from "./components/SavedHistoryView";
import "./sim-dispatch.css";

const DEFAULT_INPUT: FlightPlanInput = {
  airlineId: "",
  radioCallsign: "",
  callsign: "",
  flightNumber: "",
  depIcao: "",
  arrIcao: "",
  altnIcao: "",
  aircraftId: "",
  paxCount: 0,
  cargoKg: 0,
  costIndex: 0,
  contingencyPercent: 0,
  extraFuelKg: 0,
  taxiMinutes: 18,
  departureTimeUtc: "",
  simulator: "",
  airacCycle: DEFAULT_AIRAC_CYCLE,
};

const APP_COPY: Record<
  Locale,
  {
    tabs: Record<AppTab, string>;
    prevTabsAria: string;
    nextTabsAria: string;
    newBriefing: string;
    noActivePlan: string;
    noActivePlanDesc: (section: string) => string;
    backToPlanner: string;
    errIcao: string;
    errSameAirport: string;
    errAltn: string;
    errAircraft: string;
    errSimulator: string;
    errContingency: string;
    errAirportNotFound: (icao: string) => string;
    errWeather: string;
    errDispatch: string;
    errUnexpected: string;
    cloudsUnavailable: string;
    wxFallback: string;
    toastPrepared: (dep: string, arr: string) => string;
    toastWxUpdated: string;
    toastWxFailed: string;
    toastAltnUpdated: (icao: string, nm: number) => string;
    toastAltnFailed: string;
    toastAiracUpdated: (cycle: string) => string;
    toastAiracFailed: string;
    toastSaved: string;
    toastDeleted: string;
    simDisclaimer: string;
  }
> = {
  en: {
    tabs: {
      planner: "Planner",
      ofp: "OFP Brief",
      map: "Route Map",
      checklist: "Checklist & ATC",
      history: "History",
    },
    prevTabsAria: "Previous tabs",
    nextTabsAria: "Next tabs",
    newBriefing: "New Briefing",
    noActivePlan: "No active flight plan",
    noActivePlanDesc: (section) => `Generate a flight plan first to view ${section}.`,
    backToPlanner: "Go to Planner",
    errIcao: "Please enter valid 4-character departure and arrival ICAO codes.",
    errSameAirport: "Departure and arrival airports cannot be the same.",
    errAltn: "Alternate (ALTN) ICAO code must be 4 characters or left blank.",
    errAircraft: "Please select an aircraft profile.",
    errSimulator: "Please select a simulator.",
    errContingency: "Please select a contingency fuel percentage.",
    errAirportNotFound: (icao) => `Airport ${icao} could not be found.`,
    errWeather: "Could not reach live METAR/TAF service.",
    errDispatch: "Could not generate dispatch briefing.",
    errUnexpected: "An unexpected error occurred.",
    cloudsUnavailable: "No data",
    wxFallback: "Live weather data unavailable for this station.",
    toastPrepared: (dep, arr) => `${dep} → ${arr} briefing generated`,
    toastWxUpdated: "Live METAR/TAF updated",
    toastWxFailed: "Failed to refresh weather.",
    toastAltnUpdated: (icao, nm) => `Alternate updated to ${icao} (${nm} NM)`,
    toastAltnFailed: "Failed to update alternate airport.",
    toastAiracUpdated: (cycle) => `NavData updated to AIRAC ${cycle}`,
    toastAiracFailed: "Failed to switch AIRAC cycle.",
    toastSaved: "Flight plan saved",
    toastDeleted: "Saved plan deleted",
    simDisclaimer: "For flight simulation use only.",
  },
  tr: {
    tabs: {
      planner: "Planlayıcı",
      ofp: "OFP Özet",
      map: "Harita",
      checklist: "Kontrol & ATC",
      history: "Geçmiş",
    },
    prevTabsAria: "Sekmeleri sola kaydır",
    nextTabsAria: "Sekmeleri sağa kaydır",
    newBriefing: "Yeni Briefing",
    noActivePlan: "Aktif uçuş planı yok",
    noActivePlanDesc: (section) => `${section} için önce bir uçuş planı oluşturun.`,
    backToPlanner: "Planlayıcıya Dön",
    errIcao: "Lütfen 4 harfli kalkış ve varış ICAO kodlarını girin.",
    errSameAirport: "Kalkış ve varış havalimanları aynı olamaz.",
    errAltn: "Yedek meydan (ALTN) kodu 4 karakterli olmalı veya boş bırakılmalıdır.",
    errAircraft: "Lütfen bir uçak seçin.",
    errSimulator: "Lütfen bir simülatör seçin.",
    errContingency: "Lütfen Contingency yüzdesini seçin.",
    errAirportNotFound: (icao) => `${icao} havalimanı bulunamadı.`,
    errWeather: "Canlı METAR/TAF servisine ulaşılamadı.",
    errDispatch: "Dispatcher briefing oluşturulamadı.",
    errUnexpected: "Beklenmeyen bir hata oluştu.",
    cloudsUnavailable: "Veri alınamadı",
    wxFallback: "Bu meydan için canlı hava durumu bilgisi alınamadı.",
    toastPrepared: (dep, arr) => `${dep} → ${arr} briefing hazırlandı`,
    toastWxUpdated: "Canlı METAR/TAF verileri güncellendi",
    toastWxFailed: "Hava durumu yenilenemedi.",
    toastAltnUpdated: (icao, nm) => `Yedek meydan ${icao} (${nm} NM) olarak güncellendi`,
    toastAltnFailed: "Yedek meydan güncellenemedi.",
    toastAiracUpdated: (cycle) => `NavData AIRAC ${cycle} olarak güncellendi`,
    toastAiracFailed: "AIRAC döngüsü değiştirilemedi.",
    toastSaved: "Uçuş planı kaydedildi",
    toastDeleted: "Kayıtlı plan silindi",
    simDisclaimer: "Yalnızca uçuş simülasyonu içindir.",
  },
  de: {
    tabs: {
      planner: "Planer",
      ofp: "OFP-Übersicht",
      map: "Routenkarte",
      checklist: "Checkliste & ATC",
      history: "Verlauf",
    },
    prevTabsAria: "Tabs nach links",
    nextTabsAria: "Tabs nach rechts",
    newBriefing: "Neues Briefing",
    noActivePlan: "Kein aktiver Flugplan",
    noActivePlanDesc: (section) => `Erstelle zuerst einen Flugplan für ${section}.`,
    backToPlanner: "Zum Planer",
    errIcao: "Bitte gültige 4-stellige Abflug- und Ziel-ICAO-Codes eingeben.",
    errSameAirport: "Abflug- und Zielflughafen dürfen nicht identisch sein.",
    errAltn: "Der Ausweichflughafen (ALTN) muss 4 Zeichen haben oder leer sein.",
    errAircraft: "Bitte wähle ein Flugzeugprofil.",
    errSimulator: "Bitte wähle einen Simulator.",
    errContingency: "Bitte wähle einen Contingency-Prozentsatz.",
    errAirportNotFound: (icao) => `Flughafen ${icao} wurde nicht gefunden.`,
    errWeather: "Live-METAR/TAF-Dienst nicht erreichbar.",
    errDispatch: "Dispatch-Briefing konnte nicht erstellt werden.",
    errUnexpected: "Ein unerwarteter Fehler ist aufgetreten.",
    cloudsUnavailable: "Keine Daten",
    wxFallback: "Keine Live-Wetterdaten für diese Station verfügbar.",
    toastPrepared: (dep, arr) => `${dep} → ${arr} Briefing erstellt`,
    toastWxUpdated: "Live-METAR/TAF aktualisiert",
    toastWxFailed: "Wetter konnte nicht aktualisiert werden.",
    toastAltnUpdated: (icao, nm) => `Alternate auf ${icao} (${nm} NM) aktualisiert`,
    toastAltnFailed: "Ausweichflughafen konnte nicht aktualisiert werden.",
    toastAiracUpdated: (cycle) => `NavData auf AIRAC ${cycle} umgestellt`,
    toastAiracFailed: "AIRAC-Zyklus konnte nicht geändert werden.",
    toastSaved: "Flugplan gespeichert",
    toastDeleted: "Gespeicherter Plan gelöscht",
    simDisclaimer: "Nur für Flugsimulationen bestimmt.",
  },
};

export default function SimDispatchApp() {
  const { locale, t } = useLanguage();
  const copy = APP_COPY[locale];

  const [activeTab, setActiveTab] = useState<AppTab>("planner");
  const [unit, setUnit] = useState<WeightUnit>(() => loadWeightUnit());
  const [savedBriefings, setSavedBriefings] = useState<FlightBriefing[]>(() => loadSavedBriefings());
  const [input, setInput] = useState<FlightPlanInput>(DEFAULT_INPUT);
  const [briefing, setBriefing] = useState<FlightBriefing | null>(() => {
    const saved = loadSavedBriefings();
    const activeId = loadActiveBriefingId();
    if (activeId) {
      const found = saved.find((b) => b.id === activeId);
      if (found) return found;
    }
    return null;
  });

  const [generating, setGenerating] = useState(false);
  const [refreshingWeather, setRefreshingWeather] = useState(false);
  const [switchingAlternate, setSwitchingAlternate] = useState(false);
  const [switchingAirac, setSwitchingAirac] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingDeleteBriefing, setPendingDeleteBriefing] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const tabItems = [
    ["planner", PlaneTakeoff, copy.tabs.planner],
    ["ofp", FileText, copy.tabs.ofp],
    ["map", MapIcon, copy.tabs.map],
    ["checklist", ListChecks, copy.tabs.checklist],
    ["history", History, copy.tabs.history],
  ] as const;

  const tabListRef = useRef<HTMLDivElement>(null);
  const [tabScrollState, setTabScrollState] = useState({
    hasOverflow: false,
    canLeft: false,
    canRight: false,
  });

  const syncTabScrollState = useCallback(() => {
    const el = tabListRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setTabScrollState({
      hasOverflow: maxScroll > 2,
      canLeft: el.scrollLeft > 2,
      canRight: maxScroll - el.scrollLeft > 2,
    });
  }, []);

  useEffect(() => {
    syncTabScrollState();
    const el = tabListRef.current;
    if (!el) return;
    const ro = new ResizeObserver(syncTabScrollState);
    ro.observe(el);
    window.addEventListener("resize", syncTabScrollState);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncTabScrollState);
    };
  }, [syncTabScrollState, locale]);

  useEffect(() => {
    const el = tabListRef.current;
    const activeBtn = el?.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (el && activeBtn) {
      const targetLeft = activeBtn.offsetLeft - (el.clientWidth - activeBtn.clientWidth) / 2;
      el.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
      const timer = setTimeout(syncTabScrollState, 220);
      return () => clearTimeout(timer);
    }
  }, [activeTab, syncTabScrollState]);

  const activeTabIndex = tabItems.findIndex(([key]) => key === activeTab);

  const handleTabArrow = (direction: -1 | 1) => {
    const el = tabListRef.current;
    if (el && tabScrollState.hasOverflow) {
      el.scrollBy({ left: direction * 200, behavior: "smooth" });
      setTimeout(syncTabScrollState, 220);
      return;
    }
    const nextIdx = activeTabIndex + direction;
    if (nextIdx >= 0 && nextIdx < tabItems.length) {
      setActiveTab(tabItems[nextIdx][0]);
    }
  };

  const canStepLeft = tabScrollState.hasOverflow ? tabScrollState.canLeft : activeTabIndex > 0;
  const canStepRight = tabScrollState.hasOverflow
    ? tabScrollState.canRight
    : activeTabIndex < tabItems.length - 1;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const makeFallbackWeather = (icao: string, errMsg?: string): AirportWeather => ({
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
    cloudsSummary: copy.cloudsUnavailable,
    tempC: null,
    dewpointC: null,
    qnhHpa: null,
    wxString: null,
    obsTime: null,
    decodedSummaryTr: errMsg || copy.wxFallback,
    error: errMsg,
  });

  const resolveAirport = async (icaoRaw: string): Promise<AirportInfo> => {
    const icao = icaoRaw.trim().toUpperCase();
    const fromCatalog = findCatalogAirport(icao);
    if (fromCatalog) return fromCatalog;

    const res = await fetch(`/api/sim-dispatch/airport-info?icao=${encodeURIComponent(icao)}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      throw new Error(data?.error || copy.errAirportNotFound(icao));
    }
    return data as AirportInfo;
  };

  const fetchWeatherStations = async (ids: string[]): Promise<Record<string, AirportWeather>> => {
    const uniqueIds = Array.from(new Set(ids.map((s) => s.toUpperCase()).filter(Boolean)));
    const res = await fetch(
      `/api/sim-dispatch/weather?ids=${encodeURIComponent(uniqueIds.join(","))}&locale=${locale}`
    );
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.stations) {
      throw new Error(data?.error || copy.errWeather);
    }
    const map: Record<string, AirportWeather> = {};
    for (const st of data.stations as AirportWeather[]) {
      map[st.icao.toUpperCase()] = st;
    }
    return map;
  };

  const handleUnitChange = (next: WeightUnit) => {
    setUnit(next);
    saveWeightUnit(next);
  };

  const handleGenerateBriefing = async () => {
    const depCode = input.depIcao.trim().toUpperCase();
    const arrCode = input.arrIcao.trim().toUpperCase();
    const altnCode = input.altnIcao.trim().toUpperCase();

    if (!/^[A-Z0-9]{4}$/.test(depCode) || !/^[A-Z0-9]{4}$/.test(arrCode)) {
      setError(copy.errIcao);
      return;
    }
    if (depCode === arrCode) {
      setError(copy.errSameAirport);
      return;
    }
    if (altnCode && !/^[A-Z0-9]{4}$/.test(altnCode)) {
      setError(copy.errAltn);
      return;
    }
    if (!input.aircraftId) {
      setError(copy.errAircraft);
      return;
    }
    if (!input.simulator) {
      setError(copy.errSimulator);
      return;
    }
    if (!input.contingencyPercent) {
      setError(copy.errContingency);
      return;
    }

    setError(null);
    setGenerating(true);

    try {
      const aircraft = getAircraftById(input.aircraftId);

      const [depAirport, arrAirport, altnAirport] = await Promise.all([
        resolveAirport(depCode),
        resolveAirport(arrCode),
        altnCode ? resolveAirport(altnCode).catch(() => null) : Promise.resolve(null),
      ]);

      const stationIds = [depAirport.icao, arrAirport.icao];
      if (altnAirport) stationIds.push(altnAirport.icao);

      let weatherMap: Record<string, AirportWeather> = {};
      try {
        weatherMap = await fetchWeatherStations(stationIds);
      } catch (wxErr) {
        const msg = wxErr instanceof Error ? wxErr.message : copy.errWeather;
        weatherMap = {
          [depAirport.icao]: makeFallbackWeather(depAirport.icao, msg),
          [arrAirport.icao]: makeFallbackWeather(arrAirport.icao, msg),
        };
      }

      const depWeather = weatherMap[depAirport.icao] || makeFallbackWeather(depAirport.icao);
      const arrWeather = weatherMap[arrAirport.icao] || makeFallbackWeather(arrAirport.icao);
      const altnWeather = altnAirport
        ? weatherMap[altnAirport.icao] || makeFallbackWeather(altnAirport.icao)
        : null;

      const airline = input.airlineId ? getAirlineById(input.airlineId) : undefined;
      const airacCycle = normalizeAiracCycle(input.airacCycle);
      const dispatchRes = await fetch("/api/sim-dispatch/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          airacCycle,
          airlineName: airline?.name || "Custom",
          radioCallsign: input.radioCallsign || airline?.radioCallsign || input.callsign || "SIM",
          flightNumber: input.flightNumber || input.callsign || "SIM101",
          callsign: input.callsign.trim() || "SIM101",
          simulator: input.simulator,
          depAirport,
          arrAirport,
          altnAirport,
          aircraft,
          costIndex: input.costIndex,
          paxCount: input.paxCount,
          departureTimeUtc:
            input.departureTimeUtc ||
            (() => {
              const d = new Date();
              d.setMinutes(0, 0, 0);
              d.setHours(d.getHours() + 1);
              return `${String(d.getUTCHours()).padStart(2, "0")}:00Z`;
            })(),
          depWeather,
          arrWeather,
          altnWeather,
        }),
      });

      const dispatchData = await dispatchRes.json().catch(() => null);
      if (!dispatchRes.ok || !dispatchData?.dispatch) {
        throw new Error(dispatchData?.error || copy.errDispatch);
      }

      const dispatch: DispatchAIResult = dispatchData.dispatch;

      const cleanInput: FlightPlanInput = {
        ...input,
        depIcao: depAirport.icao,
        arrIcao: arrAirport.icao,
        altnIcao: altnAirport ? altnAirport.icao : "",
        callsign: input.callsign.trim() || "SIM101",
        airacCycle,
      };

      const fuelWeight = calculateFuelAndWeight(
        cleanInput,
        aircraft,
        depAirport,
        arrAirport,
        altnAirport,
        dispatch
      );

      const waypointsComputed = buildComputedWaypoints(
        depAirport,
        arrAirport,
        dispatch.waypoints,
        fuelWeight.groundSpeedKts
      );

      const depWindComponents = computeWindComponents(
        depAirport,
        dispatch.recommendedDepRunway,
        depWeather
      );
      const arrWindComponents = computeWindComponents(
        arrAirport,
        dispatch.recommendedArrRunway,
        arrWeather
      );

      const nextBriefing: FlightBriefing = {
        id: `${depAirport.icao}-${arrAirport.icao}-${Date.now()}`,
        createdAt: new Date().toISOString(),
        input: cleanInput,
        depAirport,
        arrAirport,
        altnAirport,
        aircraft,
        depWeather,
        arrWeather,
        altnWeather,
        dispatch,
        fuelWeight,
        waypointsComputed,
        depWindComponents,
        arrWindComponents,
        checklistState: {},
      };

      setInput(cleanInput);
      setBriefing(nextBriefing);
      setSavedBriefings((prev) => {
        const next = [nextBriefing, ...prev.filter((b) => b.id !== nextBriefing.id)].slice(0, 40);
        saveBriefingsList(next);
        return next;
      });
      saveActiveBriefingId(nextBriefing.id);
      setActiveTab("ofp");
      showToast(copy.toastPrepared(depAirport.icao, arrAirport.icao));
    } catch (err) {
      const msg = err instanceof Error ? err.message : copy.errUnexpected;
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const syncSavedIfPresent = (updated: FlightBriefing) => {
    setSavedBriefings((prev) => {
      const idx = prev.findIndex((item) => item.id === updated.id);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = updated;
      saveBriefingsList(next);
      return next;
    });
  };

  const handleAdjustInput = (patch: Partial<FlightPlanInput>) => {
    if (!briefing) return;
    const nextInput = { ...briefing.input, ...patch };
    const fuelWeight = calculateFuelAndWeight(
      nextInput,
      briefing.aircraft,
      briefing.depAirport,
      briefing.arrAirport,
      briefing.altnAirport,
      briefing.dispatch
    );
    const updated: FlightBriefing = { ...briefing, input: nextInput, fuelWeight };
    setInput(nextInput);
    setBriefing(updated);
    syncSavedIfPresent(updated);
  };

  const handleRefreshWeather = async () => {
    if (!briefing) return;
    setRefreshingWeather(true);
    try {
      const ids = [briefing.depAirport.icao, briefing.arrAirport.icao];
      if (briefing.altnAirport) ids.push(briefing.altnAirport.icao);
      const map = await fetchWeatherStations(ids);
      const depWeather = map[briefing.depAirport.icao] || briefing.depWeather;
      const arrWeather = map[briefing.arrAirport.icao] || briefing.arrWeather;
      const altnWeather = briefing.altnAirport
        ? map[briefing.altnAirport.icao] || briefing.altnWeather
        : null;
      const depWindComponents = computeWindComponents(
        briefing.depAirport,
        briefing.dispatch.recommendedDepRunway,
        depWeather
      );
      const arrWindComponents = computeWindComponents(
        briefing.arrAirport,
        briefing.dispatch.recommendedArrRunway,
        arrWeather
      );
      const updated: FlightBriefing = {
        ...briefing,
        depWeather,
        arrWeather,
        altnWeather,
        depWindComponents,
        arrWindComponents,
      };
      setBriefing(updated);
      syncSavedIfPresent(updated);
      showToast(copy.toastWxUpdated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : copy.toastWxFailed);
    } finally {
      setRefreshingWeather(false);
    }
  };

  const handleSwitchAlternate = async (nextAltnIcao: string) => {
    if (!briefing) return;
    setSwitchingAlternate(true);
    try {
      const nextAltn = await resolveAirport(nextAltnIcao);
      let nextAltnWeather: AirportWeather | null = null;
      try {
        const map = await fetchWeatherStations([nextAltn.icao]);
        nextAltnWeather = map[nextAltn.icao] || makeFallbackWeather(nextAltn.icao);
      } catch {
        nextAltnWeather = makeFallbackWeather(nextAltn.icao);
      }

      const nextInput: FlightPlanInput = { ...briefing.input, altnIcao: nextAltn.icao };
      const fuelWeight = calculateFuelAndWeight(
        nextInput,
        briefing.aircraft,
        briefing.depAirport,
        briefing.arrAirport,
        nextAltn,
        briefing.dispatch
      );
      const updated: FlightBriefing = {
        ...briefing,
        input: nextInput,
        altnAirport: nextAltn,
        altnWeather: nextAltnWeather,
        fuelWeight,
      };
      setInput(nextInput);
      setBriefing(updated);
      syncSavedIfPresent(updated);
      showToast(copy.toastAltnUpdated(nextAltn.icao, fuelWeight.alternateDistanceNm));
    } catch (err) {
      showToast(err instanceof Error ? err.message : copy.toastAltnFailed);
    } finally {
      setSwitchingAlternate(false);
    }
  };

  const handleSwitchAirac = async (rawCycle: string) => {
    if (!briefing) return;
    const nextCycle = normalizeAiracCycle(rawCycle);
    const currentCycle = normalizeAiracCycle(briefing.input.airacCycle || briefing.dispatch.airacCycle);
    if (nextCycle === currentCycle) return;

    setSwitchingAirac(true);
    try {
      const airline = briefing.input.airlineId ? getAirlineById(briefing.input.airlineId) : undefined;
      const dispatchRes = await fetch("/api/sim-dispatch/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          airacCycle: nextCycle,
          airlineName: airline?.name || "Custom",
          radioCallsign:
            briefing.input.radioCallsign || airline?.radioCallsign || briefing.input.callsign || "SIM",
          flightNumber: briefing.input.flightNumber || briefing.input.callsign || "SIM101",
          callsign: briefing.input.callsign.trim() || "SIM101",
          simulator: briefing.input.simulator,
          depAirport: briefing.depAirport,
          arrAirport: briefing.arrAirport,
          altnAirport: briefing.altnAirport,
          aircraft: briefing.aircraft,
          costIndex: briefing.input.costIndex,
          paxCount: briefing.input.paxCount,
          departureTimeUtc: briefing.input.departureTimeUtc,
          depWeather: briefing.depWeather,
          arrWeather: briefing.arrWeather,
          altnWeather: briefing.altnWeather,
        }),
      });

      const dispatchData = await dispatchRes.json().catch(() => null);
      if (!dispatchRes.ok || !dispatchData?.dispatch) {
        throw new Error(dispatchData?.error || copy.toastAiracFailed);
      }

      const nextDispatch: DispatchAIResult = dispatchData.dispatch;
      const nextInput: FlightPlanInput = { ...briefing.input, airacCycle: nextCycle };
      const nextFuelWeight = calculateFuelAndWeight(
        nextInput,
        briefing.aircraft,
        briefing.depAirport,
        briefing.arrAirport,
        briefing.altnAirport,
        nextDispatch
      );
      const nextWaypoints = buildComputedWaypoints(
        briefing.depAirport,
        briefing.arrAirport,
        nextDispatch.waypoints,
        nextFuelWeight.groundSpeedKts
      );
      const updated: FlightBriefing = {
        ...briefing,
        input: nextInput,
        dispatch: nextDispatch,
        fuelWeight: nextFuelWeight,
        waypointsComputed: nextWaypoints,
      };
      setInput(nextInput);
      setBriefing(updated);
      syncSavedIfPresent(updated);
      showToast(copy.toastAiracUpdated(nextCycle));
    } catch (err) {
      showToast(err instanceof Error ? err.message : copy.toastAiracFailed);
    } finally {
      setSwitchingAirac(false);
    }
  };

  const handleSaveBriefing = () => {
    if (!briefing) return;
    setSavedBriefings((prev) => {
      const exists = prev.some((b) => b.id === briefing.id);
      const next = exists
        ? prev.map((b) => (b.id === briefing.id ? briefing : b))
        : [briefing, ...prev];
      saveBriefingsList(next);
      return next;
    });
    saveActiveBriefingId(briefing.id);
    showToast(copy.toastSaved);
  };

  const handleLoadBriefing = (item: FlightBriefing) => {
    setBriefing(item);
    setInput({
      ...item.input,
      airlineId: item.input.airlineId || "thy",
      airacCycle: normalizeAiracCycle(item.input.airacCycle || item.dispatch.airacCycle),
    });
    saveActiveBriefingId(item.id);
    setActiveTab("ofp");
  };

  const executeDeleteBriefing = (id: string) => {
    setSavedBriefings((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBriefingsList(next);
      return next;
    });
    if (briefing?.id === id) {
      saveActiveBriefingId(null);
    }
    showToast(copy.toastDeleted);
  };

  const handleDeleteBriefing = (id: string) => {
    const target = savedBriefings.find((b) => b.id === id);
    const label = target
      ? `${target.input.callsign || target.input.flightNumber || target.depAirport.icao} (${target.depAirport.icao} → ${target.arrAirport.icao})`
      : id;
    setPendingDeleteBriefing({ id, label });
  };

  const handleToggleChecklist = (itemId: string) => {
    if (!briefing) return;
    const updated: FlightBriefing = {
      ...briefing,
      checklistState: {
        ...briefing.checklistState,
        [itemId]: !briefing.checklistState[itemId],
      },
    };
    setBriefing(updated);
    syncSavedIfPresent(updated);
  };

  const handleResetChecklist = () => {
    if (!briefing) return;
    const updated: FlightBriefing = { ...briefing, checklistState: {} };
    setBriefing(updated);
    syncSavedIfPresent(updated);
  };

  const isSaved = Boolean(briefing && savedBriefings.some((b) => b.id === briefing.id));

  const renderEmptyBriefingState = (sectionName: string) => (
    <div className="mx-auto max-w-md rounded-lg border border-line bg-bg p-8 text-center">
      <Compass className="mx-auto mb-2.5 h-6 w-6 text-muted" />
      <h2 className="text-base font-semibold text-fg">{copy.noActivePlan}</h2>
      <p className="mt-1 text-xs text-muted">{copy.noActivePlanDesc(sectionName)}</p>
      <button
        type="button"
        onClick={() => setActiveTab("planner")}
        className="mt-4 inline-flex h-9 min-w-[128px] cursor-pointer items-center justify-center rounded-md bg-fg px-4 text-xs font-medium text-bg transition-opacity hover:opacity-90"
      >
        {copy.backToPlanner}
      </button>
    </div>
  );

  return (
    <div className="sim-dispatch-scope flex flex-col space-y-5 font-sans text-fg">
      {/* Arrow-navigated Tab Bar (matching PDF Tools, zero scrollbar) */}
      <div className="no-print flex items-center gap-1.5 border-b border-line pb-1">
        <button
          type="button"
          onClick={() => handleTabArrow(-1)}
          disabled={!canStepLeft}
          aria-label={copy.prevTabsAria}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft className="size-4" />
        </button>

        <div
          ref={tabListRef}
          onScroll={syncTabScrollState}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden"
        >
          {tabItems.map(([tabKey, Icon, label]) => {
            const isActive = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                id={`sim-tab-${tabKey}`}
                type="button"
                data-active={isActive ? "true" : "false"}
                onClick={() => setActiveTab(tabKey)}
                className={`flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  isActive
                    ? "border-fg font-medium text-fg"
                    : "border-transparent text-muted hover:text-fg"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleTabArrow(1)}
          disabled={!canStepRight}
          aria-label={copy.nextTabsAria}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {/* Main Content */}
      <div className="w-full min-w-0">
        {activeTab === "planner" && (
          <FlightPlanner
            input={input}
            unit={unit}
            loading={generating}
            error={error}
            onChange={setInput}
            onSubmit={handleGenerateBriefing}
          />
        )}

        {activeTab === "ofp" &&
          (briefing ? (
            <OfpOverview
              briefing={briefing}
              unit={unit}
              isSaved={isSaved}
              refreshingWeather={refreshingWeather}
              switchingAlternate={switchingAlternate}
              switchingAirac={switchingAirac}
              onUnitChange={handleUnitChange}
              onAdjustInput={handleAdjustInput}
              onRefreshWeather={handleRefreshWeather}
              onSwitchAlternate={handleSwitchAlternate}
              onSwitchAirac={handleSwitchAirac}
              onSaveBriefing={handleSaveBriefing}
              onOpenMap={() => setActiveTab("map")}
            />
          ) : (
            renderEmptyBriefingState(copy.tabs.ofp)
          ))}

        {activeTab === "map" &&
          (briefing ? (
            <RouteMapView briefing={briefing} />
          ) : (
            renderEmptyBriefingState(copy.tabs.map)
          ))}

        {activeTab === "checklist" &&
          (briefing ? (
            <ChecklistAtcView
              briefing={briefing}
              onToggleItem={handleToggleChecklist}
              onResetChecklist={handleResetChecklist}
            />
          ) : (
            renderEmptyBriefingState(copy.tabs.checklist)
          ))}

        {activeTab === "history" && (
          <SavedHistoryView
            items={savedBriefings}
            activeId={briefing?.id || null}
            unit={unit}
            onLoad={handleLoadBriefing}
            onDelete={handleDeleteBriefing}
            onNewPlan={() => setActiveTab("planner")}
          />
        )}
      </div>

      {/* Subtle simulator disclaimer */}
      <p className="no-print border-t border-line pt-4 text-center text-xs text-muted">
        {copy.simDisclaimer}
      </p>

      {/* Ephemeral toast feedback */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-md bg-fg px-4 py-2.5 text-xs font-medium text-bg">
          {toast}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteBriefing)}
        title={t.confirm.areYouSure}
        message={
          pendingDeleteBriefing
            ? t.confirm.deleteItemMessage(pendingDeleteBriefing.label)
            : ""
        }
        confirmLabel={t.confirm.deleteButton}
        cancelLabel={t.confirm.cancelButton}
        onConfirm={() => {
          if (pendingDeleteBriefing) {
            executeDeleteBriefing(pendingDeleteBriefing.id);
          }
          setPendingDeleteBriefing(null);
        }}
        onCancel={() => setPendingDeleteBriefing(null)}
      />
    </div>
  );
}
