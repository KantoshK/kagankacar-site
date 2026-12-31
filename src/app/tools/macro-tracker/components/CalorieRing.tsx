"use client";

import React from "react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";
import type { MacroGoals } from "../types";

interface CalorieRingProps {
  goals: MacroGoals;
  eatenCalories: number;
  burnedCalories: number;
  eatenProtein: number;
  eatenCarbs: number;
  eatenFat: number;
  onOpenMacroCalc?: () => void;
}

const COPY: Record<
  Locale,
  {
    title: string;
    editGoals: string;
    over: string;
    remaining: string;
    dailyGoal: string;
    intake: string;
    exercise: string;
    netCalories: string;
    protein: string;
    carbs: string;
    fat: string;
  }
> = {
  en: {
    title: "Daily Calorie Summary",
    editGoals: "Edit goals",
    over: "Over",
    remaining: "Remaining",
    dailyGoal: "Daily goal",
    intake: "Intake",
    exercise: "Exercise",
    netCalories: "Net calories",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fat",
  },
  tr: {
    title: "Günlük Kalori Özeti",
    editGoals: "Hedefleri düzenle",
    over: "Aşılan",
    remaining: "Kalan",
    dailyGoal: "Günlük hedef",
    intake: "Alınan",
    exercise: "Egzersiz",
    netCalories: "Net kalori",
    protein: "Protein",
    carbs: "Karbonhidrat",
    fat: "Yağ",
  },
  de: {
    title: "Tagesübersicht Kalorien",
    editGoals: "Ziele bearbeiten",
    over: "Überschritten",
    remaining: "Verbleibend",
    dailyGoal: "Tagesziel",
    intake: "Aufgenommen",
    exercise: "Aktivität",
    netCalories: "Nettokalorien",
    protein: "Protein",
    carbs: "Kohlenhydrate",
    fat: "Fett",
  },
};

export const CalorieRing: React.FC<CalorieRingProps> = ({
  goals,
  eatenCalories,
  burnedCalories,
  eatenProtein,
  eatenCarbs,
  eatenFat,
  onOpenMacroCalc,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale] ?? COPY.en;

  const netCalories = Math.max(0, eatenCalories - burnedCalories);
  const diff = goals.calories - netCalories;
  const isOver = diff < 0;
  const remainingDisplay = Math.abs(diff);
  const progressRatio = goals.calories > 0 ? Math.min(1, netCalories / goals.calories) : 0;

  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const macros = [
    {
      label: copy.protein,
      eaten: Math.round(eatenProtein),
      goal: goals.proteinGrams,
      barColor: "bg-blue-600 dark:bg-blue-400",
    },
    {
      label: copy.carbs,
      eaten: Math.round(eatenCarbs),
      goal: goals.carbsGrams,
      barColor: "bg-amber-600 dark:bg-amber-400",
    },
    {
      label: copy.fat,
      eaten: Math.round(eatenFat),
      goal: goals.fatGrams,
      barColor: "bg-rose-600 dark:bg-rose-400",
    },
  ];

  return (
    <section className="rounded-xl border border-line bg-bg p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-fg">{copy.title}</h2>
        {onOpenMacroCalc && (
          <button
            type="button"
            onClick={onOpenMacroCalc}
            className="cursor-pointer whitespace-nowrap text-xs font-medium text-muted transition-colors hover:text-fg"
          >
            {copy.editGoals}
          </button>
        )}
      </div>

      {/* Ring & Breakdown */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative mx-auto flex size-36 shrink-0 items-center justify-center sm:mx-0">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 144 144" aria-hidden="true">
            <circle
              cx="72"
              cy="72"
              r={radius}
              strokeWidth="9"
              fill="transparent"
              className="mt-ring-track"
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              stroke={isOver ? "#d97706" : "#16a34a"}
              strokeWidth="9"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-muted">
              {isOver ? copy.over : copy.remaining}
            </span>
            <span
              className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${
                isOver ? "text-amber-600 dark:text-amber-400" : "text-fg"
              }`}
            >
              {remainingDisplay}
            </span>
            <span className="text-[11px] text-muted">kcal</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 divide-y divide-line">
          <div className="flex items-center justify-between gap-2 py-2 text-sm">
            <span className="text-muted">{copy.dailyGoal}</span>
            <span className="font-mono font-medium tabular-nums text-fg">
              {goals.calories} kcal
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 py-2 text-sm">
            <span className="text-muted">{copy.intake}</span>
            <span className="font-mono font-medium tabular-nums text-fg">
              +{eatenCalories} kcal
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 py-2 text-sm">
            <span className="text-muted">{copy.exercise}</span>
            <span className="font-mono font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
              -{burnedCalories} kcal
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2.5 text-sm">
            <span className="font-medium text-fg">{copy.netCalories}</span>
            <span className="font-mono font-semibold tabular-nums text-fg">
              {netCalories} kcal
            </span>
          </div>
        </div>
      </div>

      {/* Macro Bars */}
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-5 sm:gap-4">
        {macros.map((m) => {
          const pct = m.goal > 0 ? Math.min(100, Math.round((m.eaten / m.goal) * 100)) : 0;
          return (
            <div key={m.label} className="min-w-0 space-y-2">
              <div className="flex items-baseline justify-between gap-1">
                <span className="truncate text-xs font-medium text-fg">{m.label}</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted">
                  {pct}%
                </span>
              </div>
              <div className="mt-track h-1.5 w-full overflow-hidden rounded-full">
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${m.barColor}`}
                />
              </div>
              <div className="font-mono text-xs tabular-nums text-fg">
                {m.eaten}
                <span className="text-muted"> / {m.goal}g</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
