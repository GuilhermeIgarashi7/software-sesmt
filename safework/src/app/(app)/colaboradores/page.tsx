import { getEmployees, getTrainings } from "@/server/queries";
import { EmployeesManager } from "@/components/employees/EmployeesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Colaboradores",
};

export default async function ColaboradoresPage() {
  const [employeeRows, trainingRows] = await Promise.all([
    getEmployees(),
    getTrainings(),
  ]);

  return <EmployeesManager employees={employeeRows} trainings={trainingRows} />;
}
