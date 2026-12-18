"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Trash2,
  RefreshCw,
  GraduationCap,
  X,
  Loader2,
  Download,
  Printer,
  MapPin,
  ClipboardList,
  LayoutGrid,
} from "lucide-react";
import { TrainingCatalog } from "./TrainingCatalog";
import {
  TrainingFormModal,
  type TrainingPreset,
} from "@/components/training/TrainingFormModal";
import { ConfirmDialog } from "@/components/ui/Modal";
import { NormIcon } from "@/components/Brand";
import { useToast } from "@/components/ui/Toast";
import {
  classNames,
  getTrainingStatus,
  daysUntil,
  formatDateBR,
  downloadCsv,
  STATUS_META,
  ACCENT,
  avatarGradient,
  initials,
  type TrainingStatus,
} from "@/lib/safety";
import type {
  NormRow,
  EmployeeRow,
  TrainingWithRelations,
  ClassWithParticipants,
} from "@/lib/types";

type StatusFilter = "all" | TrainingStatus;

export type ManagerTab = "catalogo" | "turmas" | "registros";

const STATUS_ORDER: Record<TrainingStatus, number> = {
  expired: 0,
  expiring: 1,
  valid: 2,
};

export function TrainingsManager({
  trainings,
  norms,
  employees,
  classes,
  initialTab = "catalogo",
}: {
  trainings: TrainingWithRelations[];
  norms: NormRow[];
  employees: EmployeeRow[];
  classes: ClassWithParticipants[];
  initialTab?: ManagerTab;
}) {
  const router = useRouter();
  const { notify } = useToast();

  const [tab, setTab] = useState<ManagerTab>(initialTab);
  const [query, setQuery] = useState("");
  const [normFilter, setNormFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [preset, setPreset] = useState<TrainingPreset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainingWithRelations | null>(null);
  const [deleting, startDelete] = useTransition();

  const [classDelete, setClassDelete] = useState<ClassWithParticipants | null>(null);
  const [deletingClass, startDeleteClass] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trainings
      .filter((t) => {
        if (normFilter !== "all" && t.normId !== Number(normFilter)) return false;
        if (statusFilter !== "all" && getTrainingStatus(t.expiresAt) !== statusFilter)
          return false;
        if (!q) return true;
        return [
          t.employee.name,
          t.employee.registration ?? "",
          t.employee.subcategory ?? "",
          t.employee.leader ?? "",
          t.employee.department,
          t.employee.shift ?? "",
          t.norm.code,
          t.norm.title,
          t.instructor ?? "",
          t.trainingClass?.code ?? t.classGroup ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const sa = getTrainingStatus(a.expiresAt);
        const sb = getTrainingStatus(b.expiresAt);
        if (STATUS_ORDER[sa] !== STATUS_ORDER[sb])
          return STATUS_ORDER[sa] - STATUS_ORDER[sb];
        return daysUntil(a.expiresAt) - daysUntil(b.expiresAt);
      });
  }, [trainings, query, normFilter, statusFilter]);

  const counts = useMemo(() => {
    const c = { all: trainings.length, valid: 0, expiring: 0, expired: 0 };
    trainings.forEach((t) => {
      c[getTrainingStatus(t.expiresAt)] += 1;
    });
    return c;
  }, [trainings]);

  function openNew() {
    setPreset(normFilter !== "all" ? { normId: Number(normFilter) } : null);
    setFormOpen(true);
  }

  function openRenew(training: TrainingWithRelations) {
    setPreset({ training });
    setFormOpen(true);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startDelete(async () => {
      try {
        const res = await fetch(`/api/trainings/${target.id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        notify({
          kind: "success",
          title: "Registro excluído",
          message: `${target.employee.name} · ${target.norm.code}`,
        });
        setDeleteTarget(null);
        router.refresh();
      } catch {
        notify({ kind: "error", title: "Falha ao excluir o registro" });
      }
    });
  }

  function confirmClassDelete() {
    if (!classDelete) return;
    const target = classDelete;
    startDeleteClass(async () => {
      try {
        const res = await fetch(`/api/classes/${target.id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        notify({
          kind: "success",
          title: "Turma excluída",
          message: `${target.code} e seus ${target.trainings.length} registro(s).`,
        });
        setClassDelete(null);
        router.refresh();
      } catch {
        notify({ kind: "error", title: "Falha ao excluir a turma" });
      }
    });
  }

  function exportFiltered() {
    downloadCsv(
      "treinamentos-filtrados.csv",
      [
        "Norma",
        "Turma",
        "Colaborador",
        "Matricula",
        "Funcao",
        "Lideranca",
        "Setor",
        "Turno",
        "Instrutor",
        "Horas",
        "Realizado",
        "Vencimento",
        "Situacao",
      ],
      filtered.map((t) => [
        t.norm.code,
        t.trainingClass?.code ?? t.classGroup ?? "",
        t.employee.name,
        t.employee.registration ?? "",
        t.employee.subcategory ?? "",
        t.employee.leader ?? "",
        t.employee.department,
        t.employee.shift ?? "",
        t.instructor,
        t.workloadHours,
        formatDateBR(t.trainedAt),
        formatDateBR(t.expiresAt),
        STATUS_META[getTrainingStatus(t.expiresAt)].label,
      ]),
    );
    notify({
      kind: "success",
      title: "CSV exportado",
      message: `${filtered.length} registro(s).`,
    });
  }

  const filterTabs: Array<{
    key: StatusFilter;
    label: string;
    count: number;
    activeCls: string;
  }> = [
    {
      key: "all",
      label: "Todos",
      count: counts.all,
      activeCls: "border-violet-400/50 bg-violet-500/20 text-violet-100",
    },
    {
      key: "valid",
      label: "Em dia",
      count: counts.valid,
      activeCls: "border-emerald-400/50 bg-emerald-400/15 text-emerald-200",
    },
    {
      key: "expiring",
      label: "A vencer",
      count: counts.expiring,
      activeCls: "border-amber-400/50 bg-amber-400/15 text-amber-200",
    },
    {
      key: "expired",
      label: "Vencidos",
      count: counts.expired,
      activeCls: "border-rose-500/50 bg-rose-500/15 text-rose-200",
    },
  ];

  const tabs = [
    {
      key: "catalogo" as const,
      label: "Treinamentos",
      icon: LayoutGrid,
      count: norms.length,
    },
    {
      key: "turmas" as const,
      label: "Turmas",
      icon: ClipboardList,
      count: classes.length,
    },
    {
      key: "registros" as const,
      label: "Registros",
      icon: GraduationCap,
      count: trainings.length,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white sm:text-3xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200 ring-1 ring-violet-300/20">
              <GraduationCap className="h-5 w-5" />
            </span>
            Treinamentos &amp; Turmas
          </h1>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
            Os 9 treinamentos da página inicial, turmas com lista de presença e todo o histórico.
          </p>
        </div>
        <div className="flex gap-2">
          {tab === "registros" ? (
            <button type="button" className="btn-dark" onClick={exportFiltered}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Exportar</span>
            </button>
          ) : null}
          <button type="button" className="btn-primary" onClick={openNew}>
            <Plus className="h-4 w-4" strokeWidth={3} />
            Nova turma
          </button>
        </div>
      </div>

      {/* Abas */}
      <div
        className="mt-6 flex gap-1 border-b border-violet-200/10"
        role="tablist"
        aria-label="Visualização"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={classNames(
                "relative flex items-center gap-2 rounded-t-xl px-3 py-3 text-[13px] font-extrabold transition-colors sm:px-4 sm:text-sm",
                active ? "text-white" : "text-slate-500 hover:text-violet-200",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
              <span
                className={classNames(
                  "rounded-md px-1.5 py-0.5 text-[11px] tnum",
                  active ? "bg-violet-500/25 text-violet-100" : "bg-white/[0.06] text-slate-400",
                )}
              >
                {item.count}
              </span>
              {active ? (
                <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400" />
              ) : null}
            </button>
          );
        })}
      </div>

      {tab === "catalogo" ? (
        <TrainingCatalog
          norms={norms}
          trainings={trainings}
          classes={classes}
          onNewClass={(normId) => {
            setPreset({ normId });
            setFormOpen(true);
          }}
          onViewRecords={(normId) => {
            setNormFilter(String(normId));
            setStatusFilter("all");
            setTab("registros");
          }}
        />
      ) : null}

      {tab === "registros" ? (
        <>
          {/* Filtros */}
          <div className="surface-card mt-5 space-y-3 p-3.5 sm:p-4">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-violet-300/70" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar colaborador, matrícula, treinamento, setor, turma..."
                  className="input-dark !pl-11"
                  aria-label="Buscar treinamentos"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Limpar busca"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <select
                value={normFilter}
                onChange={(e) => setNormFilter(e.target.value)}
                className="input-dark lg:w-72"
                aria-label="Filtrar por norma"
              >
                <option value="all" className="bg-night-850">
                  Todas as NRs / NPTs
                </option>
                {norms.map((n) => (
                  <option key={n.id} value={n.id} className="bg-night-850">
                    {n.code} — {n.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              {filterTabs.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStatusFilter(item.key)}
                  aria-pressed={statusFilter === item.key}
                  className={classNames(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all duration-200",
                    statusFilter === item.key
                      ? item.activeCls
                      : "border-violet-200/12 bg-night-900/50 text-slate-400 hover:border-violet-300/30 hover:text-violet-100",
                  )}
                >
                  {item.label}
                  <span
                    className={classNames(
                      "rounded-md px-1.5 py-px text-[10px] tnum",
                      statusFilter === item.key ? "bg-white/15" : "bg-white/[0.06]",
                    )}
                  >
                    {item.count}
                  </span>
                </button>
              ))}
              <span className="ml-auto self-center text-[11px] font-bold text-slate-500">
                Exibindo {filtered.length} de {trainings.length}
              </span>
            </div>
          </div>

          {/* Histórico em cards (estilo Turmas) */}
          {filtered.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((t, i) => {
                const status = getTrainingStatus(t.expiresAt);
                const meta = STATUS_META[status];
                const accent =
                  ACCENT[t.norm.accent as keyof typeof ACCENT] ?? ACCENT.violet;
                const days = daysUntil(t.expiresAt);
                return (
                  <article
                    key={t.id}
                    className="surface-card flex flex-col p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300/25 animate-fade-up"
                    style={{ ["--stagger" as string]: `${Math.min(i, 8) * 40}ms` }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={classNames(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
                          accent.tile,
                          accent.tileRing,
                        )}
                      >
                        <NormIcon icon={t.norm.icon} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-sm font-extrabold text-white">
                          {t.norm.code}
                          <span className="font-medium text-[11px] text-slate-500">
                            {t.trainingClass ? `· Turma ${t.trainingClass.code}` : "· Avulso"}
                          </span>
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{t.norm.title}</p>
                      </div>
                      <span
                        className={classNames(
                          "chip shrink-0 !px-2 !py-0.5 !text-[9px]",
                          meta.bg,
                          meta.border,
                          meta.text,
                        )}
                      >
                        {meta.short}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-3 py-2">
                      <span
                        className={classNames(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[10px] font-extrabold text-white ring-1 ring-white/15",
                          avatarGradient(t.employee.name),
                        )}
                      >
                        {initials(t.employee.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-extrabold text-white">
                          {t.employee.name}
                        </p>
                        <p className="truncate text-[10.5px] text-slate-400">
                          Mat. {t.employee.registration ?? "—"} · {t.employee.department}
                          {t.employee.subcategory ? ` · ${t.employee.subcategory}` : ""} ·{" "}
                          {t.employee.shift ?? "—"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                          Realizado
                        </p>
                        <p className="mt-0.5 font-bold text-slate-200 tnum">
                          {formatDateBR(t.trainedAt)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                          Validade
                        </p>
                        <p className="mt-0.5 font-bold text-slate-200 tnum">
                          {formatDateBR(t.expiresAt)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                      <span className={classNames("font-extrabold", meta.text)}>
                        {days < 0 ? `Vencido há ${Math.abs(days)} dias` : days === 0 ? "Vence hoje" : `Vence em ${days} dias`}
                      </span>
                      {t.trainingClass ? (
                        <Link
                          href={`/turmas/${t.trainingClass.id}/presenca`}
                          target="_blank"
                          className="inline-flex items-center gap-1 font-bold text-violet-300 transition-colors hover:text-violet-100"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          {t.trainingClass.code}
                        </Link>
                      ) : t.classGroup ? (
                        <span className="text-slate-500">{t.classGroup}</span>
                      ) : (
                        <span className="text-slate-500">{t.workloadHours}h</span>
                      )}
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-violet-200/10 pt-3">
                      <button
                        type="button"
                        className="btn-outline flex-1 !py-2 text-xs"
                        onClick={() => openRenew(t)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reciclar / Renovar
                      </button>
                      <button
                        type="button"
                        className="btn-danger !px-3 !py-2"
                        aria-label="Excluir registro"
                        onClick={() => setDeleteTarget(t)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="surface-card mt-5 flex flex-col items-center gap-3 px-6 py-14 text-center">
              <Search className="h-9 w-9 text-slate-600" />
              <p className="text-base font-extrabold text-white">Nenhum registro encontrado</p>
              <p className="max-w-sm text-xs text-slate-400">
                Ajuste os filtros ou crie uma nova turma.
              </p>
            </div>
          )}
        </>
      ) : null}

      {tab === "turmas" ? (
        classes.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {classes.map((item, i) => {
              const accent =
                ACCENT[item.norm.accent as keyof typeof ACCENT] ?? ACCENT.violet;
              const participants = [...item.trainings].sort((a, b) =>
                a.employee.name.localeCompare(b.employee.name, "pt-BR"),
              );
              return (
                <article
                  key={item.id}
                  className="surface-card p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300/25 animate-fade-up"
                  style={{ ["--stagger" as string]: `${Math.min(i, 8) * 60}ms` }}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={classNames(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1",
                        accent.tile,
                        accent.tileRing,
                      )}
                    >
                      <NormIcon icon={item.norm.icon} className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-extrabold tracking-tight text-white">
                          {item.code}
                        </h2>
                        <span className="chip border-violet-400/30 bg-violet-500/15 text-violet-200">
                          {item.norm.code}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {item.norm.title}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                      <dt className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                        Realizado
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-200 tnum">
                        {formatDateBR(item.trainedAt)}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                      <dt className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                        Vencimento
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-200 tnum">
                        {formatDateBR(item.expiresAt)}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                      <dt className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                        Instrutor(a)
                      </dt>
                      <dd className="mt-0.5 truncate font-bold text-slate-200">
                        {item.instructor ?? "—"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                      <dt className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                        Órgão emissor
                      </dt>
                      <dd className="mt-0.5 truncate font-bold text-violet-200">
                        {item.issuer ?? "A definir"}
                      </dd>
                    </div>
                    <div className="col-span-2 flex items-center gap-2 rounded-xl bg-white/[0.03] px-3 py-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-300/70" />
                      <dd className="truncate text-slate-300">{item.location ?? "—"}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex -space-x-2">
                      {participants.slice(0, 5).map((p) => (
                        <span
                          key={p.id}
                          title={p.employee.name}
                          className={classNames(
                            "flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-extrabold text-white ring-2 ring-night-850",
                            avatarGradient(p.employee.name),
                          )}
                        >
                          {initials(p.employee.name)}
                        </span>
                      ))}
                      {participants.length > 5 ? (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-night-700 text-[10px] font-extrabold text-violet-200 ring-2 ring-night-850">
                          +{participants.length - 5}
                        </span>
                      ) : null}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-violet-200 tnum">
                      {participants.length} participante{participants.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-violet-200/10 pt-4">
                    <Link
                      href={`/turmas/${item.id}/presenca`}
                      target="_blank"
                      className="btn-primary flex-1 !py-2.5 text-xs"
                    >
                      <Printer className="h-4 w-4" />
                      Lista de presença
                    </Link>
                    <button
                      type="button"
                      className="btn-danger !px-3 !py-2.5"
                      aria-label={`Excluir turma ${item.code}`}
                      onClick={() => setClassDelete(item)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="surface-card mt-5 flex flex-col items-center gap-3 px-6 py-16 text-center">
            <ClipboardList className="h-10 w-10 text-slate-600" />
            <p className="text-base font-extrabold text-white">Nenhuma turma cadastrada</p>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Crie uma turma selecionando os colaboradores e gere a lista de presença para
              impressão.
            </p>
            <button type="button" className="btn-primary mt-1" onClick={openNew}>
              <Plus className="h-4 w-4" strokeWidth={3} />
              Nova turma
            </button>
          </div>
        )
      ) : null}

      <TrainingFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        norms={norms}
        employees={employees}
        preset={preset}
        trainings={trainings}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir registro de treinamento?"
        loading={deleting}
        description={
          deleteTarget ? (
            <>
              O registro de{" "}
              <strong className="text-white">{deleteTarget.employee.name}</strong> (
              {deleteTarget.norm.code} · realizado em {formatDateBR(deleteTarget.trainedAt)})
              será removido permanentemente.
            </>
          ) : (
            ""
          )
        }
        onConfirm={confirmDelete}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />

      <ConfirmDialog
        open={classDelete !== null}
        title="Excluir turma?"
        loading={deletingClass}
        confirmLabel="Excluir turma"
        description={
          classDelete ? (
            <>
              A turma <strong className="font-mono text-violet-200">{classDelete.code}</strong> e os{" "}
              <strong className="text-rose-300">
                {classDelete.trainings.length} registro(s) de treinamento
              </strong>{" "}
              dos participantes serão removidos. Essa ação não pode ser desfeita.
            </>
          ) : (
            ""
          )
        }
        onConfirm={confirmClassDelete}
        onClose={() => (deletingClass ? undefined : setClassDelete(null))}
      />

      {deleting || deletingClass ? (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-[80] -translate-x-1/2">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-night-800/95 px-4 py-2 text-xs font-bold text-violet-100 shadow-card">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Excluindo...
          </span>
        </div>
      ) : null}
    </div>
  );
}
