# BRIEF: SBSI (Sustainability Budget Screening Instrument)

A small web tool that screens local authority (PBT) development projects for sustainability exposure early, so the Ministry of Economy (KE) spends appraisal effort where it matters.

**Key dates:** working prototype by **31 December 2026** · go / no-go on Next.js vs Microsoft Forms: **decided 7 December 2026, keep Next.js** (C10) · capstone defence **7 January 2027**.

**Plan agreed 3 December 2026:** the prototype has six screens (start, screening form, result, shared result, pilot dashboard, net burden worksheet) plus a demo sign-in, in English and Bahasa Malaysia. It is built in the 14 tickets in Part C3 (status in `TICKETS.md`). Where this brief and `SBSI_MVP_Brief_v3.md` differ, this brief wins.

Part A is the one-page brief, in the shape the *Build With Me* book uses. Part B is the build reference the coding agent needs (questions, scoring, types, tests). `ARCHITECTURE.md` says how the parts fit together. Part C is how we build. Background, personas and the manual net burden worksheet stay in `SBSI_MVP_Brief_v3.md`.

**Screens and their addresses:** demo sign-in `/login` · start `/` · screening form `/screen` (`/screen?mode=pbt` for PBT self-check) · result `/result`, which is also the shared-result view · pilot dashboard `/pilot` · net burden worksheet `/burden`. Plus a "page not found" page and a "Something went wrong" page. `ARCHITECTURE.md` section 3 has the detail.

---

# Part A. The brief (one page)

## Purpose
**For:** Encik Hafiz, a KE appraisal officer (illustrative persona) who reviews PBT funding proposals for the Malaysia Plan. Secondary: Puan Aisyah, a PBT project officer who wants to self-check before she submits.
**Problem today:** there are no explicit criteria for energy, water, waste and climate, so every proposal gets the same scrutiny, and PBT officers only learn what KE expects after they submit. Any fix must not add net administrative burden (Act 867, One-In-One-Out).
**Success looks like:** a KE officer screens a real (anonymised) proposal in **under 5 minutes**, and the route the tool gives matches the route they would have chosen.

## Scope
**In (version 1):**
- One form with 15 Yes / No / Not sure questions across 5 dimensions (energy, water, waste, climate, life-cycle cost).
- A score (0 to 15), five dimension ratings and a route: **Low exposure** or **Higher exposure**.
- A result page showing the reasons, and a follow-up list of Not sure answers.
- Two modes on one form: KE mode and PBT self-check mode. The burden flag (B1) appears in KE mode only.
- A share link that carries the answers in the URL, so a PBT officer can send the result to KE.
- A print-friendly result page.
- A start page that explains the tool and lets the officer choose KE mode or PBT self-check.
- **English and Bahasa Malaysia**, with a switch on every page. All text, both languages, lives in config.
- **Pilot dashboard** (pilot lead only): reads a CSV of pilot applications (loaded as a file or pasted in) in the browser, or shows 12 sample applications, and shows how many go Low exposure at the current `LOW_MAX`, how often the tool matches the KE officer's own route, the median time per screen, and where Not sure was answered. The file is read in the browser and never uploaded or stored.
- **Net burden worksheet** (pilot lead only): the Standard Cost Model worksheet from `SBSI_MVP_Brief_v3.md` section 10, as an editable table in the page. It works out hours added, hours saved and the net burden, and can fill in figures from the pilot dashboard. Nothing is saved: a refresh goes back to the sample figures, and the pilot lead prints or copies the result.
- **Sign-in and roles, as a demo** (decision D7 in `ARCHITECTURE.md`): a sign-in page with three demo officers and the three roles below, so the panel can see how KE and PBT access would be separated. Until the defence (7 January 2027) it is a labelled demo that checks nothing. Real sign-in with a code sent to the work email comes after 7 January 2027, as separate work that is not one of the 14 tickets.

