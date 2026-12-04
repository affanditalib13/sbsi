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
