import { NextResponse } from "next/server";
import { asc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { formatCPF, formatPhone } from "@/lib/safety";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim();

  const rows = q
    ? await db
        .select()
        .from(employees)
        .where(
          or(
            ilike(employees.name, `%${q}%`),
            ilike(employees.role, `%${q}%`),
            ilike(employees.department, `%${q}%`),
            ilike(employees.email, `%${q}%`),
            ilike(employees.cpf, `%${q}%`),
          ),
        )
        .orderBy(asc(employees.name))
    : await db.select().from(employees).orderBy(asc(employees.name));

  return NextResponse.json({ employees: rows });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const name = String(body?.name ?? "").trim();
  const role = String(body?.role ?? "").trim();
  const department = String(body?.department ?? "").trim();

  if (name.length < 3) {
    return NextResponse.json({ error: "Informe o nome completo do colaborador." }, { status: 400 });
  }
  if (!role || !department) {
    return NextResponse.json({ error: "Cargo e setor são obrigatórios." }, { status: 400 });
  }

  const email = body?.email ? String(body.email).trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
  }

  const [employee] = await db
    .insert(employees)
    .values({
      name,
      role,
      department,
      email,
      cpf: body?.cpf ? formatCPF(String(body.cpf)) : null,
      phone: body?.phone ? formatPhone(String(body.phone)) : null,
      active: body?.active === false ? false : true,
    })
    .returning();

  return NextResponse.json({ employee }, { status: 201 });
}