**Out (not in version 1), with the reason:**
- Database of screens and saved records: nothing needs storing for a screening aid, and storing proposals raises data handling questions. With real sign-in (after the defence), the sign-in service stores who the officer is, never their answers. Revisit if KE wants a record of screens.
- Passwords, self-registration of KE roles, and an admin screen for managing users: the email code removes passwords, and the pilot lead keeps the allow list as a config file.
- PDF or CSV export: browser print is enough for the pilot. Revisit if officers ask for it in user testing.
- Saving the net burden worksheet or pilot data between visits: that would need storage. Print or copy the figures instead.
- Real sign-in (email codes, sessions, server-side role checks): after the defence, see `ARCHITECTURE.md` section 12. The prototype's sign-in is a demo.
- Admin screen for editing questions or `LOW_MAX`: they change rarely and a config edit is safer. Revisit after calibration settles.
- AI features, analytics or tracking of any kind: not needed, and they would send answers off the device.

## Functionality (user stories)
- As a KE officer, I can answer the 15 questions for a proposal, so that it gets a consistent route.
- As a KE officer, I can see the route, the dimension ratings and the questions that triggered them, so that I know where to focus appraisal.
- As a KE officer, I can see a list of the Not sure answers, so that I know what to ask the PBT for.
- As a KE officer, I can record whether the screen needed information KE does not already collect (B1) with a note, so that the net burden worksheet has an honest input.
- As a PBT officer, I can run the same screen in self-check mode, so that I know the likely route before I submit.
- As a PBT officer, I can copy a link to my result and send it to KE, so that KE sees what I screened without any database.
- As either officer, I can print the result, so that it can go in the file.
- As any officer, I can sign in as a demo officer (PBT, KE or pilot lead), so that the panel can see how access is separated. After the defence, real sign-in uses a code sent to the work email, so no new password is needed (D7).
- As a PBT officer, I only see the self-check, so that I cannot fill in B1 or see other PBTs' pilot data.
- As a KE officer, I can open a result shared by a PBT, so that I can review it before appraisal.
- As the pilot lead, I can open the pilot dashboard and the net burden worksheet, so that pilot figures stay with the people running the pilot.
- As the pilot lead, I can load the pilot applications as a CSV file and see how the tool's routes compare with the officers' own, so that I can calibrate `LOW_MAX`.
- As the pilot lead, I can fill in the net burden worksheet from the pilot figures, so that I can show the panel whether One-In-One-Out is met.
- As any officer, I can switch between English and Bahasa Malaysia, so that I can read the tool in the language I work in.

## Sign-in and roles

**In the prototype (until the defence) this is a demo.** The sign-in page offers three demo officers in one click, or an email step and a code step. The email step only checks that the address looks like a `.gov.my` address and picks the role from a demo allow list (PBT officer by default), and any 6-digit code works. The role lives in page memory, so a refresh or a typed address signs you out. The page says "Demo sign-in" on screen. The rules below describe real sign-in, planned for after 7 January 2027.

| Role | Who | Can open |
|---|---|---|
| PBT officer | Any officer with a `.gov.my` work email (default role) | Start, the form in PBT self-check mode only, and any PBT-mode result. Not a KE-mode result. |
| KE officer | Ministry of Economy appraisal officers on the allow list | All of the above, KE mode with B1, any result (including results shared by a PBT) |
| Pilot lead | The person running the pilot, on the allow list | Everything, including the pilot dashboard and the net burden worksheet |

- Sign-in: enter a work email, receive a 6-digit code (valid 10 minutes), enter it. No passwords.
- Only emails ending in `.gov.my` can sign in. The KE officer and pilot lead roles come from an allow list kept by the pilot lead.
- A signed-in session lasts one working day (8 hours) on that device, and "Sign out" ends it.
- Opening a link while signed out goes to sign-in first, then straight back to the link. The answers part of a shared link (after `#`) is never put in the sign-in address: it is held in page memory and put back after sign-in (`ARCHITECTURE.md` section 5).
- A PBT officer who opens the form in KE mode is moved to PBT self-check mode, with the mode banner showing. A PBT officer who opens a KE-mode result sees "Your role cannot open this screen".

