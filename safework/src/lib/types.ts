import type {
  norms,
  employees,
  trainings,
  trainingClasses,
  appUsers,
} from "@/db/schema";

export type NormRow = typeof norms.$inferSelect;
export type EmployeeRow = typeof employees.$inferSelect;
export type TrainingRow = typeof trainings.$inferSelect;
export type TrainingClassRow = typeof trainingClasses.$inferSelect;
export type AppUserRow = typeof appUsers.$inferSelect;

export type TrainingWithRelations = TrainingRow & {
  norm: NormRow;
  employee: EmployeeRow;
  trainingClass: TrainingClassRow | null;
};

export type ClassWithParticipants = TrainingClassRow & {
  norm: NormRow;
  trainings: Array<TrainingRow & { employee: EmployeeRow }>;
};

export interface DashboardData {
  norms: NormRow[];
  employees: EmployeeRow[];
  trainings: TrainingWithRelations[];
}
