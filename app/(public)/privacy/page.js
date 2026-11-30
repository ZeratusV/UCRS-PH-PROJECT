import { connection } from "next/server";
import { PageTitle } from "@/components/ui";
import { privacyContact } from "@/lib/db";

export const metadata = { title: "Privacy notice" };

// When this notice changes, update VERSION in components/privacy-gate.js so everyone is asked to agree again.

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default async function PrivacyPage() {
  await connection(); // use the contact email set for this site, not the one set when it was built
  const contact = privacyContact();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8">
      <PageTitle title="Data Privacy Notice">How PH-UCRS handles your information. Last updated November 30, 2026.</PageTitle>
      <div className="space-y-8 leading-relaxed">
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
              business size, years in business, and the income and expense records you add.
            </li>
            <li>
              <strong>Institutions:</strong> institution name, type and registration number.
            </li>
            <li>
              <strong>All accounts:</strong> email address, when you agreed to this notice, and when you created your
              account. We save your password only as a hash, a scrambled form that isn&apos;t meant to be turned back into
              your password.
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
            access requests and test this student project. The site doesn&apos;t use it for advertising.
          </p>
        </Section>

        <Section title="Who can see it">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              An institution can see an MSME&apos;s profile and records only while the MSME&apos;s approval is active. This
              includes the owner name and the registration or permit number. Approval lasts two years, and the MSME can
              cancel it at any time.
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
              Vercel hosts the site, and TiDB Cloud hosts its MySQL-compatible database. They process information for us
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
            MSMEs will still see its name and when it viewed their profiles.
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
  );
}