## Data, money and people
**We store:** nothing. Answers live only in the page and in the share link. A pilot CSV loaded on the dashboard and figures typed in the worksheet stay in the page and are gone on refresh.
**Money:** none. No paid services or API keys. Hosting on Vercel (check the plan allows this use before the pilot).
**Personal data:** answers carry none by design. The B1 note travels in the URL, so the form must tell officers not to type names or personal details in it. With real sign-in, the sign-in service holds each officer's work email, name and role, and the allow list names KE officers. Tell officers this on the sign-in page, and check it against the PDPA and KE's own data rules before the pilot.

## Rules that must never break
- Yes always means exposure. Yes and Not sure score 1, No scores 0.
- The same answers, under the same `LOW_MAX`, always give the same score and route.
- A dimension rated High never appears on a Low exposure result.
- B1 is never scored, and never shown in PBT mode.
- A broken or incomplete link never shows a result. It shows a plain error and a "start again" button.
- In the prototype, nothing leaves the browser: no backend, no storage, no tracking. Real sign-in after the defence adds a sign-in service that sees only the officer's email and role, never answers.
- `LOW_MAX` and all question text live in config, never in logic.
- With real sign-in, every role check happens on the server. Hiding a tab or a button is never the only check. Until then, the demo sign-in must never be described or shown as security.
- Sign-in never sees answers, scores or the B1 note. They stay in the URL fragment.
- The demo sign-in (in the mockup and in the prototype) must say so on screen. It checks nothing.
- The pilot dashboard and worksheet send nothing anywhere. A loaded file is read in the browser only.

## Done means
On a phone and a laptop, on the live Vercel link:
1. In KE mode, answer all No: see total 0, all dimensions Low, **Low exposure**.
2. Answer E1, E2, E3 Yes and the rest No: see total 3, Energy High, **Higher exposure**.
3. Answer two questions Not sure: see them in the follow-up list.
4. Copy the link, open it in another browser: the same result appears.
5. Open with `?mode=pbt`: B1 is gone, and the score and route are the same.
6. Break the link by hand: see the error message, not a result.
7. Open any page while signed out: see the demo sign-in first, labelled as a demo, then land on that page.
8. Sign in as the demo PBT officer: the form opens in PBT self-check mode only (no B1), and a KE-mode result, the dashboard and the worksheet show "Your role cannot open this screen". Typing one of those addresses by hand reloads the page, so it shows the demo sign-in first. After signing in as the PBT officer, the same message appears.
9. Switch to Bahasa Malaysia on any page: every label, question and message changes, and the answers and result stay the same.
10. As the pilot lead, load a pilot CSV on the dashboard: the figures update, and nothing appears in the browser's network tab.
11. On the worksheet, change a figure: hours and net burden update, and "Fill from pilot dashboard" uses the figures the dashboard shows (the 12 samples, or the CSV loaded in this visit) and says which.

---

# Part B. Build reference

## The 15 questions (all go in config)

Each question and help text is held in English and Bahasa Malaysia. The BM text is in the mockup (`public/mockups/index.html`) and is copied into config as it stands. The one exception is the BM "missing" wording below, which the mockup does not have.

