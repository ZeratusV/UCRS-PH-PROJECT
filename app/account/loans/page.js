import { addLoan, deleteLoan } from "@/app/record-actions";
import { LoanList } from "@/components/loan-list";
import { LoanForm, PaymentForm, RecordAction } from "@/components/record-forms";
import { PageTitle } from "@/components/ui";
import { getConsentsForMsme, getLoans, todayInManila } from "@/lib/account-data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Loans" };

// Payments on a lender's record can be changed only until that record is confirmed or disputed.
const canRecord = (loan, item) => loan.source === "self" || item.verification === "Institution-reported";

export default async function AccountLoans() {
  const account = await requireRole("msme");
  const [loans, consents] = await Promise.all([getLoans(account.id), getConsentsForMsme(account.id)]);
  const today = todayInManila();

  return (
    <>
      <PageTitle title="Loans">
        Add your loans and record your payments. A loan from a connected institution is matched with its record using the
        reference number.
      </PageTitle>
      <details className="panel mb-5 p-5" open={loans.length === 0}>
        <summary className="cursor-pointer text-xl font-bold">Add a loan</summary>
        <div className="mt-5">
          <LoanForm action={addLoan} today={today} institutions={consents.filter((c) => c.status === "granted")} />
        </div>
      </details>
      {loans.length === 0 && <p className="text-muted">You don&apos;t have any loans yet. Use Add a loan above to add one.</p>}
      <LoanList
        loans={loans}
        today={today}
        renderActions={(loan, item, about) =>
          canRecord(loan, item) && <PaymentForm item={item} today={today} about={about} isClaim={loan.source === "institution"} />
        }
        footer={(loan) =>
          loan.source === "self" && (
            <RecordAction
              action={deleteLoan}
              hidden={{ id: loan.id }}
              label="Delete loan"
              about={loan.lender}
              confirm={`Delete the loan from ${loan.lender} and its payments? You can't undo this.`}
              className="text-link min-h-11"
            />
          )
        }
      />
    </>
  );
}
