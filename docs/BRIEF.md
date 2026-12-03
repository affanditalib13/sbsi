# BRIEF: SBSI (Sustainability Budget Screening Instrument)

A small web tool that screens local authority (PBT) development projects for sustainability exposure early, so the Ministry of Economy (KE) spends appraisal effort where it matters.

**Key dates:** working prototype by **31 December 2026** · go / no-go on Next.js vs Microsoft Forms by **mid-December 2026** · capstone defence **7 January 2027**.

Part A is the one-page brief, in the shape the *Build With Me* book uses. Part B is the build reference the coding agent needs (questions, scoring, types, tests). `ARCHITECTURE.md` says how the parts fit together. Part C is how we build. Background, personas and the manual net burden worksheet stay in `SBSI_MVP_Brief_v3.md`.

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
- **Sign-in and roles** (added December 2026): officers sign in with a one-time code sent to their government work email, and one of three roles decides what they can open. See "Sign-in and roles" below. In the clickable mockup this is a demo only; whether the real prototype gets it is decision D7 in `ARCHITECTURE.md`.

**Out (not in version 1), with the reason:**
- Database of screens and saved records: nothing needs storing for a screening aid, and storing proposals raises data handling questions. Sign-in stores who the officer is, never their answers. Revisit if KE wants a record of screens.
- Passwords, self-registration of KE roles, and an admin screen for managing users: the email code removes passwords, and the pilot lead keeps the allow list as a config file.
- PDF or CSV export: browser print is enough for the pilot. Revisit if officers ask for it in user testing.
- Net burden / One-In-One-Out calculation in the app: it is done by hand with the SCM worksheet (`SBSI_MVP_Brief_v3.md`, section 10). Revisit after the defence.
- Bahasa Malaysia: English is enough for the pilot. Text lives in config, so add it when KE asks.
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
- As any officer, I can sign in with a code sent to my work email, so that I need no new password.
- As a PBT officer, I only see the self-check, so that I cannot fill in B1 or see other PBTs' pilot data.
- As a KE officer, I can open a result shared by a PBT, so that I can review it before appraisal.
- As the pilot lead, I can open the pilot dashboard and the net burden worksheet, so that pilot figures stay with the people running the pilot.

## Sign-in and roles

| Role | Who | Can open |
|---|---|---|
| PBT officer | Any officer with a `.gov.my` work email (default role) | Start, the form in PBT self-check mode only, its result |
| KE officer | Ministry of Economy appraisal officers on the allow list | All of the above, KE mode with B1, shared PBT results |
| Pilot lead | The person running the pilot, on the allow list | Everything, including the pilot dashboard and the net burden worksheet |

- Sign-in: enter a work email, receive a 6-digit code (valid 10 minutes), enter it. No passwords.
- Only emails ending in `.gov.my` can sign in. The KE officer and pilot lead roles come from an allow list kept by the pilot lead.
- A signed-in session lasts one working day (8 hours) on that device, and "Sign out" ends it.
- Opening a link while signed out goes to sign-in first, then straight back to the link.

## Data, money and people
**We store:** nothing. Answers live only in the page and in the share link.
**Money:** none. No paid services or API keys. Hosting on Vercel (check the plan allows this use before the pilot).
**Personal data:** answers carry none by design. The B1 note travels in the URL, so the form must tell officers not to type names or personal details in it. With real sign-in, the sign-in service holds each officer's work email, name and role, and the allow list names KE officers. Tell officers this on the sign-in page, and check it against the PDPA and KE's own data rules before the pilot.

## Rules that must never break
- Yes always means exposure. Yes and Not sure score 1, No scores 0.
- The same answers always give the same score and route.
- A dimension rated High never appears on a Low exposure result.
- B1 is never scored, and never shown in PBT mode.
- A broken or incomplete link never shows a result. It shows a plain error and a "start again" button.
- Nothing leaves the browser: no backend, no storage, no tracking.
- `LOW_MAX` and all question text live in config, never in logic.
- Every role check happens on the server. Hiding a tab or a button is never the only check.
- Sign-in never sees answers, scores or the B1 note. They stay in the URL fragment.
- The clickable mockup's sign-in is a demo and must say so on screen. It checks nothing.

## Done means
On a phone and a laptop, on the live Vercel link:
1. In KE mode, answer all No: see total 0, all dimensions Low, **Low exposure**.
2. Answer E1, E2, E3 Yes and the rest No: see total 3, Energy High, **Higher exposure**.
3. Answer two questions Not sure: see them in the follow-up list.
4. Copy the link, open it in another browser: the same result appears.
5. Open with `?mode=pbt`: B1 is gone, and the score and route are the same.
6. Break the link by hand: see the error message, not a result.
7. Open any page while signed out: see sign-in first, then land on that page. A non-`.gov.my` email is refused.
8. Sign in as a PBT officer: KE mode, B1, shared results, the dashboard and the worksheet are refused, also when the address is typed by hand.

---

# Part B. Build reference

## The 15 questions (all go in config)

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

**B1, the burden flag (KE mode only, not scored):** "Did this screen require information that KE does not already collect at intake?" Yes / No, with a note if Yes.

**Wording may change.** Eight questions use "Does it lack..." (E2, E3, W3, WS2, C2, L1, L2, L3). If testing with a KE officer shows people answer them the wrong way round, they switch to "Is ... missing?" wording (listed in `SBSI_MVP_Brief_v3.md`, section 4). Keep both wordings in config so the switch is a one-line change with no change to scoring.

## Scoring and routing

