import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LOW_MAX, QUESTIONS } from "../config/criteria";
import { PILOT_SAMPLE } from "../config/pilotSample";
import {
  PILOT_MAX_BYTES,
  PILOT_MAX_ROWS,
  minutesAndSeconds,
  parsePilotCsv,
  pilotFigures,
  sampleCsv,
  shortList,
} from "../lib/pilot";
import { letterToAnswer } from "../lib/share";

// Ticket 11: the pilot dashboard's rules (ARCHITECTURE.md section 5, "Pilot dashboard").

const GOOD = "P01,Hall,PBT A,yynnyyynunyyyny,6.5,higher";
const sample = () => pilotFigures(parsePilotCsv(sampleCsv()).rows);

describe("the 12 samples match a hand count", () => {
  it("are read in full, with no skipped line", () => {
    const { rows, badLines, tooLarge } = parsePilotCsv(sampleCsv());
    expect(rows.map((r) => r.ref)).toEqual(PILOT_SAMPLE.map((s) => s.ref));
    expect(badLines).toEqual([]);
    expect(tooLarge).toBe(false);
  });

  // Totals and ratings do not depend on LOW_MAX.
  it("gives each sample the hand-counted total", () => {
    const totals = Object.fromEntries(sample().results.map((r) => [r.row.ref, r.result.total]));
    expect(totals).toEqual({
      P01: 10, P02: 1, P03: 8, P04: 1, P05: 6, P06: 2,
      P07: 11, P08: 3, P09: 3, P10: 3, P11: 2, P12: 7,
    });
  });

  // These counts depend on LOW_MAX = 4. When ticket 14 calibrates LOW_MAX, count them again by
  // hand and update this test: a failure here after a LOW_MAX change is expected.
  it("at LOW_MAX = 4: 7 Low, 11 of 12 match the officer, P10 differs, P05 decided by Not sure", () => {
    expect(LOW_MAX).toBe(4);
    const f = sample();
    expect(f.n).toBe(12);
    expect(f.lowCount).toBe(7);
    expect(f.results.filter((r) => r.result.route === "Low exposure").map((r) => r.row.ref)).toEqual([
      "P02", "P04", "P06", "P08", "P09", "P10", "P11",
    ]);
    expect(f.matchCount).toBe(11);
    expect(f.results.filter((r) => !r.matchesOfficer).map((r) => r.row.ref)).toEqual(["P10"]);
    expect(f.notSureDecidedCount).toBe(1);
    expect(f.results.filter((r) => r.notSureDecided).map((r) => r.row.ref)).toEqual(["P05"]);
  });

  it("median time 3.75 min (3 min 45 s), 14 Not sure answers, WS3 most", () => {
    const f = sample();
    expect(f.medianMinutes).toBe(3.75);
    expect(minutesAndSeconds(f.medianMinutes!)).toEqual({ m: 3, s: 45 });
    expect(f.notSureTotal).toBe(14);
    expect(f.notSureByQuestion).toHaveLength(QUESTIONS.length);
    const counted = f.notSureByQuestion.filter((x) => x.count > 0);
    // Ties stay in question order (E3 before C1; WS1, C3, L1, L2, L3).
    expect(counted).toEqual([
      { questionId: "WS3", count: 5 },
      { questionId: "E3", count: 2 },
      { questionId: "C1", count: 2 },
      { questionId: "WS1", count: 1 },
      { questionId: "C3", count: 1 },
      { questionId: "L1", count: 1 },
      { questionId: "L2", count: 1 },
      { questionId: "L3", count: 1 },
    ]);
    // Questions nobody answered Not sure follow, in question order.
    const zero = f.notSureByQuestion.filter((x) => x.count === 0).map((x) => x.questionId);
    expect(zero).toEqual(QUESTIONS.map((q) => q.id).filter((id) => !counted.some((c) => c.questionId === id)));
  });

  it("counts High and Moderate ratings per dimension from screen()", () => {
    const f = sample();
    for (const [dim, c] of Object.entries(f.dimensions)) {
      const ratings = f.results.map((r) => r.result.perDimension[dim as keyof typeof f.dimensions].rating);
      expect(c, dim).toEqual({
        high: ratings.filter((x) => x === "High").length,
        moderate: ratings.filter((x) => x === "Moderate").length,
      });
    }
    expect(Object.values(f.dimensions).reduce((s, c) => s + c.high + c.moderate, 0)).toBeGreaterThan(0);
  });
});

