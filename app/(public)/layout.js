import Link from "next/link";
import { Disclaimer, Logo } from "@/components/ui";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="on-dark bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-8">
          <Link href="/" aria-label="PH-UCRS home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex flex-wrap gap-x-5 gap-y-1 text-sm sm:text-base">
            <Link href="/privacy" className="py-2 underline-offset-4 hover:underline">
              Privacy notice
            </Link>
            <Link href="/register" className="py-2 underline-offset-4 hover:underline">
              Register
            </Link>
            <Link href="/login" className="py-2 font-semibold text-gold underline-offset-4 hover:underline">
              Log in
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="on-dark bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <p className="mb-3 text-lg font-semibold">Philippine Universal Credit Record System</p>
          <Disclaimer className="text-white/85" />
        </div>
      </footer>
    </div>
  );
}
