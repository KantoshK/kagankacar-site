import type { MetadataRoute } from "next";
import { site, tools } from "@/data/items";

export default function sitemap(): MetadataRoute.Sitemap {
  const internalTools = tools
    .filter((t) => !t.hidden && t.kind !== "external")
    .map((t) => `/tools/${t.slug}`);
  const paths = ["", "/projects", "/tools", "/links", ...internalTools];
  return paths.map((p) => ({ url: site.url + p }));
}
