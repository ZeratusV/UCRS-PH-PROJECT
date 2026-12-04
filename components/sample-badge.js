// The one mark that tells a visitor they are in a sample account. "dark" is for the navy menu, "light" for the page header.
export function SampleBadge({ tone = "dark", className = "" }) {
  const colors = tone === "dark" ? "bg-gold text-navy" : "border border-navy/40 text-navy";
  return (
    <span className={`rounded-sm px-1.5 py-0.5 text-[0.65rem] leading-none font-bold tracking-wider whitespace-nowrap ${colors} ${className}`}>
      SAMPLE
    </span>
  );
}
