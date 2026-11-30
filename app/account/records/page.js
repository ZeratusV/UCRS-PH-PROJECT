import { deleteRecord } from "@/app/actions";
import { AddRecordForm } from "@/components/account-forms";
import { RecordsTable } from "@/components/records-table";
import { PageTitle } from "@/components/ui";
import { getRecords, todayInManila } from "@/lib/account-data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Records" };

export default async function AccountRecords() {
  const account = await requireRole("msme");
  const records = await getRecords(account.id);

  return (
    <>
      <PageTitle title="Records">Add your income and expenses. Each one is marked as self-reported.</PageTitle>
      <section className="panel mb-5 p-6">
        <h2 className="mb-5 text-xl font-bold">Add a record</h2>
        <AddRecordForm today={todayInManila()} />
      </section>
      <section className="panel overflow-hidden">
        <h2 className="p-4 text-lg font-bold">Your records</h2>
        {records.length === 0 ? (
          <p className="px-4 pb-8 text-muted">You haven&apos;t added any records yet. Use the form above to add one.</p>
        ) : (
          <RecordsTable records={records} deleteAction={deleteRecord} />
        )}
      </section>
    </>
  );
}
