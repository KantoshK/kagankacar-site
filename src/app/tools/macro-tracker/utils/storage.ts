import { INITIAL_FOOD_DATABASE } from "../data/foodDatabase";
import type {
  DailyLog,
  FoodItem,
  LoggedFood,
  MealType,
  UserProfile,
  WeightEntry,
} from "../types";

const STORAGE_KEYS = {
  PROFILE: "macrotracker_user_profile_v1",
  DAILY_LOGS: "macrotracker_daily_logs_v1",
  WEIGHT_ENTRIES: "macrotracker_weight_entries_v1",
  CUSTOM_FOODS: "macrotracker_custom_foods_v1",
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const ACTIVITY_LEVELS: UserProfile["activityLevel"][] = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
];
const GOAL_TYPES: UserProfile["goal"][] = ["kilo_verme", "kilo_koruma", "kas_yapma"];
const FOOD_CATEGORIES: FoodItem["category"][] = [
  "protein",
  "carbs",
  "fats",
  "dairy",
  "fruits_veg",
  "prepared",
  "drinks",
];

export const DEFAULT_PROFILE: UserProfile = {
  name: "",
  gender: "male",
  age: 26,
  heightCm: 180,
  weightKg: 78,
  targetWeightKg: 75,
  activityLevel: "moderate",
  goal: "kilo_verme",
  goals: {
    calories: 2200,
    proteinGrams: 160,
    carbsGrams: 220,
    fatGrams: 65,
    fiberGrams: 30,
    waterMl: 2500,
  },
  streakDays: 0,
};

function clampNum(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanStr(raw: unknown, fallback: string, maxLen = 120): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLen);
  return trimmed || fallback;
}

export function getTodayDateString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function sanitizeProfile(raw: unknown): UserProfile {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return DEFAULT_PROFILE;
  const obj = raw as Record<string, unknown>;
  const goalsRaw =
    obj.goals && typeof obj.goals === "object" && !Array.isArray(obj.goals)
      ? (obj.goals as Record<string, unknown>)
      : {};

  const gender = obj.gender === "female" ? "female" : "male";
  const activityLevel = ACTIVITY_LEVELS.includes(obj.activityLevel as UserProfile["activityLevel"])
    ? (obj.activityLevel as UserProfile["activityLevel"])
    : DEFAULT_PROFILE.activityLevel;
  const goal = GOAL_TYPES.includes(obj.goal as UserProfile["goal"])
    ? (obj.goal as UserProfile["goal"])
    : DEFAULT_PROFILE.goal;

  return {
    name: cleanStr(obj.name, "", 48),
    gender,
    age: Math.round(clampNum(obj.age, DEFAULT_PROFILE.age, 14, 100)),
    heightCm: Math.round(clampNum(obj.heightCm, DEFAULT_PROFILE.heightCm, 120, 230)),
    weightKg: Number(clampNum(obj.weightKg, DEFAULT_PROFILE.weightKg, 25, 300).toFixed(1)),
    targetWeightKg: Number(
      clampNum(obj.targetWeightKg, DEFAULT_PROFILE.targetWeightKg, 25, 300).toFixed(1)
    ),
    activityLevel,
    goal,
    goals: {
      calories: Math.round(clampNum(goalsRaw.calories, DEFAULT_PROFILE.goals.calories, 800, 8000)),
      proteinGrams: Math.round(
        clampNum(goalsRaw.proteinGrams, DEFAULT_PROFILE.goals.proteinGrams, 20, 500)
      ),
      carbsGrams: Math.round(
        clampNum(goalsRaw.carbsGrams, DEFAULT_PROFILE.goals.carbsGrams, 20, 1000)
      ),
      fatGrams: Math.round(clampNum(goalsRaw.fatGrams, DEFAULT_PROFILE.goals.fatGrams, 15, 300)),
      fiberGrams: Math.round(
        clampNum(goalsRaw.fiberGrams, DEFAULT_PROFILE.goals.fiberGrams, 5, 120)
      ),
      waterMl: Math.round(clampNum(goalsRaw.waterMl, DEFAULT_PROFILE.goals.waterMl, 500, 8000)),
    },
    streakDays: Math.round(clampNum(obj.streakDays, 0, 0, 5000)),
  };
}

function sanitizeLoggedFood(raw: unknown): LoggedFood | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = cleanStr(obj.id, "", 64);
  const name = cleanStr(obj.name, "", 120);
  if (!id || !name) return null;

  const mealType: MealType = MEAL_TYPES.includes(obj.mealType as MealType)
    ? (obj.mealType as MealType)
    : "snack";

  return {
    id,
    foodId: typeof obj.foodId === "string" ? cleanStr(obj.foodId, "", 64) || undefined : undefined,
    name,
    servingAmount: clampNum(obj.servingAmount, 1, 0.1, 100),
    servingUnit: cleanStr(obj.servingUnit, "100g", 32),
    grams: Math.round(clampNum(obj.grams, 100, 1, 10000)),
    calories: Math.round(clampNum(obj.calories, 0, 0, 15000)),
    protein: Number(clampNum(obj.protein, 0, 0, 1000).toFixed(1)),
    carbs: Number(clampNum(obj.carbs, 0, 0, 2000).toFixed(1)),
    fat: Number(clampNum(obj.fat, 0, 0, 1000).toFixed(1)),
    fiber: Number(clampNum(obj.fiber, 0, 0, 500).toFixed(1)),
    mealType,
    loggedAt: cleanStr(obj.loggedAt, new Date().toISOString(), 40),
  };
}

