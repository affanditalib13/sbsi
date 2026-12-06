// Ticket 14: the LOW_MAX calibration table for a pilot CSV (README.md in this folder).
// Usage, from the repo root: npm run calibrate -- <pilot.csv>
// Reads the file on this computer and prints counts only. Writes nothing and sends nothing.
import { readFileSync } from "node:fs";
import { register } from "node:module";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`Needs Node 22.18 or later (this is ${process.versions.node}).`);
  process.exit(1);
}

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run calibrate -- <pilot.csv>");
  process.exit(1);
}

// Output piped into a command that stops reading early (such as head): stop quietly.
process.stdout.on("error", (err) => {
  if (err.code === "EPIPE") process.exit(0);
  throw err;
});

register("./hooks.mjs", import.meta.url);
const { LOW_MAX } = await import("../../src/config/criteria.ts");
const { parsePilotCsv } = await import("../../src/lib/pilot.ts");
const { calibrate, LOW_MAX_CEILING } = await import("../../src/lib/calibrate.ts");

let text;
try {
  text = readFileSync(file, "utf8");
} catch (err) {
  console.error(`Cannot read the file (${err.code ?? "unknown error"}).`);
  process.exit(1);
}
const { rows, badLines, tooLarge } = parsePilotCsv(text);
if (tooLarge) {
  console.error("The file is too large: the dashboard reads at most 1 MB and 2,000 lines.");
  process.exit(1);
}
if (rows.length === 0) {
  console.error("No usable rows. Use the dashboard's format: ref,project,pbt,answers,minutes,officer_route");
  process.exit(1);
}

function table(t) {
  const out = [
    "| LOW_MAX | Low | Match officer | False Low | False Higher |",
    "|---|---|---|---|---|",
  ];
  for (const l of t.lines) {
    const label = l.lowMax === LOW_MAX_CEILING ? `${l.lowMax} to 15` : String(l.lowMax);
    const mark = t.tied.includes(l.lowMax) ? " ◀" : "";
    out.push(`| ${label}${mark} | ${l.low} | ${l.match} of ${t.n} | ${l.falseLow} | ${l.falseHigher} |`);
  }
  out.push(
    "",
    `Best match: ${t.bestMatch} of ${t.n}, at LOW_MAX ${t.tied.join(", ")} (marked ◀). ` +
      `Lowest of these: ${t.suggested}. ` +
      `${t.neverMatch} application(s) differ from the officer at every LOW_MAX.`,
  );
  return out.join("\n");
}

const asScored = calibrate(rows);
const sure = calibrate(rows, { notSureAsNo: true });

console.log(`# LOW_MAX calibration: ${rows.length} applications`);
if (badLines.length > 0) console.log(`\nSkipped ${badLines.length} line(s) that break the format: ${badLines.join(", ")}.`);
console.log(`\nLOW_MAX in config now: ${LOW_MAX}. Counts only: no ref, project or answer is printed.`);
console.log("\n## As scored (Not sure counts as Yes)\n");
console.log(table(asScored));
console.log("\n## With every Not sure read as No\n");
console.log(table(sure));
console.log(
  "\n" +
    (asScored.suggested === sure.suggested
      ? `Both readings give the same lowest best value: ${asScored.suggested}.`
      : `The two readings differ (${asScored.suggested} as scored, ${sure.suggested} with Not sure as No): Not sure answers move the choice.`),
);
console.log(`\nWith ${rows.length} applications, one or two applications can change the result. Treat the value as provisional until KE signs it off.`);
