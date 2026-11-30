"use client";

import Link from "next/link";
import { useState } from "react";
import { useDemo } from "@/components/demo-state";
import { Badge, FilterCards, PageTitle } from "@/components/ui";
import { formatDate, pesoWhole } from "@/lib/format";
import { consentStatus, outstandingDebt } from "@/lib/records";
import { AS_OF, consents, DEMO_INSTITUTION } from "@/lib/sample-data";

export default function InstitutionDashboard() {
  const { msmes, records } = useDemo();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const rows = consents
    .filter((c) => c.institutionId === DEMO_INSTITUTION)
    .map(({ msmeId, expires }) => {
      const own = records.filter((r) => r.msmeId === msmeId && r.institutionId === DEMO_INSTITUTION);
      return {
        ...msmes.find((m) => m.id === msmeId),
        expires,
        status: consentStatus(expires, AS_OF),
        debt: outstandingDebt(own).total,
        disputes: own.filter((r) => r.dispute?.status === "open").length,
      };
    });
  const openDisputes = rows.reduce((sum, row) => sum + row.disputes, 0);
  const shown = rows.filter(
    (row) => (filter === "All" || row.status === filter) && row.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <>
      <PageTitle title="Connected MSMEs">
        Businesses that gave you consent. You can&apos;t see a score after consent expires.
      </PageTitle>

      {openDisputes > 0 && (
        <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border-l-4 border-red bg-white p-5">
          <h2 className="font-semibold">
            {openDisputes} {openDisputes === 1 ? "dispute needs" : "disputes need"} your review
          </h2>
          <Link href="/institution/records" className="btn-gold">
            Review disputes
          </Link>
        </section>
      )}

      <FilterCards
        label="Filter by consent"
        value={filter}
        onChange={setFilter}
        options={["All", "Active", "Expiring soon", "Expired"].map((option) => [
          option,
          rows.filter((row) => option === "All" || row.status === option).length,
        ])}
      />

      <section className="panel overflow-hidden">
        <div className="p-4">
          <input
            type="search"
            aria-label="Search MSMEs"
            placeholder="Search MSMEs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="field mt-0 sm:max-w-xs"
          />
        </div>
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Connected MSMEs">
          <table className="data-table">
            <thead>
              <tr>
                <th>MSME</th>
                <th>Consent</th>
                <th>Score</th>
                <th className="text-right">Owed to you</th>
                <th className="text-right">Open disputes</th>
                <th>Consent ends</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold">{row.name}</td>
                  <td>
                    <Badge>{row.status}</Badge>
                  </td>
                  <td className="whitespace-nowrap">
                    {row.status === "Expired" ? (
                      <span className="text-muted">Not available</span>
                    ) : (
                      <>
                        <strong>{row.score.value}</strong> ({row.score.grade}, {row.score.label})
                      </>
                    )}
                  </td>
                  <td className="text-right tabular-nums">{pesoWhole(row.debt)}</td>
                  <td className="text-right tabular-nums">{row.disputes}</td>
                  <td className="whitespace-nowrap">{formatDate(row.expires)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && (
          <p className="px-4 py-8 text-center text-muted">No MSMEs match. Try another filter or name.</p>
        )}
      </section>
    </>
  );
}
