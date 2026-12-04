"use client";

import { CicDisputeNote } from "@/components/cic-dispute-note";
import { useMyBusiness } from "@/components/demo-state";
import { CicPanel, DtiPanel } from "@/components/external-records";
import { Details, PageTitle, SectionHeader } from "@/components/ui";
import { cic, dti } from "@/lib/external-sample";

export default function ProfilePage() {
  const { msme } = useMyBusiness();
  return (
    <>
      <PageTitle title="Profile" />
      <section className="panel mb-5 p-5">
        <SectionHeader title="Business details" description="Self-reported." className="mb-4" />
        <Details items={[["Business name", msme.name], ["Owner", msme.owner], ["Email", msme.email]]} />
      </section>
      <DtiPanel record={dti[msme.id]} />
      <CicPanel data={cic[msme.id]} />
      <CicDisputeNote />
    </>
  );
}
