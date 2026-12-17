import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trainings } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const trainingId = Number(id);
  if (!Number.isInteger(trainingId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });

  const updates: Partial<typeof trainings.$inferInsert> = {};
  if (typeof body.trainedAt === "string") updates.trainedAt = body.trainedAt;
  if (typeof body.expiresAt === "string") updates.expiresAt = body.expiresAt;
  if (typeof body.instructor === "string") updates.instructor = body.instructor || null;
  if (typeof body.classGroup === "string") updates.classGroup = body.classGroup || null;
  if (typeof body.location === "string") updates.location = body.location || null;
  if (typeof body.notes === "string") updates.notes = body.notes || null;
  if (body.workloadHours !== undefined)
    updates.workloadHours = Number(body.workloadHours) || 8;

  const [updated] = await db
    .update(trainings)
    .set(updates)
    .where(eq(trainings.id, trainingId))
    .returning({ id: trainings.id });

  if (!updated) {
    return NextResponse.json({ error: "Treinamento não encontrado." }, { status: 404 });
  }

  const training = await db.query.trainings.findFirst({
    where: (t, { eq }) => eq(t.id, trainingId),
    with: { norm: true, employee: true },
  });

  return NextResponse.json({ training });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const trainingId = Number(id);
  if (!Number.isInteger(trainingId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const [removed] = await db
    .delete(trainings)
    .where(eq(trainings.id, trainingId))
    .returning({ id: trainings.id });

  if (!removed) {
    return NextResponse.json({ error: "Treinamento não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
