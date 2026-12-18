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
  SHIFTS,
  toDateOnly,
  addMonthsISO,
  type Sector,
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

const DOMAIN = "safework.ind.br";

/** Treinamentos exigidos por setor. */
const SECTOR_NORMS: Record<Sector, string[]> = {
  Ensaque: ["NR 05", "NR 11", "NR 12", "NR 17", "NPT 17"],
  Empacotamento: ["NR 11", "NR 12", "NR 17", "NPT 17"],
  Moagem: ["NR 05", "NR 12", "NR 17", "NR 33", "NR 35"],
  Degerminação: ["NR 12", "NR 20", "NR 33", "NPT 17"],
  Manutenção: ["NR 10", "NR 11", "NR 12", "NR 33", "NR 35"],
};

/** Lideranças de cada setor (uma para os turnos 1/Adm, outra para os turnos 2/3). */
/** Funções (subclasses) usadas em cada setor para os dados de exemplo. */
const SECTOR_SUBS: Record<Sector, string[]> = {
  Ensaque: ["Ensacador", "Operador de Empilhadeira"],
  Empacotamento: ["Operador", "Auxiliar"],
  Moagem: ["Operador 1", "Operador 2"],
  Degerminação: ["Operador 1", "Operador 2"],
  Manutenção: ["Mecânico 3"],
};

const SECTOR_LEADERS: Record<Sector, [string, string]> = {
  Ensaque: ["Roberta Campos", "Sérgio Matos"],
  Empacotamento: ["Paulo Henrique Dias", "Cláudia Ribeiro"],
  Moagem: ["Eduardo Nogueira", "Marcelo Antunes"],
  Degerminação: ["Fernanda Lacerda", "Ricardo Teles"],
  Manutenção: ["Gilberto Souza", "André Vasconcelos"],
};

const SECTOR_PEOPLE: Record<Sector, string[]> = {
  Ensaque: [
    "João Pedro Gomes da Silva",
    "Fernanda Oliveira Prado",
    "Juliana Ramos Castro",
    "Gustavo Henrique Reis",
    "Marcos Antônio Vieira",
    "Aline dos Santos Rocha",
  ],
  Empacotamento: [
    "Patrícia Gomes de Araújo",
    "Thiago Moreira Pinto",
    "Camila Duarte Freitas",
    "Renata Barbosa Lopes",
    "Priscila Mayara Leite",
    "Beatriz Helena Fogaça",
  ],
  Moagem: [
    "Lucas Gabriel Martins",
    "Anderson Luiz Correia",
    "Felipe Souza Andrade",
    "Diego Fernandes da Cruz",
    "Letícia Nunes Barreto",
    "Vanessa Cristina Moura",
  ],
  Degerminação: [
    "Bruno Henrique Cardoso",
    "Fábio José Santana",
    "Rafael de Almeida Torres",
    "Mariana Ferreira Alves",
    "Ana Carolina de Souza Lima",
    "Rodrigo Pereira Nunes",
  ],
  Manutenção: [
    "Carlos Eduardo Mendes Rocha",
    "Wellington Dias Barbosa",
    "Roberto Nascimento Filho",
    "Leandro Batista Costa",
    "Vinícius Almeida Prates",
    "Jéssica Moraes Tavares",
  ],
};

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

/** Offsets de vencimento (dias a partir de hoje) que distribuem as três situações. */
const OFFSET_PATTERN = [
  -214, 182, 13, -9, 421, 41, 96, -47, 263, 5, 332, 58, -16, 523, 17, 148, 2, 705,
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
    participants: 6,
    certificates: "issued",
    notes: "Reciclagem de trabalho em altura.",
  },
  {
    normCode: "NR 10",
    daysAgo: 20,
    instructor: "Instrutor Credenciado — SENAI",
    issuer: "SENAI",
    location: "Laboratório de Eletricidade — SENAI",
    participants: 3,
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

function issuerCode(issuer: string): string {
  return issuer.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 8);
}

