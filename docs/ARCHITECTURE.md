# ARCHITECTURE: SBSI

How SBSI is put together: which parts exist, what runs where, and how data moves. It answers the "how" for `BRIEF.md`, which says the "what" and "for whom". If the two disagree, `BRIEF.md` wins and this file gets fixed.

Following *Build With Me* (2.1, 2.2, 4.3): start with the fewest parts that do the job, and add one only when you can say what it is for.

The parts are built in the 14 tickets listed in `BRIEF.md` Part C3. `TICKETS.md` has the full list with GitHub issues, dependencies and status.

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
| Web (front end) | Six routes: `/login`, `/`, `/screen`, `/result`, `/pilot`, `/burden`. They give the six screens plus demo sign-in in `BRIEF.md`, because `/result` is also the shared-result view. Plus a not-found page and a "Something went wrong" page. | Yes |
| Server | Server code that runs on each request | **No** in the prototype. Real sign-in after the defence (D7) would add a request check (`proxy.ts`, which Next.js 16 uses in place of `middleware.ts`) that checks the session and role before a page is served. It would never see answers. |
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
| `/login` | `src/app/login/page.tsx` | Demo sign-in: three demo officers in one click, or an email step (checks only that it looks like a `.gov.my` address, then picks the role from a demo allow list, PBT officer by default) and a code step where any 6 digits work. Labelled "Demo sign-in" on screen. Returns to `?next=` after sign-in (section 5). | Everyone |
| `/` | `src/app/page.tsx` | Start page: what SBSI does, choose KE mode or PBT self-check. | All roles |
| `/screen` | `src/app/screen/page.tsx` | The form (ticket 8). Reads `?mode=pbt` to choose the mode. Shows 15 questions grouped by dimension, plus B1 and its note in KE mode. A side panel (after the form on phones) shows progress and "Still to answer", each item a button that jumps to the question. "See result" is shown as disabled until every required answer is given; pressed early, it jumps to the first unanswered question. "Clear answers" asks first. | All roles. A PBT officer without `?mode=pbt` is moved to PBT mode (the address is replaced with `?mode=pbt` and the banner shows it). |
| `/screen?mode=pbt` | same | PBT self-check mode (ticket 10). B1 is not rendered. A banner says which mode is active ("Self-check before you submit to KE. B1 is not asked."). The form has no switch between modes: the start page chooses. | All roles |
| `/result` | `src/app/result/page.tsx` | The result (ticket 9). Reads the answers from the checked link, decodes them, runs `screen()`, shows the result. Has "Copy link", "Print" and "Start a new screen" buttons. Every result lists all 15 answers, grouped by dimension. A PBT-mode link opened by a KE officer or the pilot lead is the shared-result view (ticket 10): a banner says a PBT officer shared it, and the B1 card says B1 was not asked, with "Continue in KE mode". | PBT-mode links (`m=pbt`): all roles. KE-mode links (`m=ke`): KE officer and pilot lead. |
| `/pilot` | `src/app/pilot/page.tsx` | Pilot dashboard: sample data or a CSV loaded in the page, figures and charts, table of applications. | Pilot lead |
| `/burden` | `src/app/burden/page.tsx` | Net burden worksheet: editable steps, hours per year, net burden and the One-In-One-Out test. | Pilot lead |
| not found | `src/app/not-found.tsx` | A friendly "page not found" with a link back to the start page. | Everyone |

Every page shows the header with the EN / BM switch. From ticket 7 it also shows the signed-in demo role and "Sign out".

