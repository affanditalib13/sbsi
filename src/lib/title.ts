// The browser tab title for each page (WCAG 2.4.2 "Page titled"), as a text.ts key.
// Pure: the page frame (components/PageTitle.tsx) looks the key up and renders it as <title>,
// so the title follows the EN/BM switch and Next.js announces it on each move between pages.

import type { TextKey } from "@/config/text";

/** Text key for the page's own name, or null for the start page (which shows only the app name). */
export function pageTitleKey(pathname: string): TextKey | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  switch (path) {
    case "/":
      return null;
    case "/login":
      return "li_h1";
    case "/screen":
      return "fm_h1";
    case "/result":
      return "title_result";
    case "/pilot":
      return "d_h1";
    case "/burden":
      return "ac5";
    default:
      return "nf_h"; // any other address shows the not-found page
  }
}
