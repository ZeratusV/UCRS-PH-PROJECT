import { CIC_DISPUTE_URL } from "@/lib/cic";

// Tells people where to dispute information held by CIC. Disputes about records in CreditReady are made here instead.
export function CicDisputeNote() {
  return (
    <aside className="panel-muted mt-5 p-5">
      <h2 className="text-lg font-bold tracking-tight">Disputes about CIC information</h2>
      <p className="mt-1 max-w-[70ch] text-muted">
        CIC handles these, not CreditReady. The link opens the CIC website in a new tab. CreditReady doesn&apos;t send or track disputes with
        CIC.
      </p>
      <a href={CIC_DISPUTE_URL} target="_blank" rel="noopener noreferrer" className="text-link mt-2 inline-flex min-h-11 items-center">
        Go to the CIC dispute website
      </a>
    </aside>
  );
}
