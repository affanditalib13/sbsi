// Shared types for SBSI. Types only: no values, no logic.
// Shape agreed in docs/ARCHITECTURE.md section 4.

export type Dimension = "energy" | "water" | "waste" | "climate" | "lifecycle";
export type AnswerValue = "yes" | "no" | "notSure";
export type Rating = "Low" | "Moderate" | "High";
export type Mode = "ke" | "pbt"; // pbt = self-check, B1 hidden
export type Route = "Low exposure" | "Higher exposure";
export type Lang = "en" | "bm";
export type Role = "pbt" | "ke" | "lead";
export type Text = Record<Lang, string>;

export interface Question {
  id: string;
  dimension: Dimension;
  text: Text;
  altText?: Text; // "missing" wording, only on the 8 "lack" questions
  help: Text;
}

export interface Answer {
  questionId: string;
  value: AnswerValue;
}

export interface BurdenInput {
  flag: boolean;
  note?: string;
}

export interface ScreenResult {
  total: number; // 0 to 15
  perDimension: Record<Dimension, { score: number; rating: Rating }>;
  route: Route;
  triggers: string[]; // IDs answered yes or notSure
  followUp: string[]; // IDs answered notSure
  burden?: BurdenInput; // undefined in PBT mode
}

export interface SharedScreen {
  mode: Mode;
  answers: Answer[];
  burden?: BurdenInput;
}

export type DecodeResult =
  | { ok: true; value: SharedScreen }
  | {
      ok: false;
      reason: "missing" | "badFormat" | "badVersion" | "badMode" | "badLength" | "badLetter" | "badBurden";
    };

// Ticket 11: the pilot dashboard (ARCHITECTURE.md section 5, "Pilot dashboard").

/** One application from the pilot CSV: `ref,project,pbt,answers,minutes,officer_route`. */
export interface PilotRow {
  line: number; // line number in the CSV, counted from 1, so the page can key rows that share a ref
  ref: string;
  project: string;
  pbt: string; // may be empty
  answers: Answer[]; // all 15, in config order
  minutes: number; // time the screen took, 0 or more
  officerRoute: Route; // the route the KE officer would have chosen
}

/** One application with what screen() made of it. */
export interface PilotResult {
  row: PilotRow;
  result: ScreenResult;
  matchesOfficer: boolean; // tool route equals the officer's route
  notSureDecided: boolean; // the route changes when every Not sure is read as No
}

export interface PilotFigures {
  n: number;
  lowCount: number; // routed Low exposure at the current LOW_MAX
  matchCount: number;
  medianMinutes: number | null; // null when there are no rows
  notSureDecidedCount: number;
  notSureTotal: number; // Not sure answers across every application
  notSureByQuestion: { questionId: string; count: number }[]; // all 15; most first, ties in question order
  dimensions: Record<Dimension, { high: number; moderate: number }>;
  results: PilotResult[]; // in CSV order
}

// Ticket 12: the net burden worksheet (ARCHITECTURE.md section 5, "Net burden worksheet").

/** Where the dashboard's rows came from: the 12 samples, a loaded file or pasted text. */
export type PilotSource = "sample" | "file" | "paste";

export type BurdenKind = "added" | "saved";

/** The step "Fill from pilot dashboard" writes into. */
export type FillTarget = "screen" | "followUp" | "lowAppraisal";

/** One intake step, costed with the Standard Cost Model. Figures are 0 or more. */
export interface BurdenStep {
  kind: BurdenKind;
  timePerCase: number; // hours
  casesPerYear: number;
  officers: number;
}
