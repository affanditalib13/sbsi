import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import nextConfig from "../../next.config";

// Guards for tickets 2 and 6. Real logic tests (screen, share, pilot, burden) come with their tickets.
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

  it("loads no font or script from another site at run time", () => {
    for (const f of ["src/app/layout.tsx", "src/app/global-error.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/https?:\/\//);
    }
  });
});
