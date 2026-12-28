import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource-variable/plus-jakarta-sans";
import "./estilo.css";
import "./site.css";
import "./ninho.css";
import { cartao, SITE } from "@/lib/marca";

export const metadata: Metadata = {
  title: { default: "Juntô", template: "%s | Juntô" },
  description: "Guardem dinheiro juntos e vejam quem está na frente.",
  metadataBase: new URL(SITE),
  openGraph: cartao("Juntar dinheiro virou disputa", "Cada um marca o que guardou, o pote do casal enche e o placar mostra quem está na frente."),
  twitter: { card: "summary_large_image" },
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Juntô", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#ece8e1", viewportFit: "cover" };

// Aplica o tema salvo antes de a tela aparecer, para não piscar no claro.
const TEMA = `try{if(localStorage.getItem("ct-tema")==="escuro")document.documentElement.dataset.tema="escuro"}catch{}`;

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" data-tema="claro" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body className="ct">{children}</body>
    </html>
  );
}
