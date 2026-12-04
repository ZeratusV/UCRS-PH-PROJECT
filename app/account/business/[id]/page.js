import Link from "next/link";
import { CashFlowChart } from "@/components/cash-flow-chart";
import { NoAccess } from "@/components/no-access";
import { LoanTable, RepaymentHistory, ScoreBreakdown, Sources, SummaryCards } from "@/components/profile";
import { RecordsTable } from "@/components/records-table";
import { Details, PageTitle, SectionHeader } from "@/components/ui";
import { viewBusiness } from "@/lib/account-data";
import { sharedNames } from "@/lib/disclosure";
import { formatTime } from "@/lib/format";
import { idTypes, industries, sizes } from "@/lib/options";
import { monthlyCashFlow } from "@/lib/records";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Business profile" };

export default async function BusinessProfile({ params }) {
  const account = await requireRole("institution");
  const { id } = await params;
  const business = await viewBusiness(account.id, id.slice(0, 36));

  if (!business) return <NoAccess />;

  // A cash flow chart needs both income and expenses.
  const months = business.shared.includes("income") && business.shared.includes("expenses") ? monthlyCashFlow(business.records) : [];
  const sharesRecords = business.shared.includes("income") || business.shared.includes("expenses");
  return (
    <>
      <PageTitle title={business.name}>
        You can see this profile until {formatTime(business.expiresAt)}, unless the business cancels your access sooner. Each
        time you open it, the business sees that you viewed it.
      </PageTitle>
      {/* Opening the report records another view, so it must not load before someone chooses it. */}
      <div className="mb-5 flex flex-wrap gap-3">
        <Link href={`/account/business/${id}/report`} prefetch={false} className="btn-primary">
          Open credit report
        </Link>
        <Link href={`/account/business/${id}/submit`} className="btn-secondary">
          Submit records
        </Link>
      </div>
      <section className="panel mb-5 p-5">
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
      <div className="mb-5 space-y-5">
        <SummaryCards profile={business} />
        <ScoreBreakdown score={business.score} />
        {months.length > 0 && (
          <section className="panel p-5">
            <CashFlowChart months={months.slice(-12)} />
          </section>
        )}
        <RepaymentHistory lenders={business.lenders} />
        <LoanTable loans={business.loans} />
        <Sources sources={business.sources} />
      </div>
      <section className="panel overflow-hidden">
        <SectionHeader title="Income and expenses" className="p-4" />
        {business.records.length === 0 ? (
          <p className="px-4 pb-8 text-muted">{sharesRecords ? "No records have been added." : "Not shared by the business."}</p>
        ) : (
          <RecordsTable records={business.records} />
        )}
      </section>
    </>
  );
}
