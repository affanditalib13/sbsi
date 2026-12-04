# ARCHITECTURE: SBSI

How SBSI is put together: which parts exist, what runs where, and how data moves. It answers the "how" for `BRIEF.md`, which says the "what" and "for whom". If the two disagree, `BRIEF.md` wins and this file gets fixed.

Following *Build With Me* (2.1, 2.2, 4.3): start with the fewest parts that do the job, and add one only when you can say what it is for.

The parts are built in the 14 tickets listed in `BRIEF.md` Part C3 and `TICKETS.md`, one GitHub issue each.

---

## 1. The system on one page

```
                 GitHub (code)  --push-->  Vercel (build + host static files on its CDN)
                                                        |
                                                        | HTML, JS, CSS only
                                                        v
   Officers / pilot lead  ---->  Browser  ======================================
                                    |  Demo sign-in (/login): role in memory     |
                                    |  Start page (/)                            |
                                    |  Form page (/screen)                       |
                                    |    answers held in React state             |
                                    |    -> encode() -> /result#v=1&a=...        |
                                    |  Result page (/result)                     |
                                    |    decode() -> screen() -> render          |
                                    |  Pilot dashboard (/pilot)                  |
                                    |    CSV read in the page -> screen() each   |
                                    |  Net burden worksheet (/burden)            |
                                    =============================================
                                    Everything after page load runs here.
                                    No request ever carries answers or pilot data.
```

| Part | What it is for SBSI | Used? |
|---|---|---|
| Client | The officer's browser, phone or laptop | Yes. All logic runs here. |
| Web (front end) | Seven Next.js pages: sign-in, start, form, result (which also shows shared results), pilot dashboard, net burden worksheet, not found. These are the six screens plus demo sign-in in `BRIEF.md`. | Yes |
| Server | Server code that runs on each request | **No** in the prototype. Real sign-in after the defence (D7) would add middleware that checks the session and role before a page is served. It would never see answers. |
| Database | Where facts are stored | **No.** Nothing is stored. |
| Storage | Files such as uploads | **No** |
| Third parties | Other companies' services the app calls | **No** in the prototype. Real sign-in after the defence (D7) would add one sign-in service, which holds officer emails and roles, never answers. |
| Codebase | The repo on GitHub | Yes |
| Hosting | Vercel, deploys on push | Yes |

Two arrows only: GitHub to Vercel (code), and Vercel to the browser (static files). Fewer arrows means fewer places to fail, cost money or leak.

## 2. What runs where

| Runs in the browser | Runs on a server |
|---|---|
| Showing the form and result | Nothing at request time |
| Holding answers while the officer fills in the form | |
| Encoding and decoding the share link | |
| Scoring with `screen()` | |
| Printing | |
| The demo sign-in and its role check | |
| Switching language (EN / BM) | |
| Reading a pilot CSV and working out the dashboard figures | |
| The net burden worksheet arithmetic | |

**Build-time only:** Vercel runs `next build` and publishes the output as static files. We use Next.js **static export** (`output: "export"` in `next.config.ts`), so there are no Vercel Functions, no API routes and no server components that read requests.

**Why that is safe here.** The book's rule is "nothing in the browser is a security control". SBSI has nothing to protect on a server: no accounts, no money, no stored data. That is also why the demo sign-in is labelled a demo: it runs in the browser, so it shows how access would be separated but protects nothing. The result is advisory. The share link carries the **answers**, never the score, so the result is always recomputed from the answers. Editing a link by hand is the same as answering differently, and KE can see every answer on the result page.

## 3. Pages

