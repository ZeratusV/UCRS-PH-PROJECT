"use client";

import { animate, inView } from "motion";
import { useEffect } from "react";

// Fades .reveal elements up as they scroll into view, once. Only elements still below the fold are hidden first,
// so the page is complete without JavaScript, when printing and for people who ask for less motion.
export function RevealOnScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const below = [...document.querySelectorAll(".reveal")].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    for (const el of below) el.dataset.reveal = "pending";
    const stop = inView(
      below,
      (el) => {
        el.dataset.reveal = "shown";
        animate(el, { opacity: [0, 1], y: [14, 0] }, { duration: 0.65, ease: "easeOut" }).then(() => {
          delete el.dataset.reveal;
        });
      },
      { amount: 0.12 },
    );
    return () => {
      stop();
      for (const el of below) delete el.dataset.reveal;
    };
  }, []);
  return null;
}
