import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/gabarito";
import "./estilo.css";

export const metadata: Metadata = {
  title: { default: "Cofrinho a dois", template: "%s | Cofrinho a dois" },
  description: "Guardem dinheiro juntos e vejam quem está na frente.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Cofrinho", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#12352b", viewportFit: "cover" };

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
