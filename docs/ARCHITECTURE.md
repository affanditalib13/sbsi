# ARCHITECTURE: SBSI

How SBSI is put together: which parts exist, what runs where, and how data moves. It answers the "how" for `BRIEF.md`, which says the "what" and "for whom". If the two disagree, `BRIEF.md` wins and this file gets fixed.

Following *Build With Me* (2.1, 2.2, 4.3): start with the fewest parts that do the job, and add one only when you can say what it is for.

---

## 1. The system on one page

```
                 GitHub (code)  --push-->  Vercel (build + host static files on its CDN)
                                                        |
                                                        | HTML, JS, CSS only
                                                        v
   KE officer / PBT officer  ---->  Browser  ===================================
                                    |  Form page (/)                            |
                                    |    answers held in React state            |
                                    |    -> encode() -> /result#v=1&a=...       |
                                    |  Result page (/result)                    |
                                    |    decode() -> screen() -> render         |
                                    =============================================
                                    Everything after page load runs here.
                                    No request ever carries answers.
```

| Part | What it is for SBSI | Used? |
|---|---|---|
| Client | The officer's browser, phone or laptop | Yes. All logic runs here. |
| Web (front end) | Two Next.js pages: the form and the result | Yes |
| Server | Server code that runs on each request | **No** in v1. Only if real sign-in is chosen (D7): middleware that checks the session and role before a page is served. Never sees answers. |
| Database | Where facts are stored | **No.** Nothing is stored. |
| Storage | Files such as uploads | **No** |
| Third parties | Other companies' services the app calls | **No** in v1. Only if real sign-in is chosen (D7): one sign-in service, which holds officer emails and roles, never answers. |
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

**Build-time only:** Vercel runs `next build` and publishes the output as static files. We use Next.js **static export** (`output: "export"` in `next.config.ts`), so there are no Vercel Functions, no API routes and no server components that read requests.

**Why that is safe here.** The book's rule is "nothing in the browser is a security control". SBSI has nothing to protect on a server: no accounts, no money, no stored data. The result is advisory. The share link carries the **answers**, never the score, so the result is always recomputed from the answers. Editing a link by hand is the same as answering differently, and KE can see every answer on the result page.

## 3. Pages

| Route | File | What it does |
|---|---|---|
| `/` | `src/app/page.tsx` | The form. Reads `?mode=pbt` to choose the mode. Shows 15 questions grouped by dimension, plus B1 in KE mode. "See result" is disabled until every required answer is given. |
| `/` with `?mode=pbt` | same | PBT self-check mode. B1 is not rendered. A banner says which mode is active. |
| `/result` | `src/app/result/page.tsx` | Reads the answers from the URL fragment, decodes them, runs `screen()`, shows the result. Has "Copy link", "Print" and "Start a new screen" buttons. |
| not found | `src/app/not-found.tsx` | A friendly "page not found" with a link back to the form. |

Both pages are client components (`"use client"`). The `?mode` read uses `useSearchParams`, which must sit inside a `<Suspense>` boundary for static export.

## 4. Modules and which way they depend

```
src/config/criteria.ts   <-- data only: questions, dimensions, LOW_MAX
        ^
src/lib/types.ts         <-- types only
        ^
src/lib/screen.ts        <-- pure scoring, imports config + types
src/lib/share.ts         <-- pure encode/decode, imports config + types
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
  { id: "energy",    label: "Energy" },
  { id: "water",     label: "Water" },
  { id: "waste",     label: "Waste" },
  { id: "climate",   label: "Climate" },
  { id: "lifecycle", label: "Life-cycle cost" },
] as const;

export const QUESTIONS: Question[] = [
  { id: "E1", dimension: "energy", text: "Will it use a lot of electricity or fuel when running?",
    help: "It adds a facility or equipment with continuous power or fuel demand." },
  { id: "E2", dimension: "energy", text: "Does the proposal lack an energy-saving measure?",
    altText: "Is an energy-saving measure missing from the proposal?",
    help: "No efficiency measure is stated." },
  // ... all 15, in the fixed order E1..L3. The order is part of the share-link format.
];

export const BURDEN_QUESTION =
  "Did this screen require information that KE does not already collect at intake?";
```

### Types (`src/lib/types.ts`)

```ts
export type Dimension = "energy" | "water" | "waste" | "climate" | "lifecycle";
export type AnswerValue = "yes" | "no" | "notSure";
export type Rating = "Low" | "Moderate" | "High";
export type Mode = "ke" | "pbt";
export type Route = "Low exposure" | "Higher exposure";

export interface Question {
  id: string; dimension: Dimension; text: string; altText?: string; help: string;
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
```

