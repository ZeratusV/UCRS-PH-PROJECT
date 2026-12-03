"use client";

import { useState } from "react";
import { useMyBusiness } from "@/components/demo-state";
import { RecordsTable } from "@/components/records-table";
import { Badge, InstitutionName, PageTitle, SectionHeader } from "@/components/ui";
import { formatDate, pesoWhole } from "@/lib/format";
import { consentStatus, outstandingDebt } from "@/lib/records";
import { AS_OF, consents, DEMO_MSME, institutions } from "@/lib/sample-data";

const myConsents = consents.filter((c) => c.msmeId === DEMO_MSME);

export default function AccountsPage() {
  const { records } = useMyBusiness();
  const [selected, setSelected] = useState(myConsents[0].institutionId);
  const from = (id) => records.filter((r) => r.institutionId === id);

  return (
    <>
      <PageTitle title="Connected accounts">
        Choose an institution to see your transactions, debts and repayments with it. Consent lasts two years.
      </PageTitle>
      <div role="group" aria-label="Institutions" className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {myConsents.map(({ institutionId, expires }) => (
          <button
            key={institutionId}
            type="button"
            aria-pressed={selected === institutionId}
            onClick={() => setSelected(institutionId)}
            className={`rounded-lg border bg-white p-4 text-left ${
              selected === institutionId ? "border-periwinkle ring-1 ring-periwinkle" : "border-grey hover:border-navy"
            }`}
          >
            <span className="flex items-center justify-between gap-2 font-semibold">
              <InstitutionName id={institutionId} />
              <Badge>{consentStatus(expires, AS_OF)}</Badge>
            </span>
            <span className="mt-3 block text-sm text-muted">{institutions[institutionId].type}</span>
            <span className="block text-sm text-muted">Consent ends {formatDate(expires)}</span>
            <span className="mt-2 block text-sm">
              Left to pay: <strong className="tabular-nums">{pesoWhole(outstandingDebt(from(institutionId)).total)}</strong>
            </span>
          </button>
        ))}
      </div>
      <section className="panel overflow-hidden">
        <SectionHeader title={`Records with ${institutions[selected].name}`} className="p-4" />
        <RecordsTable key={selected} records={from(selected)} />
      </section>
    </>
  );
}
