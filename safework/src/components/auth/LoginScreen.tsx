"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, ArrowRight, ScanLine } from "lucide-react";
import { BrandWordmark } from "@/components/Brand";
import { useToast } from "@/components/ui/Toast";
import { initials, avatarGradient, classNames, formatDateTimeBR } from "@/lib/safety";
import type { AppUserRow } from "@/lib/types";

export function LoginScreen({ users }: { users: AppUserRow[] }) {
  const router = useRouter();
  const { notify } = useToast();
  const [loadingId, setLoadingId] = useState<number | null>(null);

  async function enter(user: AppUserRow) {
    setLoadingId(user.id);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? "Falha ao entrar.");
      }
      notify({
        kind: "success",
        title: `Bem-vindo(a), ${user.name.split(" ")[0]}!`,
        message: "Sessão iniciada no SafeWork.",
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      notify({
        kind: "error",
        title: "Não foi possível iniciar a sessão",
        message: err instanceof Error ? err.message : undefined,
      });
      setLoadingId(null);
    }
  }

  const activeUsers = users.filter((u) => u.active);
  const admin = activeUsers.find((u) => u.accessRole === "Administrador") ?? activeUsers[0];

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-violet-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-sky-500/15 blur-[110px]" />

      <div className="relative w-full max-w-md animate-scale-in">
        <div className="flex flex-col items-center text-center">
          <BrandWordmark size="lg" />
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-slate-400">
            Selecione seu perfil para acessar o painel de conformidade e
            treinamentos da equipe.
          </p>
        </div>

        {admin ? (
          <button
            type="button"
            onClick={() => enter(admin)}
            disabled={loadingId !== null}
            className="btn-primary mt-7 w-full !py-3.5 !text-base"
          >
            {loadingId === admin.id ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
            Entrar como {admin.name} · Acesso Total
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : null}

        <div className="my-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
          <span className="h-px flex-1 bg-violet-200/10" />
          Outros perfis da equipe
          <span className="h-px flex-1 bg-violet-200/10" />
        </div>

        <ul className="space-y-2.5">
          {activeUsers
            .filter((u) => u.id !== admin?.id)
            .map((user, i) => (
              <li
                key={user.id}
                className="animate-fade-up"
                style={{ ["--stagger" as string]: `${120 + i * 60}ms` }}
              >
                <button
                  type="button"
                  onClick={() => enter(user)}
                  disabled={loadingId !== null}
                  className="group flex w-full items-center gap-3.5 rounded-2xl border border-violet-200/12 bg-night-800/80 p-3.5 text-left shadow-card backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300/35 hover:bg-night-750 disabled:opacity-60"
                >
                  <span
                    className={classNames(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-extrabold text-white ring-1 ring-white/15",
                      avatarGradient(user.name),
                    )}
                  >
                    {initials(user.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold text-white">
                      {user.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-violet-200/70">
                      {user.accessRole}
                      {user.department ? ` · ${user.department}` : ""}
                    </span>
                    {user.lastAccessAt ? (
                      <span className="mt-0.5 block truncate text-[10.5px] text-slate-500">
                        Último acesso: {formatDateTimeBR(user.lastAccessAt)}
                      </span>
                    ) : null}
                  </span>
                  {loadingId === user.id ? (
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin text-violet-300" />
                  ) : (
                    <ArrowRight className="h-4.5 w-4.5 shrink-0 text-slate-600 transition-all duration-200 group-hover:translate-x-1 group-hover:text-violet-300" />
                  )}
                </button>
              </li>
            ))}
        </ul>

        <p className="mt-7 flex items-center justify-center gap-2 text-center text-[11px] text-slate-600">
          <ScanLine className="h-3.5 w-3.5" />
          Ambiente demonstrativo · dados fictícios da SafeWork
        </p>
      </div>
    </div>
  );
}
