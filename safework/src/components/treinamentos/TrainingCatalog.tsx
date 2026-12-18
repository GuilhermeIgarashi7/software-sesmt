"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Check,
  X,
  Loader2,
  CalendarRange,
  Timer,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import { NormIcon } from "@/components/Brand";
import { useToast } from "@/components/ui/Toast";
import {
  ACCENT,
  currentTrainings,
  summarizeTrainings,
  classNames,
} from "@/lib/safety";
import type { NormRow, TrainingWithRelations, ClassWithParticipants } from "@/lib/types";

interface TrainingCatalogProps {
  norms: NormRow[];
  trainings: TrainingWithRelations[];
  classes: ClassWithParticipants[];
  onNewClass: (normId: number) => void;
  onViewCertificates: (normId: number) => void;
}

export function TrainingCatalog({
  norms,
  trainings,
  classes,
  onNewClass,
  onViewCertificates,
}: TrainingCatalogProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [months, setMonths] = useState("");
  const [hours, setHours] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);

  const stats = useMemo(
    () =>
      new Map(
        norms.map((n) => [
          n.id,
          summarizeTrainings(currentTrainings(trainings.filter((t) => t.normId === n.id))),
        ]),
      ),
    [norms, trainings],
  );

  function startEdit(norm: NormRow) {
    setEditingId(norm.id);
    setMonths(String(norm.validityMonths));
    setHours(String(norm.workloadHours));
  }

  async function save(norm: NormRow) {
    const validityMonths = Number(months);
    const workloadHours = Number(hours);
    if (!Number.isInteger(validityMonths) || validityMonths < 1 || validityMonths > 120) {
      notify({ kind: "error", title: "Validade inválida", message: "Use de 1 a 120 meses." });
      return;
    }
    if (!Number.isInteger(workloadHours) || workloadHours < 1 || workloadHours > 400) {
      notify({ kind: "error", title: "Carga horária inválida", message: "Use de 1 a 400 horas." });
      return;
    }
    setSavingId(norm.id);
    try {
      const res = await fetch(`/api/norms/${norm.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ validityMonths, workloadHours }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Falha ao salvar.");
      notify({
        kind: "success",
        title: `${norm.code} atualizada`,
        message:
          validityMonths !== norm.validityMonths
            ? `Validade de ${validityMonths} meses — vencimentos recalculados.`
            : "Carga horária atualizada.",
      });
      setEditingId(null);
      router.refresh();
    } catch (err) {
      notify({
        kind: "error",
        title: "Não foi possível salvar",
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mt-5">
      <p className="mb-4 rounded-xl border border-violet-300/15 bg-violet-500/[0.07] px-4 py-3 text-xs leading-relaxed text-violet-100/80">
        <strong className="text-violet-100">Validade = Data do treinamento + meses do treinamento.</strong>{" "}
        Ao alterar os meses de um treinamento, os vencimentos de todos os colaboradores dessa
        norma são recalculados automaticamente.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {norms.map((norm, i) => {
          const accent = ACCENT[norm.accent as keyof typeof ACCENT] ?? ACCENT.violet;
          const s = stats.get(norm.id) ?? summarizeTrainings([]);
          const classCount = classes.filter((c) => c.normId === norm.id).length;
          const editing = editingId === norm.id;
          const saving = savingId === norm.id;
          return (
            <article
              key={norm.id}
              className="surface-card flex flex-col p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300/25 animate-fade-up"
              style={{ ["--stagger" as string]: `${Math.min(i, 8) * 50}ms` }}
            >
              <div className="flex items-start gap-3.5">
                <span className={classNames("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1", accent.tile, accent.tileRing)}>
                  <NormIcon icon={norm.icon} className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold tracking-tight text-white">{norm.code}</h2>
                    <span className="chip border-white/10 bg-white/[0.05] px-2 py-0 text-[9px] text-slate-300">
                      {norm.kind === "NPT" ? "Procedimento interno" : "Norma Regulamentadora"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] font-bold leading-snug text-violet-100/90">{norm.title}</p>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">{norm.description}</p>

              {/* Validade e carga horária */}
              {editing ? (
                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-violet-300/25 bg-night-900/60 p-3 animate-expand-down">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Validade (meses)
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={months}
                      onChange={(e) => setMonths(e.target.value)}
                      className="input-dark mt-1 !py-2 tnum"
                      autoFocus
                    />
                  </label>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Carga horária (h)
                    <input
                      type="number"
                      min={1}
                      max={400}
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      className="input-dark mt-1 !py-2 tnum"
                    />
                  </label>
                  <div className="col-span-2 flex justify-end gap-2">
                    <button type="button" className="btn-dark !px-3 !py-1.5 text-xs" onClick={() => setEditingId(null)} disabled={saving}>
                      <X className="h-3.5 w-3.5" /> Cancelar
                    </button>
                    <button type="button" className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => save(norm)} disabled={saving}>
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      Salvar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                    <p className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                      <CalendarRange className="h-3 w-3" /> Validade
                    </p>
                    <p className={classNames("mt-0.5 text-base font-black tnum", accent.text)}>
                      {norm.validityMonths} meses
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                    <p className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                      <Timer className="h-3 w-3" /> Carga horária
                    </p>
                    <p className="mt-0.5 text-base font-black text-slate-200 tnum">{norm.workloadHours}h</p>
                  </div>
                </div>
              )}

              {/* Situação */}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-emerald-400/10 py-1.5">
                  <p className="text-lg font-black text-emerald-300 tnum">{s.valid}</p>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">Em dia</p>
                </div>
                <div className="rounded-lg bg-amber-400/10 py-1.5">
                  <p className="text-lg font-black text-amber-300 tnum">{s.expiring}</p>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">A vencer</p>
                </div>
                <div className="rounded-lg bg-rose-500/10 py-1.5">
                  <p className="text-lg font-black text-rose-300 tnum">{s.expired}</p>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">Vencidos</p>
                </div>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                <ClipboardList className="h-3.5 w-3.5" />
                {classCount} turma{classCount === 1 ? "" : "s"} · {s.total} colaborador{s.total === 1 ? "" : "es"} com registro
              </p>

              <div className="mt-auto flex flex-wrap gap-2 border-t border-violet-200/10 pt-4">
                <button type="button" className="btn-primary flex-1 !py-2 text-xs" onClick={() => onNewClass(norm.id)}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={3} /> Nova turma
                </button>
                <button type="button" className="btn-outline flex-1 !py-2 text-xs" onClick={() => onViewCertificates(norm.id)}>
                  Registros <ArrowRight className="h-3.5 w-3.5" />
                </button>
                {!editing ? (
                  <button
                    type="button"
                    className="icon-btn"
                    title="Editar validade e carga horária"
                    aria-label={`Editar validade de ${norm.code}`}
                    onClick={() => startEdit(norm)}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
