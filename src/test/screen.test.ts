import { describe, expect, it } from "vitest";
import { DIMENSIONS, LOW_MAX, QUESTIONS } from "../config/criteria";
import { screen } from "../lib/screen";
import type { Answer, AnswerValue, Dimension } from "../lib/types";

// Tests read LOW_MAX from config, so they still hold after ticket 14 calibrates it.

const IDS = QUESTIONS.map((q) => q.id);
const DIMS = DIMENSIONS.map((d) => d.id);

/** All 15 answers set to `value`, with `overrides` by question ID. */
function answers(value: AnswerValue, overrides: Record<string, AnswerValue> = {}): Answer[] {
  return IDS.map((id) => ({ questionId: id, value: overrides[id] ?? value }));
}

/** Overrides giving `n` Yes answers in dimension `d` (n from 0 to 3). */
function yesIn(d: Dimension, n: number): Record<string, AnswerValue> {
  const ids = QUESTIONS.filter((q) => q.dimension === d).slice(0, n).map((q) => q.id);
  return Object.fromEntries(ids.map((id) => [id, "yes" as const]));
}

/** Overrides giving a total of `total` Yes answers, at most 2 per dimension (so none is High). */
function spreadYes(total: number): Record<string, AnswerValue> {
  let left = total;
  const out: Record<string, AnswerValue> = {};
  for (const d of DIMS) {
    const n = Math.min(2, left);
    Object.assign(out, yesIn(d, n));
    left -= n;
  }
  return out;
}

describe("screen(): main paths", () => {
  it("all No: total 0, every dimension Low, Low exposure, nothing flagged", () => {
    const r = screen(answers("no"));
    expect(r.total).toBe(0);
    for (const d of DIMS) expect(r.perDimension[d]).toEqual({ score: 0, rating: "Low" });
    expect(r.route).toBe("Low exposure");
    expect(r.triggers).toEqual([]);
    expect(r.followUp).toEqual([]);
  });

  it("all Yes: total 15, every dimension High, Higher exposure", () => {
    const r = screen(answers("yes"));
    expect(r.total).toBe(15);
    for (const d of DIMS) expect(r.perDimension[d]).toEqual({ score: 3, rating: "High" });
    expect(r.route).toBe("Higher exposure");
    expect(r.triggers).toEqual(IDS);
    expect(r.followUp).toEqual([]);
  });

  it("Not sure scores 1 and appears in both triggers and followUp", () => {
    const r = screen(answers("no", { C1: "notSure" }));
    expect(r.total).toBe(1);
    expect(r.perDimension.climate).toEqual({ score: 1, rating: "Low" });
    expect(r.triggers).toEqual(["C1"]);
    expect(r.followUp).toEqual(["C1"]);
  });

  it("all Not sure scores the same as all Yes, and every ID needs follow-up", () => {
    const r = screen(answers("notSure"));
    expect(r.total).toBe(15);
    expect(r.route).toBe("Higher exposure");
    expect(r.triggers).toEqual(IDS);
    expect(r.followUp).toEqual(IDS);
  });

  it("lists triggers and followUp in question order, whatever order the answers come in", () => {
    const shuffled = [...answers("no", { L3: "yes", E1: "notSure", WS2: "notSure", C3: "yes" })].reverse();
    const r = screen(shuffled);
    expect(r.triggers).toEqual(["E1", "WS2", "C3", "L3"]);
    expect(r.followUp).toEqual(["E1", "WS2"]);
  });
});

describe("screen(): mixed answers", () => {
  it("puts each point in the right dimension and adds them up", () => {
    const r = screen(answers("no", { E1: "yes", W1: "notSure", WS1: "yes", WS2: "yes", L3: "notSure" }));
    expect(r.perDimension).toEqual({
      energy: { score: 1, rating: "Low" },
      water: { score: 1, rating: "Low" },
      waste: { score: 2, rating: "Moderate" },
      climate: { score: 0, rating: "Low" },
      lifecycle: { score: 1, rating: "Low" },
    });
    expect(r.total).toBe(5);
    expect(r.triggers).toEqual(["E1", "W1", "WS1", "WS2", "L3"]);
    expect(r.followUp).toEqual(["W1", "L3"]);
  });
});

describe("screen(): ratings", () => {
  it.each([
    [0, "Low"],
    [1, "Low"],
    [2, "Moderate"],
    [3, "High"],
  ] as const)("a dimension score of %i is %s", (n, rating) => {
    for (const d of DIMS) {
      expect(screen(answers("no", yesIn(d, n))).perDimension[d]).toEqual({ score: n, rating });
    }
  });
});

