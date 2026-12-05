// Runs the three checks one after the other on the same site, and fails if any of them fails.
//   node run-all.js [site]
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = process.argv[2] ? [process.argv[2]] : [];
const failed = [];
for (const script of ["done-means.js", "keyboard.js", "a11y.js"]) {
  const res = spawnSync(process.execPath, [path.join(here, script), ...site], { stdio: "inherit" });
  if (res.status !== 0) failed.push(script);
}
console.log(failed.length ? `Failed: ${failed.join(", ")}` : "All three checks passed.");
process.exitCode = failed.length ? 1 : 0;
