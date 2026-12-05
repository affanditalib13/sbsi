# LOW_MAX calibration (ticket 14)

Prints how the pilot applications would route at every `LOW_MAX` from 0 to 10, next to the KE officer's own route. Ticket 14 uses it to choose `LOW_MAX` (`docs/BRIEF.md` C9, `docs/ARCHITECTURE.md` D5).

## Run

From the repo root, after `npm ci`:

```bash
npm run calibrate -- path/to/pilot.csv
```

Needs Node 22.18 or later: Node loads the app's own TypeScript (`src/lib/screen.ts`, `pilot.ts`, `calibrate.ts`) with no extra library. `hooks.mjs` only tells Node where those files are.

The CSV is the pilot dashboard's format: `ref,project,pbt,answers,minutes,officer_route`, one application per line, with the same rules as the dashboard. Lines that break them are skipped and their line numbers listed. To try it, copy the sample rows from the paste box on `/pilot`.

## What it prints

Two tables: answers as scored (Not sure counts as Yes, as in `screen()`), and with every Not sure read as No. Each line gives:

| Column | Meaning |
|---|---|
| Low | Applications routed Low exposure |
| Match officer | Same route as the officer |
| False Low | Tool Low, officer Higher: the costlier mistake |
| False Higher | Tool Higher, officer Low |

Lines with the best match are marked ◀. It also gives the lowest of them, and how many applications differ from the officer at every `LOW_MAX` (for example, an officer-Low application with a dimension at 3, which is always Higher). Every `LOW_MAX` from 10 to 15 routes the same way, since a total above 10 always has a High dimension.

## Privacy

The file is read on this computer. Nothing is written or sent. The output holds counts only, never a ref, project name or answer, so the tables can go in a pull request. **Never commit the pilot CSV**: this repo is public.

## Choosing the value

The plan agreed for ticket 14: take the best-match lines, prefer the lowest (a false Low costs more), and give the reason in the pull request with both tables. With 10 to 15 applications one or two can change the answer, so the value stays provisional until KE signs it off (`docs/BRIEF.md` C11).
