import { describe, expect, it } from "vitest";
import { LOW_MAX } from "../config/criteria";
import { calibrate, LOW_MAX_CEILING } from "../lib/calibrate";
import { parsePilotCsv, pilotFigures, SAMPLE_ROWS } from "../lib/pilot";

// Ticket 14 prep: the LOW_MAX calibration table (lib/calibrate.ts, scripts/calibrate).

const rows = (...lines: string[]) => parsePilotCsv(lines.join("\n")).rows;

describe("calibrate(): the 12 samples", () => {
  const t = calibrate(SAMPLE_ROWS);

  it("has one line per LOW_MAX from 0 to 10, and 10 is the ceiling", () => {
    expect(LOW_MAX_CEILING).toBe(10);
    expect(t.n).toBe(12);
    expect(t.lines.map((l) => l.lowMax)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("agrees with the dashboard at the LOW_MAX in config", () => {
    const f = pilotFigures(SAMPLE_ROWS);
    const line = t.lines[Math.min(LOW_MAX, LOW_MAX_CEILING)];
    expect(line.low).toBe(f.lowCount);
    expect(line.match).toBe(f.matchCount);
  });

  it("adds up on every line, and Low never falls as LOW_MAX rises", () => {
    for (const l of t.lines) {
      expect(l.match + l.falseLow + l.falseHigher).toBe(12);
      if (l.lowMax > 0) expect(l.low).toBeGreaterThanOrEqual(t.lines[l.lowMax - 1].low);
    }
  });

  // Hand count from the totals in pilot.test.ts. Does not depend on LOW_MAX in config.
  it("matches a hand count: best 11 of 12 at 3, 4 and 5; lowest is 3", () => {
    expect(t.lines.map((l) => l.match)).toEqual([6, 8, 10, 11, 11, 11, 10, 10, 10, 10, 9]);
    expect(t.bestMatch).toBe(11);
    expect(t.tied).toEqual([3, 4, 5]);
    expect(t.suggested).toBe(3);
    expect(t.neverMatch).toBe(0);
  });

  it("with Not sure read as No: best 11 of 12 at 2 and 3", () => {
    const s = calibrate(SAMPLE_ROWS, { notSureAsNo: true });
    expect(s.tied).toEqual([2, 3]);
    expect(s.suggested).toBe(2);
  });
});

describe("calibrate(): small cases", () => {
  it("counts a false Low and a false Higher apart", () => {
    // Total 2, officer Higher; total 0, officer Low.
    const t = calibrate(rows("A,a,,yynnnnnnnnnnnnn,1,higher", "B,b,,nnnnnnnnnnnnnnn,1,low"));
    expect(t.lines[0]).toEqual({ lowMax: 0, low: 1, match: 2, falseLow: 0, falseHigher: 0 });
    expect(t.lines[2]).toEqual({ lowMax: 2, low: 2, match: 1, falseLow: 1, falseHigher: 0 });
    expect(t.tied).toEqual([0, 1]);
    expect(t.suggested).toBe(0);
  });

  it("counts an officer-Low application with a High dimension as never matching", () => {
    const t = calibrate(rows("A,a,,yyynnnnnnnnnnnn,1,low"));
    expect(t.neverMatch).toBe(1);
    expect(t.lines.every((l) => l.falseHigher === 1)).toBe(true);
  });

  it("reads Not sure as Yes, or as No when asked", () => {
    const r = rows("A,a,,uunnnnnnnnnnnnn,1,low");
    expect(calibrate(r).lines[0].low).toBe(0);
    expect(calibrate(r, { notSureAsNo: true }).lines[0].low).toBe(1);
  });

  it("gives no suggestion with no rows", () => {
    const t = calibrate([]);
    expect(t.n).toBe(0);
    expect(t.tied).toEqual([]);
    expect(t.suggested).toBeNull();
    expect(t.lines.every((l) => l.low === 0 && l.match === 0)).toBe(true);
  });
});
