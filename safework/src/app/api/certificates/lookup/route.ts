import { ilike } from "drizzle-orm";
import { db } from "@/db";
import { trainings } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const code = (new URL(request.url).searchParams.get("code") ?? "").trim();

  if (code.length < 3) {
    return Response.json(
      { error: "Informe um código de certificado válido." },
      { status: 400 },
    );
  }

  try {
    const training = await db.query.trainings.findFirst({
      where: ilike(trainings.certificateCode, code),
      with: { norm: true, employee: true },
    });

    if (!training) {
      return Response.json(
        { error: `Nenhum certificado localizado com o código “${code}”.` },
        { status: 404 },
      );
    }

    return Response.json({ training });
  } catch (error) {
    console.error("[certificates/lookup]", error);
    return Response.json({ error: "Falha ao consultar o certificado." }, { status: 500 });
  }
}