| Dimension | ID | Question | Help text: answer Yes if... |
|---|---|---|---|
| Energy | E1 | Will it use a lot of electricity or fuel when running? | It adds a facility or equipment with continuous power or fuel demand. |
| Energy | E2 | Does the proposal lack an energy-saving measure? | No efficiency measure is stated. |
| Energy | E3 | Does it lack a renewable energy option, even though one is feasible? | None is stated and the site could support one. |
| Water | W1 | Will it increase water use or need a new water source? | Operating demand rises or a new supply is needed. |
| Water | W2 | Will it change drainage or wastewater discharge? | It adds paved areas, new outlets or sewage load. |
| Water | W3 | Does the proposal lack a water-saving measure? | No saving or leak-control measure is stated. |
| Waste | WS1 | Will it generate a lot of waste? | Construction, demolition or operation produces significant waste. |
| Waste | WS2 | Does the proposal lack a waste-handling plan? | There is no plan for collection, disposal or recycling. |
| Waste | WS3 | Will it rely on a landfill that is nearly full? | The disposal site is near capacity. |
| Climate | C1 | Is the site prone to flood, landslide or coastal risk? | The site is in a known hazard area. |
| Climate | C2 | Does the design lack climate-resilience features? | None is stated (elevation, drainage capacity, heat-resistant materials). |
| Climate | C3 | Will it increase greenhouse gas emissions? | It involves land clearing, more vehicle trips or fossil-fuel use. |
| Life-cycle cost | L1 | Does the proposal lack an operating and maintenance cost estimate? | Only construction cost is given. |
| Life-cycle cost | L2 | Does it lack a funding source for those costs? | No source is named for recurring costs after handover. |
| Life-cycle cost | L3 | Does it lack an asset lifespan or renewal plan? | No lifespan or replacement plan is stated. |

**B1, the burden flag (KE mode only, not scored):** "Did this screen require information that KE does not already collect at intake?" (BM: "Adakah saringan ini memerlukan maklumat yang belum dikumpul oleh KE semasa penerimaan permohonan?") Yes / No, with a note if Yes.

**Wording may change.** Eight questions use "Does it lack..." (E2, E3, W3, WS2, C2, L1, L2, L3). If testing with a KE officer shows people answer them the wrong way round, they switch to "Is ... missing?" wording (listed in `SBSI_MVP_Brief_v3.md`, section 4). Keep both wordings in config so the switch is a one-line change with no change to scoring. The help text stays the same for both wordings.

The English "missing" wording comes from `SBSI_MVP_Brief_v3.md`. The mockup has no BM version, so the BM below is a **draft**. A Bahasa Malaysia reader chosen by Affandi (ideally a KE or PBT officer) confirms or corrects it before the wording test. Ticket 3 puts it in config marked as a draft. Until then it is only used if `WORDING` is switched to `"missing"`.

| ID | "Missing" wording (EN) | "Missing" wording (BM, draft) |
|---|---|---|
| E2 | Is an energy-saving measure missing from the proposal? | Adakah langkah penjimatan tenaga tidak disertakan dalam cadangan ini? |
| E3 | Is a feasible renewable energy option missing? | Adakah pilihan tenaga boleh baharu yang sesuai tidak disertakan? |
| W3 | Is a water-saving measure missing from the proposal? | Adakah langkah penjimatan air tidak disertakan dalam cadangan ini? |
| WS2 | Is a waste-handling plan missing? | Adakah pelan pengurusan sisa tidak disertakan? |
| C2 | Are climate-resilience features missing from the design? | Adakah ciri ketahanan iklim tidak disertakan dalam reka bentuk ini? |
| L1 | Is an operating and maintenance cost estimate missing? | Adakah anggaran kos operasi dan penyelenggaraan tidak disertakan? |
| L2 | Is a funding source for those costs missing? | Adakah sumber pembiayaan bagi kos tersebut tidak disertakan? |
| L3 | Is an asset lifespan or renewal plan missing? | Adakah jangka hayat aset atau pelan pembaharuan tidak disertakan? |

## Scoring and routing

1. **Dimension score** = count of Yes and Not sure answers in that dimension (0 to 3). 0 or 1 = **Low**, 2 = **Moderate**, 3 = **High**.
2. **Total** = sum of the five dimension scores (0 to 15).
3. **Route:** **Low exposure** if total ≤ `LOW_MAX` **and** no dimension is High. Otherwise **Higher exposure**.
4. `LOW_MAX = 4` is a **placeholder**, to be calibrated on 10 to 15 past anonymised applications.

E3, WS3 and C1 will often get Not sure, which adds points. Make Not sure answers easy to see on the result page.

## Modes and share link

