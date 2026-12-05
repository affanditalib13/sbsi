// The pilot dashboard's rules (ticket 11; ARCHITECTURE.md section 5, "Pilot dashboard").
// Pure: no React, no browser APIs. The page reads the file; this file only reads text.
// Every route, total and rating comes from screen(): nothing here scores answers itself.

import { DIMENSIONS, QUESTIONS } from "../config/criteria";
import { PILOT_SAMPLE } from "../config/pilotSample";
import { screen } from "./screen";
import { letterToAnswer } from "./share";
import type { Answer, Dimension, PilotFigures, PilotResult, PilotRow, Route } from "./types";

/** Largest file the dashboard reads, in bytes (1 MB). The pilot has 10 to 15 applications. */
export const PILOT_MAX_BYTES = 1_000_000;
/** Most data lines the dashboard reads, good and bad together. */
export const PILOT_MAX_ROWS = 2000;

const COLUMNS = 6; // ref,project,pbt,answers,minutes,officer_route
const ROUTE_WORD: Record<string, Route> = { low: "Low exposure", higher: "Higher exposure" };
const MINUTES = /^\d+(\.\d+)?$/; // plain number: no sign, no exponent, no "Infinity", not empty
const MAX_MINUTES = 1440; // one day: anything longer is a typing mistake

/** One CSV line as a row, or null if it breaks any rule. */
function readLine(line: string, lineNo: number): PilotRow | null {
  const f = line.split(",").map((s) => s.trim());
  if (f.length !== COLUMNS) return null; // also catches a comma inside a field
  const [ref, project, pbt, letters, minutes, officer] = f;
  if (ref === "" || project === "") return null;

  const a = letters.toLowerCase();
  if ([...a].length !== QUESTIONS.length) return null;
  const answers: Answer[] = [];
  for (const [i, letter] of [...a].entries()) {
    const value = letterToAnswer(letter);
    if (value === undefined) return null;
    answers.push({ questionId: QUESTIONS[i].id, value });
  }

  if (!MINUTES.test(minutes)) return null;
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins > MAX_MINUTES) return null; // 400 digits pass the pattern but are Infinity
  const officerRoute = Object.hasOwn(ROUTE_WORD, officer.toLowerCase()) ? ROUTE_WORD[officer.toLowerCase()] : undefined;
  if (officerRoute === undefined) return null;

  return { line: lineNo, ref, project, pbt, answers, minutes: mins, officerRoute };
}

/**
 * Reads pilot CSV text. Never throws.
 * Blank lines are ignored. A header line (first field exactly "ref") is ignored when it is the
 * first line with text. A byte order mark at the start (Excel's "CSV UTF-8") is removed.
 * Every other line must have exactly 6 fields, a ref and a project, 15 letters y/n/u (any case),
 * minutes as a plain number from 0 to 1,440, and officer_route low or higher (any case).
 * Lines that break a rule are skipped and listed in badLines, counted from 1.
 * Text over PILOT_MAX_BYTES characters or PILOT_MAX_ROWS data lines is not read: tooLarge is
 * true and rows and badLines are empty.
 */
export function parsePilotCsv(csv: string): { rows: PilotRow[]; badLines: number[]; tooLarge: boolean } {
  const empty = { rows: [], badLines: [] };
  if (typeof csv !== "string") return { ...empty, tooLarge: false };
  if (csv.length > PILOT_MAX_BYTES) return { ...empty, tooLarge: true };

  const lines = csv.replace(/^﻿/, "").split(/\r\n|\n|\r/);
  const rows: PilotRow[] = [];
  const badLines: number[] = [];
  let seenText = false;
  let dataLines = 0;

  for (const [i, line] of lines.entries()) {
    if (line.trim() === "") continue;
    const isFirst = !seenText;
    seenText = true;
    if (isFirst && line.split(",")[0].trim().toLowerCase() === "ref") continue;

    if (++dataLines > PILOT_MAX_ROWS) return { ...empty, tooLarge: true };
    const row = readLine(line, i + 1);
    if (row) rows.push(row);
    else badLines.push(i + 1);
  }
  return { rows, badLines, tooLarge: false };
}

/** The 12 sample applications as CSV, with English project names. Header included. */
export function sampleCsv(): string {
  const body = PILOT_SAMPLE.map((s) => [s.ref, s.project.en, s.pbt, s.answers, s.minutes, s.officerRoute].join(","));
  return ["ref,project,pbt,answers,minutes,officer_route", ...body].join("\n");
}

/** The 12 samples as rows: what the dashboard starts with, and goes back to on sign-out. */
export const SAMPLE_ROWS: readonly PilotRow[] = parsePilotCsv(sampleCsv()).rows;

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Runs screen() on every row and works out the dashboard figures. Zero rows give zeros. */
export function pilotFigures(rows: readonly PilotRow[]): PilotFigures {
  const results: PilotResult[] = rows.map((row) => {
    const result = screen(row.answers);
    // The same answers with every Not sure read as No, scored by screen() too.
    const sure = screen(row.answers.map((a) => (a.value === "notSure" ? { ...a, value: "no" as const } : a)));
    return {
      row,
      result,
      matchesOfficer: result.route === row.officerRoute,
      notSureDecided: result.route !== sure.route,
    };
  });

  const notSureByQuestion = QUESTIONS.map((q, order) => ({
    questionId: q.id,
    count: results.filter((r) => r.result.followUp.includes(q.id)).length,
    order,
  }))
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .map(({ questionId, count }) => ({ questionId, count }));

  const dimensions = Object.fromEntries(
    DIMENSIONS.map((d) => [
      d.id,
      {
        high: results.filter((r) => r.result.perDimension[d.id].rating === "High").length,
        moderate: results.filter((r) => r.result.perDimension[d.id].rating === "Moderate").length,
      },
    ]),
  ) as Record<Dimension, { high: number; moderate: number }>;

  return {
    n: results.length,
    lowCount: results.filter((r) => r.result.route === "Low exposure").length,
    matchCount: results.filter((r) => r.matchesOfficer).length,
    medianMinutes: median(rows.map((r) => r.minutes)),
    notSureDecidedCount: results.filter((r) => r.notSureDecided).length,
    notSureTotal: results.reduce((sum, r) => sum + r.result.followUp.length, 0),
    notSureByQuestion,
    dimensions,
    results,
  };
}

/** Minutes as whole minutes and seconds, rounded to the nearest second: 3.75 is 3 min 45 s. */
export function minutesAndSeconds(minutes: number): { m: number; s: number } {
  const total = Math.round(minutes * 60);
  return { m: Math.floor(total / 60), s: total % 60 };
}

/** Skipped line numbers for the message: the first `max`, and how many more there are. */
export function shortList(lines: number[], max = 10): { shown: number[]; more: number } {
  return { shown: lines.slice(0, max), more: Math.max(0, lines.length - max) };
}
