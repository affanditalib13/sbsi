# Smoke checks (ticket 13)

Three scripts that check the site in a real browser (Chromium, driven by Playwright). They are the checks recorded in `docs/SMOKE_TEST.md`.

| Script | What it checks |
|---|---|
| `done-means.js` | The 11 "Done means" checks (`docs/BRIEF.md` Part A) and smoke test C7.3 and C7.4, on a phone (Chrome emulating a Pixel 7) and a laptop |
| `keyboard.js` | A keyboard-only run: skip link, sign-in, the whole form, "Clear answers" with Escape, the result page, Copy link, EN/BM. Every Tab stop must show a focus ring |
| `a11y.js` | axe (WCAG 2.2 AA) and phone layout on 12 screens, at 320, 375, 768 and 1280 px, in EN and BM, light and dark (192 combinations) |

They live in their own folder, with their own `package.json`, so the app's `npm ci` and the Vercel build never install them.

## Set up (once)

```bash
cd scripts/smoke
npm install
npm run browser
```

`npm run browser` downloads the Chromium that Playwright drives. Skip it if Playwright's Chromium is already on the machine.

## Run

On production:

```bash
npm run all -- https://sbsi-nine.vercel.app
```

On your own build, before pushing (no address = serve `out/` locally):

```bash
npm run build --prefix ../..
npm run all
```

One check only: `npm run done -- <site>`, `npm run keyboard -- <site>` or `npm run a11y -- <site>`.

On a Vercel preview, which is behind Vercel's login: get a share link for the preview (Vercel dashboard, Share; or ask Claude to make one). Pass it in `SHARE`:

```bash
SHARE="https://<preview>.vercel.app/?_vercel_share=..." npm run all -- https://<preview>.vercel.app
```

Smaller runs: `node done-means.js <site> phone` (or `laptop`), `node keyboard.js <site> 375`, and `WIDTHS=375 LANGS=en SCHEMES=light ONLY=result node a11y.js <site>`.

## Reading the output

Each line is `PASS`, `FAIL` or `INFO`. Each script ends with `ALL PASS` or `n FAILED`, and exits with code 1 if anything failed. `npm run all` runs all three and names the ones that failed.

The C7.4 network check fails on any request to another address, or any request that sends data (`POST`, or a body). Two kinds of request are listed as `INFO` instead:
- Next.js fetches this site's own page files when a link comes into view (prefetching). These are same-site `GET` or `HEAD` requests with no data.
- On preview links only, Vercel adds its toolbar (`vercel.live`). It is not part of the app.

## When the app changes

The scripts find things by their text and roles: the demo officers' names, "See result", "Copy link", "Fill from pilot dashboard", and the headings. If a label in `src/config/text.ts` changes, a script may need the same change.
