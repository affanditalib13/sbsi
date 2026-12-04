import { describe, expect, it } from "vitest";
import { ACCESS, DEMO_ALLOW_LIST, DEMO_OFFICERS, GATED_ROUTES, ROLES } from "../config/access";
import { decide, emailProblem, heldFor, holdNext, isDemoCode, loginHref, roleForEmail, safeNext, screenOf } from "../lib/access";
import type { Mode, Role } from "../lib/types";

// ARCHITECTURE.md section 12, "Who can open what", written out by hand so a change to
// access.ts that does not match the document fails here.
type Want = "open" | "refuse" | "toPbtMode";
const TABLE: { route: (typeof GATED_ROUTES)[number]; mode: Mode | null; label: string; want: Record<Role, Want> }[] = [
  { route: "/", mode: null, label: "start page", want: { pbt: "open", ke: "open", lead: "open" } },
  { route: "/screen", mode: "pbt", label: "form, PBT self-check", want: { pbt: "open", ke: "open", lead: "open" } },
  { route: "/screen", mode: "ke", label: "form, KE mode", want: { pbt: "toPbtMode", ke: "open", lead: "open" } },
  { route: "/screen", mode: null, label: "form, no ?mode (KE mode)", want: { pbt: "toPbtMode", ke: "open", lead: "open" } },
  { route: "/result", mode: "pbt", label: "PBT-mode result, own or shared", want: { pbt: "open", ke: "open", lead: "open" } },
  { route: "/result", mode: "ke", label: "KE-mode result", want: { pbt: "refuse", ke: "open", lead: "open" } },
  { route: "/result", mode: null, label: "broken result link", want: { pbt: "open", ke: "open", lead: "open" } },
  { route: "/pilot", mode: null, label: "pilot dashboard", want: { pbt: "refuse", ke: "refuse", lead: "open" } },
  { route: "/burden", mode: null, label: "net burden worksheet", want: { pbt: "refuse", ke: "refuse", lead: "open" } },
];

describe("access table (ARCHITECTURE.md section 12)", () => {
  for (const row of TABLE) {
    for (const role of ROLES) {
      it(`${role} on the ${row.label}: ${row.want[role]}`, () => {
        expect(decide(role, row.route, row.mode).kind).toBe(row.want[role]);
      });
    }
  }

  it("sends a signed-out visitor to sign-in on every gated route and mode", () => {
    for (const row of TABLE) expect(decide(null, row.route, row.mode)).toEqual({ kind: "signIn" });
  });

  it("covers every gated route", () => {
    expect(new Set(TABLE.map((r) => r.route))).toEqual(new Set(GATED_ROUTES));
  });

  it("names the roles that can open a refused screen", () => {
    expect(decide("pbt", "/result", "ke")).toEqual({ kind: "refuse", openTo: ["ke", "lead"] });
    expect(decide("ke", "/pilot", null)).toEqual({ kind: "refuse", openTo: ["lead"] });
  });

  it("the pilot lead opens everything", () => {
    for (const roles of Object.values(ACCESS)) expect(roles).toContain("lead");
  });

  it("maps routes and modes to screens", () => {
    expect(screenOf("/screen", "pbt")).toBe("screenPbt");
    expect(screenOf("/screen", null)).toBe("screenKe");
    expect(screenOf("/result", "ke")).toBe("resultKe");
    expect(screenOf("/result", "pbt")).toBe("resultPbt");
  });
});

describe("safeNext: where to go after sign-in", () => {
  it("keeps the path and query of a gated route", () => {
    expect(safeNext("/screen?mode=pbt")).toBe("/screen?mode=pbt");
    expect(safeNext("/result")).toBe("/result");
    expect(safeNext("/pilot")).toBe("/pilot");
    expect(safeNext("/")).toBe("/");
  });

  it("never keeps the # fragment, which holds answers", () => {
    expect(safeNext("/result#v=1&m=ke&a=yyyyyyyyyyyyyyy&b=0")).toBe("/result");
  });

  it("goes to the start page for anything else", () => {
    for (const bad of [
      null,
      undefined,
      "",
      "result",
      "//other.site",
      "//other.site/result",
      "/\\other.site",
      "https://other.site/result",
      "javascript:alert(1)",
      "/login",
      "/login?next=/pilot",
      "/no-such-page",
      "/screen/",
      "/mockups",
      "/\t/evil.example",
      "/\n/evil.example",
      "/%2F/evil.example",
    ]) {
      expect(safeNext(bad), String(bad)).toBe("/");
    }
  });
});