- `/screen?mode=pbt` gives PBT self-check mode. Anything else gives KE mode. Show the mode clearly at the top.
- Link format: `/result#v=1&m=pbt&a=yynuynnnyuynnyn`. `a` is 15 letters in config order (`y` Yes, `n` No, `u` Not sure). KE mode adds `b=1` or `b=0` and `n=` (the URL-encoded note). `v` is the format version: a link with any other version is never decoded, and shows "This link was made with a different version of SBSI". The answers go after `#`, so they are never sent to Vercel or its logs. Full spec in `ARCHITECTURE.md`.
- A "Copy link" button on the result page.

## Stack

- **Next.js** (App Router, static export), **TypeScript strict**, **Vitest**, **GitHub**, **Vercel**. All client-side: no API routes, no database.
- The book's own stack is TanStack Start with a database. It lists Next.js as an equally fine choice. We keep Next.js because the v3 brief chose it, and AI agents have seen a lot of it. The prototype needs no database, real sign-in (after the defence, D7), Zod or Stripe, so those parts of the book do not apply.
- Plain, accessible form controls. No UI library needed.

## File layout and types

The full layout is in `ARCHITECTURE.md` section 11. The parts that matter most:

```
src/
  config/criteria.ts    # questions and help text (EN and BM), alt wording, dimensions, LOW_MAX
  config/text.ts        # every other label and message, EN and BM
  config/access.ts      # which role can open which page
  lib/screen.ts         # pure scoring function, no React, no browser APIs
  lib/share.ts          # encode/decode answers <-> URL
  lib/pilot.ts          # read pilot CSV, pilot figures (uses screen())
  lib/burden.ts         # net burden arithmetic
```

```ts
type Dimension = "energy" | "water" | "waste" | "climate" | "lifecycle";
type AnswerValue = "yes" | "no" | "notSure";
type Rating = "Low" | "Moderate" | "High";
type Mode = "ke" | "pbt";                 // pbt = self-check, B1 hidden

interface Answer { questionId: string; value: AnswerValue }
interface BurdenInput { flag: boolean; note?: string }

function screen(answers: Answer[], burden?: BurdenInput): {   // burden omitted in PBT mode
  total: number;                                              // 0 to 15
  perDimension: Record<Dimension, { score: number; rating: Rating }>;
  route: "Low exposure" | "Higher exposure";
  triggers: string[];                                         // IDs answered yes or notSure
  followUp: string[];                                         // IDs answered notSure
  burden?: BurdenInput;                                       // undefined in PBT mode
};
```

`screen()` is pure. The form shows no result until all 15 questions (and B1 in KE mode) are answered.

## Automated tests (Vitest)

Main paths and failure paths:
- All No: total 0, all Low, Low exposure. All Yes: total 15, all High, Higher exposure.
- Not sure scores 1 and appears in both `triggers` and `followUp`.
- Total = `LOW_MAX` with no High: Low exposure. `LOW_MAX + 1`: Higher exposure.
- One dimension at 3 with a low total: still Higher exposure.
- Rating boundaries: 1 Low, 2 Moderate, 3 High.
- Burden passes through in KE mode, undefined in PBT mode.
- `screen()` throws if the answers do not cover exactly the 15 question IDs.
- Share link: encode then decode returns the same answers, mode, B1 and note (including special characters). Every failure in `ARCHITECTURE.md` section 6 is rejected with its reason.
- Config: 15 unique IDs in order E1..L3, 3 per dimension, `LOW_MAX` between 0 and 15, and every question, alternative wording, help text, B1, dimension name and `text.ts` label has both EN and BM text.
- Access: each demo role opens exactly the pages in `ARCHITECTURE.md` section 12.
- Pilot CSV: good rows are read, bad rows are skipped and reported, figures match a hand count on the sample.
- Net burden: hours = time × cases × officers, net = added − saved, and the One-In-One-Out test passes at net ≤ 0.

---

# Part C. How we build

Taken from *Build With Me*, keeping only what fits a small, client-only tool. The book's own test for every rule: keep it if it guards against a real consequence (lost work, something wrong in front of KE, data leaking), drop it if it only makes up for a forgetful AI.

