"use client";

import { useState } from "react";
import { formatDate, peso } from "@/lib/format";
import { institutions } from "@/lib/sample-data";
import { MsmeDisputeAction } from "./dispute-actions";
import { RecordAction } from "./record-forms";
import { Badge, InstitutionName } from "./ui";

const kinds = { income: "Income", expense: "Expenses", loan: "Loan receipts", repayment: "Debt repayment" };

function Amount({ record }) {
  if (record.payment === "Missed") return <span className="text-red">{peso(record.amount)} missed</span>;
  const incoming = record.kind === "income" || record.kind === "loan";
  return (
    <span className={incoming ? "text-green" : "text-red"}>
      {incoming ? "+" : "−"}
      {peso(record.amount)}
    </span>
  );
}

// Saved records have a sourceName. Sample records use a sample institution.
const sourceOf = (record) => record.sourceName || institutions[record.institutionId]?.name || "Own record";

// Installments that are not due yet are on the Debts and loans page, not in the history.
// deleteAction is only for a business's own saved records.
export function RecordsTable({ records, limit, deleteAction }) {
  const [kind, setKind] = useState("all");
  const [search, setSearch] = useState("");
  const usedKinds = Object.entries(kinds).filter(([value]) => records.some((r) => r.kind === value));
  const term = search.trim().toLowerCase();

  const matches = records.filter((r) => {
    if (r.payment === "Upcoming" || (kind !== "all" && r.kind !== kind)) return false;
    const text = `${r.description} ${r.category} ${sourceOf(r)} ${r.verification}`;
    return text.toLowerCase().includes(term);
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-2">
          {[["all", "All transactions"], ...usedKinds].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
              className={`min-h-9 rounded-full border px-3 text-sm ${
                kind === value ? "border-periwinkle bg-periwinkle font-semibold text-white" : "border-grey hover:border-navy"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search transactions"
          placeholder="Search transactions"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="field mt-0 sm:w-56"
        />
      </div>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Transactions">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Source</th>
              <th>Category</th>
              <th className="text-right">Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {matches.slice(0, limit).map((record) => (
              <tr key={record.id}>
                <td className="whitespace-nowrap">{formatDate(record.date)}</td>
                <td className="min-w-36 wrap-anywhere">
                  {record.description}
                  <div>
                    <MsmeDisputeAction record={record} />
                  </div>
                  {record.loanLender && <span className="block text-sm text-muted">Related loan: {record.loanLender}</span>}
                  {record.referenceNo && <span className="block text-sm break-all text-muted">Reference: {record.referenceNo}</span>}
                  {deleteAction && record.source === "self" && (
                    <RecordAction
                      action={deleteAction}
                      hidden={{ id: record.id }}
                      label="Delete"
                      about={`${record.description}, ${formatDate(record.date)}`}
                      confirm={`Delete "${record.description}"? You can't undo this.`}
                      className="text-link min-h-9"
                    />
                  )}
                </td>
                <td className="min-w-28 wrap-anywhere">
                  {record.sourceName || <InstitutionName id={record.institutionId} />}
                </td>
                <td>{record.category}</td>
                <td className="text-right font-semibold whitespace-nowrap tabular-nums">
                  <Amount record={record} />
                </td>
                <td>
                  <Badge>{record.verification}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {matches.length === 0 && (
        <p className="px-4 py-8 text-center text-muted">No transactions match. Try another type or search word.</p>
      )}
    </>
  );
}