describe("loginHref: the sign-in address for a signed-out visitor", () => {
  it("carries the path and query in next", () => {
    expect(loginHref("/screen", "?mode=pbt")).toBe("/login?next=%2Fscreen%3Fmode%3Dpbt");
    expect(loginHref("/pilot", "")).toBe("/login?next=%2Fpilot");
    expect(loginHref("/screen", "mode=pbt")).toBe("/login?next=%2Fscreen%3Fmode%3Dpbt");
  });

  it("leaves next out for the start page", () => {
    expect(loginHref("/", "")).toBe("/login");
  });

  it("round-trips through safeNext", () => {
    const href = loginHref("/screen", "?mode=pbt");
    const next = new URL(href, "https://x.invalid").searchParams.get("next");
    expect(safeNext(next)).toBe("/screen?mode=pbt");
  });
});

describe("holding a shared link's fragment during sign-in", () => {
  const KE = "#v=1&m=ke&a=yynnuynnynnynnn&b=0";

  it("holds the fragment for its page and gives it back only there", () => {
    const held = holdNext(null, "/result", KE);
    expect(heldFor(held, "/result")).toBe(KE);
    expect(heldFor(held, "/pilot")).toBe("");
  });

  it("keeps it when the same page asks again with no fragment (the address already moved)", () => {
    const held = holdNext(holdNext(null, "/result", KE), "/result", "");
    expect(heldFor(held, "/result")).toBe(KE);
    expect(heldFor(holdNext(holdNext(null, "/result", KE), "/result", "#"), "/result")).toBe(KE);
  });

  it("drops it when another page is opened signed out", () => {
    expect(holdNext(holdNext(null, "/result", KE), "/pilot", "")).toBeNull();
  });

  it("replaces it with a newer fragment", () => {
    const held = holdNext(holdNext(null, "/result", KE), "/result", "#v=1&m=pbt&a=nnnnnnnnnnnnnnn");
    expect(heldFor(held, "/result")).toBe("#v=1&m=pbt&a=nnnnnnnnnnnnnnn");
  });
});

describe("demo email and code steps", () => {
  it("checks only that the email looks like a .gov.my address", () => {
    expect(emailProblem("")).toBe("li_empty");
    expect(emailProblem("   ")).toBe("li_empty");
    expect(emailProblem("hafiz")).toBe("li_bad");
    expect(emailProblem("hafiz@ekonomi")).toBe("li_bad");
    expect(emailProblem("someone@gmail.com")).toBe("li_gov");
    expect(emailProblem("someone@gov.my.example.com")).toBe("li_gov");
    expect(emailProblem("someone@mbpj.gov.my")).toBeNull();
    expect(emailProblem(" Hafiz@Ekonomi.GOV.MY ")).toBeNull();
  });

  it("takes the role from the demo allow list, PBT officer by default", () => {
    expect(roleForEmail("hafiz@ekonomi.gov.my")).toBe("ke");
    expect(roleForEmail(" LIYANA@ekonomi.gov.my")).toBe("lead");
    expect(roleForEmail("someone@mbpj.gov.my")).toBe("pbt");
    expect(roleForEmail("constructor")).toBe("pbt");
  });

  it("accepts any 6 digits as the code", () => {
    expect(isDemoCode("123456")).toBe(true);
    expect(isDemoCode("123 456")).toBe(true);
    expect(isDemoCode("12345")).toBe(false);
    expect(isDemoCode("1234567")).toBe(false);
    expect(isDemoCode("abcdef")).toBe(false);
  });

  it("gives each demo officer the role the allow list gives their email", () => {
    expect(DEMO_OFFICERS.map((d) => d.role)).toEqual(["pbt", "ke", "lead"]);
    for (const d of DEMO_OFFICERS) {
      expect(roleForEmail(d.email), d.email).toBe(d.role);
      expect(emailProblem(d.email), d.email).toBeNull();
    }
    for (const email of Object.keys(DEMO_ALLOW_LIST)) expect(email).toBe(email.toLowerCase());
  });
});
