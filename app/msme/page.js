"use client";

import Link from "next/link";
import { CashFlowChart } from "@/components/cash-flow-chart";
import { useMyBusiness } from "@/components/demo-state";
import { RecordsTable } from "@/components/records-table";
import { Badge, InstitutionName, PageTitle, SectionHeader, StatCard } from "@/components/ui";
import { formatDate, pesoWhole } from "@/lib/format";
import { consentStatus, monthlyCashFlow, outstandingDebt } from "@/lib/records";
import { activities, AS_OF, consents, DEMO_MSME, institutions } from "@/lib/sample-data";

const disputeTitles = {
  open: (name) => `You disputed a ${name} record`,
  corrected: (name) => `${name} corrected a record`,
  kept: (name) => `${name} kept a record`,
};

function ScoreCard({ msme }) {
  const { value, grade, label } = msme.score;
  return (
    <section className="rounded-lg bg-navy p-6 text-white" aria-labelledby="score-title">
      <h2 id="score-title" className="font-semibold">
        Financial Reliability Score
      </h2>
      <div className="mt-3 flex items-end justify-between gap-4">
        <p>
          <span className="text-5xl font-bold">{value}</span> <span className="text-lg text-white/75">/100</span>
        </p>
        <p className="text-right">
          <span className="block text-2xl font-bold">Grade {grade}</span>
          <span className="text-white/85">{label}</span>
        </p>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
        <div
          className="score-fill h-full origin-left bg-gold"
          style={{ "--from": (msme.previousScore ?? 0) / 100, "--to": value / 100 }}
        />
      </div>
      <p className="mt-3 text-sm text-white/85">
        {msme.previousScore ? `Up from ${msme.previousScore} after a record was corrected.` : "Sample score."}
      </p>
    </section>
  );
}

function Change({ now, before }) {
  const percent = Math.round(((now - before) / before) * 100);
  return (
    <p className="text-sm text-muted">
      {percent >= 0 ? "+" : "−"}
      {Math.abs(percent)}% from last month
    </p>
  );
}

export default function MsmeDashboard() {
  const { msme, records } = useMyBusiness();
  const months = monthlyCashFlow(records);
  const [lastMonth, thisMonth] = months.slice(-2);
  const debt = outstandingDebt(records);

  const disputeUpdates = records
    .filter((r) => r.dispute)
    .map((r) => ({
      date: AS_OF,
      title: disputeTitles[r.dispute.status](institutions[r.institutionId].name),
      detail: `Installment due ${formatDate(r.date)}`,
    }));

  return (
    <>
      <PageTitle title="Good day, Juan">Here is how {msme.name} is doing as of {formatDate(AS_OF)}.</PageTitle>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
        <div className="md:col-span-2 xl:col-span-1">
          <ScoreCard msme={msme} />
        </div>
        <StatCard label="Net cash flow this month" value={pesoWhole(thisMonth.net)}>
          <Change now={thisMonth.net} before={lastMonth.net} />
        </StatCard>
        <StatCard
          label="Total outstanding debt"
          value={pesoWhole(debt.total)}
          action={
            <Link href="/msme/debts" className="text-link">
              View debts
            </Link>
          }
        >
          Across {debt.institutions} institutions
        </StatCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_20.5rem]">
        <div className="min-w-0 space-y-5">
          <section className="panel p-5">
            <SectionHeader title="Financial overview" />
            <div className="mt-4 grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
              <dl className="grid grid-cols-1 gap-4 self-start rounded-md bg-canvas p-4 sm:grid-cols-3 lg:grid-cols-1">
                {[
                  ["Income this month", "income"],
                  ["Expenses this month", "expenses"],
                  ["Net cash flow", "net"],
                ].map(([label, key]) => (
                  <div key={key}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd>
                      <span className="text-xl font-bold tabular-nums">{pesoWhole(thisMonth[key])}</span>
                      <Change now={thisMonth[key]} before={lastMonth[key]} />
                    </dd>
                  </div>
                ))}
              </dl>
              <CashFlowChart months={months} />
            </div>
          </section>

          <section className="panel overflow-hidden">
            <SectionHeader
              title="Transaction history"
              className="p-4"
              action={
                <Link href="/msme/transactions" className="text-link">
                  View all
                </Link>
              }
            />
            <RecordsTable records={records} limit={7} />
          </section>

          <section className="panel-muted p-5">
            <SectionHeader
              title="Keep proof with your records"
              description="Add receipts and other documents. For now, only the file name is listed."
              className="items-center"
              action={
                <Link href="/msme/documents" className="btn-primary">
                  Add a document
                </Link>
              }
            />
          </section>
        </div>

        <div className="space-y-5">
          <section className="panel p-5">
            <SectionHeader
              title="Connected institutions"
              action={
                <Link href="/msme/accounts" className="text-link">
                  View all
                </Link>
              }
            />
            <ul className="mt-3 divide-y divide-grey/60">
              {consents
                .filter((c) => c.msmeId === DEMO_MSME)
                .map((c) => (
                  <li key={c.institutionId} className="flex items-center justify-between gap-2 py-3 text-sm">
                    <InstitutionName id={c.institutionId} />
                    <span className="text-right">
                      <Badge>{consentStatus(c.expires, AS_OF)}</Badge>
                      <span className="mt-1 block text-xs text-muted">Ends {formatDate(c.expires)}</span>
                    </span>
                  </li>
                ))}
            </ul>
          </section>

          <section className="panel-muted p-5">
            <SectionHeader title="Recent activity" description="Includes who viewed your profile." />
            <ul className="mt-4 space-y-4 border-l-2 border-grey pl-4 text-sm">
              {[...disputeUpdates, ...activities].map((item) => (
                <li key={item.date + item.title}>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-muted">{item.detail}</p>
                  <p className="text-xs text-muted">{formatDate(item.date)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
