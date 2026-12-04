import { CicDisputeNote } from "@/components/cic-dispute-note";
import { Dispute } from "@/components/disputes";
import { ResolveForms } from "@/components/record-forms";
import { PageTitle } from "@/components/ui";
import { getChangesForInstitution, getDisputesForInstitution, todayInManila } from "@/lib/account-data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Disputes" };

export default async function AccountDisputes() {
  const account = await requireRole("institution");
  const [disputes, changes] = await Promise.all([getDisputesForInstitution(account.id), getChangesForInstitution(account.id)]);
  const today = todayInManila();

  return (
    <>
      <PageTitle title="Disputes">
        Correct each disputed record, or keep it and explain why. You can still resolve disputes after
        consent ends.
      </PageTitle>
      <section className="panel p-5">
        {disputes.length === 0 ? (
          <p className="text-muted">You don&apos;t have any disputes.</p>
        ) : (
          <ul className="divide-y divide-grey/60">
            {disputes.map((dispute) => {
              const party = dispute.businessName ?? dispute.idNumber;
              return (
                <Dispute
                  key={dispute.id}
                  dispute={dispute}
                  party={party}
                  changes={changes.filter((c) => c.recordType === dispute.recordType && c.recordId === dispute.recordId)}
                >
                  {dispute.status === "open" && (
                    <ResolveForms dispute={forForm(dispute)} today={today} about={party} />
                  )}
                </Dispute>
              );
            })}
          </ul>
        )}
      </section>
      <CicDisputeNote />
    </>
  );
}

// Sends the browser only the details the form needs.
const forForm = ({ id, recordType, type, amount, date, principal, dateReleased, paymentStatus, amountDue, amountPaid, paidOn }) => ({
  id, recordType, type, amount, date, principal, dateReleased, paymentStatus, amountDue, amountPaid, paidOn,
});
