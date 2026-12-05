// The screening form's rules, kept out of the page so they can be tested (ticket 8).
// Pure: no React, no browser APIs. The page holds the form state and calls these.
// Answers live only in page memory (decision D4): nothing here saves or sends anything.

import { QUESTIONS, WORDING } from "../config/criteria";
import { decode, encode, NOTE_MAX } from "./share";
import type { Answer, AnswerValue, Mode, Question, Text } from "./types";

/** The ID the form uses for the burden flag in "Still to answer". */
export const B1_ID = "B1";

/** What the officer has filled in so far. Answers are keyed by question ID, never by text. */
export interface FormState {
  mode: Mode;
  answers: Readonly<Partial<Record<string, AnswerValue>>>;
  /** B1: true = Yes, false = No, null = not answered. Ignored in PBT mode. */
  b1: boolean | null;
  /** The B1 note as typed. Kept while B1 is No, but only sent when B1 is Yes. */
  note: string;
}

const VALUES: readonly unknown[] = ["yes", "no", "notSure"];

/** True only for a real answer: yes, no or notSure. Anything else counts as not answered. */
export function isAnswered(v: unknown): v is AnswerValue {
  return VALUES.includes(v);
}

/** The question text for the wording in config ("lack" or "missing"). */
export function questionText(q: Question, wording: "lack" | "missing" = WORDING): Text {
  return wording === "missing" && q.altText ? q.altText : q.text;
}

/** How many of the questions have an answer. B1 is not counted. */
export function answeredCount(answers: FormState["answers"]): number {
  return QUESTIONS.filter((q) => isAnswered(answers[q.id])).length;
}

/** The IDs still to answer, in form order, with "B1" last in KE mode. Empty when complete. */
export function stillToAnswer(s: FormState): string[] {
  const ids = QUESTIONS.filter((q) => !isAnswered(s.answers[q.id])).map((q) => q.id);
  if (s.mode === "ke" && typeof s.b1 !== "boolean") ids.push(B1_ID);
  return ids;
}

/**
 * The note as it goes in the link: spaces trimmed from both ends, broken symbols dropped (a
 * half emoji, such as one cut by the text box's length limit), and at most NOTE_MAX characters.
 * So encode() never throws on a note the officer typed or pasted.
 */
export function cleanNote(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = raw.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += raw[i] + raw[i + 1];
        i++;
      }
      // A high surrogate with no low surrogate after it is dropped.
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      // A low surrogate on its own is dropped.
    } else {
      out += raw[i];
    }
  }
  return [...out.trim()].slice(0, NOTE_MAX).join("").trim();
}

/**
 * The link fragment (without "#") for a complete form. Throws if anything is still to answer:
 * the page only calls it when "See result" is allowed. B1 and the note go in the link in KE
 * mode only, and the note only when B1 is Yes.
 */
export function toFragment(s: FormState): string {
  const missing = stillToAnswer(s);
  if (missing.length > 0) throw new Error(`toFragment() called before the form is complete: ${missing.join(", ")}`);

  const answers: Answer[] = QUESTIONS.map((q) => ({ questionId: q.id, value: s.answers[q.id] as AnswerValue }));
  if (s.mode !== "ke") return encode({ mode: s.mode, answers });

  const flag = s.b1 === true;
  const note = flag ? cleanNote(s.note) : "";
  return encode({ mode: "ke", answers, burden: note ? { flag, note } : { flag } });
}

/**
 * The answers to fill in when KE presses "Continue in KE mode" on a shared PBT result (ticket 10).
 * The button opens /screen#<link>; this reads that link. Only a valid PBT-mode link fills
 * anything, and only the 15 answers: B1 is always left for KE to answer. Anything else (no link,
 * a broken one, a KE-mode one) gives an empty form, as a fresh visit does.
 */
export function prefillFrom(fragment: string): FormState["answers"] {
  const d = decode(fragment);
  if (!d.ok || d.value.mode !== "pbt") return {};
  return Object.fromEntries(d.value.answers.map((a) => [a.questionId, a.value]));
}
