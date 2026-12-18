"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronDown,
  IdCard,
  Package,
  Boxes,
  Wheat,
  Sprout,
  Wrench,
  UserCheck,
  Clock,
  Users,
  LayoutGrid,
  Briefcase,
  type LucideIcon,
} from "lucide-react";
import { PersonFormModal } from "./PersonFormModal";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { NormIcon } from "@/components/Brand";
import {
  SECTORS,
  SECTOR_META,
  SECTOR_SUBCATEGORIES,
  SHIFTS,
  ACCENT,
  STATUS_META,
  getTrainingStatus,
  formatDateBR,
  expiryHeadline,
  avatarGradient,
  initials,
  subcategoriesFor,
  classNames,
  type Sector,
  type TrainingStatus,
} from "@/lib/safety";
import type { EmployeeRow, NormRow, TrainingWithRelations } from "@/lib/types";

const SECTOR_ICONS: Record<(typeof SECTOR_META)[Sector]["icon"], LucideIcon> = {
  package: Package,
  boxes: Boxes,
  wheat: Wheat,
  sprout: Sprout,
  wrench: Wrench,
};

type SituationFilter = "all" | TrainingStatus;

interface PersonSummary {
  employee: EmployeeRow;
  /** Último treinamento por norma. */
  latest: Map<number, TrainingWithRelations>;
  worst: TrainingStatus | null;
  counts: Record<TrainingStatus, number>;
}

const RANK: Record<TrainingStatus, number> = { expired: 0, expiring: 1, valid: 2 };

