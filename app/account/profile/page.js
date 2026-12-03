import { CashFlowChart } from "@/components/cash-flow-chart";
import { LoanTable, RepaymentHistory, ScoreBreakdown, Sources, SummaryCards } from "@/components/profile";
import { RecordsTable } from "@/components/records-table";
import { PageTitle, SectionHeader } from "@/components/ui";
import { getProfile } from "@/lib/account-data";
import { monthlyCashFlow } from "@/lib/records";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Financial profile" };

export default async function AccountProfile() {
  const account = await requireRole("msme");
  const profile = await getProfile(account.id);
  const months = monthlyCashFlow(profile.records);

  return (
    <>
      <PageTitle title="Financial profile">
        This combines your records with those from institutions. Institutions you&apos;ve approved can see this information,
        except the ways to improve your score. They can also see your business details.
      </PageTitle>
      <div className="space-y-5">
        <SummaryCards profile={profile} />
        <ScoreBreakdown score={profile.score} showTips />
        {months.length > 0 && (
          <section className="panel p-5">
            <CashFlowChart months={months.slice(-12)} />
          </section>
        )}
        <RepaymentHistory lenders={profile.lenders} />
        <LoanTable loans={profile.loans} />
        <Sources sources={profile.sources} />
        <section className="panel overflow-hidden">
          <SectionHeader title="Income and expenses" className="p-4" />
          {profile.records.length === 0 ? (
            <p className="px-4 pb-8 text-muted">No records have been added.</p>
          ) : (
            <RecordsTable records={profile.records} />
          )}
        </section>
      </div>
    </>
  );
}
