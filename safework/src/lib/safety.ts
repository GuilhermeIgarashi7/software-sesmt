/* ------------------------------------------------------------------ */
/*  Domínio SESMT — catálogo de NRs/NPTs, status de treinamentos e    */
/*  utilitários de data/formatação.                                   */
/* ------------------------------------------------------------------ */

export type TrainingStatus = "valid" | "expiring" | "expired";

/** Janela (em dias) em que o treinamento é considerado "próximo de vencer" (2 meses). */
export const EXPIRING_WINDOW_DAYS = 62;

export type NormIconKey =
  | "users-round"
  | "zap"
  | "forklift"
  | "cog"
  | "armchair"
  | "flame"
  | "clipboard-check"
  | "container"
  | "arrow-up";

export type AccentKey =
  | "violet"
  | "amber"
  | "orange"
  | "sky"
  | "emerald"
  | "rose"
  | "fuchsia"
  | "cyan"
  | "indigo";

export interface NormCatalogEntry {
  code: string;
  slug: string;
  kind: "NR" | "NPT";
  number: string;
  title: string;
  description: string;
  icon: NormIconKey;
  accent: AccentKey;
  workloadHours: number;
  validityMonths: number;
  sortOrder: number;
}

/** Catálogo oficial exibido na página inicial (ordem solicitada). */
export const NORMS_CATALOG: NormCatalogEntry[] = [
  {
    code: "NR 05",
    slug: "nr-05",
    kind: "NR",
    number: "05",
    title: "CIPA — Comissão Interna de Prevenção de Acidentes",
    description:
      "Formação e reciclagem de membros da CIPA, atribuições, processo eleitoral e plano de prevenção.",
    icon: "users-round",
    accent: "violet",
    workloadHours: 20,
    validityMonths: 12,
    sortOrder: 1,
  },
  {
    code: "NR 10",
    slug: "nr-10",
    kind: "NR",
    number: "10",
    title: "Segurança em Instalações e Serviços em Eletricidade",
    description:
      "Capacitação inicial e reciclagem bienal para profissionais que intervêm em instalações elétricas (SEP).",
    icon: "zap",
    accent: "amber",
    workloadHours: 40,
    validityMonths: 24,
    sortOrder: 2,
  },
  {
    code: "NR 11",
    slug: "nr-11",
    kind: "NR",
    number: "11",
    title: "Transporte, Movimentação, Armazenagem e Manuseio de Materiais",
    description:
      "Operação segura de empilhadeiras, pontes rolantes, talhas e equipamentos de movimentação de carga.",
    icon: "forklift",
    accent: "orange",
    workloadHours: 16,
    validityMonths: 12,
    sortOrder: 3,
  },
  {
    code: "NR 12",
    slug: "nr-12",
    kind: "NR",
    number: "12",
    title: "Segurança no Trabalho em Máquinas e Equipamentos",
    description:
      "Operação, manutenção e intervenção em máquinas com proteções, parada de emergência e NR-12.",
    icon: "cog",
    accent: "sky",
    workloadHours: 16,
    validityMonths: 12,
    sortOrder: 4,
  },
  {
    code: "NR 17",
    slug: "nr-17",
    kind: "NR",
    number: "17",
    title: "Ergonomia no Trabalho",
    description:
      "Análise ergonômica do trabalho, mobiliário, postura, ritmo e condições ambientais nos postos.",
    icon: "armchair",
    accent: "emerald",
    workloadHours: 8,
    validityMonths: 24,
    sortOrder: 5,
  },
  {
    code: "NR 20",
    slug: "nr-20",
    kind: "NR",
    number: "20",
    title: "Segurança com Inflamáveis e Combustíveis",
    description:
      "Módulos I, II e III para trabalhadores que atuam com líquidos inflamáveis, gases e combustíveis.",
    icon: "flame",
    accent: "rose",
    workloadHours: 20,
    validityMonths: 36,
    sortOrder: 6,
  },
  {
    code: "NPT 17",
    slug: "npt-17",
    kind: "NPT",
    number: "17",
    title: "Procedimento Técnico 17 — Ergonomia Aplicada (AET Interna)",
    description:
      "Norma interna da empresa para levantamento, laudo ergonômico e adaptação de postos de trabalho.",
    icon: "clipboard-check",
    accent: "fuchsia",
    workloadHours: 8,
    validityMonths: 12,
    sortOrder: 7,
  },
  {
    code: "NR 33",
    slug: "nr-33",
    kind: "NR",
    number: "33",
    title: "Segurança e Saúde em Espaços Confinados",
    description:
      "Capacitação de trabalhadores autorizados e vigias: permissão de entrada, atmosfera, resgate e emergência.",
    icon: "container",
    accent: "cyan",
    workloadHours: 16,
    validityMonths: 12,
    sortOrder: 8,
  },
  {
    code: "NR 35",
    slug: "nr-35",
    kind: "NR",
    number: "35",
    title: "Trabalho em Altura",
    description:
      "Trabalho acima de 2 metros com risco de queda: EPIs, linha de vida, cadeira suspensa e resgate.",
    icon: "arrow-up",
    accent: "indigo",
    workloadHours: 8,
    validityMonths: 24,
    sortOrder: 9,
  },
];

