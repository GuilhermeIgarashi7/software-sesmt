"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Database, Loader2, RotateCcw } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/Modal";
import { classNames } from "@/lib/safety";

interface SeedButtonProps {
  variant?: "primary" | "dark" | "ghost";
  label?: string;
  className?: string;
  confirm?: boolean;
  onSeeded?: () => void;
}

export function SeedButton({
  variant = "dark",
  label = "Restaurar dados de exemplo",
  className,
  confirm = true,
  onSeeded,
}: SeedButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { notify } = useToast();

  function run() {
    startTransition(async () => {
      try {
        const res = await fetch("/api/admin/seed", { method: "POST" });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error ?? "Falha ao semear dados");
        notify({
          kind: "success",
          title: "Dados de demonstração carregados",
          message: `${data.employees} colaboradores, ${data.norms} normas e ${data.trainings} treinamentos.`,
        });
        setOpen(false);
        router.refresh();
        onSeeded?.();
      } catch (err) {
        notify({
          kind: "error",
          title: "Não foi possível carregar os dados",
          message: err instanceof Error ? err.message : undefined,
        });
      }
    });
  }

  const styles =
    variant === "primary"
      ? "btn-primary"
      : variant === "ghost"
        ? "btn-outline"
        : "btn-dark";

  return (
    <>
      <button
        type="button"
        className={classNames(styles, className)}
        onClick={() => (confirm ? setOpen(true) : run())}
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : variant === "ghost" ? (
          <RotateCcw className="h-4 w-4" />
        ) : (
          <Database className="h-4 w-4" />
        )}
        {pending ? "Processando..." : label}
      </button>

      <ConfirmDialog
        open={open}
        title="Restaurar dados de demonstração?"
        description={
          <>
            Isso vai <strong className="text-rose-300">apagar todos os registros atuais</strong>{" "}
            e recriar o cenário com as 9 normas, 30 colaboradores (5 setores) e treinamentos de exemplo
            (vencidos, a vencer e em dia). Essa ação não pode ser desfeita.
          </>
        }
        confirmLabel="Sim, restaurar dados"
        loading={pending}
        onConfirm={run}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
