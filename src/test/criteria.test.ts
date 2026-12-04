import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ALT_TEXT_BM_IS_DRAFT, BURDEN_QUESTION, DIMENSIONS, LOW_MAX, QUESTIONS, WORDING } from "../config/criteria";
import { NOT_IN_MOCKUP, ROUTE_KEY, TEXT, ratingKey } from "../config/text";
import type { Rating, Route, Text } from "../lib/types";

const ORDER = ["E1", "E2", "E3", "W1", "W2", "W3", "WS1", "WS2", "WS3", "C1", "C2", "C3", "L1", "L2", "L3"];
const LACK_IDS = ["E2", "E3", "W3", "WS2", "C2", "L1", "L2", "L3"];

const hasBoth = (t: Text | undefined) =>
  !!t && typeof t.en === "string" && t.en.trim() !== "" && typeof t.bm === "string" && t.bm.trim() !== "";

describe("questions", () => {
  it("has 15 unique IDs in the fixed order E1..L3", () => {
    const ids = QUESTIONS.map((q) => q.id);
    expect(ids).toEqual(ORDER);
    expect(new Set(ids).size).toBe(15);
  });

  it("has 3 questions per dimension, and every question's dimension exists", () => {
    const dimIds = DIMENSIONS.map((d) => d.id);
    expect(dimIds).toEqual(["energy", "water", "waste", "climate", "lifecycle"]);
    for (const d of dimIds) {
      expect(QUESTIONS.filter((q) => q.dimension === d)).toHaveLength(3);
    }
  });

  it("has altText on exactly the 8 'lack' questions", () => {
    expect(QUESTIONS.filter((q) => q.altText).map((q) => q.id)).toEqual(LACK_IDS);
  });

  it("has EN and BM for every question, alternative wording and help text", () => {
    for (const q of QUESTIONS) {
      expect(hasBoth(q.text), `${q.id} text`).toBe(true);
      expect(hasBoth(q.help), `${q.id} help`).toBe(true);
      if (q.altText) expect(hasBoth(q.altText), `${q.id} altText`).toBe(true);
    }
  });
});

describe("other config", () => {
  it("keeps LOW_MAX between 0 and 15", () => {
    expect(Number.isInteger(LOW_MAX)).toBe(true);
    expect(LOW_MAX).toBeGreaterThanOrEqual(0);
    expect(LOW_MAX).toBeLessThanOrEqual(15);
  });

  it("does not show the draft BM 'missing' wording", () => {
    // Switching WORDING to "missing" needs the BM draft confirmed first (ALT_TEXT_BM_IS_DRAFT = false).
    expect(["lack", "missing"]).toContain(WORDING);
    if (WORDING === "missing") expect(ALT_TEXT_BM_IS_DRAFT).toBe(false);
  });

  it("has B1 and every dimension name (and short name) in EN and BM", () => {
    expect(hasBoth(BURDEN_QUESTION)).toBe(true);
    for (const d of DIMENSIONS) {
      expect(hasBoth(d.label), `${d.id} label`).toBe(true);
      if (d.short) expect(hasBoth(d.short), `${d.id} short`).toBe(true);
    }
    expect(DIMENSIONS.find((d) => d.id === "lifecycle")?.short).toEqual({ en: "Life-cycle", bm: "Kitaran hayat" });
  });
});

describe("text.ts", () => {
  it("has EN and BM for every label", () => {
    for (const [key, t] of Object.entries(TEXT)) {
      expect(hasBoth(t), key).toBe(true);
    }
  });

  it("uses the same {placeholders} in EN and BM", () => {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, t] of Object.entries(TEXT)) {
      expect(holes(t.bm), key).toEqual(holes(t.en));
    }
  });

  it("maps every rating and route to a label that exists", () => {
    for (const r of ["Low", "Moderate", "High"] as Rating[]) {
      expect(TEXT[ratingKey(r)].en).toBe(r);
    }
    for (const r of ["Low exposure", "Higher exposure"] as Route[]) {
      expect(TEXT[ROUTE_KEY[r]].en).toBe(r);
    }
  });
});

// The BM (and EN) text is copied from the mockup as it stands. These checks fail if config and the
// mockup drift apart. If the mockup is changed on purpose, decide which side is right first.
describe("matches its source (mockup, BRIEF.md)", () => {
  const mockup = readFileSync("public/mockups/index.html", "utf8");
  const pair = (t: Text) => `["${t.en}","${t.bm}"]`;

  it("question and help text match the mockup word for word", () => {
    for (const q of QUESTIONS) {
      expect(mockup, `${q.id} EN`).toContain(`{id:"${q.id}",dim:"${q.dimension}",en:["${q.text.en}","${q.help.en}"]`);
      expect(mockup, `${q.id} BM`).toContain(`bm:["${q.text.bm}","${q.help.bm}"]`);
    }
  });

  it("dimension names and B1 match the mockup", () => {
    for (const d of DIMENSIONS) {
      const short = d.short ? `,en_s:"${d.short.en}",bm_s:"${d.short.bm}"` : "";
      expect(mockup, d.id).toContain(`{id:"${d.id}",en:"${d.label.en}",bm:"${d.label.bm}"${short}}`);
    }
    expect(mockup).toContain(`{en:"${BURDEN_QUESTION.en}",bm:"${BURDEN_QUESTION.bm}"}`);
  });

  it("the 'missing' wording matches BRIEF.md Part B word for word", () => {
    const brief = readFileSync("docs/BRIEF.md", "utf8");
    for (const q of QUESTIONS) {
      if (!q.altText) continue;
      expect(brief, `${q.id} altText`).toContain(`| ${q.id} | ${q.altText.en} | ${q.altText.bm} |`);
    }
  });

  it("shared labels match the mockup", () => {
    for (const [key, t] of Object.entries(TEXT)) {
      if ((NOT_IN_MOCKUP as readonly string[]).includes(key)) continue;
      expect(mockup, key).toContain(pair(t));
    }
  });

  it("lists only real labels as not in the mockup, and none of them is in it after all", () => {
    for (const key of NOT_IN_MOCKUP) {
      expect(TEXT[key], key).toBeDefined();
      expect(mockup, key).not.toContain(pair(TEXT[key]));
    }
  });

  it("never presents sign-in as a check (AGENTS.md: sign-in is a labelled demo)", () => {
    expect(TEXT.f3.en).toContain("Sign-in is a demo and checks nothing");
    expect(TEXT.f3.bm).toContain("Log masuk ialah demo");
    for (const t of Object.values(TEXT)) {
      expect(t.en).not.toMatch(/sign-in (only )?checks who/i);
    }
  });

  it("never says a sign-in code is sent (ticket 7: the demo sends nothing)", () => {
    for (const [key, t] of Object.entries(TEXT)) {
      expect(t.en, key).not.toMatch(/we (sent|send)|code is on its way|expires in/i);
      expect(t.bm, key).not.toMatch(/kami (telah )?(menghantar|akan menghantar)|sedang dihantar|tamat tempoh/i);
    }
    expect(TEXT.demo_badge.en).toBe("Demo sign-in");
    expect(TEXT.li_demo_note.en).toContain("protects nothing");
    expect(TEXT.dn_demo.en).toContain("protects nothing");
  });
});
