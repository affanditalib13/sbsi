import { describe, expect, it } from "vitest";
import { QUESTIONS } from "../config/criteria";
import { decode, encode, NOTE_MAX } from "../lib/share";
import type { Answer, AnswerValue, DecodeResult, SharedScreen } from "../lib/types";

// The tests follow the table in docs/ARCHITECTURE.md section 6.

const IDS = QUESTIONS.map((q) => q.id);
const LETTERS = "yynuynnnyuynnyn"; // the example from section 6
const FROM_LETTER: Record<string, AnswerValue> = { y: "yes", n: "no", u: "notSure" };

/** Answers in config order from a 15-letter string. */
function answersFrom(letters: string): Answer[] {
  return [...letters].map((l, i) => ({ questionId: IDS[i], value: FROM_LETTER[l] }));
}

const ANSWERS = answersFrom(LETTERS);

function reason(r: DecodeResult): string {
  return r.ok ? "ok" : r.reason;
}

function roundTrip(s: SharedScreen): DecodeResult {
  return decode(encode(s));
}

describe("share: setup", () => {
  it("the test answers cover the 15 configured questions", () => {
    expect(IDS).toHaveLength(15);
    expect(ANSWERS).toHaveLength(15);
  });
});

describe("encode()", () => {
  it("writes PBT mode as v, m, a only", () => {
    expect(encode({ mode: "pbt", answers: ANSWERS })).toBe(`v=1&m=pbt&a=${LETTERS}`);
  });

  it("ignores a burden in PBT mode", () => {
    expect(encode({ mode: "pbt", answers: ANSWERS, burden: { flag: true, note: "x" } })).toBe(
      `v=1&m=pbt&a=${LETTERS}`,
    );
  });

  it("writes KE mode with b and an encoded note, as in the section 6 example", () => {
    expect(encode({ mode: "ke", answers: ANSWERS, burden: { flag: true, note: "Needs site survey" } })).toBe(
      `v=1&m=ke&a=${LETTERS}&b=1&n=Needs%20site%20survey`,
    );
  });

  it("writes no n when the flag is off, or the note is empty", () => {
    expect(encode({ mode: "ke", answers: ANSWERS, burden: { flag: false } })).toBe(`v=1&m=ke&a=${LETTERS}&b=0`);
    expect(encode({ mode: "ke", answers: ANSWERS, burden: { flag: false, note: "dropped" } })).toBe(
      `v=1&m=ke&a=${LETTERS}&b=0`,
    );
    expect(encode({ mode: "ke", answers: ANSWERS, burden: { flag: true, note: "" } })).toBe(
      `v=1&m=ke&a=${LETTERS}&b=1`,
    );
  });

  it("writes answers in config order whatever order they arrive in", () => {
    expect(encode({ mode: "pbt", answers: [...ANSWERS].reverse() })).toBe(`v=1&m=pbt&a=${LETTERS}`);
  });

  it("throws on a missing, duplicate, unknown or invalid answer", () => {
    expect(() => encode({ mode: "pbt", answers: ANSWERS.slice(1) })).toThrow(/missing E1/);
    expect(() => encode({ mode: "pbt", answers: [...ANSWERS, ANSWERS[0]] })).toThrow(/duplicate E1/);
    expect(() => encode({ mode: "pbt", answers: [...ANSWERS, { questionId: "X9", value: "yes" }] })).toThrow(
      /unknown X9/,
    );
    const bad = ANSWERS.map((a, i) => (i === 0 ? { ...a, value: "maybe" as AnswerValue } : a));
    expect(() => encode({ mode: "pbt", answers: bad })).toThrow(/bad value/);
    for (const v of ["toString", "constructor", "hasOwnProperty"]) {
      const inherited = ANSWERS.map((a, i) => (i === 0 ? { ...a, value: v as AnswerValue } : a));
      expect(() => encode({ mode: "pbt", answers: inherited })).toThrow(/bad value/);
    }
  });

  it("throws on an unknown mode, or KE mode without B1", () => {
    expect(() => encode({ mode: "xx" as "ke", answers: ANSWERS })).toThrow(/mode/);
    expect(() => encode({ mode: "ke", answers: ANSWERS })).toThrow(/B1/);
  });

  it("allows a note of exactly NOTE_MAX characters and throws on one more", () => {
    expect(NOTE_MAX).toBe(280);
    const ok = { mode: "ke" as const, answers: ANSWERS, burden: { flag: true, note: "a".repeat(NOTE_MAX) } };
    expect(() => encode(ok)).not.toThrow();
    const long = { ...ok, burden: { flag: true, note: "a".repeat(NOTE_MAX + 1) } };
    expect(() => encode(long)).toThrow(/280/);
  });

  it("throws on a note that is not valid text (a lone half of an emoji)", () => {
    expect(() => encode({ mode: "ke", answers: ANSWERS, burden: { flag: true, note: "a\uD800" } })).toThrow(
      /not valid text/,
    );
  });

  it("counts an emoji as one character towards the limit", () => {
    const note = "😀".repeat(NOTE_MAX); // 560 UTF-16 units, 280 characters
    expect(() => encode({ mode: "ke", answers: ANSWERS, burden: { flag: true, note } })).not.toThrow();
  });
});

