import { describe, expect, it } from "vitest";
import { QUESTIONS, WORDING } from "../config/criteria";
import { answeredCount, B1_ID, cleanNote, prefillFrom, questionText, stillToAnswer, toFragment, type FormState } from "../lib/form";
import { decode, NOTE_MAX } from "../lib/share";
import type { AnswerValue } from "../lib/types";

const all = (v: AnswerValue) => Object.fromEntries(QUESTIONS.map((q) => [q.id, v]));
const ke = (over: Partial<FormState> = {}): FormState => ({ mode: "ke", answers: all("no"), b1: false, note: "", ...over });

describe("questionText", () => {
  const e2 = QUESTIONS.find((q) => q.id === "E2")!;
  const e1 = QUESTIONS.find((q) => q.id === "E1")!;

  it("uses the 'lack' wording by default, from config", () => {
    expect(WORDING).toBe("lack");
    expect(questionText(e2)).toBe(e2.text);
  });

  it("uses the 'missing' wording when asked, for the questions that have it", () => {
    expect(questionText(e2, "missing")).toBe(e2.altText);
    expect(questionText(e2, "lack")).toBe(e2.text);
  });

  it("falls back to the main text for a question with no 'missing' wording", () => {
    expect(e1.altText).toBeUndefined();
    expect(questionText(e1, "missing")).toBe(e1.text);
  });
});

describe("progress", () => {
  it("counts answered questions, not B1", () => {
    expect(answeredCount({})).toBe(0);
    expect(answeredCount({ E1: "yes", W2: "notSure" })).toBe(2);
    expect(answeredCount(all("no"))).toBe(15);
  });

  it("counts only yes, no or notSure as an answer", () => {
    const odd = { ...all("no"), E1: null, E2: "maybe" } as unknown as FormState["answers"];
    expect(answeredCount(odd)).toBe(13);
    expect(stillToAnswer(ke({ answers: odd }))).toEqual(["E1", "E2"]);
    expect(() => toFragment(ke({ answers: odd }))).toThrow(/E1, E2/);
    expect(stillToAnswer(ke({ b1: undefined as unknown as null }))).toEqual([B1_ID]);
  });

  it("ignores IDs that are not questions", () => {
    expect(answeredCount({ X9: "yes", B1: "yes" } as FormState["answers"])).toBe(0);
  });

  it("lists what is still to answer in form order, with B1 last in KE mode", () => {
    expect(stillToAnswer({ mode: "ke", answers: {}, b1: null, note: "" })).toEqual([...QUESTIONS.map((q) => q.id), B1_ID]);
    expect(stillToAnswer(ke({ answers: { ...all("no"), E3: undefined, C1: undefined }, b1: null }))).toEqual([
      "E3",
      "C1",
      B1_ID,
    ]);
    expect(stillToAnswer(ke())).toEqual([]);
  });

  it("never asks B1 in PBT mode", () => {
    expect(stillToAnswer({ mode: "pbt", answers: all("no"), b1: null, note: "" })).toEqual([]);
  });
});

describe("cleanNote", () => {
  it("trims spaces at both ends, so a note of only spaces is no note", () => {
    expect(cleanNote("  site survey  ")).toBe("site survey");
    expect(cleanNote("   \n ")).toBe("");
  });

  it("drops a half emoji, such as one cut by the text box's length limit", () => {
    const smile = "😀";
    expect(cleanNote("ok " + smile[0])).toBe("ok");
    expect(cleanNote(smile[1] + "ok")).toBe("ok");
    expect(cleanNote("a" + smile + "b")).toBe("a" + smile + "b");
  });

  it("drops a broken symbol in the middle, or a pair in the wrong order", () => {
    expect(cleanNote("a\uD83Db")).toBe("ab");
    expect(cleanNote("\uDE00\uD83D")).toBe("");
  });

  it("trims before it caps, so leading spaces do not use up the 280", () => {
    expect(cleanNote("     " + "x".repeat(NOTE_MAX))).toBe("x".repeat(NOTE_MAX));
  });

  it("trims again after the cap, so a note never ends in a space", () => {
    expect(cleanNote("x".repeat(NOTE_MAX - 1) + " more text")).toBe("x".repeat(NOTE_MAX - 1));
  });

  it("keeps at most NOTE_MAX characters, counting an emoji as one", () => {
    const emoji = "😀".repeat(NOTE_MAX + 5);
    expect([...cleanNote(emoji)].length).toBe(NOTE_MAX);
    expect(cleanNote("x".repeat(NOTE_MAX + 1))).toBe("x".repeat(NOTE_MAX));
  });
});

