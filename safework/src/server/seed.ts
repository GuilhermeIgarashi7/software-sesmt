import { db } from "@/db";
import {
  norms,
  employees,
  trainings,
  trainingClasses,
  appUsers,
} from "@/db/schema";
import {
  NORMS_CATALOG,
  EXPIRING_WINDOW_DAYS,
  toDateOnly,
  addMonthsISO,
} from "@/lib/safety";

/* PRNG determinístico para dados de exemplo estáveis */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type SeedEmployee = {
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  norms: string[];
};

const DOMAIN = "safework.ind.br";

const SEED_EMPLOYEES: SeedEmployee[] = [
  {
    name: "Ana Carolina de Souza Lima",
    role: "Técnica de Segurança do Trabalho",
    department: "SESMT",
    email: `ana.lima@${DOMAIN}`,
    phone: "(11) 98765-1001",
    norms: ["NR 05", "NR 10", "NR 11", "NR 12", "NR 17", "NR 20", "NPT 17", "NR 33", "NR 35"],
  },
  {
    name: "Mariana Ferreira Alves",
    role: "Engenheira de Segurança do Trabalho",
    department: "SESMT",
    email: `mariana.alves@${DOMAIN}`,
    phone: "(11) 98765-1002",
    norms: ["NR 05", "NR 10", "NR 11", "NR 12", "NR 17", "NR 20", "NPT 17", "NR 33", "NR 35"],
  },
  {
    name: "Diego Fernandes da Cruz",
    role: "Supervisor de SESMT",
    department: "SESMT",
    email: `diego.cruz@${DOMAIN}`,
    phone: "(11) 98765-1003",
    norms: ["NR 05", "NR 10", "NR 11", "NR 12", "NR 17", "NR 20", "NPT 17", "NR 33", "NR 35"],
  },
  {
    name: "Letícia Nunes Barreto",
    role: "Técnica de Segurança Júnior",
    department: "SESMT",
    email: `leticia.barreto@${DOMAIN}`,
    phone: "(11) 98765-1004",
    norms: ["NR 05", "NR 12", "NR 17", "NPT 17", "NR 33", "NR 35"],
  },
  {
    name: "Vanessa Cristina Moura",
    role: "Enfermeira do Trabalho",
    department: "SESMT",
    email: `vanessa.moura@${DOMAIN}`,
    phone: "(11) 98765-1005",
    norms: ["NR 05", "NR 17", "NPT 17", "NR 33"],
  },
  {
    name: "Felipe Souza Andrade",
    role: "Bombeiro Civil / Brigadista",
    department: "SESMT",
    email: `felipe.andrade@${DOMAIN}`,
    phone: "(11) 98765-1006",
    norms: ["NR 05", "NR 20", "NR 33", "NR 35"],
  },
  {
    name: "Carlos Eduardo Mendes Rocha",
    role: "Eletricista de Manutenção",
    department: "Manutenção",
    email: `carlos.rocha@${DOMAIN}`,
    phone: "(11) 98765-2001",
    norms: ["NR 05", "NR 10", "NR 12", "NR 17", "NR 35"],
  },
  {
    name: "Wellington Dias Barbosa",
    role: "Eletricista de Alta Tensão",
    department: "Manutenção",
    email: `wellington.barbosa@${DOMAIN}`,
    phone: "(11) 98765-2002",
    norms: ["NR 10", "NR 33", "NR 35"],
  },
  {
    name: "Roberto Nascimento Filho",
    role: "Eletricista Industrial",
    department: "Manutenção",
    email: `roberto.filho@${DOMAIN}`,
    phone: "(11) 98765-2003",
    norms: ["NR 10", "NR 12", "NR 17", "NR 35"],
  },
  {
    name: "Rafael de Almeida Torres",
    role: "Mecânico de Manutenção",
    department: "Manutenção",
    email: `rafael.torres@${DOMAIN}`,
    phone: "(11) 98765-2004",
    norms: ["NR 11", "NR 12", "NR 17", "NR 33", "NR 35"],
  },
  {
    name: "Bruno Henrique Cardoso",
    role: "Soldador",
    department: "Manutenção",
    email: `bruno.cardoso@${DOMAIN}`,
    phone: "(11) 98765-2005",
    norms: ["NR 12", "NR 17", "NR 20", "NR 35"],
  },
  {
    name: "Fábio José Santana",
    role: "Trabalhador Autorizado em Espaço Confinado",
    department: "Manutenção",
    email: `fabio.santana@${DOMAIN}`,
    phone: "(11) 98765-2006",
    norms: ["NR 11", "NR 12", "NR 33", "NR 35"],
  },
  {
    name: "Anderson Luiz Correia",
    role: "Vigia de Espaço Confinado",
    department: "Operações",
    email: `anderson.correia@${DOMAIN}`,
    phone: "(11) 98765-3001",
    norms: ["NR 05", "NR 33", "NR 35"],
  },
  {
    name: "João Pedro Gomes da Silva",
    role: "Operador de Empilhadeira",
    department: "Logística",
    email: `joao.silva@${DOMAIN}`,
    phone: "(11) 98765-4001",
    norms: ["NR 05", "NR 11", "NR 12", "NR 17"],
  },
  {
    name: "Marcos Antônio Vieira",
    role: "Operador de Ponte Rolante",
    department: "Logística",
    email: `marcos.vieira@${DOMAIN}`,
    phone: "(11) 98765-4002",
    norms: ["NR 11", "NR 12", "NR 17"],
  },
  {
    name: "Fernanda Oliveira Prado",
    role: "Conferente de Armazém",
    department: "Logística",
    email: `fernanda.prado@${DOMAIN}`,
    phone: "(11) 98765-4003",
    norms: ["NR 05", "NR 11", "NR 17"],
  },
  {
    name: "Juliana Ramos Castro",
    role: "Auxiliar de Logística",
    department: "Logística",
    email: `juliana.castro@${DOMAIN}`,
    phone: "(11) 98765-4004",
    norms: ["NR 11", "NR 17"],
  },
  {
    name: "Gustavo Henrique Reis",
    role: "Almoxarife",
    department: "Logística",
    email: `gustavo.reis@${DOMAIN}`,
    phone: "(11) 98765-4005",
    norms: ["NR 05", "NR 11", "NR 17", "NR 20"],
  },
  {
    name: "Patrícia Gomes de Araújo",
    role: "Operadora de Produção I",
    department: "Produção",
    email: `patricia.araujo@${DOMAIN}`,
    phone: "(11) 98765-5001",
    norms: ["NR 05", "NR 12", "NR 17"],
  },
  {
    name: "Thiago Moreira Pinto",
    role: "Operador de Produção II",
    department: "Produção",
    email: `thiago.pinto@${DOMAIN}`,
    phone: "(11) 98765-5002",
    norms: ["NR 05", "NR 12", "NR 17", "NR 20"],
  },
  {
    name: "Camila Duarte Freitas",
    role: "Líder de Produção",
    department: "Produção",
    email: `camila.freitas@${DOMAIN}`,
    phone: "(11) 98765-5003",
    norms: ["NR 05", "NR 12", "NR 17", "NR 20", "NPT 17"],
  },
  {
    name: "Lucas Gabriel Martins",
    role: "Operador de Caldeira",
    department: "Produção",
    email: `lucas.martins@${DOMAIN}`,
    phone: "(11) 98765-5004",
    norms: ["NR 12", "NR 17", "NR 20"],
  },
  {
    name: "Renata Barbosa Lopes",
    role: "Analista de Recursos Humanos",
    department: "Recursos Humanos",
    email: `renata.lopes@${DOMAIN}`,
    phone: "(11) 98765-6001",
    norms: ["NR 05", "NR 17", "NPT 17"],
  },
  {
    name: "Priscila Mayara Leite",
    role: "Coordenadora de RH",
    department: "Recursos Humanos",
    email: `priscila.leite@${DOMAIN}`,
    phone: "(11) 98765-6002",
    norms: ["NR 05", "NR 17", "NPT 17"],
  },
  {
    name: "Aline dos Santos Rocha",
    role: "Assistente Administrativo",
    department: "Administrativo",
    email: `aline.rocha@${DOMAIN}`,
    phone: "(11) 98765-7001",
    norms: ["NR 05", "NR 17", "NPT 17"],
  },
  {
    name: "Beatriz Helena Fogaça",
    role: "Engenheira de Processos",
    department: "Engenharia",
    email: `beatriz.fogaca@${DOMAIN}`,
    phone: "(11) 98765-8001",
    norms: ["NR 05", "NR 12", "NR 17", "NPT 17"],
  },
];

