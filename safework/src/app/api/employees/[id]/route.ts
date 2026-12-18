import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employees } from "@/db/schema";
import {
  parseEmployeeInput,
  parseTrainingDates,
  registrationTaken,
  syncEmployeeTrainings,
} from "@/server/employees";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const employeeId = Number(id);
  if (!Number.isInteger(employeeId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const parsed = parseEmployeeInput(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const dates = parseTrainingDates(body?.trainings);
  if ("error" in dates) return NextResponse.json({ error: dates.error }, { status: 400 });

  if (await registrationTaken(parsed.data.registration, employeeId)) {
    return NextResponse.json(
      { error: `A matrícula ${parsed.data.registration} já pertence a outro colaborador.` },
      { status: 409 },
    );
  }

  const [employee] = await db
    .update(employees)
    .set(parsed.data)
    .where(eq(employees.id, employeeId))
    .returning();

  if (!employee) {
    return NextResponse.json({ error: "Colaborador não encontrado." }, { status: 404 });
  }

  await syncEmployeeTrainings(employee.id, dates);
  return NextResponse.json({ employee });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const employeeId = Number(id);
  if (!Number.isInteger(employeeId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const [removed] = await db
    .delete(employees)
    .where(eq(employees.id, employeeId))
    .returning({ id: employees.id });

  if (!removed) {
    return NextResponse.json({ error: "Colaborador não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
