import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { formatCPF, formatPhone } from "@/lib/safety";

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
  if (!body) return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });

  const updates: Partial<typeof employees.$inferInsert> = {};

  if (typeof body.name === "string" && body.name.trim().length >= 3)
    updates.name = body.name.trim();
  if (typeof body.role === "string" && body.role.trim()) updates.role = body.role.trim();
  if (typeof body.department === "string" && body.department.trim())
    updates.department = body.department.trim();
  if (typeof body.email === "string")
    updates.email = body.email.trim() ? body.email.trim().toLowerCase() : null;
  if (typeof body.cpf === "string") updates.cpf = body.cpf ? formatCPF(body.cpf) : null;
  if (typeof body.phone === "string")
    updates.phone = body.phone ? formatPhone(body.phone) : null;
  if (typeof body.active === "boolean") updates.active = body.active;

  const [employee] = await db
    .update(employees)
    .set(updates)
    .where(eq(employees.id, employeeId))
    .returning();

  if (!employee) {
    return NextResponse.json({ error: "Colaborador não encontrado." }, { status: 404 });
  }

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