describe("parsePilotCsv", () => {
  it("reads a good row, in any case, with spaces round the fields", () => {
    const { rows } = parsePilotCsv(" P01 , Hall , PBT A , YYNNYYYNUNYYYNY , 6.5 , HIGHER ");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ line: 1, ref: "P01", project: "Hall", pbt: "PBT A", minutes: 6.5, officerRoute: "Higher exposure" });
    expect(rows[0].answers.map((a) => a.questionId)).toEqual(QUESTIONS.map((q) => q.id));
    expect(rows[0].answers[0].value).toBe("yes");
    expect(rows[0].answers[8].value).toBe("notSure");
  });

  it("skips bad rows and reports their line numbers, counted from 1", () => {
    const csv = [
      "ref,project,pbt,answers,minutes,officer_route", // 1 header
      GOOD, // 2
      "P02,Hall,PBT A,yynnyyynunyyyn,6.5,higher", // 3: 14 letters
      "P03,Hall,PBT A,yynnyyynunyyynx,6.5,higher", // 4: bad letter
      "P04,Hall,PBT A,yynnyyynunyyyny,abc,higher", // 5: minutes not a number
      "P05,Hall,PBT A,yynnyyynunyyyny,6.5,medium", // 6: bad route
      "P06,Hall, with comma,PBT A,yynnyyynunyyyny,6.5,higher", // 7: 7 fields
      "P07,Hall,PBT A,yynnyyynunyyyny,6.5", // 8: 5 fields
      ",Hall,PBT A,yynnyyynunyyyny,6.5,higher", // 9: no ref
      "P09,,PBT A,yynnyyynunyyyny,6.5,higher", // 10: no project
      "P10,Hall,PBT A,yynnyyynunyyyny,,higher", // 11: no minutes
      "P11,Hall,PBT A,yynnyyynunyyyny,-1,higher", // 12: negative
      "P12,Hall,PBT A,yynnyyynunyyyny,Infinity,higher", // 13
      "P13,Hall,PBT A,yynnyyynunyyyny,1e2,higher", // 14
      "P14,Hall,PBT A,yynnyyynunyyyny,6.5,higher,", // 15: trailing comma = 7 fields
      "P15,Hall,,yynnyyynunyyyny,0,LOW", // 16: empty PBT and 0 minutes are fine
      `P16,Hall,PBT A,yynnyyynunyyyny,${"9".repeat(400)},higher`, // 17: Infinity as a number
      "P17,Hall,PBT A,yynnyyynunyyyny,1441,higher", // 18: over a day
      "P18,Hall,PBT A,yynnyyynunyyyny,1440,higher", // 19: a day is the most
    ].join("\n");
    const { rows, badLines } = parsePilotCsv(csv);
    expect(rows.map((r) => r.ref)).toEqual(["P01", "P15", "P18"]);
    expect(rows.map((r) => r.line)).toEqual([2, 16, 19]);
    expect(rows[1]).toMatchObject({ pbt: "", minutes: 0, officerRoute: "Low exposure" });
    expect(badLines).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18]);
  });

  it("ignores blank lines, and a header only when it is the first line with text", () => {
    const { rows, badLines } = parsePilotCsv(`\n\n  REF , project,pbt,answers,minutes,officer_route\n\n${GOOD}\n\nref,x\n`);
    expect(rows.map((r) => r.line)).toEqual([5]);
    expect(badLines).toEqual([7]);
  });

  it("keeps a ref that only starts with 'ref'", () => {
    expect(parsePilotCsv(GOOD.replace("P01", "ref-12")).rows[0].ref).toBe("ref-12");
  });

  it("removes Excel's byte order mark, and reads Windows and old Mac line ends", () => {
    const header = "ref,project,pbt,answers,minutes,officer_route";
    for (const nl of ["\r\n", "\r", "\n"]) {
      const { rows, badLines } = parsePilotCsv(`﻿${header}${nl}${GOOD}${nl}${GOOD}${nl}`);
      expect(badLines, JSON.stringify(nl)).toEqual([]);
      expect(rows.map((r) => r.line), JSON.stringify(nl)).toEqual([2, 3]);
    }
  });

  it("allows repeated refs: the line number tells them apart", () => {
    const { rows } = parsePilotCsv(`${GOOD}\n${GOOD}`);
    expect(rows.map((r) => [r.ref, r.line])).toEqual([["P01", 1], ["P01", 2]]);
  });

  it("returns nothing for empty text, and never throws", () => {
    expect(parsePilotCsv("")).toEqual({ rows: [], badLines: [], tooLarge: false });
    expect(parsePilotCsv("   \n\n")).toEqual({ rows: [], badLines: [], tooLarge: false });
    expect(parsePilotCsv(undefined as unknown as string)).toEqual({ rows: [], badLines: [], tooLarge: false });
    expect(parsePilotCsv("\u0000\u0001binary,,,,,").badLines).toEqual([1]);
    expect(parsePilotCsv("constructor,x,y,toString,1,__proto__").badLines).toEqual([1]);
  });

  it("refuses text over the size or row limit, and reads it at the limit", () => {
    expect(parsePilotCsv("x".repeat(PILOT_MAX_BYTES + 1))).toEqual({ rows: [], badLines: [], tooLarge: true });
    const atLimit = Array(PILOT_MAX_ROWS).fill(GOOD).join("\n");
    expect(parsePilotCsv(atLimit).rows).toHaveLength(PILOT_MAX_ROWS);
    expect(parsePilotCsv(`${atLimit}\nbad line`)).toEqual({ rows: [], badLines: [], tooLarge: true });
  });
});

