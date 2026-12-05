"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useDemo } from "@/components/demo-state";
import { CicPanel, DtiPanel } from "@/components/external-records";
import { PrintButton } from "@/components/print-button";
import { Details, PageTitle, SectionHeader } from "@/components/ui";
import { cic, dti } from "@/lib/external-sample";
import { formatDate, pesoWhole } from "@/lib/format";
import { consentStatus, outstandingDebt } from "@/lib/records";
import { AS_OF, consents, institutions } from "@/lib/sample-data";

export default function SampleReport() {
  const { id } = useParams();
  const { msmes, records, me } = useDemo();
  const msme = msmes.find((m) => m.id === id);
  const consent = consents.find((c) => c.msmeId === id && c.institutionId === me.institutionId);
  // The same rule as the real report: only while the business's consent is active.
  if (!msme || !dti[id] || !consent || consentStatus(consent.expires, AS_OF) === "Expired") {
    return (
      <>
        <PageTitle title="You don't have access to this business" />
        <Link href="/institution" className="btn-secondary">
          Back to businesses
        </Link>
      </>
    );
  }
  const owed = outstandingDebt(records.filter((r) => r.msmeId === id && r.institutionId === me.institutionId)).total;

  return (
    <>
      <div className="mb-6 print:hidden">
        <PrintButton />
      </div>
      <PageTitle title={`Credit report for ${msme.name}`}>
        Prepared for {institutions[me.institutionId].name} on {formatDate(AS_OF)}.
      </PageTitle>
      <section className="panel mb-5 p-5">
        <SectionHeader title="CreditReady summary" className="mb-4" />
        <Details
          items={[
            ["Financial Reliability Score", msme.score ? `${msme.score.value} (${msme.score.grade}, ${msme.score.label})` : "Not enough records"],
            [`Owed to ${institutions[me.institutionId].name}`, pesoWhole(owed)],
            ["Consent ends", formatDate(consent.expires)],
          ]}
        />
      </section>
      <DtiPanel record={dti[id]} />
      <CicPanel data={cic[id]} />
    </>
  );
}
