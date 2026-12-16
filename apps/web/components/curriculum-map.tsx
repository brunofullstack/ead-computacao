"use client";

import type { DisciplineNode, DisciplineStatus } from "@ead/core";
import Link from "next/link";
import { useState } from "react";
import { statusLabels } from "./status-badge";

const NODE = { width: 152, height: 100 };
const GAP = { x: 56, y: 32 };
const HEADER = 40;
const LANE = 5;

const styles: Record<DisciplineStatus, string> = {
  completed: "border-green-700 bg-green-50 dark:border-green-500 dark:bg-green-950",
  waived: "border-violet-700 bg-violet-50 dark:border-violet-400 dark:bg-violet-950",
  open: "border-brand bg-blue-50 dark:bg-blue-950",
  locked: "border-slate-400 bg-canvas dark:border-slate-600",
};

interface Node extends DisciplineNode {
  name: string;
  status: DisciplineStatus;
}

interface Props {
  stages: { number: number; name: string; disciplines: Node[] }[];
}

export function CurriculumMap({ stages }: Props) {
  const [active, setActive] = useState<string | null>(null);

  const nodes = stages.flatMap((stage, column) =>
    stage.disciplines.map((d, row) => ({
      ...d,
      stage: stage.number,
      x: column * (NODE.width + GAP.x),
      y: HEADER + row * (NODE.height + GAP.y),
    })),
  );
  const bySlug = new Map(nodes.map((n) => [n.slug, n]));
  const edges = nodes.flatMap((to) =>
    to.prerequisites.map((slug) => ({ from: bySlug.get(slug)!, to })),
  );
  const linked = new Set(
    edges
      .filter((e) => e.from.slug === active || e.to.slug === active)
      .flatMap((e) => [e.from.slug, e.to.slug]),
  );
  const width = stages.length * (NODE.width + GAP.x) - GAP.x;
  const rows = Math.max(...stages.map((s) => s.disciplines.length));
  const height = HEADER + rows * (NODE.height + GAP.y);

  return (
    // Wider than small screens on purpose: it scrolls sideways, following the focused link.
    <div
      role="region"
      aria-label="Mapa de dependências"
      className="relative left-1/2 w-[calc(100vw-2rem)] max-w-[1440px] -translate-x-1/2 overflow-x-auto pb-4"
    >
      <div className="relative mx-auto" style={{ width, height }}>
        <svg aria-hidden width={width} height={height} className="absolute inset-0">
          <defs>
            <marker
              id="arrow"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0 0 8 4 0 8z" fill="context-stroke" />
            </marker>
          </defs>
          {edges.map(({ from, to }) => {
            const highlighted = from.slug === active || to.slug === active;
            return (
              <path
                key={`${from.slug}-${to.slug}`}
                d={edgePath(from, to)}
                fill="none"
                markerEnd="url(#arrow)"
                strokeWidth={highlighted ? 2.5 : 1.5}
                className={
                  highlighted ? "stroke-brand" : active ? "stroke-line" : "stroke-slate-500"
                }
              />
            );
          })}
        </svg>
        {stages.map((stage, column) => (
          <section key={stage.number} aria-labelledby={`mapa-etapa-${stage.number}`}>
            <h2
              id={`mapa-etapa-${stage.number}`}
              className="absolute mt-0 text-center text-base"
              style={{ left: column * (NODE.width + GAP.x), width: NODE.width }}
            >
              {stage.name}
            </h2>
            <ul>
              {nodes
                .filter((node) => node.stage === stage.number)
                .map((node) => (
                  <li key={node.slug}>
                    <Link
                      href={`/disciplinas/${node.slug}`}
                      onMouseEnter={() => setActive(node.slug)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(node.slug)}
                      onBlur={() => setActive(null)}
                      className={`absolute flex flex-col justify-center rounded-md border-2 px-2 text-center text-sm leading-tight ${styles[node.status]} ${linked.has(node.slug) ? "ring-2 ring-brand" : ""}`}
                      style={{ left: node.x, top: node.y, ...NODE }}
                    >
                      <span className="font-medium">{node.name}</span>
                      <span className="text-xs text-muted">{statusLabels[node.status]}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

type Point = { x: number; y: number };

/**
 * Edges that skip stages run between the rows, so they are not hidden by other
 * nodes. Each source row has its own lane there, to keep the lines apart.
 */
function edgePath(from: Point, to: Point) {
  const start = { x: from.x + NODE.width, y: from.y + NODE.height / 2 };
  const end = { x: to.x, y: to.y + NODE.height / 2 };
  const curve = (a: Point, b: Point) => {
    const middle = (a.x + b.x) / 2;
    return `C${middle} ${a.y} ${middle} ${b.y} ${b.x} ${b.y}`;
  };
  if (end.x - start.x <= GAP.x) return `M${start.x} ${start.y}${curve(start, end)}`;

  const sourceRow = (from.y - HEADER) / (NODE.height + GAP.y);
  const lane =
    (to.y > from.y ? to.y : to.y + NODE.height + GAP.y) - GAP.y / 2 + (sourceRow - 2) * LANE;
  const enter = { x: start.x + GAP.x, y: lane };
  const leave = { x: end.x - GAP.x, y: lane };
  return `M${start.x} ${start.y}${curve(start, enter)}H${leave.x}${curve(leave, end)}`;
}
