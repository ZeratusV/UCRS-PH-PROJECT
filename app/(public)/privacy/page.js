import { connection } from "next/server";
import { PageTitle } from "@/components/ui";
import { privacyContact } from "@/lib/db";

export const metadata = { title: "Privacy notice" };

// When this notice changes, update VERSION in components/privacy-gate.js so everyone is asked to agree again.

const sections = [
  "Who runs this site",
  "Information we save",
  "Why we use it",
  "Who can see it",
  "Cookies and browser storage",
  "How long we keep it",
  "Your rights",
  "Contact us",
];
const idFor = (title) => title.toLowerCase().replaceAll(" ", "-");

function Section({ title, children }) {
  return (
    <section id={idFor(title)} className="scroll-mt-24 space-y-3">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default async function PrivacyPage() {
  await connection(); // use the contact email set for this site, not the one set when it was built
  const contact = privacyContact();

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:py-16">
      <nav aria-label="On this page" className="hidden lg:block">
        <div className="sticky top-24">
          <p className="mb-2 text-sm font-semibold text-muted">On this page</p>
          <ul className="space-y-1 border-l border-grey text-sm">
            {sections.map((title) => (
              <li key={title}>
                <a href={`#${idFor(title)}`} className="-ml-px block border-l border-transparent py-1 pl-4 text-muted hover:border-navy hover:text-navy">
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="max-w-[70ch]">
        <PageTitle title="Data Privacy Notice">How PH-UCRS handles your information. Last updated November 30, 2026.</PageTitle>
        <div className="space-y-10 leading-relaxed">
          <Section title="Who runs this site">
            <p>
              PH-UCRS is a student prototype by Czarina Castor and group. It is not a real credit service or a government
              website, and it doesn&apos;t give or approve loans. This notice explains how the site handles personal
              information under the Data Privacy Act of 2012 (Republic Act No. 10173).
            </p>
          </Section>

          <Section title="Information we save">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>MSMEs:</strong> business name, owner name, DTI registration or business permit number, industry,
                business size, years in business, and the income, expenses, loans and payments you add, including any notes,
                reference numbers and lender names.
              </li>
              <li>
                <strong>Institutions:</strong> institution name, type and registration number, and the transactions, loans,
                installments and payment results you submit for MSMEs.
              </li>
              <li>
                <strong>All accounts:</strong> email address, when you agreed to this notice, and when you created your
                account. We save your password only as a hash, a scrambled form that isn&apos;t meant to be turned back into
                your password.
              </li>
              <li>
                <strong>Matching and disputes:</strong> matching results, record statuses, dispute reasons, decisions and notes. For
                corrections, payment changes and some details of deleted records, we also save the old and new values, who made the change
                and when.
              </li>
              <li>
                <strong>Access:</strong> access requests, your answers, when access ends or is cancelled, and when an
                institution views an MSME&apos;s profile.
              </li>
              <li>
                <strong>Security:</strong> hashes based on your internet address, email or account, used to limit repeated
                attempts.
              </li>
            </ul>
            <p>
              Please don&apos;t enter bank account or card numbers, PINs, passwords for other services, or other
              people&apos;s personal information. We don&apos;t check details against DTI, SEC or local government records.
            </p>
          </Section>

          <Section title="Why we use it">
            <p>
              We use your information, with your agreement, to run and protect your account, show your records, handle
              access requests, match records, resolve disputes and test this student project. The site doesn&apos;t use it for
              advertising.
            </p>
            <p>
              The site also uses an MSME&apos;s records to calculate a draft Financial Reliability Score, its breakdown and a data
              reliability rating. It calculates them each time they&apos;re shown and doesn&apos;t save the results. The score
              hasn&apos;t been approved or tested for lending. Don&apos;t use it to make real credit decisions. MSMEs can see how it
              was calculated and dispute institutions&apos; records.
            </p>
          </Section>

          <Section title="Who can see it">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                An institution can see an MSME&apos;s profile and submit records for it only while the MSME&apos;s approval is
                active. Approval lasts two years, and the MSME can cancel it at any time.
              </li>
              <li>
                <strong>An approved institution can see the MSME&apos;s full profile.</strong> This includes its business
                details, owner name, registration or permit number, income, expenses, loans, repayments, score, and records
                from <strong>all its other lenders and institutions</strong>. The institution can print it or save it as a PDF.
              </li>
              <li>
                MSMEs can see the records institutions submit about them. If the two sides&apos; records don&apos;t match, the
                site can open a dispute and show the institution some details the MSME entered, such as the type, amount and
                date. The institution can also see the MSME&apos;s reason for a dispute. Both sides can see the decision, any note, and
                changes to the institution&apos;s record.
              </li>
              <li>
                After approval ends, the institution can still see and resolve disputes about records it submitted. It sees
                the registration or permit number instead of the business name.
              </li>
              <li>
                <strong>Institutions are not verified.</strong> Anyone can register as one. MSMEs should approve only people
                they know. Cancelling access doesn&apos;t remove anything an institution has already seen or copied.
              </li>
              <li>
                An institution can find out if a registration or permit number is already registered, and can see that
                number and the status of its request. It can&apos;t see the business name without active approval.
              </li>
              <li>
                When an institution requests access, the MSME can see its name, type, registration number and email
                address. The MSME can also see when the institution views its profile.
              </li>
              <li>Project members who manage the site or its database can see saved information, but not your actual password.</li>
              <li>
                Vercel hosts the site, and Supabase hosts its database. They process information for us
                and may store it outside the Philippines.
              </li>
            </ul>
          </Section>

          <Section title="Cookies and browser storage">
            <p>
              One necessary cookie keeps you logged in for up to seven days. Your browser also remembers that you agreed to
              this notice. Changes in the sample accounts, including the names of files you choose, stay in your browser tab
              until you reload or close it. Those files are not uploaded.
            </p>
          </Section>

          <Section title="How long we keep it">
            <p>
              We keep your account information until you delete your account or ask us to delete it. You can delete your
              account in Settings. Your account information, records and access requests are deleted from the live database
              right away, but the host&apos;s backups may keep them for a limited time. If you delete an institution account,
              the records it submitted stay with each MSME, along with the institution&apos;s name, disputes and change history.
              Institutions that MSME approves can still see those records. Open disputes are closed without changing the records. MSMEs
              will also still see when the institution viewed their profiles.
            </p>
            <p>
              If you delete an MSME account, its records are deleted too, including those submitted by institutions, its
              disputes and its change history. This doesn&apos;t remove anything an institution printed, saved or copied.
            </p>
            <p>
              If you delete one of your own records, we keep its main details in your change history until you delete your
              account. For income and expenses, these are the type, amount and date. For loans, they are the lender, amount
              and release date. Any saved payment changes also stay in your history. Institutions can&apos;t see this history.
            </p>
            <p>Security hashes more than one day old are deleted the next time the site checks for repeated attempts.</p>
          </Section>

          <Section title="Your rights">
            <p>
              You can ask to see, correct, get a copy of, block or delete your information. You can also object to how we
              use it or withdraw your agreement. You may have the right to compensation if misuse of your information harms
              you. You can also file a complaint with the National Privacy Commission.
            </p>
          </Section>

          <Section title="Contact us">
            {contact ? (
              <p>
                For questions or requests about your information, email{" "}
                <a href={`mailto:${contact}`} className="text-link break-all whitespace-normal">
                  {contact}
                </a>
                .
              </p>
            ) : (
              <p>Registration will stay closed until a contact email is added here.</p>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
