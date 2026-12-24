export interface AirlineProfile {
  id: string;
  name: string;
  icao: string;
  iata: string;
  radioCallsign: string;
  country: string;
  numberRange: [number, number];
}

export const AIRLINE_PROFILES: AirlineProfile[] = [
  { id: 'thy', name: 'Türk Hava Yolları', icao: 'THY', iata: 'TK', radioCallsign: 'TURKISH', country: 'Türkiye', numberRange: [100, 2999] },
  { id: 'pgt', name: 'Pegasus Airlines', icao: 'PGT', iata: 'PC', radioCallsign: 'SUNTURK', country: 'Türkiye', numberRange: [100, 3999] },
  { id: 'tkj', name: 'AJet', icao: 'TKJ', iata: 'VF', radioCallsign: 'ANADOLUJET', country: 'Türkiye', numberRange: [200, 4999] },
  { id: 'sxs', name: 'SunExpress', icao: 'SXS', iata: 'XQ', radioCallsign: 'SUNEXPRESS', country: 'Türkiye', numberRange: [100, 1999] },
  { id: 'cai', name: 'Corendon Airlines', icao: 'CAI', iata: 'XC', radioCallsign: 'CORENDON', country: 'Türkiye', numberRange: [100, 1999] },
  { id: 'fhy', name: 'Freebird Airlines', icao: 'FHY', iata: 'FH', radioCallsign: 'FREEBIRD', country: 'Türkiye', numberRange: [100, 999] },
  { id: 'mnb', name: 'MNG Airlines (Cargo)', icao: 'MNB', iata: 'MB', radioCallsign: 'BLACK SEA', country: 'Türkiye', numberRange: [100, 899] },
  { id: 'dlh', name: 'Lufthansa', icao: 'DLH', iata: 'LH', radioCallsign: 'LUFTHANSA', country: 'Germany', numberRange: [100, 2499] },
  { id: 'baw', name: 'British Airways', icao: 'BAW', iata: 'BA', radioCallsign: 'SPEEDBIRD', country: 'United Kingdom', numberRange: [100, 1499] },
  { id: 'afr', name: 'Air France', icao: 'AFR', iata: 'AF', radioCallsign: 'AIRFRANS', country: 'France', numberRange: [100, 1999] },
  { id: 'klm', name: 'KLM Royal Dutch', icao: 'KLM', iata: 'KL', radioCallsign: 'KLM', country: 'Netherlands', numberRange: [100, 1999] },
  { id: 'swr', name: 'SWISS International', icao: 'SWR', iata: 'LX', radioCallsign: 'SWISS', country: 'Switzerland', numberRange: [100, 2499] },
  { id: 'aua', name: 'Austrian Airlines', icao: 'AUA', iata: 'OS', radioCallsign: 'AUSTRIAN', country: 'Austria', numberRange: [100, 1499] },
  { id: 'uae', name: 'Emirates', icao: 'UAE', iata: 'EK', radioCallsign: 'EMIRATES', country: 'UAE', numberRange: [1, 999] },
  { id: 'qtr', name: 'Qatar Airways', icao: 'QTR', iata: 'QR', radioCallsign: 'QATARI', country: 'Qatar', numberRange: [1, 1499] },
  { id: 'ryr', name: 'Ryanair', icao: 'RYR', iata: 'FR', radioCallsign: 'RYANAIR', country: 'Ireland', numberRange: [100, 9999] },
  { id: 'ezy', name: 'easyJet', icao: 'EZY', iata: 'U2', radioCallsign: 'EASY', country: 'United Kingdom', numberRange: [1000, 8999] },
  { id: 'dal', name: 'Delta Air Lines', icao: 'DAL', iata: 'DL', radioCallsign: 'DELTA', country: 'USA', numberRange: [10, 2999] },
  { id: 'ual', name: 'United Airlines', icao: 'UAL', iata: 'UA', radioCallsign: 'UNITED', country: 'USA', numberRange: [10, 2499] },
  { id: 'custom', name: 'Özel / Serbest Giriş', icao: '', iata: '', radioCallsign: 'CUSTOM', country: '—', numberRange: [100, 999] },
];

export function getAirlineById(id: string): AirlineProfile | undefined {
  return AIRLINE_PROFILES.find((a) => a.id === id);
}

// Clear, realistic aviation letters (avoiding ambiguous I, O, Q)
const VOWELS = 'AEU';
const CONSONANTS = 'BCDFGHJKLMNPRSTVWXYZ';
const ALL_LETTERS = VOWELS + CONSONANTS;

function pickChar(pool: string): string {
  return pool[Math.floor(Math.random() * pool.length)];
}

function randomDigit(min = 0, max = 9): string {
  return String(Math.floor(min + Math.random() * (max - min + 1)));
}

/**
 * Generates realistic EUROCONTROL-style alphanumeric ATC callsigns.
 * Digits are always grouped first, letters always grouped at the end (no 8U8C patterns),
 * capped at 7 characters total (e.g. THY4KA, THY72E, PGT19AL, DLH6EN).
 */
export function generateAlphanumericCallsign(airline?: AirlineProfile): string {
  const prefix = !airline || airline.id === 'custom' || !airline.icao ? 'SIM' : airline.icao;
  const pattern = Math.floor(Math.random() * 4);
  let suffix = '';

  if (pattern === 0) {
    // 1 digit + consonant + vowel -> e.g. THY4KA, PGT7ME
    suffix = `${randomDigit(1, 9)}${pickChar(CONSONANTS)}${pickChar(VOWELS)}`;
  } else if (pattern === 1) {
    // 1 digit + vowel + consonant -> e.g. THY6EN, SXS3AL
    suffix = `${randomDigit(1, 9)}${pickChar(VOWELS)}${pickChar(CONSONANTS)}`;
  } else if (pattern === 2) {
    // 2 digits + 1 letter -> e.g. THY72A, DLH48K, BAW19E
    suffix = `${randomDigit(1, 9)}${randomDigit(0, 9)}${pickChar(ALL_LETTERS)}`;
  } else {
    // 2 digits + consonant + vowel (or vowel + consonant) -> e.g. THY24KA, PGT18EN
    const flip = Math.random() < 0.5;
    suffix = flip
      ? `${randomDigit(1, 9)}${randomDigit(0, 9)}${pickChar(CONSONANTS)}${pickChar(VOWELS)}`
      : `${randomDigit(1, 9)}${randomDigit(0, 9)}${pickChar(VOWELS)}${pickChar(CONSONANTS)}`;
  }

  return `${prefix}${suffix}`.slice(0, 7);
}

export function generateFlightNumber(airline?: AirlineProfile): string {
  if (!airline || airline.id === 'custom' || !airline.iata) {
    const num = Math.floor(100 + Math.random() * 899);
    return `SIM${num}`;
  }
  const [min, max] = airline.numberRange;
  const num = Math.floor(min + Math.random() * (max - min + 1));
  return `${airline.iata}${num}`;
}

export function generateFlightIdentifiers(airline?: AirlineProfile): {
  callsign: string;
  flightNumber: string;
} {
  return {
    callsign: generateAlphanumericCallsign(airline),
    flightNumber: generateFlightNumber(airline),
  };
}