| Route | File | What it does | Who can open it |
|---|---|---|---|
| `/login` | `src/app/login/page.tsx` | Demo sign-in: three demo officers, an email step and a code step where any 6 digits work. Labelled "Demo sign-in" on screen. Returns to `?next=` after sign-in. | Everyone |
| `/` | `src/app/page.tsx` | Start page: what SBSI does, choose KE mode or PBT self-check. | All roles |
| `/screen` | `src/app/screen/page.tsx` | The form. Reads `?mode=pbt` to choose the mode. Shows 15 questions grouped by dimension, plus B1 in KE mode. "See result" is disabled until every required answer is given. | All roles. PBT officers are kept in PBT mode. |
| `/screen?mode=pbt` | same | PBT self-check mode. B1 is not rendered. A banner says which mode is active. | All roles |
| `/result` | `src/app/result/page.tsx` | Reads the answers from the URL fragment, decodes them, runs `screen()`, shows the result. Has "Copy link", "Print" and "Start a new screen" buttons. A PBT-mode link opened by KE shows the shared-result banner and every answer. | All roles for their own result. Shared PBT links: KE officer and pilot lead. |
| `/pilot` | `src/app/pilot/page.tsx` | Pilot dashboard: sample data or a CSV loaded in the page, figures and charts, table of applications. | Pilot lead |
| `/burden` | `src/app/burden/page.tsx` | Net burden worksheet: editable steps, hours per year, net burden and the One-In-One-Out test. | Pilot lead |
| not found | `src/app/not-found.tsx` | A friendly "page not found" with a link back to the start page. | Everyone |

Every page shows the header with the EN / BM switch, the signed-in demo role and "Sign out".

All pages are client components (`"use client"`). The `?mode` read uses `useSearchParams`, which must sit inside a `<Suspense>` boundary for static export.

## 4. Modules and which way they depend

```
src/config/criteria.ts   <-- data only: questions (EN + BM), dimensions, LOW_MAX
src/config/text.ts       <-- data only: every other label and message (EN + BM)
src/config/access.ts     <-- data only: demo officers, which role opens which route
        ^
src/lib/types.ts         <-- types only
        ^
src/lib/screen.ts        <-- pure scoring, imports config + types
src/lib/share.ts         <-- pure encode/decode, imports config + types
src/lib/pilot.ts         <-- pure: parse pilot CSV, pilot figures, uses screen()
src/lib/burden.ts        <-- pure: net burden arithmetic
        ^
src/app/**               <-- React pages and components, import lib + config
```

Rules:
- Arrows only point up. `lib` never imports from `app`. `config` imports nothing except types.
- `lib` has no React, no `window`, no `fetch`, no dates or randomness. That keeps it pure and easy to test in Vitest.
- Pages hold no scoring logic. They call `screen()` and render what it returns.

### Config shape (`src/config/criteria.ts`)

```ts
export const LOW_MAX = 4;                       // placeholder, calibrate on pilot applications
export const WORDING: "lack" | "missing" = "lack";   // switch after the wording test

export const DIMENSIONS = [
  { id: "energy",    label: { en: "Energy",          bm: "Tenaga" } },
  { id: "water",     label: { en: "Water",           bm: "Air" } },
  { id: "waste",     label: { en: "Waste",           bm: "Sisa" } },
  { id: "climate",   label: { en: "Climate",         bm: "Iklim" } },
  { id: "lifecycle", label: { en: "Life-cycle cost", bm: "Kos kitaran hayat" } },
] as const;

export const QUESTIONS: Question[] = [
  { id: "E1", dimension: "energy",
    text: { en: "Will it use a lot of electricity or fuel when running?",
            bm: "Adakah projek ini akan menggunakan banyak elektrik atau bahan api semasa beroperasi?" },
    help: { en: "It adds a facility or equipment with continuous power or fuel demand.",
            bm: "Projek menambah kemudahan atau peralatan yang memerlukan bekalan kuasa atau bahan api secara berterusan." } },
  // ... all 15, in the fixed order E1..L3. The order is part of the share-link format.
  // Questions with "lack" wording also carry altText: { en, bm }.
];

export const BURDEN_QUESTION: Text = {
  en: "Did this screen require information that KE does not already collect at intake?",
  bm: "...",   // copied from the mockup
};
```

### Types (`src/lib/types.ts`)

