import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  date,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/**
 * Normas regulamentadoras (NRs) e normas de procedimento técnico (NPTs)
 * monitoradas pelo SESMT.
 */
export const norms = pgTable("norms", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  slug: varchar("slug", { length: 40 }).notNull().unique(),
  kind: varchar("kind", { length: 8 }).notNull().default("NR"),
  number: varchar("number", { length: 10 }).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 40 }).notNull().default("shield-check"),
  accent: varchar("accent", { length: 20 }).notNull().default("violet"),
  workloadHours: integer("workload_hours").notNull().default(8),
  validityMonths: integer("validity_months").notNull().default(12),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/** Colaboradores da empresa. */
export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  /** Número da matrícula do funcionário. */
  registration: varchar("registration", { length: 30 }).unique(),
  name: varchar("name", { length: 160 }).notNull(),
  /** Setor: Ensaque, Empacotamento, Moagem, Degerminação ou Manutenção. */
  department: varchar("department", { length: 80 }).notNull(),
  /** Subclasse (função) dentro do setor. Ex.: Ensacador, Operador 1, Mecânico 3. */
  subcategory: varchar("subcategory", { length: 80 }),
  /** Liderança responsável (líder/supervisor imediato). */
  leader: varchar("leader", { length: 160 }),
  shift: varchar("shift", { length: 40 }),
  cpf: varchar("cpf", { length: 14 }),
  role: varchar("role", { length: 120 }),
  email: varchar("email", { length: 160 }),
  phone: varchar("phone", { length: 30 }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Turmas de treinamento: agrupam os colaboradores de uma mesma capacitação
 * e dão origem à lista de presença impressa.
 */
export const trainingClasses = pgTable("training_classes", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  normId: integer("norm_id")
    .notNull()
    .references(() => norms.id, { onDelete: "cascade" }),
  instructor: varchar("instructor", { length: 160 }),
  /** Órgão oficial responsável pela emissão dos certificados. */
  issuer: varchar("issuer", { length: 160 }),
  location: varchar("location", { length: 160 }),
  workloadHours: integer("workload_hours").notNull().default(8),
  trainedAt: date("trained_at").notNull(),
  expiresAt: date("expires_at").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/** Registros de treinamentos/certificados de um colaborador em uma norma. */
export const trainings = pgTable("trainings", {
  id: serial("id").primaryKey(),
  /** Código do certificado oficial (emitido pelo órgão). Nulo enquanto pendente. */
  certificateCode: varchar("certificate_code", { length: 40 }).unique(),
  issuer: varchar("issuer", { length: 160 }),
  normId: integer("norm_id")
    .notNull()
    .references(() => norms.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  classId: integer("class_id").references(() => trainingClasses.id, {
    onDelete: "cascade",
  }),
  classGroup: varchar("class_group", { length: 60 }),
  instructor: varchar("instructor", { length: 160 }),
  workloadHours: integer("workload_hours").notNull().default(8),
  trainedAt: date("trained_at").notNull(),
  expiresAt: date("expires_at").notNull(),
  location: varchar("location", { length: 160 }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/** Usuários com acesso ao sistema (equipe interna). */
export const appUsers = pgTable("app_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  accessRole: varchar("access_role", { length: 60 }).notNull().default("Visualizador"),
  department: varchar("department", { length: 80 }),
  active: boolean("active").notNull().default(true),
  lastAccessAt: timestamp("last_access_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const normsRelations = relations(norms, ({ many }) => ({
  trainings: many(trainings),
  classes: many(trainingClasses),
}));

export const employeesRelations = relations(employees, ({ many }) => ({
  trainings: many(trainings),
}));

export const trainingClassesRelations = relations(
  trainingClasses,
  ({ one, many }) => ({
    norm: one(norms, {
      fields: [trainingClasses.normId],
      references: [norms.id],
    }),
    trainings: many(trainings),
  }),
);

export const trainingsRelations = relations(trainings, ({ one }) => ({
  norm: one(norms, {
    fields: [trainings.normId],
    references: [norms.id],
  }),
  employee: one(employees, {
    fields: [trainings.employeeId],
    references: [employees.id],
  }),
  trainingClass: one(trainingClasses, {
    fields: [trainings.classId],
    references: [trainingClasses.id],
  }),
}));

export const appUsersRelations = relations(appUsers, () => ({}));