All pages are client components (`"use client"`). `layout.tsx` stays a server component and wraps the pages in `providers.tsx`, a client component that holds the sign-in and language context and, from ticket 12, the pilot data and the worksheet (page memory: a refresh, a typed address or sign-out resets them). The `?mode` read uses `useSearchParams`, which must sit inside a `<Suspense>` boundary for static export.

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
src/lib/form.ts          <-- pure form rules (progress, note, link), imports config + types, uses share.ts
src/lib/result.ts        <-- pure result-page rules (why the route, copy link), reads ScreenResult, uses share.ts
src/lib/pilot.ts         <-- pure: parse pilot CSV, pilot figures, uses screen()
src/lib/calibrate.ts     <-- pure: LOW_MAX calibration table (ticket 14), uses screen()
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
  { id: "lifecycle", label: { en: "Life-cycle cost", bm: "Kos kitaran hayat" },
                     short: { en: "Life-cycle",      bm: "Kitaran hayat" } },   // short label for charts, as in the mockup
] as const;

export const QUESTIONS: Question[] = [
  { id: "E1", dimension: "energy",
    text: { en: "Will it use a lot of electricity or fuel when running?",
            bm: "Adakah projek ini akan menggunakan banyak elektrik atau bahan api semasa beroperasi?" },
    help: { en: "It adds a facility or equipment with continuous power or fuel demand.",
            bm: "Projek menambah kemudahan atau peralatan yang memerlukan bekalan kuasa atau bahan api secara berterusan." } },
  // ... all 15, in the fixed order E1..L3. The order is part of the share-link format.
  // The 8 questions with "lack" wording (E2, E3, W3, WS2, C2, L1, L2, L3) also carry
  // altText: { en, bm }, the "missing" wording from BRIEF.md Part B. Its BM is a draft to confirm.
];

export const BURDEN_QUESTION: Text = {
  en: "Did this screen require information that KE does not already collect at intake?",
  bm: "Adakah saringan ini memerlukan maklumat yang belum dikumpul oleh KE semasa penerimaan permohonan?",
};
```

### Config shape (`src/config/text.ts`)

```ts
export const TEXT = {
  answer_yes:     { en: "Yes",              bm: "Ya" },
  answer_no:      { en: "No",               bm: "Tidak" },
  answer_notSure: { en: "Not sure",         bm: "Tidak pasti" },
  rating_Low:     { en: "Low",              bm: "Rendah" },
  // ... rating_Moderate, rating_High, route labels, mode names, role names
  route_low:      { en: "Low exposure",     bm: "Pendedahan Rendah" },
  route_higher:   { en: "Higher exposure",  bm: "Pendedahan Lebih Tinggi" },
} satisfies Record<string, Text>;
export type TextKey = keyof typeof TEXT;

// How a page turns a screen() value into a label key:
export const ratingKey = (r: Rating): TextKey => `rating_${r}`;
export const ROUTE_KEY: Record<Route, TextKey> = { "Low exposure": "route_low", "Higher exposure": "route_higher" };
```

- One flat object of `Text` pairs, so the "every label has EN and BM" test is one loop.
- Ticket 3 adds the labels shared by several pages: answers, ratings, routes, modes and roles. Each later ticket adds the labels for the page it builds, copied from the mockup.
- Page messages may hold placeholders such as `{x}` and `{n}` (for example "The total is above {x}."). The page fills them in, never `lib`.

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
  id: string; dimension: Dimension; text: Text; altText?: Text; help: Text;   // altText on the 8 "lack" questions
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
  | { ok: false; reason: "missing" | "badFormat" | "badVersion" | "badMode" | "badLength" | "badLetter" | "badBurden" };
```

`PilotRow`, `PilotResult` and `PilotFigures` (ticket 11) are in `types.ts`. A `PilotRow` holds `line` (its CSV line, so rows that share a ref stay apart), `ref`, `project`, `pbt` (may be empty), the 15 `answers`, `minutes` and `officerRoute` (a `Route`). `PilotFigures` holds the counts the dashboard shows and one `PilotResult` per row: the `screen()` result, whether it matches the officer, and whether Not sure decided the route. `BurdenStep` (ticket 12) is in `types.ts`: `kind` (`added` or `saved`), `timePerCase` in hours, `casesPerYear` and `officers`. The worksheet page holds each row as a `WorksheetStep` from `burden.ts`, which keeps the boxes as typed and marks the steps "Fill" writes into.

