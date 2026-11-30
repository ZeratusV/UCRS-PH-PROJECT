import Link from "next/link";
import { Disclaimer, Logo } from "@/components/ui";

const navLink = "hidden min-h-11 items-center underline-offset-4 hover:underline md:inline-flex";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <p className="bg-navy px-4 py-2 text-center text-sm text-white">
        <strong>Student prototype.</strong> All records, scores and disputes are fictional.
      </p>
      <header className="border-b border-grey/70 bg-white">
        <div className="mx-auto flex max-w-[79rem] items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-8">
            <Link href="/" aria-label="PH-UCRS home">
              <Logo className="text-navy" />
            </Link>
            <nav aria-label="Main" className="flex gap-6">
              <Link href="/#features" className={navLink}>
                Features
              </Link>
              <Link href="/#how-it-works" className={navLink}>
                How it works
              </Link>
              <Link href="/privacy" className={navLink}>
                Privacy notice
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/register" className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline">
              Register
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-md bg-navy px-4 font-semibold text-white hover:bg-navy/85"
            >
              Log in
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="on-dark bg-navy text-white">
        <div className="mx-auto max-w-[79rem] px-4 py-10 sm:px-8">
          <p className="mb-3 text-lg font-semibold">Philippine Universal Credit Record System</p>
          <Disclaimer className="text-white/85" />
          <Link href="/privacy" className="mt-3 inline-flex min-h-11 items-center underline underline-offset-4">
            Privacy notice
          </Link>
        </div>
      </footer>
    </div>
  );
}
