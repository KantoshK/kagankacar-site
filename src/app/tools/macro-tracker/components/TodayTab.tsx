"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus, Trash2, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";
import type { DailyLog, FoodItem, LoggedFood, MealType, UserProfile } from "../types";
import {
  findLocalFoodMatches,
  inferGramsForFood,
  parseFoodInput,
  scaleFoodMacros,
} from "../utils/foodParser";
import { CalorieRing } from "./CalorieRing";

interface TodayTabProps {
  userProfile: UserProfile;
  todayLog: DailyLog;
  foodPresets: FoodItem[];
  openMealForm: MealType | null;
  onChangeOpenMealForm: (mealType: MealType | null) => void;
  onUpdateDailyLog: (updatedLog: DailyLog) => void;
  onRequestDeleteFood: (food: LoggedFood) => void;
  onSaveCustomFood: (food: FoodItem) => void;
  onOpenMacroCalc: () => void;
}

interface PendingCustomSave {
  mealType: MealType;
  item: FoodItem;
}

const DATE_LOCALES: Record<Locale, string> = {
  en: "en-GB",
  tr: "tr-TR",
  de: "de-DE",
};

const COPY: Record<
  Locale,
  {
    todayHeading: string;
    exerciseTitle: string;
    exerciseSubtitle: string;
    reset: string;
    decrease: string;
    increase: string;
    decreaseAria: (val: number) => string;
    increaseAria: (val: number) => string;
    waterTitle: string;
    mealsTitle: string;
    entriesCount: (n: number) => string;
    mealTitles: Record<MealType, string>;
    mealSummary: (kcal: number, protein: number) => string;
    noEntriesYet: string;
    close: string;
    add: string;
    saveCustomPrompt: (name: string) => string;
    saveCustomSubnote: string;
    no: string;
    addToList: string;
    savedToCustomNotice: string;
    foodAndAmountLabel: string;
    foodPlaceholder: string;
    matchedLabel: string;
    sourceOff: string;
    sourceCustom: string;
    sourceLocal: string;
    searchOnlineBtn: string;
    searchingOnline: string;
    amountGramsLabel: string;
    caloriesLabel: string;
    proteinLabel: string;
    carbsLabel: string;
    fatLabel: string;
    cancel: string;
    addToMeal: string;
    macroShort: (p: number, c: number, f: number) => string;
    deleteEntryAria: (name: string) => string;
  }
