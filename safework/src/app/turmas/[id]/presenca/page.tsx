import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { trainingClasses } from "@/db/schema";
import { PrintButton } from "@/components/classes/ClassActions";
import { formatDateBR } from "@/lib/safety";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lista de presença",
};

/** Folha de presença da turma — pronta para impressão em A4. */
export default async function AttendancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const classId = Number(id);
  if (!Number.isInteger(classId)) notFound();

  const trainingClass = await db.query.trainingClasses.findFirst({
    where: eq(trainingClasses.id, classId),
    with: { norm: true, trainings: { with: { employee: true } } },
  });
  if (!trainingClass) notFound();

  const participants = [...trainingClass.trainings].sort((a, b) =>
    a.employee.name.localeCompare(b.employee.name, "pt-BR"),
  );
  const blankRows = Math.max(0, 12 - participants.length);
  const issuedAt = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const info: Array<{ label: string; value: string; wide?: boolean }> = [
    {
      label: "Norma / Capacitação",
      value: `${trainingClass.norm.code} — ${trainingClass.norm.title}`,
    },
    { label: "Carga horária", value: `${trainingClass.workloadHours} horas` },
    { label: "Data do treinamento", value: formatDateBR(trainingClass.trainedAt) },
    { label: "Horário", value: "Início: ______     Término: ______" },
    {
      label: "Local",
      value: trainingClass.location ?? "________________________________",
    },
    {
      label: "Instrutor(a)",
      value: trainingClass.instructor ?? "________________________________",
    },
    {
      label: "Órgão emissor dos certificados",
      value: trainingClass.issuer ?? "________________________________",
      wide: true,
    },
  ];

  return (
    <div className="min-h-screen py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Link href="/treinamentos?tab=turmas" className="btn-dark">
          <ArrowLeft className="h-4 w-4" />
          Voltar para turmas
        </Link>
        <PrintButton />
      </div>

      <div className="print-sheet mx-auto max-w-[210mm] bg-white px-8 py-10 text-black shadow-2xl sm:px-12">
        <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-4">
          <div>
            <p className="text-2xl font-black tracking-tight">
              Safe<span className="text-violet-700">Work</span>
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-600">
              Gestão de Treinamentos NR/NPT · SESMT
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-black uppercase tracking-wide">
              Lista de Presença
            </p>
            <p className="font-mono text-xs font-bold">
              Turma {trainingClass.code}
            </p>
          </div>
        </header>

        <section className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2.5 text-[12px] sm:grid-cols-2">
          {info.map((item) => (
            <div key={item.label} className={item.wide ? "sm:col-span-2" : undefined}>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                {item.label}
              </span>
              <span className="font-bold">{item.value}</span>
            </div>
          ))}
        </section>

        <table className="mt-6 w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="border-y-2 border-black text-left text-[9.5px] font-black uppercase tracking-wider">
              <th className="w-9 py-2 pr-2">Nº</th>
              <th className="w-20 py-2 pr-2">Matrícula</th>
              <th className="py-2 pr-2">Funcionário</th>
              <th className="w-32 py-2 pr-2">Função</th>
              <th className="w-32 py-2 pr-2">Setor / Turno</th>
              <th className="w-52 py-2">Assinatura</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((participant, index) => (
              <tr key={participant.id} className="border-b border-neutral-300">
                <td className="py-2.5 pr-2 font-mono">
                  {String(index + 1).padStart(2, "0")}
                </td>
                <td className="py-2.5 pr-2 font-mono">
                  {participant.employee.registration ?? "—"}
                </td>
                <td className="py-2.5 pr-2">
                  <span className="font-bold">{participant.employee.name}</span>
                  {participant.employee.leader ? (
                    <span className="block text-[9.5px] text-neutral-500">
                      Liderança: {participant.employee.leader}
                    </span>
                  ) : null}
                </td>
                <td className="py-2.5 pr-2">
                  {participant.employee.subcategory ?? "—"}
                </td>
                <td className="py-2.5 pr-2">
                  {participant.employee.department}
                  {participant.employee.shift ? ` · ${participant.employee.shift}` : ""}
                </td>
                <td className="py-2.5" />
              </tr>
            ))}
            {Array.from({ length: blankRows }).map((_, index) => (
              <tr key={`blank-${index}`} className="border-b border-neutral-300">
                <td className="h-9 py-2.5 pr-2 font-mono text-neutral-400">
                  {String(participants.length + index + 1).padStart(2, "0")}
                </td>
                <td colSpan={5} />
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-4 text-[10.5px] leading-relaxed text-neutral-700">
          Declaro que os colaboradores acima identificados compareceram ao treinamento
          descrito, tendo sido ministrado o conteúdo programático previsto para a{" "}
          {trainingClass.norm.code}. Os certificados são emitidos pelo órgão oficial
          responsável.
        </p>

        <footer className="mt-10 grid grid-cols-1 gap-10 text-[11px] sm:grid-cols-2">
          <div className="border-t border-black pt-2 text-center">
            <p className="font-bold">Instrutor(a) responsável</p>
            <p className="text-neutral-600">{trainingClass.instructor ?? ""}</p>
          </div>
          <div className="border-t border-black pt-2 text-center">
            <p className="font-bold">Responsável SESMT</p>
            <p className="text-neutral-600">SafeWork</p>
          </div>
        </footer>

        <p className="mt-6 text-center text-[9.5px] text-neutral-500">
          Emitido em {issuedAt} · Total de participantes: {participants.length} · Turma{" "}
          {trainingClass.code}
        </p>
      </div>
    </div>
  );
}
