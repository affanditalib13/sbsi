// The net burden worksheet's arithmetic (ticket 12; ARCHITECTURE.md section 5, "Net burden
// worksheet", and SBSI_MVP_Brief_v3.md section 10, the Standard Cost Model).
// Pure: no React, no browser APIs. Nothing here scores answers: "Fill from pilot dashboard" only
// reads the figures pilotFigures() worked out with screen().

import { BURDEN_SAMPLE } from "../config/burdenSample";
import type { BurdenKind, BurdenStep, Lang, PilotFigures } from "./types";

/**
 * Rounds to 2 decimal places, and never gives -0.
 * Hours are rounded before they are added up, and the verdict reads the rounded net: computer
 * arithmetic makes 0.1 × 3 − 0.3 a tiny positive number, which would wrongly read as "adds
 * burden". So the page shows exactly the figure the One-In-One-Out test is applied to.
 */
export function round2(x: number): number {
  return Math.round(x * 100) / 100 || 0;
}

/** Hours per year = time per case (hours) × cases per year × officers, to 2 decimal places. */
export function hoursPerYear(step: BurdenStep): number {
  const h = step.timePerCase * step.casesPerYear * step.officers;
  return Number.isFinite(h) && h > 0 ? round2(h) : 0;
}

/**
 * Net burden = hours added − hours saved, each to 2 decimal places.
 * One-In-One-Out (Act 867) is met when the net is 0 or less.
 */
export function netBurden(steps: BurdenStep[]): { added: number; saved: number; net: number; met: boolean } {
  const sum = (kind: BurdenKind) => round2(steps.filter((s) => s.kind === kind).reduce((a, s) => a + hoursPerYear(s), 0));
  const added = sum("added");
  const saved = sum("saved");
  const net = round2(added - saved);
  return { added, saved, net, met: net <= 0 };
}

/** The largest figure a box takes. Anything bigger is a typing mistake. */
export const MAX_FIGURE = 1_000_000;
const FIGURE = /^(\d+(\.\d*)?|\.\d+)$/; // plain number: no sign, no exponent, no "Infinity"

/**
 * Reads what was typed in one box. Blank counts as 0 and is not an error. Anything that is not a
 * plain number from 0 to MAX_FIGURE also counts as 0, and `invalid` is true so the page marks it.
 */
export function readFigure(raw: string): { value: number; invalid: boolean } {
  const s = raw.trim();
  if (s === "") return { value: 0, invalid: false };
  if (!FIGURE.test(s)) return { value: 0, invalid: true };
  const value = Number(s);
  if (!Number.isFinite(value) || value > MAX_FIGURE) return { value: 0, invalid: true };
  return { value, invalid: false };
}

/** The step "Fill from pilot dashboard" writes into. */
export type FillTarget = "screen" | "followUp" | "lowAppraisal";

/** One row of the worksheet as the page holds it: the boxes keep what was typed. */
export interface WorksheetStep {
  id: number; // stable, for React keys and focus
  nameKey?: string; // the sample's name label, shown until the name is edited
  name: string | null; // what was typed; null = still the sample's name
  kind: BurdenKind;
  time: string;
  cases: string;
  officers: string;
  /** Kept when the step is renamed, so Fill still finds it. */
  fills?: FillTarget;
}

/** The sample steps as worksheet rows, numbered from 1: what the worksheet starts with. */
export function sampleSteps(): WorksheetStep[] {
  return BURDEN_SAMPLE.map((s, i) => ({
    id: i + 1,
    nameKey: s.nameKey,
    name: null,
    kind: s.kind,
    time: String(s.timePerCase),
    cases: String(s.casesPerYear),
    officers: String(s.officers),
    fills: s.fills,
  }));
}

/** A worksheet row as figures, and whether any box in it is not a valid number. */
export function toStep(w: WorksheetStep): BurdenStep & { invalid: boolean } {
  const t = readFigure(w.time);
  const c = readFigure(w.cases);
  const o = readFigure(w.officers);
  return {
    kind: w.kind,
    timePerCase: t.value,
    casesPerYear: c.value,
    officers: o.value,
    invalid: t.invalid || c.invalid || o.invalid,
  };
}

/** The pilot figures Fill used, for the message under the worksheet. */
export interface FillUsed {
  n: number; // applications on the dashboard
  medianMinutes: number;
  screenHours: number; // median screen time in hours, to 3 decimal places
  casesPerYear: number; // as typed in the screen step
  withNotSure: number; // applications with at least one Not sure answer
  lowCount: number; // applications routed Low exposure
  followUpCases: number; // cases per year × share with a Not sure, whole cases
  lowCases: number; // cases per year × share routed Low, whole cases
}

