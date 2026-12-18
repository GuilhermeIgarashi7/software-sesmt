import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { employees } from "@/db/schema";
import {
  parseEmployeeInput,
  parseTrainingDates,
  registrationTaken,
  syncEmployeeTrainings,
} from "@/server/employees";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select().from(employees).orderBy(asc(employees.name));
  return NextResponse.json({ employees: rows });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const parsed = parseEmployeeInput(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const dates = parseTrainingDates(body?.trainings);
  if ("error" in dates) return NextResponse.json({ error: dates.error }, { status: 400 });

  if (await registrationTaken(parsed.data.registration)) {
    return NextResponse.json(
      { error: `A matrícula ${parsed.data.registration} já está cadastrada.` },
      { status: 409 },
    );
  }

  const [employee] = await db.insert(employees).values(parsed.data).returning();
  await syncEmployeeTrainings(employee.id, dates);

  return NextResponse.json({ employee }, { status: 201 });
}