```ts
export type Dimension = "energy" | "water" | "waste" | "climate" | "lifecycle";
export type AnswerValue = "yes" | "no" | "notSure";
export type Rating = "Low" | "Moderate" | "High";
export type Mode = "ke" | "pbt";
export type Route = "Low exposure" | "Higher exposure";
export type Lang = "en" | "bm";
export type Role = "pbt" | "ke" | "lead";
export type Text = Record<Lang, string>;

export interface Question {
  id: string; dimension: Dimension; text: Text; altText?: Text; help: Text;
}
export interface Answer { questionId: string; value: AnswerValue }
export interface BurdenInput { flag: boolean; note?: string }

export interface ScreenResult {
  total: number;                                            // 0 to 15
  perDimension: Record<Dimension, { score: number; rating: Rating }>;
  route: Route;
  triggers: string[];                                       // IDs answered yes or notSure
  followUp: string[];                                       // IDs answered notSure
  burden?: BurdenInput;                                     // undefined in PBT mode
}

export interface SharedScreen { mode: Mode; answers: Answer[]; burden?: BurdenInput }
export type DecodeResult =
  | { ok: true; value: SharedScreen }
  | { ok: false; reason: "missing" | "badVersion" | "badLength" | "badLetter" | "badBurden" };
```

### Functions

```ts
// src/lib/screen.ts
export function screen(answers: Answer[], burden?: BurdenInput): ScreenResult;
// Throws if answers do not cover exactly the 15 configured question IDs (a programming error,
// since the form and decode() both guarantee completeness).

// src/lib/share.ts
export function encode(s: SharedScreen): string;        // returns the fragment, without "#"
export function decode(fragment: string): DecodeResult; // never throws

// src/lib/pilot.ts
export function parsePilotCsv(csv: string): { rows: PilotRow[]; badLines: number[] };  // never throws
export function pilotFigures(rows: PilotRow[]): PilotFigures;  // low count, match with officer, median time, Not sure counts

// src/lib/burden.ts
export function hoursPerYear(step: BurdenStep): number;        // time per case x cases per year x officers
export function netBurden(steps: BurdenStep[]): { added: number; saved: number; net: number; met: boolean };  // met when net <= 0
```

Route labels such as "Low exposure" are keys. The page shows them in the chosen language from `text.ts`, so `screen()` and the share link do not depend on language.

## 5. Data flow

**Filling in the form**
1. The page reads `?mode` and decides KE or PBT.
2. Answers live in React state (`useState`) on the form page. They are not saved anywhere. A refresh clears them (see decision D4).
3. When all answers are in, "See result" calls `encode()` and navigates to `/result#<fragment>`.

**Showing a result**
1. The result page reads `window.location.hash` after it mounts.
2. `decode()` checks it. If `ok` is false, the page shows "This link is incomplete or broken" and a "Start a new screen" button. It never shows a partial result.
3. If `ok` is true, it calls `screen(answers, burden)` and renders the total, route, five ratings, triggers, follow-up list, and (KE mode) B1 and its note.

**Signing in (demo)**
1. A page opened while signed out sends the officer to `/login?next=<page>`.
2. Choosing a demo officer sets the role in React context (page memory). Nothing is sent or stored, and a refresh signs out.
3. Each page checks `access.ts`. A role that cannot open the page sees "Your role cannot open this screen". This is a demo of the rule, not a control.

**Language**
- The EN / BM choice lives in React context. It changes only the text shown, never the answers, the score or the link.

**Pilot dashboard**
1. The page starts with 12 sample applications from config, clearly labelled as samples.
2. The pilot lead loads a CSV file or pastes rows: `ref,project,pbt,answers,minutes,officer_route`. The browser reads it with `File.text()`. Nothing is uploaded.
3. `parsePilotCsv()` keeps good rows and lists skipped lines. `pilotFigures()` runs `screen()` on each row and works out the figures.

**Net burden worksheet**
1. The page starts with sample steps. The pilot lead edits, adds or removes steps, and `netBurden()` updates the totals.
2. "Fill from pilot dashboard" uses the median time and counts from the dashboard, if a CSV was loaded in this visit.
3. Nothing is saved. The pilot lead prints the page or copies the figures.

