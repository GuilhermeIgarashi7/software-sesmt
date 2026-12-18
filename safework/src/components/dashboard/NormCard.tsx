"use client";

import { useMemo } from "react";
import {
  CheckCircle2,
  AlarmClock,
  AlertOctagon,
  Users,
  Plus,
  Download,
  ChevronDown,
  SearchX,
  X,
} from "lucide-react";
import { NormIcon } from "@/components/Brand";
import { TrainingRow } from "./TrainingRow";
import {
  ACCENT,
  STATUS_META,
  summarizeTrainings,
  getTrainingStatus,
  daysUntil,
  downloadCsv,
  formatDateBR,
  classNames,
  type TrainingStatus,
} from "@/lib/safety";
import type { NormRow, TrainingWithRelations } from "@/lib/types";

export type StatusFilter = TrainingStatus | "all";

interface NormCardProps {
  norm: NormRow;
  rows: TrainingWithRelations[];
  expanded: boolean;
  statusFilter: StatusFilter;
  query: string;
  onToggle: () => void;
  onStatusFilter: (filter: StatusFilter) => void;
  onRegister: (preset: {
    normId: number;
    employeeId?: number;
    training?: TrainingWithRelations | null;
  }) => void;
  onDelete: (training: TrainingWithRelations) => void;
  onCopy: (code: string) => void;
}

const STATUS_RANK: Record<TrainingStatus, number> = {
  expired: 0,
  expiring: 1,
  valid: 2,
};