const INSTRUCTORS = [
  "Mariana Ferreira Alves",
  "Diego Fernandes da Cruz",
  "Ana Carolina de Souza Lima",
  "Instrutor Credenciado — SENAI",
  "Vanessa Cristina Moura",
];

const LOCATIONS = [
  "Centro de Treinamento SENAI — Bloco B",
  "Auditório SIPAT — Matriz",
  "Sala de Treinamento SESMT",
  "Área Operacional — Turno A",
  "Pátio de Máquinas — Unidade 2",
];

/** Órgãos oficiais que emitem os certificados. */
const ISSUERS = ["SENAI", "SESI", "SEST/SENAT", "SENAC"];

/**
 * Padrão de offsets (dias a partir de hoje) que garante, por norma,
 * registros vencidos, a vencer e válidos.
 */
const OFFSET_PATTERN = [
  -214, 182, 13, -9, 421, 21, 96, -47, 263, 5, 332, 58, -16, 523, 17, 148, 2, 705,
];

type DemoClass = {
  normCode: string;
  daysAgo: number;
  instructor: string;
  issuer: string;
  location: string;
  participants: number;
  certificates: "issued" | "pending";
  notes: string;
};

const DEMO_CLASSES: DemoClass[] = [
  {
    normCode: "NR 35",
    daysAgo: 3,
    instructor: "Mariana Ferreira Alves",
    issuer: "SENAI",
    location: "Centro de Treinamento SENAI — Bloco B",
    participants: 8,
    certificates: "issued",
    notes: "Reciclagem anual de trabalho em altura.",
  },
  {
    normCode: "NR 10",
    daysAgo: 20,
    instructor: "Instrutor Credenciado — SENAI",
    issuer: "SENAI",
    location: "Laboratório de Eletricidade — SENAI",
    participants: 4,
    certificates: "pending",
    notes: "Módulo SEP. Certificados ainda não emitidos pelo órgão.",
  },
  {
    normCode: "NR 33",
    daysAgo: 45,
    instructor: "Diego Fernandes da Cruz",
    issuer: "SESI",
    location: "Sala de Treinamento SESMT",
    participants: 5,
    certificates: "issued",
    notes: "Reciclagem de trabalhadores autorizados e vigias.",
  },
  {
    normCode: "NR 12",
    daysAgo: 10,
    instructor: "Ana Carolina de Souza Lima",
    issuer: "SEST/SENAT",
    location: "Pátio de Máquinas — Unidade 2",
    participants: 6,
    certificates: "pending",
    notes: "Operação segura de máquinas e proteções.",
  },
];

