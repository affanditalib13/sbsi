// The share link: answers to a URL fragment and back. Format in docs/ARCHITECTURE.md section 6.
// Pure: no React, no browser APIs. The link carries answers, never the score (D3), and lives in
// the "#" fragment, so it never reaches a server (D2).

import { QUESTIONS } from "../config/criteria";
import type { Answer, AnswerValue, DecodeResult, Mode, SharedScreen } from "./types";

/** Format version. Bump it if the question list or order changes. */
const VERSION = "1";

/** Longest B1 note, counted in characters as a person sees them (an emoji counts as 1). */
export const NOTE_MAX = 280;

const MODES: readonly Mode[] = ["ke", "pbt"];
const TO_LETTER: Record<AnswerValue, string> = { yes: "y", no: "n", notSure: "u" };
const FROM_LETTER: Record<string, AnswerValue> = { y: "yes", n: "no", u: "notSure" };

/**
 * The answer for one link letter (y, n or u, lower case only), or undefined for anything else.
 * Shared with the pilot CSV (ticket 11), so the link and the CSV read answers one way.
 */
export function letterToAnswer(letter: string): AnswerValue | undefined {
  return Object.hasOwn(FROM_LETTER, letter) ? FROM_LETTER[letter] : undefined;
}

/** Length in Unicode code points, so "é" or an emoji counts as one character. */
function charCount(s: string): number {
  return [...s].length;
}

/**
 * Turns a screen into the link fragment, without "#": `v=1&m=ke&a=...&b=1&n=...`.
 * Answers are written in config order (E1..L3), whatever order they arrive in.
 * `b` and `n` are written in KE mode only; `n` only when the flag is set and the note is not empty.
 * A note passed with the flag off is not written.
 *
 * Throws on input the form should never produce, so a bad link is never made: an unknown mode,
 * answers that do not cover each configured question exactly once with yes, no or notSure,
 * KE mode without a burden answer, or a note over NOTE_MAX characters or not valid text.
 */
export function encode(s: SharedScreen): string {
  if (!MODES.includes(s.mode)) throw new Error(`encode() got an unknown mode: ${JSON.stringify(s.mode)}`);

  const byId = new Map<string, AnswerValue>();
  const problems: string[] = [];
  for (const a of s.answers) {
    if (byId.has(a.questionId)) problems.push(`duplicate ${a.questionId}`);
    if (!Object.hasOwn(TO_LETTER, a.value)) problems.push(`bad value ${JSON.stringify(a.value)} for ${a.questionId}`);
    byId.set(a.questionId, a.value);
  }
  const known = new Set(QUESTIONS.map((q) => q.id));
  for (const id of byId.keys()) if (!known.has(id)) problems.push(`unknown ${id}`);
  for (const q of QUESTIONS) if (!byId.has(q.id)) problems.push(`missing ${q.id}`);
  if (problems.length > 0) {
    throw new Error(`encode() needs one answer for each of the ${QUESTIONS.length} questions: ${problems.join(", ")}`);
  }

  const letters = QUESTIONS.map((q) => TO_LETTER[byId.get(q.id) as AnswerValue]).join("");
  const parts = [`v=${VERSION}`, `m=${s.mode}`, `a=${letters}`];

  if (s.mode === "ke") {
    if (!s.burden) throw new Error("encode() needs the B1 answer (burden) in KE mode");
    parts.push(`b=${s.burden.flag ? "1" : "0"}`);
    const note = s.burden.note ?? "";
    if (s.burden.flag && note !== "") {
      if (charCount(note) > NOTE_MAX) {
        throw new Error(`encode() got a B1 note of ${charCount(note)} characters; the limit is ${NOTE_MAX}`);
      }
      let escaped: string;
      try {
        escaped = encodeURIComponent(note);
      } catch {
        throw new Error("encode() got a B1 note that is not valid text (a broken emoji or symbol)");
      }
      parts.push(`n=${escaped}`);
    }
  }

  return parts.join("&");
}

/**
 * Reads a link fragment, with or without the leading "#". Never throws.
 * Checks run in the order of the table in ARCHITECTURE.md section 6, and the first failure is
 * returned. Empty parts (such as a trailing "&") and unknown keys are ignored. An empty note
 * (`n=`) counts as no note. In PBT mode, `b` and `n` are ignored and no burden is returned.
 */
export function decode(fragment: string): DecodeResult {
  try {
    return decodeParts(fragment);
  } catch {
    // Nothing above should throw; this keeps the "never throws" promise if something does.
    return { ok: false, reason: "badFormat" };
  }
}

function decodeParts(fragment: string): DecodeResult {
  const raw = typeof fragment === "string" ? fragment.replace(/^#/, "") : "";

  const fields = new Map<string, string>();
  let badFormat = false;
  for (const part of raw.split("&")) {
    if (part === "") continue;
    const eq = part.indexOf("=");
    if (eq === -1) {
      badFormat = true;
      continue;
    }
    const key = part.slice(0, eq);
    if (fields.has(key)) badFormat = true;
    fields.set(key, part.slice(eq + 1));
  }

  if (!fields.has("v")) return { ok: false, reason: "missing" };
  if (badFormat) return { ok: false, reason: "badFormat" };
  if (fields.get("v") !== VERSION) return { ok: false, reason: "badVersion" };

  const mode = fields.get("m");
  if (mode !== "ke" && mode !== "pbt") return { ok: false, reason: "badMode" };

  const letters = fields.get("a");
  if (letters === undefined || charCount(letters) !== QUESTIONS.length) return { ok: false, reason: "badLength" };
  const answers: Answer[] = [];
  for (const [i, letter] of [...letters].entries()) {
    const value = letterToAnswer(letter);
    if (value === undefined) return { ok: false, reason: "badLetter" };
    answers.push({ questionId: QUESTIONS[i].id, value });
  }

  if (mode === "pbt") return { ok: true, value: { mode, answers } };

  const b = fields.get("b");
  if (b !== "0" && b !== "1") return { ok: false, reason: "badBurden" };
  const flag = b === "1";

  const rawNote = fields.get("n") ?? "";
  if (rawNote === "") return { ok: true, value: { mode, answers, burden: { flag } } };
  if (!flag) return { ok: false, reason: "badBurden" };

  let note: string;
  try {
    note = decodeURIComponent(rawNote);
  } catch {
    return { ok: false, reason: "badBurden" };
  }
  if (charCount(note) > NOTE_MAX) return { ok: false, reason: "badBurden" };

  return { ok: true, value: { mode, answers, burden: { flag, note } } };
}