describe("round trip", () => {
  it("PBT mode returns the same mode and answers, with no burden", () => {
    const r = roundTrip({ mode: "pbt", answers: ANSWERS });
    expect(r).toEqual({ ok: true, value: { mode: "pbt", answers: ANSWERS } });
    expect(r.ok && "burden" in r.value).toBe(false);
  });

  it("KE mode returns the same answers, B1 and note", () => {
    const s: SharedScreen = { mode: "ke", answers: ANSWERS, burden: { flag: true, note: "Needs site survey" } };
    expect(roundTrip(s)).toEqual({ ok: true, value: s });
  });

  it("KE mode with B1 No, and with B1 Yes and no note", () => {
    for (const burden of [{ flag: false }, { flag: true }]) {
      const s: SharedScreen = { mode: "ke", answers: ANSWERS, burden };
      expect(roundTrip(s)).toEqual({ ok: true, value: s });
    }
  });

  it("every answer value in every position survives", () => {
    for (const letter of ["y", "n", "u"]) {
      const answers = answersFrom(letter.repeat(15));
      expect(roundTrip({ mode: "pbt", answers })).toEqual({ ok: true, value: { mode: "pbt", answers } });
    }
  });

  const SPECIAL_NOTES = [
    "a&b=c#d",
    "100% done + 50% more",
    "?query=1&v=2&m=pbt",
    "Perlu tinjauan tapak; kos ≈ RM 5,000",
    "Línea ñ, café, naïve",
    "多语言 テスト",
    "emoji 😀👍🏽 ok",
    "line one\nline two\r\n\ttabbed",
    "  leading and trailing spaces  ",
    "'quotes' \"double\" <tag> \\ / ~ ! * ( )",
    "%41%20already%20encoded",
    "😀".repeat(NOTE_MAX),
  ];

  for (const note of SPECIAL_NOTES) {
    it(`note survives: ${JSON.stringify(note.slice(0, 30))}`, () => {
      const s: SharedScreen = { mode: "ke", answers: ANSWERS, burden: { flag: true, note } };
      const fragment = encode(s);
      expect(fragment).not.toMatch(/[#\s]/); // nothing that would break the URL
      expect(fragment.split("&")).toHaveLength(5); // the note's own & and = are escaped
      expect(decode(fragment)).toEqual({ ok: true, value: s });
    });
  }
});

describe("decode(): the section 6 table, in check order", () => {
  const base = `v=1&m=ke&a=${LETTERS}&b=1&n=Needs%20site%20survey`;

  it("decodes the section 6 examples", () => {
    expect(decode(`v=1&m=pbt&a=${LETTERS}`)).toEqual({ ok: true, value: { mode: "pbt", answers: ANSWERS } });
    expect(decode(base)).toEqual({
      ok: true,
      value: { mode: "ke", answers: ANSWERS, burden: { flag: true, note: "Needs site survey" } },
    });
  });

  it("accepts a leading # (as from window.location.hash)", () => {
    expect(decode(`#${base}`)).toEqual(decode(base));
  });

  it.each([
    ["empty", ""],
    ["just #", "#"],
    ["no v", `m=pbt&a=${LETTERS}`],
    ["only separators", "&&&"],
    ["v without =", `v&m=pbt&a=${LETTERS}`],
  ])("missing: %s", (_, f) => {
    expect(reason(decode(f))).toBe("missing");
  });

  it.each([
    ["a key twice", `v=1&m=pbt&a=${LETTERS}&a=${LETTERS}`],
    ["v twice", `v=1&v=1&m=pbt&a=${LETTERS}`],
    ["a part with no =", `v=1&m=pbt&a=${LETTERS}&junk`],
    ["an unknown key twice", `v=1&m=pbt&a=${LETTERS}&x=1&x=2`],
  ])("badFormat: %s", (_, f) => {
    expect(reason(decode(f))).toBe("badFormat");
  });

  it.each([
    ["v=2", `v=2&m=pbt&a=${LETTERS}`],
    ["v=0", `v=0&m=pbt&a=${LETTERS}`],
    ["v empty", `v=&m=pbt&a=${LETTERS}`],
    ["v=01", `v=01&m=pbt&a=${LETTERS}`],
  ])("badVersion: %s", (_, f) => {
    expect(reason(decode(f))).toBe("badVersion");
  });

  it.each([
    ["m missing", `v=1&a=${LETTERS}`],
    ["m unknown", `v=1&m=xx&a=${LETTERS}`],
    ["m upper case", `v=1&m=KE&a=${LETTERS}&b=0`],
    ["m empty", `v=1&m=&a=${LETTERS}`],
  ])("badMode: %s", (_, f) => {
    expect(reason(decode(f))).toBe("badMode");
  });

  it.each([
    ["a missing", "v=1&m=pbt"],
    ["a empty", "v=1&m=pbt&a="],
    ["14 letters", `v=1&m=pbt&a=${LETTERS.slice(1)}`],
    ["16 letters", `v=1&m=pbt&a=${LETTERS}y`],
  ])("badLength: %s", (_, f) => {
    expect(reason(decode(f))).toBe("badLength");
  });

  it.each([
    ["x", `v=1&m=pbt&a=x${LETTERS.slice(1)}`],
    ["upper case Y", `v=1&m=pbt&a=Y${LETTERS.slice(1)}`],
    ["digit", `v=1&m=pbt&a=${LETTERS.slice(0, 14)}1`],
    ["encoded y", `v=1&m=pbt&a=%79${LETTERS.slice(3)}`],
  ])("badLetter: %s", (_, f) => {
    expect(reason(decode(f))).toBe("badLetter");
  });

  it.each([
    ["b missing", `v=1&m=ke&a=${LETTERS}`],
    ["b=2", `v=1&m=ke&a=${LETTERS}&b=2`],
    ["b empty", `v=1&m=ke&a=${LETTERS}&b=`],
    ["b=yes", `v=1&m=ke&a=${LETTERS}&b=yes`],
    ["n with b=0", `v=1&m=ke&a=${LETTERS}&b=0&n=hello`],
    ["n over 280 characters", `v=1&m=ke&a=${LETTERS}&b=1&n=${"a".repeat(NOTE_MAX + 1)}`],
    ["n badly encoded", `v=1&m=ke&a=${LETTERS}&b=1&n=50%`],
    ["n with a broken escape", `v=1&m=ke&a=${LETTERS}&b=1&n=%E0%A4%A`],
    ["n missing b", `v=1&m=ke&a=${LETTERS}&n=hello`],
  ])("badBurden: %s", (_, f) => {
    expect(reason(decode(f))).toBe("badBurden");
  });

  it("allows a note of exactly 280 characters, emoji counted once", () => {
    const note = "😀".repeat(NOTE_MAX);
    const r = decode(`v=1&m=ke&a=${LETTERS}&b=1&n=${encodeURIComponent(note)}`);
    expect(r).toEqual({ ok: true, value: { mode: "ke", answers: ANSWERS, burden: { flag: true, note } } });
  });

  it("rejects a note of 281 emoji (counted as 281 characters)", () => {
    const note = "😀".repeat(NOTE_MAX + 1);
    expect(reason(decode(`v=1&m=ke&a=${LETTERS}&b=1&n=${encodeURIComponent(note)}`))).toBe("badBurden");
  });

  it("keeps a literal + in the note as +, not a space", () => {
    const r = decode(`v=1&m=ke&a=${LETTERS}&b=1&n=a+b`);
    expect(r.ok && r.value.burden?.note).toBe("a+b");
  });

  it("treats an empty note as no note, with b=1 or b=0", () => {
    expect(decode(`v=1&m=ke&a=${LETTERS}&b=1&n=`)).toEqual({
      ok: true,
      value: { mode: "ke", answers: ANSWERS, burden: { flag: true } },
    });
    expect(decode(`v=1&m=ke&a=${LETTERS}&b=0&n=`)).toEqual({
      ok: true,
      value: { mode: "ke", answers: ANSWERS, burden: { flag: false } },
    });
  });

  it("PBT mode ignores b and n, even invalid ones, and returns no burden", () => {
    for (const extra of ["&b=1&n=hello", "&b=9", "&n=50%"]) {
      expect(decode(`v=1&m=pbt&a=${LETTERS}${extra}`)).toEqual({ ok: true, value: { mode: "pbt", answers: ANSWERS } });
    }
  });

  it("ignores unknown keys, empty parts and a trailing &", () => {
    expect(decode(`v=1&m=pbt&a=${LETTERS}&utm_source=chat&x=`)).toEqual({
      ok: true,
      value: { mode: "pbt", answers: ANSWERS },
    });
    expect(decode(`v=1&&m=pbt&a=${LETTERS}&`)).toEqual({ ok: true, value: { mode: "pbt", answers: ANSWERS } });
  });

  it("keys may come in any order", () => {
    expect(decode(`n=Needs%20site%20survey&b=1&a=${LETTERS}&m=ke&v=1`)).toEqual(decode(base));
  });

  it("returns the first failure when several apply", () => {
    expect(reason(decode("m=xx&a=short"))).toBe("missing");
    expect(reason(decode("v=2&v=2&m=xx"))).toBe("badFormat");
    expect(reason(decode("v=2&m=xx&a=short"))).toBe("badVersion");
    expect(reason(decode("v=1&m=xx&a=short"))).toBe("badMode");
    expect(reason(decode("v=1&m=ke&a=short&b=9"))).toBe("badLength");
    expect(reason(decode(`v=1&m=ke&a=x${LETTERS.slice(1)}&b=9`))).toBe("badLetter");
  });

  it("never throws, whatever it is given", () => {
    const junk = ["%", "%%%", "=", "==", "&=&", "v=1&m=ke&a=%&b=1&n=%", "#".repeat(5), "\u0000", "\uD800", 42, null, undefined];
    for (const f of junk) {
      expect(() => decode(f as string)).not.toThrow();
      expect(decode(f as string).ok).toBe(false);
    }
  });
});
