import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import nextConfig from "../../next.config";
import { GATED_ROUTES } from "../config/access";

// Guards for tickets 2, 6 and 7. Real logic tests (screen, share, pilot, burden) come with their tickets.
describe("project setup", () => {
  it("builds as a static export, so nothing runs on a server", () => {
    expect(nextConfig.output).toBe("export");
  });

  it("keeps the clickable mockup at /mockups", () => {
    expect(existsSync("public/mockups/index.html")).toBe(true);
  });

  // Ticket 6: the frame, the start page and the error pages (ARCHITECTURE.md sections 3 and 7).
  it("has the start page, the not-found page and the error pages", () => {
    for (const f of ["layout.tsx", "providers.tsx", "page.tsx", "not-found.tsx", "error.tsx", "global-error.tsx"]) {
      expect(existsSync(`src/app/${f}`), f).toBe(true);
    }
  });

  // Ticket 7: every gated route has a page, and each page applies the access table itself
  // (ARCHITECTURE.md section 12), not the layout.
  it("puts every gated page behind RoleGate, and leaves /login open", () => {
    for (const route of GATED_ROUTES) {
      const file = route === "/" ? "src/app/page.tsx" : `src/app${route}/page.tsx`;
      expect(existsSync(file), file).toBe(true);
      expect(readFileSync(file, "utf8"), file).toContain(`<RoleGate route="${route}">`);
    }
    expect(readFileSync("src/app/login/page.tsx", "utf8")).not.toContain("RoleGate");
    expect(readFileSync("src/app/layout.tsx", "utf8")).not.toContain("RoleGate");
  });

  // The address guard (only RoleGate reads the browser address) is in address.test.ts.

  it("reads the form's filled-in answers only from the link RoleGate checked (ticket 10)", () => {
    // "Continue in KE mode" puts answers after "#". Like the result page, the form must take them
    // from useCheckedHash(), never from the address, so the gate has always seen them first.
    const src = readFileSync("src/app/screen/page.tsx", "utf8");
    expect(src).toContain("useCheckedHash()");
    expect(src).not.toMatch(/window\.location|location\.hash/);
  });

  it("loads no font or script from another site at run time", () => {
    for (const f of ["src/app/layout.tsx", "src/app/global-error.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/https?:\/\//);
    }
  });

  // Ticket 8: answers are never saved (decision D4), so a refresh clears the form. No page or
  // lib file may use browser storage or cookies.
  it("saves nothing in the browser: no storage or cookies anywhere in the app", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
      );
    const found = [...files("src/app"), ...files("src/lib"), ...files("src/config")];
    expect(found).toContain(join("src/app/screen/page.tsx"));
    for (const f of found) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|caches\.|navigator\.storage/);
    }
  });
});
