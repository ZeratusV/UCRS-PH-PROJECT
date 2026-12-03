// Shown while an account page loads its records. Shaped like a typical page: title, summary cards, then a table.
function Bar({ className }) {
  return <div className={`rounded-md bg-mist ${className}`} />;
}

export default function AccountLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="mb-6 space-y-2">
        <Bar className="h-8 w-56" />
        <Bar className="h-4 w-full max-w-md" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="panel space-y-3 p-5">
            <Bar className="h-4 w-32" />
            <Bar className="h-8 w-40" />
            <Bar className="h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="panel mt-5 overflow-hidden">
        <div className="p-4">
          <Bar className="h-5 w-40" />
        </div>
        <div className="divide-y divide-grey/60 border-t border-grey">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <Bar className="h-4 w-20" />
              <Bar className="h-4 flex-1" />
              <Bar className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