## C1. Plan before code
- Start every agent session with: "Read BRIEF.md and AGENTS.md."
- End every request with **"Let's discuss approach."** The agent proposes two or three options, then asks questions, then writes a numbered plan and waits for OK. Then "build step 1 only, then stop and show me".
- Use plan mode (Claude Code) or "Plan only. Do not edit files." for anything new.
- Before coding starts, ask a fresh chat to review this brief as a sceptic: what is vague, what is missing from Out, which story has no clear benefit.

## C2. House rules (draft AGENTS.md)
This goes in the repo root as `AGENTS.md`. If the agent is Claude Code, add a `CLAUDE.md` that just says "Read AGENTS.md".

```
# House rules for SBSI
- Discuss the approach and wait for my OK before writing code.
- Read BRIEF.md first. Anything listed as Out stays out.
- No backend, database, API routes, analytics or tracking. Everything runs in the browser.
- Sign-in is a labelled demo. Never present it as security.
- Question text (EN and BM) and LOW_MAX live only in src/config/criteria.ts. Other text lives in src/config/text.ts. Scoring lives only in src/lib/screen.ts.
- screen() stays pure, and every change to it comes with a Vitest test.
- Don't add a new library without asking.
- Before any delete, overwrite or bulk edit, tell me what changes, what could be lost and how to undo it.
- Explain each change in plain English before committing. You may merge a pull request to main yourself once lint and tests pass, the Vercel preview builds, and a different model's review is clean (every finding fixed or answered). Then tell me what went live. Never merge with a failing check, and never push or force-push straight to main.
```

## C3. Tickets, small and in order
Each ticket has one outcome, acceptance checks, what is out, and its risk. Each leaves the app working. Agreed order (3 December 2026), each one a GitHub issue:

1. Update `BRIEF.md` and `ARCHITECTURE.md` to match the plan (documents only).
2. Scaffold Next.js (strict TS, Vitest, lint, static export), `AGENTS.md` and `CLAUDE.md`, and deploy a "hello" page to Vercel with the mockup still at `/mockups`.
3. `types.ts`, `criteria.ts` and `text.ts`: all 15 questions and B1 in EN and BM, both wordings (the BM "missing" wording marked as a draft), `LOW_MAX`, dimension names, and the shared labels (answers, ratings, routes, modes, roles). Labels used by only one page come with the ticket that builds that page.
4. `screen()` with the full test list in Part B (Automated tests).
5. `share.ts` encode/decode with tests.
6. Page frame: header, EN/BM switch, start page, not-found page and "Something went wrong" page.
7. Demo sign-in and the three roles (`access.ts`), labelled as a demo.
8. The screening form in KE mode (all 15 questions plus B1, no result until complete).
9. The result page (route, ratings, triggers, follow-up list, B1), Copy link and print styles.
10. PBT mode, the shared-result view for KE, the broken-link message, and the "Continue in KE mode" decision.
11. Pilot dashboard (`pilot.ts` with tests, CSV read in the browser).
12. Net burden worksheet (`burden.ts` with tests, fill from the dashboard).
13. Accessibility and phone layout pass, then the full smoke test on the live link.
14. Set `LOW_MAX` from the pilot data and apply the wording test results (config only).

If time runs short, tickets 11 and 12 fall back to the mockup's working dashboard and worksheet at `/mockups` for the defence. The mockup is public, so "pilot lead only" is not enforced there. It holds sample data only.

Before building each ticket, a second chat reads it cold and lists gaps.

## C4. One branch, one review, one merge per ticket
- Each ticket is built on its own branch and opened as a pull request. Vercel posts a preview link.
- **A different model reviews the raw diff and the ticket**, never the builder reviewing itself. If you only have one plan, use a fresh chat on a different tier (for example Sonnet builds, Opus reviews). Review prompt: "Review this diff against this ticket. List problems by severity, with file, line and fix. Do not praise."
- The builder fixes each finding or explains why not. Repeat until clean.
- **Merging to main is the production button.** The agent may merge once lint and tests pass, the preview builds, the review is clean and it has checked the preview. It then tells Affandi what went live, and Affandi runs the smoke test on production (Instant Rollback if it fails).

