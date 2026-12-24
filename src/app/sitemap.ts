import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["/", "/fleet", "/services", "/contact"].map((path) => ({ url: new URL(path, base).href }));
}
