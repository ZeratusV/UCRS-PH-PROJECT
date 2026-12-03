"use client";

import Link from "next/link";
import { logOut } from "@/app/actions";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { AS_OF } from "@/lib/sample-data";
import { formatDate } from "@/lib/format";
import { useDemo } from "./demo-state";
import { Disclaimer, Logo } from "./ui";

// Marks the sample dashboards, so nobody mistakes them for a real account.
function SampleTag({ className = "", children = "Sample account" }) {
  return <span className={`rounded-sm bg-gold px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-navy ${className}`}>{children}</span>;
}

// Sample accounts pass switchTo. Registered accounts leave it out and get a Log out button.
export function AppShell({ nav, user, switchTo, children }) {
  const pathname = usePathname();
  const { notice, clearNotice } = useDemo();
  const navRef = useRef(null);

  // Keep the current page's link in view when the nav row scrolls sideways.
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector('[aria-current="page"]');
    if (active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = active.offsetLeft - 16;
  }, [pathname]);

  const accountAction = switchTo ? (
    <Link href={switchTo.href} onClick={clearNotice} className="text-sm font-semibold whitespace-nowrap underline underline-offset-4">
      {switchTo.label}
    </Link>
  ) : (
    <form action={logOut}>
      <button type="submit" className="min-h-9 text-sm font-semibold underline underline-offset-4">
        Log out
      </button>
    </form>
  );

  return (
    <div className="lg:pl-56 print:pl-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>
      <aside className="on-dark print:hidden bg-navy text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-56 lg:flex-col lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2 lg:block lg:p-5">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="PH-UCRS home" className="inline-block">
              <Logo />
            </Link>
            {switchTo && <SampleTag className="hidden min-[380px]:inline-block lg:hidden">Sample</SampleTag>}
          </div>
          <p className="mt-3 hidden text-sm text-white/75 lg:block">Philippine Universal Credit Record System</p>
          <div className="lg:hidden">{accountAction}</div>
        </div>
        {/* One row that scrolls sideways on smaller screens, so the page content starts near the top. */}
        <nav ref={navRef} aria-label="Main" className="relative overflow-x-auto px-4 pb-3 [scrollbar-width:none] lg:flex-1 lg:overflow-visible lg:px-3">
          <ul className="flex gap-1 lg:flex-col">
            {nav.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    onClick={clearNotice}
                    aria-current={active ? "page" : undefined}
                    className={`relative isolate block rounded-md px-3 py-2.5 text-sm whitespace-nowrap transition-colors duration-150 lg:text-base ${
                      active ? "font-semibold text-white" : "text-white/85 hover:bg-white/10"
                    }`}
                  >
                    {/* The highlight slides from the old page's link to the new one. */}
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        transition={{ type: "spring", bounce: 0, visualDuration: 0.3 }}
                        className="absolute inset-0 -z-10 rounded-md bg-periwinkle"
                      />
                    )}
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="hidden border-t border-white/10 bg-navy-light p-5 lg:block">
          {switchTo && <SampleTag className="mb-2 inline-block" />}
          <p className="font-semibold">{user.name}</p>
          <p className="text-sm break-words text-white/75">{user.detail}</p>
          <div className="mt-3">{accountAction}</div>
        </div>
      </aside>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8 print:p-0">
        <div role="status">
          <AnimatePresence initial={false} mode="wait">
            {notice && (
              <motion.div
                key={notice}
                initial={{ opacity: 0, y: -14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.16, ease: "easeIn" } }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="mb-6 flex items-center justify-between gap-4 rounded-lg border-l-4 border-periwinkle bg-white px-4 py-3 shadow-card"
              >
                <p>{notice}</p>
                <button type="button" onClick={clearNotice} className="text-link min-h-11 px-2">
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="mt-10 border-t border-grey pt-5 text-muted print:mt-3 print:pt-2">
          <Disclaimer className="print:text-xs" />
          <p className="mt-2 text-sm print:hidden">
            {switchTo
              ? `Sample data as of ${formatDate(AS_OF)}. Changes reset when you reload the page.`
              : null}{" "}
            <Link href="/privacy" className="text-link">
              Privacy notice
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
