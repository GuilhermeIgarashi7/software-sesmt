import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { trainingClasses, trainings } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const classId = Number(id);
  if (!Number.isInteger(classId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  const current = await db.query.trainingClasses.findFirst({
    where: eq(trainingClasses.id, classId),
    with: { trainings: true },
  });
  if (!current) {
    return NextResponse.json({ error: "Turma não encontrada." }, { status: 404 });
  }

  const updates: Partial<typeof trainingClasses.$inferInsert> = {};
  if (typeof body.issuer === "string") updates.issuer = body.issuer.trim() || null;
  if (typeof body.instructor === "string")
    updates.instructor = body.instructor.trim() || null;
  if (typeof body.location === "string") updates.location = body.location.trim() || null;
  if (typeof body.notes === "string") updates.notes = body.notes.trim() || null;

  if (Object.keys(updates).length > 0) {
    await db
      .update(trainingClasses)
      .set(updates)
      .where(eq(trainingClasses.id, classId));
  }

  const issuerValue =
    updates.issuer !== undefined ? updates.issuer : current.issuer;

  /* Lançamento dos certificados oficiais por participante */
  const rawCertificates = Array.isArray(body.certificates) ? body.certificates : [];
  const memberIds = new Set(current.trainings.map((t) => t.id));
  const entries = rawCertificates
    .map((item) => {
      const record = item as { id?: unknown; certificateCode?: unknown };
      return {
        id: Number(record?.id),
        certificateCode: String(record?.certificateCode ?? "")
          .trim()
          .toUpperCase(),
      };
    })
    .filter((entry) => memberIds.has(entry.id));

  const nonEmpty = entries.filter((entry) => entry.certificateCode.length > 0);

  const seen = new Set<string>();
  for (const entry of nonEmpty) {
    if (seen.has(entry.certificateCode)) {
      return NextResponse.json(
        { error: `O código ${entry.certificateCode} está repetido na lista.` },
        { status: 409 },
      );
    }
    seen.add(entry.certificateCode);
  }

  if (nonEmpty.length > 0) {
    const existing = await db
      .select({ id: trainings.id, code: trainings.certificateCode })
      .from(trainings)
      .where(
        inArray(
          trainings.certificateCode,
          nonEmpty.map((entry) => entry.certificateCode),
        ),
      );
    const conflict = existing.find(
      (row) =>
        !entries.some(
          (entry) => entry.id === row.id && entry.certificateCode === row.code,
        ),
    );
    if (conflict) {
      return NextResponse.json(
        { error: `O código ${conflict.code} já pertence a outro certificado.` },
        { status: 409 },
      );
    }
  }

  if (entries.length > 0) {
    await db.transaction(async (tx) => {
      for (const entry of entries) {
        await tx
          .update(trainings)
          .set({
            certificateCode: entry.certificateCode || null,
            issuer: entry.certificateCode ? issuerValue : null,
          })
          .where(eq(trainings.id, entry.id));
      }
    });
  }

  const trainingClass = await db.query.trainingClasses.findFirst({
    where: eq(trainingClasses.id, classId),
    with: { norm: true, trainings: { with: { employee: true } } },
  });

  return NextResponse.json({ trainingClass });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const classId = Number(id);
  if (!Number.isInteger(classId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const [removed] = await db
    .delete(trainingClasses)
    .where(eq(trainingClasses.id, classId))
    .returning({ id: trainingClasses.id });

  if (!removed) {
    return NextResponse.json({ error: "Turma não encontrada." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
