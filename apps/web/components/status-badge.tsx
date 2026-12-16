import type { DisciplineStatus } from "@ead/core";

export const statusLabels: Record<DisciplineStatus, string> = {
  completed: "Concluída",
  waived: "Já domino",
  open: "Aberta",
  locked: "Bloqueada",
};

const styles: Record<DisciplineStatus, string> = {
  completed: "bg-green-100 text-green-900",
  waived: "bg-violet-100 text-violet-900",
  open: "bg-blue-100 text-blue-900",
  locked: "bg-slate-200 text-slate-800",
};

export function StatusBadge({ status }: { status: DisciplineStatus }) {
  return (
    <span className={`rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap ${styles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}
