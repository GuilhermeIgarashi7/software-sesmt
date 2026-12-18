"use client";

import { Download } from "lucide-react";
import { SeedButton } from "@/components/admin/SeedButton";
import { useToast } from "@/components/ui/Toast";
import { downloadCsv, formatDateBR, STATUS_META, getTrainingStatus } from "@/lib/safety";
import type { TrainingWithRelations } from "@/lib/types";

export function ReportsToolbar({ trainings }: { trainings: TrainingWithRelations[] }) {
  const { notify } = useToast();

  function exportAll() {
    downloadCsv(
      "relatorio-completo-treinamentos.csv",
      [
        "Codigo",
        "Norma",
        "Colaborador",
        "Matricula",
        "Funcao",
        "Lideranca",
        "Setor",
        "Turma",
        "Instrutor",
        "Carga Horaria",
        "Realizado em",
        "Vence em",
        "Situacao",
        "Observacoes",
      ],
      trainings.map((t) => [
        t.certificateCode,
        t.norm.code,
        t.employee.name,
        t.employee.registration,
        t.employee.subcategory ?? "",
        t.employee.leader ?? "",
        t.employee.department,
        t.classGroup,
        t.instructor,
        t.workloadHours,
        formatDateBR(t.trainedAt),
        formatDateBR(t.expiresAt),
        STATUS_META[getTrainingStatus(t.expiresAt)].label,
        t.notes,
      ]),
    );
    notify({ kind: "success", title: "Relatório exportado", message: `${trainings.length} registros no CSV.` });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-dark" onClick={exportAll}>
        <Download className="h-4 w-4" />
        Exportar relatório geral
      </button>
      <SeedButton variant="ghost" label="Restaurar dados demo" />
    </div>
  );
}