function fakeCpf(rand: () => number, index: number): string {
  const base = String(100000000 + Math.floor(rand() * 899999999) + index).slice(0, 9);
  const d1 =
    (Number(base[0]) * 10 +
      Number(base[1]) * 9 +
      Number(base[2]) * 8 +
      Number(base[3]) * 7 +
      Number(base[4]) * 6 +
      Number(base[5]) * 5 +
      Number(base[6]) * 4 +
      Number(base[7]) * 3 +
      Number(base[8]) * 2) %
    11;
  const v1 = d1 < 2 ? 0 : 11 - d1;
  const d2 =
    (Number(base[0]) * 11 +
      Number(base[1]) * 10 +
      Number(base[2]) * 9 +
      Number(base[3]) * 8 +
      Number(base[4]) * 7 +
      Number(base[5]) * 6 +
      Number(base[6]) * 5 +
      Number(base[7]) * 4 +
      Number(base[8]) * 3 +
      v1 * 2) %
    11;
  const v2 = d2 < 2 ? 0 : 11 - d2;
  return `${base.slice(0, 3)}.${base.slice(3, 6)}.${base.slice(6, 9)}-${v1}${v2}`;
}

function issuerCode(issuer: string): string {
  return issuer.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 8);
}

export async function seedDatabase() {
  const rand = mulberry32(20261217);
  const now = new Date();

  // Limpeza respeitando foreign keys
  await db.delete(trainings);
  await db.delete(trainingClasses);
  await db.delete(employees);
  await db.delete(norms);
  await db.delete(appUsers);

  const normRows = await db
    .insert(norms)
    .values(
      NORMS_CATALOG.map((n) => ({
        code: n.code,
        slug: n.slug,
        kind: n.kind,
        number: n.number,
        title: n.title,
        description: n.description,
        icon: n.icon,
        accent: n.accent,
        workloadHours: n.workloadHours,
        validityMonths: n.validityMonths,
        sortOrder: n.sortOrder,
      })),
    )
    .returning();

  const normByCode = new Map(normRows.map((n) => [n.code, n]));

  const employeeRows = await db
    .insert(employees)
    .values(
      SEED_EMPLOYEES.map((e, i) => ({
        name: e.name,
        cpf: fakeCpf(rand, i),
        role: e.role,
        department: e.department,
        email: e.email,
        phone: e.phone,
        active: true,
      })),
    )
    .returning();

  const trainingValues: Array<typeof trainings.$inferInsert> = [];
  const normCounters = new Map<string, number>();
  const certCounters = new Map<string, number>();
  const legacyStatus = new Map<string, "valid" | "expiring" | "expired">();

  function nextCertificate(issuer: string, year: string): string {
    const key = issuerCode(issuer);
    const n = (certCounters.get(key) ?? 0) + 1;
    certCounters.set(key, n);
    return `${key}-${year}-${String(1000 + n).slice(1)}`;
  }

  /* Registros individuais (histórico já consolidado) */
  SEED_EMPLOYEES.forEach((seedEmp, empIndex) => {
    const employee = employeeRows[empIndex];
    seedEmp.norms.forEach((normCode) => {
      const norm = normByCode.get(normCode);
      if (!norm) return;

      // Sequencial do colaborador DENTRO da norma — usado na distribuição de status.
      const seq = (normCounters.get(norm.code) ?? 0) + 1;
      normCounters.set(norm.code, seq);

      const validityDays = norm.validityMonths * 30;
      let offset =
        OFFSET_PATTERN[(seq - 1) % OFFSET_PATTERN.length] +
        Math.floor(rand() * 7) -
        3;

      // Garante coerência: a data de realização não pode cair no futuro.
      if (offset > validityDays - 20) {
        offset = 45 + Math.floor(rand() * Math.max(60, validityDays - 90));
      }

      const expiresDate = new Date(now);
      expiresDate.setDate(expiresDate.getDate() + offset);
      const expiresAt = toDateOnly(expiresDate);
      const trainedAt = addMonthsISO(expiresAt, -norm.validityMonths);
      const trainedYear = trainedAt.slice(0, 4);
      const issuer = ISSUERS[(empIndex + seq) % ISSUERS.length];

      const status =
        offset < 0
          ? "expired"
          : offset <= EXPIRING_WINDOW_DAYS
            ? "expiring"
            : "valid";

      legacyStatus.set(`${norm.code}:${employee.id}`, status);

      trainingValues.push({
        certificateCode: nextCertificate(issuer, trainedYear),
        issuer,
        normId: norm.id,
        employeeId: employee.id,
        classGroup: `T${norm.number}-${trainedYear}-${String((seq % 3) + 1).padStart(2, "0")}`,
        instructor: INSTRUCTORS[(empIndex + seq) % INSTRUCTORS.length],
        workloadHours: norm.workloadHours,
        trainedAt,
        expiresAt,
        location: LOCATIONS[(empIndex + seq * 2) % LOCATIONS.length],
        notes:
          status === "expired"
            ? "Reciclagem obrigatória pendente — convocar colaborador para a próxima turma."
            : status === "expiring"
              ? "Programar reciclagem antes do vencimento do certificado."
              : null,
      });
    });
  });

  await db.insert(trainings).values(trainingValues);

  /* Turmas de exemplo (com lista de presença) */
  const classCounters = new Map<string, number>();
  let classCount = 0;
  let classTrainings = 0;

  for (const demo of DEMO_CLASSES) {
    const norm = normByCode.get(demo.normCode);
    if (!norm) continue;

    const d = new Date(now);
    d.setDate(d.getDate() - demo.daysAgo);
    const trainedAt = toDateOnly(d);
    const expiresAt = addMonthsISO(trainedAt, norm.validityMonths);
    const year = trainedAt.slice(0, 4);
    const seq = (classCounters.get(norm.code) ?? 0) + 1;
    classCounters.set(norm.code, seq);
    const code = `T${norm.number}-${year}-${String(seq).padStart(2, "0")}`;

    const [createdClass] = await db
      .insert(trainingClasses)
      .values({
        code,
        normId: norm.id,
        instructor: demo.instructor,
        issuer: demo.issuer,
        location: demo.location,
        workloadHours: norm.workloadHours,
        trainedAt,
        expiresAt,
        notes: demo.notes,
      })
      .returning();
    classCount += 1;

    const participants = SEED_EMPLOYEES.map((e, i) => ({
      seed: e,
      employee: employeeRows[i],
    }))
      .filter(
        ({ seed, employee }) =>
          seed.norms.includes(demo.normCode) &&
          // Apenas quem já estava em dia entra nas turmas de exemplo,
          // preservando vencidos e "a vencer" visíveis em todas as normas.
          legacyStatus.get(`${demo.normCode}:${employee.id}`) === "valid",
      )
      .sort((a, b) => a.seed.name.localeCompare(b.seed.name, "pt-BR"))
      .slice(0, demo.participants);

    const rows = participants.map(({ employee }) => ({
      certificateCode:
        demo.certificates === "issued"
          ? nextCertificate(demo.issuer, year)
          : null,
      issuer: demo.certificates === "issued" ? demo.issuer : null,
      normId: norm.id,
      employeeId: employee.id,
      classId: createdClass.id,
      classGroup: code,
      instructor: demo.instructor,
      workloadHours: norm.workloadHours,
      trainedAt,
      expiresAt,
      location: demo.location,
      notes:
        demo.certificates === "issued"
          ? null
          : "Certificado oficial pendente de lançamento pelo órgão emissor.",
    }));

    if (rows.length > 0) {
      await db.insert(trainings).values(rows);
      classTrainings += rows.length;
    }
  }

  await db.insert(appUsers).values([
    {
      name: "ADM SENAI",
      email: `adm.senai@${DOMAIN}`,
      accessRole: "Administrador",
      department: "SESMT",
      active: true,
      lastAccessAt: new Date(now.getTime() - 12 * 60 * 1000),
    },
    {
      name: "Diego Fernandes da Cruz",
      email: `diego.cruz@${DOMAIN}`,
      accessRole: "Gestor SESMT",
      department: "SESMT",
      active: true,
      lastAccessAt: new Date(now.getTime() - 2 * 3600 * 1000),
    },
    {
      name: "Mariana Ferreira Alves",
      email: `mariana.alves@${DOMAIN}`,
      accessRole: "Engenheira de Segurança",
      department: "SESMT",
      active: true,
      lastAccessAt: new Date(now.getTime() - 26 * 3600 * 1000),
    },
    {
      name: "Ana Carolina de Souza Lima",
      email: `ana.lima@${DOMAIN}`,
      accessRole: "Técnica de Segurança",
      department: "SESMT",
      active: true,
      lastAccessAt: new Date(now.getTime() - 3 * 86400 * 1000),
    },
    {
      name: "Priscila Mayara Leite",
      email: `priscila.leite@${DOMAIN}`,
      accessRole: "Gestor RH",
      department: "Recursos Humanos",
      active: true,
      lastAccessAt: new Date(now.getTime() - 6 * 86400 * 1000),
    },
    {
      name: "Sistema de Auditoria",
      email: `auditoria@${DOMAIN}`,
      accessRole: "Visualizador",
      department: "Compliance",
      active: false,
      lastAccessAt: new Date(now.getTime() - 40 * 86400 * 1000),
    },
  ]);

  return {
    norms: normRows.length,
    employees: employeeRows.length,
    trainings: trainingValues.length + classTrainings,
    classes: classCount,
    users: 6,
  };
}
