"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Loader2,
  Users,
  Search,
  Printer,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  NORMS_CATALOG,
  OFFICIAL_ISSUERS,
  toDateOnly,
  addMonthsISO,
  daysUntil,
  classNames,
  initials,
  avatarGradient,
  employeeLine,
  formatDateBR,
  EXPIRING_WINDOW_DAYS,
} from "@/lib/safety";
import type { NormRow, EmployeeRow, TrainingWithRelations } from "@/lib/types";

export interface TrainingPreset {
  normId?: number;
  employeeId?: number;
  training?: TrainingWithRelations | null;
}

interface TrainingFormModalProps {
  open: boolean;
  onClose: () => void;
  norms: NormRow[];
  employees: EmployeeRow[];
  preset?: TrainingPreset | null;
  trainings?: TrainingWithRelations[];
}

interface FormState {
  normId: string;
  trainedAt: string;
  expiresAt: string;
  workloadHours: string;
  instructor: string;
  issuer: string;
  location: string;
  notes: string;
}

interface CreatedClass {
  id: number;
  code: string;
  normCode: string;
  participants: number;
}

export function TrainingFormModal({
  open,
  onClose,
  norms,
  employees,
  preset,
  trainings = [],
}: TrainingFormModalProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedClass | null>(null);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [search, setSearch] = useState("");

  const todayISO = useMemo(() => toDateOnly(new Date()), []);
  const [form, setForm] = useState<FormState>({
    normId: "",
    trainedAt: todayISO,
    expiresAt: "",
    workloadHours: "8",
    instructor: "",
    issuer: "",
    location: "",
    notes: "",
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCreated(null);
    setSearch("");
    const training = preset?.training ?? null;
    const normId = training?.normId ?? preset?.normId ?? "";
    const norm = norms.find((n) => n.id === Number(normId));
    setForm({
      normId: normId ? String(normId) : "",
      trainedAt: todayISO,
      expiresAt: norm ? addMonthsISO(todayISO, norm.validityMonths) : "",
      workloadHours: String(norm?.workloadHours ?? 8),
      instructor: training?.instructor ?? "",
      issuer: training?.issuer ?? training?.trainingClass?.issuer ?? "",
      location: training?.location ?? "",
      notes: "",
    });
    const employeeId = training?.employeeId ?? preset?.employeeId;
    setSelected(employeeId ? new Set([employeeId]) : new Set());
  }, [open, preset, norms, todayISO]);

  const selectedNorm = useMemo(
    () => norms.find((n) => n.id === Number(form.normId)),
    [norms, form.normId],
  );
  const catalogEntry = useMemo(
    () => NORMS_CATALOG.find((c) => c.code === selectedNorm?.code),
    [selectedNorm],
  );

  /** Último vencimento de cada colaborador no treinamento selecionado. */
  const latestExpiry = useMemo(() => {
    const normId = Number(form.normId);
    const map = new Map<number, string>();
    if (!normId) return map;
    trainings.forEach((t) => {
      if (t.normId !== normId) return;
      const cur = map.get(t.employeeId);
      if (!cur || t.expiresAt > cur) map.set(t.employeeId, t.expiresAt);
    });
    return map;
  }, [trainings, form.normId]);

  /**
   * Ordenação por urgência: sem histórico primeiro (nunca treinado),
   * depois vencidos, depois a vencer e, por fim, em dia — tudo pelo vencimento.
   */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter(
        (e) =>
          e.active &&
          (!q ||
            [e.name, e.registration ?? "", e.department, e.shift ?? "", e.leader ?? ""]
              .join(" ")
              .toLowerCase()
              .includes(q)),
      )
      .sort((a, b) => {
        const ea = latestExpiry.get(a.id);
        const eb = latestExpiry.get(b.id);
        // Nenhum histórico = mais urgente (não treinou)
        if (!ea && !eb) return a.name.localeCompare(b.name, "pt-BR");
        if (!ea) return -1;
        if (!eb) return 1;
        return daysUntil(ea) - daysUntil(eb);
      });
  }, [employees, search, latestExpiry]);



  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleNormChange(value: string) {
    const norm = norms.find((n) => n.id === Number(value));
    setForm((prev) => ({
      ...prev,
      normId: value,
      workloadHours: norm ? String(norm.workloadHours) : prev.workloadHours,
      expiresAt: norm
        ? addMonthsISO(prev.trainedAt || todayISO, norm.validityMonths)
        : prev.expiresAt,
    }));
  }

  function handleTrainedDateChange(value: string) {
    const norm = norms.find((n) => n.id === Number(form.normId));
    setForm((prev) => ({
      ...prev,
      trainedAt: value,
      expiresAt:
        norm && value ? addMonthsISO(value, norm.validityMonths) : prev.expiresAt,
    }));
  }

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((e) => next.add(e.id));
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.normId) {
      setError("Selecione a norma da turma.");
      return;
    }
    if (selected.size === 0) {
      setError("Selecione ao menos um colaborador para a turma.");
      return;
    }
    if (!form.trainedAt || !form.expiresAt) {
      setError("Informe as datas de realização e vencimento.");
      return;
    }
    if (form.expiresAt <= form.trainedAt) {
      setError("A data de vencimento deve ser posterior à realização.");
      return;
    }

    const payload = {
      normId: Number(form.normId),
      employeeIds: [...selected],
      trainedAt: form.trainedAt,
      expiresAt: form.expiresAt,
      workloadHours: Number(form.workloadHours) || 8,
      instructor: form.instructor.trim() || null,
      issuer: form.issuer.trim() || null,
      location: form.location.trim() || null,
      notes: form.notes.trim() || null,
    };

    startTransition(async () => {
      try {
        const res = await fetch("/api/classes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error ?? "Não foi possível criar a turma.");

        const cls = data.trainingClass;
        setCreated({
          id: cls.id,
          code: cls.code,
          normCode: cls.norm?.code ?? selectedNorm?.code ?? "",
          participants: cls.trainings?.length ?? payload.employeeIds.length,
        });
        notify({
          kind: "success",
          title: `Turma ${cls.code} criada`,
          message: `${payload.employeeIds.length} colaborador(es) na lista de presença.`,
        });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro inesperado.");
      }
    });
  }

  const isRenewal = Boolean(preset?.training);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        created
          ? "Turma criada com sucesso"
          : isRenewal
            ? "Registrar reciclagem (nova turma)"
            : "Nova turma de treinamento"
      }
      subtitle={
        created
          ? undefined
          : "Selecione todos os colaboradores participantes. A lista de presença fica pronta para impressão."
      }
      icon={
        created ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-300" />
        ) : isRenewal ? (
          <RefreshCw className="h-5 w-5" />
        ) : (
          <GraduationCap className="h-5 w-5" />
        )
      }
      size="xl"
      footer={
        created ? undefined : (
          <>
            <button type="button" className="btn-dark" onClick={onClose} disabled={pending}>
              Cancelar
            </button>
            <button
              type="submit"
              form="training-form"
              className="btn-primary min-w-[190px]"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Users className="h-4 w-4" />
              )}
              Criar turma ({selected.size})
            </button>
          </>
        )
      }
    >
      {created ? (
        <div className="flex flex-col items-center py-5 text-center animate-scale-in">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <h3 className="mt-4 text-xl font-black text-white">Turma {created.code}</h3>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-400">
            {created.participants} colaborador(es) vinculado(s) à {created.normCode}. A lista de
            presença está pronta para impressão.
          </p>
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <Link
              href={`/turmas/${created.id}/presenca`}
              target="_blank"
              className="btn-primary !px-6 !py-3"
            >
              <Printer className="h-4 w-4" />
              Imprimir lista de presença
            </Link>
            <Link
              href="/treinamentos?tab=turmas"
              onClick={onClose}
              className="btn-outline !px-6 !py-3"
            >
              Ver turmas
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <button type="button" onClick={onClose} className="mt-4 text-xs font-bold text-slate-500 transition-colors hover:text-slate-300">
            Fechar
          </button>
        </div>
      ) : (
        <form
          id="training-form"
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <label htmlFor="tf-norm" className="label-dark">
              Norma / NPT *
            </label>
            <select
              id="tf-norm"
              className="input-dark"
              value={form.normId}
              onChange={(e) => handleNormChange(e.target.value)}
            >
              <option value="" className="bg-night-850">Selecione...</option>
              {norms.map((n) => (
                <option key={n.id} value={n.id} className="bg-night-850">
                  {n.code} — {n.title}
                </option>
              ))}
            </select>
          </div>

          {/* Participantes (seleção múltipla) */}
          <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="label-dark !mb-0">
                  Participantes da turma *
                  <span className="ml-2 hidden font-normal normal-case tracking-normal text-slate-500 sm:inline">
                    · ordenados por vencimento (mais urgente primeiro)
                  </span>
                </span>
                <span className="chip border-violet-400/30 bg-violet-500/15 text-violet-200">
                  <Users className="h-3 w-3" />
                  {selected.size} selecionado{selected.size === 1 ? "" : "s"}
                </span>
              </div>

            <div className="overflow-hidden rounded-xl border border-violet-200/15 bg-night-900/60">
              <div className="flex flex-wrap items-center gap-2 border-b border-violet-200/10 px-3 py-2">
                <div className="relative min-w-[180px] flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/70" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filtrar por nome, matrícula, setor, turno ou liderança..."
                    className="w-full rounded-lg bg-transparent py-1.5 pl-8 pr-3 text-xs text-white outline-none placeholder:text-slate-500"
                    aria-label="Filtrar colaboradores"
                  />
                </div>
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="rounded-lg border border-violet-200/15 px-2.5 py-1 text-[11px] font-bold text-violet-200 transition-colors hover:bg-violet-400/10"
                >
                  Selecionar todos
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
                >
                  <X className="h-3 w-3" />
                  Limpar
                </button>
              </div>
              <ul className="max-h-64 divide-y divide-violet-200/[0.07] overflow-y-auto">
                {filtered.map((employee) => {
                  const checked = selected.has(employee.id);
                  const expiry = latestExpiry.get(employee.id);
                  const days = expiry ? daysUntil(expiry) : null;
                  const urgency =
                    !expiry
                      ? { label: "Sem histórico", cls: "border-rose-500/40 bg-rose-500/15 text-rose-200" }
                      : days! < 0
                        ? { label: `Vencido há ${Math.abs(days!)} d`, cls: "border-rose-500/40 bg-rose-500/15 text-rose-200" }
                        : days! <= EXPIRING_WINDOW_DAYS
                          ? { label: days! === 0 ? "Vence hoje" : `Vence em ${days} d`, cls: "border-amber-400/40 bg-amber-400/15 text-amber-200" }
                          : { label: `Em dia · ${days} d`, cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-200" };
                  return (
                    <li key={employee.id}>
                      <label
                        className={classNames(
                          "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors",
                          checked ? "bg-violet-500/10" : "hover:bg-violet-400/[0.05]",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(employee.id)}
                          className="h-4 w-4 shrink-0 rounded border-violet-300/30 bg-night-900 accent-violet-500"
                        />
                        <span
                          className={classNames(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[11px] font-extrabold text-white ring-1 ring-white/15",
                            avatarGradient(employee.name),
                          )}
                        >
                          {initials(employee.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-[13px] font-bold text-white">
                              {employee.name}
                            </span>
                            <span className={classNames("chip shrink-0 px-2 py-0 text-[9px]", urgency.cls)}>
                              {urgency.label}
                            </span>
                          </span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {employeeLine(employee)}
                            {expiry ? ` · vence ${formatDateBR(expiry)}` : ""}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
                {filtered.length === 0 ? (
                  <li className="px-3 py-6 text-center text-xs text-slate-500">
                    Nenhum colaborador encontrado para este filtro.
                  </li>
                ) : null}
              </ul>
            </div>
          </div>

          <div>
            <label htmlFor="tf-trained" className="label-dark">
              Data de realização *
            </label>
            <input
              id="tf-trained"
              type="date"
              className="input-dark tnum [color-scheme:dark]"
              value={form.trainedAt}
              max={todayISO}
              onChange={(e) => handleTrainedDateChange(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="tf-expires" className="label-dark">
              Validade (calculada)
            </label>
            <div
              id="tf-expires"
              className="input-dark flex items-center justify-between gap-2 !bg-night-900/30 tnum"
              aria-live="polite"
            >
              <span className="font-bold text-violet-100">
                {form.expiresAt ? formatDateBR(form.expiresAt) : "—"}
              </span>
              <span className="text-[11px] text-slate-500">
                {selectedNorm ? `data + ${selectedNorm.validityMonths} meses` : "selecione a norma"}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="tf-instructor" className="label-dark">
              Instrutor(a) responsável
            </label>
            <input
              id="tf-instructor"
              className="input-dark"
              placeholder="Ex.: Mariana Ferreira Alves"
              value={form.instructor}
              onChange={(e) => update("instructor", e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="tf-issuer" className="label-dark">
              Órgão emissor dos certificados
            </label>
            <input
              id="tf-issuer"
              list="tf-issuers"
              className="input-dark"
              placeholder="Ex.: SENAI"
              value={form.issuer}
              onChange={(e) => update("issuer", e.target.value)}
            />
            <datalist id="tf-issuers">
              {OFFICIAL_ISSUERS.map((issuer) => (
                <option key={issuer} value={issuer} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="tf-hours" className="label-dark">
              Carga horária (h)
            </label>
            <input
              id="tf-hours"
              type="number"
              min={1}
              max={400}
              className="input-dark tnum"
              value={form.workloadHours}
              onChange={(e) => update("workloadHours", e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="tf-location" className="label-dark">
              Local do treinamento
            </label>
            <input
              id="tf-location"
              className="input-dark"
              placeholder="Ex.: Centro de Treinamento SENAI"
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="tf-notes" className="label-dark">
              Observações
            </label>
            <textarea
              id="tf-notes"
              rows={2}
              className="input-dark resize-none"
              placeholder="Ex.: Reciclagem anual obrigatória..."
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </div>

          {error ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 animate-expand-down sm:col-span-2">
              {error}
            </p>
          ) : null}

          <p className="text-[11px] leading-relaxed text-slate-500 sm:col-span-2">
            {selectedNorm
              ? `Validade de referência: ${selectedNorm.validityMonths} meses · ${catalogEntry?.description ?? selectedNorm.description}`
              : "Selecione uma norma para ver o prazo de validade e a descrição oficial."}{" "}
            Os certificados são emitidos pelo órgão oficial — o sistema registra a turma e a
            lista de presença.
          </p>
        </form>
      )}
    </Modal>
  );
}
