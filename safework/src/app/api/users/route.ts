import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { appUsers } from "@/db/schema";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = [
  "Administrador",
  "Gestor SESMT",
  "Engenheira de Segurança",
  "Técnica de Segurança",
  "Gestor RH",
  "Visualizador",
];

export async function GET() {
  const users = await db.select().from(appUsers).orderBy(asc(appUsers.name));
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const accessRole = String(body?.accessRole ?? "Visualizador").trim();
  const department = body?.department ? String(body.department).trim() : null;

  if (name.length < 3) {
    return NextResponse.json({ error: "Informe o nome completo." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Informe um e-mail corporativo válido." }, { status: 400 });
  }
  if (!ALLOWED_ROLES.includes(accessRole)) {
    return NextResponse.json({ error: "Perfil de acesso inválido." }, { status: 400 });
  }

  const existing = await db.query.appUsers.findFirst({
    where: (u, { eq }) => eq(u.email, email),
  });
  if (existing) {
    return NextResponse.json({ error: "Já existe um usuário com este e-mail." }, { status: 409 });
  }

  const [user] = await db
    .insert(appUsers)
    .values({ name, email, accessRole, department, active: true })
    .returning();

  return NextResponse.json({ user }, { status: 201 });
}

export { ALLOWED_ROLES };
