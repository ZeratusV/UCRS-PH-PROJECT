"use client";

import { usePathname } from "next/navigation";
import { SampleBadge } from "./sample-badge";

// The regulator view is the only public page that shows sample data.
export function PublicSampleBadge() {
  return usePathname() === "/regulator" ? <SampleBadge tone="light" /> : null;
}
