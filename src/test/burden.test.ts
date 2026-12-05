import { describe, expect, it } from "vitest";
import { BURDEN_SAMPLE } from "../config/burdenSample";
import {
  MAX_FIGURE,
  figuresText,
  fillFromPilot,
  formatNet,
  formatNumber,
  hoursPerYear,
  netBurden,
  readFigure,
  round2,
  sampleSteps,
  toStep,
  type CopyWords,
} from "../lib/burden";
import { SAMPLE_ROWS, parsePilotCsv, pilotFigures } from "../lib/pilot";
import type { BurdenStep } from "../lib/types";

// Ticket 12: the net burden worksheet (ARCHITECTURE.md section 5, "Net burden worksheet";
// SBSI_MVP_Brief_v3.md section 10).

const added = (timePerCase: number, casesPerYear: number, officers = 1): BurdenStep => ({
  kind: "added",
  timePerCase,
  casesPerYear,
  officers,
});
const saved = (timePerCase: number, casesPerYear: number, officers = 1): BurdenStep => ({
  ...added(timePerCase, casesPerYear, officers),
  kind: "saved",
});

const sheet = sampleSteps;

describe("hours per year = time per case × cases per year × officers", () => {
  it("multiplies the three figures", () => {
    expect(hoursPerYear(added(0.5, 25, 1))).toBe(12.5);
    expect(hoursPerYear(added(0.25, 70, 2))).toBe(35);
    expect(hoursPerYear(added(1.5, 40, 3))).toBe(180);
  });

  it("is 0 when any figure is 0", () => {
    expect(hoursPerYear(added(0, 120, 1))).toBe(0);
    expect(hoursPerYear(added(0.5, 0, 1))).toBe(0);
    expect(hoursPerYear(added(0.5, 120, 0))).toBe(0);
  });

  it("rounds to 2 decimal places", () => {
    expect(hoursPerYear(added(0.1, 3))).toBe(0.3); // 0.30000000000000004 in raw arithmetic
    expect(hoursPerYear(added(0.063, 120))).toBe(7.56);
    expect(hoursPerYear(added(0.001, 1))).toBe(0);
  });

  it("never gives a negative, NaN or Infinity", () => {
    expect(hoursPerYear(added(-1, 10))).toBe(0);
    expect(hoursPerYear(added(Number.NaN, 10))).toBe(0);
    expect(hoursPerYear(added(Number.POSITIVE_INFINITY, 10))).toBe(0);
  });
});

describe("net burden = added − saved, and One-In-One-Out is met at net ≤ 0", () => {
  it("adds up each kind and takes saved from added", () => {
    expect(netBurden([added(0.5, 20), added(1, 10), saved(2, 5)])).toEqual({ added: 20, saved: 10, net: 10, met: false });
  });

  it("works out the mockup's sample steps: 39.6 added, 120 saved, net −80.4, met", () => {
    const steps = sheet().map(toStep);
    expect(steps.map(hoursPerYear)).toEqual([9.6, 17.5, 12.5, 60, 60]);
    expect(netBurden(steps)).toEqual({ added: 39.6, saved: 120, net: -80.4, met: true });
  });

  it("is met at exactly 0", () => {
    expect(netBurden([added(1, 10), saved(2, 5)])).toEqual({ added: 10, saved: 10, net: 0, met: true });
  });

  it("is met at a net that is 0 only after rounding the hours (0.1 × 3 against 0.3)", () => {
    const r = netBurden([added(0.1, 3), saved(0.3, 1)]);
    expect(r.net).toBe(0);
    expect(Object.is(r.net, -0)).toBe(false);
    expect(r.met).toBe(true);
  });

  it("is not met at 0.01 hours over", () => {
    expect(netBurden([added(1, 10.01), saved(1, 10)])).toEqual({ added: 10.01, saved: 10, net: 0.01, met: false });
  });

  it("is met just under 0", () => {
    expect(netBurden([added(1, 9.99), saved(1, 10)]).met).toBe(true);
  });

  it("is met, at 0, with no steps or with only zeros", () => {
    expect(netBurden([])).toEqual({ added: 0, saved: 0, net: 0, met: true });
    expect(netBurden([added(0, 0, 0), saved(0, 0, 0)])).toEqual({ added: 0, saved: 0, net: 0, met: true });
  });

  it("is not met when only added steps have hours", () => {
    expect(netBurden([added(0.1, 1)])).toMatchObject({ net: 0.1, met: false });
  });

  it("never gives -0", () => {
    expect(Object.is(round2(-0.001), -0)).toBe(false);
    expect(Object.is(round2(-0), -0)).toBe(false);
  });
});

