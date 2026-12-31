export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type MacroTab = "today" | "calc" | "stats";

export type FoodUnit =
  | "g"
  | "kg"
  | "ml"
  | "l"
  | "adet"
  | "dilim"
  | "porsiyon"
  | "kase"
  | "bardak"
  | "yemek_kasigi"
  | "tatli_kasigi"
  | "cay_kasigi"
  | "avuc"
  | "olcek"
  | "paket";

export interface MacroGoals {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  waterMl: number;
}

export interface UserProfile {
  name: string;
  gender: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: "kilo_verme" | "kilo_koruma" | "kas_yapma";
  goals: MacroGoals;
  dietaryPreference?: string;
  streakDays: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: "protein" | "carbs" | "fats" | "dairy" | "fruits_veg" | "prepared" | "drinks";
  servingUnit: string;
  baseGrams: number;
  calories: number; // per baseGrams
  protein: number;  // grams per baseGrams
  carbs: number;    // grams per baseGrams
  fat: number;      // grams per baseGrams
  fiber: number;    // grams per baseGrams
  aliases?: string[];
  unitWeights?: Partial<Record<FoodUnit, number>>;
  source?: "local" | "custom" | "openfoodfacts";
  brand?: string;
  icon?: string;
}

export interface LoggedFood {
  id: string;
  foodId?: string;
  name: string;
  servingAmount: number;
  servingUnit: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  mealType: MealType;
  loggedAt: string;
  notes?: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  foods: LoggedFood[];
  waterMl: number;
  burnedCalories: number;
  notes?: string;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}
