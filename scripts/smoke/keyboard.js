// Keyboard-only run (ticket 13): skip link, demo sign-in, the whole form, "Clear answers" with
// Escape, "See result", every Tab stop on the result page, Copy link, the skip link on the
// result page, and the EN/BM switch. Every Tab stop must show a focus ring and be in view.
//
//   node keyboard.js [site] [widths]      widths: comma-separated, default 1280,375,320
//
// Keys do all the work. In three places the script first puts focus on a control (the skip
// link, Copy link, the BM button) to start from there, instead of Tabbing across the page.

import { site, launch, report } from "./lib.js";

const r = report("Keyboard-only run");

/** The focused element: a description, whether it shows a focus ring, and whether it is in view. */
function focused(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { desc: "body", tag: "BODY", ring: false, visible: false };
    // Every focus style in globals.css is an outline. A box-shadow is not counted: chosen
    // answers have one at rest, so it would pass without any focus style.
    const hasRing = (s) => s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
    let ring = hasRing(getComputedStyle(el));
    // An answer is drawn by its label: the ring is on the span after the hidden radio.
    const radio = el.matches("input[type=radio]");
    if (!ring && radio && el.nextElementSibling) ring = hasRing(getComputedStyle(el.nextElementSibling));
    const box = (radio ? el.parentElement : el).getBoundingClientRect();
    const name = (el.getAttribute("aria-label") || el.textContent || el.value || "").trim().replace(/\s+/g, " ").slice(0, 40);
    const cls = typeof el.className === "string" && el.className ? "." + el.className.split(" ").join(".") : "";
    return {
      desc: `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls} "${name}"`,
      tag: el.tagName,
      type: el.type,
      ring,
      visible: box.width > 0 && box.bottom > 0 && box.top < innerHeight,
    };
  });
}

async function run(browser, base, width) {
  r.heading(`${width} px wide`);
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  let rings = 0;
  const noRing = [];

  async function tab(shift = false) {
    await page.keyboard.press(shift ? "Shift+Tab" : "Tab");
    const f = await focused(page);
    if (f.ring) rings++;
    else noRing.push(f.desc);
    if (!f.visible) r.ok(false, `focused element is out of view: ${f.desc}`);
    return f;
  }
  async function tabTo(match, max = 80) {
    for (let i = 0; i < max; i++) {
      const f = await tab();
      if (match.test(f.desc)) return f;
    }
    throw new Error(`Tab never reached ${match}`);
  }

  // Signed out: /screen shows the demo sign-in. The first Tab stop is the skip link.
  await page.goto(base + "/screen");
  await page.waitForURL((u) => u.pathname === "/login");
  let f = await tab();
  r.ok(/skip/.test(f.desc), `first Tab stop is the skip link: ${f.desc}`);
  await page.keyboard.press("Enter");
  f = await focused(page);
  r.ok(f.tag === "MAIN", `Enter on the skip link moves focus to main`);

  // Sign in as the demo KE officer.
  await tabTo(/Encik Hafiz/);
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => u.pathname === "/screen");
  await page.waitForTimeout(400);

  // Answer every question: Tab into each, ArrowRight moves from Yes to No. E1 goes one further,
  // to Not sure. B1 is the 16th: No.
  await page.evaluate(() => document.querySelector(".skip").focus());
  await page.keyboard.press("Enter");
  let answered = 0;
  for (let i = 0; i < 200 && answered < 16; i++) {
    f = await tab();
    if (f.tag === "INPUT" && f.type === "radio") {
      await page.keyboard.press("ArrowRight");
      if (answered === 0) await page.keyboard.press("ArrowRight");
      answered++;
    }
  }
  const checked = await page.evaluate(() => [...document.querySelectorAll("input[type=radio]:checked")].map((x) => `${x.name}=${x.value}`));
  r.ok(checked.length === 16 && checked.includes("q-E1=notSure") && checked.includes("b1=no"), `15 questions and B1 answered by keyboard (${checked.length} answers)`);

  // "Clear answers" asks first, with focus on Cancel; Escape closes it and focus goes back.
  f = await tabTo(/See result|Clear answers/);
  if (/See result/.test(f.desc)) f = await tab();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  f = await focused(page);
  r.ok(/Cancel/.test(f.desc), `"Clear answers" asks first, focus on ${f.desc}`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  f = await focused(page);
  const kept = await page.evaluate(() => document.querySelectorAll("input[type=radio]:checked").length);
  r.ok(/Clear answers/.test(f.desc) && kept === 16, `Escape closes it, focus back on "Clear answers", ${kept} answers kept`);

  // "See result": focus moves to the result heading, so a screen reader reads the result.
  f = await tab(true);
  r.ok(/See result/.test(f.desc), `Shift+Tab reaches "See result"`);
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => u.pathname === "/result");
  await page.waitForTimeout(400);
  f = await focused(page);
  const heading = (await page.locator("h1").innerText()).replace(/\s+/g, " ");
  r.ok(f.tag === "H1" && /Low exposure/.test(heading) && /Total 1 out of 15/.test(heading), `the result heading takes focus: "${heading}" (E1 Not sure counts 1)`);
  r.ok((await page.locator("text=/Ask the PBT/").count()) >= 1, "the Not sure question is in the follow-up list");

  // Tab through the result page to the footer.
  const stops = [];
  for (let i = 0; i < 40; i++) {
    f = await tab();
    stops.push(f.desc);
    if (/mockup/i.test(f.desc)) break;
  }
  r.info(`result page Tab order: ${stops.join(" -> ")}`);
  r.ok(stops.some((s) => /Copy link/.test(s)) && stops.some((s) => /Print/.test(s)), "Copy link and Print are Tab stops");

  // Copy link announces "Link copied."
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(base).origin }).catch(() => {});
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Copy link/.test(b.textContent)).focus());
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  const said = (await page.locator('[role="status"], [aria-live]').allInnerTexts()).join(" | ");
  r.ok(/Link copied/.test(said), `Copy link is announced: "${said.slice(0, 60)}"`);

  // The skip link on /result keeps the result: the "#" part of the address holds it.
  const address = page.url();
  await page.evaluate(() => document.querySelector(".skip").focus());
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  f = await focused(page);
  r.ok(f.tag === "MAIN" && page.url() === address && /Low exposure/.test(await page.locator("h1").innerText()), "the skip link on /result moves focus and keeps the result and its address");

  // EN/BM by keyboard: the result stays, the page language changes.
  await page.evaluate(() => document.querySelector(".lang button:last-child").focus());
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  const bm = (await page.locator("h1").innerText()).replace(/\s+/g, " ");
  const lang = await page.evaluate(() => document.documentElement.lang);
  r.ok(/Pendedahan Rendah/.test(bm) && lang === "ms", `BM by keyboard: "${bm}", lang="${lang}"`);

  r.ok(noRing.length === 0, `every Tab stop shows a focus ring (${rings} stops) ${noRing.join(", ")}`);
  r.ok(errors.length === 0, `no script errors on the pages ${errors.join(" | ")}`);
  await page.context().close();
}

(async () => {
  const { base, close } = await site();
  const widths = (process.argv[3] || "1280,375,320").split(",").map(Number);
  const browser = await launch();
  try {
    r.info(`site: ${base}`);
    for (const w of widths) await run(browser, base, w);
    r.finish();
  } catch (e) {
    r.abort(e);
  } finally {
    await browser.close();
    close();
  }
})();