describe("screen(): route", () => {
  // spreadYes() puts at most 2 Yes in a dimension, so it reaches 10 at most. Above 10, a total with no
  // High dimension cannot exist, so these two boundary cases cannot be built and are skipped.
  it.skipIf(LOW_MAX > 10)("total equal to LOW_MAX with no High is Low exposure", () => {
    const r = screen(answers("no", spreadYes(LOW_MAX)));
    expect(r.total).toBe(LOW_MAX);
    expect(Object.values(r.perDimension).some((p) => p.rating === "High")).toBe(false);
    expect(r.route).toBe("Low exposure");
  });

  it.skipIf(LOW_MAX + 1 > 10)("total of LOW_MAX + 1 with no High is Higher exposure", () => {
    const r = screen(answers("no", spreadYes(LOW_MAX + 1)));
    expect(r.total).toBe(LOW_MAX + 1);
    expect(Object.values(r.perDimension).some((p) => p.rating === "High")).toBe(false);
    expect(r.route).toBe("Higher exposure");
  });

  // Needs LOW_MAX >= 3: below that, total 3 is above LOW_MAX anyway and the High rule is not tested.
  it.skipIf(LOW_MAX < 3)("one dimension at 3 with a total within LOW_MAX is still Higher exposure", () => {
    for (const d of DIMS) {
      const r = screen(answers("no", yesIn(d, 3)));
      expect(r.total).toBe(3);
      expect(r.total).toBeLessThanOrEqual(LOW_MAX);
      expect(r.perDimension[d].rating).toBe("High");
      expect(r.route).toBe("Higher exposure");
    }
  });
});

// The optional third argument (ticket 14 prep): the calibration table routes the same answers at
// each threshold. These run whatever LOW_MAX is in config, so no boundary goes untested.
describe("screen(): lowMax argument", () => {
  it("defaults to LOW_MAX from config", () => {
    for (let total = 0; total <= 10; total++) {
      const a = answers("no", spreadYes(total));
      expect(screen(a)).toEqual(screen(a, undefined, LOW_MAX));
    }
  });

  it("at every threshold from 0 to 10: total equal is Low, total + 1 is Higher (no High)", () => {
    for (let x = 0; x <= 10; x++) {
      const at = screen(answers("no", spreadYes(x)), undefined, x);
      expect(at.total).toBe(x);
      expect(at.route).toBe("Low exposure");
      if (x < 10) {
        const above = screen(answers("no", spreadYes(x + 1)), undefined, x);
        expect(above.total).toBe(x + 1);
        expect(above.route).toBe("Higher exposure");
      }
    }
  });

  it("a High dimension is Higher exposure at every threshold, 0 to 15", () => {
    for (let x = 0; x <= 15; x++) {
      for (const d of DIMS) expect(screen(answers("no", yesIn(d, 3)), undefined, x).route).toBe("Higher exposure");
    }
  });

  it("changes only the route: totals, ratings, triggers and follow-up stay the same", () => {
    const a = answers("no", { ...spreadYes(5), [IDS[14]]: "notSure" });
    const { route: r0, ...rest0 } = screen(a, undefined, 0);
    const { route: r10, ...rest10 } = screen(a, undefined, 10);
    expect(r0).toBe("Higher exposure");
    expect(r10).toBe("Low exposure");
    expect(rest0).toEqual(rest10);
  });
});

describe("screen(): burden", () => {
  it("passes the burden flag and note through in KE mode", () => {
    expect(screen(answers("no"), { flag: true, note: "Needs a site survey & 3 quotes" }).burden).toEqual({
      flag: true,
      note: "Needs a site survey & 3 quotes",
    });
    expect(screen(answers("no"), { flag: false }).burden).toEqual({ flag: false });
  });

  it("leaves burden undefined in PBT mode", () => {
    expect(screen(answers("yes")).burden).toBeUndefined();
  });

  it("does not let burden change the score or route", () => {
    const without = screen(answers("no"));
    const withFlag = screen(answers("no"), { flag: true, note: "x" });
    expect({ ...withFlag, burden: undefined }).toEqual(without);
  });
});

describe("screen(): bad input throws", () => {
  it("throws when an answer is missing", () => {
    expect(() => screen(answers("no").slice(1))).toThrow(/missing E1/);
    expect(() => screen([])).toThrow(/missing/);
  });

  it("throws on a duplicate answer", () => {
    expect(() => screen([...answers("no"), { questionId: "W2", value: "yes" }])).toThrow(/duplicate W2/);
  });

  it("throws on an unknown question ID", () => {
    expect(() => screen([...answers("no"), { questionId: "X9", value: "no" }])).toThrow(/unknown X9/);
  });

  it("throws on an unknown ID that replaces a real one", () => {
    const a = answers("no").map((x) => (x.questionId === "L2" ? { ...x, questionId: "l2" } : x));
    expect(() => screen(a)).toThrow(/unknown l2.*missing L2/);
  });

  it("throws on a value other than yes, no or notSure", () => {
    const a = answers("no").map((x) => (x.questionId === "E2" ? { ...x, value: "maybe" as AnswerValue } : x));
    expect(() => screen(a)).toThrow(/bad value "maybe" for E2/);
  });
});

describe("screen(): purity", () => {
  it("does not change its inputs and gives the same result twice", () => {
    const a = answers("no", { E1: "yes", C1: "notSure" });
    const b = { flag: true, note: "n" };
    const aCopy = structuredClone(a);
    const bCopy = structuredClone(b);
    const first = screen(a, b);
    expect(screen(a, b)).toEqual(first);
    expect(a).toEqual(aCopy);
    expect(b).toEqual(bCopy);
  });
});
