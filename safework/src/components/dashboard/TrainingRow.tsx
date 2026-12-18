"use client";

import {
  Barcode,
  CalendarDays,
  Copy,
  RefreshCw,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import {
  avatarGradient,
  initials,
  formatDateBR,
  classNames,
  getTrainingStatus,
  STATUS_META,
  employeeLine,
} from "@/lib/safety";
import { DaysBadge } from "@/components/ui/StatusBadge";
import type { TrainingWithRelations } from "@/lib/types";

interface TrainingRowProps {
  training: TrainingWithRelations;
  onRenew: (training: TrainingWithRelations) => void;
  onDelete: (training: TrainingWithRelations) => void;
  onCopy: (code: string) => void;
}

export function TrainingRow({
  training,
  onRenew,
  onDelete,
  onCopy,
}: TrainingRowProps) {
  const { employee } = training;
  const status = getTrainingStatus(training.expiresAt);
  const meta = STATUS_META[status];
  const classCode = training.trainingClass?.code ?? training.classGroup;

  return (
    <li className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-violet-400/[0.06] sm:px-5">
      <span
        className={classNames(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-extrabold text-white shadow-inner ring-1 ring-white/15",
          avatarGradient(employee.name),
        )}
        aria-hidden
      >
        {initials(employee.name)}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-extrabold leading-tight text-white">
          {employee.name}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
          {employeeLine(employee)}
        </p>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-500">
          {training.certificateCode ? (
            <button
              type="button"
              onClick={() => onCopy(training.certificateCode as string)}
              title="Copiar código do certificado"
              className="inline-flex max-w-full items-center gap-1 rounded font-mono tracking-wide text-violet-300/80 transition-colors hover:text-violet-200"
            >
              <Barcode className="h-3 w-3 shrink-0" />
              <span className="truncate">{training.certificateCode}</span>
              <Copy className="h-2.5 w-2.5 shrink-0 opacity-60" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 font-bold text-amber-300/90">
              <AlertTriangle className="h-3 w-3" />
              Certificado pendente
            </span>
          )}
          {classCode ? (
            <>
              <span className="hidden text-slate-600 sm:inline">•</span>
              <span className="font-mono text-slate-500">{classCode}</span>
            </>
          ) : null}
          <span className="hidden text-slate-600 sm:inline">•</span>
          <span className="inline-flex items-center gap-1 tnum">
            <CalendarDays className="h-3 w-3" />
            Vence {formatDateBR(training.expiresAt)}
          </span>
        </div>
      </div>

      <DaysBadge expiresAt={training.expiresAt} className="hidden sm:inline-flex" />
      <span
        className={classNames("h-2 w-2 shrink-0 rounded-full sm:hidden", meta.dot)}
        title={meta.label}
      />

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          className="icon-btn !h-8 !w-8"
          title="Registrar reciclagem (nova turma)"
          aria-label={`Renovar treinamento de ${employee.name}`}
          onClick={() => onRenew(training)}
        >
          <RefreshCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="icon-btn !h-8 !w-8 hover:!border-rose-400/30 hover:!bg-rose-500/15 hover:!text-rose-300"
          title="Excluir registro"
          aria-label={`Excluir certificado de ${employee.name}`}
          onClick={() => onDelete(training)}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
