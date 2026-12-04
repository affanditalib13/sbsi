import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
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

  // A page inside RoleGate must show only the link the gate checked (useCheckedHash), so a PBT
  // officer can never see a KE-mode result the gate has not checked. Only RoleGate may read the
  // address. Comments are removed by the TypeScript compiler first, so a "//" inside a string or
  // a /* comment */ cannot hide or fake a match.
  it("lets only RoleGate read the address, and the result page use useCheckedHash()", () => {
    const code = (file: string) =>
      ts.transpileModule(readFileSync(file, "utf8"), {
        compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext },
        fileName: file,
      }).outputText;
    const files = readdirSync("src/app", { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => join("src/app", f));
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) {
      if (f.endsWith(join("components", "RoleGate.tsx"))) continue;
      const src = code(f);
      expect(src, f).not.toMatch(/\blocation\b/);
      expect(src, f).not.toMatch(/\.hash\b|\bhash\s*[,}]\s*=/);
    }
    expect(code("src/app/result/page.tsx")).toContain("useCheckedHash()");
  });

  it("loads no font or script from another site at run time", () => {
    for (const f of ["src/app/layout.tsx", "src/app/global-error.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/https?:\/\//);
    }
  });
});
