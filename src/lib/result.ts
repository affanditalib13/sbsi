// The result page's rules, kept out of the page so they can be tested (ticket 9).
// Pure: no React, no browser APIs, no dates. The page passes in what it reads from the browser.
// Scoring stays in screen.ts: these only read a ScreenResult or build the link.

import { encode } from "./share";
import type { Role, ScreenResult, SharedScreen } from "./types";

/**
 * Which explanation goes under the route (mockup: why_lo, why_hi, why_tot):
 * "low"   - Low exposure: total within LOW_MAX and no dimension High.
 * "high"  - Higher exposure because at least one dimension is High (whatever the total).
 * "total" - Higher exposure because the total is above LOW_MAX, with no dimension High.
 * The page adds the "focus appraisal" sentence after "high" and "total".
 * This repeats the High check from the route rule in screen.ts. If that rule changes, change
 * this too, and the why_* labels in text.ts.
 */
export type Why = "low" | "high" | "total";

export function whyRoute(r: ScreenResult): Why {
  if (r.route === "Low exposure") return "low";
  return Object.values(r.perDimension).some((d) => d.rating === "High") ? "high" : "total";
}

/**
 * The link to copy: the origin, /result and a fragment rebuilt from the decoded screen. So the
 * copy carries only what the result shows: no unknown keys, and no B1 or note on a PBT-mode link.
 */
export function shareLink(origin: string, s: SharedScreen): string {
  return `${origin.replace(/\/+$/, "")}/result#${encode(s)}`;
}

/**
 * Tries to copy text with the given writer (the browser's clipboard, passed in by the page).
 * Returns false, and never throws, if there is no writer (no clipboard, as on plain http) or it
 * fails (permission refused). The page then shows the "Copy failed" message and the link.
 */
export async function tryCopy(text: string, write: ((t: string) => Promise<void>) | undefined): Promise<boolean> {
  if (typeof write !== "function") return false;
  try {
    await write(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * True when the page shows the shared-result view (ticket 10): a PBT-mode result read by a KE
 * officer or the pilot lead. They get the "shared by a PBT officer" banner and, as B1 was not
 * asked, "Continue in KE mode". The link cannot tell who made it, so a KE officer reading their
 * own PBT self-check sees the same view.
 */
export function isSharedView(s: SharedScreen, role: Role | null | undefined): boolean {
  return s.mode === "pbt" && (role === "ke" || role === "lead");
}

/**
 * Where "Continue in KE mode" goes: the KE-mode form, with the 15 answers in a PBT-mode link
 * after "#" (never sent to Vercel). The form reads it with prefillFrom() in form.ts. It never
 * carries B1 or a note.
 */
export function continueHref(s: SharedScreen): string {
  return `/screen#${encode({ mode: "pbt", answers: s.answers })}`;
}
