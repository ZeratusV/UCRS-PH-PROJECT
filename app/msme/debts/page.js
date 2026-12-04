"use client";

import { useMyBusiness } from "@/components/demo-state";
import { CicDisputeNote } from "@/components/cic-dispute-note";
import { MsmeDisputeAction } from "@/components/dispute-actions";
import { Badge, InstitutionName, PageTitle } from "@/components/ui";
import { formatDate, peso, pesoWhole } from "@/lib/format";
import { outstandingDebt } from "@/lib/records";
import { loans } from "@/lib/sample-data";

export default function DebtsPage() {
  const { msme, records } = useMyBusiness();
  return (
    <>
      <PageTitle title="Debts and loans">
        If a payment you made is marked as missed, dispute it.
      </PageTitle>
      <div className="space-y-6">
        {loans
          .filter((loan) => loan.msmeId === msme.id)
          .map((loan) => {
            const installments = records
              .filter((r) => r.loanId === loan.id && r.kind === "repayment")
              .sort((a, b) => a.date.localeCompare(b.date));
            return (
              <section key={loan.id} className="panel overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight">
                      <InstitutionName id={loan.institutionId} />
                    </h2>
                    <p className="mt-2 text-muted">
                      {loan.purpose}. {pesoWhole(loan.principal)} released on {formatDate(loan.released)}.
                    </p>
                  </div>
                  <p className="sm:text-right">
                    <span className="block text-sm text-muted">Left to pay</span>
                    <strong className="text-2xl tabular-nums">{pesoWhole(outstandingDebt(installments).total)}</strong>
                  </p>
                </div>
                <div className="relative overflow-x-auto border-t border-grey" tabIndex={0} role="region" aria-label={`${loan.purpose} installments`}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Due date</th>
                        <th className="text-right">Amount</th>
                        <th>Payment</th>
                        <th>Record status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {installments.map((record) => (
                        <tr key={record.id}>
                          <td className="whitespace-nowrap">{formatDate(record.date)}</td>
                          <td className="text-right tabular-nums">{peso(record.amount)}</td>
                          <td>
                            {record.payment === "Missed" ? <Badge>Missed</Badge> : record.payment}
                            <div>
                              <MsmeDisputeAction record={record} />
                            </div>
                          </td>
                          <td>
                            <Badge>{record.verification}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
      </div>
      <CicDisputeNote />
    </>
  );
}
