import Link from "next/link";
import type { ReactNode } from "react";
import { formatNumber } from "@/lib/format";

export const providerNames: Record<string, string> = {
  credential: "E-mail e senha",
  google: "Google",
  github: "GitHub",
};

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-line p-4 ${className}`}>{children}</div>;
}

interface StatProps {
  label: string;
  value: string | number;
  detail?: ReactNode;
  /** The same measure in the previous period, to show the change. */
  previous?: number;
  /** "30 dias anteriores" */
  previousLabel?: string;
}

/** A number with its label and, optionally, the change from the previous period. */
export function Stat({ label, value, detail, previous, previousLabel }: StatProps) {
  const current = typeof value === "number" ? value : undefined;
  return (
    <Card>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">
        {typeof value === "number" ? formatNumber(value) : value}
      </dd>
      {current !== undefined && previous !== undefined && (
        <dd className="mt-1 text-sm">
          <Delta current={current} previous={previous} label={previousLabel!} />
        </dd>
      )}
      {detail && <dd className="mt-1 text-sm text-muted">{detail}</dd>}
    </Card>
  );
}

function Delta({ current, previous, label }: { current: number; previous: number; label: string }) {
  const change = current - previous;
  if (change === 0) return <span className="text-muted">Igual aos {label}</span>;
  const up = change > 0;
  const percent =
    previous > 0 ? ` (${up ? "+" : "−"}${Math.round((Math.abs(change) / previous) * 100)}%)` : "";
  return (
    <span className={up ? "text-success" : "text-danger"}>
      <span aria-hidden>{up ? "▲" : "▼"} </span>
      {up ? "+" : "−"}
      {formatNumber(Math.abs(change))}
      {percent} <span className="text-muted">vs. {label}</span>
    </span>
  );
}

/** Horizontal bars, each a share of `total`, with the value at the end. */
export function BarList({
  items,
  total,
}: {
  items: { label: ReactNode; value: number; key: string }[];
  total: number;
}) {
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <li key={item.key} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{item.label}</span>
              <span className="tabular-nums">
                <span className="font-semibold">{formatNumber(item.value)}</span>
                <span className="text-muted"> · {percent}%</span>
              </span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const badgeStyles = {
  good: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
  warning: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  neutral: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
  info: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
};

export function Badge({ tone, children }: { tone: keyof typeof badgeStyles; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${badgeStyles[tone]}`}
    >
      {children}
    </span>
  );
}

export function SectionTitle({
  id,
  children,
  action,
}: {
  id: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="mt-0">
        {children}
      </h2>
      {action}
    </div>
  );
}

/** Links that set one search parameter, shown as a segmented control. */
export function Segmented({
  label,
  options,
  current,
  href,
}: {
  label: string;
  options: { value: string; label: string }[];
  current: string;
  href: (value: string) => string;
}) {
  return (
    <nav aria-label={label}>
      <ul className="inline-flex rounded-md border border-line p-0.5 text-sm">
        {options.map((o) => (
          <li key={o.value}>
            <Link
              href={href(o.value)}
              aria-current={o.value === current ? "true" : undefined}
              className="inline-flex min-h-9 items-center rounded px-3 text-muted hover:text-ink aria-[current]:bg-surface aria-[current]:font-semibold aria-[current]:text-ink"
              scroll={false}
            >
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
