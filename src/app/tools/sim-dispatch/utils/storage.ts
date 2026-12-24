import type { FlightBriefing, WeightUnit } from '../types/aviation';

const HISTORY_KEY = 'dispatchonsim.history.v1';
const UNIT_KEY = 'dispatchonsim.unit.v1';
const ACTIVE_ID_KEY = 'dispatchonsim.activeId.v1';

const LEGACY_HISTORY_KEY = 'aerodispatch.history.v1';
const LEGACY_UNIT_KEY = 'aerodispatch.unit.v1';
const LEGACY_ACTIVE_ID_KEY = 'aerodispatch.activeId.v1';

export function loadSavedBriefings(): FlightBriefing[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY) ?? localStorage.getItem(LEGACY_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBriefingsList(items: FlightBriefing[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadWeightUnit(): WeightUnit {
  if (typeof window === 'undefined') return 'kg';
  try {
    const val = localStorage.getItem(UNIT_KEY) ?? localStorage.getItem(LEGACY_UNIT_KEY);
    return val === 'lbs' ? 'lbs' : 'kg';
  } catch {
    return 'kg';
  }
}

export function saveWeightUnit(unit: WeightUnit): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch {
    // Ignore
  }
}

export function loadActiveBriefingId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ACTIVE_ID_KEY) ?? localStorage.getItem(LEGACY_ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveBriefingId(id: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (id) {
      localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore
  }
}
