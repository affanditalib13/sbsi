// The 11 "Done means" checks (docs/BRIEF.md Part A) and smoke test C7.3 and C7.4, on a phone
// (Chrome emulating a Pixel 7) and a laptop (1280 x 800). Ticket 13; results in docs/SMOKE_TEST.md.
//
//   node done-means.js [site] [phone|laptop]
//
// C7.4 ("nothing sent anywhere"): every request is watched. A request to another address, or one
// that sends data (POST, or any body), fails. Next.js prefetches of this site's own page files
// (GET or HEAD, no data) are listed as INFO. So is Vercel's toolbar (vercel.live), which Vercel
// adds to preview links only.

import { devices } from "playwright";
import { NAMES, site, launch, signIn, answer, seeResult, h1, report } from "./lib.js";

const r = report("Done means and smoke test C7");

// A small pilot file for check 10: three applications, so the dashboard says "of 3".
const CSV = [
  "ref,project,pbt,answers,minutes,officer_route",
  "T-01,Test hall,MPX,nnnnnnnnnnnnnnn,10,low",
  "T-02,Test road,MPX,yyynnnnnnnnnnnn,20,higher",
  "T-03,Test market,MPY,uunnnnnnnnnnnnn,30,higher",
].join("\n");

/**
 * True for a request that sends nothing anywhere: a GET or HEAD to this same site, with no body,
 * and no query except the app's own address keys: "next" (sign-in), "mode" (?mode=pbt) and
 * Next.js's "_rsc". Anything else counts as data sent.
 */
const ADDRESS_KEYS = ["_rsc", "next", "mode"];
function sendsNothing(req, base) {
  const url = new URL(req.url());
  const query = [...url.searchParams.keys()].filter((k) => !ADDRESS_KEYS.includes(k));
  return url.origin === new URL(base).origin && ["GET", "HEAD"].includes(req.method()) && req.postData() == null && query.length === 0;
}

const ratings = (page) => page.locator(".dims .dim .tag").allInnerTexts();

