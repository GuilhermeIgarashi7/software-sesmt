import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trainingClasses } from "@/db/schema";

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

  const updates: Partial<typeof trainingClasses.$inferInsert> = {};
  if (typeof body.issuer === "string") updates.issuer = body.issuer.trim() || null;
  if (typeof body.instructor === "string")
    updates.instructor = body.instructor.trim() || null;
  if (typeof body.location === "string") updates.location = body.location.trim() || null;
  if (typeof body.notes === "string") updates.notes = body.notes.trim() || null;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nada para atualizar." }, { status: 400 });
  }

  await db.update(trainingClasses).set(updates).where(eq(trainingClasses.id, classId));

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