## 5. Data flow

**Filling in the form**
1. The page reads `?mode` and decides KE or PBT.
2. Answers live in React state (`useState`) on the form page. They are not saved anywhere. A refresh clears them (see decision D4).
3. When all answers are in, "See result" calls `encode()` and navigates to `/result#<fragment>`.

**Showing a result**
1. The result page reads `window.location.hash` after it mounts.
2. `decode()` checks it. If `ok` is false, the page shows "This link is incomplete or broken" and a "Start a new screen" button. It never shows a partial result.
3. If `ok` is true, it calls `screen(answers, burden)` and renders the total, route, five ratings, triggers, follow-up list, and (KE mode) B1 and its note.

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

**Why a fragment (`#`) and not a query string (`?`).** The part after `#` is never sent to the server. So the answers and the note never reach Vercel's request logs, and no third party sees them. This is a change from the `?` example in `BRIEF.md`, which said the format could be improved.

**Privacy note.** The link still sits in browser history and in whatever chat or email it is sent through. The form tells officers not to type names or personal details in the note.

## 7. Error handling

| What goes wrong | What the officer sees |
|---|---|
| Broken or edited link | "This link is incomplete or broken." plus "Start a new screen" |
| Link from an older version | "This link was made with an older version of SBSI." plus "Start a new screen" |
| Unknown page | The not-found page |
| Copy to clipboard fails | "Copy failed. Select the address bar and copy it." |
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
| Config | Vitest: 15 unique IDs, 3 per dimension, `LOW_MAX` between 0 and 15 | `src/test/criteria.test.ts` |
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
BRIEF.md                 what and for whom
ARCHITECTURE.md          this file
next.config.ts           output: "export"
vitest.config.ts
src/
  app/
    layout.tsx           page shell, print styles
    page.tsx             form
    result/page.tsx      result
    not-found.tsx
    error.tsx
    components/          QuestionGroup, ModeBanner, DimensionRatings, FollowUpList, CopyLinkButton
  config/criteria.ts
  lib/
    types.ts
    screen.ts
    share.ts
  test/
    screen.test.ts
    share.test.ts
    criteria.test.ts
```

## 12. Sign-in and roles

Roles and the rules officers see are in `BRIEF.md` ("Sign-in and roles"). This section is the how.

### Who can open what

| Route | PBT officer | KE officer | Pilot lead |
|---|---|---|---|
| `/` and `/result`, PBT self-check | Yes | Yes | Yes |
| `/` in KE mode (with B1) | No: the form is locked to PBT mode | Yes | Yes |
| `/result` from a shared PBT link | No | Yes | Yes |
| `/pilot` (dashboard) | No | No | Yes |
| `/burden` (worksheet) | No | No | Yes |
| `/login` | Open to everyone | | |

The table lives in one config file (`src/config/access.ts`), next to the allow list, so a change is one edit.

### In the clickable mockup (now)

`index.html` has a **Sign in** screen with an email step, a code step and one-click demo personas (Puan Aisyah, PBT officer; Encik Hafiz, KE officer; Puan Liyana, pilot lead). Locked tabs show a padlock, and opening one shows "Your role cannot open this screen". It is a **demo only**: no email is sent, any 6 digits work, and the role lives in page memory, so the page says so on screen. The mockup is public and static, so it must never look like real security.

### In the real prototype (if D7 says yes)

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
| D7 | **Proposed, to decide:** sign-in with a work-email code and three roles, mockup first, real sign-in (option A) only if there is time before 31 December | Shows how KE and PBT access would be separated, without adding a database | Real sign-in replaces static export with middleware and adds one outside service that holds officer emails |

## 14. Brief items placed, and open points

Every story in `BRIEF.md` has a home: answering (form page), seeing the route and reasons (result page + `screen()`), the follow-up list (result page), B1 (form, KE mode), PBT self-check (`?mode=pbt`), sharing (`share.ts` + Copy link), printing (print styles in `layout.tsx`).

Open:
- **Continue in KE mode.** When KE opens a PBT link, B1 is empty. Proposed: a button on the result page that opens `/#<fragment>` in KE mode with the 15 answers pre-filled, asking only B1. Decide during the PBT mode ticket.
- **`LOW_MAX` after calibration.** Old links will re-score with the new value (D3). Confirm that is what KE wants.
- **Vercel plan** for a government pilot.