### Functions

```ts
// src/lib/screen.ts
export function screen(answers: Answer[], burden?: BurdenInput, lowMax = LOW_MAX): ScreenResult;
// Throws if answers do not cover exactly the 15 configured question IDs (a programming error,
// since the form and decode() both guarantee completeness). Pages leave lowMax out; only the
// calibration table (src/lib/calibrate.ts) passes other values.

// src/lib/share.ts
export function encode(s: SharedScreen): string;        // returns the fragment, without "#"
export function decode(fragment: string): DecodeResult; // never throws

// src/lib/form.ts (ticket 8): the form's rules, so the page holds no logic
export function questionText(q: Question, wording?: "lack" | "missing"): Text;  // wording from config by default
export function answeredCount(answers: FormState["answers"]): number;    // only yes, no or notSure count
export function stillToAnswer(s: FormState): string[];                   // IDs in form order, "B1" last in KE mode
export function cleanNote(raw: string): string;   // trims, drops broken symbols, at most 280 characters
export function toFragment(s: FormState): string; // the link for a complete form; throws if incomplete

// src/lib/result.ts (ticket 9): the result page's rules
export function whyRoute(r: ScreenResult): "low" | "high" | "total";  // which explanation goes under the route
export function shareLink(origin: string, s: SharedScreen): string;    // origin + /result# + the link rebuilt by encode()
export async function tryCopy(text: string, write?: (t: string) => Promise<void>): Promise<boolean>;  // never throws

// src/lib/pilot.ts
export function parsePilotCsv(csv: string): { rows: PilotRow[]; badLines: number[]; tooLarge: boolean };  // never throws
export function pilotFigures(rows: PilotRow[]): PilotFigures;  // low count, match with officer, median time, Not sure counts
export function sampleCsv(): string;                            // the 12 samples from config, as CSV
// Limits: PILOT_MAX_BYTES (1 MB) and PILOT_MAX_ROWS (2,000 data lines). Over either, nothing is read.

// src/lib/burden.ts
export function hoursPerYear(step: BurdenStep): number;        // time per case x cases per year x officers
export function netBurden(steps: BurdenStep[]): { added: number; saved: number; net: number; met: boolean };  // met when net <= 0
export function readFigure(raw: string): { value: number; invalid: boolean };  // blank = 0; not a number 0 to 1,000,000 = 0, marked
export function fillFromPilot(steps: WorksheetStep[], f: PilotFigures): FillResult;  // "Fill from pilot dashboard"
export function figuresText(rows, lang, words): string;        // "Copy figures": tab-separated table, then net and verdict
// Hours and the net are rounded to 2 decimal places before the <= 0 test, so the verdict matches the figure shown.
```

Route labels such as "Low exposure" are keys. The page shows them in the chosen language from `text.ts`, so `screen()` and the share link do not depend on language.

## 5. Data flow

**Filling in the form**
1. The page reads `?mode` and decides KE or PBT. PBT mode is the same form without B1 (ticket 10).
2. Answers live in React state (`useState`) on the form page, keyed by question ID, so switching language keeps them. They are not saved anywhere: a refresh, or Back from the result, gives an empty form (see decision D4). Spellcheck is off in the B1 note, because some browsers send typed text to an outside service.
3. When all answers are in, "See result" calls `toFragment()` (which uses `encode()`) and navigates to `/result#<fragment>`. The B1 note goes in the link only when B1 is Yes, trimmed. A note typed and then hidden by switching B1 to No stays in page memory but is not sent.

