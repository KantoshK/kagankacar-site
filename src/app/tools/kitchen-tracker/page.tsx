import KitchenTrackerClient from "./KitchenTrackerClient";

export const metadata = {
  title: "Kitchen Tracker",
  description: "Track pantry inventory, expiry dates, opened items, and shopping lists.",
  alternates: { canonical: "/tools/kitchen-tracker" },
};

export default function Page() {
  return <KitchenTrackerClient />;
}
