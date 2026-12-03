"use client";

import { animate, inView } from "motion";
import { useEffect } from "react";

const STAGGER = 0.09;

// Fades .reveal elements up as they scroll into view, once. Elements that come into view together, such as a row
// of cards, follow one another. Only elements still below the fold are hidden first, so the page is complete
// without JavaScript, when printing and for people who ask for less motion.
export function RevealOnScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const below = [...document.querySelectorAll(".reveal")].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    for (const el of below) el.dataset.reveal = "pending";

    let batch = [];
    let frame;
    const play = () => {
      batch.forEach((el, i) => {
        // Stays hidden through its delay. "shown" lets anything inside it, such as the score bar, start animating.
        el.style.opacity = "0";
        el.dataset.reveal = "shown";
        animate(el, { opacity: [0, 1], y: [36, 0] }, { duration: 0.7, delay: Math.min(i, 5) * STAGGER, ease: "easeOut" }).then(() => {
          delete el.dataset.reveal;
          el.style.removeProperty("opacity");
        });
      });
      batch = [];
      frame = undefined;
    };
    const stop = inView(
      below,
      (el) => {
        batch.push(el);
        frame ??= requestAnimationFrame(play);
      },
      { amount: 0.15 },
    );
    return () => {
      stop();
      if (frame) cancelAnimationFrame(frame);
      for (const el of below) {
        delete el.dataset.reveal;
        el.style.removeProperty("opacity");
      }
    };
  }, []);
  return null;
}
