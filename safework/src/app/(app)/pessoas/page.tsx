import { getEmployees, getNorms, getTrainings } from "@/server/queries";
import { PeopleManager } from "@/components/pessoas/PeopleManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pessoas",
};

export default async function PessoasPage() {
  const [employeeRows, normRows, trainingRows] = await Promise.all([
    getEmployees(),
    getNorms(),
    getTrainings(),
  ]);

  return (
    <PeopleManager employees={employeeRows} norms={normRows} trainings={trainingRows} />
  );
}
