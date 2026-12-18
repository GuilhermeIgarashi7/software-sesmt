"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, UserPlus, UserCog, X, ClipboardCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { NormIcon } from "@/components/Brand";
import {
  SECTORS,
  SHIFTS,
  STATUS_META,
  ACCENT,
  computeExpiry,
  getTrainingStatus,
  formatDateBR,
  expiryHeadline,
  toDateOnly,
  subcategoriesFor,
  classNames,
  type Sector,
} from "@/lib/safety";
import type { EmployeeRow, NormRow } from "@/lib/types";

interface PersonFormModalProps {
  open: boolean;
  onClose: () => void;
  norms: NormRow[];
  employee: EmployeeRow | null;
  /** Data do último treinamento de cada norma (normId → AAAA-MM-DD). */
  currentDates: Record<number, string>;
  leaderSuggestions: Record<string, string[]>;
  defaultSector?: Sector | null;
}

interface FormState {
  registration: string;
  name: string;
  department: string;
  subcategory: string;
  leader: string;
  shift: string;
  active: boolean;
}

export function PersonFormModal({
  open,
  onClose,
  norms,
  employee,
  currentDates,
  leaderSuggestions,
  defaultSector,
}: PersonFormModalProps) {
  const router = useRouter();
  const { notify } = useToast();
  const todayISO = useMemo(() => toDateOnly(new Date()), []);

  const [form, setForm] = useState<FormState>({
    registration: "",
    name: "",
    department: "",
    subcategory: "",
    leader: "",
    shift: "",
    active: true,
  });
  const [dates, setDates] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const department = employee?.department ?? defaultSector ?? "";
    setForm({
      registration: employee?.registration ?? "",
      name: employee?.name ?? "",
      department,
      subcategory: employee?.subcategory ?? "",
      leader: employee?.leader ?? "",
      shift: employee?.shift ?? "",
      active: employee?.active ?? true,
    });
    setDates({ ...currentDates });
    setChecked(
      new Set(Object.keys(currentDates).map((value) => Number(value))),
    );
  }, [open, employee, currentDates, defaultSector]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleTrained(normId: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(normId)) {
        next.delete(normId);
        // Limpa a data ao desmarcar
        setDates((d) => {
          const copy = { ...d };
          delete copy[normId];
          return copy;
        });
      } else {
        next.add(normId);
      }
      return next;
    });
  }

  const filledCount = norms.filter((n) => checked.has(n.id) && dates[n.id]).length;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!form.registration.trim()) return setError("Informe o número da matrícula.");
    if (form.name.trim().length < 3) return setError("Informe o nome completo do funcionário.");
    if (!form.department) return setError("Selecione o setor.");
    if (!form.subcategory)
      return setError("Selecione a função (subclasse) dentro do setor.");
    if (!form.leader.trim()) return setError("Informe a liderança.");
    if (!form.shift) return setError("Selecione o turno.");

    const incomplete = norms.filter((n) => checked.has(n.id) && !dates[n.id]);
    if (incomplete.length > 0) {
      return setError(
        `Informe a data do treinamento: ${incomplete.map((n) => n.code).join(", ")}.`,
      );
    }
    const future = norms.find((n) => dates[n.id] && dates[n.id] > todayISO);
    if (future) return setError(`A data do treinamento ${future.code} não pode estar no futuro.`);

    setSaving(true);
    try {
      const res = await fetch(employee ? `/api/employees/${employee.id}` : "/api/employees", {
        method: employee ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          trainings: norms.map((n) => ({
            normId: n.id,
            trainedAt: checked.has(n.id) ? dates[n.id] ?? "" : "",
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Não foi possível salvar.");
      notify({
        kind: "success",
        title: employee ? "Colaborador atualizado" : "Colaborador cadastrado",
        message: `${data.employee.name} · ${data.employee.department}`,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  }

  const leaders = leaderSuggestions[form.department] ?? [];

  return (
    <Modal
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title={employee ? "Editar colaborador" : "Novo colaborador"}
      subtitle="Marque os treinamentos que este colaborador realiza e informe a data de cada um. A validade é calculada automaticamente: data do treinamento + meses definidos para o treinamento."
      icon={employee ? <UserCog className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
      size="xl"
      footer={
        <>
          <button type="button" className="btn-dark" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button
            type="submit"
            form="person-form"
            className="btn-primary min-w-[170px]"
            disabled={saving}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {employee ? "Salvar alterações" : "Cadastrar"}
          </button>
        </>
      }
    >
      <form id="person-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Identificação */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label htmlFor="p-reg" className="label-dark">Nº da matrícula *</label>
            <input
              id="p-reg"
              className="input-dark font-mono uppercase tnum"
              placeholder="Ex.: 10234"
              maxLength={30}
              value={form.registration}
              onChange={(e) => update("registration", e.target.value.toUpperCase())}
              autoFocus
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="p-name" className="label-dark">Nome do funcionário *</label>
            <input
              id="p-name"
              className="input-dark"
              placeholder="Ex.: João Pedro Gomes da Silva"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="p-sector" className="label-dark">Setor *</label>
            <select
              id="p-sector"
              className="input-dark"
              value={form.department}
              onChange={(e) => {
                // Ao trocar o setor, a subclasse precisa ser reescolhida.
                setForm((prev) => ({ ...prev, department: e.target.value, subcategory: "" }));
              }}
            >
              <option value="" className="bg-night-850">Selecione...</option>
              {SECTORS.map((s) => (
                <option key={s} value={s} className="bg-night-850">{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="p-sub" className="label-dark">Função (subclasse) *</label>
            <select
              id="p-sub"
              className="input-dark"
              value={form.subcategory}
              onChange={(e) => update("subcategory", e.target.value)}
              disabled={!form.department}
            >
              <option value="" className="bg-night-850">
                {form.department ? "Selecione..." : "Escolha o setor primeiro"}
              </option>
              {subcategoriesFor(form.department).map((s) => (
                <option key={s} value={s} className="bg-night-850">{s}</option>
              ))}
            </select>
            <p className="mt-1 text-[10.5px] leading-tight text-slate-500">
              {form.department
                ? `Funções do setor ${form.department}: ${subcategoriesFor(form.department).join(", ")}`
                : "As opções aparecem após escolher o setor."}
            </p>
          </div>
          <div>
            <label htmlFor="p-leader" className="label-dark">Liderança *</label>
            <input
              id="p-leader"
              list="p-leaders"
              className="input-dark"
              placeholder="Nome do líder"
              value={form.leader}
              onChange={(e) => update("leader", e.target.value)}
            />
            <datalist id="p-leaders">
              {leaders.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-shift" className="label-dark">Turno *</label>
            <select
              id="p-shift"
              className="input-dark"
              value={form.shift}
              onChange={(e) => update("shift", e.target.value)}
            >
              <option value="" className="bg-night-850">Selecione...</option>
              {SHIFTS.map((s) => (
                <option key={s} value={s} className="bg-night-850">{s}</option>
              ))}
            </select>
          </div>
          {employee ? (
            <label className="flex cursor-pointer items-center gap-3 sm:col-span-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.active}
                onClick={() => update("active", !form.active)}
                className={classNames(
                  "relative h-6 w-11 rounded-full transition-colors duration-200",
                  form.active ? "bg-violet-600" : "bg-slate-600",
                )}
              >
                <span
                  className={classNames(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200",
                    form.active ? "left-[22px]" : "left-0.5",
                  )}
                />
              </button>
              <span className="text-sm font-bold text-slate-200">Colaborador ativo</span>
            </label>
          ) : null}
        </section>

        {/* Treinamentos */}
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="label-dark !mb-0 flex items-center gap-1.5">
              <ClipboardCheck className="h-3.5 w-3.5" />
              Treinamentos que este colaborador realiza
            </span>
            <span className="text-[11px] font-bold text-slate-400 tnum">
              {checked.size} marcado{checked.size === 1 ? "" : "s"} · {filledCount} preenchido
              {filledCount === 1 ? "" : "s"}
            </span>
          </div>
          <ul className="divide-y divide-violet-200/[0.07] overflow-hidden rounded-xl border border-violet-200/12 bg-night-900/50">
            {norms.map((norm) => {
              const accent = ACCENT[norm.accent as keyof typeof ACCENT] ?? ACCENT.violet;
              const date = dates[norm.id] ?? "";
              const isChecked = checked.has(norm.id);
              const expires = date ? computeExpiry(date, norm.validityMonths) : null;
              const status = expires ? getTrainingStatus(expires) : null;
              const meta = status ? STATUS_META[status] : null;
              return (
                <li
                  key={norm.id}
                  className={classNames(
                    "grid grid-cols-1 items-center gap-2 px-3.5 py-2.5 sm:grid-cols-[1fr_170px_minmax(0,190px)] md:grid-cols-[minmax(0,1fr)_170px_minmax(0,190px)]",
                    !isChecked && "opacity-60",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Treinamento ${norm.code}`}
                      checked={isChecked}
                      onChange={() => toggleTrained(norm.id)}
                      className="h-4 w-4 shrink-0 rounded border-violet-300/30 bg-night-900 accent-violet-500"
                    />
                    <span
                      className={classNames(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        isChecked ? accent.softBg : "bg-white/[0.04]",
                        isChecked ? accent.text : "text-slate-600",
                      )}
                    >
                      <NormIcon icon={norm.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-white">{norm.code}</p>
                      <p className="truncate text-[10.5px] text-slate-500">
                        Validade: {norm.validityMonths} meses
                      </p>
                    </div>
                  </div>
                  {isChecked ? (
                    <div className="relative">
                      <input
                        type="date"
                        aria-label={`Data do treinamento ${norm.code}`}
                        className="input-dark !py-2 pr-8 text-xs tnum [color-scheme:dark]"
                        value={date}
                        max={todayISO}
                        onChange={(e) =>
                          setDates((prev) => ({ ...prev, [norm.id]: e.target.value }))
                        }
                      />
                      {date ? (
                        <button
                          type="button"
                          onClick={() => setDates((prev) => ({ ...prev, [norm.id]: "" }))}
                          aria-label={`Limpar data ${norm.code}`}
                          className="absolute right-8 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-600">Não selecionado</span>
                  )}
                  <div className="min-w-0 text-xs">
                    {isChecked && expires && meta ? (
                      <span className={classNames("flex flex-col rounded-lg px-2.5 py-1.5", meta.bg)}>
                        <span className="font-bold text-slate-200 tnum">
                          Validade: {formatDateBR(expires)}
                        </span>
                        <span className={classNames("text-[10.5px] font-extrabold", meta.text)}>
                          {expiryHeadline(expires)}
                        </span>
                      </span>
                    ) : isChecked ? (
                      <span className="text-[11px] font-bold text-amber-300/90">
                        Informe a data de realização
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-600">Não realizado</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {error ? (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 animate-expand-down">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
