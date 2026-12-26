import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource-variable/plus-jakarta-sans";
import "./estilo.css";

export const metadata: Metadata = {
  title: { default: "Cofrinho a dois", template: "%s | Cofrinho a dois" },
  description: "Guardem dinheiro juntos e vejam quem está na frente.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Cofrinho", statusBarStyle: "default" },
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