async function run(browser, base, label, options) {
  r.heading(label);
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // A full page load signs out (the demo role lives in page memory), so each check starts
  // from the sign-in.

  // 1. KE mode, all No: total 0, every dimension Low, Low exposure.
  await signIn(page, base, "/screen", "ke");
  await answer(page, "nnnnnnnnnnnnnnn", false);
  await seeResult(page);
  let h = await h1(page);
  let rt = await ratings(page);
  r.ok(/Low exposure/.test(h) && /Total 0 out of 15/.test(h) && rt.length === 5 && rt.every((x) => x === "Low"), `1. all No: "${h}", ratings ${rt.join("/")}`);

  // 2. E1, E2, E3 Yes, the rest No: total 3, Energy High, Higher exposure.
  await signIn(page, base, "/screen", "ke");
  await answer(page, "yyynnnnnnnnnnnn", false);
  await seeResult(page);
  h = await h1(page);
  rt = await ratings(page);
  const firstDim = (await page.locator(".dims .dim").first().innerText()).replace(/\s+/g, " ");
  r.ok(/Higher exposure/.test(h) && /Total 3 out of 15/.test(h) && /Energy/.test(firstDim) && rt[0] === "High", `2. E1-E3 Yes: "${h}", first dimension "${firstDim}"`);

  // 3. Two Not sure: both in the follow-up list.
  await signIn(page, base, "/screen", "ke");
  await answer(page, "nnnnunnnnnnnunn", false);
  await seeResult(page);
  const followUp = await page.locator("text=/Ask the PBT/").count();
  r.ok(followUp === 2, `3. two Not sure: ${followUp} follow-up items`);

  // 4. Copy link, open it in another browser (a new context: nothing in its memory): same result.
  // The link is read from the clipboard, never from the address bar, so the check fails if
  // "Copy link" copies nothing.
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(base).origin });
  await page.getByRole("button", { name: /Copy link/ }).click();
  await page.getByText("Link copied.").first().waitFor();
  const link = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
  if (!link.startsWith(`${base}/result#`)) throw new Error(`4. "Copy link" put "${link.slice(0, 80)}" on the clipboard, not a result link`);
  const shownHere = await h1(page);
  const other = await browser.newContext(options);
  const p2 = await other.newPage();
  await p2.goto(link);
  await p2.waitForURL((u) => u.pathname === "/login");
  await p2.getByRole("button", { name: new RegExp(NAMES.ke) }).click();
  await p2.waitForURL((u) => u.pathname === "/result");
  await p2.waitForTimeout(300);
  const shownThere = await h1(p2);
  r.ok(shownThere === shownHere, `4. copied link in another browser: "${shownThere}"`);
  await other.close();

  // 5. ?mode=pbt: no B1, and the same score and route as check 2.
  await signIn(page, base, "/screen?mode=pbt", "ke");
  const b1Inputs = await page.locator('input[name="b1"]').count();
  await answer(page, "yyynnnnnnnnnnnn");
  await seeResult(page);
  h = await h1(page);
  r.ok(b1Inputs === 0 && /Higher exposure/.test(h) && /Total 3 out of 15/.test(h), `5. PBT mode: ${b1Inputs} B1 inputs, "${h}"`);

  // 6. Break the link by hand: the error message, not a result.
  const broken = `${base}/result${new URL(page.url()).hash.slice(0, -3)}zz!`;
  // (a) edited in place, as in the address bar: same page, no reload.
  await page.goto(broken);
  await page.waitForTimeout(400);
  h = await h1(page);
  r.ok(/incomplete or broken/.test(h) && (await page.locator(".dims").count()) === 0, `6a. link edited in place: "${h}"`);
  // (b) the broken link opened fresh: the demo sign-in first, then the message.
  await page.goto(base + "/");
  await page.goto(broken);
  await page.waitForURL((u) => u.pathname === "/login");
  await page.getByRole("button", { name: new RegExp(NAMES.ke) }).click();
  await page.waitForURL((u) => u.pathname === "/result");
  await page.waitForTimeout(300);
  h = await h1(page);
  r.ok(/incomplete or broken/.test(h) && (await page.locator(".dims").count()) === 0, `6b. broken link opened fresh: "${h}"`);

  // 7. Signed out, any page: the demo sign-in first, labelled as a demo, then that page.
  for (const path of ["/", "/screen", "/pilot", "/burden"]) {
    await page.goto(base + path);
    await page.waitForURL((u) => u.pathname === "/login");
    const saysDemo = /demo/i.test(await page.locator(".demo-pill").innerText());
    await page.getByRole("button", { name: new RegExp(NAMES.lead) }).click();
    await page.waitForURL((u) => u.pathname !== "/login");
    const landed = new URL(page.url()).pathname;
    r.ok(saysDemo && landed === path, `7. ${path}: demo sign-in shown, then ${landed}`);
  }

  // 8. PBT officer: PBT self-check only; a KE-mode result, the dashboard and the worksheet are
  // refused. Typed by hand, each reloads and shows the sign-in first.
  await signIn(page, base, "/screen", "pbt");
  r.ok(/mode=pbt/.test(page.url()) && (await page.locator('input[name="b1"]').count()) === 0, `8a. PBT officer on /screen: moved to ${new URL(page.url()).search}, no B1`);
  for (const path of ["/pilot", "/burden", "/result#v=1&m=ke&a=nnnnnnnnnnnnnnn&b=0"]) {
    await signIn(page, base, path, "pbt");
    h = await h1(page);
    r.ok(h === "Your role cannot open this screen", `8b. PBT officer typing ${path.split("#")[0]}: "${h}"`);
  }

  // 9. BM: every label changes; the answers and the result stay.
  await signIn(page, base, "/screen", "ke");
  await answer(page, "yyynnnnnnnnnnnn", false);
  await page.locator(".lang button", { hasText: "BM" }).click();
  await page.waitForTimeout(200);
  const kept = await page.evaluate(() => document.querySelectorAll("input[type=radio]:checked").length);
  const formH1 = await h1(page);
  await seeResult(page);
  const bmH1 = await h1(page);
  await page.locator(".lang button", { hasText: "EN" }).click();
  await page.waitForTimeout(200);
  const enH1 = await h1(page);
  r.ok(kept === 16 && formH1 === "Soalan saringan" && /Pendedahan Lebih Tinggi/.test(bmH1) && /Jumlah 3 daripada 15/.test(bmH1) && /Higher exposure/.test(enH1), `9. BM: form "${formH1}", ${kept} answers kept, result "${bmH1}", back in EN "${enH1}"`);
  // A rough look for English left on BM pages. "Net burden worksheet" stays English by agreement.
  const leftovers = {};
  for (const path of ["/", "/screen", "/pilot", "/burden"]) {
    await signIn(page, base, path, "lead");
    await page.locator(".lang button", { hasText: "BM" }).click();
    await page.waitForTimeout(200);
    const text = await page.locator("body").innerText();
    const hits = text.match(/\b(the|and|Yes|Not sure|Sign out|Answer|Question|Result|Load|Reset|Copy|Print|Total|cases|hours?)\b/g) || [];
    leftovers[path] = [...new Set(hits)];
  }
  r.info(`9. common English words seen on BM pages: ${JSON.stringify(leftovers)}`);

  // 10. The pilot lead loads a CSV: the figures update, and nothing leaves the browser. The app may
  // fetch its own code or prefetch a page at the same moment: same rule as C7.4.
  await signIn(page, base, "/pilot", "lead");
  const before = await page.locator("main").innerText();
  const during = [];
  const prefetched = [];
  const onRequest = (req) => (sendsNothing(req, base) ? prefetched : during).push(`${req.method()} ${req.url()}`);
  page.on("request", onRequest);
  await page.locator('input[type="file"]').setInputFiles({ name: "pilot.csv", mimeType: "text/csv", buffer: Buffer.from(CSV) });
  // Wait until the figures show the file, then watch one more second for anything sent late.
  await page.getByText(/of 3 applications/).first().waitFor();
  await page.waitForTimeout(1000);
  page.off("request", onRequest);
  const after = await page.locator("main").innerText();
  r.ok(after !== before && /of 3 applications/.test(after) && during.length === 0, `10. CSV loaded: figures changed ${after !== before}, "of 3 applications" ${/of 3 applications/.test(after)}, data sent or requests to other sites ${during.length} ${during.join(" ")}`);
  if (prefetched.length) r.info(`10. same-site files fetched while loading (app code or page prefetch, no data): ${prefetched.join(" ")}`);

  // 11. Worksheet: change a figure and the hours and net burden update; "Fill from pilot
  // dashboard" uses the CSV loaded above and says so.
  await page.getByRole("link", { name: /worksheet/i }).first().click();
  await page.waitForURL((u) => u.pathname === "/burden");
  await page.waitForTimeout(300);
  const sum0 = await page.locator(".sum").innerText();
  const figure = page.locator('.ws input[type="number"], .ws input[inputmode]').first();
  await figure.fill("999");
  await figure.blur();
  await page.waitForTimeout(200);
  const sum1 = await page.locator(".sum").innerText();
  await page.getByRole("button", { name: "Fill from pilot dashboard" }).click();
  await page.waitForTimeout(300);
  const saysSource = /3 applications from the file loaded on the dashboard/.test(await page.locator("main").innerText());
  r.ok(sum0 !== sum1 && saysSource, `11. worksheet: "${sum0}" -> "${sum1}", fill names the loaded file ${saysSource}`);

  // C7.3: a made-up address shows a friendly "not found" page.
  await page.goto(`${base}/made-up-${Date.now()}`);
  h = await h1(page);
  r.ok(h === "Page not found", `C7.3 made-up address: "${h}"`);

  r.ok(errors.length === 0, `no script errors on the pages ${errors.join(" | ")}`);
  await ctx.close();
}

