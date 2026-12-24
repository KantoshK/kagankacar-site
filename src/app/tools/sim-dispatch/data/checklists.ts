import type { Locale } from '@/lib/i18n';
import type { ChecklistItem } from '../types/aviation';

export const CHECKLIST_PHASES = [
  'Cockpit Prep',
  'Before Start',
  'Taxi',
  'Before Takeoff',
  'Cruise',
  'Descent & Approach',
  'Shutdown',
] as const;

export type ChecklistPhaseId = (typeof CHECKLIST_PHASES)[number];

export interface LocalizedChecklistItem extends ChecklistItem {
  phaseId: ChecklistPhaseId;
}

const PHASE_LABELS: Record<Locale, Record<ChecklistPhaseId, string>> = {
  en: {
    'Cockpit Prep': 'Cockpit Prep',
    'Before Start': 'Before Start',
    Taxi: 'Taxi',
    'Before Takeoff': 'Before Takeoff',
    Cruise: 'Cruise',
    'Descent & Approach': 'Descent & Approach',
    Shutdown: 'Shutdown',
  },
  tr: {
    'Cockpit Prep': 'Kokpit Hazırlığı',
    'Before Start': 'Motor Öncesi',
    Taxi: 'Taksi',
    'Before Takeoff': 'Kalkış Öncesi',
    Cruise: 'Seyir',
    'Descent & Approach': 'Alçalma & Yaklaşma',
    Shutdown: 'Kapatma',
  },
  de: {
    'Cockpit Prep': 'Cockpit-Vorbereitung',
    'Before Start': 'Vor dem Anlassen',
    Taxi: 'Rollen (Taxi)',
    'Before Takeoff': 'Vor dem Start',
    Cruise: 'Reiseflug',
    'Descent & Approach': 'Sinkflug & Anflug',
    Shutdown: 'Abstellen',
  },
};

interface LocalizedChecklistDef {
  id: string;
  phaseId: ChecklistPhaseId;
  label: Record<Locale, string>;
  detail: Record<Locale, string>;
}

