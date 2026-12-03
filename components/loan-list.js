import { formatDate, peso } from "@/lib/format";
import { paymentLabels } from "@/lib/options";
import { Badge, Details } from "./ui";

// "renderActions" adds the MSME's or institution's form to an installment. "footer" goes below the loan.
export function LoanList({ loans, today, renderActions, footer }) {
  return loans.map((loan) => (
    <section key={loan.id} className="panel mb-5 p-5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 text-lg font-bold tracking-tight break-words">{loan.lender}</h2>
        <Badge>{loan.verification}</Badge>
      </div>
      <Details
        items={[
          ["Amount borrowed", peso(loan.principal)],
          ["Release date", formatDate(loan.dateReleased)],
          ["Reference number", loan.referenceNo || "None"],
          ...(loan.purpose ? [["Purpose", loan.purpose]] : []),
        ]}
      />
      <details className="mt-4">
        <summary className="text-link cursor-pointer py-2.5">
          {loan.installments.length} {loan.installments.length === 1 ? "installment" : "installments"}
          <span className="sr-only"> for {loan.lender}, released {formatDate(loan.dateReleased)}</span>
        </summary>
        <ul className="divide-y divide-grey/60">
          {loan.installments.map((item) => {
            const about = `${loan.lender}, due ${formatDate(item.dueDate)}`;
            return (
              <li key={item.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{peso(item.amountDue)}</p>
                    <p className="text-sm text-muted">Due {formatDate(item.dueDate)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{item.status === "pending" && item.dueDate >= today ? "Upcoming" : paymentLabels[item.status]}</Badge>
                    {item.status !== "pending" && <Badge>{item.verification}</Badge>}
                  </div>
                </div>
                {item.paidOn && (
                  <p className="mt-1 text-sm">
                    Paid {peso(item.amountPaid)} on {formatDate(item.paidOn)}
                  </p>
                )}
                {item.claimedPaidOn && (
                  <p className="mt-1 text-sm">
                    The business recorded {peso(item.claimedAmount)} on {formatDate(item.claimedPaidOn)}
                  </p>
                )}
                {renderActions(loan, item, about)}
              </li>
            );
          })}
        </ul>
      </details>
      {footer?.(loan)}
    </section>
  ));
}
