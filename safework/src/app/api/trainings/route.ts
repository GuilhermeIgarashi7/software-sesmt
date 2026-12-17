import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { trainings } from "@/db/schema";
import { TRAINING_WITH } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.query.trainings.findMany({
    with: TRAINING_WITH,
    orderBy: [asc(trainings.expiresAt)],
  });
  return NextResponse.json({ trainings: rows });
}