const CHECKLIST_DEFINITIONS: LocalizedChecklistDef[] = [
  // Cockpit Prep
  {
    id: 'cp-1',
    phaseId: 'Cockpit Prep',
    label: {
      en: 'Battery & External Power',
      tr: 'Batarya & External Power',
      de: 'Batterie & Außenstrom',
    },
    detail: {
      en: 'BAT ON, verify GND PWR connection and bus voltage.',
      tr: 'BAT ON, GND PWR bağlantısını ve voltajı kontrol et.',
      de: 'BAT ON, GND-PWR-Verbindung und Bordspannung prüfen.',
    },
  },
  {
    id: 'cp-2',
    phaseId: 'Cockpit Prep',
    label: {
      en: 'Nav & Emergency Lights',
      tr: 'Nav & Emergency Lights',
      de: 'Navigations- & Notbeleuchtung',
    },
    detail: {
      en: 'Position/Nav lights ON, Emergency Exit Lights ARMED.',
      tr: 'Position/Nav lights ON, Emergency Exit Lights ARMED.',
      de: 'Positions-/Nav-Lichter ON, Emergency Exit Lights ARMED.',
    },
  },
  {
    id: 'cp-3',
    phaseId: 'Cockpit Prep',
    label: {
      en: 'IRS / ADIRS Alignment',
      tr: 'IRS / ADIRS Hizalama',
      de: 'IRS / ADIRS Ausrichtung',
    },
    detail: {
      en: 'Select NAV mode and enter current gate coordinates in FMC/MCDU.',
      tr: 'NAV moduna al, mevcut kapı koordinatını FMC/MCDU’ya gir.',
      de: 'Auf NAV stellen und aktuelle Gate-Koordinaten ins FMC/MCDU eingeben.',
    },
  },
  {
    id: 'cp-4',
    phaseId: 'Cockpit Prep',
    label: {
      en: 'Fuel & Payload (ZFW/Block)',
      tr: 'Yakıt ve Yükleme (ZFW/Block)',
      de: 'Treibstoff & Zuladung (ZFW/Block)',
    },
    detail: {
      en: 'Load OFP Block Fuel, PAX, and Cargo figures into the aircraft.',
      tr: 'OFP üzerindeki Block Fuel, PAX ve Cargo değerlerini uçağa gir.',
      de: 'Block Fuel, PAX und Fracht aus dem OFP ins Flugzeug übernehmen.',
    },
  },
  {
    id: 'cp-5',
    phaseId: 'Cockpit Prep',
    label: {
      en: 'FMC/MCDU Route & PERF Entry',
      tr: 'FMC/MCDU Rota & PERF Girişi',
      de: 'FMC/MCDU Route & PERF-Eingabe',
    },
    detail: {
      en: 'Verify DEP/ARR, SID/STAR, Cruise FL, Cost Index, and V-Speeds.',
      tr: 'DEP/ARR, SID/STAR, Cruise FL, Cost Index ve V-Speeds kontrol et.',
      de: 'DEP/ARR, SID/STAR, Reiseflughöhe, Cost Index und V-Speeds prüfen.',
    },
  },
  {
    id: 'cp-6',
    phaseId: 'Cockpit Prep',
    label: {
      en: 'Altimeter & QNH Setting',
      tr: 'Altimetre & QNH Ayarı',
      de: 'Höhenmesser & QNH-Einstellung',
    },
    detail: {
      en: 'Set live METAR QNH on Captain, FO, and Standby altimeters.',
      tr: 'Canlı METAR QNH değerini Captain, FO ve Standby altimetreye gir.',
      de: 'Aktuellen METAR-QNH auf Captain-, FO- und Standby-Höhenmesser setzen.',
    },
  },

  // Before Start
  {
    id: 'bs-1',
    phaseId: 'Before Start',
    label: {
      en: 'Clearance & Squawk Code',
      tr: 'Clearance & Squawk Kodu',
      de: 'Freigabe & Squawk-Code',
    },
    detail: {
      en: 'Set ATC route clearance, initial climb altitude, and transponder code.',
      tr: 'ATC rota izni, ilk tırmanış irtifası ve transponder kodunu ayarla.',
      de: 'ATC-Streckenfreigabe, Anfangssteighöhe und Transpondercode einstellen.',
    },
  },
  {
    id: 'bs-2',
    phaseId: 'Before Start',
    label: {
      en: 'APU & Bleed Air',
      tr: 'APU & Bleed Air',
      de: 'APU & Zapfluft (Bleed Air)',
    },
    detail: {
      en: 'Start APU, APU Gen ON, Packs OFF prior to engine start.',
      tr: 'APU çalıştır, APU Gen ON, Packs OFF (motor çalıştırma öncesi).',
      de: 'APU starten, APU Gen ON, Packs OFF vor dem Triebwerksstart.',
    },
  },
  {
    id: 'bs-3',
    phaseId: 'Before Start',
    label: {
      en: 'Doors & Beacon Light',
      tr: 'Kapılar & Beacon Light',
      de: 'Türen & Beacon-Licht',
    },
    detail: {
      en: 'All cabin/cargo doors closed, chocks removed, Anti-Collision/Beacon ON.',
      tr: 'Tüm kapılar/kargo kapalı, Chocks serbest, Anti-Collision/Beacon ON.',
      de: 'Alle Kabinen-/Frachttüren geschlossen, Chocks entfernt, Beacon ON.',
    },
  },
  {
    id: 'bs-4',
    phaseId: 'Before Start',
    label: {
      en: 'Fuel Pumps & Parking Brake',
      tr: 'Yakıt Pompaları & Parking Brake',
      de: 'Treibstoffpumpen & Parkbremse',
    },
    detail: {
      en: 'Main fuel pumps ON, Parking Brake SET.',
      tr: 'Ana yakıt pompaları ON, Parking Brake SET.',
      de: 'Haupttreibstoffpumpen ON, Parkbremse SET.',
    },
  },

  // Taxi
  {
    id: 'tx-1',
    phaseId: 'Taxi',
    label: {
      en: 'Engine Parameters & Generators',
      tr: 'Motor Değerleri & Generatorler',
      de: 'Triebwerkswerte & Generatoren',
    },
    detail: {
      en: 'Engine N1/EGT stable, ENG GEN ON, APU OFF as required.',
      tr: 'Motor N1/EGT stabil, ENG GEN ON, APU OFF (gerekirse).',
      de: 'N1/EGT stabil, ENG GEN ON, APU nach Bedarf OFF.',
    },
  },
  {
    id: 'tx-2',
    phaseId: 'Taxi',
    label: {
      en: 'Flaps & Flight Controls',
      tr: 'Flaps & Flight Controls',
      de: 'Landeklappen & Flugsteuerung',
    },
    detail: {
      en: 'Set takeoff flaps and check full, free flight control deflection.',
      tr: 'Kalkış flap ayarı ve serbest kontrol yüzeyi testi (full deflection).',
      de: 'Startklappen setzen und volle, freie Ruderbewegung prüfen.',
    },
  },
  {
    id: 'tx-3',
    phaseId: 'Taxi',
    label: {
      en: 'Autobrake & Trim',
      tr: 'Autobrake & Trim',
      de: 'Autobrake & Trimmung',
    },
    detail: {
      en: 'Autobrake RTO/MAX, takeoff pitch trim set per FMC calculation.',
      tr: 'Autobrake RTO/MAX, kalkış trimi FMC değerinde.',
      de: 'Autobrake RTO/MAX, Starttrimmung gemäß FMC-Wert gesetzt.',
    },
  },
  {
    id: 'tx-4',
    phaseId: 'Taxi',
    label: {
      en: 'Taxi & Runway Turnoff Lights',
      tr: 'Taxi & Runway Turnoff Lights',
      de: 'Roll- & Runway-Turnoff-Lichter',
    },
    detail: {
      en: 'Taxi lights ON, assigned taxi route verified on airport chart.',
      tr: 'Taxi ışıkları ON, taksi güzergâhı harita üzerinden doğrulandı.',
      de: 'Taxi-Lichter ON, zugewiesenen Rollweg auf der Karte verifiziert.',
    },
  },

  // Before Takeoff
  {
    id: 'bt-1',
    phaseId: 'Before Takeoff',
    label: {
      en: 'TCAS & Transponder',
      tr: 'TCAS & Transponder',
      de: 'TCAS & Transponder',
    },
    detail: {
      en: 'Select TA/RA mode when entering the runway.',
      tr: 'TA/RA moduna al (pist girişinde).',
      de: 'Beim Einrollen auf die Piste auf TA/RA stellen.',
    },
  },
  {
    id: 'bt-2',
    phaseId: 'Before Takeoff',
    label: {
      en: 'Landing & Strobe Lights',
      tr: 'Landing & Strobe Lights',
      de: 'Lande- & Strobe-Lichter',
    },
    detail: {
      en: 'All landing and strobe lights ON.',
      tr: 'Tüm kalkış ve strobe ışıkları ON.',
      de: 'Alle Lande- und Strobe-Lichter ON.',
    },
  },
  {
    id: 'bt-3',
    phaseId: 'Before Takeoff',
    label: {
      en: 'Heading & V-Speeds Final Check',
      tr: 'Heading & V-Speeds Son Kontrol',
      de: 'Steuerkurs & V-Speeds Endkontrolle',
    },
    detail: {
      en: 'Runway heading set on HDG bug, V1/VR/V2 verified.',
      tr: 'Pist başlığı HDG bug üzerinde, V1/VR/V2 doğrulandı.',
      de: 'Pistenkurs am HDG-Bug gesetzt, V1/VR/V2 überprüft.',
    },
  },
  {
    id: 'bt-4',
    phaseId: 'Before Takeoff',
    label: {
      en: 'Cabin Ready / Anti-Ice',
      tr: 'Cabin Ready / Anti-Ice',
      de: 'Kabine bereit / Anti-Ice',
    },
    detail: {
      en: 'Cabin secured, Engine/Wing Anti-Ice ON if icing conditions exist.',
      tr: 'Kabin hazır, gerekiyorsa Engine/Wing Anti-Ice ON.',
      de: 'Kabine klar, Engine-/Wing-Anti-Ice bei Vereisungsgefahr ON.',
    },
  },

  // Cruise
  {
    id: 'cr-1',
    phaseId: 'Cruise',
    label: {
      en: 'Transition Altitude & STD',
      tr: 'Transition Altitude & STD',
      de: 'Übergangshöhe & STD',
    },
    detail: {
      en: 'At transition altitude switch QNH → STD (1013 hPa / 29.92 inHg).',
      tr: 'Geçiş irtifasında QNH → STD (1013 hPa / 29.92 inHg).',
      de: 'An der Übergangshöhe von QNH auf STD (1013 hPa / 29.92 inHg) wechseln.',
    },
  },
  {
    id: 'cr-2',
    phaseId: 'Cruise',
    label: {
      en: 'Fuel Balance & Progress Check',
      tr: 'Yakıt Dengesi & İlerleme Kontrolü',
      de: 'Treibstoffbalance & Fortschrittskontrolle',
    },
    detail: {
      en: 'Compare actual fuel remaining against OFP EFOB at each waypoint.',
      tr: 'OFP EFOB ile gerçek kalan yakıtı her waypoint’te karşılaştır.',
      de: 'Verbleibenden Treibstoff an jedem Wegpunkt mit dem OFP-EFOB vergleichen.',
    },
  },
  {
    id: 'cr-3',
    phaseId: 'Cruise',
    label: {
      en: 'Arrival METAR & STAR Planning',
      tr: 'Varış METAR & STAR Planlama',
      de: 'Ziel-METAR & STAR-Planung',
    },
    detail: {
      en: 'Recheck destination weather and active runway prior to TOD.',
      tr: 'TOD öncesinde güncel varış hava durumu ve aktif pisti tekrar kontrol et.',
      de: 'Vor dem TOD aktuelles Zielwetter und aktive Landebahn erneut prüfen.',
    },
  },

  // Descent & Approach
  {
    id: 'da-1',
    phaseId: 'Descent & Approach',
    label: {
      en: 'Arrival Briefing & ILS Frequency',
      tr: 'Arrival Briefing & ILS Frekansı',
      de: 'Anflug-Briefing & ILS-Frequenz',
    },
    detail: {
      en: 'Set ILS/RNAV approach frequency, final course, and Minimums (DA/MDA).',
      tr: 'ILS/RNAV yaklaşma frekansı, final course ve Minimums (DA/MDA) gir.',
      de: 'ILS/RNAV-Frequenz, Endanflugkurs und Minimums (DA/MDA) einstellen.',
    },
  },
  {
    id: 'da-2',
    phaseId: 'Descent & Approach',
    label: {
      en: 'Transition Level & QNH',
      tr: 'Transition Level & QNH',
      de: 'Übergangsfläche & QNH',
    },
    detail: {
      en: 'Passing transition level switch STD → live destination QNH.',
      tr: 'Geçiş seviyesinde STD → canlı varış QNH değeri.',
      de: 'An der Übergangsfläche von STD auf den aktuellen Ziel-QNH wechseln.',
    },
  },
  {
    id: 'da-3',
    phaseId: 'Descent & Approach',
    label: {
      en: 'Autobrake & Speedbrake Armed',
      tr: 'Autobrake & Speedbrake Armed',
      de: 'Autobrake & Störklappen ARMED',
    },
    detail: {
      en: 'Select Autobrake (1/2/3/MED) for runway conditions, Spoilers ARMED.',
      tr: 'Pist durumuna göre Autobrake (1/2/3/MED), Spoilers ARMED.',
      de: 'Autobrake (1/2/3/MED) je nach Pistenzustand wählen, Spoilers ARMED.',
    },
  },
  {
    id: 'da-4',
    phaseId: 'Descent & Approach',
    label: {
      en: 'Landing Gear & Flaps',
      tr: 'Landing Gear & Flaps',
      de: 'Fahrwerk & Landeklappen',
    },
    detail: {
      en: 'Gear Down (3 Green), landing flaps set, Seatbelt Signs ON.',
      tr: 'Gear Down (3 Green), iniş flap ayarı, Seatbelt Signs ON.',
      de: 'Fahrwerk ausgefahren (3 Green), Landeklappen gesetzt, Seatbelt Signs ON.',
    },
  },

  // Shutdown
  {
    id: 'sd-1',
    phaseId: 'Shutdown',
    label: {
      en: 'APU Start & Exterior Lights',
      tr: 'APU Başlatma & Işıklar',
      de: 'APU-Start & Außenbeleuchtung',
    },
    detail: {
      en: 'After vacating runway set Strobe/Landing lights OFF, APU ON.',
      tr: 'Pisti terk ettikten sonra Strobe/Landing OFF, APU ON.',
      de: 'Nach dem Verlassen der Piste Strobe-/Landelichter OFF, APU ON.',
    },
  },
  {
    id: 'sd-2',
    phaseId: 'Shutdown',
    label: {
      en: 'Parking Brake & Chocks',
      tr: 'Parking Brake & Chocks',
      de: 'Parkbremse & Bremsklötze',
    },
    detail: {
      en: 'At the gate set Parking Brake, connect Ground Power and Chocks.',
      tr: 'Kapıda Parking Brake SET, Ground Power / Chocks bağla.',
      de: 'Am Gate Parkbremse SET, Außenstrom anschließen und Chocks legen.',
    },
  },
  {
    id: 'sd-3',
    phaseId: 'Shutdown',
    label: {
      en: 'Engine Shutdown & Beacon OFF',
      tr: 'Motor Kapatma & Beacon OFF',
      de: 'Triebwerke abstellen & Beacon OFF',
    },
    detail: {
      en: 'Fuel control levers CUTOFF; once N1 spools down turn Beacon OFF.',
      tr: 'Yakıt kesme kolları CUTOFF, N1 düştükten sonra Beacon OFF.',
      de: 'Treibstoffhebel CUTOFF; nach Abfall von N1 Beacon OFF schalten.',
    },
  },
  {
    id: 'sd-4',
    phaseId: 'Shutdown',
    label: {
      en: 'Transponder Standby & IRS OFF',
      tr: 'Transponder Standby & IRS OFF',
      de: 'Transponder Standby & IRS OFF',
    },
    detail: {
      en: 'Set Transponder STBY and complete post-flight securing procedure.',
      tr: 'Transponder STBY, uçuş sonrası kapatma prosedürünü tamamla.',
      de: 'Transponder auf STBY stellen und Abstellprozedur abschließen.',
    },
  },
];

export function getChecklistPhases(
  locale: Locale
): Array<{ id: ChecklistPhaseId; label: string }> {
  const labels = PHASE_LABELS[locale] ?? PHASE_LABELS.en;
  return CHECKLIST_PHASES.map((id) => ({
    id,
    label: labels[id],
  }));
}

export function getFlightChecklist(locale: Locale): LocalizedChecklistItem[] {
  const safeLocale: Locale = locale in PHASE_LABELS ? locale : 'en';
  const labels = PHASE_LABELS[safeLocale];
  return CHECKLIST_DEFINITIONS.map((item) => ({
    id: item.id,
    phaseId: item.phaseId,
    phase: labels[item.phaseId],
    label: item.label[safeLocale],
    detail: item.detail[safeLocale],
  }));
}

export const FLIGHT_CHECKLIST: LocalizedChecklistItem[] = getFlightChecklist('en');

export const DEFAULT_CHECKLIST: ChecklistItem[] = getFlightChecklist('tr');
