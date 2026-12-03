# SBSI MVP: Sustainability Budget Screening Instrument

A lightweight web tool that screens PBT development projects for sustainability exposure at an early stage, so appraisal effort goes where it matters.

**Glossary:** KE = Ministry of Economy · PBT = local authority · SBSI = Sustainability Budget Screening Instrument · Act 867 = Government Service Efficiency Commitment Act 2025 (One-In-One-Out rule) · SCM = Standard Cost Model (the method used to count administrative burden in time and cost).

---

## 1. Purpose

**Who is it for, and what hurts today?**

PBT projects seeking Malaysia Plan funding are appraised without explicit criteria for energy, water, waste and climate. Any fix must respect the One-In-One-Out rule under Act 867, so net administrative burden must be ≤ 0 *(source: capstone deck)*.

**Primary user:** the KE officer, because SBSI sits inside KE's existing intake. **Secondary use:** the PBT officer runs the same screen as a pre-submission self-check.

| Person (illustrative personas, not from the deck) | What hurts today |
|---|---|
| **Encik Hafiz**, KE appraisal officer (primary) | He has no consistent way to tell which proposals carry real sustainability exposure, so every project gets the same scrutiny. |
| **Puan Aisyah**, PBT project officer (secondary) | She does not know what sustainability evidence KE expects, so she finds out only after submitting. |

---

## 2. Scope

| Version 1 (in) | Deliberately out |
|---|---|
| One screening form with 15 questions (Yes / No / Not sure) across 5 dimensions | SCM workflow review (merge, simplify, remove) as software. It is done on paper with the manual net burden worksheet (section 10) |
| One total score (0 to 15) and a route | Login, database, saved records, admin screens, user roles |
| Result page with route, dimension ratings and reasons | PDF/CSV export (browser print is enough) |
| Shareable result link (answers encoded in the URL, nothing stored) so the PBT officer can pass the result to KE | Automated One-In-One-Out calculation |
| One burden flag with a note, recorded but not scored (KE officer only) | |
| A manual net burden worksheet as a non-software companion (section 10) | |

---

## 3. Functionality

| User | Can do | So that |
|---|---|---|
| KE officer | Answer the screening questions for a proposal | the proposal gets a consistent route |
| KE officer | See the route, dimension ratings and the questions that triggered it | appraisal effort goes to projects with material exposure |
| KE officer | Record the burden flag and a note (KE mode only) | any extra information the screen needs is visible |
| PBT officer | Run the same screen before submission, without the burden flag | she knows which route the proposal will likely get |
| PBT officer | Share a result link with KE | KE sees what she screened without a database |

---

## 4. Screening questions

**Answer options:** Yes = 1 point, No = 0, Not sure = 1 (flagged for follow-up).
**Rule:** Yes always means exposure.
**Wording:** Questions are written from the reviewer's view. A PBT officer answers about their own proposal in the same way.

| Dimension | # | Question | Answer Yes if... |
|---|---|---|---|
| **Energy** | E1 | Will it use a lot of electricity or fuel when running? | It adds a facility or equipment with continuous power or fuel demand. |
| | E2 | Does the proposal lack an energy-saving measure? | No efficiency measure is stated. |
| | E3 | Does it lack a renewable energy option, even though one is feasible? | None is stated and the site could support one. |
| **Water** | W1 | Will it increase water use or need a new water source? | Operating demand rises or a new supply is needed. |
| | W2 | Will it change drainage or wastewater discharge? | It adds paved areas, new outlets or sewage load. |
| | W3 | Does the proposal lack a water-saving measure? | No saving or leak-control measure is stated. |
| **Waste** | WS1 | Will it generate a lot of waste? | Construction, demolition or operation produces significant waste. |
| | WS2 | Does the proposal lack a waste-handling plan? | There is no plan for collection, disposal or recycling. |
| | WS3 | Will it rely on a landfill that is nearly full? | The disposal site is near capacity. |
| **Climate** | C1 | Is the site prone to flood, landslide or coastal risk? | The site is in a known hazard area. |
| | C2 | Does the design lack climate-resilience features? | None is stated (elevation, drainage capacity, heat-resistant materials). |
| | C3 | Will it increase greenhouse gas emissions? | It involves land clearing, more vehicle trips or fossil-fuel use. |
| **Life-cycle cost** | L1 | Does the proposal lack an operating and maintenance cost estimate? | Only construction cost is given. |
| | L2 | Does it lack a funding source for those costs? | No source is named for recurring costs after handover. |
| | L3 | Does it lack an asset lifespan or renewal plan? | No lifespan or replacement plan is stated. |