describe("pilotFigures", () => {
  it("gives zeros, not NaN, for no rows", () => {
    const f = pilotFigures([]);
    expect(f).toMatchObject({ n: 0, lowCount: 0, matchCount: 0, medianMinutes: null, notSureDecidedCount: 0, notSureTotal: 0, results: [] });
    expect(f.notSureByQuestion.every((x) => x.count === 0)).toBe(true);
    expect(Object.values(f.dimensions).every((c) => c.high === 0 && c.moderate === 0)).toBe(true);
  });

  it("takes the middle time for an odd count, the mean of the middle two for an even count", () => {
    const rows = (mins: number[]) => parsePilotCsv(mins.map((m, i) => GOOD.replace("6.5", String(m)).replace("P01", `P${i}`)).join("\n")).rows;
    expect(pilotFigures(rows([9, 1, 5])).medianMinutes).toBe(5);
    expect(pilotFigures(rows([4, 1, 3, 10])).medianMinutes).toBe(3.5);
  });

  it("says a route was decided by Not sure only when reading Not sure as No changes it", () => {
    const all = (c: string) => c.repeat(QUESTIONS.length);
    const csv = [`A,x,,${all("u")},1,higher`, `B,x,,${all("n")},1,low`, `C,x,,${all("y")},1,higher`].join("\n");
    const f = pilotFigures(parsePilotCsv(csv).rows);
    expect(f.results.map((r) => r.notSureDecided)).toEqual([true, false, false]);
    expect(f.notSureTotal).toBe(QUESTIONS.length);
  });
});

describe("helpers", () => {
  it("minutesAndSeconds rounds to the nearest second, never 60 s", () => {
    expect(minutesAndSeconds(3)).toEqual({ m: 3, s: 0 });
    expect(minutesAndSeconds(6.5)).toEqual({ m: 6, s: 30 });
    expect(minutesAndSeconds(2.999)).toEqual({ m: 3, s: 0 });
    expect(minutesAndSeconds(0)).toEqual({ m: 0, s: 0 });
  });

  it("shortList keeps the first 10 lines and counts the rest", () => {
    expect(shortList([1, 2])).toEqual({ shown: [1, 2], more: 0 });
    const many = Array.from({ length: 25 }, (_, i) => i + 1);
    expect(shortList(many)).toEqual({ shown: many.slice(0, 10), more: 15 });
  });

  it("letterToAnswer reads y, n and u only", () => {
    expect(["y", "n", "u"].map(letterToAnswer)).toEqual(["yes", "no", "notSure"]);
    for (const x of ["Y", "x", "", "yy", "constructor", "__proto__"]) expect(letterToAnswer(x), x).toBeUndefined();
  });
});

// Acceptance check: loading a file sends nothing. The browser check (network tab empty) is done by
// hand on the preview; this guards the code that would have to change for anything to be sent.
describe("the dashboard sends nothing", () => {
  const files = ["src/app/pilot/page.tsx", "src/lib/pilot.ts", "src/config/pilotSample.ts"];
  it("has no network call, form post or HTML injection", () => {
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|<form|action=|dangerouslySetInnerHTML|https?:\/\//);
    }
  });

  it("reads the file only with File.text(), in the page", () => {
    expect(readFileSync("src/app/pilot/page.tsx", "utf8")).toContain("file.text()");
    expect(readFileSync("src/lib/pilot.ts", "utf8")).not.toMatch(/\bFile\b|FileReader|window|document/);
  });

  it("labels the samples as samples", () => {
    const src = readFileSync("src/app/pilot/page.tsx", "utf8");
    // A source check, not a browser test: the badge and the sample sentence show only for samples.
    expect(src).toMatch(/data\.source === "sample" &&[^\n]*t\("d_badge"\)/);
    expect(src).toMatch(/data\.source === "sample" \? t\("d_src_s"\)/);
  });
});
