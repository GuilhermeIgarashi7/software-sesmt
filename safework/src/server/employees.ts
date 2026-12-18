import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { employees, norms, trainings, trainingClasses } from "@/db/schema";
import {
  computeExpiry,
  isSector,
  isValidSubcategory,
  SHIFTS,
  subcategoriesFor,
} from "@/lib/safety";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface EmployeeInput {
  registration: string;
  name: string;
  department: string;
  subcategory: string;
  leader: string | null;
  shift: string | null;
  active: boolean;
}

export interface TrainingDateInput {
  normId: number;
  /** Data da última realização (AAAA-MM-DD) ou vazio para remover. */
  trainedAt: string;
}

export function parseEmployeeInput(
  body: Record<string, unknown> | null,
): { data: EmployeeInput } | { error: string } {
  const registration = String(body?.registration ?? "").trim().toUpperCase();
  const name = String(body?.name ?? "").trim();
  const department = String(body?.department ?? "").trim();
  const leader = String(body?.leader ?? "").trim();
  const shift = String(body?.shift ?? "").trim();
  const subcategory = String(body?.subcategory ?? "").trim();

  if (!registration) return { error: "Informe o número da matrícula." };
  if (registration.length > 30) return { error: "Matrícula muito longa (máx. 30 caracteres)." };
  if (name.length < 3) return { error: "Informe o nome completo do funcionário." };
  if (!isSector(department)) {
    return { error: "Selecione um setor válido (Ensaque, Empacotamento, Moagem, Degerminação ou Manutenção)." };
  }
  if (!leader) return { error: "Informe a liderança responsável." };
  if (!(SHIFTS as readonly string[]).includes(shift)) return { error: "Selecione o turno." };
  if (!subcategory) return { error: "Selecione a função (subclasse) do colaborador." };
  if (!isValidSubcategory(department, subcategory)) {
    return {
      error: `A função “${subcategory}” não pertence ao setor ${department}. Opções: ${subcategoriesFor(department).join(", ")}.`,
    };
  }

  return {
    data: {
      registration,
      name,
      department,
      subcategory,
      leader,
      shift,
      active: body?.active === false ? false : true,
    },
  };
}

export function parseTrainingDates(value: unknown): TrainingDateInput[] | { error: string } {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return { error: "Lista de treinamentos inválida." };
  const items: TrainingDateInput[] = [];
  for (const raw of value) {
    const record = raw as { normId?: unknown; trainedAt?: unknown };
    const normId = Number(record?.normId);
    const trainedAt = String(record?.trainedAt ?? "").trim();
    if (!Number.isInteger(normId)) continue;
    if (trainedAt && !DATE_RE.test(trainedAt)) {
      return { error: "Data de treinamento inválida. Use o formato AAAA-MM-DD." };
    }
    items.push({ normId, trainedAt });
  }
  return items;
}

/**
 * Aplica as datas de último treinamento de um colaborador.
 * A validade é sempre calculada: data do treinamento + meses da norma.
 * - Data nova e diferente da última registrada → cria/atualiza o registro.
 * - Data vazia → remove registros avulsos (não vinculados a turmas).
 */
export async function syncEmployeeTrainings(
  employeeId: number,
  items: TrainingDateInput[],
) {
  if (items.length === 0) return;
  const normRows = await db.select().from(norms);
  const normById = new Map(normRows.map((n) => [n.id, n]));

  for (const item of items) {
    const norm = normById.get(item.normId);
    if (!norm) continue;

    const [latest] = await db
      .select()
      .from(trainings)
      .where(and(eq(trainings.employeeId, employeeId), eq(trainings.normId, norm.id)))
      .orderBy(desc(trainings.trainedAt), desc(trainings.id))
      .limit(1);

    if (!item.trainedAt) {
      await db
        .delete(trainings)
        .where(
          and(
            eq(trainings.employeeId, employeeId),
            eq(trainings.normId, norm.id),
            isNull(trainings.classId),
          ),
        );
      continue;
    }

    if (latest && latest.trainedAt === item.trainedAt) continue;

    const expiresAt = computeExpiry(item.trainedAt, norm.validityMonths);

    // Registro avulso sem certificado lançado: apenas corrige a data.
    if (latest && latest.classId === null && !latest.certificateCode) {
      await db
        .update(trainings)
        .set({ trainedAt: item.trainedAt, expiresAt })
        .where(eq(trainings.id, latest.id));
      continue;
    }

    await db.insert(trainings).values({
      normId: norm.id,
      employeeId,
      trainedAt: item.trainedAt,
      expiresAt,
      workloadHours: norm.workloadHours,
      notes: "Data registrada no cadastro do colaborador.",
    });
  }
}

/** Recalcula a validade de todos os registros de uma norma (após mudar os meses). */
export async function recomputeNormExpiry(normId: number, validityMonths: number) {
  const interval = sql.raw(`'${Math.trunc(validityMonths)} months'`);
  await db
    .update(trainings)
    .set({ expiresAt: sql`(${trainings.trainedAt} + interval ${interval})::date` })
    .where(eq(trainings.normId, normId));
  await db
    .update(trainingClasses)
    .set({ expiresAt: sql`(${trainingClasses.trainedAt} + interval ${interval})::date` })
    .where(eq(trainingClasses.normId, normId));
}

export async function registrationTaken(registration: string, exceptId?: number) {
  const found = await db.query.employees.findFirst({
    where: eq(employees.registration, registration),
  });
  return Boolean(found && found.id !== exceptId);
}
