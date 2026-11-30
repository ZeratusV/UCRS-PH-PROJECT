import Link from "next/link";
import { AddRecordForm, RequestAccessForm } from "@/components/account-forms";
import { CashFlowChart } from "@/components/cash-flow-chart";
import { RecordsTable } from "@/components/records-table";
import { Badge, PageTitle } from "@/components/ui";
import { getConsentsForInstitution, getConsentsForMsme, getRecords, todayInManila } from "@/lib/account-data";
import { formatTime, peso } from "@/lib/format";
import { consentLabels } from "@/lib/options";
import { monthlyCashFlow } from "@/lib/records";
import { requireAccount } from "@/lib/session";

export default async function AccountPage() {
  const account = await requireAccount();
  return account.role === "msme" ? <MsmeDashboard account={account} /> : <InstitutionDashboard account={account} />;
}

async function MsmeDashboard({ account }) {
  const [records, consents] = await Promise.all([getRecords(account.id), getConsentsForMsme(account.id)]);
  const requests = consents.filter((c) => c.status === "requested").length;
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
        <section className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border-l-4 border-gold bg-white p-5">
          <h2 className="font-semibold">
            {requests} access {requests === 1 ? "request needs" : "requests need"} your answer
          </h2>
          <Link href="/account/access" className="btn-plain">
            Review requests
          </Link>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <section className="rounded-lg bg-navy p-6 text-white">
          <h2 className="font-semibold">Financial Reliability Score</h2>
          <p className="mt-3 text-2xl font-bold">No score yet</p>
          <p className="mt-1 text-sm text-white/85">Scores aren&apos;t available for new accounts yet.</p>
        </section>
        <section className="panel p-6">
          <h2 className="font-semibold">Net cash flow this month</h2>
          <p className="mt-3 text-2xl font-bold break-words">{peso(thisMonth?.net ?? 0)}</p>
          <p className="mt-1 text-sm text-muted">Income minus expenses</p>
        </section>
        <section className="panel p-6">
          <h2 className="font-semibold">Records</h2>
          <p className="mt-3 text-2xl font-bold">{records.length}</p>
          <p className="mt-1 text-sm text-muted">Income and expenses you added</p>
        </section>
      </div>

      {records.length === 0 ? (
        <section className="panel mt-5 p-6">
          <h2 className="mb-5 text-xl font-bold">Add your first record</h2>
          <AddRecordForm today={today} />
        </section>
      ) : (
        <>
          <section className="panel mt-5 p-5">
            <CashFlowChart months={months.slice(-6)} />
          </section>
          <section className="panel mt-5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <h2 className="text-lg font-bold">Recent records</h2>
              <Link href="/account/records" className="btn-gold">
                Add a record
              </Link>
            </div>
            <RecordsTable records={records} limit={7} />
          </section>
        </>
      )}
    </>
  );
}

async function InstitutionDashboard({ account }) {
  const businesses = await getConsentsForInstitution(account.id);

  return (
    <>
      <PageTitle title="Businesses">
        Request access with a business&apos;s registration or permit number. If it approves, access lasts up to two years.
      </PageTitle>
      <section className="panel mb-5 p-6">
        <h2 className="mb-5 text-xl font-bold">Request access</h2>
        <RequestAccessForm />
      </section>
      <section className="panel overflow-hidden">
        <h2 className="p-4 text-lg font-bold">Your requests</h2>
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
                        <div>
                          {/* Opening a profile records a view, so it must not load before someone chooses it. */}
                          <Link href={`/account/business/${b.id}`} prefetch={false} className="text-link inline-flex min-h-9 items-center">
                            View profile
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
