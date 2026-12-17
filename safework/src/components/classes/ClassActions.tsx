"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Printer, Loader2, FileCheck2, Save, Barcode } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { OFFICIAL_ISSUERS } from "@/lib/safety";
import type { ClassWithParticipants } from "@/lib/types";

export function PrintButton({
  label = "Imprimir / Salvar PDF",
}: {
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-primary print:hidden"
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}

/**
 * Lançamento dos certificados oficiais emitidos pelo órgão responsável
 * (SENAI, SESI etc.) para cada participante da turma.
 */
export function CertificatesModal({
  open,
  onClose,
  trainingClass,
}: {
  open: boolean;
  onClose: () => void;
  trainingClass: ClassWithParticipants | null;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [issuer, setIssuer] = useState("");
  const [codes, setCodes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open || !trainingClass) return;
    setIssuer(trainingClass.issuer ?? "");
    const map: Record<number, string> = {};
    trainingClass.trainings.forEach((t) => {
      map[t.id] = t.certificateCode ?? "";
    });
    setCodes(map);
    setError(null);
  }, [open, trainingClass]);

  function handleSave() {
    if (!trainingClass) return;
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/classes/${trainingClass.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            issuer,
            certificates: Object.entries(codes).map(([id, certificateCode]) => ({
              id: Number(id),
              certificateCode: certificateCode.trim(),
            })),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error ?? "Falha ao salvar certificados.");
        notify({
          kind: "success",
          title: "Certificados atualizados",
          message: `Turma ${trainingClass.code}`,
        });
        onClose();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro inesperado.");
      }
    });
  }

  const participants = trainingClass
    ? [...trainingClass.trainings].sort((a, b) =>
        a.employee.name.localeCompare(b.employee.name, "pt-BR"),
      )
    : [];
  const filled = participants.filter((p) => (codes[p.id] ?? "").trim()).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Lançar certificados oficiais"
      subtitle={
        trainingClass
          ? `Turma ${trainingClass.code} · ${trainingClass.norm.code}. Informe o código impresso no certificado entregue pelo órgão.`
          : undefined
      }
      icon={<FileCheck2 className="h-5 w-5" />}
      size="xl"
      footer={
        <>
          <button type="button" className="btn-dark" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-primary min-w-[170px]"
            onClick={handleSave}
            disabled={pending}
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Salvar certificados
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="cert-issuer" className="label-dark">
            Órgão emissor
          </label>
          <input
            id="cert-issuer"
            list="cert-issuers"
            className="input-dark"
            placeholder="Ex.: SENAI"
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
          />
          <datalist id="cert-issuers">
            {OFFICIAL_ISSUERS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="label-dark !mb-0">Participantes</span>
          <span className="text-[11px] font-bold text-slate-400 tnum">
            {filled}/{participants.length} com certificado
          </span>
        </div>

        <ul className="divide-y divide-violet-200/[0.07] overflow-hidden rounded-xl border border-violet-200/12 bg-night-900/50">
          {participants.map((participant) => (
            <li
              key={participant.id}
              className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {participant.employee.name}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {participant.employee.role} · {participant.employee.department}
                </p>
              </div>
              <div className="relative sm:w-64">
                <Barcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/70" />
                <input
                  value={codes[participant.id] ?? ""}
                  onChange={(e) =>
                    setCodes((prev) => ({
                      ...prev,
                      [participant.id]: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="Código do certificado"
                  aria-label={`Código do certificado de ${participant.employee.name}`}
                  className="input-dark !py-2 pl-9 font-mono text-xs uppercase tracking-wide"
                />
              </div>
            </li>
          ))}
          {participants.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-slate-500">
              Esta turma não possui participantes.
            </li>
          ) : null}
        </ul>

        <p className="text-[11px] leading-relaxed text-slate-500">
          Os certificados são emitidos pelo órgão oficial. Deixe o campo em branco enquanto o
          documento não for entregue — o treinamento já fica registrado e a validade é
          controlada normalmente.
        </p>

        {error ? (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 animate-expand-down">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
