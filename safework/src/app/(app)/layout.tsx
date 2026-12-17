import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appUsers } from "@/db/schema";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import type { AppUserRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const FALLBACK_USER: AppUserRow = {
  id: 1,
  name: "ADM SENAI",
  email: "adm.senai@safework.ind.br",
  accessRole: "Administrador",
  department: "SESMT",
  active: true,
  lastAccessAt: new Date(),
  createdAt: new Date(),
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const uid = Number(cookieStore.get("sesmt_uid")?.value);

  let me: AppUserRow = FALLBACK_USER;
  if (Number.isInteger(uid) && uid > 0) {
    const user = await db.query.appUsers.findFirst({
      where: eq(appUsers.id, uid),
    });
    if (user) me = user;
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <Header me={me} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-32">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
