import { formatDate, peso } from "@/lib/format";
import { Badge, CountUp, Details, SectionHeader, StatCard } from "./ui";

// The MSME's profile, the institution's view and the printed report all use these sections.

const isUnpaid = (item) => item.status === "pending" || item.status === "missed";
const isLeft = (loan) => loan.installments.filter(isUnpaid).reduce((total, item) => total + item.amountDue, 0);

export function ScoreCard({ score }) {
  return (
    <section className="rounded-lg bg-navy p-6 text-white print:border print:border-navy print:bg-white print:text-navy">
      <h2 className="font-semibold">Financial Reliability Score</h2>
      {score.value === null ? (
        <>
          <p className="mt-3 text-2xl font-bold">No score yet</p>
          <p className="mt-1 text-sm">{score.reason}</p>
        </>
      ) : (
        <>
          <div className="mt-3 flex items-end justify-between gap-4">
            <p>
              <span className="text-5xl font-bold">
                <CountUp value={score.value} />
              </span> <span className="text-lg">/100</span>
            </p>
            <p className="text-right">
              <span className="block text-2xl font-bold">Grade {score.grade}</span>
              {score.label}
            </p>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
            <div className="score-fill h-full origin-left bg-gold" style={{ "--from": 0, "--to": score.value / 100 }} />
          </div>
          {score.limitedHistory && <p className="mt-3 font-semibold">Limited credit history</p>}
        </>
      )}
      <p className="mt-3 text-sm">This is a student prototype. Don&apos;t use this score for real lending decisions.</p>
    </section>
  );
}

export function SummaryCards({ profile }) {
  const { score, outstanding, reliability } = profile;
  return (
    <div className="rise-in grid gap-5 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr] print:grid-cols-[1.6fr_1fr_1fr]">
      <div className="md:col-span-2 xl:col-span-1 print:col-span-1">
        <ScoreCard score={score} />
      </div>
      <StatCard label="Total outstanding debt" value={peso(outstanding)}>
        Unpaid installments on all recorded loans
      </StatCard>
      <StatCard label="Data reliability" value={reliability.label}>
        {reliability.verified} of {reliability.total} {reliability.total === 1 ? "record is" : "records are"} verified (
        {reliability.percent}%)
      </StatCard>
    </div>
  );
}

export function ScoreBreakdown({ score, showTips = false }) {
  if (score.value === null) return null;
  return (
    <section className="panel p-5">
      <SectionHeader
        title="Score breakdown"
        description={
          score.factors.some((f) => f.points === null) &&
          "Factors that can't be measured are left out, and the rest are scaled to 100."
        }
      />
      <div className="mt-4 space-y-6">
        {score.groups.map((group) => (
          <div key={group.key} className="break-inside-avoid">
            <div className="flex items-baseline justify-between gap-3 border-b border-grey pb-1">
              <h3 className="text-base font-bold tracking-tight">{group.label}</h3>
              <p className="font-bold whitespace-nowrap tabular-nums">
                {group.points === null ? "Not measured" : `${group.points}/${group.max}`}
              </p>
            </div>
            <ul className="mt-3 grid gap-x-8 gap-y-5 md:grid-cols-2 print:grid-cols-2">
              {score.factors
                .filter((f) => f.group === group.key)
                .map((factor) => (
                  <li key={factor.key} className="min-w-0 break-inside-avoid" style={{ "--i": score.factors.indexOf(factor) }}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="font-semibold">{factor.label}</h4>
                      <p className="font-semibold whitespace-nowrap tabular-nums">
                        {factor.points === null ? "Not measured" : `${factor.points}/${factor.max}`}
                      </p>
                    </div>
                    {factor.points !== null && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-grey" aria-hidden="true">
                        <div className="grow-x h-full bg-periwinkle" style={{ width: `${(factor.points / factor.max) * 100}%` }} />
                      </div>
                    )}
                    <p className="mt-2 text-sm break-words text-muted">{factor.explanation}</p>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {showTips && (
        <div className="mt-6 border-t border-grey pt-5">
          <h3 className="font-bold">Ways to improve</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {score.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Table({ title, headings, rows, empty }) {
  return (
    <section className="panel overflow-hidden">
      <SectionHeader title={title} className="p-4" />
      {rows.length === 0 ? (
        <p className="px-4 pb-8 text-muted">{empty}</p>
      ) : (
        <div className="relative overflow-x-auto print:overflow-visible" tabIndex={0} role="region" aria-label={title}>
          <table className="data-table">
            <thead>
              <tr>
                {headings.map((heading) => (
                  <th key={heading}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, cells }) => (
                <tr key={key} className="break-inside-avoid">
                  {cells.map((cell, i) => (
                    <td key={headings[i]}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function RepaymentHistory({ lenders }) {
  return (
    <Table
      title="Repayment history by lender"
      headings={["Lender", "Paid on time", "Paid late", "Missed", "Not reported"]}
      empty="No institution has reported a loan."
      rows={lenders.map((row, i) => ({ key: i, cells: [<div key="lender" className="min-w-24 wrap-anywhere">{row.lender}</div>, row.onTime, row.late, row.missed, row.upcoming] }))}
    />
  );
}

export function LoanTable({ loans }) {
  return (
    <Table
      title="Debts and loans"
      headings={["Lender", "Released", "Borrowed", "Left to pay", "Reported by", "Status"]}
      empty="No loans have been added."
      rows={loans.map((loan) => ({
        key: loan.id,
        cells: [
          <div key="lender" className="min-w-32 wrap-anywhere">
            <span className="font-semibold">{loan.lender}</span>
            {loan.referenceNo && <span className="block text-muted">{loan.referenceNo}</span>}
            {loan.purpose && <span className="block text-muted">{loan.purpose}</span>}
          </div>,
          loan.dateReleased ? formatDate(loan.dateReleased) : "Not shared",
          loan.principal === null ? "Not shared" : peso(loan.principal),
          peso(isLeft(loan)),
          loan.source === "self" ? "The business" : "Lender",
          <Badge key="status">{loan.verification}</Badge>,
        ],
      }))}
    />
  );
}

export function Sources({ sources }) {
  return (
    <section className="panel p-5">
      <SectionHeader title="Data sources" className="mb-4" />
      {sources.length === 0 ? (
        <p className="text-muted">No records have been added.</p>
      ) : (
        <Details items={sources.map(({ name, count }) => [name, `${count} ${count === 1 ? "record" : "records"}`])} />
      )}
    </section>
  );
}