**Burden flag (not scored, B1):** Did this screen require information that KE does not already collect at intake? Answered by the **KE officer** only (Yes/No, with a note if Yes).

**Two modes, one form:** the form opens in **KE mode** or **PBT self-check mode** (for example `?mode=pbt`). In PBT self-check mode B1 is hidden, because a PBT officer cannot know what KE already collects at intake. The 15 scored questions, the score and the route are identical in both modes.

**Known risk:** E3, WS3 and C1 depend on knowledge a proposal often lacks (feasibility, landfill capacity, site hazard). They will often be "Not sure" and score 1, which can push totals up. Watch for this during calibration.

**Known risk: "Does it lack..." wording.** Eight questions (E2, E3, W3, WS2, C2, L1, L2, L3) ask whether something is missing, so Yes means the measure is absent. This keeps the rule that Yes always means exposure, but readers often pause on it and may answer the opposite way. Before building, test the wording with one KE officer: ask them to answer three sample projects aloud and note where they hesitate or reverse an answer. If it causes errors, switch to the direct "missing" wording below, which keeps Yes = exposure:

| # | Current | Alternative (Yes still = exposure) |
|---|---|---|
| E2 | Does the proposal lack an energy-saving measure? | Is an energy-saving measure missing from the proposal? |
| E3 | Does it lack a renewable energy option, even though one is feasible? | Is a feasible renewable energy option missing? |
| W3 | Does the proposal lack a water-saving measure? | Is a water-saving measure missing from the proposal? |
| WS2 | Does the proposal lack a waste-handling plan? | Is a waste-handling plan missing? |
| C2 | Does the design lack climate-resilience features? | Are climate-resilience features missing from the design? |
| L1 | Does the proposal lack an operating and maintenance cost estimate? | Is an operating and maintenance cost estimate missing? |
| L2 | Does it lack a funding source for those costs? | Is a funding source for those costs missing? |
| L3 | Does it lack an asset lifespan or renewal plan? | Is an asset lifespan or renewal plan missing? |

Because questions live in config (`src/config/criteria.ts`), switching wording does not change the scoring code.

---

## 5. Scoring and routing

1. **Dimension score** = number of Yes and Not sure answers (0 to 3).

   | Dimension score | Rating |
   |---|---|
   | 0 to 1 | Low |
   | 2 | Moderate |
   | 3 | High |

2. **Total** = sum of the five dimension scores (0 to 15).
3. **Route** (both rules apply):

   | Condition | Route |
   |---|---|
   | Total ≤ `LOW_MAX` **and** no dimension rated High | **Low exposure**: light-touch review |
   | Total > `LOW_MAX` **or** any dimension rated High | **Higher exposure**: closer appraisal |

   `LOW_MAX = 4` is a **placeholder**. Calibrate it on sample projects (section 9).

   Because "High" is defined as a score of 3, the rating on the page always matches the route. A High dimension never appears under Low exposure.

**Result page shows:** total and route, five dimension ratings, the questions answered Yes or Not sure, a follow-up list of Not sure items, and (KE mode only) the burden flag and note.

---

## 6. Tech stack

- **TypeScript (strict)** with **Next.js** (App Router)
- **GitHub** for source control
- **Vercel** for deployment (auto-deploy from `main`)
- **Vitest** for tests on the scoring function only
- No backend and no stored data. Everything runs in the browser. The shareable link carries the answers in the URL.
- Language: English for v1 (to be confirmed). Questions live in config, so Bahasa Malaysia can be added later.
- **Fallback:** if the Next.js build is not stable by mid-December, run the same 15 questions in **Microsoft Forms**, with responses scored in an Excel sheet using the same rules as section 5. This loses the shareable link and PBT/KE modes but still gives a working prototype for the deadline in section 9.

---

## 7. Architecture

```
Input (form) → Scoring function (pure TypeScript) → Result view
```

| Part | Location |
|---|---|
| Questions, answer options, `LOW_MAX` | `src/config/criteria.ts` |
| Scoring logic | `src/lib/screen.ts` |
| Types | `src/lib/types.ts` |

