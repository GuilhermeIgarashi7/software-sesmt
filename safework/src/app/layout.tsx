import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: {
    default: "SafeWork — Gestão de Treinamentos NR/NPT",
    template: "%s · SafeWork",
  },
  description:
    "SafeWork: plataforma do SESMT para controle de turmas, listas de presença e certificados oficiais das NR 05, NR 10, NR 11, NR 12, NR 17, NR 20, NPT 17, NR 33 e NR 35, com alertas de vencimento.",
  keywords: [
    "SESMT",
    "Segurança do Trabalho",
    "NR 05",
    "NR 10",
    "NR 11",
    "NR 12",
    "NR 17",
    "NR 20",
    "NR 33",
    "NR 35",
    "NPT 17",
    "Treinamentos",
    "Vencimento de certificados",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
