import { formatDate, formatTime, peso } from "@/lib/format";
import { disputeLabels, paymentLabels, recordTypes } from "@/lib/options";
import { Badge } from "./ui";

const asDate = (value) => formatDate(value);
const asMoney = (value) => peso(value);

const RECORDS = { transaction: "Transaction", loan: "Loan", repayment: "Payment" };

// How each saved value appears in the change history.
const FIELDS = {
  record: ["Record", String],
  type: ["Type", (value) => recordTypes[value].label],
  amount: ["Amount", asMoney],
  date: ["Date", asDate],
  lender: ["Lender", String],
  principal: ["Amount borrowed", asMoney],
  dateReleased: ["Release date", asDate],
  status: ["Result", (value) => paymentLabels[value]],
  paidOn: ["Payment date", asDate],
  amountPaid: ["Amount paid", asMoney],
  claimedPaidOn: ["Business's payment date", asDate],
  claimedAmount: ["Business's payment amount", asMoney],
};

// Works for disputes and for records waiting to be reviewed.
export function describeRecord(item) {
  if (item.recordType === "transaction") return `${recordTypes[item.type].label}, ${peso(item.amount)}, on ${formatDate(item.date)}`;
  if (item.recordType === "loan") return `${peso(item.principal)} loan released on ${formatDate(item.dateReleased)}`;
  return `${peso(item.amountDue)} installment due on ${formatDate(item.dueDate)}: ${paymentLabels[item.paymentStatus ?? item.status]}`;
}

export function ChangeHistory({ changes }) {
  if (changes.length === 0) return null;
  return (
    <ul className="divide-y divide-grey/60 text-sm">
      {changes.map((change) => {
        const [label, show] = FIELDS[change.field];
        return (
          <li key={change.id} className="py-3 break-words">
            <p>
              <strong>{label}:</strong> {change.before === null ? "None" : show(change.before)} changed to{" "}
              {change.after === null ? "None" : show(change.after)}
            </p>
            <p className="text-muted">
              {RECORDS[change.recordType]}, {change.changedBy}, {formatTime(change.changedAt, true)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

// children holds the institution's forms while the dispute is open.
export function Dispute({ dispute, party, changes, children }) {
  return (
    <li className="py-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 font-semibold break-words">{party}</h3>
        <Badge>{disputeLabels[dispute.status]}</Badge>
      </div>
      <p className="mt-1 break-words">{describeRecord(dispute)}</p>
      {dispute.loanReference && <p className="text-sm break-all text-muted">Loan reference: {dispute.loanReference}</p>}
      <p className="mt-3 max-w-[70ch] break-words">
        <strong>{dispute.openedBy === "system" ? "Opened automatically:" : "Reason from the business:"}</strong> {dispute.reason}
      </p>
      <p className="text-sm text-muted">Opened {formatTime(dispute.createdAt, true)}</p>
      {dispute.resolvedAt && (
        <>
          {dispute.note && (
            <p className="mt-3 max-w-[70ch] break-words">
              <strong>{dispute.status === "closed" ? "Note:" : `Note from ${dispute.institutionName}:`}</strong> {dispute.note}
            </p>
          )}
          <p className="text-sm text-muted">
            {disputeLabels[dispute.status]} {formatTime(dispute.resolvedAt, true)}
          </p>
        </>
      )}
      {changes.length > 0 && (
        <details className="mt-2">
          <summary aria-label={`Change history: ${describeRecord(dispute)}`} className="text-link cursor-pointer py-2.5">
            Change history
          </summary>
          <ChangeHistory changes={changes} />
        </details>
      )}
      {children}
    </li>
  );
}
