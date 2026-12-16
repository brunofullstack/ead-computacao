import type { DisciplineStatus } from "@ead/core";

export const statusLabels: Record<DisciplineStatus, string> = {
  completed: "Concluída",
  waived: "Já domino",
  open: "Aberta",
  locked: "Bloqueada",
};

const styles: Record<DisciplineStatus, string> = {
  completed: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
  waived: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
  open: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
  locked: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
};

export function StatusBadge({ status }: { status: DisciplineStatus }) {
  return (
    <span className={`rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap ${styles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}
