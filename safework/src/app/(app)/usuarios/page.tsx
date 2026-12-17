import { asc } from "drizzle-orm";
import { db } from "@/db";
import { appUsers } from "@/db/schema";
import { UsersManager } from "@/components/usuarios/UsersManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Usuários",
};

export default async function UsuariosPage() {
  const users = await db.select().from(appUsers).orderBy(asc(appUsers.name));
  return <UsersManager users={users} />;
}