**Showing a result**
1. The result page reads the link from `useCheckedHash()`, the fragment `RoleGate` checked (see "Signing in" below), never from the address itself.
2. `decode()` checks it. If `ok` is false, the page shows "This link is incomplete or broken" (or, for `badVersion`, "This link was made with a different version of SBSI") and a "Start a new screen" button. It never shows a partial result.
3. If `ok` is true, it calls `screen(answers, burden)` and renders the route and total as the page heading, why that route (`whyRoute()`), the five ratings, the follow-up list, the triggers, and (KE mode) B1 and its note. B1 is passed to `screen()` only for a KE-mode link. Focus moves to the heading, so a screen reader announces the result. The follow-up list starts each question with "Ask the PBT:", except when a PBT officer is reading (the mockup always shows it). After "Copy link", a PBT officer is told to send the link to KE; KE and the pilot lead see "Link copied."
4. **Shared-result view (ticket 10).** `isSharedView()` in `result.ts`: a PBT-mode link read by a KE officer or the pilot lead. The page adds the banner "Result shared by a PBT officer", "Opened from a link sent by a PBT officer" next to the mode, and a B1 card saying B1 was not asked, with a "Continue in KE mode" button. The link cannot tell who made it, so a KE officer reading their own PBT self-check sees the same view. Copy link, Print and Start a new screen stay (the mockup hides them here; KE may want to print a shared result).
5. **Continue in KE mode (ticket 10).** The button goes to `continueHref()`: `/screen#v=1&m=pbt&a=...`, the 15 answers after `#` (never sent to Vercel), with no B1 or note. The KE form reads that fragment from `useCheckedHash()` and fills in the answers with `prefillFrom()` in `form.ts` (only a valid PBT-mode link fills anything; anything else gives an empty form). The answers stay editable, B1 is left to answer and focus moves to it. The form then takes the `#` part off the address, so Back from the result still gives an empty form (D4). A PBT officer who follows such a link is moved to `/screen?mode=pbt`, which drops it.
6. "Print" opens the browser's print dialog. The print styles in `globals.css` give one column on A4, hide the header, buttons and footer, keep the colours that carry meaning, and add "Printed on <date>", set just before each print.

**Signing in (demo)**
1. A page opened while signed out sends the officer to `/login?next=<path>`. `next` carries only the path and query (for example `/result` or `/screen?mode=pbt`), never the `#` fragment, because the query is sent to the server and the fragment holds answers. `next` must start with a single `/` and be one of the routes in section 3; anything else (such as `//other.site` or a full address) goes to `/`.
2. If the page had a fragment, `RoleGate` keeps it in the sign-in context (page memory) and puts it back on the address after sign-in. The move to `/login` and back is an in-app navigation, so page memory survives it. A refresh on the sign-in page loses the fragment: the officer opens the link again.
3. Choosing a demo officer sets the role in React context (page memory). Nothing is sent or stored, and a refresh or a typed address signs out.
4. Each page checks `access.ts` (section 12). A role that cannot open the page sees "Your role cannot open this screen". A PBT officer on `/screen` without `?mode=pbt` is moved to PBT mode instead. This is a demo of the rule, not a control. A page inside `RoleGate` reads the link only from `useCheckedHash()`, the fragment the gate checked, never from `window.location.hash`, so it cannot show a KE-mode result the gate has not checked (ticket 7 fix; `setup.test.ts` guards the result page).

**Language**
- The EN / BM choice lives in React context. It changes only the text shown, never the answers, the score or the link.
- Every visit starts in English. The choice holds while moving between pages and is not saved, so a refresh or an opened link starts in English again.

**Pilot dashboard**
1. The page starts with 12 sample applications from config, clearly labelled as samples.
2. The pilot lead loads a CSV file or pastes rows: `ref,project,pbt,answers,minutes,officer_route`. `answers` is 15 letters in question order (`y`, `n`, `u`, as in the share link). `officer_route` is `low` or `higher`. The browser reads a file with `File.text()`. Nothing is uploaded.
3. `parsePilotCsv()` keeps good rows and lists skipped lines. A good line has exactly 6 fields, a ref and a project, 15 letters, minutes as a plain number from 0 to 1,440, and `low` or `higher` (letters in any case). Blank lines, a header as the first line and Excel's byte order mark are ignored. `pilotFigures()` runs `screen()` on each row and works out the figures. "Decided by Not sure" means `screen()` gives a different route when every Not sure is read as No.
4. Text that gives no valid rows, a file that cannot be read, and a file over 1 MB or 2,000 rows all leave the figures on screen as they were. The pilot has 10 to 15 applications, so the limit only stops a wrong file from freezing the page.
5. Sample names have a BM version. Names from a file or pasted text are shown as written, in both languages.

