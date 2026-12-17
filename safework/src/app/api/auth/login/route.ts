import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appUsers } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { userId?: number } | null;
  const userId = Number(body?.userId);

  if (!Number.isInteger(userId) || userId <= 0) {
    return Response.json({ error: "Usuário inválido." }, { status: 400 });
  }

  const user = await db.query.appUsers.findFirst({
    where: eq(appUsers.id, userId),
  });

  if (!user || !user.active) {
    return Response.json(
      { error: "Usuário não encontrado ou acesso desativado." },
      { status: 401 },
    );
  }

  await db
    .update(appUsers)
    .set({ lastAccessAt: new Date() })
    .where(eq(appUsers.id, user.id));

  const response = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      accessRole: user.accessRole,
    },
  });

  response.cookies.set("sesmt_uid", String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
