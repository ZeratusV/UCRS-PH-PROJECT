"use client";

import { useMyBusiness } from "@/components/demo-state";
import { RecordsTable } from "@/components/records-table";
import { PageTitle } from "@/components/ui";

export default function TransactionsPage() {
  const { records } = useMyBusiness();
  return (
    <>
      <PageTitle title="Transaction history">
        Your records and the ones institutions reported. The status shows where each record stands.
      </PageTitle>
      <section className="panel overflow-hidden pt-4">
        <RecordsTable records={records} />
      </section>
    </>
  );
}
