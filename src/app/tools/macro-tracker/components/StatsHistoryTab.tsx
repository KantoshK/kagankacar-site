"use client";

import React, { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";
import type { DailyLog, UserProfile, WeightEntry } from "../types";

interface StatsHistoryTabProps {
  userProfile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  weightEntries: WeightEntry[];
  onUpdateWeightEntries: (entries: WeightEntry[]) => void;
}

const COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    weeklyCalories: string;
    avgAndGoal: (avg: number, goal: number) => string;
    weightTracking: string;
    currentAndGoal: (curr: number, target: number) => string;
    onTarget: string;
    toLose: (diff: number) => string;
    toGain: (diff: number) => string;
    targetLine: (kg: number) => string;
    noWeightYet: string;
    todayWeightLabel: string;
    saved: string;
    saveWeight: string;
    weekdays: string[];
  }
> = {
  en: {
    title: "Progress",
    subtitle: "7-day calorie intake and weight trend",
    weeklyCalories: "Weekly Calories",
    avgAndGoal: (avg, goal) => `Avg ${avg} kcal · Goal ${goal} kcal`,
    weightTracking: "Weight Tracking",
    currentAndGoal: (curr, target) => `Current ${curr} kg · Goal ${target} kg`,
    onTarget: "On target",
    toLose: (diff) => `${diff} kg above goal`,
    toGain: (diff) => `${diff} kg below goal`,
    targetLine: (kg) => `Goal ${kg} kg`,
    noWeightYet: "Log at least 2 weight entries to display your trend chart.",
    todayWeightLabel: "Today's weight (kg)",
    saved: "Saved",
    saveWeight: "Save Weight",
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  tr: {
    title: "Gelişim",
    subtitle: "Son 7 günün kalori ve kilo eğilimi",
    weeklyCalories: "Haftalık Kalori",
    avgAndGoal: (avg, goal) => `Ortalama ${avg} kcal · Hedef ${goal} kcal`,
    weightTracking: "Kilo Takibi",
    currentAndGoal: (curr, target) => `Mevcut ${curr} kg · Hedef ${target} kg`,
    onTarget: "Hedefte",
    toLose: (diff) => `-${diff} kg hedefe`,
    toGain: (diff) => `+${diff} kg hedefe`,
    targetLine: (kg) => `Hedef ${kg} kg`,
    noWeightYet: "Grafiğin oluşması için en az 2 kilo kaydı ekleyin.",
    todayWeightLabel: "Bugünkü kilo (kg)",
    saved: "Kaydedildi",
    saveWeight: "Kilo Kaydet",
    weekdays: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
  },
  de: {
    title: "Verlauf",
    subtitle: "Kalorien- und Gewichtstrend der letzten 7 Tage",
    weeklyCalories: "Wochenkalorien",
    avgAndGoal: (avg, goal) => `Ø ${avg} kcal · Ziel ${goal} kcal`,
    weightTracking: "Gewichtsverlauf",
    currentAndGoal: (curr, target) => `Aktuell ${curr} kg · Ziel ${target} kg`,
    onTarget: "Am Ziel",
    toLose: (diff) => `-${diff} kg bis Ziel`,
    toGain: (diff) => `+${diff} kg bis Ziel`,
    targetLine: (kg) => `Ziel ${kg} kg`,
    noWeightYet: "Erfasse mindestens 2 Gewichtseinträge für die Trendlinie.",
    todayWeightLabel: "Heutiges Gewicht (kg)",
    saved: "Gespeichert",
    saveWeight: "Speichern",
    weekdays: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
  },
};

export const StatsHistoryTab: React.FC<StatsHistoryTabProps> = ({
  userProfile,
  dailyLogs,
  weightEntries,
  onUpdateWeightEntries,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale] ?? COPY.en;

  const [weightInput, setWeightInput] = useState<string>(String(userProfile.weightKg || 78));
  const [justLogged, setJustLogged] = useState(false);

  const last7DaysData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const dateStr = `${year}-${month}-${day}`;
    const dayName = copy.weekdays[d.getDay()];
    const log = dailyLogs[dateStr];

    let totalCals = 0;
    if (log && log.foods) {
      log.foods.forEach((f) => {
        totalCals += f.calories;
      });
    }

    return {
      date: dateStr,
      dayName,
      calories: totalCals,
    };
  });

  const activeDays = last7DaysData.filter((d) => d.calories > 0);
  const avgCalories =
    activeDays.length > 0
      ? Math.round(activeDays.reduce((acc, curr) => acc + curr.calories, 0) / activeDays.length)
      : 0;

  const maxCalScale = Math.max(
    userProfile.goals.calories * 1.15,
    ...last7DaysData.map((d) => d.calories),
    1000
  );
  const targetLinePct = Math.min(100, Math.round((userProfile.goals.calories / maxCalScale) * 100));

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(weightInput);
    if (!parsed || parsed < 25 || parsed > 300) return;

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;

    const newEntry: WeightEntry = {
      id: `w-${Date.now()}`,
      date: todayStr,
      weightKg: Number(parsed.toFixed(1)),
    };

    const updated = [newEntry, ...weightEntries.filter((item) => item.date !== todayStr)];
    onUpdateWeightEntries(updated);
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2000);
  };

  const sortedWeight = [...weightEntries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10);

  const latestWeight =
    sortedWeight.length > 0 ? sortedWeight[sortedWeight.length - 1].weightKg : userProfile.weightKg;
  const weightDiff = Number((latestWeight - userProfile.targetWeightKg).toFixed(1));

  const minW =
    Math.min(...sortedWeight.map((w) => w.weightKg), userProfile.targetWeightKg, latestWeight) - 1;
  const maxW =
    Math.max(...sortedWeight.map((w) => w.weightKg), userProfile.targetWeightKg, latestWeight) + 1;
  const rangeW = Math.max(1, maxW - minW);

  const getY = (val: number) => 96 - ((val - minW) / rangeW) * 76;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1 rounded-xl border border-line bg-bg px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-base font-semibold tracking-tight text-fg">{copy.title}</h2>
        <p className="text-xs text-muted">{copy.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* 7-Day Calorie Bar Chart */}
        <section className="space-y-5 rounded-xl border border-line bg-bg p-5 sm:p-6 lg:col-span-6">
          <div>
            <h3 className="text-sm font-semibold text-fg">{copy.weeklyCalories}</h3>
            <p className="mt-0.5 font-mono text-xs tabular-nums text-muted">
              {copy.avgAndGoal(avgCalories, userProfile.goals.calories)}
            </p>
          </div>

          <div className="relative h-48 pt-6">
            <div
              style={{ bottom: `${targetLinePct * 0.78 + 20}%` }}
              className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-muted/40"
            />

            <div className="flex h-full items-end justify-between gap-2">
              {last7DaysData.map((d) => {
                const heightPct =
                  d.calories > 0 ? Math.max(6, Math.round((d.calories / maxCalScale) * 100)) : 0;
                const isOver = d.calories > userProfile.goals.calories;

                return (
                  <div
                    key={d.date}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="h-3.5 font-mono text-[10px] tabular-nums text-muted">
                      {d.calories > 0 ? d.calories : ""}
                    </span>
                    <div className="mt-track flex w-full flex-1 items-end overflow-hidden rounded-md">
                      {heightPct > 0 && (
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-md transition-all duration-300 ${
                            isOver ? "bg-amber-600 dark:bg-amber-400" : "bg-fg"
                          }`}
                        />
                      )}
                    </div>
                    <span className="text-xs font-medium text-muted">{d.dayName}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Weight Progression & Inline Log */}
        <section className="space-y-5 rounded-xl border border-line bg-bg p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-fg">{copy.weightTracking}</h3>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-muted">
                {copy.currentAndGoal(latestWeight, userProfile.targetWeightKg)}
              </p>
            </div>
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
              {weightDiff === 0
                ? copy.onTarget
                : weightDiff > 0
                  ? copy.toLose(weightDiff)
                  : copy.toGain(Math.abs(weightDiff))}
            </span>
          </div>

          {/* Minimal SVG Chart */}
          {sortedWeight.length >= 2 ? (
            <div className="h-44 w-full">
              <svg className="h-full w-full overflow-visible" viewBox="0 0 320 110">
                <line x1="0" y1="20" x2="320" y2="20" strokeWidth="1" className="mt-chart-guide" />
                <line x1="0" y1="58" x2="320" y2="58" strokeWidth="1" className="mt-chart-guide" />
                <line x1="0" y1="96" x2="320" y2="96" strokeWidth="1" className="mt-chart-guide" />

                <line
                  x1="0"
                  y1={getY(userProfile.targetWeightKg)}
                  x2="320"
                  y2={getY(userProfile.targetWeightKg)}
                  stroke="#16a34a"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />
                <text
                  x="4"
                  y={getY(userProfile.targetWeightKg) - 5}
                  fill="#16a34a"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {copy.targetLine(userProfile.targetWeightKg)}
                </text>

                {(() => {
                  const points = sortedWeight.map((w, idx) => ({
                    x: 8 + (idx / (sortedWeight.length - 1)) * 304,
                    y: getY(w.weightKg),
                  }));
                  const pathD = points
                    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
                    .join(" ");

                  return (
                    <>
                      <path
                        d={pathD}
                        fill="none"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mt-chart-line"
                      />
                      {points.map((p, i) => (
                        <circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={i === points.length - 1 ? "4" : "2.75"}
                          strokeWidth="1.75"
                          className={`mt-chart-line ${
                            i === points.length - 1 ? "mt-chart-dot-active" : "mt-chart-dot-fill"
                          }`}
                        />
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
          ) : (
            <div className="mt-surface-subtle flex h-32 items-center justify-center rounded-lg border border-line px-4 text-center text-xs text-muted">
              {copy.noWeightYet}
            </div>
          )}

          {/* Inline Weight Entry Form */}
          <form
            onSubmit={handleLogWeight}
            className="flex items-end gap-2.5 border-t border-line pt-4"
          >
            <div className="min-w-0 flex-1">
              <label
                htmlFor="weight-log-input"
                className="mb-1 block text-xs font-medium text-muted"
              >
                {copy.todayWeightLabel}
              </label>
              <input
                id="weight-log-input"
                type="number"
                step="0.1"
                min={25}
                max={300}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm tabular-nums text-fg focus:border-muted focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className={`h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-4 text-xs font-medium transition-opacity hover:opacity-90 ${
                justLogged
                  ? "bg-emerald-700 text-white dark:bg-emerald-600"
                  : "bg-fg text-bg"
              }`}
            >
              {justLogged ? copy.saved : copy.saveWeight}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