**Sharing**
- "Copy link" copies the full current URL, fragment included, to the clipboard.
- The person who opens it gets the same result, because the same answers go through the same `screen()`.

## 6. Share link format

```
https://<app>.vercel.app/result#v=1&m=pbt&a=yynuynnnyuynnyn
https://<app>.vercel.app/result#v=1&m=ke&a=yynuynnnyuynnyn&b=1&n=Needs%20site%20survey
```

| Key | Meaning | Rule |
|---|---|---|
| `v` | Format version | Must be `1`. Bump it if the question list or order changes. |
| `m` | Mode | `ke` or `pbt` |
| `a` | Answers | Exactly 15 letters in config order: `y` Yes, `n` No, `u` Not sure |
| `b` | B1 flag | KE mode only: `1` or `0`. Required in KE mode, ignored in PBT mode. |
| `n` | B1 note | KE mode only, URL-encoded, at most 280 characters |

**Why a fragment (`#`) and not a query string (`?`).** The part after `#` is never sent to the server. So the answers and the note never reach Vercel's request logs, and no third party sees them. An early draft of the brief used `?`; `BRIEF.md` now uses `#` too.

**Privacy note.** The link still sits in browser history and in whatever chat or email it is sent through. The form tells officers not to type names or personal details in the note.

## 7. Error handling

| What goes wrong | What the officer sees |
|---|---|
| Broken or edited link | "This link is incomplete or broken." plus "Start a new screen" |
| Link from an older version | "This link was made with an older version of SBSI." plus "Start a new screen" |
| Unknown page | The not-found page |
| Copy to clipboard fails | "Copy failed. Select the address bar and copy it." |
| Role cannot open a page | "Your role cannot open this screen" and a link to the start page |
| Pilot CSV has bad rows | The good rows are shown, with "Skipped line N: wrong format." No valid rows: "No valid rows found. Check the format above." |
| Any unexpected error | A plain "Something went wrong" page (`src/app/error.tsx`), with no code on screen |

## 8. Outside services

| Service | Used for | Cost | Secrets |
|---|---|---|---|
| GitHub | Source code, pull requests | Free | None in the repo |
| Vercel | Build, preview links, production hosting | Free tier to start. Confirm the plan suits a government pilot. | None needed |

No paid API keys, no environment variables, no database credentials. `.env*` still goes in `.gitignore` before the first commit.

## 9. Testing

| Layer | How | Where |
|---|---|---|
| `screen()` | Vitest unit tests (list in `BRIEF.md`, Part B) | `src/test/screen.test.ts` |
| `encode()` / `decode()` | Vitest: round trip, every failure reason, note with special characters | `src/test/share.test.ts` |
| Config | Vitest: 15 unique IDs, 3 per dimension, `LOW_MAX` between 0 and 15, every text has EN and BM | `src/test/criteria.test.ts` |
| Access table | Vitest: each role opens exactly the pages in section 12 | `src/test/access.test.ts` |
| `parsePilotCsv()` / `pilotFigures()` | Vitest: sample figures match a hand count, bad rows skipped, empty file | `src/test/pilot.test.ts` |
| `netBurden()` | Vitest: hours formula, net, the ≤ 0 boundary, empty and zero values | `src/test/burden.test.ts` |
| Pages | By hand on the preview link: the "Done means" checks and the smoke test in `BRIEF.md` | Preview URL |

Component tests and browser automation are left out of v1. The pages are thin, and the logic that matters is in `lib`.

## 10. Build and deploy path

```
branch -> push -> pull request -> Vercel preview link -> smoke test + review by a different model
       -> merge to main -> Vercel production -> (if broken) Instant Rollback
```

- `npm run dev` locally, `npm run lint` and `npm run test` before each push.
- Merging to `main` is the production button.
- With static files and no database, a rollback is always safe: there is no data shape to fall out of step with.

## 11. Repo layout