export function NormCard({
  norm,
  rows,
  expanded,
  statusFilter,
  query,
  onToggle,
  onStatusFilter,
  onRegister,
  onDelete,
  onCopy,
}: NormCardProps) {
  const accent = ACCENT[norm.accent as keyof typeof ACCENT] ?? ACCENT.violet;
  const stats = useMemo(() => summarizeTrainings(rows), [rows]);

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let filtered = rows;
    if (q) {
      filtered = filtered.filter((t) =>
        [
          t.employee.name,
          t.employee.leader ?? "",
          t.employee.department,
          t.employee.registration ?? "",
          t.certificateCode,
          t.instructor ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((t) => getTrainingStatus(t.expiresAt) === statusFilter);
    }
    return [...filtered].sort((a, b) => {
      const sa = getTrainingStatus(a.expiresAt);
      const sb = getTrainingStatus(b.expiresAt);
      if (STATUS_RANK[sa] !== STATUS_RANK[sb])
        return STATUS_RANK[sa] - STATUS_RANK[sb];
      return daysUntil(a.expiresAt) - daysUntil(b.expiresAt);
    });
  }, [rows, statusFilter, query]);

  const overall =
    stats.expired > 0
      ? { label: "CRÍTICO", cls: "border-rose-500/40 bg-rose-500/15 text-rose-300" }
      : stats.expiring > 0
        ? { label: "ATENÇÃO", cls: "border-amber-400/40 bg-amber-400/15 text-amber-300" }
        : { label: "REGULAR", cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" };

  function handleExport() {
    downloadCsv(
      `treinamentos-${norm.slug}.csv`,
      [
        "Norma",
        "Colaborador",
        "Matricula",
        "Funcao",
        "Lideranca",
        "Setor",
        "Codigo Certificado",
        "Orgao Emissor",
        "Turma",
        "Instrutor",
        "Carga Horaria (h)",
        "Realizado em",
        "Vence em",
        "Situacao",
      ],
      rows.map((t) => [
        norm.code,
        t.employee.name,
        t.employee.registration,
        t.employee.subcategory ?? "",
        t.employee.leader ?? "",
        t.employee.department,
        t.certificateCode ?? "Pendente",
        t.issuer ?? "",
        t.trainingClass?.code ?? t.classGroup,
        t.instructor,
        t.workloadHours,
        formatDateBR(t.trainedAt),
        formatDateBR(t.expiresAt),
        STATUS_META[getTrainingStatus(t.expiresAt)].label,
      ]),
    );
  }

  const tiles: Array<{
    key: TrainingStatus;
    label: string;
    value: number;
    icon: typeof CheckCircle2;
    activeCls: string;
    iconCls: string;
    valueCls: string;
  }> = [
    {
      key: "valid",
      label: "Em dia",
      value: stats.valid,
      icon: CheckCircle2,
      activeCls: "!border-emerald-400/50 !bg-emerald-400/[0.12] ring-4 ring-emerald-400/10",
      iconCls: "bg-emerald-400/15 text-emerald-300",
      valueCls: "text-emerald-300",
    },
    {
      key: "expiring",
      label: "A vencer",
      value: stats.expiring,
      icon: AlarmClock,
      activeCls: "!border-amber-400/50 !bg-amber-400/[0.12] ring-4 ring-amber-400/10",
      iconCls: "bg-amber-400/15 text-amber-300",
      valueCls: "text-amber-300",
    },
    {
      key: "expired",
      label: "Vencidos",
      value: stats.expired,
      icon: AlertOctagon,
      activeCls: "!border-rose-500/50 !bg-rose-500/[0.14] ring-4 ring-rose-500/10",
      iconCls: "bg-rose-500/15 text-rose-300",
      valueCls: "text-rose-300",
    },
  ];

  return (
    <article
      className={classNames(
        "surface-card overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300/25",
        accent.borderHover,
        expanded && "border-violet-300/25",
      )}
    >
      <div className="p-4 sm:p-5">
        {/* Cabeçalho do card */}
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div
            className={classNames(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 sm:h-14 sm:w-14",
              accent.tile,
              accent.tileRing,
            )}
          >
            <NormIcon icon={norm.icon} className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.1} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {norm.code}
              </h3>
              <span className="chip border-white/10 bg-white/[0.05] px-2 py-0 text-[9.5px] text-slate-300">
                {norm.kind === "NPT" ? "Procedimento interno" : "Norma Regulamentadora"}
              </span>
            </div>
            <p className="mt-0.5 text-[13px] font-bold leading-snug text-violet-100/90 sm:text-sm">
              {norm.title}
            </p>
            <p className="mt-1 hidden text-xs leading-relaxed text-slate-400 md:line-clamp-2">
              {norm.description}
            </p>
          </div>

          <span
            className={classNames(
              "chip shrink-0 px-2 py-1 text-[10px] sm:px-2.5 sm:text-[11px]",
              overall.cls,
            )}
          >
            {overall.label}
          </span>
        </div>

        {/* Contadores de colaboradores por situação */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            const active = statusFilter === tile.key;
            return (
              <button
                key={tile.key}
                type="button"
                onClick={() => {
                  onStatusFilter(active ? "all" : tile.key);
                  if (!expanded) onToggle();
                }}
                aria-pressed={active}
                className={classNames(
                  "rounded-xl border border-violet-200/10 bg-night-900/50 p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300/25 hover:bg-night-900/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/40 sm:p-3.5",
                  active && tile.activeCls,
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={classNames(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8",
                      tile.iconCls,
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span
                    className={classNames(
                      "text-xl font-extrabold leading-none tnum sm:text-2xl",
                      tile.valueCls,
                    )}
                  >
                    {tile.value}
                  </span>
                </div>
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 sm:text-[10.5px]">
                  {tile.label}
                  <span className="ml-1 hidden font-medium normal-case tracking-normal text-slate-600 sm:inline">
                    {tile.value === 1 ? "colaborador" : "colaboradores"}
                  </span>
                </p>
              </button>
            );
          })}
        </div>

        {/* Barra de conformidade */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-[0.12em] text-slate-400">
              Conformidade da norma
            </span>
            <span className={classNames("text-sm font-extrabold tnum", accent.text)}>
              {stats.compliance}%
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className={classNames(
                "h-full rounded-full transition-[width] duration-700 ease-out",
                accent.bar,
              )}
              style={{ width: `${Math.max(stats.total === 0 ? 0 : 4, stats.compliance)}%` }}
            />
          </div>
        </div>

        {/* Ações no estilo da referência */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="btn-outline min-w-[150px] flex-1 sm:flex-none"
          >
            <Users className="h-4 w-4" />
            Participantes
            <span className="rounded-md bg-violet-400/15 px-1.5 py-0.5 text-[11px] font-extrabold tnum text-violet-200">
              {rows.length}
            </span>
            <ChevronDown
              className={classNames(
                "h-4 w-4 transition-transform duration-300",
                expanded && "rotate-180",
              )}
            />
          </button>
          <button
            type="button"
            className="btn-primary min-w-[170px] flex-1 sm:flex-none"
            onClick={() => onRegister({ normId: norm.id })}
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
            Nova turma
          </button>
          <button type="button" className="btn-dark" onClick={handleExport}>
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Lista de colaboradores */}
      {expanded ? (
        <div className="border-t border-violet-200/10 bg-night-950/35">
          {statusFilter !== "all" ? (
            <div className="flex items-center justify-between gap-2 border-b border-violet-200/10 bg-violet-500/[0.07] px-4 py-2 sm:px-5">
              <p className="text-[11.5px] font-bold text-violet-100">
                Exibindo colaboradores:{" "}
                <span className={STATUS_META[statusFilter].text}>
                  {STATUS_META[statusFilter].label}
                </span>
                {query.trim() ? ` · busca “${query.trim()}”` : ""}
              </p>
              <button
                type="button"
                onClick={() => onStatusFilter("all")}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-bold text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Limpar
              </button>
            </div>
          ) : null}

          {visibleRows.length > 0 ? (
            <ul className="divide-y divide-violet-200/[0.07]">
              {visibleRows.map((training) => (
                <TrainingRow
                  key={training.id}
                  training={training}
                  onRenew={(training) =>
                    onRegister({
                      normId: training.normId,
                      employeeId: training.employeeId,
                      training,
                    })
                  }
                  onDelete={onDelete}
                  onCopy={onCopy}
                />
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-400/10 text-violet-300/70">
                <SearchX className="h-6 w-6" />
              </span>
              <p className="text-sm font-bold text-slate-300">
                Nenhum colaborador nesta situação
              </p>
              <p className="max-w-sm text-xs text-slate-500">
                Ajuste os filtros ou registre um novo treinamento para esta norma.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}
