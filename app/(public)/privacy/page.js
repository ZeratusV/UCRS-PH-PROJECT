import { Disclaimer, PageTitle } from "@/components/ui";

export const metadata = { title: "Privacy notice" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8">
      <PageTitle title="Privacy notice">How this student prototype handles what you enter.</PageTitle>
      <div className="space-y-8 leading-relaxed">
        <section className="border-l-4 border-gold bg-white p-5">
          <Disclaimer />
        </section>
        <section>
          <h2 className="text-xl font-bold">Please don&apos;t enter real information</h2>
          <p className="mt-2">
            This is a student prototype, so use made-up names, business details and files. You don&apos;t need a password.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">What happens to what you enter</h2>
          <p className="mt-2">
            Dispute reasons, review notes and the names of files you choose stay in this browser tab. They are cleared
            when you reload or close it. The contents of your files are never read or uploaded. Details on the
            registration form are not saved or sent.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">How consent would work</h2>
          <p className="mt-2">
            In the full system, an institution would need a business&apos;s consent to see its profile. Consent would last
            two years. This site shows how that works using made-up businesses.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-bold">The Data Privacy Act of 2012</h2>
          <p className="mt-2">
            Republic Act No. 10173 protects personal information in the Philippines. This notice covers only this student prototype. A
            real service would need its own complete notice and a legal review.
          </p>
        </section>
      </div>
    </div>
  );
}
