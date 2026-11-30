"use client";

import { useState } from "react";
import { useDemo } from "@/components/demo-state";
import { PageTitle } from "@/components/ui";
import { formatDate } from "@/lib/format";

const MAX_BYTES = 4 * 1024 * 1024;

export default function DocumentsPage() {
  const { documents, addDocument } = useDemo();
  const [error, setError] = useState("");

  // Only the file name is kept. The file itself is never read or uploaded.
  function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      setError("Choose an image or a PDF.");
    } else if (file.size > MAX_BYTES) {
      setError("Choose a file that is 4 MB or smaller.");
    } else {
      setError("");
      addDocument(file.name);
    }
  }

  return (
    <>
      <PageTitle title="Documents">
        Keep receipts and other proof here. In this demo, only the file name is listed and nothing is uploaded.
      </PageTitle>
      <section className="panel mb-6 p-5">
        <label className="block font-semibold">
          Add a receipt or document
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFile}
            aria-describedby="file-help file-error"
            className="field font-normal file:mr-4 file:rounded file:border-0 file:bg-gold file:px-4 file:py-2 file:font-semibold file:text-navy"
          />
        </label>
        <p id="file-help" className="mt-2 text-sm text-muted">
          Image or PDF, up to 4 MB. Please don&apos;t use a real document.
        </p>
        <p id="file-error" role="alert" className="font-semibold text-red">
          {error}
        </p>
      </section>
      <section className="panel p-5">
        <h2 className="text-lg font-bold">Your documents</h2>
        <ul className="mt-2 divide-y divide-grey/60">
          {documents.map(({ name, added }, i) => (
            <li key={documents.length - i} className="flex flex-wrap justify-between gap-2 py-3">
              <span className="min-w-0 break-all">{name}</span>
              <span className="text-sm text-muted">Added {formatDate(added)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
