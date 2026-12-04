// Demo sign-in data: the three demo officers, the demo allow list, and which role opens which
// screen (ARCHITECTURE.md section 12). Data only: the rules that read it are in src/lib/access.ts.
//
// This is a DEMO (decision D7). It runs in the browser and protects nothing. Real sign-in, with
// every role check on a server, comes after the defence on 7 January 2027.

import type { Role } from "@/lib/types";

export const ROLES: readonly Role[] = ["pbt", "ke", "lead"];

/** Any .gov.my address not on the allow list gets this role. */
export const DEFAULT_ROLE: Role = "pbt";

/** The three one-click demo officers, as in the mockup. Illustrative personas, not real people. */
export const DEMO_OFFICERS: readonly { role: Role; name: string; email: string }[] = [
  { role: "pbt", name: "Puan Aisyah", email: "aisyah@pbtsampel.gov.my" },
  { role: "ke", name: "Encik Hafiz", email: "hafiz@ekonomi.gov.my" },
  { role: "lead", name: "Puan Liyana", email: "liyana@ekonomi.gov.my" },
];

/** Demo allow list: emails that get a role other than DEFAULT_ROLE. Kept by the pilot lead. */
export const DEMO_ALLOW_LIST: Readonly<Record<string, Role>> = {
  "hafiz@ekonomi.gov.my": "ke",
  "liyana@ekonomi.gov.my": "lead",
};

/**
 * The screens the access table speaks about. `/screen` and `/result` are each two screens,
 * told apart by mode: `?mode=pbt` on the form, `m=` in the result link.
 */
export type Screen = "start" | "screenPbt" | "screenKe" | "resultPbt" | "resultKe" | "pilot" | "burden";

/** Which roles can open each screen (ARCHITECTURE.md section 12, "Who can open what"). */
export const ACCESS: Readonly<Record<Screen, readonly Role[]>> = {
  start: ["pbt", "ke", "lead"],
  screenPbt: ["pbt", "ke", "lead"],
  screenKe: ["ke", "lead"], // a PBT officer is moved to /screen?mode=pbt instead of refused
  resultPbt: ["pbt", "ke", "lead"], // own or shared: the link cannot tell, and need not
  resultKe: ["ke", "lead"],
  pilot: ["lead"],
  burden: ["lead"],
};

/** Routes behind the demo sign-in. `/login` and the not-found page are open to everyone. */
export const GATED_ROUTES = ["/", "/screen", "/result", "/pilot", "/burden"] as const;
export type GatedRoute = (typeof GATED_ROUTES)[number];