```ts
type Dimension = "energy" | "water" | "waste" | "climate" | "lifecycle";
type AnswerValue = "yes" | "no" | "notSure";
type Rating = "Low" | "Moderate" | "High";

interface Answer { questionId: string; value: AnswerValue }
interface BurdenInput { flag: boolean; note?: string }
type Mode = "ke" | "pbt";                          // pbt = self-check, B1 hidden

function screen(answers: Answer[], burden?: BurdenInput): {   // burden omitted in PBT mode
  total: number;                                   // 0 to 15
  perDimension: Record<Dimension, { score: number; rating: Rating }>;
  route: "Low exposure" | "Higher exposure";
  triggers: string[];                              // question IDs answered yes or notSure
  followUp: string[];                              // question IDs answered notSure
  burden?: BurdenInput;                            // undefined in PBT mode
};
```

---

## 8. Workflow

1. Develop locally: `npm run dev`
2. Check: `npm run lint`, `npm run test`
3. Push to GitHub. Vercel builds and deploys automatically.

---

## 9. Definition of done, calibration and sign-off

**MVP is done when:**
- All 15 questions and the burden flag work in the form
- Scores, ratings and routes are correct on the sample projects
- Unit tests for `screen()` pass
- A live Vercel URL exists
- Median time to complete the screen is under 5 minutes (proposed target, to validate)

**Calibration plan:**
- Use the 10 to 15 past (anonymised) applications from the pilot, spread across low and high exposure
- A KE officer states the expected route for each project in advance
- Adjust `LOW_MAX` until the tool's routes match the expected ones, and check how often "Not sure" drives the result

**Timeline:**

| Date | Milestone |
|---|---|
| Mid-December 2026 | Decide: continue with Next.js or switch to the Microsoft Forms fallback |
| 31 December 2026 | Working prototype (Wellington brief deadline), calibrated on the pilot applications, with the net burden worksheet completed |
| 7 January 2027 | Capstone defence |

**Sign-off:** a KE officer validates the questions and the threshold before any real use. Name the person: ______.

---

## 10. Net burden worksheet (manual companion)

The January panel expects the tool to be tested **with the net burden calculated** (Act 867, net burden ≤ 0). The software does not do this. This worksheet does, on paper or in a simple spreadsheet, using the Standard Cost Model (SCM). It is part of the deliverable, not a separate project.

**Step 1. List the intake steps that SBSI adds.** For example: completing the 15-question screen, following up Not sure items.

**Step 2. List the existing intake steps that SBSI lets KE merge, simplify or remove.** For example: ad hoc sustainability queries sent back to the PBT, duplicate checks, full appraisal effort on projects routed Low exposure.

**Step 3. Cost each step with the SCM formula:**

> Burden (hours per year) = time per case (hours) × cases per year × officers involved

| Step | Added or saved | Time per case (h) | Cases per year | Officers | Hours per year |
|---|---|---|---|---|---|
| Complete SBSI screen | Added | | | | |
| Follow up Not sure items | Added | | | | |
| Ad hoc sustainability queries to PBT | Saved | | | | |
| Full appraisal on Low exposure projects | Saved | | | | |
| *(add rows)* | | | | | |

**Step 4. Net burden** = total added hours − total saved hours. The test passes if the result is **≤ 0**.

**Where the numbers come from:**
- *Time per case* for the SBSI screen: the median completion time measured during calibration (section 9).
- *Cases per year*: number of PBT applications KE receives per year.
- *Saved time*: estimates from the KE officer, checked against the calibration share of projects routed Low exposure.
- Answers to the burden flag (B1) show whether the screen asks for new information at intake. Each Yes is a likely added step to put in Step 1.

---

## 11. Limitations and next steps

- A screening aid only, not a final appraisal decision.
- **The software does not calculate net burden.** The net burden ≤ 0 test is done with the manual worksheet in section 10, using completion time and burden flags from the MVP as inputs. The figures are estimates until checked against real intake data.
- Questions, threshold and the persona names are drafts and illustrations, not taken from the deck.
- Use sample or anonymised projects for testing.
- Next: test question wording with one officer, calibrate `LOW_MAX` on the 10 to 15 pilot applications, build the form and `screen()`, deploy to Vercel, complete the net burden worksheet, all by 31 December 2026. Later: export, and building the worksheet into the tool.
