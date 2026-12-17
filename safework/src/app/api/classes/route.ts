import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { trainingClasses, trainings, employees } from "@/db/schema";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v.length > 0 ? v : null;
}

/**
 * Cria uma turma de treinamento com vários colaboradores.
 * Os certificados ficam pendentes (null) até serem emitidos pelo órgão oficial.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const normId = Number(body?.normId);
  const rawIds = Array.isArray(body?.employeeIds) ? body.employeeIds : [];
  const employeeIds = [
    ...new Set(
      rawIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  const trainedAt = String(body?.trainedAt ?? "");
  const expiresAt = String(body?.expiresAt ?? "");

  if (!Number.isInteger(normId)) {
    return NextResponse.json({ error: "Selecione a norma da turma." }, { status: 400 });
  }
  if (employeeIds.length === 0) {
    return NextResponse.json(
      { error: "Selecione ao menos um colaborador para a turma." },
      { status: 400 },
    );
  }
  if (employeeIds.length > 300) {
    return NextResponse.json(
      { error: "Limite de 300 participantes por turma." },
      { status: 400 },
    );
  }
  if (!DATE_RE.test(trainedAt) || !DATE_RE.test(expiresAt)) {
    return NextResponse.json(
      { error: "Datas inválidas. Use o formato AAAA-MM-DD." },
      { status: 400 },
    );
  }
  if (expiresAt <= trainedAt) {
    return NextResponse.json(
      { error: "A data de vencimento deve ser posterior à data de realização." },
      { status: 400 },
    );
  }

  const norm = await db.query.norms.findFirst({
    where: (n, { eq: eqFn }) => eqFn(n.id, normId),
  });
  if (!norm) {
    return NextResponse.json({ error: "Norma não encontrada." }, { status: 404 });
  }

  const found = await db
    .select({ id: employees.id })
    .from(employees)
    .where(inArray(employees.id, employeeIds));
  if (found.length !== employeeIds.length) {
    return NextResponse.json(
      { error: "Alguns colaboradores selecionados não foram encontrados." },
      { status: 400 },
    );
  }

  const year = trainedAt.slice(0, 4);
  let code = typeof body?.code === "string" && body.code.trim()
    ? body.code.trim().toUpperCase()
    : "";

  if (!code) {
    const existing = await db.$count(
      trainingClasses,
      eq(trainingClasses.normId, normId),
    );
    for (let attempt = 1; attempt <= 60; attempt += 1) {
      const candidate = `T${norm.number}-${year}-${String(existing + attempt).padStart(2, "0")}`;
      const clash = await db.query.trainingClasses.findFirst({
        where: (c, { eq: eqFn }) => eqFn(c.code, candidate),
      });
      if (!clash) {
        code = candidate;
        break;
      }
    }
  }
  if (!code) code = `T${norm.number}-${year}-${Date.now().toString().slice(-4)}`;

  const workloadHours = Math.max(
    1,
    Math.min(400, Number(body?.workloadHours) || norm.workloadHours),
  );
  const instructor = clean(body?.instructor);
  const issuer = clean(body?.issuer);
  const location = clean(body?.location);
  const notes = clean(body?.notes);

  try {
    const created = await db.transaction(async (tx) => {
      const [trainingClass] = await tx
        .insert(trainingClasses)
        .values({
          code,
          normId,
          instructor,
          issuer,
          location,
          workloadHours,
          trainedAt,
          expiresAt,
          notes,
        })
        .returning();

      await tx.insert(trainings).values(
        employeeIds.map((employeeId) => ({
          certificateCode: null,
          issuer: null,
          normId,
          employeeId,
          classId: trainingClass.id,
          classGroup: code,
          instructor,
          workloadHours,
          trainedAt,
          expiresAt,
          location,
          notes,
        })),
      );

      return trainingClass;
    });

    const trainingClass = await db.query.trainingClasses.findFirst({
      where: (c, { eq: eqFn }) => eqFn(c.id, created.id),
      with: { norm: true, trainings: { with: { employee: true } } },
    });

    return NextResponse.json({ trainingClass }, { status: 201 });
  } catch (error) {
    console.error("[classes:POST]", error);
    return NextResponse.json(
      { error: "Não foi possível criar a turma. Verifique se o código já existe." },
      { status: 409 },
    );
  }
}