## C5. Definition of done (every ticket)
- It does what the ticket says, and it was seen working on the preview link (by the agent before merging, by Affandi on production after).
- Tests cover the main path and at least one failure path, and `npm run lint` and `npm run test` pass.
- A broken input shows a helpful message, not a crash.
- A different model reviewed it, and every finding is fixed or answered.
- Committed in small commits, each with a clear subject ("Add follow-up list to result page") and a short why.

## C6. Commits and safety
- One commit, one idea, and every commit works. Read the file list before committing.
- No secrets are needed. Still add `.env*` to `.gitignore` before the first commit.
- Don't start the agent in Downloads, Desktop or Documents. Use a dedicated project folder.
- Commit and push often, so work never lives only on one laptop.

## C7. Smoke test (every preview, about 10 minutes)
1. The link opens over https on a phone and a laptop.
2. The "Done means" checks in Part A pass.
3. A made-up address shows a friendly "not found" page.
4. Nothing appears in the browser's network tab after the page loads (no data sent anywhere).

If production breaks, use Vercel's Instant Rollback first and debug second.

## C8. User acceptance testing, with real people watched
- One KE officer and one PBT officer each screen three sample projects while you watch, without help.
- Note where they hesitate, misread a "Does it lack..." question, or answer the wrong way round. That doubles as the wording test in Part B.
- Time each screen. This gives the median completion time for the 5-minute target and the net burden worksheet.
- Sort findings: could not finish = fix before the defence; hesitated = fix soon; asked for a feature = note for after v1.

## C9. Timeline

| Date | Milestone |
|---|---|
| Early December 2026 | Sceptic review of this brief. Wording test with one KE officer. Tickets 1 to 5. |
| Mid-December 2026 (about 16 December) | Tickets 6 to 10 on Vercel. **Go / no-go: keep Next.js or switch to Microsoft Forms.** Decided early, on 7 December 2026: keep Next.js (C10). |
| Late December 2026 | Tickets 11 to 13. UAT with KE and PBT officers. Ticket 14: calibrate `LOW_MAX` on 10 to 15 pilot applications. Fill in the net burden worksheet. |
| 31 December 2026 | Working prototype done. |
| 7 January 2027 | Capstone defence. |

## C10. Fallback: Microsoft Forms
If the Next.js build is not stable by mid-December, run the same 15 questions and B1 in **Microsoft Forms**, and score responses in **Excel** with exactly the rules in Part B (Scoring and routing) (`LOW_MAX` in one cell). This loses the share link and the two modes, but still gives a working prototype by 31 December.

**Decision, 7 December 2026: keep Next.js. The Microsoft Forms fallback is not needed.** Affandi decided ahead of the mid-December date because the build is stable. Tickets 1 to 13 are merged and live on Vercel (`TICKETS.md`). All unit tests pass, and the ticket 13 smoke scripts passed on production on 5 December (`SMOKE_TEST.md`; the real-phone and VoiceOver checks are still to do, section 6). Only ticket 14 remains, a config change that does not depend on the platform.

## C11. Open points
- Who at KE signs off the questions and threshold: name to be confirmed.
- ~~When KE opens a link from PBT mode, B1 is empty.~~ Decided in ticket 10: built. A "Continue in KE mode" button on the shared result opens the KE form with the 15 answers filled in (still editable) and asks B1 (`ARCHITECTURE.md` section 5).
- Confirm the Vercel plan suits a government pilot.
- Test only with sample or anonymised projects.
- Real sign-in after the defence (D7 in `ARCHITECTURE.md`): adds about 1 to 3 tickets, depending on the option (`ARCHITECTURE.md` section 12), and one outside service.
- Confirm the allow list owner at KE, and whether KE prefers its own Microsoft or Google sign-in over email codes.
