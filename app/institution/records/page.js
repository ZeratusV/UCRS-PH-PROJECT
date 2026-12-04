"use client";

import { useState } from "react";
import { useDemo } from "@/components/demo-state";
import { InstitutionReviewAction, SubmissionReview } from "@/components/dispute-actions";
import { Badge, FilterCards, PageTitle, SectionHeader } from "@/components/ui";
import { formatDate, peso } from "@/lib/format";

export default function RecordReviewPage() {
  const { msmes, records, submissions, me } = useDemo();
  const [filter, setFilter] = useState("All");

  const own = records.filter(
    (r) => r.institutionId === me.institutionId && r.kind === "repayment" && r.payment !== "Upcoming",
  );
  const submitted = submissions.filter((s) => s.verifier === me.institutionId);
  const shown = own.filter((r) => filter === "All" || r.verification === filter);

  return (
    <>
      <PageTitle title="Record review">
        Loan payments you reported. If an MSME disputes one, correct it or keep it and explain why.
      </PageTitle>
      {submitted.length > 0 && (
        <section className="panel mb-5 p-5">
          <SectionHeader title="Submitted for verification" />
          <ul className="divide-y divide-grey/60">
            {submitted.map((submission) => (
              <SubmissionReview key={submission.id} submission={submission} />
            ))}
          </ul>
        </section>
      )}
      <FilterCards
        label="Filter by record status"
        value={filter}
        onChange={setFilter}
        options={["All", "Disputed", "Institution-reported", "Verified"].map((option) => [
          option,
          own.filter((r) => option === "All" || r.verification === option).length,
        ])}
      />
      <section className="panel overflow-hidden">
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Loan payment records">
          <table className="data-table">
            <thead>
              <tr>
                <th>MSME</th>
                <th>Due date</th>
                <th className="text-right">Amount</th>
                <th>Payment</th>
                <th>Record status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((record) => (
                <tr key={record.id}>
                  <td>
                    <span className="font-semibold">{msmes.find((m) => m.id === record.msmeId).name}</span>
                    <div>
                      <InstitutionReviewAction record={record} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap">{formatDate(record.date)}</td>
                  <td className="text-right tabular-nums">{peso(record.amount)}</td>
                  <td>{record.payment === "Missed" ? <Badge>Missed</Badge> : record.payment}</td>
                  <td>
                    <Badge>{record.verification}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && <p className="px-4 py-8 text-center text-muted">No records have this status.</p>}
      </section>
    </>
  );
}