**Net burden worksheet**
1. The page starts with the 5 sample steps in `config/burdenSample.ts`. The pilot lead edits, adds or removes steps, and `netBurden()` updates the totals. A box that is not a number from 0 to 1,000,000 counts as 0 and is marked; a blank box counts as 0.
2. "Fill from pilot dashboard" uses the median time and counts the dashboard shows: the 12 samples, or the CSV loaded or pasted in this visit. The worksheet says which. It writes the median screen time (hours, 3 decimal places) into "Complete the SBSI screen", and cases per year × the share with a Not sure, and × the share routed Low, into the follow-up and Low-exposure appraisal steps. The cases per year come from the screen step as typed and are never guessed. A renamed step still fills; a removed one is skipped and named.
3. The dashboard and the worksheet link to each other. The rows and the worksheet live in `providers.tsx`, so moving between them with these links keeps both. A typed address reloads the page and starts again with the samples (and signed out).
4. Nothing is saved. The pilot lead prints the page or copies the figures ("Copy figures": a tab-separated table that pastes into a spreadsheet). Sign-out clears the loaded rows and the worksheet.

**Sharing**
- "Copy link" copies `shareLink()`: the site's origin, `/result` and a fragment rebuilt with `encode()` from the decoded link. So the copy carries only what the result shows: unknown keys are dropped, and a PBT-mode link never carries B1 or a note. The origin comes from `siteOrigin()` in `RoleGate.tsx`, the one file that may read the address.
- The person who opens it gets the same result, because the same answers go through the same `screen()`.

## 6. Share link format

```
https://<app>.vercel.app/result#v=1&m=pbt&a=yynuynnnyuynnyn
https://<app>.vercel.app/result#v=1&m=ke&a=yynuynnnyuynnyn&b=1&n=Needs%20site%20survey
```

| Key | Meaning | Rule |
|---|---|---|
| `v` | Format version | Must be `1`. Bump it if the question list or order changes. Old versions are not decoded. |
| `m` | Mode | `ke` or `pbt` |
| `a` | Answers | Exactly 15 letters in config order: `y` Yes, `n` No, `u` Not sure |
| `b` | B1 flag | KE mode only: `1` or `0`. Required in KE mode, ignored in PBT mode. |
| `n` | B1 note | KE mode only, and only with `b=1`. URL-encoded, at most 280 characters after decoding. Optional. |

`encode()` writes the keys in the order above, and writes `b` and `n` only in KE mode. It writes `n` only when `b=1` and the note is not empty. It throws (a programming error, as with `screen()`) if the answers do not cover each question once, if KE mode has no B1 answer, or if the note is over 280 characters or is not valid text, so it never makes a link that `decode()` rejects. Characters are counted as a person sees them: an emoji or accented letter counts as 1.

`decode()` accepts the fragment with or without the leading `#`, and checks in this order, returning the first failure:

| Fragment | Result |
|---|---|
| Empty, or no `v` (a bare `v` without `=` counts as no `v`) | `missing` |
| A key appears twice, or a part has no `=` | `badFormat` |
| `v` is not `1` | `badVersion` (shows the different-version message) |
| `m` missing, or not `ke` / `pbt` | `badMode` |
| `a` missing, or not 15 characters | `badLength` |
| `a` has a letter other than `y`, `n`, `u` | `badLetter` |
| KE mode: `b` missing or not `0` / `1`; `n` with `b=0`; `n` over 280 characters or badly encoded | `badBurden` |
| PBT mode with `b` or `n` | Ignored, still `ok` |
| Unknown keys, empty parts (such as a trailing `&`) | Ignored, still `ok` |
| `n=` with nothing after it | Treated as no note, still `ok` |
| Capital letters in `a` or `m` (such as `Y` or `KE`) | Not accepted: `badLetter` / `badMode` |
| Anything else | `ok` |