```
AGENTS.md                house rules for the coding agent
CLAUDE.md                one line: "Read AGENTS.md"
docs/BRIEF.md            what and for whom
docs/ARCHITECTURE.md     this file
docs/TICKETS.md          the 14 tickets and their GitHub issues
docs/SBSI_MVP_Brief_v3.md  background, personas, manual net burden worksheet
next.config.ts           output: "export"
vercel.json              build settings, and the /mockups rewrite
vitest.config.ts
public/mockups/          the clickable mockup, still served at /mockups
src/
  app/
    layout.tsx           page shell, header, EN/BM switch, print styles, sign-in and language context
    page.tsx             start page
    login/page.tsx       demo sign-in
    screen/page.tsx      form
    result/page.tsx      result and shared result
    pilot/page.tsx       pilot dashboard
    burden/page.tsx      net burden worksheet
    not-found.tsx
    error.tsx
    components/          QuestionGroup, ModeBanner, DimensionRatings, FollowUpList, CopyLinkButton, RoleGate, LangSwitch
  config/
    criteria.ts
    text.ts
    access.ts
    pilotSample.ts       12 sample pilot applications
  lib/
    types.ts
    screen.ts
    share.ts
    pilot.ts
    burden.ts
  test/
    setup.test.ts        ticket 2 guards: static export, mockup in place
    screen.test.ts
    share.test.ts
    criteria.test.ts
    access.test.ts
    pilot.test.ts
    burden.test.ts
```

## 12. Sign-in and roles

Roles and the rules officers see are in `BRIEF.md` ("Sign-in and roles"). This section is the how.

### Who can open what

| Route | PBT officer | KE officer | Pilot lead |
|---|---|---|---|
| `/`, and `/screen` and `/result` in PBT self-check | Yes | Yes | Yes |
| `/screen` in KE mode (with B1) | No: the form is locked to PBT mode | Yes | Yes |
| `/result` from a shared PBT link | No | Yes | Yes |
| `/pilot` (dashboard) | No | No | Yes |
| `/burden` (worksheet) | No | No | Yes |
| `/login` | Open to everyone | | |

The table lives in one config file (`src/config/access.ts`), next to the allow list, so a change is one edit.

### In the prototype, until the defence (D7)

The prototype copies the mockup's demo sign-in: `src/config/access.ts` holds the three demo officers and the table above, and a `RoleGate` component on each page applies it in the browser. The header and the sign-in page say "Demo sign-in". This keeps static export (D1) and adds no outside service.

### In the clickable mockup

`index.html` has a **Sign in** screen with an email step, a code step and one-click demo personas (Puan Aisyah, PBT officer; Encik Hafiz, KE officer; Puan Liyana, pilot lead). Locked tabs show a padlock, and opening one shows "Your role cannot open this screen". It is a **demo only**: no email is sent, any 6 digits work, and the role lives in page memory, so the page says so on screen. The mockup is public and static, so it must never look like real security.

### Real sign-in, after 7 January 2027

```
Browser --/login--> sign-in service (email code)  --> session cookie
Browser --any page--> Next.js middleware: valid session? role allowed for this route?
                         no session  -> /login?next=<route>
                         wrong role  -> "Your role cannot open this screen"
                         ok          -> static page, then everything runs in the browser as before
```

- **What changes.** Static export (D1) gives way to a normal Next.js build with one `middleware.ts`, because a role check that only runs in the browser is not a check. Pages stay client components. `screen()`, `share.ts` and the URL-fragment link format do not change.
- **What does not change.** Answers and the B1 note stay in the `#` fragment, which the browser never sends, so the middleware and the sign-in service never see them (D2 still holds).
- **Roles.** Default role is PBT officer for any verified `.gov.my` email. KE officer and pilot lead come from an allow list in `src/config/access.ts`, reviewed by the pilot lead. Emails outside `.gov.my` are refused at sign-in.
- **Session.** An httpOnly, Secure cookie that lasts 8 hours. "Sign out" clears it.
- **Secrets.** The sign-in service's keys go in Vercel environment variables, never in the repo (`.env*` goes in `.gitignore`, as BRIEF Part C already says).

