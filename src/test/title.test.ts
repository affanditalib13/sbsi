import { describe, expect, it } from "vitest";
import { GATED_ROUTES } from "../config/access";
import { TEXT } from "../config/text";
import { pageTitleKey } from "../lib/title";

// Ticket 13: every page has its own tab title in EN and BM (WCAG 2.4.2).
describe("pageTitleKey", () => {
  it("names each page by its heading, and the start page by the app name only", () => {
    expect(pageTitleKey("/")).toBeNull();
    expect(pageTitleKey("/login")).toBe("li_h1");
    expect(pageTitleKey("/screen")).toBe("fm_h1");
    expect(pageTitleKey("/result")).toBe("title_result");
    expect(pageTitleKey("/pilot")).toBe("d_h1");
    expect(pageTitleKey("/burden")).toBe("ac5");
  });

  it("ignores a trailing slash", () => {
    expect(pageTitleKey("/screen/")).toBe("fm_h1");
  });

  it("gives the not-found title for any other address", () => {
    expect(pageTitleKey("/no-such-page")).toBe("nf_h");
    expect(pageTitleKey("/screen/extra")).toBe("nf_h");
    expect(pageTitleKey("")).toBe("nf_h");
  });

  it("gives every gated route and /login a title with EN and BM text", () => {
    for (const path of [...GATED_ROUTES, "/login"]) {
      const key = pageTitleKey(path);
      if (key === null) continue;
      expect(TEXT[key].en, path).not.toBe("");
      expect(TEXT[key].bm, path).not.toBe("");
      expect(key, path).not.toBe("nf_h");
    }
  });
});
