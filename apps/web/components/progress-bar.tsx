interface Props {
  lessons: { completed: number; total: number; percent: number };
}

export function ProgressBar({ lessons: { completed, total, percent } }: Props) {
  return (
    <div className="flex items-center gap-3">
      <div
        aria-hidden
        className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      >
        <div className="h-full bg-green-700 dark:bg-green-500" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-sm text-muted tabular-nums">
        {completed} de {total} aulas ({percent}%)
      </span>
    </div>
  );
}