**Why a fragment (`#`) and not a query string (`?`).** The part after `#` is never sent to the server. So the answers and the note never reach Vercel's request logs, and no third party sees them.

**Privacy note.** The link still sits in browser history and in whatever chat or email it is sent through. The form tells officers not to type names or personal details in the note.

## 7. Error handling

| What goes wrong | What the officer sees |
|---|---|
| Broken or edited link (any `decode()` failure except `badVersion`) | "This link is incomplete or broken." plus "Start a new screen" |
| Link from another version (`badVersion`) | "This link was made with a different version of SBSI." plus "Start a new screen" |
| Unknown page | The not-found page |
| Copy to clipboard fails (refused, or no clipboard as on plain http) | "Copy failed. Copy the link below." plus a box holding the clean link. Focus moves to the box, which selects the whole link |
| Role cannot open a page | "Your role cannot open this screen" and a link to the start page |
| Pilot CSV has bad rows | The good rows are shown, with "Skipped line N: wrong format." (the first 10 line numbers, then "and N more"). No valid rows: "No valid rows found. Check the format above. The figures shown have not changed." |
| Pilot file over 1 MB or 2,000 rows | "This file is too large for the dashboard (limit 1 MB or 2000 rows). Nothing was loaded." |
| Pilot file cannot be read | "This file could not be read. Save it as CSV text and try again. The figures shown have not changed." |
| Any unexpected error | A plain "Something went wrong" page (`src/app/error.tsx`), with no code on screen |

## 8. Outside services

| Service | Used for | Cost | Secrets |
|---|---|---|---|
| GitHub | Source code, pull requests | Free | None in the repo |
| Vercel | Build, preview links, production hosting | Free tier to start. Confirm the plan suits a government pilot. | None needed |

No paid API keys, no environment variables, no database credentials. `.env*` still goes in `.gitignore` before the first commit.

### A database, after the defence (not in v1)

v1 stores nothing by design (BRIEF "We store: nothing"; D1, D2). A database comes only with a real need, and never before 7 January 2027. It would end static export (D1) and D2 (answers would reach a server), add API routes and a secret on Vercel, and need a PDPA and KE data check first.

| Need | Best fit |
|---|---|
| Real sign-in with work-email codes (D7) | The sign-in service first (section 12). A database only if that service needs one, for example option B's users and sessions |
| KE wants a record of screens | Then a Postgres database such as Neon: answers, route and date only, never the B1 note (free text that could hold names), no personal data, after the PDPA check |
| Pilot figures kept between visits | Not worth it: print or copy the figures (D9) |

**Neon:** Affandi has a Neon account (free plan) with an empty project named `sbsi` in Singapore. It holds no tables or data, and nothing in the app or on Vercel connects to it: no credentials exist in the repo or the Vercel project. It is kept, unused, in case one of the needs above comes up.

## 9. Testing

