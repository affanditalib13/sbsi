// Shared helpers for the smoke scripts (ticket 13). See README.md.
//
// Each script takes the site to test as its first argument:
//   node done-means.js https://sbsi-nine.vercel.app
// With no argument, it serves the static export in ../../out (run `npm run build` at the repo
// root first) on a local port, so the checks can run before anything is pushed.
//
// A Vercel preview is behind Vercel's login. Set SHARE to the preview's share link (the URL with
// ?_vercel_share=...): every browser context opens it first, which sets Vercel's access cookie.

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain", ".woff2": "font/woff2", ".ico": "image/x-icon", ".svg": "image/svg+xml" };

/** The three demo officers' names, as on the demo sign-in buttons (src/config/access.ts). */
export const NAMES = { pbt: "Puan Aisyah", ke: "Encik Hafiz", lead: "Puan Liyana" };

/** Serves ../../out like Vercel does: /screen -> screen.html, anything unknown -> 404.html. */
function serveOut() {
  if (!fs.existsSync(path.join(OUT, "index.html"))) {
    throw new Error(`No static export in ${OUT}. Run "npm run build" at the repo root, or pass a site address.`);
  }
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p;
      try {
        p = decodeURIComponent(req.url.split("?")[0]);
      } catch {
        res.writeHead(400);
        return res.end();
      }
      for (const c of [p, `${p}.html`, path.join(p, "index.html")]) {
        const f = path.join(OUT, c);
        const inside = f === OUT || f.startsWith(OUT + path.sep); // never a file outside out/
        if (inside && fs.existsSync(f) && fs.statSync(f).isFile()) {
          res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
          return fs.createReadStream(f).pipe(res);
        }
      }
      res.writeHead(404, { "content-type": "text/html" });
      fs.createReadStream(path.join(OUT, "404.html")).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

/** The site to test: argv[2], or a local server for ../../out. Call close() when done. */
export async function site() {
  const arg = process.argv[2];
  if (arg) return { base: arg.replace(/\/+$/, ""), close: () => {} };
  const server = await serveOut();
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** Launches Chromium. With SHARE set, each new context opens the share link first. */
export async function launch() {
  const browser = await chromium.launch();
  const share = process.env.SHARE;
  if (share) {
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (options) => {
      const ctx = await newContext(options);
      const p = await ctx.newPage();
      await p.goto(share);
      await p.close();
      return ctx;
    };
    browser.newPage = async (options) => (await browser.newContext(options)).newPage();
  }
  return browser;
}

/** Opens `url` signed out, which shows the demo sign-in, and signs in as `role`. */
export async function signIn(page, base, url, role) {
  await page.goto(base + url);
  await page.waitForURL((u) => u.pathname === "/login");
  await page.getByRole("button", { name: new RegExp(NAMES[role]) }).click();
  await page.waitForURL((u) => u.pathname !== "/login");
  await page.locator("h1").first().waitFor();
  await page.waitForTimeout(200); // let focus and the page's first effects settle
}

/**
 * Answers the 15 questions on /screen. `letters` is 15 of y, n or u (Not sure), in question
 * order. `b1` (KE mode only) answers B1 when given.
 */
export async function answer(page, letters, b1) {
  await page.evaluate((letters) => {
    const value = { y: "yes", n: "no", u: "notSure" };
    const names = [...new Set([...document.querySelectorAll("input[type=radio]")].map((r) => r.name).filter((n) => n.startsWith("q-")))];
    names.forEach((n, i) => document.querySelector(`input[name="${n}"][value="${value[letters[i]]}"]`).click());
  }, letters);
  // The radio itself is visually hidden under its label, so it is checked with force.
  if (b1 !== undefined) await page.locator(`input[name="b1"][value="${b1 ? "yes" : "no"}"]`).check({ force: true });
}

/** Presses "See result" (EN or BM) and waits for the result page. */
export async function seeResult(page) {
  await page.getByRole("button", { name: /^(See result|Lihat keputusan)$/ }).click();
  await page.waitForURL((u) => u.pathname === "/result");
  await page.locator("h1").first().waitFor();
  await page.waitForTimeout(200); // the heading takes focus in an effect
}

/** The page's h1, on one line. */
export async function h1(page) {
  return (await page.locator("h1").innerText()).replace(/\s+/g, " ").trim();
}

/** Collects PASS/FAIL lines and prints them at the end; the exit code is 1 if anything failed. */
export function report(title) {
  const lines = [`# ${title}`];
  let failed = 0;
  return {
    ok(cond, msg) {
      lines.push(`${cond ? "PASS" : "FAIL"} ${msg}`);
      if (!cond) failed++;
    },
    info(msg) {
      lines.push(`INFO ${msg}`);
    },
    heading(msg) {
      lines.push(`\n== ${msg}`);
    },
    finish() {
      console.log(lines.join("\n"));
      console.log(failed ? `\n${failed} FAILED\n` : "\nALL PASS\n");
      process.exitCode = failed ? 1 : 0;
    },
    abort(err) {
      lines.push(`FAIL stopped: ${String(err && err.stack ? err.stack : err).split("\n").slice(0, 4).join(" ")}`);
      failed++;
      this.finish();
    },
  };
}
