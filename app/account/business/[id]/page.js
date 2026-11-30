import Link from "next/link";
import { CashFlowChart } from "@/components/cash-flow-chart";
import { RecordsTable } from "@/components/records-table";
import { Details, PageTitle } from "@/components/ui";
import { viewBusiness } from "@/lib/account-data";
import { formatTime } from "@/lib/format";
import { idTypes, industries, sizes } from "@/lib/options";
import { monthlyCashFlow } from "@/lib/records";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Business profile" };

export default async function BusinessProfile({ params }) {
  const account = await requireRole("institution");
  const { id } = await params;
  const business = await viewBusiness(account.id, id.slice(0, 36));

  if (!business) {
    return (
      <>
        <PageTitle title="You don't have access to this business">
          It may not have approved your request, or its consent may have ended or been cancelled.
        </PageTitle>
        <Link href="/account" className="btn-plain">
          Back to businesses
        </Link>
      </>
    );
  }

  const months = monthlyCashFlow(business.records);
  return (
    <>
      <PageTitle title={business.name}>
        You can see this profile until {formatTime(business.expiresAt)}, unless the business cancels your access sooner. Each
        time you open it, the business sees that you viewed it.
      </PageTitle>
      <section className="panel mb-5 p-6">
        <h2 className="mb-4 text-xl font-bold">Business details</h2>
        <Details
          items={[
            ["Owner", business.ownerName],
            [idTypes[business.idType], business.idNumber],
            ["Industry", industries[business.industry]],
            ["Size", sizes[business.size]],
            ["Years in business", business.yearsOperating],
          ]}
        />
      </section>
      {months.length > 0 && (
        <section className="panel mb-5 p-5">
          <CashFlowChart months={months.slice(-6)} />
        </section>
      )}
      <section className="panel overflow-hidden">
        <h2 className="p-4 text-lg font-bold">Records</h2>
        {business.records.length === 0 ? (
          <p className="px-4 pb-8 text-muted">This business hasn&apos;t added any records yet.</p>
        ) : (
          <RecordsTable records={business.records} />
        )}
      </section>
    </>
  );
}
