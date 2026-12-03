"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

// The phone menu for public pages. Wider screens show the same links in the header.
export function PublicMenu({ links }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((value) => !value)}
        className="btn-ghost px-3"
      >
        <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <AnimatePresence>
        {open && (
        <motion.nav
          key="menu"
          id="site-menu"
          aria-label="Main"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="absolute inset-x-0 top-full border-b border-grey/70 bg-white shadow-raised"
        >
          <ul className="px-4 py-2">
            {links.map(([href, label]) => (
              <li key={href}>
                <Link href={href} onClick={close} className="flex min-h-12 items-center border-b border-grey/50 font-semibold">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="grid px-4 pt-2 pb-4">
            <Link href="/register" onClick={close} className="btn-secondary">
              Register
            </Link>
          </div>
        </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
