import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appUsers } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });

  const updates: Partial<typeof appUsers.$inferInsert> = {};
  if (typeof body.name === "string" && body.name.trim().length >= 3)
    updates.name = body.name.trim();
  if (typeof body.accessRole === "string" && body.accessRole.trim())
    updates.accessRole = body.accessRole.trim();
  if (typeof body.department === "string")
    updates.department = body.department.trim() || null;
  if (typeof body.active === "boolean") updates.active = body.active;

  const [user] = await db
    .update(appUsers)
    .set(updates)
    .where(eq(appUsers.id, userId))
    .returning();

  if (!user) return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  return NextResponse.json({ user });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }

  const [removed] = await db
    .delete(appUsers)
    .where(eq(appUsers.id, userId))
    .returning({ id: appUsers.id });

  if (!removed) return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
