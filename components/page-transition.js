import { ViewTransition } from "react";

// Templates use this because they reload on navigation, while layouts stay in place.
// The root one covers moves between sections. The others cover pages inside a section.
// Browsers without view transitions change pages normally.
export function PageTransition({ children }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
