// The sample steps the net burden worksheet starts with (ticket 12). Data only.
// Copied from the mockup's WS0 (public/mockups/index.html). They are made-up estimates, and the
// page says so: the pilot lead replaces them with the pilot's figures and KE's own estimates.
// Net: 9.6 + 17.5 + 12.5 added − 60 − 60 saved = −80.4 hours a year.

import type { BurdenKind } from "@/lib/types";
import type { FillTarget } from "@/lib/burden";
import type { TextKey } from "./text";

export interface BurdenSampleStep {
  nameKey: TextKey;
  kind: BurdenKind;
  timePerCase: number; // hours
  casesPerYear: number;
  officers: number;
  /** The figure "Fill from pilot dashboard" writes into this step, if any. */
  fills?: FillTarget;
}

export const BURDEN_SAMPLE: readonly BurdenSampleStep[] = [
  { nameKey: "w_s1", kind: "added", timePerCase: 0.08, casesPerYear: 120, officers: 1, fills: "screen" },
  { nameKey: "w_s2", kind: "added", timePerCase: 0.25, casesPerYear: 70, officers: 1, fills: "followUp" },
  { nameKey: "w_s3", kind: "added", timePerCase: 0.5, casesPerYear: 25, officers: 1 },
  { nameKey: "w_s4", kind: "saved", timePerCase: 1.5, casesPerYear: 40, officers: 1 },
  { nameKey: "w_s5", kind: "saved", timePerCase: 2, casesPerYear: 30, officers: 1, fills: "lowAppraisal" },
];
