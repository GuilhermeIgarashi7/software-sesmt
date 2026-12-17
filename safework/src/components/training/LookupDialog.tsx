"use client";

import { useState } from "react";
import {
  ScanLine,
  Search,
  Loader2,
  ShieldCheck,
  User,
  CalendarDays,
  Clock,
  MapPin,
  GraduationCap,
  Barcode,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { NormIcon } from "@/components/Brand";
import {
  STATUS_META,
  formatDateBR,
  expiryHeadline,
  classNames,
  getTrainingStatus,
} from "@/lib/safety";
import type { TrainingWithRelations } from "@/lib/types";

export function LookupDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrainingWithRelations | null>(null);

  async function handleSearch(event?: React.FormEvent) {
    event?.preventDefault();
    const value = code.trim();
    if (value.length < 4) {
      setError("Informe o código do certificado (mínimo 4 caracteres).");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(
        `/api/certificates/lookup?code=${encodeURIComponent(value)}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Certificado não localizado.");
      } else {
        setResult(data.training as TrainingWithRelations);
      }
    } catch {
      setError("Falha de conexão ao consultar o certificado.");
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    onClose();
    window.setTimeout(() => {
      setCode("");
      setResult(null);
      setError(null);
    }, 250);
  }

  const status = result ? getTrainingStatus(result.expiresAt) : null;
  const meta = status ? STATUS_META[status] : null;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Ler código de certificado"
      subtitle="Valide rapidamente um certificado de treinamento pelo código impresso."
      icon={<ScanLine className="h-5 w-5" />}
      size="md"
    >
      <form onSubmit={handleSearch} className="space-y-3">
        <label htmlFor="cert-code" className="label-dark">
          Código do certificado
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Barcode className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-violet-300/70" />
            <input
              id="cert-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex.: NR35-2026-001"
              className="input-dark pl-10 font-mono uppercase tracking-wider"
              autoComplete="off"
              autoFocus
            />
          </div>
          <button type="submit" className="btn-primary sm:px-5" disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Validar
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          Dica: na listagem, clique no código do certificado para copiá-lo.
        </p>
      </form>

      {error ? (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 animate-expand-down">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
          <div>
            <p className="text-sm font-bold text-rose-200">Não encontrado</p>
            <p className="mt-0.5 text-xs leading-relaxed text-rose-200/80">{error}</p>
          </div>
        </div>
      ) : null}

      {result && status && meta ? (
        <div className="mt-5 overflow-hidden rounded-2xl border border-violet-200/15 bg-night-900/70 animate-scale-in">
          <div className="flex items-center justify-between gap-3 border-b border-violet-200/10 bg-violet-500/[0.07] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={classNames(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
                  "bg-gradient-to-br from-violet-500/30 to-violet-700/20 text-violet-200 ring-violet-400/30",
                )}
              >
                <NormIcon icon={result.norm.icon} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-white">
                  {result.norm.code} · {result.norm.title}
                </p>
                <p className="font-mono text-[11px] tracking-wider text-violet-300/80">
                  {result.certificateCode}
                </p>
              </div>
            </div>
            <span className={classNames("chip shrink-0", meta.bg, meta.border, meta.text)}>
              <span className={classNames("h-1.5 w-1.5 rounded-full", meta.dot)} />
              {meta.short}
            </span>
          </div>

          <div className="space-y-3 px-4 py-4 text-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-400/10 text-violet-200">
                <User className="h-4 w-4" />
              </span>
              <div>
                <p className="font-bold text-white">{result.employee.name}</p>
                <p className="text-xs text-slate-400">
                  {result.employee.role} · {result.employee.department}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] px-3 py-2">
                <CalendarDays className="h-4 w-4 shrink-0 text-violet-300/80" />
                <div className="text-xs">
                  <p className="text-slate-500">Realizado em</p>
                  <p className="font-bold text-slate-200">{formatDateBR(result.trainedAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-violet-300/80" />
                <div className="text-xs">
                  <p className="text-slate-500">Vencimento</p>
                  <p className={classNames("font-bold", meta.text)}>
                    {formatDateBR(result.expiresAt)} · {expiryHeadline(result.expiresAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] px-3 py-2">
                <GraduationCap className="h-4 w-4 shrink-0 text-violet-300/80" />
                <div className="text-xs">
                  <p className="text-slate-500">Carga horária</p>
                  <p className="font-bold text-slate-200">{result.workloadHours}h</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] px-3 py-2">
                <MapPin className="h-4 w-4 shrink-0 text-violet-300/80" />
                <div className="text-xs">
                  <p className="text-slate-500">Local / Turma</p>
                  <p className="truncate font-bold text-slate-200">
                    {result.location ?? "—"}
                    {result.classGroup ? ` · ${result.classGroup}` : ""}
                  </p>
                </div>
              </div>
            </div>

            {result.instructor ? (
              <p className="border-t border-violet-200/10 pt-3 text-xs text-slate-400">
                Instrutor responsável:{" "}
                <span className="font-bold text-slate-200">{result.instructor}</span>
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
