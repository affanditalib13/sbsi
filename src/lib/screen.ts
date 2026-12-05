// The scoring rules from docs/BRIEF.md Part B (Scoring and routing). Scoring lives here and nowhere else.
// Pure: no React, no browser APIs, no dates or randomness. Same answers in, same result out.

import { DIMENSIONS, LOW_MAX, QUESTIONS } from "../config/criteria";
import type { Answer, AnswerValue, BurdenInput, Dimension, Rating, ScreenResult } from "./types";

const VALUES: readonly AnswerValue[] = ["yes", "no", "notSure"];

/** 0 or 1 is Low, 2 is Moderate, 3 is High. */
function rate(score: number): Rating {
  if (score >= 3) return "High";
  if (score === 2) return "Moderate";
  return "Low";
}

/**
 * Scores one screen. Throws if the answers do not cover exactly the configured question IDs (15),
 * once each, with a value of yes, no or notSure. That is a programming error: the form and
 * decode() both guarantee complete answers. Burden is passed through; omit it in PBT mode.
 * lowMax is the threshold for Low exposure. Leave it out: it defaults to LOW_MAX from config, which
 * is what every page uses. Only the calibration table (lib/calibrate.ts) passes other values, to
 * see how the same answers would route at each threshold.
 */
export function screen(answers: Answer[], burden?: BurdenInput, lowMax: number = LOW_MAX): ScreenResult {
  const byId = new Map<string, AnswerValue>();
  const problems: string[] = [];

  for (const a of answers) {
    if (byId.has(a.questionId)) problems.push(`duplicate ${a.questionId}`);
    if (!VALUES.includes(a.value)) problems.push(`bad value ${JSON.stringify(a.value)} for ${a.questionId}`);
    byId.set(a.questionId, a.value);
  }
  const known = new Set(QUESTIONS.map((q) => q.id));
  for (const id of byId.keys()) if (!known.has(id)) problems.push(`unknown ${id}`);
  for (const q of QUESTIONS) if (!byId.has(q.id)) problems.push(`missing ${q.id}`);

  if (problems.length > 0) {
    throw new Error(`screen() needs one answer for each of the ${QUESTIONS.length} questions: ${problems.join(", ")}`);
  }

  const scores = Object.fromEntries(DIMENSIONS.map((d) => [d.id, 0])) as Record<Dimension, number>;
  const triggers: string[] = [];
  const followUp: string[] = [];

  // Walk the questions in config order, so triggers and followUp are always in E1..L3 order.
  for (const q of QUESTIONS) {
    const value = byId.get(q.id);
    if (value === "yes" || value === "notSure") {
      scores[q.dimension] += 1;
      triggers.push(q.id);
    }
    if (value === "notSure") followUp.push(q.id);
  }

  const perDimension = Object.fromEntries(
    DIMENSIONS.map((d) => [d.id, { score: scores[d.id], rating: rate(scores[d.id]) }]),
  ) as ScreenResult["perDimension"];

  const total = DIMENSIONS.reduce((sum, d) => sum + scores[d.id], 0);
  const anyHigh = DIMENSIONS.some((d) => perDimension[d.id].rating === "High");

  return {
    total,
    perDimension,
    // If this route rule changes, update whyRoute() in result.ts too: it repeats the High check
    // to choose the sentence under the route on the result page.
    route: total <= lowMax && !anyHigh ? "Low exposure" : "Higher exposure",
    triggers,
    followUp,
    burden: burden === undefined ? undefined : { ...burden },
  };
}