| Layer | How | Where |
|---|---|---|
| `screen()` | Vitest unit tests (list in `BRIEF.md`, Part B), including the throw on incomplete answers | `src/test/screen.test.ts` |
| `encode()` / `decode()` | Vitest: round trip, every row of the table in section 6, note with special characters | `src/test/share.test.ts` |
| Form rules | Vitest: both wordings, progress and "Still to answer", note cleaning (spaces, broken symbols, the 280 cap), the exact link, B1 never in a PBT link | `src/test/form.test.ts` |
| Result rules | Vitest: which explanation goes under the route (including the `LOW_MAX` boundary), the copied link decodes to the same result and drops unknown keys and a PBT link's B1, copy failures never throw | `src/test/result.test.ts` |
| No storage | Vitest: no page, lib or config file uses browser storage or cookies | `src/test/setup.test.ts` |
| Config | Vitest: 15 unique IDs in order E1..L3, 3 per dimension, `altText` on exactly the 8 "lack" questions, `LOW_MAX` between 0 and 15, every question, help text, B1, dimension and `text.ts` label has EN and BM | `src/test/criteria.test.ts` |
| Access table | Vitest: each role opens exactly the pages in section 12, including PBT on an `m=ke` result (refused) and on KE-mode `/screen` (moved to PBT mode) | `src/test/access.test.ts` |
| `parsePilotCsv()` / `pilotFigures()` | Vitest: sample figures match a hand count, bad rows skipped, empty file | `src/test/pilot.test.ts` |
| `calibrate()` | Vitest: the samples' table matches a hand count and the dashboard at the configured `LOW_MAX`, false Low and false Higher counted apart, Not sure read as No, no rows | `src/test/calibrate.test.ts` |
| `netBurden()` / `fillFromPilot()` | Vitest: hours formula, net, the ≤ 0 boundary (including rounding), empty and zero values, bad boxes, Fill from the samples and from a CSV, removed or renamed steps, Copy figures | `src/test/burden.test.ts` |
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
README.md                what is here, how to run it
package.json, package-lock.json, tsconfig.json, eslint.config.mjs
docs/BRIEF.md            what and for whom
docs/ARCHITECTURE.md     this file
docs/TICKETS.md          the 14 tickets and their GitHub issues
docs/SBSI_MVP_Brief_v3.md  background, personas, manual net burden worksheet
next.config.ts           output: "export"
vercel.json              build settings, and the /mockups rewrite
vitest.config.ts
public/mockups/          the clickable mockup: index.html, and sbsi-mockups.html (an identical copy)
                         served at /mockups on Vercel (rewrite in vercel.json), at /mockups/index.html everywhere
src/
  app/
    layout.tsx           page shell and header (server component)
    providers.tsx        client component: sign-in, language, pilot data and worksheet context
    globals.css          styles, including print styles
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
    burdenSample.ts      5 sample worksheet steps (ticket 12)
  lib/
    types.ts
    screen.ts
    share.ts
    form.ts              form rules (ticket 8)
    result.ts            result page rules (ticket 9)
    pilot.ts
    burden.ts
  test/
    setup.test.ts        ticket 2 guards: static export, mockup in place
    screen.test.ts
    share.test.ts
    form.test.ts
    result.test.ts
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
| `/`, and `/screen?mode=pbt` | Yes | Yes | Yes |
| `/screen` in KE mode (with B1) | No: moved to `/screen?mode=pbt` | Yes | Yes |
| `/result` with a PBT-mode link (`m=pbt`), own or shared | Yes | Yes | Yes |
| `/result` with a KE-mode link (`m=ke`) | No: "Your role cannot open this screen" | Yes | Yes |
| `/pilot` (dashboard) | No | No | Yes |
| `/burden` (worksheet) | No | No | Yes |
| `/login` | Open to everyone | | |

A PBT-mode link carries only the officer's own answers, so the tool cannot tell "own" from "shared", and does not need to: any role may open it. The table lives in one config file (`src/config/access.ts`), next to the allow list, so a change is one edit.

### In the prototype, until the defence (D7)

The prototype copies the mockup's demo sign-in: `src/config/access.ts` holds the three demo officers and the table above, and a `RoleGate` component on each page applies it in the browser. The header and the sign-in page say "Demo sign-in". This keeps static export (D1) and adds no outside service.

### In the clickable mockup

`index.html` has a **Sign in** screen with an email step, a code step and one-click demo personas (Puan Aisyah, PBT officer; Encik Hafiz, KE officer; Puan Liyana, pilot lead). Locked tabs show a padlock, and opening one shows "Your role cannot open this screen". It is a **demo only**: no email is sent, any 6 digits work, and the role lives in page memory, so the page says so on screen. The mockup is public and static, so it must never look like real security.

