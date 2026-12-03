"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

// The panel drops in, then its links follow one after another. Closing is quicker and all at once.
const panel = {
  closed: { opacity: 0, y: -12, transition: { duration: 0.16, ease: "easeIn" } },
  open: { opacity: 1, y: 0, transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.05, delayChildren: 0.04 } },
};
const item = {
  closed: { opacity: 0, x: -10 },
  open: { opacity: 1, x: 0, transition: { duration: 0.24, ease: "easeOut" } },
};

// The phone and tablet menu for public pages. Wide screens show the same links in the header.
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
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((value) => !value)}
        className="btn-ghost px-3"
      >
        <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <AnimatePresence initial={false} mode="wait">
            <motion.path
              key={open ? "close" : "open"}
              d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"}
              initial={{ opacity: 0, rotate: -45 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: 45 }}
              transition={{ duration: 0.14 }}
              style={{ transformOrigin: "12px 12px" }}
            />
          </AnimatePresence>
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            key="menu"
            id="site-menu"
            aria-label="Main"
            variants={panel}
            initial="closed"
            animate="open"
            exit="closed"
            className="absolute inset-x-0 top-full border-b border-grey/70 bg-white shadow-raised"
          >
            <ul className="px-4 py-2">
              {links.map(([href, label]) => (
                <motion.li key={href} variants={item}>
                  <Link href={href} onClick={close} className="flex min-h-12 items-center border-b border-grey/50 font-semibold">
                    {label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <motion.div variants={item} className="grid px-4 pt-2 pb-4">
              <Link href="/register" onClick={close} className="btn-secondary">
                Create an account
              </Link>
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