1. **Dimension score** = count of Yes and Not sure answers in that dimension (0 to 3). 0 or 1 = **Low**, 2 = **Moderate**, 3 = **High**.
2. **Total** = sum of the five dimension scores (0 to 15).
3. **Route:** **Low exposure** if total ≤ `LOW_MAX` **and** no dimension is High. Otherwise **Higher exposure**.
4. `LOW_MAX = 4` is a **placeholder**, to be calibrated on 10 to 15 past anonymised applications.

E3, WS3 and C1 will often get Not sure, which adds points. Make Not sure answers easy to see on the result page.

## Modes and share link

- `?mode=pbt` gives PBT self-check mode. Anything else gives KE mode. Show the mode clearly at the top.
- Link format: `/result#v=1&m=pbt&a=yynuynnnyuynnyn`. `a` is 15 letters in config order (`y` Yes, `n` No, `u` Not sure). KE mode adds `b=1` or `b=0` and `n=` (the URL-encoded note). `v` lets old links still decode if the question list changes. The answers go after `#`, so they are never sent to Vercel or its logs. Full spec in `ARCHITECTURE.md`.
- A "Copy link" button on the result page.

## Stack

- **Next.js** (App Router), **TypeScript strict**, **Vitest**, **GitHub**, **Vercel**. All client-side: no API routes, no database.
- The book's own stack is TanStack Start with a database. It lists Next.js as an equally fine choice. We keep Next.js because the v3 brief chose it, and AI agents have seen a lot of it. SBSI needs no database, sign-in, Zod or Stripe, so those parts of the book do not apply.
- Plain, accessible form controls. No UI library needed.

## File layout and types

```
AGENTS.md               # house rules for the coding agent (Part C)
BRIEF.md                # this file
ARCHITECTURE.md         # how the parts fit together
src/
  app/
    page.tsx            # the form (reads ?mode)
    result/page.tsx     # the result view (reads answers from the URL)
  config/criteria.ts    # questions, help text, alt wording, dimensions, LOW_MAX
  lib/
    types.ts            # shared types
    screen.ts           # pure scoring function, no React, no browser APIs
    share.ts            # encode/decode answers <-> URL
  test/
    screen.test.ts
    share.test.ts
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
- Share link: encode then decode returns the same answers. Too short, wrong letters or unknown version are rejected.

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
- Question text and LOW_MAX live only in src/config/criteria.ts. Scoring lives only in src/lib/screen.ts.
- screen() stays pure, and every change to it comes with a Vitest test.
- Don't add a new library without asking.
- Before any delete, overwrite or bulk edit, tell me what changes, what could be lost and how to undo it.
- Explain each change in plain English before committing. Never merge to main yourself.
```

## C3. Tickets, small and in order
Each ticket has one outcome, acceptance checks, what is out, and its risk. Each leaves the app working. Proposed order:

1. Scaffold Next.js (strict TS, Vitest, lint) and deploy a "hello" page to Vercel.
2. `types.ts` and `criteria.ts` with all 15 questions, both wordings and `LOW_MAX`.
3. `screen()` with the full test list in Part B (Automated tests).
4. `share.ts` encode/decode with tests.
5. The form in KE mode (all 15 questions plus B1, no result until complete).
6. The result page (route, ratings, triggers, follow-up list, B1).
7. PBT mode (hide B1, clear mode banner).
8. Copy link, broken-link error page, print styles.
9. Accessibility and phone layout pass.

Before building each ticket, a second chat reads it cold and lists gaps.

## C4. One branch, one review, one merge per ticket
- Each ticket is built on its own branch and opened as a pull request. Vercel posts a preview link.
- **A different model reviews the raw diff and the ticket**, never the builder reviewing itself. If you only have one plan, use a fresh chat on a different tier (for example Sonnet builds, Opus reviews). Review prompt: "Review this diff against this ticket. List problems by severity, with file, line and fix. Do not praise."
- The builder fixes each finding or explains why not. Repeat until clean.
- **Merging to main is the production button.** Merge only after the preview passes the smoke test.

## C5. Definition of done (every ticket)
- It does what the ticket says, and you saw it work on the preview link.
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
2. The six "Done means" checks in Part A pass.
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
| Early December 2026 | Sceptic review of this brief. Wording test with one KE officer. Tickets 1 to 4. |
| Mid-December 2026 | Tickets 5 to 9 on Vercel. **Go / no-go: keep Next.js or switch to Microsoft Forms.** |
| Late December 2026 | UAT with KE and PBT officers. Calibrate `LOW_MAX` on 10 to 15 pilot applications. Fill in the net burden worksheet. |
| 31 December 2026 | Working prototype done. |
| 7 January 2027 | Capstone defence. |

## C10. Fallback: Microsoft Forms
If the Next.js build is not stable by mid-December, run the same 15 questions and B1 in **Microsoft Forms**, and score responses in **Excel** with exactly the rules in Part B (Scoring and routing) (`LOW_MAX` in one cell). This loses the share link and the two modes, but still gives a working prototype by 31 December.

## C11. Open points
- Who at KE signs off the questions and threshold: name to be confirmed.
- When KE opens a link from PBT mode, B1 is empty. Option: a "Continue in KE mode" button that pre-fills the answers and asks B1. Decide during ticket 7.
- Confirm the Vercel plan suits a government pilot.
- Test only with sample or anonymised projects.
- Sign-in (D7 in `ARCHITECTURE.md`): real sign-in in the prototype before 31 December, or mockup only until after the defence. Real sign-in adds about two tickets and one outside service.
- Confirm the allow list owner at KE, and whether KE prefers its own Microsoft or Google sign-in over email codes.
