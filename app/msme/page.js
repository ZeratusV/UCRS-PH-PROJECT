"use client";

import Link from "next/link";
import { CashFlowChart } from "@/components/cash-flow-chart";
import { useMyBusiness } from "@/components/demo-state";
import { RecordsTable } from "@/components/records-table";
import { Badge, CountUp, InstitutionName, PageTitle, SectionHeader, StatCard } from "@/components/ui";
import { formatDate, formatMonth, pesoWhole } from "@/lib/format";
import { consentStatus, monthlyCashFlow, outstandingDebt } from "@/lib/records";
import { activities, AS_OF, consents, institutions } from "@/lib/sample-data";

const disputeTitles = {
  open: (name) => `You disputed a ${name} record`,
  corrected: (name) => `${name} corrected a record`,
  kept: (name) => `${name} kept a record`,
};

function ScoreCard({ msme, months }) {
  if (!msme.score) {
    return (
      <section className="rounded-lg bg-navy p-6 text-white" aria-labelledby="score-title">
        <h2 id="score-title" className="font-semibold">
          Financial Reliability Score
        </h2>
        <p className="mt-3 text-2xl font-bold">Not enough records</p>
        <p className="mt-3 text-sm text-white/85">
          A score needs records from at least 3 months. You have {months}.
        </p>
      </section>
    );
  }
  const { value, grade, label } = msme.score;
  return (
    <section className="rounded-lg bg-navy p-6 text-white" aria-labelledby="score-title">
      <h2 id="score-title" className="font-semibold">
        Financial Reliability Score
      </h2>
      <div className="mt-3 flex items-end justify-between gap-4">
        <p>
          <span className="text-5xl font-bold">
            <CountUp value={value} from={msme.previousScore ?? 0} />
          </span> <span className="text-lg text-white/75">/100</span>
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
        {msme.previousScore ? `Up from ${msme.previousScore} after a record was corrected.` : null}
      </p>
    </section>
  );
}

function Change({ now, before }) {
  if (!before) return null;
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
  const thisMonth = months.at(-1);
  const lastMonth = months.at(-2);
  // The latest month with records is not always the current one.
  const when = thisMonth.month === AS_OF.slice(0, 7) ? "this month" : `in ${formatMonth(thisMonth.month)}`;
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
      <PageTitle title={`Good day, ${msme.owner.split(" ")[0]}`}>As of {formatDate(AS_OF)}</PageTitle>

      <div className="rise-in grid gap-5 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
        <div className="md:col-span-2 xl:col-span-1">
          <ScoreCard msme={msme} months={months.length} />
        </div>
        <StatCard label={`Net cash flow ${when}`} value={pesoWhole(thisMonth.net)}>
          <Change now={thisMonth.net} before={lastMonth?.net} />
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
                  [`Income ${when}`, "income"],
                  [`Expenses ${when}`, "expenses"],
                  ["Net cash flow", "net"],
                ].map(([label, key]) => (
                  <div key={key}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd>
                      <span className="text-xl font-bold tabular-nums">{pesoWhole(thisMonth[key])}</span>
                      <Change now={thisMonth[key]} before={lastMonth?.[key]} />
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
                .filter((c) => c.msmeId === msme.id)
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
            <SectionHeader title="Recent activity" />
            <ul className="mt-4 space-y-4 border-l-2 border-grey pl-4 text-sm">
              {[...disputeUpdates, ...activities[msme.id]].map((item) => (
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
