# SBSI: Sustainability Budget Screening Instrument

A small tool that screens local authority (PBT) development projects for sustainability exposure early, so the Ministry of Economy (KE) spends appraisal effort where it matters. Capstone project, CPS-SC 2026.

## What is here

- `src/app/`: the Next.js app. It has the page frame (header with the EN / BM switch), the start page and the not-found and error pages; the other screens come ticket by ticket (`docs/TICKETS.md`).
- `public/mockups/`: the clickable mockup (EN / BM, demo sign-in with three roles), served at `/mockups`. The sign-in is a mockup: nothing is sent or checked.
- `docs/BRIEF.md`: the one-page brief and build reference.
- `docs/ARCHITECTURE.md`: how the parts fit together.
- `docs/TICKETS.md`: the 14 build tickets, linked to their GitHub issues.
- `docs/SBSI_MVP_Brief_v3.md`: background, personas and the manual net burden worksheet.
- `AGENTS.md`: house rules for coding agents (`CLAUDE.md` points to it).

## Run locally

Needs Node.js 22 or newer.

```
npm install
npm run dev      # http://localhost:3000 (mockup at /mockups/index.html)
npm run lint
npm run test
npm run build    # static files in out/
```

## Deploy

Next.js static export: `npm run build` writes plain HTML, JS and CSS to `out/`, and nothing runs on a server. Vercel builds every pull request into a preview link, and every merge to `main` deploys to production. Build settings live in `vercel.json`.
