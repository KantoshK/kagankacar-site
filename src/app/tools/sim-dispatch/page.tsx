import type { Metadata } from "next";
import { tools } from "@/data/items";
import SimDispatchClient from "./SimDispatchClient";

const simTool = tools.find((t) => t.slug === "sim-dispatch");

export const metadata: Metadata = {
  title: simTool?.title.en || "SimDispatch",
  description:
    simTool?.description.en ||
    "Flight simulator OFP planner with live METAR/TAF, route map, fuel & weight, and ATC scripts.",
  alternates: { canonical: "/tools/sim-dispatch" },
};

export default function SimDispatchPage() {
  return <SimDispatchClient />;
}
