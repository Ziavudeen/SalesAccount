import { useEffect } from "react";

/** The browser tab names the screen: "Deals · Accountable" (spec 2.7). */
export function documentTitle(title?: string | null): string {
  return title ? `${title} · Accountable` : "Accountable";
}

export function useDocumentTitle(title?: string | null) {
  useEffect(() => {
    document.title = documentTitle(title);
  }, [title]);
}
