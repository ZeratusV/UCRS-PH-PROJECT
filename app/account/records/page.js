import { addRecord, deleteRecord } from "@/app/record-actions";
import { RecordForm } from "@/components/record-forms";
import { RecordsTable } from "@/components/records-table";
import { PageTitle, SectionHeader } from "@/components/ui";
import { getConsentsForMsme, getLoans, getRecords, todayInManila } from "@/lib/account-data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Records" };

export default async function AccountRecords() {
  const account = await requireRole("msme");
  const [records, loans, consents] = await Promise.all([getRecords(account.id), getLoans(account.id), getConsentsForMsme(account.id)]);

  return (
    <>
      <PageTitle title="Records">
        Add your income and expenses. They start as self-reported. If one matches an institution&apos;s record, only the
        institution&apos;s version is shown and counted.
      </PageTitle>
      <section className="panel mb-5 p-5">
        <SectionHeader title="Add a record" className="mb-5" />
        <RecordForm
          action={addRecord}
          today={todayInManila()}
          institutions={consents.filter((c) => c.status === "granted")}
          loans={loans}
        />
      </section>
      <section className="panel overflow-hidden">
        <SectionHeader title="Your records" className="p-4" />
        {records.length === 0 ? (
          <p className="px-4 pb-8 text-muted">There are no records yet. Use the form above to add one.</p>
        ) : (
          <RecordsTable records={records} deleteAction={deleteRecord} />
        )}
      </section>
    </>
  );
}
