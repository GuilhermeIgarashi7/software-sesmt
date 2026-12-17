"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  ShieldCheck,
  AlarmClock,
  AlertOctagon,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { classNames } from "@/lib/safety";
import type { StatusFilter } from "./NormCard";

function CountUp({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const from = 0;
    const duration = 850;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value]);

  return <span className={classNames("tnum", className)}>{display}</span>;
}

interface OverviewCardsProps {
  employees: number;
  departments: number;
  valid: number;
  expiring: number;
  expired: number;
  compliance: number;
  onFilter: (filter: StatusFilter) => void;
}

export function OverviewCards({
  employees,
  departments,
  valid,
  expiring,
  expired,
  compliance,
  onFilter,
}: OverviewCardsProps) {
  const cards: Array<
    | {
        kind: "link";
        href: string;
        key: string;
        label: string;
        value: number;
        sub: string;
        icon: LucideIcon;
        iconCls: string;
        highlight?: boolean;
        valueCls?: string;
      }
    | {
        kind: "button";
        filter: StatusFilter;
        key: string;
        label: string;
        value: number;
        sub: string;
        icon: LucideIcon;
        iconCls: string;
        highlight?: boolean;
        valueCls?: string;
      }
  > = [
    {
      kind: "link",
      href: "/colaboradores",
      key: "employees",
      label: "Colaboradores ativos",
      value: employees,
      sub: `${departments} áreas / setores`,
      icon: Briefcase,
      iconCls: "bg-violet-500/20 text-violet-200 ring-violet-300/25",
      highlight: true,
    },
    {
      kind: "button",
      filter: "valid",
      key: "valid",
      label: "Treinamentos em dia",
      value: valid,
      sub: `${compliance}% de conformidade geral`,
      icon: ShieldCheck,
      iconCls: "bg-emerald-400/15 text-emerald-300 ring-emerald-300/25",
      valueCls: "text-emerald-300",
    },
    {
      kind: "button",
      filter: "expiring",
      key: "expiring",
      label: "Próximos de vencer",
      value: expiring,
      sub: "Vencimento em até 62 dias",
      icon: AlarmClock,
      iconCls: "bg-amber-400/15 text-amber-300 ring-amber-300/25",
      valueCls: "text-amber-300",
    },
    {
      kind: "button",
      filter: "expired",
      key: "expired",
      label: "Treinamentos vencidos",
      value: expired,
      sub: "Regularização imediata",
      icon: AlertOctagon,
      iconCls: "bg-rose-500/15 text-rose-300 ring-rose-400/25",
      valueCls: "text-rose-300",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
      {cards.map((card, i) => {
        const Icon = card.icon;
        const inner = (
          <>
            <span
              className={classNames(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 sm:h-12 sm:w-12",
                card.iconCls,
              )}
            >
              <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:text-[10.5px]">
                {card.label}
              </span>
              <CountUp
                value={card.value}
                className={classNames(
                  "mt-0.5 block text-2xl font-black leading-none text-white sm:text-[34px]",
                  card.valueCls,
                )}
              />
              <span className="mt-1 block truncate text-[10.5px] font-medium text-slate-500 sm:text-[11.5px]">
                {card.sub}
              </span>
            </span>
            {card.kind === "link" ? (
              <ArrowRight className="ml-auto hidden h-4 w-4 shrink-0 text-violet-300/60 transition-transform duration-200 group-hover:translate-x-1 sm:block" />
            ) : null}
          </>
        );

        const cls = classNames(
          "group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 sm:gap-4 sm:p-5 animate-fade-up",
          card.highlight
            ? "border-violet-400/40 bg-gradient-to-br from-violet-500/[0.16] to-night-800/90 shadow-[0_0_0_1px_rgba(167,139,250,0.18),var(--shadow-card)] hover:border-violet-300/60"
            : "border-violet-200/10 bg-gradient-to-b from-night-800/90 to-night-850/90 shadow-card hover:border-violet-300/30",
        );

        return (
          <div key={card.key} className="animate-fade-up" style={{ ["--stagger" as string]: `${i * 70}ms` }}>
            {card.kind === "link" ? (
              <Link href={card.href} className={cls}>
                {inner}
              </Link>
            ) : (
              <button
                type="button"
                className={classNames(cls, "w-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-400/25")}
                onClick={() => onFilter(card.filter)}
              >
                {inner}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