/* ----------------------------- Datas ------------------------------ */

export function todayStart(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Diferença em dias inteiros entre a data (yyyy-mm-dd) e hoje. Negativo = passado. */
export function daysUntil(dateOnly: string, now: Date = new Date()): number {
  const target = new Date(`${dateOnly}T00:00:00`);
  const today = todayStart(now);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function addDaysISO(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return toDateOnly(d);
}

export function addMonthsISO(dateOnly: string, months: number): string {
  const d = new Date(`${dateOnly}T00:00:00`);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  // Corrige estouro de mês (ex.: 31/01 + 1 mês)
  if (d.getDate() < day) d.setDate(0);
  return toDateOnly(d);
}

export function toDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateBR(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTimeBR(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ---------------------------- Status ------------------------------ */

export function getTrainingStatus(
  expiresAt: string,
  now: Date = new Date(),
): TrainingStatus {
  const days = daysUntil(expiresAt, now);
  if (days < 0) return "expired";
  if (days <= EXPIRING_WINDOW_DAYS) return "expiring";
  return "valid";
}

export interface StatusMeta {
  label: string;
  short: string;
  text: string;
  bg: string;
  border: string;
  dot: string;
  hex: string;
}

export const STATUS_META: Record<TrainingStatus, StatusMeta> = {
  valid: {
    label: "Dentro do prazo",
    short: "Em dia",
    text: "text-emerald-300",
    bg: "bg-emerald-400/10",
    border: "border-emerald-400/30",
    dot: "bg-emerald-400",
    hex: "#34d399",
  },
  expiring: {
    label: "Próximo de vencer",
    short: "A vencer",
    text: "text-amber-300",
    bg: "bg-amber-400/10",
    border: "border-amber-400/30",
    dot: "bg-amber-400",
    hex: "#fbbf24",
  },
  expired: {
    label: "Treinamento vencido",
    short: "Vencido",
    text: "text-rose-300",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    dot: "bg-rose-500",
    hex: "#fb7185",
  },
};

export function expiryHeadline(expiresAt: string): string {
  const days = daysUntil(expiresAt);
  if (days < 0) return `Vencido há ${Math.abs(days)} d`;
  if (days === 0) return "Vence hoje";
  if (days === 1) return "Vence amanhã";
  if (days <= EXPIRING_WINDOW_DAYS) return `Vence em ${days} dias`;
  return `Válido por mais ${days} dias`;
}

/* ---------------------- Agregações / seleção ---------------------- */

export interface DateBearing {
  expiresAt: string;
}

export interface NormStats {
  total: number;
  valid: number;
  expiring: number;
  expired: number;
  /** % de registros em dia (0–100) */
  compliance: number;
}

export function summarizeTrainings(rows: DateBearing[]): NormStats {
  const stats: NormStats = {
    total: rows.length,
    valid: 0,
    expiring: 0,
    expired: 0,
    compliance: 100,
  };
  for (const r of rows) {
    stats[getTrainingStatus(r.expiresAt)] += 1;
  }
  stats.compliance =
    stats.total === 0
      ? 100
      : Math.round((stats.valid / stats.total) * 100);
  return stats;
}

interface Currentable {
  id: number;
  employeeId: number;
  expiresAt: string;
}

/**
 * Em cada (norma, colaborador), mantém apenas o treinamento mais recente
 * (data de vencimento mais alta) — o certificado vigente.
 */
export function currentTrainings<T extends Currentable>(rows: T[]): T[] {
  const map = new Map<number, T>();
  for (const row of rows) {
    const prev = map.get(row.employeeId);
    if (
      !prev ||
      row.expiresAt > prev.expiresAt ||
      (row.expiresAt === prev.expiresAt && row.id > prev.id)
    ) {
      map.set(row.employeeId, row);
    }
  }
  return [...map.values()];
}

/* --------------------------- Aparência ---------------------------- */

export interface AccentClasses {
  tile: string;
  tileRing: string;
  text: string;
  bar: string;
  softBg: string;
  borderHover: string;
  glow: string;
  hex: string;
}

export const ACCENT: Record<AccentKey, AccentClasses> = {
  violet: {
    tile: "bg-gradient-to-br from-violet-500/30 to-violet-700/20 text-violet-200",
    tileRing: "ring-violet-400/30",
    text: "text-violet-300",
    bar: "bg-gradient-to-r from-violet-500 to-fuchsia-400",
    softBg: "bg-violet-500/10",
    borderHover: "hover:border-violet-400/40",
    glow: "shadow-[0_0_28px_-8px_rgba(139,92,246,0.55)]",
    hex: "#8b5cf6",
  },
  amber: {
    tile: "bg-gradient-to-br from-amber-400/25 to-orange-600/15 text-amber-200",
    tileRing: "ring-amber-300/30",
    text: "text-amber-300",
    bar: "bg-gradient-to-r from-amber-400 to-orange-500",
    softBg: "bg-amber-400/10",
    borderHover: "hover:border-amber-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(251,191,36,0.5)]",
    hex: "#f59e0b",
  },
  orange: {
    tile: "bg-gradient-to-br from-orange-400/25 to-red-600/15 text-orange-200",
    tileRing: "ring-orange-300/30",
    text: "text-orange-300",
    bar: "bg-gradient-to-r from-orange-400 to-rose-500",
    softBg: "bg-orange-400/10",
    borderHover: "hover:border-orange-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(251,146,60,0.5)]",
    hex: "#fb923c",
  },
  sky: {
    tile: "bg-gradient-to-br from-sky-400/25 to-blue-600/15 text-sky-200",
    tileRing: "ring-sky-300/30",
    text: "text-sky-300",
    bar: "bg-gradient-to-r from-sky-400 to-blue-500",
    softBg: "bg-sky-400/10",
    borderHover: "hover:border-sky-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(56,189,248,0.5)]",
    hex: "#38bdf8",
  },
  emerald: {
    tile: "bg-gradient-to-br from-emerald-400/25 to-teal-600/15 text-emerald-200",
    tileRing: "ring-emerald-300/30",
    text: "text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-400 to-teal-500",
    softBg: "bg-emerald-400/10",
    borderHover: "hover:border-emerald-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(52,211,153,0.5)]",
    hex: "#34d399",
  },
  rose: {
    tile: "bg-gradient-to-br from-rose-400/25 to-red-700/15 text-rose-200",
    tileRing: "ring-rose-300/30",
    text: "text-rose-300",
    bar: "bg-gradient-to-r from-rose-400 to-red-500",
    softBg: "bg-rose-400/10",
    borderHover: "hover:border-rose-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(251,113,133,0.5)]",
    hex: "#fb7185",
  },
  fuchsia: {
    tile: "bg-gradient-to-br from-fuchsia-400/25 to-purple-700/15 text-fuchsia-200",
    tileRing: "ring-fuchsia-300/30",
    text: "text-fuchsia-300",
    bar: "bg-gradient-to-r from-fuchsia-400 to-purple-500",
    softBg: "bg-fuchsia-400/10",
    borderHover: "hover:border-fuchsia-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(232,121,249,0.5)]",
    hex: "#e879f9",
  },
  cyan: {
    tile: "bg-gradient-to-br from-cyan-400/25 to-sky-700/15 text-cyan-200",
    tileRing: "ring-cyan-300/30",
    text: "text-cyan-300",
    bar: "bg-gradient-to-r from-cyan-400 to-sky-500",
    softBg: "bg-cyan-400/10",
    borderHover: "hover:border-cyan-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(34,211,238,0.5)]",
    hex: "#22d3ee",
  },
  indigo: {
    tile: "bg-gradient-to-br from-indigo-400/25 to-violet-700/15 text-indigo-200",
    tileRing: "ring-indigo-300/30",
    text: "text-indigo-300",
    bar: "bg-gradient-to-r from-indigo-400 to-violet-500",
    softBg: "bg-indigo-400/10",
    borderHover: "hover:border-indigo-300/40",
    glow: "shadow-[0_0_28px_-8px_rgba(129,140,248,0.5)]",
    hex: "#818cf8",
  },
};

const AVATAR_GRADIENTS = [
  "from-violet-500 to-fuchsia-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-blue-600",
  "from-fuchsia-500 to-purple-600",
  "from-lime-500 to-emerald-600",
];

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function avatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

/* --------------------------- Formatação -------------------------- */

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatCPF(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function formatPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/* ---------------------------- Setores ----------------------------- */

export const SECTORS = [
  "Ensaque",
  "Empacotamento",
  "Moagem",
  "Degerminação",
  "Manutenção",
] as const;

export type Sector = (typeof SECTORS)[number];

export function isSector(value: string): value is Sector {
  return (SECTORS as readonly string[]).includes(value);
}

export const SECTOR_META: Record<
  Sector,
  { icon: "package" | "boxes" | "wheat" | "sprout" | "wrench"; accent: AccentKey; description: string }
> = {
  Ensaque: { icon: "package", accent: "amber", description: "Ensacamento e paletização" },
  Empacotamento: { icon: "boxes", accent: "sky", description: "Linhas de empacotamento" },
  Moagem: { icon: "wheat", accent: "emerald", description: "Moinhos e peneiramento" },
  Degerminação: { icon: "sprout", accent: "fuchsia", description: "Degerminação e secagem" },
  Manutenção: { icon: "wrench", accent: "orange", description: "Mecânica e elétrica" },
};

export const SHIFTS = ["1º Turno", "2º Turno", "3º Turno", "Administrativo"] as const;

/**
 * Subclasses (funções) de cada setor. Usadas no cadastro de colaboradores
 * para detalhar a função dentro do setor.
 */
export const SECTOR_SUBCATEGORIES: Record<Sector, string[]> = {
  Ensaque: ["Ensacador", "Operador de Empilhadeira"],
  Empacotamento: ["Operador", "Auxiliar"],
  Moagem: ["Operador 1", "Operador 2"],
  Degerminação: ["Operador 1", "Operador 2"],
  Manutenção: ["Mecânico 3"],
};

/** Subclasses válidas para um setor (lista vazia se o setor for inválido). */
export function subcategoriesFor(sector: string | null | undefined): string[] {
  if (!sector || !isSector(sector)) return [];
  return SECTOR_SUBCATEGORIES[sector];
}

export function isValidSubcategory(sector: string, subcategory: string): boolean {
  return subcategoriesFor(sector).includes(subcategory);
}

/** Linha resumida de identificação do colaborador. */
export function employeeLine(e: {
  registration?: string | null;
  department: string;
  subcategory?: string | null;
  shift?: string | null;
}): string {
  return [
    e.registration ? `Mat. ${e.registration}` : null,
    e.department,
    e.subcategory ?? null,
    e.shift ?? null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Validade do treinamento = data de realização + meses do treinamento. */
export function computeExpiry(trainedAt: string, validityMonths: number): string {
  return addMonthsISO(trainedAt, validityMonths);
}

/** Órgãos oficiais responsáveis pela emissão dos certificados de treinamento. */
export const OFFICIAL_ISSUERS = [
  "SENAI",
  "SESI",
  "SEST/SENAT",
  "SENAC",
  "SEBRAE",
  "Instituto Nacional de Segurança do Trabalho",
  "Outro órgão oficial",
];

/* ------------------------------ CSV ------------------------------- */

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const escape = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.map(escape).join(";"),
    ...rows.map((r) => r.map(escape).join(";")),
  ];
  const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function classNames(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
