import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import nextConfig from "../../next.config";

// Guards for ticket 2. Real logic tests (screen, share, pilot, burden) come with their tickets.
describe("project setup", () => {
  it("builds as a static export, so nothing runs on a server", () => {
    expect(nextConfig.output).toBe("export");
  });

  it("keeps the clickable mockup at /mockups", () => {
    expect(existsSync("public/mockups/index.html")).toBe(true);
  });
});