function sanitizeCustomFood(raw: unknown): FoodItem | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = cleanStr(obj.id, "", 64);
  const name = cleanStr(obj.name, "", 120);
  if (!id || !name) return null;

  const category = FOOD_CATEGORIES.includes(obj.category as FoodItem["category"])
    ? (obj.category as FoodItem["category"])
    : "prepared";

  return {
    id,
    name,
    category,
    servingUnit: cleanStr(obj.servingUnit, "100g", 32),
    baseGrams: Math.round(clampNum(obj.baseGrams, 100, 1, 5000)),
    calories: Math.round(clampNum(obj.calories, 0, 0, 5000)),
    protein: Number(clampNum(obj.protein, 0, 0, 500).toFixed(1)),
    carbs: Number(clampNum(obj.carbs, 0, 0, 500).toFixed(1)),
    fat: Number(clampNum(obj.fat, 0, 0, 500).toFixed(1)),
    fiber: Number(clampNum(obj.fiber, 0, 0, 500).toFixed(1)),
    brand: typeof obj.brand === "string" ? cleanStr(obj.brand, "", 48) || undefined : undefined,
    source: "custom",
  };
}

export function loadUserProfile(): UserProfile {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (data) return sanitizeProfile(JSON.parse(data));
  } catch {
    // Fallback to default
  }
  return DEFAULT_PROFILE;
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(sanitizeProfile(profile)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDailyLogs(): Record<string, DailyLog> {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.DAILY_LOGS);
    if (!data) return {};
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    const clean: Record<string, DailyLog> = {};
    const keys = Object.keys(parsed)
      .filter((k) => DATE_RE.test(k) && k !== "__proto__" && k !== "constructor" && k !== "prototype")
      .sort()
      .slice(-180);

    for (const key of keys) {
      const entry = (parsed as Record<string, unknown>)[key];
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const obj = entry as Record<string, unknown>;
      const rawFoods = Array.isArray(obj.foods) ? obj.foods.slice(0, 150) : [];
      const foods = rawFoods
        .map(sanitizeLoggedFood)
        .filter((f): f is LoggedFood => f !== null);

      clean[key] = {
        date: key,
        foods,
        waterMl: Math.round(clampNum(obj.waterMl, 0, 0, 20000)),
        burnedCalories: Math.round(clampNum(obj.burnedCalories, 0, 0, 15000)),
      };
    }

    return clean;
  } catch {
    return {};
  }
}

export function saveDailyLogs(logs: Record<string, DailyLog>): void {
  try {
    const keys = Object.keys(logs)
      .filter((k) => DATE_RE.test(k))
      .sort()
      .slice(-180);
    const trimmed: Record<string, DailyLog> = {};
    for (const k of keys) {
      trimmed[k] = logs[k];
    }
    localStorage.setItem(STORAGE_KEYS.DAILY_LOGS, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadWeightEntries(): WeightEntry[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.WEIGHT_ENTRIES);
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];

    const out: WeightEntry[] = [];
    for (const item of parsed.slice(0, 365)) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const obj = item as Record<string, unknown>;
      const id = cleanStr(obj.id, "", 64);
      const date = typeof obj.date === "string" && DATE_RE.test(obj.date) ? obj.date : "";
      if (!id || !date) continue;
      out.push({
        id,
        date,
        weightKg: Number(clampNum(obj.weightKg, 70, 25, 300).toFixed(1)),
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveWeightEntries(entries: WeightEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WEIGHT_ENTRIES, JSON.stringify(entries.slice(0, 365)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFoodDatabase(): FoodItem[] {
  const localItems: FoodItem[] = INITIAL_FOOD_DATABASE.map((item) => ({
    ...item,
    source: "local",
  }));
  try {
    const customData = localStorage.getItem(STORAGE_KEYS.CUSTOM_FOODS);
    if (customData) {
      const parsed = JSON.parse(customData);
      if (Array.isArray(parsed)) {
        const customItems = parsed
          .slice(0, 300)
          .map(sanitizeCustomFood)
          .filter((item): item is FoodItem => item !== null);
        return [...customItems, ...localItems];
      }
    }
  } catch {
    // Ignore malformed custom foods
  }
  return localItems;
}

export function saveCustomFood(food: FoodItem): FoodItem[] {
  const clean = sanitizeCustomFood({ ...food, source: "custom" });
  if (!clean) return loadFoodDatabase();
  try {
    const customData = localStorage.getItem(STORAGE_KEYS.CUSTOM_FOODS);
    const parsed = customData ? JSON.parse(customData) : [];
    const existing: FoodItem[] = Array.isArray(parsed)
      ? parsed.map(sanitizeCustomFood).filter((f): f is FoodItem => f !== null)
      : [];
    const updated = [
      clean,
      ...existing.filter((f) => f.name.toLowerCase() !== clean.name.toLowerCase()),
    ].slice(0, 300);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_FOODS, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return loadFoodDatabase();
}