> = {
  en: {
    todayHeading: "Today",
    exerciseTitle: "Exercise",
    exerciseSubtitle: "Active calories burned",
    reset: "Reset",
    decrease: "Decrease",
    increase: "Increase",
    decreaseAria: (val) => `Decrease by ${val} kcal`,
    increaseAria: (val) => `Increase by ${val} kcal`,
    waterTitle: "Water Intake",
    mealsTitle: "Meals",
    entriesCount: (n) => `${n} ${n === 1 ? "entry" : "entries"}`,
    mealTitles: {
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snack",
    },
    mealSummary: (kcal, protein) => `${kcal} kcal · ${protein}g protein`,
    noEntriesYet: "No entries yet",
    close: "Close",
    add: "Add",
    saveCustomPrompt: (name) => `Add "${name}" to your personal food list?`,
    saveCustomSubnote: "(Auto-calculates next time you type it)",
    no: "No",
    addToList: "Save Food",
    savedToCustomNotice: "Saved to your personal food list.",
    foodAndAmountLabel: "Food and amount",
    foodPlaceholder: "e.g. 250g chicken breast, 2 eggs, 150g skyr",
    matchedLabel: "Matched:",
    sourceOff: "Open Food Facts",
    sourceCustom: "Personal",
    sourceLocal: "Local",
    searchOnlineBtn: "Search online",
    searchingOnline: "Searching Open Food Facts...",
    amountGramsLabel: "Amount (g)",
    caloriesLabel: "Calories (kcal)",
    proteinLabel: "Protein (g)",
    carbsLabel: "Carbs (g)",
    fatLabel: "Fat (g)",
    cancel: "Cancel",
    addToMeal: "Add to Meal",
    macroShort: (p, c, f) => `P ${p}g · C ${c}g · F ${f}g`,
    deleteEntryAria: (name) => `Delete ${name}`,
  },
  tr: {
    todayHeading: "Bugün",
    exerciseTitle: "Egzersiz",
    exerciseSubtitle: "Yakılan aktif kalori",
    reset: "Sıfırla",
    decrease: "Azalt",
    increase: "Artır",
    decreaseAria: (val) => `${val} kcal azalt`,
    increaseAria: (val) => `${val} kcal artır`,
    waterTitle: "Su Tüketimi",
    mealsTitle: "Öğünler",
    entriesCount: (n) => `${n} kayıt`,
    mealTitles: {
      breakfast: "Kahvaltı",
      lunch: "Öğle Yemeği",
      dinner: "Akşam Yemeği",
      snack: "Atıştırmalık",
    },
    mealSummary: (kcal, protein) => `${kcal} kcal · ${protein}g protein`,
    noEntriesYet: "Henüz kayıt yok",
    close: "Kapat",
    add: "Ekle",
    saveCustomPrompt: (name) => `"${name}" kişisel besin listenize eklensin mi?`,
    saveCustomSubnote: "(Sonraki girişlerde otomatik hesaplanır)",
    no: "Hayır",
    addToList: "Listeye Ekle",
    savedToCustomNotice: "Kişisel besin listenize kaydedildi.",
    foodAndAmountLabel: "Besin ve miktar",
    foodPlaceholder: "Örn. 250g tavuk göğsü, 2 yumurta, 150g skyr",
    matchedLabel: "Eşleşti:",
    sourceOff: "Open Food Facts",
    sourceCustom: "Kişisel",
    sourceLocal: "Yerel",
    searchOnlineBtn: "Online ara",
    searchingOnline: "Open Food Facts aranıyor...",
    amountGramsLabel: "Miktar (g)",
    caloriesLabel: "Kalori (kcal)",
    proteinLabel: "Protein (g)",
    carbsLabel: "Karb (g)",
    fatLabel: "Yağ (g)",
    cancel: "İptal",
    addToMeal: "Öğüne Ekle",
    macroShort: (p, c, f) => `P ${p}g · K ${c}g · Y ${f}g`,
    deleteEntryAria: (name) => `${name} kaydını sil`,
  },
  de: {
    todayHeading: "Heute",
    exerciseTitle: "Aktivität",
    exerciseSubtitle: "Verbrannte Aktivitätskalorien",
    reset: "Zurücksetzen",
    decrease: "Weniger",
    increase: "Mehr",
    decreaseAria: (val) => `${val} kcal reduzieren`,
    increaseAria: (val) => `${val} kcal erhöhen`,
    waterTitle: "Wasseraufnahme",
    mealsTitle: "Mahlzeiten",
    entriesCount: (n) => `${n} ${n === 1 ? "Eintrag" : "Einträge"}`,
    mealTitles: {
      breakfast: "Frühstück",
      lunch: "Mittagessen",
      dinner: "Abendessen",
      snack: "Snack",
    },
    mealSummary: (kcal, protein) => `${kcal} kcal · ${protein}g Protein`,
    noEntriesYet: "Noch keine Einträge",
    close: "Schließen",
    add: "Hinzufügen",
    saveCustomPrompt: (name) => `"${name}" zur persönlichen Liste hinzufügen?`,
    saveCustomSubnote: "(Wird beim nächsten Mal automatisch berechnet)",
    no: "Nein",
    addToList: "Speichern",
    savedToCustomNotice: "In deiner persönlichen Liste gespeichert.",
    foodAndAmountLabel: "Lebensmittel & Menge",
    foodPlaceholder: "z. B. 250g Hähnchenbrust, 2 Eier, 150g Skyr",
    matchedLabel: "Treffer:",
    sourceOff: "Open Food Facts",
    sourceCustom: "Persönlich",
    sourceLocal: "Lokal",
    searchOnlineBtn: "Online suchen",
    searchingOnline: "Suche in Open Food Facts...",
    amountGramsLabel: "Menge (g)",
    caloriesLabel: "Kalorien (kcal)",
    proteinLabel: "Protein (g)",
    carbsLabel: "Kohlenh. (g)",
    fatLabel: "Fett (g)",
    cancel: "Abbrechen",
    addToMeal: "Hinzufügen",
    macroShort: (p, c, f) => `P ${p}g · KH ${c}g · F ${f}g`,
    deleteEntryAria: (name) => `${name} löschen`,
  },
};

