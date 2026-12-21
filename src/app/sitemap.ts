import type { MetadataRoute } from "next";
import { site, tools } from "@/data/items";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/projects", "/tools", "/links", ...tools.map((t) => `/tools/${t.slug}`)];
  return paths.map((p) => ({ url: site.url + p }));
}