### Options for the sign-in service

| Option | Fit | Cost and effort | Watch out for |
|---|---|---|---|
| **A. Clerk** (recommended for the pilot) | Hosted email-code sign-in, ready-made screens, an allowlist/blocklist feature for `.gov.my`, roles in user metadata, works with Next.js middleware on Vercel | Free tier covers a pilot this size (check current limits). About 1 to 2 tickets. | Officer emails are held by a US company. Check this with KE before real officers sign in. |
| B. Better Auth (the open-source library that now also maintains Auth.js) with its email OTP plugin | Code and user data stay in our own project | Needs a database for users and sessions, and an email sender such as Resend. About 3 tickets. | Breaks "no database". More to secure and maintain. |
| C. KE's own Microsoft Entra ID or Google sign-in | Officers use their existing government account | Depends on KE's IT team registering the app. | Not ready by 31 December unless KE IT agrees early. Good target after the defence. |
| D. Vercel Deployment Protection only | Shares the preview with the panel behind a Vercel login or password | No code. | One gate for everyone, no roles. Password protection needs a paid plan. |

## 13. Decisions

| # | Decision | Why | What we gave up |
|---|---|---|---|
| D1 | Next.js static export, no server code | Nothing needs a server. Fewer parts, nothing to secure, free to host. | No server-side features later without changing this. |
| D2 | Answers in the URL fragment | Answers never reach any server or log | Slightly less familiar than `?` links |
| D3 | The link carries answers, not the score | The result is always recomputed, so it cannot be faked and always uses the current rules | Old links re-score if `LOW_MAX` changes (shown as intended, since the result follows the current threshold) |
| D4 | No local saving of a half-filled form | "Nothing is stored" stays literally true | A refresh mid-form loses answers. Revisit if UAT shows it hurts. |
| D5 | All text and `LOW_MAX` in one config file | Wording switch and calibration need no code change | A deploy is needed to change them |
| D6 | No UI library | Plain, accessible controls are enough for 15 questions | Less polish out of the box |
| D7 | **Decided 3 December 2026:** the prototype has a labelled demo sign-in with three roles, run in the browser. Real sign-in with a work-email code (option A, or KE's own sign-in) is an option after 7 January 2027 | Shows the panel how KE and PBT access would be separated, without a server, a database or an outside service before 31 December | The prototype protects nothing. Real sign-in later replaces static export with middleware and adds one outside service that holds officer emails |
| D8 | English and Bahasa Malaysia, all text in config | The mockup is already translated, and BM is the working language of many PBT officers | Every new label needs two texts |
| D9 | Pilot dashboard and net burden worksheet in the app, both in the browser with nothing saved | The panel expects the net burden calculated, and the pilot lead needs to calibrate `LOW_MAX`. Reading files in the browser keeps "nothing is stored" true | Figures are lost on refresh: print or copy them. If time runs short, the mockup's versions at `/mockups` are the fallback |

## 14. Brief items placed, and open points

Every story in `BRIEF.md` has a home: start (start page), demo sign-in (`/login` + `access.ts`), language (`text.ts` + switch), pilot dashboard (`/pilot` + `pilot.ts`), net burden worksheet (`/burden` + `burden.ts`), answering (form page), seeing the route and reasons (result page + `screen()`), the follow-up list (result page), B1 (form, KE mode), PBT self-check (`?mode=pbt`), sharing (`share.ts` + Copy link), printing (print styles in `layout.tsx`).

Open:
- **Continue in KE mode.** When KE opens a PBT link, B1 is empty. Proposed: a button on the result page that opens `/screen#<fragment>` in KE mode with the 15 answers pre-filled, asking only B1. Decide in ticket 10.
- **`LOW_MAX` after calibration.** Old links will re-score with the new value (D3). Confirm that is what KE wants.
- **Vercel plan** for a government pilot.
