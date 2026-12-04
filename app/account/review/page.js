import Link from "next/link";
import { ChangeHistory, describeRecord, Dispute } from "@/components/disputes";
import { ReviewForms } from "@/components/record-forms";
import { CicDisputeNote } from "@/components/cic-dispute-note";
import { Badge, PageTitle, SectionHeader } from "@/components/ui";
import { getChangesForMsme, getDisputesForMsme, getLoans, getRecords } from "@/lib/account-data";
import { recordsToReview } from "@/lib/profile";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Check records" };

const SHOWN = 25;

// Long lists start short, but everything can still be opened.
function ShowAll({ total, all }) {
  if (all || total <= SHOWN) return null;
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-3 text-muted">
      Showing {SHOWN} of {total}.
      <Link href="/account/review?all=1" className="text-link inline-flex min-h-11 items-center">
        Show all
      </Link>
    </p>
  );
}

function RecordList({ items, all }) {
  return (
    <>
      <ul className="divide-y divide-grey/60">
        {items.slice(0, all ? undefined : SHOWN).map((item) => {
          const about = `${item.lender}, ${describeRecord(item)}`;
          return (
            <li key={`${item.recordType}-${item.id}`} className="py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 font-semibold break-words">{item.lender}</h3>
                <Badge>{item.verification}</Badge>
              </div>
              <p className="break-words">{describeRecord(item)}</p>
              {item.referenceNo && <p className="text-sm break-all text-muted">Reference number: {item.referenceNo}</p>}
              <ReviewForms
                recordType={item.recordType}
                id={item.id}
                verification={item.verification}
                canDispute={Boolean(item.institutionId)}
                about={about}
              />
              {!item.institutionId && (
                <p className="mt-2 text-sm text-muted">This institution deleted its account, so it can&apos;t review a dispute.</p>
              )}
            </li>
          );
        })}
      </ul>
      <ShowAll total={items.length} all={all} />
    </>
  );
}

export default async function AccountReview({ searchParams }) {
  const account = await requireRole("msme");
  const all = (await searchParams).all === "1";
  const [records, loans, disputes, changes] = await Promise.all([
    getRecords(account.id),
    getLoans(account.id),
    getDisputesForMsme(account.id),
    getChangesForMsme(account.id),
  ]);
  const items = recordsToReview(records, loans);
  const waiting = items.filter((item) => item.verification === "Institution-reported");
  const verified = items.filter((item) => item.verification === "Verified");

  return (
    <>
      <PageTitle title="Check records">
        Confirm records from institutions if they&apos;re right, or dispute them if they&apos;re wrong. A dispute doesn&apos;t
        change your score unless the institution corrects the record.
      </PageTitle>

      <section className="panel mb-5 p-5">
        <SectionHeader title="Records to check" />
        {waiting.length === 0 ? (
          <p className="mt-4 text-muted">No records to check.</p>
        ) : (
          <RecordList items={waiting} all={all} />
        )}
      </section>

      <section className="panel mb-5 p-5">
        <SectionHeader title="Disputes" />
        {disputes.length === 0 ? (
          <p className="mt-4 text-muted">You don&apos;t have any disputes.</p>
        ) : (
          <ul className="divide-y divide-grey/60">
            {disputes.map((dispute) => (
              <Dispute
                key={dispute.id}
                dispute={dispute}
                party={dispute.institutionName}
                changes={changes.filter((c) => c.recordType === dispute.recordType && c.recordId === dispute.recordId)}
              />
            ))}
          </ul>
        )}
      </section>

      {verified.length > 0 && (
        <details className="panel mb-5 p-5" open={all}>
          <summary className="cursor-pointer text-xl font-bold">Verified records from institutions</summary>
          <RecordList items={verified} all={all} />
        </details>
      )}

      {changes.length > 0 && (
        <details className="panel p-5" open={all}>
          <summary className="cursor-pointer text-xl font-bold">All changes</summary>
          <div className="mt-2">
            <ChangeHistory changes={changes.slice(0, all ? undefined : SHOWN)} />
            <ShowAll total={changes.length} all={all} />
          </div>
        </details>
      )}
      <CicDisputeNote />
    </>
  );
}
