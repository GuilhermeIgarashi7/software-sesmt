import { getEmployees, getNorms, getTrainings } from "@/server/queries";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [normRows, employeeRows, trainingRows] = await Promise.all([
    getNorms(),
    getEmployees(),
    getTrainings(),
  ]);

  return (
    <Dashboard
      norms={normRows}
      employees={employeeRows}
      trainings={trainingRows}
    />
  );
}
