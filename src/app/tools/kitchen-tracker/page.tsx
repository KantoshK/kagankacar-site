import KitchenTrackerClient from "./KitchenTrackerClient";
import { tools } from "@/data/items";

const toolMeta = tools.find((item) => item.slug === "kitchen-tracker");

export const metadata = {
  title: toolMeta?.title.en || "Kitchen Tracker",
  description:
    toolMeta?.description.en ||
    "Track pantry inventory, expiry dates, opened items, and shopping lists.",
  alternates: { canonical: "/tools/kitchen-tracker" },
};

export default function Page() {
  return <KitchenTrackerClient />;
}