describe("reading a box", () => {
  it("reads plain numbers", () => {
    expect(readFigure("0.08")).toEqual({ value: 0.08, invalid: false });
    expect(readFigure(" 120 ")).toEqual({ value: 120, invalid: false });
    expect(readFigure(".5")).toEqual({ value: 0.5, invalid: false });
    expect(readFigure("2.")).toEqual({ value: 2, invalid: false });
    expect(readFigure(String(MAX_FIGURE))).toEqual({ value: MAX_FIGURE, invalid: false });
  });

  it("counts a blank box as 0, without an error", () => {
    expect(readFigure("")).toEqual({ value: 0, invalid: false });
    expect(readFigure("   ")).toEqual({ value: 0, invalid: false });
  });

  it("counts anything else as 0 and marks it", () => {
    for (const s of ["abc", "-1", "+1", "1e3", "Infinity", "1,5", "1 000", "0x10", "1.2.3", "9".repeat(400), "1000001"]) {
      expect(readFigure(s), s).toEqual({ value: 0, invalid: true });
    }
  });

  it("marks a row with any bad box, and counts that box as 0", () => {
    const w = { ...sheet()[0], time: "abc" };
    expect(toStep(w)).toEqual({ kind: "added", timePerCase: 0, casesPerYear: 120, officers: 1, invalid: true });
    expect(toStep(sheet()[0]).invalid).toBe(false);
  });
});

describe("Fill from pilot dashboard", () => {
  const sampleFigures = () => pilotFigures(SAMPLE_ROWS);

  // The 12 samples: median 3.75 min, 7 of 12 with a Not sure answer, 7 of 12 routed Low at
  // LOW_MAX = 4. When ticket 14 changes LOW_MAX, count the Low ones again and update this test.
  it("uses the dashboard's figures with the cases per year typed in the screen step", () => {
    const r = fillFromPilot(sheet(), sampleFigures());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.used).toEqual({
      n: 12,
      medianMinutes: 3.75,
      screenHours: 0.063, // 3.75 / 60 = 0.0625, to 3 decimal places
      casesPerYear: 120,
      withNotSure: 7,
      lowCount: 7,
      followUpCases: 70,
      lowCases: 70,
    });
    expect(r.skipped).toEqual([]);
    expect(r.steps.map((s) => [s.time, s.cases])).toEqual([
      ["0.063", "120"],
      ["0.25", "70"],
      ["0.5", "25"],
      ["1.5", "40"],
      ["2", "70"],
    ]);
  });

  it("uses a loaded CSV the same way", () => {
    const csv = ["P01,A,X,nnnnnnnnnnnnnnn,2,low", "P02,B,X,unnnnnnnnnnnnnn,4,low", "P03,C,X,yyyyyyyyyyyyyyy,9,higher"].join("\n");
    const steps = sheet().map((s) => (s.fills === "screen" ? { ...s, cases: "300" } : s));
    const r = fillFromPilot(steps, pilotFigures(parsePilotCsv(csv).rows));
    expect(r.ok && r.used).toMatchObject({ n: 3, medianMinutes: 4, screenHours: 0.067, withNotSure: 1, lowCount: 2 });
    expect(r.ok && r.steps.map((s) => s.cases)).toEqual(["300", "100", "25", "40", "200"]);
  });

  it("works out cases from the exact share, not a rounded percentage", () => {
    // 1 of 3 with a Not sure, 1,000 cases: 333, not 330 (33%).
    const csv = ["P01,A,X,unnnnnnnnnnnnnn,2,low", "P02,B,X,nnnnnnnnnnnnnnn,2,low", "P03,C,X,yyyyyyyyyyyyyyy,2,higher"].join("\n");
    const steps = sheet().map((s) => (s.fills === "screen" ? { ...s, cases: "1000" } : s));
    const r = fillFromPilot(steps, pilotFigures(parsePilotCsv(csv).rows));
    expect(r.ok && r.used.followUpCases).toBe(333);
  });

  it("still finds a step that was renamed", () => {
    const steps = sheet().map((s) => ({ ...s, name: "renamed" }));
    const r = fillFromPilot(steps, sampleFigures());
    expect(r.ok && r.steps[0].time).toBe("0.063");
  });

  it("skips a follow-up or Low step that was removed, and says which", () => {
    const steps = sheet().filter((s) => s.fills !== "lowAppraisal");
    const r = fillFromPilot(steps, sampleFigures());
    expect(r.ok && r.skipped).toEqual(["lowAppraisal"]);
    expect(r.ok && r.steps.map((s) => s.cases)).toEqual(["120", "70", "25", "40"]);
  });

  it("fills nothing when the screen step was removed", () => {
    expect(fillFromPilot(sheet().slice(1), sampleFigures())).toEqual({ ok: false, reason: "noScreenStep" });
  });

  it("fills nothing, and never guesses, when the screen step's cases per year is blank, 0 or not a number", () => {
    for (const cases of ["", "0", "abc", "-5"]) {
      const steps = sheet().map((s) => (s.fills === "screen" ? { ...s, cases } : s));
      expect(fillFromPilot(steps, sampleFigures()), cases).toEqual({ ok: false, reason: "noCases" });
    }
  });

  it("fills nothing when the dashboard has no applications", () => {
    expect(fillFromPilot(sheet(), pilotFigures([]))).toEqual({ ok: false, reason: "noRows" });
  });

  it("changes nothing else, and leaves the steps it was given as they were", () => {
    const before = sheet();
    const copy = structuredClone(before);
    const r = fillFromPilot(before, sampleFigures());
    expect(before).toEqual(copy);
    expect(r.ok && r.steps.map((s) => [s.id, s.name, s.kind, s.officers])).toEqual(copy.map((s) => [s.id, s.name, s.kind, s.officers]));
  });
});

