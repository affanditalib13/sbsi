# TICKETS: SBSI build

The 14 tickets agreed on 3 December 2026, in build order. Each one is a GitHub issue with its acceptance checks, what is out of scope, the document section it delivers and what it depends on. The plan behind them is in `BRIEF.md` Part C3 and `ARCHITECTURE.md`.

Issue numbers run two ahead of ticket numbers (ticket 1 is issue #3). Update the Status column when a ticket's pull request is merged.

| Ticket | Issue | What it delivers | Depends on | Target | Status |
|---|---|---|---|---|---|
| 1 | [#3](https://github.com/affanditalib13/sbsi/issues/3) | Update BRIEF and ARCHITECTURE to match the agreed plan | None | 3 Dec | Done (PR #2, #18). Review fixes in PR #19 |
| 2 | [#4](https://github.com/affanditalib13/sbsi/issues/4) | Scaffold Next.js and deploy a first page to Vercel | #3 | early Dec | Done (PR #17) |
| 3 | [#5](https://github.com/affanditalib13/sbsi/issues/5) | Put the 15 questions, B1 and the shared labels in config (EN and BM) | #4 | early Dec | Done (PR #21) |
| 4 | [#6](https://github.com/affanditalib13/sbsi/issues/6) | Build the scoring rules, screen(), with tests | #5 | early Dec | Done (PR #22) |
| 5 | [#7](https://github.com/affanditalib13/sbsi/issues/7) | Build the share link, encode and decode, with tests | #5 | early Dec | Done (PR #23) |
| 6 | [#8](https://github.com/affanditalib13/sbsi/issues/8) | Build the page frame, start page and error pages | #5 | by 16 Dec | Done (PR #24) |
| 7 | [#9](https://github.com/affanditalib13/sbsi/issues/9) | Add the demo sign-in and the three roles | #8 | by 16 Dec | Done (PR #26) |
| 8 | [#10](https://github.com/affanditalib13/sbsi/issues/10) | Build the screening form in KE mode | #6, #7, #9 | by 16 Dec | Done (PR #31) |
| 9 | [#11](https://github.com/affanditalib13/sbsi/issues/11) | Build the result page with copy link and print | #10 | by 16 Dec | Done (PR #32) |
| 10 | [#12](https://github.com/affanditalib13/sbsi/issues/12) | Add PBT mode, the shared-result view and the broken-link message | #11 | by 16 Dec | Done (PR #35) |
| 11 | [#13](https://github.com/affanditalib13/sbsi/issues/13) | Build the pilot dashboard | #6, #9 | late Dec | Done (PR #38) |
| 12 | [#14](https://github.com/affanditalib13/sbsi/issues/14) | Build the net burden worksheet | #13 | late Dec | Done (PR #39) |
| 13 | [#15](https://github.com/affanditalib13/sbsi/issues/15) | Check phone layout and accessibility, then run the smoke test | #12, #14 | late Dec | Done (PR #41, #42, #43). Real phone, VoiceOver, C7.4 reading and two draft BM labels not done: `SMOKE_TEST.md` section 6 |
| 14 | [#16](https://github.com/affanditalib13/sbsi/issues/16) | Set LOW_MAX from the pilot data and apply the wording test | #13; pilot data and wording test from Affandi | by 31 Dec | Open. Prep done (PR #44): the calibration table, `npm run calibrate` (`scripts/calibrate/README.md`). Waiting for the pilot CSV and the wording test result |

**Go / no-go** on Next.js vs Microsoft Forms: decided 7 December 2026, keep Next.js. Tickets 1 to 13 are live, so the Microsoft Forms fallback is not needed (`BRIEF.md` C10).

**Fallback:** if time runs short, tickets 11 and 12 use the mockup's working dashboard and worksheet at `/mockups` for the defence.

**After the defence (not ticketed):** real sign-in with a work-email code or KE's own sign-in (`ARCHITECTURE.md` section 12, D7).

## How each ticket is built
One branch and one pull request per ticket, with a Vercel preview link. A different model reviews the diff. When checks pass and the review is clean, the agent merges and tells Affandi, who runs the smoke test on production (`BRIEF.md` C4, C5).
