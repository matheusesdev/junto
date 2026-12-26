import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // O PDF lê as letras do disco; sem isto elas ficariam fora do que vai para a Vercel.
  outputFileTracingIncludes: {
    "/copia/pdf": ["./src/pdf/letras/*.ttf"],
  },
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
