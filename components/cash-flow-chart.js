"use client";

import { useState } from "react";
import { formatMonth, pesoWhole } from "@/lib/format";
import { chartStep } from "@/lib/records";

const compact = new Intl.NumberFormat("en", { notation: "compact" });
const SERIES = [
  { key: "income", label: "Income", color: "var(--color-periwinkle)" },
  { key: "expenses", label: "Expenses", color: "var(--color-red)" },
];

// The lines stretch with the page. Text and dots are HTML, so they keep their size on phones.
export function CashFlowChart({ months }) {
  const [active, setActive] = useState(null);
  const step = chartStep(Math.max(...months.flatMap((m) => [m.income, m.expenses])));
  const ticks = [4, 3, 2, 1, 0].map((n) => n * step);
  const x = (i) => (i / (months.length - 1 || 1)) * 100;
  const y = (value) => 100 - (value / (4 * step)) * 100;
  const shown = months[active];

  function followPointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - box.left) / box.width) * (months.length - 1));
    setActive(Math.min(months.length - 1, Math.max(0, index)));
  }

  function handleKey(event) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(months.length - 1, Math.max(0, (i ?? months.length - 1) + step)));
  }

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Cash flow trend</h3>
        <ul className="flex gap-4 text-sm">
          {SERIES.map(({ key, label, color }) => (
            <li key={key} className="flex items-center gap-2">
              <span className="h-0.5 w-4" style={{ backgroundColor: color }} />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex gap-3">
        <div className="relative h-48 w-9 text-right text-xs text-muted tabular-nums" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(tick)}%` }}>
              {compact.format(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 pr-3">
          <div
            tabIndex={0}
            role="img"
            aria-label="Line chart of monthly income and expenses. Use the left and right arrow keys to read each month, or open the table below."
            className="relative h-48 touch-pan-y"
            onPointerMove={followPointer}
            onPointerDown={followPointer}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive((i) => i ?? months.length - 1)}
            onBlur={() => setActive(null)}
            onKeyDown={handleKey}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              {ticks.map((tick) => (
                <path key={tick} d={`M0 ${y(tick)}H100`} stroke="#e4e6ec" vectorEffect="non-scaling-stroke" />
              ))}
              {shown && <path d={`M${x(active)} 0V100`} stroke="#4a5468" vectorEffect="non-scaling-stroke" />}
            </svg>
            {/* The lines draw in from the left, on top of the grid. */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="chart-draw absolute inset-0 size-full overflow-visible">
              {SERIES.map(({ key, color }) => (
                <polyline
                  key={key}
                  points={months.map((m, i) => `${x(i)},${y(m[key])}`).join(" ")}
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {SERIES.map(({ key, color }) => {
              const i = active ?? months.length - 1;
              return (
                <span
                  key={key}
                  className="chart-dot absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-[left,top] duration-150 ease-out"
                  style={{ left: `${x(i)}%`, top: `${y(months[i][key])}%`, backgroundColor: color }}
                />
              );
            })}
            {shown && (
              <div
                className={`pointer-events-none absolute top-1/4 z-10 w-40 rounded-md border border-grey bg-white p-3 text-sm shadow-raised ${
                  active < months.length / 2 ? "ml-3" : "-ml-3 -translate-x-full"
                }`}
                style={{ left: `${x(active)}%` }}
                aria-live="polite"
              >
                <p className="mb-1 text-muted">{formatMonth(shown.month)}</p>
                {SERIES.map(({ key, label, color }) => (
                  <p key={key} className="flex items-center gap-2">
                    <span className="h-0.5 w-3" style={{ backgroundColor: color }} />
                    <strong>{pesoWhole(shown[key])}</strong>
                    <span className="sr-only">{label}</span>
                  </p>
                ))}
                <p className="mt-1 border-t border-grey pt-1">
                  <strong>{pesoWhole(shown.net)}</strong> net
                </p>
              </div>
            )}
          </div>
          <div className="relative mt-2 h-5 text-xs text-muted" aria-hidden="true">
            {months.map((m, i) => (
              <span key={m.month} className="absolute -translate-x-1/2" style={{ left: `${x(i)}%` }}>
                {formatMonth(m.month)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="text-link cursor-pointer">Show as a table</summary>
        <div className="relative mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Monthly cash flow">
          <table className="data-table tabular-nums">
            <thead>
              <tr>
                <th>Month</th>
                <th>Income</th>
                <th>Expenses</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td>{formatMonth(m.month)}</td>
                  <td>{pesoWhole(m.income)}</td>
                  <td>{pesoWhole(m.expenses)}</td>
                  <td>{pesoWhole(m.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