const MEAL_ORDER: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

function formatLocalizedDate(dateStr: string, locale: Locale): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? "en-GB", {
    day: "numeric",
    month: "long",
    weekday: "long",
  }).format(date);
}

export const TodayTab: React.FC<TodayTabProps> = ({
  userProfile,
  todayLog,
  foodPresets,
  openMealForm,
  onChangeOpenMealForm,
  onUpdateDailyLog,
  onRequestDeleteFood,
  onSaveCustomFood,
  onOpenMacroCalc,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale] ?? COPY.en;

  const [foodInput, setFoodInput] = useState("");
  const [grams, setGrams] = useState("100");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");

  const [activeFood, setActiveFood] = useState<FoodItem | null>(null);
  const [lockedSelection, setLockedSelection] = useState(false);
  const [manualMacrosEdited, setManualMacrosEdited] = useState(false);
  const [matchUnitLabel, setMatchUnitLabel] = useState<string>("");

  const [onlineResults, setOnlineResults] = useState<FoodItem[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [forceOnlineQuery, setForceOnlineQuery] = useState<string | null>(null);

  const [pendingCustomSave, setPendingCustomSave] = useState<PendingCustomSave | null>(null);
  const [savedNoticeMeal, setSavedNoticeMeal] = useState<MealType | null>(null);

  const totals = useMemo(() => {
    return (todayLog.foods || []).reduce(
      (acc, food) => {
        acc.calories += food.calories || 0;
        acc.protein += food.protein || 0;
        acc.carbs += food.carbs || 0;
        acc.fat += food.fat || 0;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayLog.foods]);

  const parsedInput = useMemo(() => parseFoodInput(foodInput), [foodInput]);

  const localMatches = useMemo(
    () => findLocalFoodMatches(parsedInput, foodPresets, 5, locale),
    [parsedInput, foodPresets, locale]
  );

  const topLocalMatch = localMatches[0] || null;
  const hasStrongLocalMatch = Boolean(topLocalMatch && topLocalMatch.score >= 0.78);

  useEffect(() => {
    if (!openMealForm) return;
    if (lockedSelection || manualMacrosEdited) return;

    if (hasStrongLocalMatch && topLocalMatch) {
      const scaled = scaleFoodMacros(topLocalMatch.item, topLocalMatch.inferredGrams);
      setActiveFood(topLocalMatch.item);
      setMatchUnitLabel(topLocalMatch.unitLabel);
      setGrams(String(topLocalMatch.inferredGrams));
      setCalories(String(scaled.calories));
      setProtein(String(scaled.protein));
      setCarbs(String(scaled.carbs));
      setFat(String(scaled.fat));
    } else {
      setActiveFood(null);
      setMatchUnitLabel("");
      if (parsedInput.explicitGrams !== null) {
        setGrams(String(parsedInput.explicitGrams));
      }
    }
  }, [
    openMealForm,
    hasStrongLocalMatch,
    topLocalMatch,
    parsedInput.explicitGrams,
    lockedSelection,
    manualMacrosEdited,
  ]);

  useEffect(() => {
    if (!openMealForm || lockedSelection) {
      setOnlineResults([]);
      setOnlineLoading(false);
      return;
    }

    const query = (forceOnlineQuery ?? parsedInput.cleanQuery).trim();
    const shouldQueryOnline =
      query.length >= 3 && (forceOnlineQuery !== null || !topLocalMatch || topLocalMatch.score < 0.85);

    if (!shouldQueryOnline) {
      setOnlineResults([]);
      setOnlineLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setOnlineLoading(true);
      try {
        const res = await fetch(
          `/api/macro-tracker/foods/search?q=${encodeURIComponent(query)}&lang=${locale}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setOnlineResults([]);
          return;
        }
        const data = (await res.json()) as { items?: FoodItem[] };
        setOnlineResults(Array.isArray(data.items) ? data.items : []);
      } catch {
        if (!controller.signal.aborted) {
          setOnlineResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setOnlineLoading(false);
        }
      }
    }, forceOnlineQuery !== null ? 0 : 380);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [openMealForm, parsedInput.cleanQuery, topLocalMatch, lockedSelection, forceOnlineQuery, locale]);

  const resetForm = () => {
    setFoodInput("");
    setGrams("100");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
    setActiveFood(null);
    setLockedSelection(false);
    setManualMacrosEdited(false);
    setMatchUnitLabel("");
    setOnlineResults([]);
    setOnlineLoading(false);
    setForceOnlineQuery(null);
  };

  const handleToggleMealForm = (mealType: MealType) => {
    if (openMealForm === mealType) {
      onChangeOpenMealForm(null);
      resetForm();
    } else {
      resetForm();
      onChangeOpenMealForm(mealType);
    }
  };

  const handleFoodInputChange = (value: string) => {
    setFoodInput(value);
    setLockedSelection(false);
    setManualMacrosEdited(false);
    setForceOnlineQuery(null);
  };

  const handlePickFood = (item: FoodItem) => {
    const inferred = inferGramsForFood(parsedInput, item, locale);
    const scaled = scaleFoodMacros(item, inferred.grams);

    setActiveFood(item);
    setLockedSelection(true);
    setManualMacrosEdited(false);
    setMatchUnitLabel(inferred.unitLabel);

    setFoodInput(
      parsedInput.explicitGrams !== null
        ? `${inferred.grams}g ${item.name}`
        : parsedInput.quantity !== null
          ? `${inferred.unitLabel} ${item.name}`
          : item.name
    );
    setGrams(String(inferred.grams));
    setCalories(String(scaled.calories));
    setProtein(String(scaled.protein));
    setCarbs(String(scaled.carbs));
    setFat(String(scaled.fat));
    setOnlineResults([]);
  };

  const handleGramsChange = (nextGramsStr: string) => {
    setGrams(nextGramsStr);
    const nextGrams = Number(nextGramsStr);
    if (activeFood && nextGrams > 0) {
      const scaled = scaleFoodMacros(activeFood, nextGrams);
      setCalories(String(scaled.calories));
      setProtein(String(scaled.protein));
      setCarbs(String(scaled.carbs));
      setFat(String(scaled.fat));
      setMatchUnitLabel(`${Math.round(nextGrams)}g`);
    }
  };

  const handleAddFoodSubmit = (e: React.FormEvent, mealType: MealType) => {
    e.preventDefault();
    const rawTrimmed = foodInput.trim();
    const calNum = Math.max(0, Math.round(Number(calories) || 0));
    if (!rawTrimmed || calNum <= 0) return;

    const gramsNum = Math.max(1, Math.round(Number(grams) || 100));
    const proteinNum = Math.max(0, Number((Number(protein) || 0).toFixed(1)));
    const carbsNum = Math.max(0, Number((Number(carbs) || 0).toFixed(1)));
    const fatNum = Math.max(0, Number((Number(fat) || 0).toFixed(1)));

    const displayName = activeFood
      ? activeFood.brand
        ? `${activeFood.name} (${activeFood.brand})`
        : activeFood.name
      : parsedInput.cleanQuery || rawTrimmed;

    const newFood: LoggedFood = {
      id: `log-${Date.now()}`,
      foodId: activeFood?.id,
      name: displayName,
      servingAmount: 1,
      servingUnit: matchUnitLabel || `${gramsNum}g`,
      grams: gramsNum,
      calories: calNum,
      protein: proteinNum,
      carbs: carbsNum,
      fat: fatNum,
      fiber: activeFood ? scaleFoodMacros(activeFood, gramsNum).fiber : 0,
      mealType,
      loggedAt: new Date().toISOString(),
    };

    onUpdateDailyLog({
      ...todayLog,
      foods: [...(todayLog.foods || []), newFood],
    });

    const isAlreadyInLocalDb =
      activeFood && (activeFood.source === "local" || activeFood.source === "custom");

    if (!isAlreadyInLocalDb) {
      const ratioTo100 = 100 / gramsNum;
      const candidateItem: FoodItem = {
        id: `custom-${Date.now()}`,
        name: displayName,
        category: "prepared",
        servingUnit: "100g",
        baseGrams: 100,
        calories: Math.round(calNum * ratioTo100),
        protein: Number((proteinNum * ratioTo100).toFixed(1)),
        carbs: Number((carbsNum * ratioTo100).toFixed(1)),
        fat: Number((fatNum * ratioTo100).toFixed(1)),
        fiber: 0,
        source: "custom",
      };
      setPendingCustomSave({ mealType, item: candidateItem });
    } else {
      setPendingCustomSave(null);
    }

    resetForm();
    onChangeOpenMealForm(null);
  };

  const handleConfirmSaveCustom = () => {
    if (!pendingCustomSave) return;
    const targetMeal = pendingCustomSave.mealType;
    onSaveCustomFood(pendingCustomSave.item);
    setPendingCustomSave(null);
    setSavedNoticeMeal(targetMeal);
    setTimeout(() => setSavedNoticeMeal(null), 2400);
  };

  const handleAdjustWater = (deltaMl: number) => {
    const nextWater = Math.max(0, (todayLog.waterMl || 0) + deltaMl);
    onUpdateDailyLog({ ...todayLog, waterMl: nextWater });
  };

  const handleAdjustBurnedCalories = (deltaKcal: number) => {
    const nextBurned = Math.max(0, (todayLog.burnedCalories || 0) + deltaKcal);
    onUpdateDailyLog({ ...todayLog, burnedCalories: nextBurned });
  };

  const handleResetBurnedCalories = () => {
    onUpdateDailyLog({ ...todayLog, burnedCalories: 0 });
  };

  const waterPct =
    userProfile.goals.waterMl > 0
      ? Math.min(100, Math.round(((todayLog.waterMl || 0) / userProfile.goals.waterMl) * 100))
      : 0;
  const burnedCalories = todayLog.burnedCalories || 0;
  const waterMl = todayLog.waterMl || 0;

  const alternativeLocalSuggestions = lockedSelection
    ? []
    : hasStrongLocalMatch
      ? localMatches.slice(1, 4)
      : localMatches.slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Unified Header Card */}
      <div className="flex flex-col gap-1 rounded-xl border border-line bg-bg px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-base font-semibold tracking-tight text-fg">{copy.todayHeading}</h2>
        <p className="text-xs text-muted">{formatLocalizedDate(todayLog.date, locale)}</p>
      </div>

      {/* Two-Column Desktop Layout */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Column: Summary Ring + Water & Exercise */}
        <div className="space-y-5 lg:col-span-5">
          <CalorieRing
            goals={userProfile.goals}
            eatenCalories={totals.calories}
            burnedCalories={burnedCalories}
            eatenProtein={totals.protein}
            eatenCarbs={totals.carbs}
            eatenFat={totals.fat}
            onOpenMacroCalc={onOpenMacroCalc}
          />

          {/* Activity & Hydration Card */}
          <section className="divide-y divide-line rounded-xl border border-line bg-bg">
            {/* Exercise */}
            <div className="space-y-4 p-5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-fg">{copy.exerciseTitle}</h3>
                  <p className="mt-0.5 text-xs text-muted">{copy.exerciseSubtitle}</p>
                </div>
                <div className="flex shrink-0 items-baseline gap-3">
                  {burnedCalories > 0 && (
                    <button
                      type="button"
                      onClick={handleResetBurnedCalories}
                      className="cursor-pointer text-xs text-muted transition-colors hover:text-fg"
                    >
                      {copy.reset}
                    </button>
                  )}
                  <span className="font-mono text-lg font-semibold tabular-nums text-fg">
                    {burnedCalories}{" "}
                    <span className="font-sans text-xs font-normal text-muted">kcal</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-muted">{copy.decrease}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[50, 150, 300].map((val) => (
                      <button
                        key={`sub-${val}`}
                        type="button"
                        disabled={burnedCalories === 0}
                        onClick={() => handleAdjustBurnedCalories(-val)}
                        aria-label={copy.decreaseAria(val)}
                        className="mt-surface-subtle mt-surface-hover flex h-9 cursor-pointer items-center justify-center rounded-lg border border-line font-mono text-xs font-medium tabular-nums text-fg transition-colors disabled:pointer-events-none disabled:opacity-40"
                      >
                        −{val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-muted">{copy.increase}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[50, 150, 300].map((val) => (
                      <button
                        key={`add-${val}`}
                        type="button"
                        onClick={() => handleAdjustBurnedCalories(val)}
                        aria-label={copy.increaseAria(val)}
                        className="flex h-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-bg font-mono text-xs font-medium tabular-nums text-fg transition-colors hover:border-fg hover:bg-fg hover:text-bg"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Water */}
            <div className="space-y-3.5 p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-fg">{copy.waterTitle}</h3>
                <span className="font-mono text-sm font-medium tabular-nums text-fg">
                  {waterMl}
                  <span className="font-normal text-muted"> / {userProfile.goals.waterMl} ml</span>
                </span>
              </div>

              <div className="mt-track h-1.5 w-full overflow-hidden rounded-full">
                <div
                  style={{ width: `${waterPct}%` }}
                  className="h-full rounded-full bg-sky-600 transition-all duration-300 dark:bg-sky-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={waterMl === 0}
                  onClick={() => handleAdjustWater(-250)}
                  className="mt-surface-subtle mt-surface-hover inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-line font-mono text-xs font-medium tabular-nums text-fg transition-colors disabled:pointer-events-none disabled:opacity-40"
                >
                  <Minus className="size-3.5" aria-hidden />
                  <span>250 ml</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAdjustWater(250)}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-line bg-bg font-mono text-xs font-medium tabular-nums text-fg transition-colors hover:border-fg hover:bg-fg hover:text-bg"
                >
                  <Plus className="size-3.5" aria-hidden />
                  <span>250 ml</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAdjustWater(500)}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-line bg-bg font-mono text-xs font-medium tabular-nums text-fg transition-colors hover:border-fg hover:bg-fg hover:text-bg"
                >
                  <Plus className="size-3.5" aria-hidden />
                  <span>500 ml</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Meals Log */}
        <section className="divide-y divide-line rounded-xl border border-line bg-bg lg:col-span-7">
          <div className="flex items-center justify-between px-5 py-4">
            <h3 className="text-sm font-semibold text-fg">{copy.mealsTitle}</h3>
            <span className="font-mono text-xs tabular-nums text-muted">
              {copy.entriesCount((todayLog.foods || []).length)}
            </span>
          </div>

          {MEAL_ORDER.map((mealType) => {
            const mealFoods = (todayLog.foods || []).filter((f) => f.mealType === mealType);
            const mealCals = mealFoods.reduce((sum, f) => sum + f.calories, 0);
            const mealProtein = Math.round(mealFoods.reduce((sum, f) => sum + f.protein, 0));
            const isFormOpen = openMealForm === mealType;

            return (
              <div key={mealType} className="px-5 py-4 sm:py-5">
                {/* Meal Row Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-fg">{copy.mealTitles[mealType]}</h4>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-muted">
                      {mealFoods.length > 0
                        ? copy.mealSummary(mealCals, mealProtein)
                        : copy.noEntriesYet}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleMealForm(mealType)}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                      isFormOpen
                        ? "bg-fg text-bg"
                        : "border border-line bg-bg text-fg hover:border-muted"
                    }`}
                  >
                    {isFormOpen ? (
                      <>
                        <X className="size-3.5" aria-hidden />
                        <span>{copy.close}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="size-3.5" aria-hidden />
                        <span>{copy.add}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Inline Save-to-Personal-DB Prompt */}
                {pendingCustomSave && pendingCustomSave.mealType === mealType && (
                  <div className="mt-surface-subtle mt-3 flex flex-col justify-between gap-3 rounded-lg border border-line p-3 sm:flex-row sm:items-center">
                    <p className="text-xs text-fg">
                      {copy.saveCustomPrompt(pendingCustomSave.item.name)}{" "}
                      <span className="text-muted">{copy.saveCustomSubnote}</span>
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingCustomSave(null)}
                        className="h-8 cursor-pointer whitespace-nowrap rounded-lg px-3 text-xs font-medium text-muted transition-colors hover:text-fg"
                      >
                        {copy.no}
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmSaveCustom}
                        className="h-8 cursor-pointer whitespace-nowrap rounded-lg bg-fg px-3 text-xs font-medium text-bg transition-opacity hover:opacity-90"
                      >
                        {copy.addToList}
                      </button>
                    </div>
                  </div>
                )}

                {savedNoticeMeal === mealType && (
                  <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Check className="size-3.5" aria-hidden />
                    <span>{copy.savedToCustomNotice}</span>
                  </div>
                )}

                {/* Smart Inline Quick-Add Form */}
                {isFormOpen && (
                  <form
                    onSubmit={(e) => handleAddFoodSubmit(e, mealType)}
                    className="mt-surface-subtle mt-4 space-y-3 rounded-xl border border-line p-4"
                  >
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="min-w-0 sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-medium text-muted">
                          {copy.foodAndAmountLabel}
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={foodInput}
                          onChange={(e) => handleFoodInputChange(e.target.value)}
                          placeholder={copy.foodPlaceholder}
                          className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-base text-fg focus:border-muted focus:outline-none sm:text-sm"
                        />

                        {activeFood && (
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate text-emerald-700 dark:text-emerald-400">
                              {copy.matchedLabel}{" "}
                              <span className="font-medium">{activeFood.name}</span>
                              {activeFood.brand ? ` (${activeFood.brand})` : ""} ·{" "}
                              <span className="font-mono tabular-nums">
                                {matchUnitLabel || `${grams}g`}
                              </span>{" "}
                              ·{" "}
                              {activeFood.source === "openfoodfacts"
                                ? copy.sourceOff
                                : activeFood.source === "custom"
                                  ? copy.sourceCustom
                                  : copy.sourceLocal}
                            </span>
                            {activeFood.source !== "openfoodfacts" &&
                              parsedInput.cleanQuery.length >= 3 &&
                              forceOnlineQuery === null && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLockedSelection(false);
                                    setForceOnlineQuery(parsedInput.cleanQuery);
                                  }}
                                  className="shrink-0 cursor-pointer whitespace-nowrap text-muted underline underline-offset-2 hover:text-fg"
                                >
                                  {copy.searchOnlineBtn}
                                </button>
                              )}
                          </div>
                        )}

                        {(alternativeLocalSuggestions.length > 0 ||
                          onlineLoading ||
                          onlineResults.length > 0) && (
                          <div className="mt-1.5 divide-y divide-line overflow-hidden rounded-lg border border-line bg-bg">
                            {alternativeLocalSuggestions.map((match) => (
                              <button
                                key={match.item.id}
                                type="button"
                                onClick={() => handlePickFood(match.item)}
                                className="mt-surface-hover flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors"
                              >
                                <span className="min-w-0 truncate">
                                  <span className="font-medium text-fg">{match.item.name}</span>
                                  <span className="text-muted">
                                    {" "}
                                    ·{" "}
                                    {match.item.source === "custom"
                                      ? copy.sourceCustom
                                      : copy.sourceLocal}
                                  </span>
                                </span>
                                <span className="shrink-0 font-mono tabular-nums text-muted">
                                  100g · {match.item.calories} kcal
                                </span>
                              </button>
                            ))}

                            {onlineLoading && (
                              <div className="px-3 py-2 text-xs text-muted">
                                {copy.searchingOnline}
                              </div>
                            )}

                            {!onlineLoading &&
                              onlineResults.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handlePickFood(item)}
                                  className="mt-surface-hover flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors"
                                >
                                  <span className="min-w-0 truncate">
                                    <span className="font-medium text-fg">{item.name}</span>
                                    {item.brand && (
                                      <span className="text-muted"> · {item.brand}</span>
                                    )}
                                    <span className="text-muted"> · {copy.sourceOff}</span>
                                  </span>
                                  <span className="shrink-0 font-mono tabular-nums text-muted">
                                    100g · {item.calories} kcal
                                  </span>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <label className="mb-1 block text-[11px] font-medium text-muted">
                          {copy.amountGramsLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={grams}
                          onChange={(e) => handleGramsChange(e.target.value)}
                          className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="min-w-0">
                        <label className="mb-1 block truncate text-[11px] font-medium text-muted">
                          {copy.caloriesLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={calories}
                          onChange={(e) => {
                            setCalories(e.target.value);
                            setManualMacrosEdited(true);
                          }}
                          placeholder="0"
                          className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block truncate text-[11px] font-medium text-muted">
                          {copy.proteinLabel}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={protein}
                          onChange={(e) => {
                            setProtein(e.target.value);
                            setManualMacrosEdited(true);
                          }}
                          placeholder="0"
                          className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block truncate text-[11px] font-medium text-muted">
                          {copy.carbsLabel}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={carbs}
                          onChange={(e) => {
                            setCarbs(e.target.value);
                            setManualMacrosEdited(true);
                          }}
                          placeholder="0"
                          className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block truncate text-[11px] font-medium text-muted">
                          {copy.fatLabel}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={fat}
                          onChange={(e) => {
                            setFat(e.target.value);
                            setManualMacrosEdited(true);
                          }}
                          placeholder="0"
                          className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          resetForm();
                          onChangeOpenMealForm(null);
                        }}
                        className="h-9 cursor-pointer rounded-lg px-3.5 text-xs font-medium text-muted transition-colors hover:text-fg"
                      >
                        {copy.cancel}
                      </button>
                      <button
                        type="submit"
                        className="h-9 cursor-pointer rounded-lg bg-fg px-4 text-xs font-medium text-bg transition-opacity hover:opacity-90"
                      >
                        {copy.addToMeal}
                      </button>
                    </div>
                  </form>
                )}

                {/* Logged Food Items */}
                {mealFoods.length > 0 && (
                  <ul className="mt-4 divide-y divide-line border-t border-line">
                    {mealFoods.map((food) => (
                      <li
                        key={food.id}
                        className="flex items-center justify-between gap-3 py-3 first:pt-3 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-fg">{food.name}</div>
                          <div className="mt-0.5 font-mono text-xs tabular-nums text-muted">
                            {food.grams}g · {copy.macroShort(food.protein, food.carbs, food.fat)}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-sm font-medium tabular-nums text-fg">
                            {food.calories} kcal
                          </span>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteFood(food)}
                            aria-label={copy.deleteEntryAria(food.name)}
                            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};
