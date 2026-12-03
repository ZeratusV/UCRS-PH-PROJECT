"use client";

// Shown if a page or form fails, such as when the database can't be reached.
export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-3xl font-bold tracking-tight">This page couldn&apos;t load</h1>
      <p className="mt-3 text-muted">
        The site may be having trouble reaching its database. Reload the page to try again. If you just submitted
        something, check whether it was saved before sending it again.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => window.location.reload()} className="btn-primary">
          Reload the page
        </button>
        {/* A full page load clears the error. */}
        <a href="/" className="btn-secondary">
          Go to the home page
        </a>
      </div>
    </main>
  );
}
