import { asc } from "drizzle-orm";
import { db } from "@/db";
import { norms, employees } from "@/db/schema";

/** Relações padrão carregadas junto de cada treinamento. */
export const TRAINING_WITH = {
  norm: true,
  employee: true,
  trainingClass: true,
} as const;

export async function getNorms() {
  return db.select().from(norms).orderBy(asc(norms.sortOrder));
}

export async function getEmployees() {
  return db.select().from(employees).orderBy(asc(employees.name));
}

export async function getTrainings() {
  return db.query.trainings.findMany({
    with: TRAINING_WITH,
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });
}

export async function getClasses() {
  return db.query.trainingClasses.findMany({
    with: { norm: true, trainings: { with: { employee: true } } },
    orderBy: (c, { desc }) => [desc(c.trainedAt), desc(c.id)],
  });
}
