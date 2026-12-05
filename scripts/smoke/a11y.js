// Accessibility and phone layout (ticket 13): axe (WCAG 2.0, 2.1 and 2.2 A and AA rules, plus
// best practice) on every screen, at several widths, in EN and BM, light and dark. Also checks
// that nothing is wider than the screen, that Tab targets are at least 24 x 24 px, and the page
// language and tab title.
//
//   node a11y.js [site]
//   WIDTHS=375 LANGS=en SCHEMES=light ONLY=result node a11y.js [site]    (a smaller run)

import fs from "node:fs";
import { createRequire } from "node:module";
import { site, launch, signIn, answer, seeResult, report } from "./lib.js";

const AXE = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const r = report("Accessibility and phone layout");

// The tab title each screen must have (src/lib/title.ts and src/config/text.ts). The refused
// view keeps the title of the page asked for (docs/SMOKE_TEST.md, "Looked at and left").
const RESULT = { en: "Screening result | SBSI", bm: "Keputusan saringan | SBSI" };
const FORM = { en: "Screening questions | SBSI", bm: "Soalan saringan | SBSI" };
const DASH = { en: "Pilot dashboard | SBSI", bm: "Papan pemuka rintis | SBSI" };
const TITLES = {
  "sign-in": { en: "Sign in to SBSI", bm: "Log masuk ke SBSI" },
  "not found": { en: "Page not found | SBSI", bm: "Halaman tidak ditemui | SBSI" },
  start: { en: "SBSI: Sustainability Budget Screening Instrument", bm: "SBSI: Instrumen Saringan Kemampanan" },
  "form, KE": FORM,
  "form, KE, B1 note open": FORM,
  "form, PBT": FORM,
  "result, KE": RESULT,
  "result, PBT": RESULT,
  "result, broken link": RESULT,
  "role cannot open": DASH,
  dashboard: DASH,
  worksheet: { en: "Net burden worksheet | SBSI", bm: "Net burden worksheet | SBSI" },
};

// Each screen, reached the way an officer would.
const SCREENS = [
  { name: "sign-in", open: (p, b) => p.goto(b + "/login") },
  { name: "not found", open: (p, b) => p.goto(b + "/no-such-page") },
  { name: "start", open: (p, b) => signIn(p, b, "/", "lead") },
  { name: "form, KE", open: (p, b) => signIn(p, b, "/screen", "ke") },
  {
    name: "form, KE, B1 note open",
    open: async (p, b) => {
      await signIn(p, b, "/screen", "ke");
      await answer(p, "uuuuuuuuuuuuuuu", true);
    },
  },
  { name: "form, PBT", open: (p, b) => signIn(p, b, "/screen", "pbt") },
  {
    name: "result, KE",
    open: async (p, b) => {
      await signIn(p, b, "/screen", "ke");
      await answer(p, "uuuuuuuuuuuuuuu", false);
      await seeResult(p);
    },
  },
  {
    name: "result, PBT",
    open: async (p, b) => {
      await signIn(p, b, "/screen?mode=pbt", "pbt");
      await answer(p, "yyyyyyyyyyyyyyy");
      await seeResult(p);
    },
  },
  { name: "result, broken link", open: (p, b) => signIn(p, b, "/result#v9.zzz", "ke") },
  { name: "role cannot open", open: (p, b) => signIn(p, b, "/pilot", "pbt") },
  { name: "dashboard", open: (p, b) => signIn(p, b, "/pilot", "lead") },
  { name: "worksheet", open: (p, b) => signIn(p, b, "/burden", "lead") },
];

async function check(page) {
  await page.addScriptTag({ content: AXE });
  const violations = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: tags } });
    return res.violations.map((v) => `${v.id} (${v.impact}, ${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  }, AXE_TAGS);
  const layout = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const tag = (el) => `${el.tagName.toLowerCase()}${typeof el.className === "string" && el.className ? "." + el.className.split(" ").join(".") : ""}`;
    // Wider than the screen. The dashboard and worksheet tables scroll in their own box (.scroll).
    const wide = new Set();
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest(".scroll, svg")) continue;
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") continue;
      const box = el.getBoundingClientRect();
      if (box.width && box.right > vw + 1) wide.add(`${tag(el)} (right edge ${Math.round(box.right)})`);
    }
    // Targets under 24 x 24 (WCAG 2.5.8). An answer's target is its label. The dashboard's file
    // input is hidden (class "sr"): its visible label is the target.
    const small = new Set();
    for (const el of document.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])")) {
      if (el.matches("input.sr")) continue;
      const own = el.getBoundingClientRect();
      if (!own.width) continue;
      const box = el.matches("input[type=radio], input[type=checkbox]") ? el.closest("label")?.getBoundingClientRect() || own : own;
      if (box.width < 24 || box.height < 24) small.add(`${tag(el)} "${(el.textContent || el.value || "").trim().slice(0, 20)}" ${Math.round(box.width)}x${Math.round(box.height)}`);
    }
    return { vw, wide: [...wide].slice(0, 6), small: [...small].slice(0, 6), lang: document.documentElement.lang, title: document.title };
  });
  return { violations, ...layout };
}

(async () => {
  const { base, close } = await site();
  const widths = (process.env.WIDTHS || "320,375,768,1280").split(",").map(Number);
  const langs = (process.env.LANGS || "en,bm").split(",");
  const schemes = (process.env.SCHEMES || "light,dark").split(",");
  const only = process.env.ONLY;
  const browser = await launch();
  const titles = new Set();
  let count = 0;
  try {
    r.info(`site: ${base}`);
    for (const screen of SCREENS) {
      if (only && !screen.name.includes(only)) continue;
      for (const width of widths) {
        for (const lang of langs) {
          for (const scheme of schemes) {
            const label = `${screen.name} @ ${width}px ${lang} ${scheme}`;
            const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme });
            const page = await ctx.newPage();
            const errors = [];
            page.on("pageerror", (e) => errors.push(String(e)));
            try {
              await screen.open(page, base);
              if (lang === "bm") {
                await page.locator(".lang button", { hasText: "BM" }).click();
                await page.waitForTimeout(150);
              }
              const c = await check(page);
              const wantLang = lang === "bm" ? "ms" : "en";
              const problems = [
                ...c.violations.map((v) => `axe ${v}`),
                ...c.wide.map((w) => `wider than the ${c.vw}px screen: ${w}`),
                ...c.small.map((s) => `target under 24px: ${s}`),
                ...(c.lang === wantLang ? [] : [`html lang is "${c.lang}", expected "${wantLang}"`]),
                ...errors.map((e) => `script error: ${e}`),
              ];
              const wantTitle = TITLES[screen.name]?.[lang];
              if (c.title !== wantTitle) problems.push(`tab title is "${c.title}", expected "${wantTitle}"`);
              titles.add(`${screen.name} (${lang}): ${c.title}`);
              r.ok(problems.length === 0, `${label}${problems.length ? "\n     " + problems.join("\n     ") : ""}`);
            } catch (e) {
              r.ok(false, `${label}: could not open: ${String(e).split("\n")[0]}`);
            }
            count++;
            await ctx.close();
          }
        }
      }
    }
    r.heading("tab titles");
    for (const t of titles) r.info(t);
    r.info(`${count} combinations checked`);
    r.finish();
  } catch (e) {
    r.abort(e);
  } finally {
    await browser.close();
    close();
  }
})();
