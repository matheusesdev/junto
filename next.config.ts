import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Contar um problema leva até 4 prints, já reduzidos no aparelho. A Vercel para em 4,5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // O PDF lê as letras do disco; sem isto elas ficariam fora do que vai para a Vercel.
  outputFileTracingIncludes: {
    "/copia/pdf": ["./src/pdf/letras/*.ttf"],
  },
  // Quem não entrou vê a apresentação no endereço principal. "sessao" é o nome do cookie de quem entrou (src/lib/sessao.ts).
  rewrites: async () => ({
    beforeFiles: [{ source: "/", missing: [{ type: "cookie", key: "sessao" }], destination: "/conheca" }],
    afterFiles: [],
    fallback: [],
  }),
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
};
export default config;
