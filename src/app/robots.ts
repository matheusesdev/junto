import type { MetadataRoute } from "next";
import { SITE } from "@/lib/marca";

// Nada é barrado aqui: as telas que não devem aparecer na busca dizem "noindex", e o Google precisa abri-las para ler isso.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
