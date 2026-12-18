"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Plus,
  ClipboardList,
  SearchX,
  Loader2,
  Sparkles,
} from "lucide-react";
import { OverviewCards } from "./OverviewCards";
import { NormCard, type StatusFilter } from "./NormCard";
import { TrainingFormModal, type TrainingPreset } from "@/components/training/TrainingFormModal";
import { ConfirmDialog } from "@/components/ui/Modal";
import { SeedButton } from "@/components/admin/SeedButton";
import { useToast } from "@/components/ui/Toast";
import {
  currentTrainings,
  summarizeTrainings,
  classNames,
} from "@/lib/safety";
import type { DashboardData, TrainingWithRelations } from "@/lib/types";

export function Dashboard({ norms, employees, trainings }: DashboardData) {
  const router = useRouter();
  const { notify } = useToast();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expanded, setExpanded] = useState<Set<number>>(
    () => new Set(norms[0] ? [norms[0].id] : []),
  );
  const [formOpen, setFormOpen] = useState(false);
  const [preset, setPreset] = useState<TrainingPreset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainingWithRelations | null>(null);
  const [deleting, startDelete] = useTransition();

  const searchRef = useRef<HTMLInputElement>(null);

  /* Atalho "/" para focar a busca */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cards = useMemo(
    () =>
      norms.map((norm) => {
        const all = trainings.filter((t) => t.normId === norm.id);
        return { norm, current: currentTrainings(all) };
      }),
    [norms, trainings],
  );

  const allCurrent = useMemo(() => cards.flatMap((c) => c.current), [cards]);
  const globalStats = useMemo(() => summarizeTrainings(allCurrent), [allCurrent]);
  const departmentCount = useMemo(
    () => new Set(employees.map((e) => e.department)).size,
    [employees],
  );

  const q = query.trim().toLowerCase();

  const visibleCards = useMemo(() => {
    return cards
      .map((card) => {
        const normMatches =
          !q ||
          [card.norm.code, card.norm.title, card.norm.description, card.norm.kind]
            .join(" ")
            .toLowerCase()
            .includes(q);
        const matchingRows = q
          ? card.current.filter((t) =>
              [
                t.employee.name,
                t.employee.leader ?? "",
                t.employee.department,
                t.employee.registration ?? "",
                t.certificateCode,
              ]
                .join(" ")
                .toLowerCase()
                .includes(q),
            )
          : card.current;
        return {
          ...card,
          normMatches,
          matchingRows,
          visible: !q || normMatches || matchingRows.length > 0,
        };
      })
      .filter((c) => c.visible);
  }, [cards, q]);

  const matchedPeopleCount = useMemo(() => {
    if (!q) return 0;
    const ids = new Set<number>();
    visibleCards.forEach((c) => {
      if (c.normMatches) c.current.forEach((t) => ids.add(t.employeeId));
      else c.matchingRows.forEach((t) => ids.add(t.employeeId));
    });
    return ids.size;
  }, [visibleCards, q]);

  function toggleCard(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openRegister(nextPreset: TrainingPreset | null) {
    setPreset(nextPreset);
    setFormOpen(true);
  }

  function handleOverviewFilter(filter: StatusFilter) {
    setStatusFilter(filter);
    setExpanded(new Set(norms.map((n) => n.id)));
    requestAnimationFrame(() => {
      document
        .getElementById("nr-list")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    notify({ kind: "success", title: "Código copiado", message: code });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startDelete(async () => {
      try {
        const res = await fetch(`/api/trainings/${target.id}`, { method: "DELETE" });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error ?? "Falha ao excluir o registro.");
        }
        notify({
          kind: "success",
          title: "Registro de treinamento excluído",
          message: `${target.employee.name} · ${target.norm.code}`,
        });
        setDeleteTarget(null);
        router.refresh();
      } catch (err) {
        notify({
          kind: "error",
          title: "Não foi possível excluir",
          message: err instanceof Error ? err.message : undefined,
        });
      }
    });
  }

  /* Estado de banco ainda não semeado */
  if (norms.length === 0) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center py-10 text-center sm:py-20">
        <div className="relative">
          <div className="absolute inset-0 rounded-[2rem] bg-violet-600/30 blur-2xl" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-[2rem] border border-violet-300/25 bg-gradient-to-br from-violet-500/25 to-night-800 shadow-card">
            <ClipboardList className="h-11 w-11 text-violet-200" />
          </div>
        </div>
        <h1 className="mt-7 text-2xl font-black tracking-tight text-white sm:text-4xl">
          Bem-vindo ao{" "}
          <span className="bg-gradient-to-r from-violet-400 to-sky-400 bg-clip-text text-transparent">
            SafeWork
          </span>
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400 sm:text-base">
          O banco de dados está conectado, mas ainda não possui as normas e os
          colaboradores de exemplo. Carregue o cenário inicial para explorar o
          painel de NRs/NPTs.
        </p>
        <SeedButton variant="primary" label="Carregar dados iniciais" className="mt-7 !px-7 !py-3.5 !text-base" confirm={false} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      {/* Busca global */}
      <div className="animate-fade-up">
        <div className="group relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-violet-300/70 transition-colors group-focus-within:text-violet-300 sm:left-5" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar NR, NPT, colaborador, cargo, setor ou código do certificado..."
            aria-label="Buscar normas e colaboradores"
            className="w-full rounded-2xl border border-violet-200/15 bg-night-800/70 py-4 pl-12 pr-20 text-sm text-white shadow-card outline-none backdrop-blur transition-all duration-200 placeholder:text-slate-500 hover:border-violet-200/25 focus:border-violet-400/60 focus:bg-night-800 focus:ring-4 focus:ring-violet-500/15 sm:pl-14 sm:pr-24 sm:text-base"
          />
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2 sm:right-4">
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Limpar busca"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd className="hidden h-7 items-center rounded-md border border-violet-200/20 bg-night-900/80 px-2 font-mono text-[11px] font-bold text-violet-200/70 sm:flex">
                /
              </kbd>
            )}
          </div>
        </div>
      </div>

      {/* Título + ação principal */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3 sm:mt-8">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white sm:text-[28px] sm:leading-tight">
            Visão geral &amp; conformidade das NRs
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Gestão de treinamentos e certificados de segurança do trabalho.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => openRegister(null)}>
          <Plus className="h-4 w-4" strokeWidth={3} />
          Nova turma
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="mt-5">
        <OverviewCards
          employees={employees.filter((e) => e.active).length}
          departments={departmentCount}
          valid={globalStats.valid}
          expiring={globalStats.expiring}
          expired={globalStats.expired}
          compliance={globalStats.compliance}
          onFilter={handleOverviewFilter}
        />
      </div>

      {/* Cabeçalho da listagem */}
      <div id="nr-list" className="mt-9 scroll-mt-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200 ring-1 ring-violet-300/20">
              <Sparkles className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-white sm:text-xl">
                NRs &amp; NPTs monitoradas
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                {norms.length} normas · {allCurrent.length} certificados vigentes
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] font-bold text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Em dia
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> A vencer (62d)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Vencido
            </span>
          </div>
        </div>

        {/* Chips de filtro ativos */}
        {q || statusFilter !== "all" ? (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-violet-200/12 bg-night-800/60 px-3.5 py-2.5 animate-expand-down">
            <span className="text-[11.5px] font-bold text-slate-400">Filtros ativos:</span>
            {q ? (
              <span className="chip border-violet-400/30 bg-violet-500/15 text-violet-200">
                Busca: “{query.trim()}” · {matchedPeopleCount} pessoa(s)
                <button
                  type="button"
                  aria-label="Remover busca"
                  onClick={() => setQuery("")}
                  className="ml-0.5 rounded-full hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null}
            {statusFilter !== "all" ? (
              <span className="chip border-violet-400/30 bg-violet-500/15 text-violet-200">
                Situação: {statusFilter === "valid" ? "Em dia" : statusFilter === "expiring" ? "A vencer" : "Vencidos"}
                <button
                  type="button"
                  aria-label="Remover filtro de situação"
                  onClick={() => setStatusFilter("all")}
                  className="ml-0.5 rounded-full hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
              }}
              className="ml-auto text-[11.5px] font-bold text-violet-300 transition-colors hover:text-violet-100"
            >
              Limpar tudo
            </button>
          </div>
        ) : null}

        {/* Lista de cartões */}
        {visibleCards.length > 0 ? (
          <div className="space-y-4 sm:space-y-5">
            {visibleCards.map((card, index) => (
              <div
                key={card.norm.id}
                className="animate-fade-up"
                style={{ ["--stagger" as string]: `${Math.min(index, 8) * 60}ms` }}
              >
                <NormCard
                  norm={card.norm}
                  rows={card.current}
                  expanded={expanded.has(card.norm.id) || q.length >= 2}
                  statusFilter={statusFilter}
                  query={query}
                  onToggle={() => toggleCard(card.norm.id)}
                  onStatusFilter={setStatusFilter}
                  onRegister={openRegister}
                  onDelete={setDeleteTarget}
                  onCopy={copyCode}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="surface-card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-400/10 text-violet-300/70">
              <SearchX className="h-7 w-7" />
            </span>
            <p className="text-base font-extrabold text-white">Nenhum resultado para “{query}”</p>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Tente buscar pelo código da NR (ex.: NR 35), nome do colaborador,
              cargo ou pelo código do certificado.
            </p>
            <button
              type="button"
              className="btn-dark mt-2"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
              }}
            >
              <X className="h-4 w-4" />
              Limpar busca e filtros
            </button>
          </div>
        )}
      </div>

      {/* Modais globais da dashboard */}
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
        confirmLabel="Excluir definitivamente"
        description={
          deleteTarget ? (
            <>
              O certificado{" "}
              <strong className="font-mono text-violet-200">
                {deleteTarget.certificateCode}
              </strong>{" "}
              de <strong className="text-white">{deleteTarget.employee.name}</strong> (
              {deleteTarget.norm.code}) será removido do histórico. Essa ação não
              pode ser desfeita.
            </>
          ) : (
            ""
          )
        }
        onConfirm={confirmDelete}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />

      {deleting ? (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-[80] -translate-x-1/2">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-night-800/95 px-4 py-2 text-xs font-bold text-violet-100 shadow-card backdrop-blur">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Excluindo...
          </span>
        </div>
      ) : null}
    </div>
  );
}