### Real sign-in, after 7 January 2027

```
Browser --/login--> sign-in service (email code)  --> session cookie
Browser --any page--> Next.js proxy.ts: valid session? role allowed for this route?
                         no session  -> /login?next=<path and query only; the # fragment stays in the browser>
                         wrong role  -> "Your role cannot open this screen"
                         ok          -> static page, then everything runs in the browser as before
```

- **What changes.** Static export (D1) gives way to a normal Next.js build with one `proxy.ts` (Next.js 16's name for middleware; check the installed docs in `node_modules/next/dist/docs/` first), because a role check that only runs in the browser is not a check. Pages stay client components. `screen()`, `share.ts` and the URL-fragment link format do not change.
- **What does not change.** Answers and the B1 note stay in the `#` fragment, which the browser never sends, so the request check and the sign-in service never see them (D2 still holds). The return to a shared link after sign-in must bring the fragment back in the browser, as in the demo (section 5).
- **Roles.** Default role is PBT officer for any verified `.gov.my` email. KE officer and pilot lead come from an allow list in `src/config/access.ts`, reviewed by the pilot lead. Emails outside `.gov.my` are refused at sign-in.
- **Session.** An httpOnly, Secure cookie that lasts 8 hours. "Sign out" clears it.
- **Secrets.** The sign-in service's keys go in Vercel environment variables, never in the repo (`.env*` goes in `.gitignore`, as BRIEF Part C already says).

### Options for the sign-in service

| Option | Fit | Cost and effort | Watch out for |
|---|---|---|---|
| **A. Clerk** (recommended for the pilot) | Hosted email-code sign-in, ready-made screens, an allowlist/blocklist feature for `.gov.my`, roles in user metadata, works with the Next.js request check (`proxy.ts`) on Vercel | Free tier covers a pilot this size (check current limits). About 1 to 2 tickets. | Officer emails are held by a US company. Check this with KE before real officers sign in. |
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
| D7 | **Decided 3 December 2026:** until the defence (7 January 2027), the prototype has a labelled demo sign-in with three roles, run in the browser. Real sign-in with a work-email code (option A, or KE's own sign-in) comes after 7 January 2027, as separate work that is not one of the 14 tickets | Shows the panel how KE and PBT access would be separated, without a server, a database or an outside service before 31 December | The prototype protects nothing. Real sign-in later replaces static export with a request check (`proxy.ts`) and adds one outside service that holds officer emails |
| D8 | English and Bahasa Malaysia, all text in config | The mockup is already translated, and BM is the working language of many PBT officers | Every new label needs two texts |
| D9 | Pilot dashboard and net burden worksheet in the app, both in the browser with nothing saved | The panel expects the net burden calculated, and the pilot lead needs to calibrate `LOW_MAX`. Reading files in the browser keeps "nothing is stored" true | Figures are lost on refresh: print or copy them. If time runs short, the mockup's versions at `/mockups` are the fallback |

## 14. Brief items placed, and open points

Every story in `BRIEF.md` has a home: start (start page), demo sign-in (`/login` + `access.ts`), language (`text.ts` + switch), pilot dashboard (`/pilot` + `pilot.ts`), net burden worksheet (`/burden` + `burden.ts`), answering (form page), seeing the route and reasons (result page + `screen()`), the follow-up list (result page), B1 (form, KE mode), PBT self-check (`?mode=pbt`), sharing (`share.ts` + Copy link), printing (print styles in `globals.css`), the shared-result view and "Continue in KE mode" (result page + `isSharedView()` / `continueHref()` in `result.ts`, `prefillFrom()` in `form.ts`; decided and built in ticket 10: the 15 answers are filled in and stay editable, and only B1 is left to answer).

Open:
- **`LOW_MAX` after calibration.** Old links will re-score with the new value (D3). Confirm that is what KE wants.
- **Vercel plan** for a government pilot.
- **A database** only if KE wants a record of screens, or real sign-in needs one: see section 8.
