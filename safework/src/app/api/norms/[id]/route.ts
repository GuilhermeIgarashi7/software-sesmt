import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { norms } from "@/db/schema";
import { recomputeNormExpiry } from "@/server/employees";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Atualiza validade (meses) e carga horária de um treinamento e recalcula vencimentos. */
export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const normId = Number(id);
  if (!Number.isInteger(normId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const validityMonths = Number(body?.validityMonths);
  const workloadHours = body?.workloadHours !== undefined ? Number(body.workloadHours) : undefined;

  if (!Number.isInteger(validityMonths) || validityMonths < 1 || validityMonths > 120) {
    return NextResponse.json(
      { error: "A validade deve ser um número inteiro de 1 a 120 meses." },
      { status: 400 },
    );
  }
  if (
    workloadHours !== undefined &&
    (!Number.isInteger(workloadHours) || workloadHours < 1 || workloadHours > 400)
  ) {
    return NextResponse.json({ error: "Carga horária inválida (1 a 400 h)." }, { status: 400 });
  }

  const [norm] = await db
    .update(norms)
    .set({ validityMonths, ...(workloadHours !== undefined ? { workloadHours } : {}) })
    .where(eq(norms.id, normId))
    .returning();

  if (!norm) return NextResponse.json({ error: "Treinamento não encontrado." }, { status: 404 });

  await recomputeNormExpiry(norm.id, norm.validityMonths);
  return NextResponse.json({ norm });
}
