"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ScanLine, LogOut, Loader2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/Brand";
import { LookupDialog } from "@/components/training/LookupDialog";
import { useToast } from "@/components/ui/Toast";
import type { AppUserRow } from "@/lib/types";

export function Header({ me }: { me: AppUserRow }) {
  const [lookupOpen, setLookupOpen] = useState(false);
  const [loggingOut, startLogout] = useTransition();
  const router = useRouter();
  const { notify } = useToast();

  function handleLogout() {
    startLogout(async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST" });
        notify({
          kind: "info",
          title: "Sessão encerrada",
          message: "Você saiu do SafeWork.",
        });
        router.push("/login");
        router.refresh();
      } catch {
        notify({ kind: "error", title: "Não foi possível sair" });
      }
    });
  }

  const initials = me.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-violet-200/10 bg-night-950/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <BrandLogo />

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/usuarios"
            className="group hidden items-center gap-2.5 rounded-xl border border-transparent py-1.5 pl-1.5 pr-3 transition-all duration-200 hover:border-violet-200/15 hover:bg-white/[0.04] md:flex"
            title="Gerenciar usuários e permissões"
          >
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-500/30 to-violet-600/40 text-xs font-extrabold text-white ring-2 ring-sky-400/30">
              {initials}
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-night-950 bg-sky-400 animate-ping-soft" />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-extrabold uppercase tracking-wide text-white">
                {me.name}
              </span>
              <span className="mt-0.5 flex items-center gap-1.5">
                <span className="chip border-violet-400/40 bg-violet-500/20 px-1.5 py-0 text-[9px] text-violet-200">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  {me.accessRole.toUpperCase()}
                </span>
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setLookupOpen(true)}
            className="btn-outline !px-3 !py-2.5 sm:!px-4"
          >
            <ScanLine className="h-4 w-4 text-violet-300" />
            <span className="hidden sm:inline">Ler Código</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="btn-dark !px-3 !py-2.5 sm:!px-4"
            title="Sair do sistema"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      <LookupDialog open={lookupOpen} onClose={() => setLookupOpen(false)} />
    </header>
  );
}
