"use client";

import { useRef, useState, type KeyboardEvent } from "react";

export interface Column {
  /** Shown under the first, middle and last columns. */
  label: string;
  /** Shown in the tooltip and in the table. */
  fullLabel: string;
  value: number;
}

interface Props {
  title: string;
  columns: Column[];
  /** Words for one and for many: ["cadastro", "cadastros"]. */
  unit: [string, string];
  /** Words for what each column covers: ["dia", "dias"]. */
  period: [string, string];
  /** What is being counted, in one sentence. */
  description: string;
}

const number = new Intl.NumberFormat("pt-BR");

/** The smallest of 4, 5, 10, 20, 25, 50, 100… that is at least `value`. */
export function niceMax(value: number) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 5, 10].map((step) => step * magnitude).find((v) => v >= value)!;
}

/**
 * One series of columns on a single axis. Each column is a button that shows its value on hover
 * or focus; the chart is one tab stop, and the arrow keys move between columns. A sentence sums
 * the chart up, and the table under it lists the columns that are not zero, latest first.
 */
export function ColumnChart({ title, columns, unit, period, description }: Props) {
  const [active, setActive] = useState<number | null>(null);
  // The column that takes focus when tabbing into the chart: the most recent one at first.
  const [focusable, setFocusable] = useState(columns.length - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const max = niceMax(Math.max(0, ...columns.map((c) => c.value)));
  const ticks = [max, max / 2, 0];
  const last = columns.length - 1;
  const labelled = new Set([0, Math.floor(last / 2), last]);
  const shown = active === null ? null : columns[active];
  const amount = (value: number) => `${number.format(value)} ${value === 1 ? unit[0] : unit[1]}`;

  const filled = columns.filter((c) => c.value > 0);
  const sum = filled.reduce((s, c) => s + c.value, 0);
  const highest = Math.max(0, ...filled.map((c) => c.value));
  const peaks = filled.filter((c) => c.value === highest);
  const periods = (n: number) => `${number.format(n)} ${n === 1 ? period[0] : period[1]}`;
  // Values over the columns, while there is room for them.
  const showValues = columns.length <= 31 && highest < 100;

  function onKeyDown(event: KeyboardEvent, index: number) {
    const moves: Record<string, number> = {
      ArrowLeft: Math.max(0, index - 1),
      ArrowRight: Math.min(last, index + 1),
      Home: 0,
      End: last,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setFocusable(target);
    buttons.current[target]?.focus();
  }

  return (
    <figure className="space-y-2">
      <figcaption>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted">{description}</span>
      </figcaption>
      <p className="text-sm">
        {sum === 0 ? (
          `Nenhum registro em ${periods(columns.length)}.`
        ) : (
          <>
            <strong>{amount(sum)}</strong> em {number.format(filled.length)} de{" "}
            {periods(columns.length)}. Maior número: {number.format(highest)}
            {peaks.length === 1 ? ` (${peaks[0]!.fullLabel}).` : `, em ${periods(peaks.length)}.`}
          </>
        )}
      </p>
      <div className="flex gap-2 pt-5">
        <div
          aria-hidden
          className="flex h-40 flex-col justify-between text-right text-xs text-muted tabular-nums"
        >
          {ticks.map((t) => (
            <span key={t} className="-my-2 leading-4">
              {number.format(t)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-40" onPointerLeave={() => setActive(null)}>
            {ticks.map((t) => (
              <div
                key={t}
                aria-hidden
                className="absolute inset-x-0 border-t border-line"
                style={{ top: `${(1 - t / max) * 100}%` }}
              />
            ))}
            <ul aria-label={title} className="absolute inset-0 flex items-end gap-0.5">
              {columns.map((c, i) => (
                <li key={c.fullLabel} className="flex h-full min-w-0 flex-1">
                  <button
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    type="button"
                    tabIndex={i === focusable ? 0 : -1}
                    aria-label={`${c.fullLabel}: ${amount(c.value)}`}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => {
                      setActive(i);
                      setFocusable(i);
                    }}
                    onBlur={() => setActive(null)}
                    onKeyDown={(event) => onKeyDown(event, i)}
                    className="flex h-full w-full cursor-default items-end justify-center rounded-sm focus-visible:outline-offset-0"
                  >
                    <span
                      className={`relative block w-full max-w-6 rounded-t bg-brand transition-opacity ${
                        active !== null && active !== i ? "opacity-50" : ""
                      }`}
                      style={{ height: `${(c.value / max) * 100}%` }}
                    >
                      {showValues && c.value > 0 && (
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 text-xs font-semibold text-ink tabular-nums">
                          {number.format(c.value)}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {shown && (
              <div
                aria-hidden
                className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-canvas px-3 py-2 text-sm whitespace-nowrap shadow-md"
                style={{
                  left: `clamp(4rem, ${((active! + 0.5) / columns.length) * 100}%, calc(100% - 4rem))`,
                }}
              >
                <div className="text-muted">{shown.fullLabel}</div>
                <div className="font-semibold tabular-nums">{amount(shown.value)}</div>
              </div>
            )}
          </div>
          <div aria-hidden className="mt-1 flex h-4 gap-0.5 text-xs text-muted">
            {columns.map((c, i) => (
              <div key={c.fullLabel} className="relative min-w-0 flex-1">
                {labelled.has(i) && (
                  <span
                    className={`absolute whitespace-nowrap ${
                      i === 0 ? "left-0" : i === last ? "right-0" : "left-1/2 -translate-x-1/2"
                    }`}
                  >
                    {c.label}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {filled.length > 0 && (
        <details className="pt-2 text-sm">
          <summary className="cursor-pointer text-muted hover:text-ink">
            Ver os valores em tabela
          </summary>
          <table className="mt-2 w-full max-w-sm">
            <caption className="pb-2 text-left text-muted">
              Só {period[1]} com {unit[1]}, começando pelo registro mais recente.
            </caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-1 pr-4 text-left font-medium first-letter:uppercase">
                  {period[0]}
                </th>
                <th scope="col" className="py-1 text-right font-medium first-letter:uppercase">
                  {unit[1]}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filled.toReversed().map((c) => (
                <tr key={c.fullLabel}>
                  <th scope="row" className="py-1 pr-4 text-left font-normal">
                    {c.fullLabel}
                  </th>
                  <td className="py-1 text-right tabular-nums">{number.format(c.value)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line font-semibold">
                <th scope="row" className="py-1 pr-4 text-left">
                  Total
                </th>
                <td className="py-1 text-right tabular-nums">{number.format(sum)}</td>
              </tr>
            </tfoot>
          </table>
        </details>
      )}
    </figure>
  );
}