export type FillResult =
  | { ok: true; steps: WorksheetStep[]; used: FillUsed; skipped: FillTarget[] }
  | { ok: false; reason: "noRows" | "noScreenStep" | "noCases" };

/**
 * "Fill from pilot dashboard" (ARCHITECTURE.md section 5): the figures the dashboard shows,
 * applied to the cases per year typed in the screen step.
 * - Screen step: time per case = the median screen time, in hours to 3 decimal places.
 * - Follow-up step: cases per year × the share of applications with at least one Not sure.
 * - Low-exposure appraisal step: cases per year × the share routed Low exposure.
 * Cases are whole numbers, worked out from the exact shares. Nothing else changes.
 * Nothing is filled when the dashboard has no applications, the screen step was removed, or its
 * cases per year is blank, 0 or not a number: the cases are never guessed. A follow-up or Low
 * step that was removed is skipped and listed in `skipped`.
 */
export function fillFromPilot(steps: WorksheetStep[], f: PilotFigures): FillResult {
  if (f.n === 0 || f.medianMinutes === null) return { ok: false, reason: "noRows" };
  const screen = steps.find((s) => s.fills === "screen");
  if (!screen) return { ok: false, reason: "noScreenStep" };
  const cases = readFigure(screen.cases);
  if (cases.invalid || cases.value === 0) return { ok: false, reason: "noCases" };

  const withNotSure = f.results.filter((r) => r.result.followUp.length > 0).length;
  const used: FillUsed = {
    n: f.n,
    medianMinutes: f.medianMinutes,
    screenHours: Math.round((f.medianMinutes / 60) * 1000) / 1000,
    casesPerYear: cases.value,
    withNotSure,
    lowCount: f.lowCount,
    followUpCases: Math.round((cases.value * withNotSure) / f.n),
    lowCases: Math.round((cases.value * f.lowCount) / f.n),
  };
  const filled: Record<FillTarget, Partial<WorksheetStep>> = {
    screen: { time: String(used.screenHours) },
    followUp: { cases: String(used.followUpCases) },
    lowAppraisal: { cases: String(used.lowCases) },
  };
  const skipped = (["followUp", "lowAppraisal"] as const).filter((x) => !steps.some((s) => s.fills === x));
  return {
    ok: true,
    steps: steps.map((s) => (s.fills ? { ...s, ...filled[s.fills] } : s)),
    used,
    skipped,
  };
}

const LOCALE: Record<Lang, string> = { en: "en-GB", bm: "ms-MY" };

/** A figure for the page: up to 2 decimal places (3 for `digits: 3`), never "-0". */
export function formatNumber(x: number, lang: Lang, opts: { digits?: number; grouping?: boolean } = {}): string {
  const d = opts.digits ?? 2;
  const r = Math.round(x * 10 ** d) / 10 ** d || 0;
  return r.toLocaleString(LOCALE[lang], { maximumFractionDigits: d, useGrouping: opts.grouping ?? true });
}

/** The net burden with its sign: "+12.5" adds burden, "-80.4" saves it, "0" is neutral. */
export function formatNet(net: number, lang: Lang): string {
  const s = formatNumber(net, lang);
  return net > 0 ? `+${s}` : s;
}

/** The words "Copy figures" needs, in the page's language. */
export interface CopyWords {
  head: [string, string, string, string, string, string]; // step, added or saved, time, cases, officers, hours
  added: string;
  saved: string;
  unnamed: string; // for a step with no name
  lines: string[]; // the lines after the table: net, sum, verdict, where the figures came from
}

/**
 * The worksheet as plain text for "Copy figures": one tab-separated line per step, so it pastes
 * into a spreadsheet as a table, then the lines in `words.lines`. Boxes that are not valid
 * numbers are copied as 0, as they are counted.
 */
export function figuresText(rows: { name: string; step: BurdenStep }[], lang: Lang, words: CopyWords): string {
  const n = (x: number) => formatNumber(x, lang, { digits: 3, grouping: false });
  const table = rows.map(({ name, step }) =>
    [
      name.replace(/[\t\r\n]+/g, " ").trim() || words.unnamed, // a tab or line break would split the row
      step.kind === "added" ? words.added : words.saved,
      n(step.timePerCase),
      n(step.casesPerYear),
      n(step.officers),
      formatNumber(hoursPerYear(step), lang, { grouping: false }),
    ].join("\t"),
  );
  return [words.head.join("\t"), ...table, "", ...words.lines].join("\n");
}
