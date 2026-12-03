import Link from "next/link";
import { PageTitle } from "./ui";

export function NoAccess() {
  return (
    <>
      <PageTitle title="You don't have access to this business">
        It may not have approved your request, or its consent may have ended or been cancelled.
      </PageTitle>
      <Link href="/account" className="btn-secondary">
        Back to businesses
      </Link>
    </>
  );
}
