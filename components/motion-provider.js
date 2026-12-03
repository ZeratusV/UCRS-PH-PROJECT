"use client";

import { MotionConfig } from "motion/react";

// People who ask their system for less motion get fades only, with no movement.
export function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