describe("toFragment", () => {
  it("makes a KE-mode link that decodes to the same answers and B1", () => {
    const answers = { ...all("no"), E1: "yes", W1: "notSure" } as FormState["answers"];
    const f = toFragment(ke({ answers, b1: true, note: "  Needs site survey & O&M costs  " }));
    const d = decode(f);
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(d.value.mode).toBe("ke");
    expect(Object.fromEntries(d.value.answers.map((a) => [a.questionId, a.value]))).toEqual(answers);
    expect(d.value.burden).toEqual({ flag: true, note: "Needs site survey & O&M costs" });
  });

  it("matches the link format exactly", () => {
    expect(toFragment(ke())).toBe("v=1&m=ke&a=nnnnnnnnnnnnnnn&b=0");
    expect(toFragment(ke({ answers: { ...all("no"), E1: "yes", L3: "notSure" }, b1: true, note: "a b" }))).toBe(
      "v=1&m=ke&a=ynnnnnnnnnnnnnu&b=1&n=a%20b",
    );
  });

  it("leaves out a note typed before B1 was switched to No", () => {
    expect(toFragment(ke({ b1: false, note: "kept in memory only" }))).toBe("v=1&m=ke&a=nnnnnnnnnnnnnnn&b=0");
  });

  it("leaves out an empty or spaces-only note", () => {
    expect(toFragment(ke({ b1: true, note: "   " }))).toBe("v=1&m=ke&a=nnnnnnnnnnnnnnn&b=1");
  });

  it("never throws on a note with a broken symbol or 280 emoji", () => {
    const d1 = decode(toFragment(ke({ b1: true, note: "x\uD83D" })));
    expect(d1.ok && d1.value.burden).toEqual({ flag: true, note: "x" });
    const d2 = decode(toFragment(ke({ b1: true, note: "😀".repeat(NOTE_MAX) })));
    expect(d2.ok).toBe(true);
  });

  it("never puts B1 or the note in a PBT-mode link", () => {
    const f = toFragment({ mode: "pbt", answers: all("yes"), b1: true, note: "should not travel" });
    expect(f).toBe("v=1&m=pbt&a=yyyyyyyyyyyyyyy");
  });

  it("refuses an incomplete form, naming what is missing", () => {
    expect(() => toFragment(ke({ b1: null }))).toThrow(/B1/);
    expect(() => toFragment(ke({ answers: { ...all("no"), C2: undefined } }))).toThrow(/C2/);
  });
});

describe("prefillFrom (Continue in KE mode, ticket 10)", () => {
  const letters = "yynuynnnyuynnyn";
  const pbtLink = `#v=1&m=pbt&a=${letters}`;

  it("fills all 15 answers from a valid PBT-mode link, in question order", () => {
    const a = prefillFrom(pbtLink);
    const want = { y: "yes", n: "no", u: "notSure" } as Record<string, AnswerValue>;
    QUESTIONS.forEach((q, i) => expect(a[q.id], q.id).toBe(want[letters[i]]));
    expect(answeredCount(a)).toBe(15);
  });

  it("leaves B1 to KE: a filled-in KE form still has B1 to answer", () => {
    const s: FormState = { mode: "ke", answers: prefillFrom(pbtLink), b1: null, note: "" };
    expect(stillToAnswer(s)).toEqual([B1_ID]);
  });

  it("fills the same answers that make the same link, so the score cannot change", () => {
    const s: FormState = { mode: "pbt", answers: prefillFrom(pbtLink), b1: null, note: "" };
    expect(toFragment(s)).toBe(pbtLink.slice(1));
  });

  it("fills nothing from no link, a broken link, another version or a KE-mode link", () => {
    for (const f of ["", "#", "#v=1&m=pbt&a=yyn", "#v=2&m=pbt&a=" + letters, `#v=1&m=ke&a=${letters}&b=0`]) {
      expect(prefillFrom(f), f).toEqual({});
    }
  });
});
