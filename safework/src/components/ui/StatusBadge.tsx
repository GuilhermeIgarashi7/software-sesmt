import {
  STATUS_META,
  getTrainingStatus,
  expiryHeadline,
  classNames,
  type TrainingStatus,
} from "@/lib/safety";

export function StatusBadge({
  status,
  className,
}: {
  status: TrainingStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={classNames(
        "chip whitespace-nowrap",
        meta.bg,
        meta.border,
        meta.text,
        className,
      )}
    >
      <span className={classNames("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function DaysBadge({
  expiresAt,
  className,
}: {
  expiresAt: string;
  className?: string;
}) {
  const status = getTrainingStatus(expiresAt);
  const meta = STATUS_META[status];
  return (
    <span
      className={classNames(
        "inline-flex items-center whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-extrabold tnum",
        meta.bg,
        meta.text,
        className,
      )}
    >
      {expiryHeadline(expiresAt)}
    </span>
  );
}
