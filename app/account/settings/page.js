import { DeleteAccountForm, DisclosureSettings } from "@/components/account-forms";
import { Details, PageTitle, SectionHeader } from "@/components/ui";
import { idTypes, industries, institutionTypes, sizes } from "@/lib/options";
import { requireAccount } from "@/lib/session";

export const metadata = { title: "Settings" };

export default async function AccountSettings() {
  const account = await requireAccount();
  const details =
    account.role === "msme"
      ? [
          ["Business", account.name],
          ["Owner", account.ownerName],
          [idTypes[account.idType], account.idNumber],
          ["Industry", industries[account.industry]],
          ["Size", sizes[account.size]],
          ["Years in business", account.yearsOperating],
        ]
      : [
          ["Institution", account.name],
          ["Type", institutionTypes[account.institutionType]],
          ["Registration number", account.registrationNo],
        ];

  return (
    <>
      <PageTitle title="Settings">To correct your details, use the contact in the privacy notice.</PageTitle>
      <section className="panel mb-5 p-5">
        <SectionHeader title="Account details" className="mb-4" />
        <Details items={[...details, ["Email", account.email]]} />
      </section>
      {account.role === "msme" && (
        <section className="panel mb-5 p-5">
          <SectionHeader
            title="Information you share"
            description="Institutions you approve can see only this. Removing something stops access to it right away. Adding something applies to approvals from now on."
            className="mb-4"
          />
          <DisclosureSettings shared={account.disclosure} />
        </section>
      )}
      <section className="panel p-5">
        <SectionHeader title="Delete or withdraw account" />
        <p className="mt-2 mb-5 max-w-[70ch] text-muted">
          {account.role === "msme"
            ? "This deletes your account and its records. To stop one institution from seeing your information, cancel its access on the Access page."
            : "This deletes your account. You'll see what happens before you confirm."}
        </p>
        <DeleteAccountForm role={account.role} />
      </section>
    </>
  );
}
