import type { MetadataRoute } from "next";
import { SITE } from "@/lib/marca";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE }];
}
