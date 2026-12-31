import type { Metadata } from "next";
import { tools } from "@/data/items";
import MacroTrackerClient from "./MacroTrackerClient";

const macroTool = tools.find((t) => t.slug === "macro-tracker");

export const metadata: Metadata = {
  title: macroTool?.title.en || "Macro Tracker",
  description:
    macroTool?.description.en ||
    "Daily calorie, protein, carbs, fat, water, and weight tracking with a macro calculator.",
  alternates: { canonical: "/tools/macro-tracker" },
};

export default function MacroTrackerPage() {
  return <MacroTrackerClient />;
}
