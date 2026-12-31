"use client";

import React, { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";
import type { MacroGoals, UserProfile } from "../types";

interface MacroCalculatorTabProps {
  userProfile: UserProfile;
  onUpdateProfile: (updatedProfile: UserProfile) => void;
}

const COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    genderLabel: string;
    male: string;
    female: string;
    ageLabel: string;
    heightLabel: string;
    currentWeightLabel: string;
    targetWeightLabel: string;
    goalLabel: string;
    activityLabel: string;
    goals: { id: UserProfile["goal"]; label: string; note: string }[];
    activities: { value: UserProfile["activityLevel"]; label: string; mult: number }[];
    recommendedTitle: string;
    recommendedSubtitle: string;
    kcalPerDay: string;
    bmrLabel: string;
    tdeeLabel: string;
    waterLabel: string;
    protein: string;
    carbs: string;
    fat: string;
    pctPrefix: boolean;
    savedBtn: string;
    applyBtn: string;
  }
> = {
  en: {
    title: "Macro Calculator",
    subtitle: "Mifflin-St Jeor basal metabolic rate calculation",
    genderLabel: "Gender",
    male: "Male",
    female: "Female",
    ageLabel: "Age",
    heightLabel: "Height (cm)",
    currentWeightLabel: "Current (kg)",
    targetWeightLabel: "Target (kg)",
    goalLabel: "Goal",
    activityLabel: "Activity level",
    goals: [
      { id: "kilo_verme", label: "Fat loss", note: "20% calorie deficit" },
      { id: "kilo_koruma", label: "Maintenance", note: "Balanced TDEE" },
      { id: "kas_yapma", label: "Muscle gain", note: "12% calorie surplus" },
    ],
    activities: [
      { value: "sedentary", label: "Sedentary (Desk job, no exercise)", mult: 1.2 },
      { value: "light", label: "Lightly active (1–3 workouts / week)", mult: 1.375 },
      { value: "moderate", label: "Moderately active (3–5 workouts / week)", mult: 1.55 },
      { value: "active", label: "Very active (6–7 workouts / week)", mult: 1.725 },
      { value: "very_active", label: "Athletic / Heavy physical work", mult: 1.9 },
    ],
    recommendedTitle: "Recommended Daily Goal",
    recommendedSubtitle: "Updates live as you adjust",
    kcalPerDay: "kcal / day",
    bmrLabel: "Basal metabolic rate (BMR)",
    tdeeLabel: "Daily expenditure (TDEE)",
    waterLabel: "Suggested daily water",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fat",
    pctPrefix: false,
    savedBtn: "Goals saved",
    applyBtn: "Apply Goals",
  },
  tr: {
    title: "Makro Hesaplayıcı",
    subtitle: "Mifflin-St Jeor bazal metabolizma hesabı",
    genderLabel: "Cinsiyet",
    male: "Erkek",
    female: "Kadın",
    ageLabel: "Yaş",
    heightLabel: "Boy (cm)",
    currentWeightLabel: "Mevcut (kg)",
    targetWeightLabel: "Hedef (kg)",
    goalLabel: "Hedef",
    activityLabel: "Aktivite seviyesi",
    goals: [
      { id: "kilo_verme", label: "Kilo verme", note: "%20 kalori açığı" },
      { id: "kilo_koruma", label: "Form koruma", note: "Dengeli TDEE" },
      { id: "kas_yapma", label: "Kas kazanımı", note: "%12 kalori fazlası" },
    ],
    activities: [
      { value: "sedentary", label: "Hareketsiz (Masa başı, spor yok)", mult: 1.2 },
      { value: "light", label: "Az hareketli (Haftada 1–3 gün antrenman)", mult: 1.375 },
      { value: "moderate", label: "Orta hareketli (Haftada 3–5 gün antrenman)", mult: 1.55 },
      { value: "active", label: "Çok hareketli (Haftada 6–7 gün antrenman)", mult: 1.725 },
      { value: "very_active", label: "Atletik / Ağır fiziksel aktivite", mult: 1.9 },
    ],
    recommendedTitle: "Önerilen Günlük Hedef",
    recommendedSubtitle: "Değerler anlık güncellenir",
    kcalPerDay: "kcal / gün",
    bmrLabel: "Bazal metabolizma (BMR)",
    tdeeLabel: "Günlük harcama (TDEE)",
    waterLabel: "Günlük su önerisi",
    protein: "Protein",
    carbs: "Karbonhidrat",
    fat: "Yağ",
    pctPrefix: true,
    savedBtn: "Hedefler kaydedildi",
    applyBtn: "Hedefleri Uygula",
  },
  de: {
    title: "Makro-Rechner",
    subtitle: "Mifflin-St.-Jeor-Grundumsatzberechnung",
    genderLabel: "Geschlecht",
    male: "Männlich",
    female: "Weiblich",
    ageLabel: "Alter",
    heightLabel: "Größe (cm)",
    currentWeightLabel: "Aktuell (kg)",
    targetWeightLabel: "Ziel (kg)",
    goalLabel: "Ziel",
    activityLabel: "Aktivitätslevel",
    goals: [
      { id: "kilo_verme", label: "Abnehmen", note: "20 % Kaloriendefizit" },
      { id: "kilo_koruma", label: "Gewicht halten", note: "Ausgewogener TDEE" },
      { id: "kas_yapma", label: "Muskelaufbau", note: "12 % Kalorienüberschuss" },
    ],
    activities: [
      { value: "sedentary", label: "Wenig aktiv (Bürojob, kein Sport)", mult: 1.2 },
      { value: "light", label: "Leicht aktiv (1–3 Trainings / Woche)", mult: 1.375 },
      { value: "moderate", label: "Moderat aktiv (3–5 Trainings / Woche)", mult: 1.55 },
      { value: "active", label: "Sehr aktiv (6–7 Trainings / Woche)", mult: 1.725 },
      { value: "very_active", label: "Athletisch / Schwere körperliche Arbeit", mult: 1.9 },
    ],
    recommendedTitle: "Empfohlenes Tagesziel",
    recommendedSubtitle: "Aktualisiert sich live",
    kcalPerDay: "kcal / Tag",
    bmrLabel: "Grundumsatz (BMR)",
    tdeeLabel: "Gesamtumsatz (TDEE)",
    waterLabel: "Empfohlene Wassermenge",
    protein: "Protein",
    carbs: "Kohlenhydrate",
    fat: "Fett",
    pctPrefix: false,
    savedBtn: "Ziele gespeichert",
    applyBtn: "Ziele übernehmen",
  },
};

