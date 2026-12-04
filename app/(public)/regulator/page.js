import { PageTitle, SectionHeader, StatCard } from "@/components/ui";
import { groupFigures, MIN_GROUP, regulator } from "@/lib/external-sample";
import { formatMonth, pesoWhole } from "@/lib/format";

export const metadata = { title: "Regulator view" };

const number = new Intl.NumberFormat("en-PH");

function Bar({ share, index, className = "bg-periwinkle" }) {
  return (
    <div className="h-3 overflow-hidden rounded-full bg-mist" aria-hidden="true">
      <div className={`grow-x h-full ${className}`} style={{ width: `${share * 100}%`, "--i": index }} />
    </div>
  );
}

function GroupTable({ title, label, groups }) {
  return (
    <section className="panel overflow-hidden">
      <SectionHeader title={title} className="p-4" />
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={title}>
        <table className="data-table">
          <thead>
            <tr>
              <th>{label}</th>
              <th className="text-right">MSMEs</th>
              <th className="text-right">Average score</th>
              <th className="text-right">Past due</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => {
              const { name, msmes, average, pastDue } = groupFigures(group);
              return (
                <tr key={name}>
                  <td className="font-semibold">{name}</td>
                  {average === null ? (
                    <td colSpan={3} className="text-right text-muted">
                      Fewer than {MIN_GROUP}
                    </td>
                  ) : (
                    <>
                      <td className="text-right tabular-nums">{number.format(msmes)}</td>
                      <td className="text-right tabular-nums">{average}</td>
                      <td className="text-right tabular-nums">{pastDue}%</td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function RegulatorPage() {
  const { msmes, institutions, scoreSpread, byIndustry, bySize, lending, disputes } = regulator;
  const largestGrade = Math.max(...scoreSpread.map((g) => g.count));
  const largestMonth = Math.max(...lending.map((m) => m.amount));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
      <PageTitle title="Regulator view" />

      <div className="rise-in mb-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="MSMEs" value={number.format(msmes)} />
        <StatCard label="Institutions" value={number.format(institutions)} />
        <StatCard label="Open disputes" value={number.format(disputes.open)} />
        <StatCard label="Resolved disputes" value={number.format(disputes.resolved)}>
          Average {disputes.averageDays} days
        </StatCard>
      </div>

      <div className="space-y-5">
        <section className="panel p-5">
          <SectionHeader title="Score distribution" />
          <ul className="mt-4 space-y-3">
            {scoreSpread.map((g, i) => (
              <li key={g.grade} className="grid grid-cols-[6.5rem_minmax(0,1fr)_7.5rem] items-center gap-3">
                <span className="font-semibold">
                  {g.grade} <span className="font-normal text-muted">{g.label}</span>
                </span>
                <Bar share={g.count / largestGrade} index={i} />
                <span className="text-right text-sm tabular-nums">
                  {number.format(g.count)} ({Math.round((g.count / msmes) * 100)}%)
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <GroupTable title="By industry" label="Industry" groups={byIndustry} />
          <GroupTable title="By business size" label="Size" groups={bySize} />
        </div>

        <section className="panel p-5">
          <SectionHeader title="Lending" description="Loans reported by institutions each month." />
          <ul className="mt-4 space-y-3">
            {lending.map((m, i) => (
              <li key={m.month} className="grid grid-cols-[5.5rem_minmax(0,1fr)_11rem] items-center gap-3">
                <span>{formatMonth(m.month)}</span>
                <Bar share={m.amount / largestMonth} index={i} className="bg-navy" />
                <span className="text-right text-sm tabular-nums">
                  {number.format(m.loans)} loans, {pesoWhole(m.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
