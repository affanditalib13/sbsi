// The calibration table for ticket 14 (docs/BRIEF.md C9, ARCHITECTURE.md D5): how the pilot
// applications would route at each LOW_MAX, set against the KE officer's own route.
// Pure: no React, no browser APIs. Every route comes from screen(): nothing here scores answers.

import { DIMENSIONS } from "../config/criteria";
import { screen } from "./screen";
import type { Answer, PilotRow } from "./types";

/**
 * Highest total that can still be Low exposure: 2 per dimension, since 3 in one is High.
 * Every LOW_MAX from here up to 15 routes every application the same way.
 */
export const LOW_MAX_CEILING = DIMENSIONS.length * 2;

/** One threshold: how many applications go Low and how they compare with the officer. */
export interface CalibrationLine {
  lowMax: number;
  low: number; // routed Low exposure
  match: number; // same route as the officer
  falseLow: number; // tool Low, officer Higher: the costlier mistake
  falseHigher: number; // tool Higher, officer Low
}

export interface CalibrationTable {
  n: number;
  lines: CalibrationLine[]; // LOW_MAX from 0 to LOW_MAX_CEILING
  bestMatch: number; // highest match count on any line
  tied: number[]; // every LOW_MAX with that match count, lowest first
  suggested: number | null; // the lowest tied value (a false Low costs more); null with no rows
  neverMatch: number; // applications no LOW_MAX can route like the officer
}

const notSureAsNo = (answers: Answer[]): Answer[] =>
  answers.map((a) => (a.value === "notSure" ? { ...a, value: "no" as const } : a));

/**
 * Builds the table. With notSureAsNo, every Not sure answer is read as No first (screen() reads it
 * as Yes), to show how much the Not sure answers move the choice.
 */
export function calibrate(rows: readonly PilotRow[], opts: { notSureAsNo?: boolean } = {}): CalibrationTable {
  const values = Array.from({ length: LOW_MAX_CEILING + 1 }, (_, x) => x);
  const routes = rows.map((row) => {
    const answers = opts.notSureAsNo ? notSureAsNo(row.answers) : row.answers;
    return values.map((x) => screen(answers, undefined, x).route);
  });

  const lines = values.map((x) => {
    const line: CalibrationLine = { lowMax: x, low: 0, match: 0, falseLow: 0, falseHigher: 0 };
    rows.forEach((row, i) => {
      const tool = routes[i][x];
      if (tool === "Low exposure") line.low++;
      if (tool === row.officerRoute) line.match++;
      else if (tool === "Low exposure") line.falseLow++;
      else line.falseHigher++;
    });
    return line;
  });

  const bestMatch = Math.max(...lines.map((l) => l.match));
  const tied = rows.length === 0 ? [] : lines.filter((l) => l.match === bestMatch).map((l) => l.lowMax);
  const neverMatch = rows.filter((row, i) => routes[i].every((r) => r !== row.officerRoute)).length;

  return { n: rows.length, lines, bestMatch, tied, suggested: tied.length > 0 ? tied[0] : null, neverMatch };
}
