import Link from "next/link";
import {
  UsersRound,
  Zap,
  Forklift,
  Cog,
  Armchair,
  Flame,
  ClipboardCheck,
  Container,
  ArrowUpFromLine,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { classNames, type NormIconKey } from "@/lib/safety";

/** Wordmark tipográfico da SafeWork (sem símbolo/ícone de marca). */
export function BrandWordmark({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex flex-col leading-none">
      <span
        className={classNames(
          "font-extrabold tracking-tight text-white",
          size === "lg" ? "text-4xl sm:text-5xl" : "text-2xl sm:text-[27px]",
        )}
      >
        Safe
        <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400 bg-clip-text text-transparent">
          Work
        </span>
      </span>
      <span
        className={classNames(
          "mt-1.5 font-bold uppercase tracking-[0.3em] text-violet-200/65",
          size === "lg"
            ? "text-[10px] sm:text-[11px]"
            : "hidden text-[9.5px] sm:block",
        )}
      >
        Gestão de Treinamentos NR/NPT
      </span>
      <span className="mt-1.5 block h-[3px] w-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-sky-400 opacity-80" />
    </span>
  );
}

export function BrandLogo() {
  return (
    <Link
      href="/"
      className="group flex shrink-0 items-center transition-opacity duration-200 hover:opacity-90"
      aria-label="SafeWork — início"
    >
      <BrandWordmark />
    </Link>
  );
}

const NORM_ICONS: Record<NormIconKey, LucideIcon> = {
  "users-round": UsersRound,
  zap: Zap,
  forklift: Forklift,
  cog: Cog,
  armchair: Armchair,
  flame: Flame,
  "clipboard-check": ClipboardCheck,
  container: Container,
  "arrow-up": ArrowUpFromLine,
};

export function NormIcon({
  icon,
  className,
  strokeWidth = 2,
}: {
  icon: NormIconKey | string;
  className?: string;
  strokeWidth?: number;
}) {
  const Cmp = NORM_ICONS[icon as NormIconKey] ?? ShieldCheck;
  return <Cmp className={className} strokeWidth={strokeWidth} />;
}
