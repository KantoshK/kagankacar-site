"use client";

import { useEffect, useState } from "react";
import { BarChart3, Calculator, Plus, Utensils } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import type { Locale } from "@/lib/i18n";
import type {
  DailyLog,
  FoodItem,
  LoggedFood,
  MacroTab,
  MealType,
  UserProfile,
  WeightEntry,
} from "./types";
import {
  getTodayDateString,
  loadDailyLogs,
  loadFoodDatabase,
  loadUserProfile,
  loadWeightEntries,
  saveCustomFood,
  saveDailyLogs,
  saveUserProfile,
  saveWeightEntries,
} from "./utils/storage";
import { TodayTab } from "./components/TodayTab";
import { MacroCalculatorTab } from "./components/MacroCalculatorTab";
import { StatsHistoryTab } from "./components/StatsHistoryTab";
import "./macro-tracker.css";

const NAV_COPY: Record<
  Locale,
  {
    tabs: Record<MacroTab, string>;
    quickAdd: string;
  }
> = {
  en: {
    tabs: {
      today: "Today",
      calc: "Calculator",
      stats: "Progress",
    },
    quickAdd: "Quick Add",
  },
  tr: {
    tabs: {
      today: "Bugün",
      calc: "Hesaplayıcı",
      stats: "Gelişim",
    },
    quickAdd: "Hızlı Ekle",
  },
  de: {
    tabs: {
      today: "Heute",
      calc: "Rechner",
      stats: "Verlauf",
    },
    quickAdd: "Hinzufügen",
  },
};

export default function MacroTrackerApp() {
  const { locale, t } = useLanguage();
  const navCopy = NAV_COPY[locale] ?? NAV_COPY.en;

  const [userProfile, setUserProfile] = useState<UserProfile>(() => loadUserProfile());
  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLog>>(() => loadDailyLogs());
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() => loadWeightEntries());
  const [foodDatabase, setFoodDatabase] = useState<FoodItem[]>(() => loadFoodDatabase());

  const [activeTab, setActiveTab] = useState<MacroTab>("today");
  const [quickAddMeal, setQuickAddMeal] = useState<MealType | null>(null);
  const [pendingDeleteFood, setPendingDeleteFood] = useState<LoggedFood | null>(null);

  // Support ?tab=today|calc|stats and site:set-tool-tab deep-links
  useEffect(() => {
    const parseTab = (raw: string | null | undefined): MacroTab | null => {
      if (raw === "today" || raw === "calc" || raw === "stats") return raw;
      return null;
    };

    const syncFromUrl = () => {
      const tab = parseTab(new URLSearchParams(window.location.search).get("tab"));
      if (tab) setActiveTab(tab);
    };

    syncFromUrl();

    const handleToolTab = (e: Event) => {
      const detail = (e as CustomEvent<{ slug?: string; tab?: string }>).detail;
      if (detail?.slug !== "macro-tracker") return;
      const tab = parseTab(detail.tab);
      if (tab) setActiveTab(tab);
    };

    window.addEventListener("site:set-tool-tab", handleToolTab);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.removeEventListener("site:set-tool-tab", handleToolTab);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, []);

  const todayStr = getTodayDateString();
  const todayLog: DailyLog = dailyLogs[todayStr] || {
    date: todayStr,
    foods: [],
    waterMl: 0,
    burnedCalories: 0,
  };

  const handleUpdateDailyLog = (updatedLog: DailyLog) => {
    const newLogs = { ...dailyLogs, [updatedLog.date]: updatedLog };
    setDailyLogs(newLogs);
    saveDailyLogs(newLogs);
  };

  const handleConfirmDeleteFood = () => {
    if (!pendingDeleteFood) return;
    handleUpdateDailyLog({
      ...todayLog,
      foods: (todayLog.foods || []).filter((f) => f.id !== pendingDeleteFood.id),
    });
    setPendingDeleteFood(null);
  };

  const handleUpdateProfile = (newProfile: UserProfile) => {
    setUserProfile(newProfile);
    saveUserProfile(newProfile);
  };

  const handleSaveCustomFood = (food: FoodItem) => {
    const updatedDb = saveCustomFood(food);
    setFoodDatabase(updatedDb);
  };

  const handleUpdateWeightEntries = (entries: WeightEntry[]) => {
    setWeightEntries(entries);
    saveWeightEntries(entries);
    if (entries.length > 0) {
      const latest = [...entries].sort((a, b) => b.date.localeCompare(a.date))[0];
      if (latest && latest.weightKg !== userProfile.weightKg) {
        handleUpdateProfile({ ...userProfile, weightKg: latest.weightKg });
      }
    }
  };

  const handleQuickAddTrigger = () => {
    const hour = new Date().getHours();
    const suggestedMeal: MealType =
      hour < 11 ? "breakfast" : hour < 16 ? "lunch" : hour < 21 ? "dinner" : "snack";
    setActiveTab("today");
    setQuickAddMeal(suggestedMeal);
  };

  const tabItems: { id: MacroTab; icon: typeof Utensils; label: string }[] = [
    { id: "today", icon: Utensils, label: navCopy.tabs.today },
    { id: "calc", icon: Calculator, label: navCopy.tabs.calc },
    { id: "stats", icon: BarChart3, label: navCopy.tabs.stats },
  ];

  return (
    <div className="macro-tracker-scope space-y-5">
      {/* Clean Site-Native Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div role="tablist" className="flex flex-wrap items-center gap-1.5">
          {tabItems.map(({ id, icon: Icon, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
                  active
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-bg text-muted hover:border-muted hover:text-fg"
                }`}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleQuickAddTrigger}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-bg px-3 text-xs font-medium text-fg transition-colors hover:border-fg hover:bg-fg hover:text-bg"
        >
          <Plus className="size-3.5 shrink-0" aria-hidden />
          <span>{navCopy.quickAdd}</span>
        </button>
      </div>

      {/* Active Tab */}
      <div className="w-full min-w-0">
        {activeTab === "today" && (
          <TodayTab
            userProfile={userProfile}
            todayLog={todayLog}
            foodPresets={foodDatabase}
            openMealForm={quickAddMeal}
            onChangeOpenMealForm={setQuickAddMeal}
            onUpdateDailyLog={handleUpdateDailyLog}
            onRequestDeleteFood={setPendingDeleteFood}
            onSaveCustomFood={handleSaveCustomFood}
            onOpenMacroCalc={() => setActiveTab("calc")}
          />
        )}

        {activeTab === "calc" && (
          <MacroCalculatorTab
            userProfile={userProfile}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {activeTab === "stats" && (
          <StatsHistoryTab
            userProfile={userProfile}
            dailyLogs={dailyLogs}
            weightEntries={weightEntries}
            onUpdateWeightEntries={handleUpdateWeightEntries}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteFood)}
        title={t.confirm.areYouSure}
        message={
          pendingDeleteFood
            ? t.confirm.deleteItemMessage(pendingDeleteFood.name)
            : ""
        }
        confirmLabel={t.confirm.deleteButton}
        cancelLabel={t.confirm.cancelButton}
        onConfirm={handleConfirmDeleteFood}
        onCancel={() => setPendingDeleteFood(null)}
      />
    </div>
  );
}
