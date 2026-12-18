import {
  getClasses,
  getEmployees,
  getNorms,
  getTrainings,
} from "@/server/queries";
import { TrainingsManager } from "@/components/treinamentos/TrainingsManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Treinamentos",
};

export default async function TreinamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;

  const [normRows, employeeRows, trainingRows, classRows] = await Promise.all([
    getNorms(),
    getEmployees(),
    getTrainings(),
    getClasses(),
  ]);

  return (
    <TrainingsManager
      trainings={trainingRows}
      norms={normRows}
      employees={employeeRows}
      classes={classRows}
      initialTab={
        tab === "turmas" ? "turmas" : tab === "registros" ? "certificados" : "catalogo"
      }
    />
  );
}
