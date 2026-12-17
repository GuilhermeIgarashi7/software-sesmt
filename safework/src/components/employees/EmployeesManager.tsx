"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Mail,
  Phone,
  Users,
  UserCheck,
  Building2,
  AlertOctagon,
  IdCard,
  X,
} from "lucide-react";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { NormIcon } from "@/components/Brand";
import {
  avatarGradient,
  initials,
  formatCPF,
  formatPhone,
  classNames,
  getTrainingStatus,
  STATUS_META,
} from "@/lib/safety";
import type { EmployeeRow, TrainingWithRelations } from "@/lib/types";

interface EmployeeFormState {
  name: string;
  cpf: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  active: boolean;
}

const EMPTY_FORM: EmployeeFormState = {
  name: "",
  cpf: "",
  role: "",
  department: "",
  email: "",
  phone: "",
  active: true,
};

export function EmployeesManager({
  employees,
  trainings,
}: {
  employees: EmployeeRow[];
  trainings: TrainingWithRelations[];
}) {
  const router = useRouter();
  const { notify } = useToast();

  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeRow | null>(null);
  const [form, setForm] = useState<EmployeeFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EmployeeRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const departments = useMemo(
    () => [...new Set(employees.map((e) => e.department))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [employees],
  );

  /** Certificado vigente por norma de cada colaborador. */
  const currentByEmployee = useMemo(() => {
    const grouped = new Map<number, Map<number, TrainingWithRelations>>();
    for (const t of trainings) {
      const byNorm = grouped.get(t.employeeId) ?? new Map<number, TrainingWithRelations>();
      const prev = byNorm.get(t.normId);
      if (!prev || t.expiresAt > prev.expiresAt || (t.expiresAt === prev.expiresAt && t.id > prev.id)) {
        byNorm.set(t.normId, t);
      }
      grouped.set(t.employeeId, byNorm);
    }
    const result = new Map<number, TrainingWithRelations[]>();
    grouped.forEach((byNorm, empId) => result.set(empId, [...byNorm.values()]));
    return result;
  }, [trainings]);

  const expiredEmployeeIds = useMemo(() => {
    const ids = new Set<number>();
    currentByEmployee.forEach((list, empId) => {
      if (list.some((t) => getTrainingStatus(t.expiresAt) === "expired")) ids.add(empId);
    });
    return ids;
  }, [currentByEmployee]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((e) => {
      if (department !== "all" && e.department !== department) return false;
      if (activeFilter === "active" && !e.active) return false;
      if (activeFilter === "inactive" && e.active) return false;
      if (!q) return true;
      return [e.name, e.cpf ?? "", e.role, e.department, e.email ?? "", e.phone ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [employees, query, department, activeFilter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(employee: EmployeeRow) {
    setEditing(employee);
    setForm({
      name: employee.name,
      cpf: employee.cpf ?? "",
      role: employee.role,
      department: employee.department,
      email: employee.email ?? "",
      phone: employee.phone ?? "",
      active: employee.active,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (form.name.trim().length < 3) return setFormError("Informe o nome completo.");
    if (!form.role.trim() || !form.department.trim())
      return setFormError("Cargo e setor são obrigatórios.");

    setSaving(true);
    try {
      const url = editing ? `/api/employees/${editing.id}` : "/api/employees";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Falha ao salvar colaborador.");
      notify({
        kind: "success",
        title: editing ? "Colaborador atualizado" : "Colaborador cadastrado",
        message: data.employee.name,
      });
      setFormOpen(false);
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/employees/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? "Falha ao excluir.");
      }
      notify({
        kind: "success",
        title: "Colaborador excluído",
        message: `${deleteTarget.name} e seus treinamentos foram removidos.`,
      });
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      notify({
        kind: "error",
        title: "Não foi possível excluir",
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  }

  const stats = [
    { label: "Colaboradores", value: employees.length, icon: Users, cls: "text-violet-300 bg-violet-500/15" },
    { label: "Ativos", value: employees.filter((e) => e.active).length, icon: UserCheck, cls: "text-emerald-300 bg-emerald-400/15" },
    { label: "Setores", value: departments.length, icon: Building2, cls: "text-sky-300 bg-sky-400/15" },
    { label: "Com NR vencida", value: expiredEmployeeIds.size, icon: AlertOctagon, cls: "text-rose-300 bg-rose-500/15" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white sm:text-3xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200 ring-1 ring-violet-300/20">
              <IdCard className="h-5 w-5" />
            </span>
            Colaboradores
          </h1>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
            Cadastro de equipes, cargos, setores e vínculo com as normas treinadas.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus className="h-4 w-4" strokeWidth={3} />
          Novo colaborador
        </button>
      </div>

      {/* Mini estatísticas */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="surface-card flex items-center gap-3 p-3.5 animate-fade-up sm:p-4"
              style={{ ["--stagger" as string]: `${i * 60}ms` }}
            >
              <span className={classNames("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", s.cls)}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-black leading-none text-white tnum">{s.value}</p>
                <p className="mt-1 truncate text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  {s.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filtros */}
      <div className="surface-card mt-5 flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-violet-300/70" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, CPF, cargo, setor, e-mail..."
            className="input-dark !pl-11"
            aria-label="Buscar colaboradores"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        <div className="flex gap-2.5">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="input-dark sm:w-52"
            aria-label="Filtrar por setor"
          >
            <option value="all" className="bg-night-850">Todos os setores</option>
            {departments.map((d) => (
              <option key={d} value={d} className="bg-night-850">{d}</option>
            ))}
          </select>
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as typeof activeFilter)}
            className="input-dark sm:w-40"
            aria-label="Filtrar por situação"
          >
            <option value="all" className="bg-night-850">Todos</option>
            <option value="active" className="bg-night-850">Ativos</option>
            <option value="inactive" className="bg-night-850">Inativos</option>
          </select>
        </div>
      </div>

      {/* Tabela (desktop) */}
      <div className="surface-card mt-5 hidden overflow-hidden lg:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-violet-200/10 bg-violet-500/[0.06] text-[10.5px] uppercase tracking-[0.14em] text-violet-200/70">
              <th className="px-5 py-3.5 font-extrabold">Colaborador</th>
              <th className="px-4 py-3.5 font-extrabold">Contato</th>
              <th className="px-4 py-3.5 font-extrabold">Cargo / Setor</th>
              <th className="px-4 py-3.5 font-extrabold">NRs treinadas</th>
              <th className="px-4 py-3.5 font-extrabold">Situação</th>
              <th className="px-5 py-3.5 text-right font-extrabold">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-violet-200/[0.07]">
            {filtered.map((employee) => {
              const certs = currentByEmployee.get(employee.id) ?? [];
              return (
                <tr key={employee.id} className="group transition-colors hover:bg-violet-400/[0.05]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className={classNames("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-extrabold text-white ring-1 ring-white/15", avatarGradient(employee.name))}>
                        {initials(employee.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-white">{employee.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{employee.cpf ?? "CPF não informado"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="flex items-center gap-1.5 truncate text-xs text-slate-300">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-violet-300/60" />
                      {employee.email ?? "—"}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 tnum">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-violet-300/60" />
                      {employee.phone ?? "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-bold text-slate-200">{employee.role}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{employee.department}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex max-w-[220px] flex-wrap items-center gap-1.5">
                      {certs.slice(0, 5).map((t) => {
                        const status = getTrainingStatus(t.expiresAt);
                        const meta = STATUS_META[status];
                        return (
                          <span
                            key={t.id}
                            title={`${t.norm.code} — ${meta.label} (vence ${t.expiresAt})`}
                            className={classNames(
                              "flex h-8 w-8 items-center justify-center rounded-lg border",
                              meta.bg,
                              meta.border,
                              meta.text,
                            )}
                          >
                            <NormIcon icon={t.norm.icon} className="h-4 w-4" />
                          </span>
                        );
                      })}
                      {certs.length > 5 ? (
                        <span className="chip border-violet-200/15 bg-white/[0.05] text-slate-300">
                          +{certs.length - 5}
                        </span>
                      ) : null}
                      {certs.length === 0 ? <span className="text-[11px] text-slate-600">Sem treinamentos</span> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {employee.active ? (
                      <span className="chip border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Ativo
                      </span>
                    ) : (
                      <span className="chip border-slate-500/30 bg-slate-500/10 text-slate-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" /> Inativo
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <button type="button" className="icon-btn" title="Editar" onClick={() => openEdit(employee)}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn hover:!border-rose-400/30 hover:!bg-rose-500/15 hover:!text-rose-300"
                        title="Excluir"
                        onClick={() => setDeleteTarget(employee)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            Nenhum colaborador encontrado com os filtros atuais.
          </p>
        ) : null}
      </div>

      {/* Cards (mobile/tablet) */}
      <ul className="mt-5 space-y-3 lg:hidden">
        {filtered.map((employee) => {
          const certs = currentByEmployee.get(employee.id) ?? [];
          return (
            <li key={employee.id} className="surface-card p-4">
              <div className="flex items-start gap-3">
                <span className={classNames("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-extrabold text-white ring-1 ring-white/15", avatarGradient(employee.name))}>
                  {initials(employee.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-white">{employee.name}</p>
                  <p className="truncate text-xs text-violet-200/70">{employee.role} · {employee.department}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-slate-500">{employee.cpf ?? "CPF não informado"}</p>
                </div>
                <span className={classNames("chip shrink-0", employee.active ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" : "border-slate-500/30 bg-slate-500/10 text-slate-400")}>
                  {employee.active ? "Ativo" : "Inativo"}
                </span>
              </div>
              <div className="mt-3 space-y-1 text-[11.5px] text-slate-400">
                {employee.email ? <p className="flex items-center gap-2 truncate"><Mail className="h-3.5 w-3.5 text-violet-300/60" />{employee.email}</p> : null}
                {employee.phone ? <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-violet-300/60" />{employee.phone}</p> : null}
              </div>
              {certs.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {certs.map((t) => {
                    const status = getTrainingStatus(t.expiresAt);
                    const meta = STATUS_META[status];
                    return (
                      <span key={t.id} className={classNames("inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold", meta.bg, meta.border, meta.text)}>
                        <NormIcon icon={t.norm.icon} className="h-3 w-3" />
                        {t.norm.code}
                      </span>
                    );
                  })}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2 border-t border-violet-200/10 pt-3">
                <button type="button" className="btn-dark flex-1 !py-2 text-xs" onClick={() => openEdit(employee)}>
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button type="button" className="btn-danger !px-3 !py-2" onClick={() => setDeleteTarget(employee)} aria-label="Excluir colaborador">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          );
        })}
        {filtered.length === 0 ? (
          <li className="surface-card px-5 py-12 text-center text-sm text-slate-500">
            Nenhum colaborador encontrado.
          </li>
        ) : null}
      </ul>

      {/* Modal de cadastro/edição */}
      <Modal
        open={formOpen}
        onClose={() => (saving ? undefined : setFormOpen(false))}
        title={editing ? "Editar colaborador" : "Novo colaborador"}
        subtitle={editing ? `Atualizando ${editing.name}` : "Preencha os dados para vincular aos treinamentos."}
        icon={<IdCard className="h-5 w-5" />}
        footer={
          <>
            <button type="button" className="btn-dark" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" form="employee-form" className="btn-primary min-w-[160px]" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {editing ? "Salvar alterações" : "Cadastrar"}
            </button>
          </>
        }
      >
        <form id="employee-form" onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="emp-name" className="label-dark">Nome completo *</label>
            <input id="emp-name" className="input-dark" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: João Pedro Gomes da Silva" />
          </div>
          <div>
            <label htmlFor="emp-cpf" className="label-dark">CPF</label>
            <input
              id="emp-cpf"
              className="input-dark tnum"
              inputMode="numeric"
              maxLength={14}
              value={form.cpf}
              onChange={(e) => setForm({ ...form, cpf: formatCPF(e.target.value) })}
              placeholder="000.000.000-00"
            />
          </div>
          <div>
            <label htmlFor="emp-phone" className="label-dark">Telefone / WhatsApp</label>
            <input
              id="emp-phone"
              className="input-dark tnum"
              inputMode="tel"
              maxLength={15}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })}
              placeholder="(11) 99999-0000"
            />
          </div>
          <div>
            <label htmlFor="emp-role" className="label-dark">Cargo *</label>
            <input id="emp-role" className="input-dark" list="roles-list" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Ex.: Operador de Empilhadeira" />
            <datalist id="roles-list">
              {["Técnico de Segurança do Trabalho", "Engenheiro de Segurança do Trabalho", "Eletricista de Manutenção", "Operador de Empilhadeira", "Operador de Produção", "Almoxarife", "Bombeiro Civil", "Auxiliar Administrativo"].map((r) => <option key={r} value={r} />)}
            </datalist>
          </div>
          <div>
            <label htmlFor="emp-dept" className="label-dark">Setor / Área *</label>
            <input id="emp-dept" className="input-dark" list="depts-list" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="Ex.: Logística" />
            <datalist id="depts-list">
              {["SESMT", "Manutenção", "Produção", "Logística", "Operações", "Recursos Humanos", "Administrativo", "Engenharia"].map((d) => <option key={d} value={d} />)}
            </datalist>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="emp-email" className="label-dark">E-mail corporativo</label>
            <input id="emp-email" type="email" className="input-dark" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nome@empresa.ind.br" />
          </div>
          {editing ? (
            <label className="flex cursor-pointer items-center gap-3 sm:col-span-2">
              <button
                type="button"
                role="switch"
                aria-checked={form.active}
                onClick={() => setForm({ ...form, active: !form.active })}
                className={classNames("relative h-6 w-11 rounded-full transition-colors duration-200", form.active ? "bg-violet-600" : "bg-slate-600")}
              >
                <span className={classNames("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200", form.active ? "left-[22px]" : "left-0.5")} />
              </button>
              <span className="text-sm font-bold text-slate-200">Colaborador ativo no sistema</span>
            </label>
          ) : null}
          {formError ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 sm:col-span-2 animate-expand-down">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir colaborador?"
        loading={deleting}
        description={
          deleteTarget ? (
            <>
              <strong className="text-white">{deleteTarget.name}</strong> será excluído junto com{" "}
              <strong className="text-rose-300">todos os certificados de treinamento</strong> vinculados.
              Essa ação não pode ser desfeita.
            </>
          ) : ""
        }
        onConfirm={handleDelete}
        onClose={() => (deleting ? undefined : setDeleteTarget(null))}
      />
    </div>
  );
}
