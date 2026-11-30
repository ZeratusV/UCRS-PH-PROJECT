import { submitLoan, submitRecord } from "@/app/record-actions";
import { LoanList } from "@/components/loan-list";
import { NoAccess } from "@/components/no-access";
import { InstallmentForm, LoanForm, RecordForm } from "@/components/record-forms";
import { RecordsTable } from "@/components/records-table";
import { PageTitle } from "@/components/ui";
import { getSubmissions, todayInManila } from "@/lib/account-data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Submit records" };

export default async function SubmitRecords({ params }) {
  const account = await requireRole("institution");
  const business = await getSubmissions(account.id, (await params).id);
  if (!business) return <NoAccess />;
  const today = todayInManila();

  return (
    <>
      <PageTitle title={`Submit records for ${business.name}`}>
        The business can confirm or dispute what you submit. Records that match its own are verified automatically.
      </PageTitle>
      <section className="panel mb-5 p-6">
        <h2 className="mb-5 text-xl font-bold">Add a transaction</h2>
        <RecordForm action={submitRecord} today={today} businessId={business.id} loans={business.loans} />
      </section>
      <details className="panel mb-5 p-6">
        <summary className="cursor-pointer text-xl font-bold">Add a loan</summary>
        <div className="mt-5">
          <LoanForm action={submitLoan} today={today} businessId={business.id} />
        </div>
      </details>
      <LoanList
        loans={business.loans}
        today={today}
        renderActions={(loan, item, about) =>
          item.verification !== "Disputed" && <InstallmentForm item={item} today={today} about={about} />
        }
      />
      <section className="panel overflow-hidden">
        <h2 className="p-4 text-lg font-bold">Transactions you submitted</h2>
        {business.records.length === 0 ? (
          <p className="px-4 pb-8 text-muted">You haven&apos;t submitted any transactions yet.</p>
        ) : (
          <RecordsTable records={business.records} />
        )}
      </section>
    </>
  );
}
