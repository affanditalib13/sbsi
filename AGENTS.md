# House rules for SBSI

Start every session by reading `docs/BRIEF.md` and this file. `docs/ARCHITECTURE.md` says how the parts fit; `docs/TICKETS.md` lists the build order.

- Discuss the approach and wait for my OK before writing code.
- Read BRIEF.md first. Anything listed as Out stays out.
- No backend, database, API routes, analytics or tracking. Everything runs in the browser.
- Sign-in is a labelled demo. Never present it as security.
- Question text (EN and BM) and LOW_MAX live only in src/config/criteria.ts. Other text lives in src/config/text.ts. Scoring lives only in src/lib/screen.ts.
- screen() stays pure, and every change to it comes with a Vitest test.
- Don't add a new library without asking.
- Before any delete, overwrite or bulk edit, tell me what changes, what could be lost and how to undo it.
- Explain each change in plain English before committing. You may merge a pull request to main yourself once lint and tests pass, the Vercel preview builds, and a different model's review is clean (every finding fixed or answered). Then tell me what went live. Never merge with a failing check, and never push or force-push straight to main.

## Commands

- `npm run dev`: local site at http://localhost:3000
- `npm run lint`: ESLint
- `npm run test`: Vitest, once
- `npm run build`: static export into `out/` (this is what Vercel runs)
- `scripts/smoke/`: the ticket 13 checks (Done means, keyboard, accessibility) in a browser, with their own `package.json`. In that folder, `npm install`, then `npm run all -- <site>` (README.md there). Run them on the preview before merging a change to a page (a preview needs `SHARE`, see that README).
- `npm run calibrate -- <pilot.csv>`: the ticket 14 `LOW_MAX` calibration table for a pilot CSV, on this computer, counts only (`scripts/calibrate/README.md`). Needs Node 22.18 or later.

Run lint and test before each push.

## Where things go

- `src/app/`: pages (client components once they hold state)
- `src/config/`, `src/lib/`, `src/test/`: see ARCHITECTURE.md section 4 and 11
- `public/mockups/`: the clickable mockup, served at `/mockups` on Vercel (a rewrite in `vercel.json`) and at `/mockups/index.html` everywhere, including `npm run dev`. Leave it as it is.
- `next.config.ts` keeps `output: "export"` (decision D1). Do not remove it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
