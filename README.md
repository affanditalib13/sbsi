# SBSI: Sustainability Budget Screening Instrument

Clickable screen mockups for SBSI, a small tool that screens local authority (PBT) development projects for sustainability exposure early, so the Ministry of Economy (KE) spends appraisal effort where it matters. Capstone project, CPS-SC 2026.

## What is here

- `index.html`: the mockups, a single static page with an EN / BM language toggle. It opens on a demo sign-in screen with three roles (PBT officer, KE officer, pilot lead). The sign-in is a mockup: nothing is sent or checked. This is the page Vercel serves.
- `mockups/`: every mockup file, also served at `/mockups/<file>.html`.
- `docs/BRIEF.md`: the one-page brief and build reference.
- `docs/ARCHITECTURE.md`: how the parts fit together.
- `docs/TICKETS.md`: the 14 build tickets, linked to their GitHub issues.
- `docs/SBSI_MVP_Brief_v3.md`: background, personas and the manual net burden worksheet.

## Deploy

The site is static, with no build step. Vercel serves `index.html` from the repository root, and every push to `main` deploys to production.

## Run locally

Open `index.html` in a browser.
