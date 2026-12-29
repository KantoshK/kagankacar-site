export type WeightUnit = 'kg' | 'lbs';

export type FlightCategory = 'VFR' | 'MVFR' | 'IFR' | 'LIFR' | 'UNKNOWN';

export interface RunwayInfo {
  ident: string;
  headingDeg: number;
  lengthFt: number;
  ils?: boolean;
}

export interface AirportInfo {
  icao: string;
  iata: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  elevationFt: number;
  runways: RunwayInfo[];
  transitionAltFt?: number;
  source?: 'catalog' | 'live';
}

export interface AircraftProfile {
  id: string;
  icao: string;
  name: string;
  manufacturer: string;
  simNote: string;
  category: 'Narrowbody' | 'Widebody' | 'Regional' | 'Turboprop' | 'GA';
  oewKg: number;
  mzfwKg: number;
  mtowKg: number;
  mlwKg: number;
  maxFuelKg: number;
  maxPax: number;
  avgPaxKg: number;
  maxCargoKg: number;
  cruiseTasKts: number;
  cruiseFuelBurnKgHr: number;
  climbFuelRateFactor: number;
  taxiFuelKgMin: number;
  serviceCeilingFt: number;
  typicalCruiseFl: number;
  typicalCostIndex: number;
  defaultClimbDistNm: number;
  defaultDescentRatio: number;
  minRunwayFt: number;
  fuelReserveMinutes: number;
  alternateBaseFuelKg: number;
}

export interface AirportWeather {
  icao: string;
  available: boolean;
  rawMetar: string | null;
  rawTaf: string | null;
  flightCategory: FlightCategory;
  windDirDeg: number | 'VRB' | null;
  windSpeedKts: number | null;
  windGustKts: number | null;
  visibilitySm: string | null;
  visibilityMeters: number | null;
  ceilingFt: number | null;
  cloudsSummary: string;
  tempC: number | null;
  dewpointC: number | null;
  qnhHpa: number | null;
  wxString: string | null;
  obsTime: string | null;
  decodedSummaryTr: string;
  error?: string;
}

export interface WaypointItem {
  ident: string;
  type: 'DEP' | 'SID' | 'TOC' | 'ENROUTE' | 'TOD' | 'STAR' | 'ARR' | 'ALTN';
  name: string;
  lat: number;
  lon: number;
  airway: string;
  altitudeFt: number;
  windLabel: string;
  legDistanceNm?: number;
  cumDistanceNm?: number;
  eteMinutes?: number;
  bearingDeg?: number;
}

export interface NotamItem {
  id: string;
  station: string;
  scope: 'RWY' | 'TWY' | 'NAVAID' | 'AIRSPACE' | 'OPS' | 'WX';
  severity: 'INFO' | 'CAUTION' | 'ALERT';
  summaryTr: string;
  rawHint: string;
}

export interface AtcScriptItem {
  phase: 'Clearance Delivery' | 'Push & Start' | 'Taxi' | 'Takeoff' | 'Approach';
  frequencyHint: string;
  stationCall: string;
  readbackEnglish: string;
  noteTr: string;
}

export interface DispatchAIResult {
  airacCycle?: string;
  airacEffectiveLabel?: string;
  recommendedDepRunway: string;
  recommendedArrRunway: string;
  depRunwayReason: string;
  arrRunwayReason: string;
  sid: string;
  star: string;
  approachType: string;
  routeString: string;
  cruiseFlightLevel: number;
  cruiseRationale: string;
  stepClimb: string;
  estimatedHeadwindKts: number;
  tocDistanceNm: number;
  todDistanceNm: number;
  routeFactor: number;
  waypoints: WaypointItem[];
  notams: NotamItem[];
  atcScripts: AtcScriptItem[];
  dispatcherNotesTr: string;
}

export interface FuelAndWeightPlan {
  greatCircleNm: number;
  routeDistanceNm: number;
  alternateDistanceNm: number;
  groundSpeedKts: number;
  enrouteMinutes: number;
  taxiOutMinutes: number;
  blockMinutes: number;
  taxiFuelKg: number;
  tripFuelKg: number;
  contingencyPercent: number;
  contingencyFuelKg: number;
  alternateFuelKg: number;
  finalReserveFuelKg: number;
  extraFuelKg: number;
  minTakeoffFuelKg: number;
  blockFuelKg: number;
  landingFuelKg: number;
  paxCount: number;
  paxWeightKg: number;
  cargoWeightKg: number;
  payloadKg: number;
  oewKg: number;
  zfwKg: number;
  towKg: number;
  ldwKg: number;
  isMzfwExceeded: boolean;
  isMtowExceeded: boolean;
  isMlwExceeded: boolean;
  isFuelCapExceeded: boolean;
  hasAnyLimitExceeded: boolean;
}

export interface ChecklistItem {
  id: string;
  phase: string;
  label: string;
  detail: string;
}

export interface FlightPlanInput {
  airlineId: string;
  radioCallsign?: string;
  callsign: string;
  flightNumber: string;
  depIcao: string;
  arrIcao: string;
  altnIcao: string;
  aircraftId: string;
  paxCount: number;
  cargoKg: number;
  costIndex: number;
  contingencyPercent: number;
  extraFuelKg: number;
  taxiMinutes: number;
  departureTimeUtc: string;
  simulator: '' | 'X-Plane 11' | 'X-Plane 12' | 'MSFS 2020/2024' | 'Prepar3D';
  airacCycle?: string;
}

export interface FlightBriefing {
  id: string;
  createdAt: string;
  input: FlightPlanInput;
  depAirport: AirportInfo;
  arrAirport: AirportInfo;
  altnAirport: AirportInfo | null;
  aircraft: AircraftProfile;
  depWeather: AirportWeather;
  arrWeather: AirportWeather;
  altnWeather: AirportWeather | null;
  dispatch: DispatchAIResult;
  fuelWeight: FuelAndWeightPlan;
  waypointsComputed: WaypointItem[];
  depWindComponents: WindComponents | null;
  arrWindComponents: WindComponents | null;
  checklistState: Record<string, boolean>;
}

export interface WindComponents {
  runwayIdent: string;
  runwayHeadingDeg: number;
  headwindKts: number; // positive = headwind, negative = tailwind
  crosswindKts: number; // positive = from right, negative = from left
}

export type AppTab = 'planner' | 'map' | 'ofp' | 'checklist' | 'history';
