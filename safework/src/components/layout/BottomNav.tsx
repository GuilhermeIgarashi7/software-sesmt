"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  GraduationCap,
  IdCard,
  BarChart3,
  Users,
  type LucideIcon,
} from "lucide-react";
import { classNames } from "@/lib/safety";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
}

const ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Início",
    icon: Home,
    match: (p) => p === "/",
  },
  {
    href: "/treinamentos",
    label: "Treinamentos",
    icon: GraduationCap,
    match: (p) => p.startsWith("/treinamentos"),
  },
  {
    href: "/pessoas",
    label: "Pessoas",
    icon: IdCard,
    match: (p) => p.startsWith("/pessoas") || p.startsWith("/colaboradores"),
  },
  {
    href: "/relatorios",
    label: "Relatórios",
    icon: BarChart3,
    match: (p) => p.startsWith("/relatorios"),
  },
  {
    href: "/usuarios",
    label: "Usuários",
    icon: Users,
    match: (p) => p.startsWith("/usuarios"),
  },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-violet-200/12 bg-night-900/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_-18px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
    >
      <ul className="mx-auto grid max-w-6xl grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex justify-center">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={classNames(
                  "group relative flex w-full max-w-[150px] flex-col items-center gap-1 px-1 py-2.5 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400/50",
                  active ? "text-violet-300" : "text-slate-500 hover:text-violet-200",
                )}
              >
                <span
                  className={classNames(
                    "absolute top-0 h-[3px] w-10 rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400 transition-all duration-300",
                    active ? "opacity-100" : "opacity-0 group-hover:opacity-40",
                  )}
                />
                <span
                  className={classNames(
                    "flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300",
                    active
                      ? "-translate-y-0.5 bg-violet-500/15 shadow-[0_6px_18px_-6px_rgba(139,92,246,0.8)] ring-1 ring-violet-400/25"
                      : "group-hover:bg-white/[0.05]",
                  )}
                >
                  <Icon
                    className={classNames(
                      "h-[19px] w-[19px] transition-transform duration-300",
                      active ? "scale-110" : "group-hover:scale-110",
                    )}
                    strokeWidth={active ? 2.4 : 2}
                  />
                </span>
                <span
                  className={classNames(
                    "text-[10px] font-bold leading-none tracking-wide transition-all duration-200 sm:text-[11px]",
                    active ? "text-violet-200" : "",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
