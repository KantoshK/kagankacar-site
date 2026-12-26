"use client";

import { usePathname } from "next/navigation";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

function filterPrivateRoutes(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const pathname = new URL(event.url).pathname;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      return null;
    }
  } catch {
    if (event.url.includes("/admin")) {
      return null;
    }
  }
  return event;
}

export default function SiteAnalytics() {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return null;
  }

  return <Analytics beforeSend={filterPrivateRoutes} />;
}
