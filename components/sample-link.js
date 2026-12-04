"use client";

import Link from "next/link";
import { useDemo } from "./demo-state";

// A link to a sample account that first picks which pair of sample accounts to show.
export function SampleLink({ scenario, ...props }) {
  const { setScenario } = useDemo();
  return <Link onClick={() => setScenario(scenario)} {...props} />;
}
