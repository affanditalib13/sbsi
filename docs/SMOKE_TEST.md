# SMOKE TEST: phone, keyboard, accessibility (ticket 13)

The record for ticket 13 (issue #15): the 11 "Done means" checks and the smoke test (`BRIEF.md` Part A and C7), on a phone and a laptop, plus a keyboard-only run and an accessibility check.

**Standard:** WCAG 2.2 AA.
**Who ran what:** the agent checked the Vercel preview with scripts before merging, and production after the merge. The plan was for Affandi to repeat the production checks on a real phone and laptop and to do a VoiceOver pass. Those were not done. The agent ran the production checks with the scripts, and on 5 December Affandi chose to close the ticket with the person-only checks noted as not done (section 6).

## 1. Done means and smoke test

Preview: `sbsi-git-claude-ticket-13-a11y-smoke-cps-sc.vercel.app`, 5 December 2026. The agent has no real phone. Its "phone" is Chrome emulating a Pixel 7 (screen size, touch, phone browser). The laptop is Chrome at 1280 × 800. "Another browser" (check 4) is a fresh browser profile with nothing in its memory. The production column is the agent's run with the same scripts. No real phone was used (section 6).

The agent's checks are Playwright scripts in `scripts/smoke/`, with their own `package.json`, so the app does not install them (see `scripts/smoke/README.md`). Anyone can re-run them on production or a preview. The production column is `npm run all -- https://sbsi-nine.vercel.app` on 5 December 2026 after PR #42: all three scripts passed, including the keyboard run (section 2) and all 192 accessibility combinations (section 3). It is not a real phone. The https redirect in C7.1 was checked with `curl -I http://sbsi-nine.vercel.app/` (308 to `https://`).

| # | Check | Preview, phone (emulated) | Preview, laptop | Production, 5 Dec (agent: emulated phone / laptop) |
|---|---|---|---|---|
| 1 | KE mode, all No: total 0, all dimensions Low, Low exposure | Pass | Pass | Pass / Pass |
| 2 | E1 to E3 Yes, rest No: total 3, Energy High, Higher exposure | Pass | Pass | Pass / Pass |
| 3 | Two Not sure: both in the follow-up list | Pass | Pass | Pass / Pass |
| 4 | Copy link, open in another browser: same result | Pass | Pass | Pass / Pass |
| 5 | `?mode=pbt`: no B1, same score and route | Pass | Pass | Pass / Pass |
| 6 | Break the link by hand: error message, no result | Pass | Pass | Pass / Pass |
| 7 | Signed out, any page: demo sign-in first, then that page | Pass | Pass | Pass / Pass |
| 8 | PBT officer: PBT mode only; KE result, dashboard and worksheet refused | Pass | Pass | Pass / Pass |
| 9 | BM on every page: all text changes, answers and result stay | Pass | Pass | Pass / Pass |
| 10 | Pilot lead loads a CSV: figures update, nothing on the network | Pass | Pass | Pass / Pass |
| 11 | Worksheet: figures update; "Fill from pilot dashboard" says which data | Pass | Pass | Pass / Pass |
| C7.1 | Opens over https on a phone and a laptop | Pass (emulated) | Pass | Pass / Pass; `http://` gives 308 to `https://` |
| C7.3 | Made-up address: friendly "Page not found" | Pass | Pass | Pass / Pass |
| C7.4 | Nothing sent anywhere after the page loads | Pass with exceptions, see note | Pass with exceptions, see note | Pass with exceptions: same-site prefetch only, no Vercel toolbar / same |

**How to do check 4 on a real phone (when repeating by hand):** after "Copy link", paste the link in a message to yourself (email or WhatsApp) and open it on the laptop, or open it in a second browser on the phone.

**Reading the network tab (C7.4 and check 10):**
- Next.js fetches this site's own page files when a link comes into view (prefetching), so the next page opens faster. They show as `GET` or `HEAD` requests to the same address, such as `screen.txt` or `HEAD /screen`. They carry no data.
- Loading a CSV on the dashboard sends no request at all.
- What would fail: any request to another address, or any `POST`.
- So the network tab is not literally empty. Preview and production pass on the reading "no data sent anywhere". Affandi has not yet confirmed that reading (section 6). If the tab must be empty, prefetching can be turned off on the links, which is a separate change.
- On preview links only, Vercel adds its own toolbar, which loads `vercel.live/.../feedback.js`. It is not part of the app and is not on production. It can be turned off for previews in the Vercel project settings if it gets in the way.

## 2. Keyboard only (no mouse)

Run on the preview, and again on production on 5 December, at 1280, 375 and 320 px wide (phone widths emulated). Both passed. Every Tab stop had a visible focus ring and scrolled into view.

| Step | Result |
|---|---|
| First Tab on any page is "Skip to main content"; Enter moves focus past the header | Pass |
| Sign in with a demo officer button | Pass |
| Answer all 15 questions and B1: Tab into each question, arrow keys choose | Pass |
| "Clear answers": asks first, focus on Cancel; Escape closes it, focus back on "Clear answers", answers kept | Pass |
| "See result": focus moves to the result heading, so a screen reader reads the result | Pass |
| Result page Tab order: Continue in KE mode (only when KE opens a result shared by a PBT officer), Copy link, Print, Start a new screen, footer | Pass |
| "Copy link" announces "Link copied." | Pass |
| The skip link on the result page keeps the result (the `#` part of the address is untouched) | Pass |
| EN/BM switch by keyboard: result stays; the page language changes to `ms` | Pass |

## 3. Accessibility and phone layout

Checked with axe (WCAG 2.0, 2.1 and 2.2 A and AA rules, plus best practice).

**Screens checked:** sign-in, not found, start, form (KE empty, KE with the B1 note, PBT), result (KE, PBT, broken link), "Your role cannot open this screen", dashboard and worksheet.

**Conditions:** 320, 375, 768 and 1280 px wide, EN and BM, light and dark: 192 combinations, on the preview and again on production on 5 December. All passed.

| Check | Result |
|---|---|
| axe violations | None |
| Content wider than the screen (no sideways scrolling at 320 px) | None. The dashboard and worksheet tables scroll inside their own box, which can be reached by keyboard |
| Tap targets under 24 × 24 px | None after this ticket. The dashboard's file input is hidden; its visible "Load pilot file" button is the target |
| Page language | `en` or `ms`, following the switch |
| Tab title | Each page has its own title, in EN or BM |
| Screen reader (VoiceOver, iPhone Safari) | Not done (section 6) |

## 4. Fixed in this ticket

- **Skip link** on every page (WCAG 2.4.1).
  - It moves focus itself, instead of being a plain `#main` link.
  - On `/result` and `/screen` the `#` part of the address holds the answers. A plain `#main` link turned a valid result into "This link is incomplete or broken".
- **Tab titles:** every page had the same English title (WCAG 2.4.2). Each page now has its own, in EN or BM.
- **"Still to answer" buttons** (E1, L1, ...) were about 18 px wide on a phone. They are now at least 24 px (WCAG 2.5.8).

## 5. Looked at and left as they are

- **Dashboard bar labels show only the application reference or question ID.** The full name or question is in a tooltip, which touch and keyboard users cannot open.
  - Screen readers get the full text.
  - The names are also in the applications table on the same page.
  - Not a WCAG failure. Changing it would change the dashboard design, so it stays for now.
- **Tab title on the "Your role cannot open this screen" and "Something went wrong" views** is the title of the page asked for (for example "Pilot dashboard | SBSI"). The heading on the page says what happened.
- **Small text:** the role pill in the header is 12 px, and the printed pages use 11 to 12 px. WCAG sets no minimum size, and the text passes contrast.
- **The `/mockups` page** is out of scope (`AGENTS.md`: leave it as it is). It is linked from the footer and holds sample data only.
- **Print** was not part of this check. Print styles came with ticket 9.

## 6. Not done when the ticket closed (5 December 2026)

Affandi asked to close ticket 13 with these noted, not done:

- **Real phone.** Every "phone" result here is Chrome emulating a Pixel 7. No real iPhone or Android phone was used.
- **VoiceOver pass** on iPhone Safari. The scripts check the things a screen reader relies on (labels, headings, focus moves, announcements, page language), but no one listened to the app with a screen reader, and the scripts are not a substitute for that.
- **C7.4 reading** "no data sent anywhere" (the network-tab note in section 1): not yet confirmed by Affandi.
- **Draft BM text** from this ticket: "Langkau ke kandungan utama" (skip link) and "Keputusan saringan" (result tab title). Not yet checked by a native speaker. Both are listed in `NOT_IN_MOCKUP` in `src/config/text.ts`.

Any of these can still be done later. A problem found then goes in a new issue.
