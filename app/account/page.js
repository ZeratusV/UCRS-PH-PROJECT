import Link from "next/link";
import { addRecord } from "@/app/record-actions";
import { RequestAccessForm } from "@/components/account-forms";
import { CashFlowChart } from "@/components/cash-flow-chart";
import { ScoreBreakdown, SummaryCards } from "@/components/profile";
import { RecordForm } from "@/components/record-forms";
import { RecordsTable } from "@/components/records-table";
import { Badge, Callout, PageTitle, SectionHeader, StatCard } from "@/components/ui";
import {
  getConsentsForInstitution,
  getConsentsForMsme,
  getDisputesForInstitution,
  getDisputesForMsme,
  getProfile,
  getProfileViews,
  todayInManila,
} from "@/lib/account-data";
import { formatTime, peso } from "@/lib/format";
import { consentLabels } from "@/lib/options";
import { recordsToReview } from "@/lib/profile";
import { monthlyCashFlow } from "@/lib/records";
import { requireAccount } from "@/lib/session";

export default async function AccountPage() {
  const account = await requireAccount();
  return account.role === "msme" ? <MsmeDashboard account={account} /> : <InstitutionDashboard account={account} />;
}

function Notice({ title, href, action }) {
  return (
    <Callout
      title={title}
      action={
        <Link href={href} className="btn-secondary">
          {action}
        </Link>
      }
    />
  );
}

async function MsmeDashboard({ account }) {
  const [profile, consents, disputes, views] = await Promise.all([
    getProfile(account.id),
    getConsentsForMsme(account.id),
    getDisputesForMsme(account.id),
    getProfileViews(account.id),
  ]);
  const { records, loans } = profile;
  const requests = consents.filter((c) => c.status === "requested").length;
  const waiting = recordsToReview(records, loans).filter((item) => item.verification === "Institution-reported").length;
  const openDisputes = disputes.filter((d) => d.status === "open").length;
  const today = todayInManila();
  const months = monthlyCashFlow(records);
  const thisMonth = months.find((m) => m.month === today.slice(0, 7));

  return (
    <>
      {records.length === 0 ? (
        <PageTitle title={`Welcome, ${account.ownerName}`}>
          {account.name} is registered. Add your first income or expense to start building its records.
        </PageTitle>
      ) : (
        <PageTitle title={`Good day, ${account.ownerName}`}>Here are the records for {account.name}.</PageTitle>
      )}

      {requests > 0 && (
        <Notice
          title={`${requests} access ${requests === 1 ? "request needs" : "requests need"} your answer`}
          href="/account/access"
          action="Review requests"
        />
      )}
      {waiting > 0 && (
        <Notice
          title={`${waiting} ${waiting === 1 ? "record needs" : "records need"} checking`}
          href="/account/review"
          action="Check records"
        />
      )}
      {openDisputes > 0 && (
        <Notice
          title={`${openDisputes} open ${openDisputes === 1 ? "dispute" : "disputes"}`}
          href="/account/review"
          action="View disputes"
        />
      )}

      <div className="space-y-5">
        <SummaryCards profile={profile} />
        <ScoreBreakdown score={profile.score} showTips />
        <div className="grid gap-5 md:grid-cols-2">
          <StatCard label="Net cash flow this month" value={peso(thisMonth?.net ?? 0)}>
            Income minus expenses
          </StatCard>
          <section className="panel p-5">
            <SectionHeader title="Recent profile views" />
            {views.length === 0 ? (
              <p className="mt-3 text-muted">Nobody has viewed your profile yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {views.slice(0, 3).map((view) => (
                  <li key={view.id} className="break-words">
                    {view.name} <span className="text-sm text-muted">{formatTime(view.viewedAt, true)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {records.length === 0 ? (
        <section className="panel mt-5 p-5">
          <SectionHeader title="Add your first record" className="mb-5" />
          <RecordForm
            action={addRecord}
            today={today}
            institutions={consents.filter((c) => c.status === "granted")}
            loans={loans}
          />
        </section>
      ) : (
        <>
          <section className="panel mt-5 p-5">
            <CashFlowChart months={months.slice(-6)} />
          </section>
          <section className="panel mt-5 overflow-hidden">
            <SectionHeader
              title="Recent records"
              className="items-center p-4"
              action={
                <Link href="/account/records" className="btn-primary">
                  Add a record
                </Link>
              }
            />
            <RecordsTable records={records} limit={7} />
          </section>
        </>
      )}
    </>
  );
}

async function InstitutionDashboard({ account }) {
  const [businesses, disputes] = await Promise.all([getConsentsForInstitution(account.id), getDisputesForInstitution(account.id)]);
  const openDisputes = disputes.filter((d) => d.status === "open");
  const mismatches = openDisputes.filter((d) => d.openedBy === "system").length;

  return (
    <>
      <PageTitle title="Businesses">
        Request access with a business&apos;s registration or permit number. If it approves, access lasts up to two years.
      </PageTitle>
      {openDisputes.length > 0 && (
        <Notice
          title={`${openDisputes.length} open ${openDisputes.length === 1 ? "dispute" : "disputes"}, including ${mismatches} where the records don't match`}
          href="/account/disputes"
          action="Review disputes"
        />
      )}
      <section className="panel mb-5 p-5">
        <SectionHeader title="Request access" className="mb-5" />
        <RequestAccessForm />
      </section>
      <section className="panel overflow-hidden">
        <SectionHeader title="Your requests" className="p-4" />
        {businesses.length === 0 ? (
          <p className="px-4 pb-8 text-muted">You haven&apos;t requested access to any businesses yet.</p>
        ) : (
          <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Your requests">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Status</th>
                  <th>Access ends</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <span className="font-semibold">{b.name ?? b.idNumber}</span>
                      {b.name && (
                        <div className="flex flex-wrap gap-x-4">
                          {/* Opening a profile records a view, so it must not load before someone chooses it. */}
                          <Link href={`/account/business/${b.id}`} prefetch={false} className="text-link inline-flex min-h-9 items-center">
                            View profile
                          </Link>
                          <Link href={`/account/business/${b.id}/submit`} className="text-link inline-flex min-h-9 items-center">
                            Submit records
                          </Link>
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge>{consentLabels[b.status]}</Badge>
                    </td>
                    <td className="whitespace-nowrap">{b.status === "granted" ? formatTime(b.expiresAt) : "Not active"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
