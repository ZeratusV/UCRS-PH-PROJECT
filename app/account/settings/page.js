import { DeleteAccountForm } from "@/components/account-forms";
import { Details, PageTitle } from "@/components/ui";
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
      <PageTitle title="Settings">Your account details. To correct them, use the contact in the privacy notice.</PageTitle>
      <section className="panel mb-5 p-6">
        <h2 className="mb-4 text-xl font-bold">Account details</h2>
        <Details items={[...details, ["Email", account.email]]} />
      </section>
      <section className="panel p-6">
        <h2 className="text-xl font-bold">Delete your account</h2>
        <p className="mt-2 mb-5 text-muted">
          You can&apos;t undo this.
          {account.role === "institution"
            ? " Records you submitted will stay with each business under your institution's name, and your open disputes will be closed. Businesses will still see when you viewed their profiles."
            : " This includes records institutions submitted about your business."}
        </p>
        <DeleteAccountForm />
      </section>
    </>
  );
}
