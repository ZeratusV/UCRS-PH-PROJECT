import { LoanTable, RepaymentHistory, ScoreBreakdown, Sources, SummaryCards } from "@/components/profile";
import { NoAccess } from "@/components/no-access";
import { PrintButton } from "@/components/print-button";
import { Details, PageTitle, SectionHeader } from "@/components/ui";
import { todayInManila, viewBusiness } from "@/lib/account-data";
import { sharedNames } from "@/lib/disclosure";
import { formatDate, formatMonth, peso } from "@/lib/format";
import { idTypes, industries, sizes } from "@/lib/options";
import { monthlyCashFlow } from "@/lib/records";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Credit report" };

export default async function CreditReport({ params }) {
  const account = await requireRole("institution");
  // This checks consent and records a view, the same way opening the profile does.
  const business = await viewBusiness(account.id, (await params).id);
  if (!business) return <NoAccess />;
  const sharesCashFlow = business.shared.includes("income") && business.shared.includes("expenses");
  const months = sharesCashFlow ? monthlyCashFlow(business.records).slice(-6) : [];

  return (
    <div className="report">
      <div className="mb-6 print:hidden">
        <PrintButton />
      </div>
      <PageTitle title={`Credit report for ${business.name}`}>
        Prepared for {account.name} on {formatDate(todayInManila())}. This report comes from a student prototype and isn&apos;t an
        official credit report. Its information has not been independently checked.
      </PageTitle>
      <div className="space-y-5">
        <section className="panel p-5 print:[&_dl]:grid-cols-3">
          <SectionHeader title="Business details" className="mb-4" />
          <Details
            items={[
              ["Owner", business.ownerName],
              [idTypes[business.idType], business.idNumber],
              ["Industry", industries[business.industry]],
              ["Size", sizes[business.size]],
              ["Years in business", business.yearsOperating],
              ["Shared with you", sharedNames(business.shared).join(", ")],
            ]}
          />
        </section>
        <SummaryCards profile={business} />
        <ScoreBreakdown score={business.score} />
        <div className="grid items-start gap-5 print:grid-cols-2 print:gap-3">
          <section className="panel min-w-0 overflow-hidden">
            <SectionHeader title="Monthly cash flow" className="p-4" />
            {months.length === 0 ? (
              <p className="px-4 pb-8 text-muted">{sharesCashFlow ? "No records have been added." : "Not shared by the business."}</p>
            ) : (
              <div className="relative overflow-x-auto print:overflow-visible" tabIndex={0} role="region" aria-label="Monthly cash flow">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Income</th>
                      <th>Expenses</th>
                      <th>Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((m) => (
                      <tr key={m.month}>
                        <td>
                          {formatMonth(m.month)} {m.month.slice(0, 4)}
                        </td>
                        <td>{peso(m.income)}</td>
                        <td>{peso(m.expenses)}</td>
                        <td>{peso(m.net)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <div className="grid min-w-0 gap-5 print:gap-3">
            <RepaymentHistory lenders={business.lenders} />
            <Sources sources={business.sources} />
          </div>
        </div>
        <LoanTable loans={business.loans} />
      </div>
    </div>
  );
}
