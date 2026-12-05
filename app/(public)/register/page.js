import Link from "next/link";
import { connection } from "next/server";
import { RegisterForm } from "@/components/account-forms";
import { PageTitle } from "@/components/ui";
import { registrationIsOpen } from "@/lib/db";

export const metadata = { title: "Create an account" };

const roles = [
  ["msme", "MSME"],
  ["institution", "Institution"],
];

export default async function RegisterPage({ searchParams }) {
  await connection(); // check if registration is open now, not when the site was built
  const role = (await searchParams).as === "institution" ? "institution" : "msme";

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-8">
      <PageTitle title="Create your CreditReady account" />
      {registrationIsOpen() ? (
        <>
          <nav aria-label="Account type" className="mb-5 grid grid-cols-2 gap-3">
            {roles.map(([value, label]) => (
              <Link
                key={value}
                href={`/register?as=${value}`}
                aria-current={role === value ? "page" : undefined}
                className={`flex min-h-12 items-center justify-center rounded-md border bg-white font-semibold ${
                  role === value ? "border-periwinkle ring-1 ring-periwinkle" : "border-grey hover:border-navy"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <RegisterForm key={role} role={role} />
        </>
      ) : (
        <section className="panel p-6">
          <h2 className="text-xl font-bold">Registration is closed for now</h2>
          <p className="mt-2 mb-5 text-muted">You can still explore the site with a sample account.</p>
          <Link href="/login#sample-accounts" className="btn-primary">
            View sample accounts
          </Link>
        </section>
      )}
      <p className="mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-link">
          Log in
        </Link>
      </p>
      <p className="mt-2 text-muted">
        Just looking around?{" "}
        <Link href="/login#sample-accounts" className="text-link">
          Try a sample account
        </Link>
      </p>
    </div>
  );
}
