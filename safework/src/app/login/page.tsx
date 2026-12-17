import { asc } from "drizzle-orm";
import { db } from "@/db";
import { appUsers } from "@/db/schema";
import { LoginScreen } from "@/components/auth/LoginScreen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Entrar",
};

export default async function LoginPage() {
  let users = await db.select().from(appUsers).orderBy(asc(appUsers.name));

  // Garante acesso mesmo com banco recém-criado e ainda não semeado.
  if (users.length === 0) {
    await db.insert(appUsers).values({
      name: "ADM SENAI",
      email: "adm.senai@safework.ind.br",
      accessRole: "Administrador",
      department: "SESMT",
      active: true,
    });
    users = await db.select().from(appUsers).orderBy(asc(appUsers.name));
  }

  return <LoginScreen users={users} />;
}
