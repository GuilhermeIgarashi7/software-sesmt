"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  Loader2,
  Mail,
  ShieldCheck,
  Trash2,
  Database,
  Check,
} from "lucide-react";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { SeedButton } from "@/components/admin/SeedButton";
import { useToast } from "@/components/ui/Toast";
import {
  avatarGradient,
  initials,
  classNames,
  formatDateTimeBR,
} from "@/lib/safety";
import type { AppUserRow } from "@/lib/types";

const ROLES = [
  "Administrador",
  "Gestor SESMT",
  "Engenheira de Segurança",
  "Técnica de Segurança",
  "Gestor RH",
  "Visualizador",
];

interface InviteForm {
  name: string;
  email: string;
  accessRole: string;
  department: string;
}

const EMPTY_INVITE: InviteForm = {
  name: "",
  email: "",
  accessRole: "Técnica de Segurança",
  department: "SESMT",
};

export function UsersManager({ users }: { users: AppUserRow[] }) {
  const router = useRouter();
  const { notify } = useToast();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState<InviteForm>(EMPTY_INVITE);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AppUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);

  async function handleInvite(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (form.name.trim().length < 3) return setFormError("Informe o nome completo.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setFormError("Informe um e-mail válido.");

    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Falha ao convidar usuário.");
      notify({ kind: "success", title: "Usuário convidado", message: data.user.email });
      setInviteOpen(false);
      setForm(EMPTY_INVITE);
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function patchUser(user: AppUserRow, patch: Partial<AppUserRow>) {
    setPendingId(user.id);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Falha ao atualizar.");
      notify({ kind: "success", title: "Permissões atualizadas", message: `${user.name} → ${data.user.accessRole}${patch.active !== undefined ? (data.user.active ? " (ativo)" : " (desativado)") : ""}` });
      router.refresh();
    } catch (err) {
      notify({ kind: "error", title: "Não foi possível atualizar", message: err instanceof Error ? err.message : undefined });
    } finally {
      setPendingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      notify({ kind: "success", title: "Usuário removido", message: deleteTarget.name });
      setDeleteTarget(null);
      router.refresh();
    } catch {
      notify({ kind: "error", title: "Falha ao remover usuário" });
    } finally {
      setDeleting(false);
    }
  }

  const activeCount = users.filter((u) => u.active).length;

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white sm:text-3xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200 ring-1 ring-violet-300/20">
              <Users className="h-5 w-5" />
            </span>
            Usuários &amp; Permissões
          </h1>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
            {activeCount} usuários ativos de {users.length} cadastrados no painel.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setInviteOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Convidar usuário
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {users.map((user, i) => (
          <article
            key={user.id}
            className={classNames(
              "surface-card flex flex-col p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300/25 animate-fade-up",
              !user.active && "opacity-70",
            )}
            style={{ ["--stagger" as string]: `${i * 60}ms` }}
          >
            <div className="flex items-start gap-3.5">
              <span className={classNames("relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-black text-white ring-1 ring-white/15", avatarGradient(user.name))}>
                {initials(user.name)}
                <span
                  className={classNames(
                    "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[3px] border-night-850",
                    user.active ? "bg-emerald-400" : "bg-slate-500",
                  )}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-extrabold text-white">{user.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-slate-400">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-violet-300/60" />
                  {user.email}
                </p>
                {user.department ? (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-white/[0.05] px-2 py-0.5 text-[10.5px] font-bold text-violet-200/90">
                    <ShieldCheck className="h-3 w-3" />
                    {user.department}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                className="icon-btn !h-8 !w-8 hover:!border-rose-400/30 hover:!bg-rose-500/15 hover:!text-rose-300"
                title="Remover usuário"
                onClick={() => setDeleteTarget(user)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <label htmlFor={`role-${user.id}`} className="label-dark !mb-1">
                Perfil de acesso
              </label>
              <div className="relative">
                <select
                  id={`role-${user.id}`}
                  value={user.accessRole}
                  disabled={pendingId === user.id}
                  onChange={(e) => patchUser(user, { accessRole: e.target.value })}
                  className="input-dark appearance-none !pr-9"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role} className="bg-night-850">
                      {role}
                    </option>
                  ))}
                </select>
                {pendingId === user.id ? (
                  <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-violet-300" />
                ) : (
                  <Check className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/60" />
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-violet-200/10 pt-3.5">
              <p className="text-[10.5px] leading-tight text-slate-500">
                Último acesso
                <span className="block font-bold text-slate-400">
                  {user.lastAccessAt ? formatDateTimeBR(user.lastAccessAt) : "Nunca acessou"}
                </span>
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={user.active}
                onClick={() => patchUser(user, { active: !user.active })}
                disabled={pendingId === user.id}
                className={classNames(
                  "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50",
                  user.active ? "bg-emerald-500" : "bg-slate-600",
                )}
                title={user.active ? "Desativar acesso" : "Ativar acesso"}
              >
                <span
                  className={classNames(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200",
                    user.active ? "left-[22px]" : "left-0.5",
                  )}
                />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Zona de dados / demo */}
      <section className="surface-card mt-8 flex flex-col items-start gap-4 border-violet-300/20 bg-gradient-to-r from-violet-500/[0.1] to-transparent p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-200 ring-1 ring-violet-300/25">
          <Database className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-extrabold text-white sm:text-base">Dados de demonstração</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
            O sistema já acompanha um cenário completo com as 9 normas, 30 colaboradores (5 setores) e
            treinamentos distribuídos entre válidos, próximos do vencimento e vencidos.
            Você pode restaurar esse estado inicial a qualquer momento.
          </p>
        </div>
        <SeedButton variant="primary" />
      </section>

      {/* Modal de convite */}
      <Modal
        open={inviteOpen}
        onClose={() => (saving ? undefined : setInviteOpen(false))}
        title="Convidar usuário"
        subtitle="O acesso é liberado imediatamente com o perfil selecionado."
        icon={<UserPlus className="h-5 w-5" />}
        footer={
          <>
            <button type="button" className="btn-dark" onClick={() => setInviteOpen(false)} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" form="invite-form" className="btn-primary min-w-[160px]" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              Enviar convite
            </button>
          </>
        }
      >
        <form id="invite-form" onSubmit={handleInvite} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="inv-name" className="label-dark">Nome completo *</label>
            <input id="inv-name" className="input-dark" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: João da Silva" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="inv-email" className="label-dark">E-mail corporativo *</label>
            <input id="inv-email" type="email" className="input-dark" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="joao.silva@safework.ind.br" />
          </div>
          <div>
            <label htmlFor="inv-role" className="label-dark">Perfil de acesso</label>
            <select id="inv-role" className="input-dark" value={form.accessRole} onChange={(e) => setForm({ ...form, accessRole: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r} className="bg-night-850">{r}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="inv-dept" className="label-dark">Departamento</label>
            <input id="inv-dept" className="input-dark" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="SESMT" />
          </div>
          {formError ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 sm:col-span-2 animate-expand-down">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Remover usuário?"
        loading={deleting}
        confirmLabel="Remover usuário"
        description={
          deleteTarget ? (
            <>
              O acesso de <strong className="text-white">{deleteTarget.name}</strong> ({deleteTarget.email}) será
              removido permanentemente.
            </>
          ) : ""
        }
        onConfirm={handleDelete}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}
