import { approveAccess, cancelAccess, declineAccess } from "@/app/actions";
import { ItemAction } from "@/components/account-forms";
import { Badge, PageTitle, SectionHeader } from "@/components/ui";
import { getConsentsForMsme, getProfileViews } from "@/lib/account-data";
import { formatTime } from "@/lib/format";
import { consentLabels, institutionTypes } from "@/lib/options";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Access" };

function Institution({ consent, children }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <p className="font-semibold break-words">{consent.name}</p>
        <p className="text-sm break-words text-muted">{institutionTypes[consent.type]}</p>
        <p className="text-sm break-words text-muted">Registration number: {consent.registrationNo}</p>
        <p className="text-sm break-words text-muted">{consent.email}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge>Not verified</Badge>
          {consent.status !== "requested" && <Badge>{consentLabels[consent.status]}</Badge>}
        </div>
        {consent.status === "granted" && <p className="mt-1 text-sm text-muted">Access ends {formatTime(consent.expiresAt)}</p>}
      </div>
      {children}
    </li>
  );
}

export default async function AccountAccess() {
  const account = await requireRole("msme");
  const [consents, views] = await Promise.all([getConsentsForMsme(account.id), getProfileViews(account.id)]);
  const requests = consents.filter((c) => c.status === "requested");
  const others = consents.filter((c) => c.status !== "requested");

  return (
    <>
      <PageTitle title="Access">
        Choose which institutions can see your full profile and submit records about your business. They&apos;ll also see
        records from your other lenders. Approved access lasts two years, and you can cancel it at any time.
      </PageTitle>

      <section className="panel mb-5 p-5">
        <SectionHeader title="Access requests" />
        <p className="mt-2 max-w-[70ch] border-l-4 border-red pl-4">
          <strong>Anyone can register as an institution, and their details are not checked.</strong> Approve a request only
          if you know who sent it, even if you recognize the name.
        </p>
        {requests.length === 0 ? (
          <p className="mt-4 text-muted">You don&apos;t have any requests. Institutions ask for access using your registration or permit number.</p>
        ) : (
          <ul className="mt-2 divide-y divide-grey/60">
            {requests.map((c) => (
              <Institution key={c.id} consent={c}>
                <div className="flex flex-wrap gap-3">
                  <ItemAction
                    action={approveAccess}
                    id={c.id}
                    label="Approve"
                    about={c.name}
                    className="btn-primary"
                    confirm={`Let ${c.name} see your full profile, including records from your other lenders, and submit records about your business for two years? This institution has not been verified.`}
                  />
                  <ItemAction action={declineAccess} id={c.id} label="Decline" about={c.name} />
                </div>
              </Institution>
            ))}
          </ul>
        )}
      </section>

      <section className="panel mb-5 p-5">
        <SectionHeader title="Institutions" />
        {others.length === 0 ? (
          <p className="mt-4 text-muted">You haven&apos;t approved or declined any requests yet.</p>
        ) : (
          <ul className="divide-y divide-grey/60">
            {others.map((c) => (
              <Institution key={c.id} consent={c}>
                {c.status === "granted" && (
                  <ItemAction
                    action={cancelAccess}
                    id={c.id}
                    label="Cancel access"
                    about={c.name}
                    confirm={`Stop ${c.name} from seeing your profile and submitting records? It can still resolve disputes about records it already submitted.`}
                  />
                )}
              </Institution>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-5">
        <SectionHeader title="Who viewed your profile" />
        {views.length === 0 ? (
          <p className="mt-4 text-muted">Nobody has viewed your profile yet.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted">The 20 most recent views, in Philippine time.</p>
            <ul className="mt-2 divide-y divide-grey/60">
              {views.map((view) => (
                <li key={view.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span className="min-w-0 font-semibold break-words">{view.name}</span>
                  <span className="text-sm text-muted">{formatTime(view.viewedAt, true)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