export async function seedDatabase() {
  const rand = mulberry32(20261217);
  const now = new Date();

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

  /* Colaboradores por setor */
  const seedPeople: Array<{ sector: Sector; name: string; idx: number }> = [];
  (Object.keys(SECTOR_PEOPLE) as Sector[]).forEach((sector) => {
    SECTOR_PEOPLE[sector].forEach((name, idx) => seedPeople.push({ sector, name, idx }));
  });

  const employeeRows = await db
    .insert(employees)
    .values(
      seedPeople.map((p, i) => {
        const shift = p.idx === 5 ? SHIFTS[3] : SHIFTS[p.idx % 3];
        const leader = SECTOR_LEADERS[p.sector][shift === SHIFTS[0] || shift === SHIFTS[3] ? 0 : 1];
        const subs = SECTOR_SUBS[p.sector];
        const subcategory = subs[p.idx % subs.length];
        return {
          registration: String(10200 + i * 7 + Math.floor(rand() * 5)),
          name: p.name,
          department: p.sector,
          subcategory,
          leader,
          shift,
          active: true,
        };
      }),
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

  /* Histórico individual (validade = data + meses da norma) */
  seedPeople.forEach((person, empIndex) => {
    const employee = employeeRows[empIndex];
    SECTOR_NORMS[person.sector].forEach((normCode, normIdx) => {
      const norm = normByCode.get(normCode);
      if (!norm) return;
      const seq = (normCounters.get(norm.code) ?? 0) + 1;
      normCounters.set(norm.code, seq);

      const validityDays = norm.validityMonths * 30;
      // Desloca o padrão por norma para variar a situação de cada pessoa.
      const patternIdx = (seq - 1 + normIdx * 7) % OFFSET_PATTERN.length;
      let offset = OFFSET_PATTERN[patternIdx] + Math.floor(rand() * 7) - 3;
      if (offset > validityDays - 20) {
        offset = 75 + Math.floor(rand() * Math.max(60, validityDays - 120));
      }

      const expiresDate = new Date(now);
      expiresDate.setDate(expiresDate.getDate() + offset);
      const trainedAt = addMonthsISO(toDateOnly(expiresDate), -norm.validityMonths);
      const expiresAt = addMonthsISO(trainedAt, norm.validityMonths);
      const year = trainedAt.slice(0, 4);
      const issuer = ISSUERS[(empIndex + seq) % ISSUERS.length];
      const status =
        offset < 0 ? "expired" : offset <= EXPIRING_WINDOW_DAYS ? "expiring" : "valid";
      legacyStatus.set(`${norm.code}:${employee.id}`, status);

      trainingValues.push({
        certificateCode: nextCertificate(issuer, year),
        issuer,
        normId: norm.id,
        employeeId: employee.id,
        classGroup: `T${norm.number}-${year}-${String((seq % 3) + 1).padStart(2, "0")}`,
        instructor: INSTRUCTORS[(empIndex + seq) % INSTRUCTORS.length],
        workloadHours: norm.workloadHours,
        trainedAt,
        expiresAt,
        location: LOCATIONS[(empIndex + seq * 2) % LOCATIONS.length],
        notes:
          status === "expired"
            ? "Reciclagem obrigatória pendente — convocar para a próxima turma."
            : status === "expiring"
              ? "Programar reciclagem antes do vencimento."
              : null,
      });
    });
  });

  await db.insert(trainings).values(trainingValues);

  /* Turmas de exemplo com lista de presença */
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
    const code = `T${norm.number}-${year}-01`;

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

    // Somente quem já estava em dia entra nas turmas de exemplo,
    // preservando vencidos e "a vencer" visíveis em todas as normas.
    const participants = employeeRows
      .filter((e) => legacyStatus.get(`${demo.normCode}:${e.id}`) === "valid")
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .slice(0, demo.participants);

    const rows = participants.map((employee) => ({
      certificateCode: demo.certificates === "issued" ? nextCertificate(demo.issuer, year) : null,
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