describe("figures on the page", () => {
  it("shows up to 2 decimal places, and never -0", () => {
    expect(formatNumber(80.4, "en")).toBe("80.4");
    expect(formatNumber(1234.567, "en")).toBe("1,234.57");
    expect(formatNumber(-0.001, "en")).toBe("0");
    expect(formatNumber(0.0625, "bm", { digits: 3 })).toBe("0.063");
  });

  it("puts + on a net that adds burden only", () => {
    expect(formatNet(12.5, "en")).toBe("+12.5");
    expect(formatNet(-80.4, "en")).toBe("-80.4");
    expect(formatNet(0, "en")).toBe("0");
  });
});

describe("Copy figures", () => {
  const words: CopyWords = {
    head: ["Step", "Added or saved", "Time per case (h)", "Cases per year", "Officers", "Hours per year"],
    added: "Added",
    saved: "Saved",
    unnamed: "(no name)",
    lines: ["Net burden: -80.4 h", "One-In-One-Out met"],
  };

  it("gives one tab-separated line per step, then the net and verdict", () => {
    const text = figuresText(
      [
        { name: "Complete the SBSI screen", step: added(0.08, 120) },
        { name: "", step: saved(1.5, 1200, 2) },
      ],
      "en",
      words,
    );
    expect(text.split("\n")).toEqual([
      "Step\tAdded or saved\tTime per case (h)\tCases per year\tOfficers\tHours per year",
      "Complete the SBSI screen\tAdded\t0.08\t120\t1\t9.6",
      "(no name)\tSaved\t1.5\t1200\t2\t3600",
      "",
      "Net burden: -80.4 h",
      "One-In-One-Out met",
    ]);
  });

  it("keeps a tab or line break in a name from breaking the table", () => {
    const text = figuresText([{ name: "a\tb\nc", step: added(1, 1) }], "en", { ...words, lines: [] });
    expect(text.split("\n")[1]).toBe("a b c\tAdded\t1\t1\t1\t1");
  });
});

describe("the sample steps", () => {
  it("has one step for each figure Fill writes", () => {
    for (const target of ["screen", "followUp", "lowAppraisal"]) {
      expect(BURDEN_SAMPLE.filter((s) => s.fills === target), target).toHaveLength(1);
    }
  });
});