export const MacroCalculatorTab: React.FC<MacroCalculatorTabProps> = ({
  userProfile,
  onUpdateProfile,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale] ?? COPY.en;

  const [gender, setGender] = useState<"male" | "female">(userProfile.gender || "male");
  const [age, setAge] = useState<number>(userProfile.age || 26);
  const [weightKg, setWeightKg] = useState<number>(userProfile.weightKg || 78);
  const [heightCm, setHeightCm] = useState<number>(userProfile.heightCm || 180);
  const [targetWeightKg, setTargetWeightKg] = useState<number>(userProfile.targetWeightKg || 75);
  const [activityLevel, setActivityLevel] = useState<UserProfile["activityLevel"]>(
    userProfile.activityLevel || "moderate"
  );
  const [goal, setGoal] = useState<UserProfile["goal"]>(userProfile.goal || "kilo_verme");
  const [saved, setSaved] = useState(false);

  const calculation = useMemo(() => {
    const safeWeight = Math.max(30, weightKg || 70);
    const safeHeight = Math.max(120, heightCm || 170);
    const safeAge = Math.max(14, age || 25);

    let bmr = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
    bmr += gender === "male" ? 5 : -161;

    const activity = copy.activities.find((a) => a.value === activityLevel);
    const tdee = Math.round(bmr * (activity?.mult || 1.55));

    let targetCalories = tdee;
    if (goal === "kilo_verme") targetCalories = Math.round(tdee * 0.8);
    else if (goal === "kas_yapma") targetCalories = Math.round(tdee * 1.12);

    const proteinGrams = Math.round(safeWeight * (goal === "kilo_koruma" ? 1.8 : 2.0));
    const fatGrams = Math.round((targetCalories * 0.25) / 9);
    const remainingCal = targetCalories - (proteinGrams * 4 + fatGrams * 9);
    const carbsGrams = Math.max(50, Math.round(remainingCal / 4));
    const waterMl = Math.round((safeWeight * 35) / 50) * 50;

    const proteinPct = Math.round(((proteinGrams * 4) / targetCalories) * 100);
    const fatPct = Math.round(((fatGrams * 9) / targetCalories) * 100);
    const carbsPct = Math.max(0, 100 - proteinPct - fatPct);

    return {
      bmr: Math.round(bmr),
      tdee,
      targetCalories,
      proteinGrams,
      carbsGrams,
      fatGrams,
      waterMl,
      proteinPct,
      carbsPct,
      fatPct,
    };
  }, [gender, age, weightKg, heightCm, activityLevel, goal, copy.activities]);

  const markDirty = () => {
    if (saved) setSaved(false);
  };

  const handleApplyGoals = () => {
    const newGoals: MacroGoals = {
      calories: calculation.targetCalories,
      proteinGrams: calculation.proteinGrams,
      carbsGrams: calculation.carbsGrams,
      fatGrams: calculation.fatGrams,
      fiberGrams: 30,
      waterMl: calculation.waterMl,
    };

    onUpdateProfile({
      ...userProfile,
      gender,
      age,
      weightKg,
      heightCm,
      targetWeightKg,
      activityLevel,
      goal,
      goals: newGoals,
    });
    setSaved(true);
  };

  const formatPct = (pct: number) => (copy.pctPrefix ? `%${pct}` : `${pct}%`);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-line bg-bg px-5 py-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-base font-semibold tracking-tight text-fg">{copy.title}</h2>
        <p className="text-xs text-muted">{copy.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Form Card */}
        <section className="space-y-5 rounded-xl border border-line bg-bg p-5 sm:p-6 lg:col-span-7">
          {/* Gender & Age */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-medium text-muted">
                {copy.genderLabel}
              </label>
              <div className="mt-surface-subtle grid grid-cols-2 gap-1 rounded-lg border border-line p-1">
                <button
                  type="button"
                  onClick={() => {
                    setGender("male");
                    markDirty();
                  }}
                  className={`h-8 cursor-pointer rounded-md text-xs font-medium transition-colors ${
                    gender === "male"
                      ? "bg-fg text-bg"
                      : "text-muted hover:text-fg"
                  }`}
                >
                  {copy.male}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGender("female");
                    markDirty();
                  }}
                  className={`h-8 cursor-pointer rounded-md text-xs font-medium transition-colors ${
                    gender === "female"
                      ? "bg-fg text-bg"
                      : "text-muted hover:text-fg"
                  }`}
                >
                  {copy.female}
                </button>
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="calc-age" className="mb-1.5 block text-xs font-medium text-muted">
                {copy.ageLabel}
              </label>
              <input
                id="calc-age"
                type="number"
                min={14}
                max={100}
                value={age}
                onChange={(e) => {
                  setAge(Number(e.target.value));
                  markDirty();
                }}
                className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
              />
            </div>
          </div>

          {/* Measurements */}
          <div className="grid grid-cols-3 gap-3">
            <div className="min-w-0">
              <label htmlFor="calc-height" className="mb-1.5 block truncate text-xs font-medium text-muted">
                {copy.heightLabel}
              </label>
              <input
                id="calc-height"
                type="number"
                min={120}
                max={230}
                value={heightCm}
                onChange={(e) => {
                  setHeightCm(Number(e.target.value));
                  markDirty();
                }}
                className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="calc-weight" className="mb-1.5 block truncate text-xs font-medium text-muted">
                {copy.currentWeightLabel}
              </label>
              <input
                id="calc-weight"
                type="number"
                step="0.1"
                min={30}
                max={250}
                value={weightKg}
                onChange={(e) => {
                  setWeightKg(Number(e.target.value));
                  markDirty();
                }}
                className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="calc-target" className="mb-1.5 block truncate text-xs font-medium text-muted">
                {copy.targetWeightLabel}
              </label>
              <input
                id="calc-target"
                type="number"
                step="0.1"
                min={30}
                max={250}
                value={targetWeightKg}
                onChange={(e) => {
                  setTargetWeightKg(Number(e.target.value));
                  markDirty();
                }}
                className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
              />
            </div>
          </div>

          {/* Goal Selector */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-muted">{copy.goalLabel}</span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {copy.goals.map((g) => {
                const isSelected = goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setGoal(g.id);
                      markDirty();
                    }}
                    className={`cursor-pointer rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? "border-fg bg-fg text-bg"
                        : "border-line bg-bg text-fg hover:border-muted"
                    }`}
                  >
                    <div className="text-sm font-medium">{g.label}</div>
                    <div
                      className={`mt-0.5 text-xs ${
                        isSelected ? "opacity-75" : "text-muted"
                      }`}
                    >
                      {g.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Activity Level */}
          <div>
            <label htmlFor="calc-activity" className="mb-1.5 block text-xs font-medium text-muted">
              {copy.activityLabel}
            </label>
            <select
              id="calc-activity"
              value={activityLevel}
              onChange={(e) => {
                setActivityLevel(e.target.value as UserProfile["activityLevel"]);
                markDirty();
              }}
              className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-fg focus:border-muted focus:outline-none"
            >
              {copy.activities.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Live Result Summary Card */}
        <section className="space-y-5 rounded-xl border border-line bg-bg p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-fg">{copy.recommendedTitle}</h3>
              <p className="mt-0.5 text-xs text-muted">{copy.recommendedSubtitle}</p>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-fg">
                {calculation.targetCalories}
              </div>
              <div className="text-xs text-muted">{copy.kcalPerDay}</div>
            </div>
          </div>

          {/* BMR, TDEE, Water */}
          <div className="divide-y divide-line text-sm">
            <div className="flex justify-between gap-2 py-2">
              <span className="text-muted">{copy.bmrLabel}</span>
              <span className="font-mono font-medium tabular-nums text-fg">
                {calculation.bmr} kcal
              </span>
            </div>
            <div className="flex justify-between gap-2 py-2">
              <span className="text-muted">{copy.tdeeLabel}</span>
              <span className="font-mono font-medium tabular-nums text-fg">
                {calculation.tdee} kcal
              </span>
            </div>
            <div className="flex justify-between gap-2 py-2">
              <span className="text-muted">{copy.waterLabel}</span>
              <span className="font-mono font-medium tabular-nums text-fg">
                {calculation.waterMl} ml
              </span>
            </div>
          </div>

          {/* Macro Distribution */}
          <div className="space-y-3 pt-1">
            <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full">
              <div
                style={{ width: `${calculation.proteinPct}%` }}
                className="h-full bg-blue-600 dark:bg-blue-400"
              />
              <div
                style={{ width: `${calculation.carbsPct}%` }}
                className="h-full bg-amber-600 dark:bg-amber-400"
              />
              <div
                style={{ width: `${calculation.fatPct}%` }}
                className="h-full bg-rose-600 dark:bg-rose-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="min-w-0">
                <div className="truncate text-xs text-muted">{copy.protein}</div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-fg">
                  {calculation.proteinGrams}g
                </div>
                <div className="font-mono text-[11px] tabular-nums text-muted">
                  {formatPct(calculation.proteinPct)}
                </div>
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs text-muted">{copy.carbs}</div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-fg">
                  {calculation.carbsGrams}g
                </div>
                <div className="font-mono text-[11px] tabular-nums text-muted">
                  {formatPct(calculation.carbsPct)}
                </div>
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs text-muted">{copy.fat}</div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-fg">
                  {calculation.fatGrams}g
                </div>
                <div className="font-mono text-[11px] tabular-nums text-muted">
                  {formatPct(calculation.fatPct)}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyGoals}
            className={`inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 ${
              saved
                ? "bg-emerald-700 text-white dark:bg-emerald-600"
                : "bg-fg text-bg"
            }`}
          >
            {saved ? (
              <>
                <Check className="size-4" aria-hidden />
                <span>{copy.savedBtn}</span>
              </>
            ) : (
              <span>{copy.applyBtn}</span>
            )}
          </button>
        </section>
      </div>
    </div>
  );
};