(async () => {
  const { base, close } = await site();
  const only = process.argv[3];
  const browser = await launch();

  // C7.4, over the whole run: watch every request in every context.
  const outside = [];
  const prefetch = new Set();
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const ctx = await newContext(options);
    ctx.on("request", (req) => {
      const url = req.url();
      if (!sendsNothing(req, base)) outside.push(`${req.method()} ${url.split("?")[0]}`);
      else if (req.method() === "HEAD" || /\.txt(\?|$)|_rsc=/.test(url)) prefetch.add(`${req.method()} ${new URL(url).pathname}`);
    });
    return ctx;
  };

  try {
    r.info(`site: ${base}`);
    if (only !== "laptop") await run(browser, base, "phone (Chrome emulating a Pixel 7)", { ...devices["Pixel 7"] });
    if (only !== "phone") await run(browser, base, "laptop (1280 x 800)", { viewport: { width: 1280, height: 800 } });
    r.heading("C7.4 network");
    const toolbar = outside.filter((x) => x.startsWith("GET https://vercel.live/"));
    const real = outside.filter((x) => !toolbar.includes(x));
    r.info(`Next.js prefetches of this site's own pages (same site, no data): ${[...prefetch].slice(0, 10).join(", ")}${prefetch.size > 10 ? ", ..." : ""}`);
    if (toolbar.length) r.info(`Vercel preview toolbar (preview links only, not the app): ${[...new Set(toolbar)].join(", ")}`);
    r.ok(real.length === 0, `C7.4 nothing sent to another address, and no data sent (${real.length}) ${[...new Set(real)].slice(0, 5).join(" ")}`);
    r.finish();
  } catch (e) {
    r.abort(e);
  } finally {
    await browser.close();
    close();
  }
})();
