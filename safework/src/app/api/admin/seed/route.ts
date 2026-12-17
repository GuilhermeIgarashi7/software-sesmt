import { seedDatabase } from "@/server/seed";

export const dynamic = "force-dynamic";

async function handle() {
  try {
    const result = await seedDatabase();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("[seed] falha ao semear banco de dados:", error);
    return Response.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Erro interno ao semear dados.",
      },
      { status: 500 },
    );
  }
}

export async function POST() {
  return handle();
}

export async function GET() {
  return handle();
}
