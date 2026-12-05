import { describe, expect, it } from "vitest";
import { LOW_MAX, QUESTIONS } from "../config/criteria";
import { continueHref, isSharedView, shareLink, tryCopy, whyRoute } from "../lib/result";
import { screen } from "../lib/screen";
import { decode } from "../lib/share";
import type { Answer, AnswerValue } from "../lib/types";

/** Answers from 15 letters in question order: y, n or u, as in the share link. */
const ans = (letters: string): Answer[] =>
  QUESTIONS.map((q, i) => ({
    questionId: q.id,
    value: ({ y: "yes", n: "no", u: "notSure" } as Record<string, AnswerValue>)[letters[i]],
  }));

/** 15 letters with `total` Yes answers (up to 10), at most 2 per dimension, so none is High. */
const spread = (total: number): string => {
  const perDim: Record<string, number> = {};
  let left = total;
  return QUESTIONS.map((q) => {
    const used = perDim[q.dimension] ?? 0;
    if (left === 0 || used === 2) return "n";
    perDim[q.dimension] = used + 1;
    left--;
    return "y";
  }).join("");
};

describe("whyRoute", () => {
  it("all No: low (Done means 1)", () => {
    expect(whyRoute(screen(ans("nnnnnnnnnnnnnnn")))).toBe("low");
  });

  it("E1, E2, E3 Yes: high, because Energy is High (Done means 2)", () => {
    const r = screen(ans("yyynnnnnnnnnnnn"));
    expect(r.route).toBe("Higher exposure");
    expect(whyRoute(r)).toBe("high");
  });

  // Built from LOW_MAX, so it holds after ticket 14 changes it. Above 10 no total with no High
  // dimension exists, so the case cannot be built and is skipped.
  it.skipIf(LOW_MAX + 1 > 10)("total above LOW_MAX with no dimension High: total", () => {
    const r = screen(ans(spread(LOW_MAX + 1)));
    expect(r.total).toBe(LOW_MAX + 1);
    expect(whyRoute(r)).toBe("total");
  });

  it("a High dimension wins over a high total", () => {
    expect(whyRoute(screen(ans("yyyyyyyyyyyyyyy")))).toBe("high");
  });

  it.skipIf(LOW_MAX > 10)("total exactly LOW_MAX with no High: low", () => {
    const r = screen(ans(spread(LOW_MAX)));
    expect(r.total).toBe(LOW_MAX);
    expect(whyRoute(r)).toBe("low");
  });
});

describe("shareLink", () => {
  const origin = "https://sbsi.example";

  it("rebuilds the link from the decoded screen, so it decodes to the same thing", () => {
    const d = decode("#v=1&m=ke&a=ynnnunnnnnnnnnn&b=1&n=Needs%20site%20survey%20%F0%9F%98%80");
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    const link = shareLink(origin, d.value);
    expect(link).toBe("https://sbsi.example/result#v=1&m=ke&a=ynnnunnnnnnnnnn&b=1&n=Needs%20site%20survey%20%F0%9F%98%80");
    expect(decode(new URL(link).hash)).toEqual(d);
  });

  it("drops unknown keys, and B1 and the note from a PBT-mode link", () => {
    const d = decode("v=1&m=pbt&a=nnnnnnnnnnnnnnn&b=1&n=secret&utm=x&");
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(shareLink(origin, d.value)).toBe("https://sbsi.example/result#v=1&m=pbt&a=nnnnnnnnnnnnnnn");
  });

  it("does not double the slash after the origin", () => {
    const d = decode("v=1&m=pbt&a=nnnnnnnnnnnnnnn");
    if (!d.ok) throw new Error("decode failed");
    expect(shareLink(origin + "/", d.value)).toBe("https://sbsi.example/result#v=1&m=pbt&a=nnnnnnnnnnnnnnn");
  });
});

describe("tryCopy", () => {
  it("copies with the writer and reports success", async () => {
    let got = "";
    expect(await tryCopy("link", async (t) => void (got = t))).toBe(true);
    expect(got).toBe("link");
  });

  it("reports failure when the writer refuses (permission denied)", async () => {
    expect(await tryCopy("link", () => Promise.reject(new Error("NotAllowedError")))).toBe(false);
  });

  it("reports failure when the writer throws straight away", async () => {
    expect(
      await tryCopy("link", () => {
        throw new Error("boom");
      }),
    ).toBe(false);
  });

  it("reports failure when there is no clipboard (as on plain http)", async () => {
    expect(await tryCopy("link", undefined)).toBe(false);
  });
});

describe("shared-result view and Continue in KE mode (ticket 10)", () => {
  const pbt = { mode: "pbt" as const, answers: ans("yynuynnnyuynnyn") };
  const ke = { mode: "ke" as const, answers: ans("yynuynnnyuynnyn"), burden: { flag: true, note: "x" } };

  it("is the shared view only for a PBT-mode result read by KE or the pilot lead", () => {
    expect(isSharedView(pbt, "ke")).toBe(true);
    expect(isSharedView(pbt, "lead")).toBe(true);
    expect(isSharedView(pbt, "pbt")).toBe(false);
    expect(isSharedView(pbt, null)).toBe(false);
    expect(isSharedView(ke, "ke")).toBe(false);
    expect(isSharedView(ke, "lead")).toBe(false);
  });

  it("goes to the KE-mode form with the 15 answers after '#', and nothing else", () => {
    const href = continueHref(pbt);
    expect(href).toBe("/screen#v=1&m=pbt&a=yynuynnnyuynnyn");
    expect(href).not.toContain("?");
    const d = decode(href.slice("/screen".length));
    expect(d.ok && d.value).toEqual(pbt);
  });

  it("never carries B1 or a note, even from a KE-mode screen", () => {
    expect(continueHref(ke)).toBe("/screen#v=1&m=pbt&a=yynuynnnyuynnyn");
  });
});
