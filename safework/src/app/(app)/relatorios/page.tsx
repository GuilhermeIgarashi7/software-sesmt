import {
  BarChart3,
  GraduationCap,
  Users,
  ShieldCheck,
  Clock3,
  TrendingUp,
  Building2,
  CalendarClock,
} from "lucide-react";
import { getNorms, getTrainings } from "@/server/queries";
import { ReportsToolbar } from "@/components/reports/ReportsToolbar";
import { NormIcon } from "@/components/Brand";
import {
  currentTrainings,
  summarizeTrainings,
  getTrainingStatus,
  formatDateBR,
  expiryHeadline,
  ACCENT,
  classNames,
} from "@/lib/safety";
import type { TrainingWithRelations } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Relatórios",
};

export default async function RelatoriosPage() {
  const [normRows, trainingRows] = await Promise.all([
    getNorms(),
    getTrainings(),
  ]);

  const normStats = normRows.map((norm) => {
    const current = currentTrainings(trainingRows.filter((t) => t.normId === norm.id));
    return { norm, current, stats: summarizeTrainings(current) };
  });

  const allCurrent: TrainingWithRelations[] = normStats.flatMap((n) => n.current);
  const global = summarizeTrainings(allCurrent);
  const totalHours = trainingRows.reduce((sum, t) => sum + t.workloadHours, 0);

  /* Vencimentos por mês (próximos 6 meses) */
  const now = new Date();
  const months: Array<{ key: string; label: string; count: number }> = [];
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", "")
        .replace(/^\w/, (c) => c.toUpperCase()),
      count: 0,
    });
  }
  allCurrent.forEach((t) => {
    const bucket = months.find((m) => m.key === t.expiresAt.slice(0, 7));
    if (bucket) bucket.count += 1;
  });
  const maxMonth = Math.max(1, ...months.map((m) => m.count));

  /* Conformidade por setor */
  const deptMap = new Map<string, { total: number; valid: number; expiring: number; expired: number }>();
  allCurrent.forEach((t) => {
    const entry = deptMap.get(t.employee.department) ?? { total: 0, valid: 0, expiring: 0, expired: 0 };
    entry.total += 1;
    entry[getTrainingStatus(t.expiresAt)] += 1;
    deptMap.set(t.employee.department, entry);
  });
  const departments = [...deptMap.entries()]
    .map(([name, s]) => ({
      name,
      ...s,
      compliance: s.total === 0 ? 100 : Math.round((s.valid / s.total) * 100),
    }))
    .sort((a, b) => a.compliance - b.compliance);

  const upcoming = [...allCurrent]
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
    .slice(0, 8);

  /* Rosca (donut) */
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = [
    { value: global.valid, color: "#34d399" },
    { value: global.expiring, color: "#fbbf24" },
    { value: global.expired, color: "#fb7185" },
  ];
  let donutOffset = 0;

  const kpis = [
    { label: "Certificados vigentes", value: allCurrent.length, icon: ShieldCheck, cls: "bg-violet-500/15 text-violet-200" },
    { label: "Colaboradores no painel", value: new Set(allCurrent.map((t) => t.employeeId)).size, icon: Users, cls: "bg-sky-400/15 text-sky-300" },
    { label: "Conformidade global", value: `${global.compliance}%`, icon: TrendingUp, cls: "bg-emerald-400/15 text-emerald-300" },
    { label: "Horas de treinamento", value: totalHours, icon: Clock3, cls: "bg-fuchsia-400/15 text-fuchsia-300" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white sm:text-3xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200 ring-1 ring-violet-300/20">
              <BarChart3 className="h-5 w-5" />
            </span>
            Relatórios &amp; Indicadores
          </h1>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
            Panorama consolidado da validade dos treinamentos em todas as normas.
          </p>
        </div>
        <ReportsToolbar trainings={trainingRows} />
      </div>

      {/* KPIs */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="surface-card flex items-center gap-3 p-4 animate-fade-up sm:gap-4 sm:p-5"
              style={{ ["--stagger" as string]: `${i * 70}ms` }}
            >
              <span className={classNames("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", kpi.cls)}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-black leading-none text-white tnum sm:text-3xl">{kpi.value}</p>
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 sm:text-[10.5px]">
                  {kpi.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Gráfico por NR + rosca */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="surface-card p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-white sm:text-base">
            <GraduationCap className="h-4.5 w-4.5 text-violet-300" />
            Situação dos colaboradores por norma
          </h2>
          <div className="mt-5 space-y-4">
            {normStats.map(({ norm, stats }) => {
              const accent = ACCENT[norm.accent as keyof typeof ACCENT] ?? ACCENT.violet;
              return (
                <div key={norm.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <p className="flex min-w-0 items-center gap-2 text-[12.5px] font-extrabold text-slate-100">
                      <span className={classNames("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", accent.softBg, accent.text)}>
                        <NormIcon icon={norm.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="shrink-0">{norm.code}</span>
                      <span className="truncate font-medium text-slate-400">{norm.title}</span>
                    </p>
                    <span className={classNames("shrink-0 text-sm font-black tnum", accent.text)}>
                      {stats.compliance}%
                    </span>
                  </div>
                  <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    {stats.total === 0 ? (
                      <div className="h-full w-full bg-white/[0.04]" />
                    ) : (
                      <>
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-700" style={{ width: `${(stats.valid / stats.total) * 100}%` }} title={`${stats.valid} em dia`} />
                        <div className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-[width] duration-700" style={{ width: `${(stats.expiring / stats.total) * 100}%` }} title={`${stats.expiring} a vencer`} />
                        <div className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-[width] duration-700" style={{ width: `${(stats.expired / stats.total) * 100}%` }} title={`${stats.expired} vencidos`} />
                      </>
                    )}
                  </div>
                  <div className="mt-1 flex gap-3 text-[10.5px] font-bold tnum">
                    <span className="text-emerald-300">{stats.valid} em dia</span>
                    <span className="text-amber-300">{stats.expiring} a vencer</span>
                    <span className="text-rose-300">{stats.expired} vencidos</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="surface-card flex flex-col items-center p-5">
          <h2 className="self-start text-sm font-extrabold text-white sm:text-base">Distribuição geral</h2>
          <div className="relative mt-5">
            <svg width="180" height="180" viewBox="0 0 180 180" className="-rotate-90">
              <circle cx="90" cy="90" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="18" />
              {donutSegments.map((seg, i) => {
                const fraction = global.total === 0 ? 0 : seg.value / global.total;
                const dash = fraction * circumference;
                const offset = donutOffset;
                donutOffset += dash;
                return (
                  <circle
                    key={i}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    strokeLinecap="butt"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-offset}
                    className="transition-all duration-700"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white tnum">{global.total}</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">certificados</span>
            </div>
          </div>
          <ul className="mt-5 w-full space-y-2">
            {[
              { label: "Dentro do prazo", value: global.valid, color: "bg-emerald-400", text: "text-emerald-300" },
              { label: "Próximos de vencer", value: global.expiring, color: "bg-amber-400", text: "text-amber-300" },
              { label: "Vencidos", value: global.expired, color: "bg-rose-500", text: "text-rose-300" },
            ].map((row) => (
              <li key={row.label} className="flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-3 py-2">
                <span className={classNames("h-2.5 w-2.5 rounded-full", row.color)} />
                <span className="flex-1 text-xs font-bold text-slate-300">{row.label}</span>
                <span className={classNames("text-sm font-black tnum", row.text)}>{row.value}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Vencimentos mensais + setores */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <section className="surface-card p-5 lg:col-span-3">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-white sm:text-base">
            <CalendarClock className="h-4.5 w-4.5 text-amber-300" />
            Vencimentos nos próximos 6 meses
          </h2>
          <div className="mt-6 flex h-52 items-end justify-around gap-2 sm:gap-4">
            {months.map((m, i) => (
              <div key={m.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-xs font-black text-violet-200 tnum">{m.count}</span>
                <div
                  className="w-full max-w-[52px] rounded-t-xl bg-gradient-to-t from-violet-700/70 via-violet-500/80 to-fuchsia-400/90 transition-[height] duration-700 ease-out hover:from-violet-600 hover:to-fuchsia-300"
                  style={{ height: `${Math.max(m.count === 0 ? 4 : 10, (m.count / maxMonth) * 150)}px`, ["--stagger" as string]: `${i * 60}ms` }}
                  title={`${m.count} vencimento(s) em ${m.label}`}
                />
                <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400 sm:text-[11px]">{m.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-white sm:text-base">
            <Building2 className="h-4.5 w-4.5 text-sky-300" />
            Conformidade por setor
          </h2>
          <ul className="mt-4 space-y-3.5">
            {departments.map((d) => (
              <li key={d.name}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-bold text-slate-200">{d.name}</span>
                  <span className={classNames("shrink-0 font-black tnum", d.compliance >= 80 ? "text-emerald-300" : d.compliance >= 50 ? "text-amber-300" : "text-rose-300")}>
                    {d.compliance}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={classNames(
                      "h-full rounded-full transition-[width] duration-700",
                      d.compliance >= 80 ? "bg-gradient-to-r from-emerald-500 to-teal-400" : d.compliance >= 50 ? "bg-gradient-to-r from-amber-500 to-yellow-400" : "bg-gradient-to-r from-rose-600 to-rose-400",
                    )}
                    style={{ width: `${Math.max(3, d.compliance)}%` }}
                  />
                </div>
                <p className="mt-1 text-[10.5px] font-bold text-slate-500 tnum">
                  {d.total} certificado(s) · {d.expired} vencido(s)
                </p>
              </li>
            ))}
            {departments.length === 0 ? <p className="py-8 text-center text-xs text-slate-500">Sem dados de setores.</p> : null}
          </ul>
        </section>
      </div>

      {/* Próximos vencimentos / atrasos */}
      <section className="surface-card mt-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-violet-200/10 px-5 py-4">
          <h2 className="text-sm font-extrabold text-white sm:text-base">Atenção: vencimentos mais críticos</h2>
          <span className="chip border-rose-500/30 bg-rose-500/10 text-rose-300">{upcoming.length} registros</span>
        </div>
        <ul className="divide-y divide-violet-200/[0.07]">
          {upcoming.map((t) => {
            const status = getTrainingStatus(t.expiresAt);
            const color =
              status === "expired" ? "text-rose-300 bg-rose-500/10" : status === "expiring" ? "text-amber-300 bg-amber-400/10" : "text-emerald-300 bg-emerald-400/10";
            return (
              <li key={t.id} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-violet-400/[0.05]">
                <span className={classNames("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", ACCENT[t.norm.accent as keyof typeof ACCENT]?.softBg ?? "bg-violet-500/10", ACCENT[t.norm.accent as keyof typeof ACCENT]?.text ?? "text-violet-200")}>
                  <NormIcon icon={t.norm.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-extrabold text-white">{t.employee.name}</p>
                  <p className="truncate text-[11px] text-slate-500">{t.norm.code} · {t.certificateCode}</p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-[11px] text-slate-500">Vencimento</p>
                  <p className="text-xs font-bold text-slate-200 tnum">{formatDateBR(t.expiresAt)}</p>
                </div>
                <span className={classNames("shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-black tnum", color)}>
                  {expiryHeadline(t.expiresAt)}
                </span>
              </li>
            );
          })}
          {upcoming.length === 0 ? (
            <li className="px-5 py-12 text-center text-sm text-slate-500">Nenhum treinamento registrado ainda.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