export function PeopleManager({
  employees,
  norms,
  trainings,
}: {
  employees: EmployeeRow[];
  norms: NormRow[];
  trainings: TrainingWithRelations[];
}) {
  const router = useRouter();
  const { notify } = useToast();

  const [query, setQuery] = useState("");
  const [sector, setSector] = useState<Sector | "all">("all");
  const [subcategoryFilter, setSubcategoryFilter] = useState("all");
  const [shift, setShift] = useState("all");
  const [situation, setSituation] = useState<SituationFilter>("all");
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmployeeRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const summaries = useMemo(() => {
    const byEmployee = new Map<number, Map<number, TrainingWithRelations>>();
    for (const t of trainings) {
      const map = byEmployee.get(t.employeeId) ?? new Map<number, TrainingWithRelations>();
      const prev = map.get(t.normId);
      if (
        !prev ||
        t.trainedAt > prev.trainedAt ||
        (t.trainedAt === prev.trainedAt && t.id > prev.id)
      ) {
        map.set(t.normId, t);
      }
      byEmployee.set(t.employeeId, map);
    }
    return employees.map<PersonSummary>((employee) => {
      const latest = byEmployee.get(employee.id) ?? new Map<number, TrainingWithRelations>();
      const counts: Record<TrainingStatus, number> = { valid: 0, expiring: 0, expired: 0 };
      let worst: TrainingStatus | null = null;
      latest.forEach((t) => {
        const s = getTrainingStatus(t.expiresAt);
        counts[s] += 1;
        if (worst === null || RANK[s] < RANK[worst]) worst = s;
      });
      return { employee, latest, worst, counts };
    });
  }, [employees, trainings]);

  const leaderSuggestions = useMemo(() => {
    const map: Record<string, string[]> = {};
    employees.forEach((e) => {
      if (!e.leader) return;
      const list = map[e.department] ?? [];
      if (!list.includes(e.leader)) list.push(e.leader);
      map[e.department] = list;
    });
    return map;
  }, [employees]);

  const sectorStats = useMemo(
    () =>
      SECTORS.map((s) => {
        const people = summaries.filter((p) => p.employee.department === s);
        const totals = people.reduce(
          (acc, p) => ({
            valid: acc.valid + p.counts.valid,
            expiring: acc.expiring + p.counts.expiring,
            expired: acc.expired + p.counts.expired,
          }),
          { valid: 0, expiring: 0, expired: 0 },
        );
        const total = totals.valid + totals.expiring + totals.expired;
        return {
          sector: s,
          people: people.length,
          ...totals,
          compliance: total === 0 ? 100 : Math.round((totals.valid / total) * 100),
        };
      }),
    [summaries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summaries.filter((p) => {
      const e = p.employee;
      if (sector !== "all" && e.department !== sector) return false;
      if (subcategoryFilter !== "all" && e.subcategory !== subcategoryFilter) return false;
      if (shift !== "all" && e.shift !== shift) return false;
      if (situation !== "all" && p.worst !== situation) return false;
      if (!q) return true;
      return [
        e.name,
        e.registration ?? "",
        e.leader ?? "",
        e.shift ?? "",
        e.department,
        e.subcategory ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [summaries, query, sector, subcategoryFilter, shift, situation]);

  const visibleSectors: Sector[] = sector === "all" ? [...SECTORS] : [sector];

  /** Opções de subclasse conforme o setor selecionado. */
  const subcategoryOptions = useMemo(() => {
    if (sector === "all") {
      const present = new Set(
        employees.map((e) => e.subcategory).filter((value): value is string => Boolean(value)),
      );
      // Mantém a ordem declarada no catálogo
      const ordered: string[] = [];
      SECTORS.forEach((s) =>
        SECTOR_SUBCATEGORIES[s].forEach((sub) => {
          if (present.has(sub) && !ordered.includes(sub)) ordered.push(sub);
        }),
      );
      present.forEach((sub) => {
        if (!ordered.includes(sub)) ordered.push(sub);
      });
      return ordered;
    }
    return subcategoriesFor(sector);
  }, [sector, employees]);

  function toggle(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(employee: EmployeeRow) {
    setEditing(employee);
    setFormOpen(true);
  }

  const currentDates = useMemo(() => {
    const record: Record<number, string> = {};
    if (!editing) return record;
    const summary = summaries.find((p) => p.employee.id === editing.id);
    summary?.latest.forEach((t, normId) => {
      record[normId] = t.trainedAt;
    });
    return record;
  }, [editing, summaries]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/employees/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      notify({
        kind: "success",
        title: "Colaborador excluído",
        message: `${deleteTarget.name} e seus registros foram removidos.`,
      });
      setDeleteTarget(null);
      router.refresh();
    } catch {
      notify({ kind: "error", title: "Não foi possível excluir" });
    } finally {
      setDeleting(false);
    }
  }

  const situationOptions: Array<{ key: SituationFilter; label: string }> = [
    { key: "all", label: "Todas as situações" },
    { key: "expired", label: "Com treinamento vencido" },
    { key: "expiring", label: "Com treinamento a vencer" },
    { key: "valid", label: "Tudo em dia" },
  ];

  function renderPersonRow(p: PersonSummary) {
    const e = p.employee;
    const open = expanded.has(e.id);
    return (
      <li key={e.id}>
        <div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-violet-400/[0.05] sm:px-5">
          <button
            type="button"
            onClick={() => toggle(e.id)}
            aria-expanded={open}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <span
              className={classNames(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-extrabold text-white ring-1 ring-white/15",
                avatarGradient(e.name),
                !e.active && "opacity-50 grayscale",
              )}
            >
              {initials(e.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-[13.5px] font-extrabold text-white">{e.name}</span>
                {e.subcategory ? (
                  <span className="chip shrink-0 border-violet-400/25 bg-violet-500/15 px-1.5 py-0 text-[9.5px] text-violet-200">
                    {e.subcategory}
                  </span>
                ) : null}
                {!e.active ? (
                  <span className="chip border-slate-500/30 bg-slate-500/10 px-1.5 py-0 text-[9px] text-slate-400">
                    Inativo
                  </span>
                ) : null}
              </span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                <span className="font-mono text-violet-300/80">Mat. {e.registration ?? "—"}</span>
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="h-3 w-3" />
                  {e.leader ?? "—"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {e.shift ?? "—"}
                </span>
              </span>
            </span>
            <span className="hidden flex-wrap justify-end gap-1 md:flex md:max-w-[340px]">
              {norms.map((norm) => {
                const t = p.latest.get(norm.id);
                if (!t) return null;
                const s = STATUS_META[getTrainingStatus(t.expiresAt)];
                return (
                  <span
                    key={norm.id}
                    title={`${norm.code} — ${s.label} (validade ${formatDateBR(t.expiresAt)})`}
                    className={classNames(
                      "rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold",
                      s.bg,
                      s.border,
                      s.text,
                    )}
                  >
                    {norm.code.replace(" ", "")}
                  </span>
                );
              })}
            </span>
            <ChevronDown
              className={classNames(
                "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-300",
                open && "rotate-180",
              )}
            />
          </button>
          <div className="flex shrink-0 items-center gap-0.5">
            <button type="button" className="icon-btn !h-8 !w-8" title="Editar" onClick={() => openEdit(e)}>
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="icon-btn !h-8 !w-8 hover:!border-rose-400/30 hover:!bg-rose-500/15 hover:!text-rose-300"
              title="Excluir"
              onClick={() => setDeleteTarget(e)}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {open ? (
          <div className="grid grid-cols-1 gap-2 border-t border-violet-200/[0.07] bg-night-950/35 px-4 py-3.5 animate-expand-down sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
            {norms.map((norm) => {
              const t = p.latest.get(norm.id);
              const status = t ? getTrainingStatus(t.expiresAt) : null;
              const s = status ? STATUS_META[status] : null;
              return (
                <div
                  key={norm.id}
                  className={classNames(
                    "flex items-center gap-2.5 rounded-xl border px-3 py-2",
                    s ? classNames(s.border, s.bg) : "border-dashed border-violet-200/12",
                  )}
                >
                  <span
                    className={classNames(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05]",
                      s ? s.text : "text-slate-600",
                    )}
                  >
                    <NormIcon icon={norm.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 text-[11px]">
                    <p className="font-extrabold text-white">{norm.code}</p>
                    {t && s ? (
                      <>
                        <p className="text-slate-400 tnum">
                          Realizado {formatDateBR(t.trainedAt)} · Validade {formatDateBR(t.expiresAt)}
                        </p>
                        <p className={classNames("font-extrabold", s.text)}>
                          {expiryHeadline(t.expiresAt)}
                        </p>
                      </>
                    ) : (
                      <p className="text-slate-600">Não realizado</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </li>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white sm:text-3xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200 ring-1 ring-violet-300/20">
              <IdCard className="h-5 w-5" />
            </span>
            Pessoas
          </h1>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
            Colaboradores organizados por setor e função (subclasse), com a situação de cada
            treinamento.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={3} />
          Novo colaborador
        </button>
      </div>

      {/* Busca */}
      <div className="group relative mt-5">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-violet-300/70" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome, matrícula, função, liderança ou turno..."
          aria-label="Buscar pessoas"
          className="w-full rounded-2xl border border-violet-200/15 bg-night-800/70 py-3.5 pl-12 pr-12 text-sm text-white shadow-card outline-none transition-all placeholder:text-slate-500 focus:border-violet-400/60 focus:ring-4 focus:ring-violet-500/15"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Limpar busca"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg bg-white/[0.06] text-slate-300 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Setores */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => {
            setSector("all");
            setSubcategoryFilter("all");
          }}
          aria-pressed={sector === "all"}
          className={classNames(
            "flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5",
            sector === "all"
              ? "border-violet-400/50 bg-violet-500/15 ring-4 ring-violet-500/10"
              : "border-violet-200/10 bg-night-800/80 hover:border-violet-300/30",
          )}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-200">
            <LayoutGrid className="h-4.5 w-4.5" />
          </span>
          <span className="mt-2 text-sm font-extrabold text-white">Todos</span>
          <span className="text-[11px] text-slate-400 tnum">{employees.length} pessoas</span>
        </button>
        {sectorStats.map((s) => {
          const meta = SECTOR_META[s.sector];
          const accent = ACCENT[meta.accent];
          const Icon = SECTOR_ICONS[meta.icon];
          const active = sector === s.sector;
          const subs = subcategoriesFor(s.sector);
          return (
            <button
              key={s.sector}
              type="button"
              onClick={() => {
                setSector(active ? "all" : s.sector);
                setSubcategoryFilter("all");
              }}
              aria-pressed={active}
              className={classNames(
                "flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5",
                active
                  ? "border-violet-400/50 bg-violet-500/15 ring-4 ring-violet-500/10"
                  : "border-violet-200/10 bg-night-800/80 hover:border-violet-300/30",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={classNames(
                    "flex h-9 w-9 items-center justify-center rounded-xl",
                    accent.softBg,
                    accent.text,
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                {s.expired > 0 ? (
                  <span className="chip border-rose-500/30 bg-rose-500/10 px-1.5 py-0 text-[9.5px] text-rose-300 tnum">
                    {s.expired} venc.
                  </span>
                ) : null}
              </div>
              <span className="mt-2 text-sm font-extrabold text-white">{s.sector}</span>
              <span className="text-[11px] text-slate-400 tnum">
                {s.people} pessoas · {s.compliance}% em dia
              </span>
              <span className="mt-1 truncate text-[10px] text-slate-500">
                {subs.join(" · ")}
              </span>
              <span className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <span
                  className={classNames("block h-full rounded-full", accent.bar)}
                  style={{ width: `${Math.max(3, s.compliance)}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Filtros secundários */}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <select
          value={subcategoryFilter}
          onChange={(e) => setSubcategoryFilter(e.target.value)}
          className="input-dark sm:w-56"
          aria-label="Filtrar por função"
          disabled={subcategoryOptions.length === 0}
        >
          <option value="all" className="bg-night-850">
            Todas as funções{sector === "all" ? "" : ` de ${sector}`}
          </option>
          {subcategoryOptions.map((s) => (
            <option key={s} value={s} className="bg-night-850">
              {s}
            </option>
          ))}
        </select>
        <select
          value={shift}
          onChange={(e) => setShift(e.target.value)}
          className="input-dark sm:w-44"
          aria-label="Filtrar por turno"
        >
          <option value="all" className="bg-night-850">Todos os turnos</option>
          {SHIFTS.map((s) => (
            <option key={s} value={s} className="bg-night-850">{s}</option>
          ))}
        </select>
        <select
          value={situation}
          onChange={(e) => setSituation(e.target.value as SituationFilter)}
          className="input-dark sm:w-56"
          aria-label="Filtrar por situação"
        >
          {situationOptions.map((o) => (
            <option key={o.key} value={o.key} className="bg-night-850">{o.label}</option>
          ))}
        </select>
        <span className="self-center text-[11px] font-bold text-slate-500 sm:ml-auto">
          Exibindo {filtered.length} de {employees.length}
        </span>
      </div>

      {/* Listas por setor → subclasse */}
      <div className="mt-6 space-y-6">
        {visibleSectors.map((sectorName) => {
          const people = filtered
            .filter((p) => p.employee.department === sectorName)
            .sort((a, b) => a.employee.name.localeCompare(b.employee.name, "pt-BR"));
          const meta = SECTOR_META[sectorName];
          const accent = ACCENT[meta.accent];
          const Icon = SECTOR_ICONS[meta.icon];

          // Agrupa pela subclasse, na ordem declarada no catálogo.
          const declared = subcategoriesFor(sectorName);
          const groups = declared
            .map((sub) => ({
              subcategory: sub,
              people: people.filter((p) => p.employee.subcategory === sub),
            }))
            .filter((g) => g.people.length > 0);
          const others = people.filter(
            (p) => !p.employee.subcategory || !declared.includes(p.employee.subcategory),
          );
          const hasOthers = others.length > 0;
          const isEmpty = groups.length === 0 && !hasOthers;

          if (isEmpty && (query || shift !== "all" || situation !== "all" || subcategoryFilter !== "all"))
            return null;

          return (
            <section key={sectorName} className="surface-card overflow-hidden animate-fade-up">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-200/10 px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-3">
                  <span
                    className={classNames(
                      "flex h-11 w-11 items-center justify-center rounded-2xl ring-1",
                      accent.tile,
                      accent.tileRing,
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-white sm:text-lg">{sectorName}</h2>
                    <p className="text-[11px] text-slate-400">
                      {meta.description} · {people.length} pessoa
                      {people.length === 1 ? "" : "s"} ·{" "}
                      {declared.length} função{declared.length === 1 ? "" : "ões"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-outline !py-2 text-xs"
                  onClick={() => {
                    setEditing(null);
                    setSector(sectorName);
                    setSubcategoryFilter("all");
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                  Adicionar em {sectorName}
                </button>
              </header>

              {isEmpty ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <Users className="h-8 w-8 text-slate-600" />
                  <p className="text-sm font-bold text-slate-300">
                    Nenhum colaborador em {sectorName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Use “Adicionar em {sectorName}” para cadastrar.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-violet-200/[0.07]">
                  {groups.map((group) => (
                    <div key={group.subcategory}>
                      <div className="flex items-center justify-between gap-3 bg-violet-500/[0.06] px-4 py-2 sm:px-5">
                        <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wide text-violet-100">
                          <Briefcase className="h-3.5 w-3.5 text-violet-300/80" />
                          {group.subcategory}
                        </p>
                        <span className="chip border-violet-400/25 bg-violet-500/15 px-2 py-0 text-[10px] text-violet-200 tnum">
                          {group.people.length} pessoa{group.people.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <ul className="divide-y divide-violet-200/[0.07]">
                        {group.people.map(renderPersonRow)}
                      </ul>
                    </div>
                  ))}
                  {hasOthers ? (
                    <div>
                      <div className="flex items-center justify-between gap-3 bg-white/[0.03] px-4 py-2 sm:px-5">
                        <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wide text-slate-300">
                          <Briefcase className="h-3.5 w-3.5 text-slate-500" />
                          Sem função definida
                        </p>
                        <span className="chip border-slate-500/25 bg-slate-500/10 px-2 py-0 text-[10px] text-slate-300 tnum">
                          {others.length} pessoa{others.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <ul className="divide-y divide-violet-200/[0.07]">
                        {others.map(renderPersonRow)}
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}
            </section>
          );
        })}
        {filtered.length === 0 &&
        (query || shift !== "all" || situation !== "all" || subcategoryFilter !== "all") ? (
          <div className="surface-card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <Search className="h-8 w-8 text-slate-600" />
            <p className="text-base font-extrabold text-white">Nenhuma pessoa encontrada</p>
            <button
              type="button"
              className="btn-dark"
              onClick={() => {
                setQuery("");
                setSubcategoryFilter("all");
                setShift("all");
                setSituation("all");
              }}
            >
              <X className="h-4 w-4" />
              Limpar filtros
            </button>
          </div>
        ) : null}
      </div>

      <PersonFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        norms={norms}
        employee={editing}
        currentDates={currentDates}
        leaderSuggestions={leaderSuggestions}
        defaultSector={sector === "all" ? null : sector}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir colaborador?"
        loading={deleting}
        description={
          deleteTarget ? (
            <>
              <strong className="text-white">{deleteTarget.name}</strong> (Mat.{" "}
              {deleteTarget.registration ?? "—"}) será excluído junto com{" "}
              <strong className="text-rose-300">todo o histórico de treinamentos</strong>. Essa
              ação não pode ser desfeita.
            </>
          ) : (
            ""
          )
        }
        onConfirm={handleDelete}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}
