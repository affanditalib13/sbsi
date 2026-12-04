// The demo sign-in rules: who may open which screen, where to go after sign-in, and the email
// and code steps. Pure: no React, no browser APIs. Data lives in src/config/access.ts.
//
// A demo of the rules, not a control (decision D7): it runs in the browser and protects nothing.

import { ACCESS, DEFAULT_ROLE, DEMO_ALLOW_LIST, GATED_ROUTES, type GatedRoute, type Screen } from "../config/access";
import type { Mode, Role } from "./types";

/**
 * Which screen of the access table a route is. `mode` is the mode of the form (`?mode=pbt` or not)
 * or of the result link (`m=`). A result whose link does not decode has no mode: it counts as a
 * PBT-mode result, because every role may see the "link is broken" message.
 */
export function screenOf(route: GatedRoute, mode: Mode | null): Screen {
  switch (route) {
    case "/":
      return "start";
    case "/screen":
      return mode === "pbt" ? "screenPbt" : "screenKe";
    case "/result":
      return mode === "ke" ? "resultKe" : "resultPbt";
    case "/pilot":
      return "pilot";
    case "/burden":
      return "burden";
  }
}

export type Decision =
  | { kind: "signIn" } // signed out: go to /login?next=...
  | { kind: "open" }
  | { kind: "toPbtMode" } // a PBT officer on the KE-mode form: move to /screen?mode=pbt
  | { kind: "refuse"; openTo: readonly Role[] }; // "Your role cannot open this screen"

/** What a page does for this role (null = signed out) on this route and mode. */
export function decide(role: Role | null, route: GatedRoute, mode: Mode | null): Decision {
  if (role === null) return { kind: "signIn" };
  const screen = screenOf(route, mode);
  const openTo = ACCESS[screen];
  if (openTo.includes(role)) return { kind: "open" };
  if (screen === "screenKe" && ACCESS.screenPbt.includes(role)) return { kind: "toPbtMode" };
  return { kind: "refuse", openTo };
}

function isGatedRoute(path: string): path is GatedRoute {
  return (GATED_ROUTES as readonly string[]).includes(path);
}

/**
 * Where to go after sign-in, from the `next` query value. Only the path and query of one of the
 * gated routes is kept; the "#" fragment is always dropped (it holds answers and never goes in
 * the sign-in address). Anything else, such as `//other.site`, a full address or `/login`,
 * gives "/" (ARCHITECTURE.md section 5).
 */
export function safeNext(next: string | null | undefined): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  let url: URL;
  try {
    url = new URL(next, "https://sbsi.invalid");
  } catch {
    return "/";
  }
  if (url.origin !== "https://sbsi.invalid" || !isGatedRoute(url.pathname)) return "/";
  return url.pathname + url.search;
}

/** The sign-in address for a page opened while signed out. Path and query only, never the fragment. */
export function loginHref(pathname: string, search: string): string {
  const q = search && search !== "?" ? (search.startsWith("?") ? search : `?${search}`) : "";
  const next = safeNext(pathname + q);
  return next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`;
}

/** Problem with the email step, as a text.ts key, or null when it looks like a .gov.my address. */
export function emailProblem(email: string): "li_empty" | "li_bad" | "li_gov" | null {
  const v = email.trim().toLowerCase();
  if (v === "") return "li_empty";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "li_bad";
  if (!v.endsWith(".gov.my")) return "li_gov";
  return null;
}

/** Demo role for an email: from the demo allow list, otherwise PBT officer. */
export function roleForEmail(email: string): Role {
  const v = email.trim().toLowerCase();
  return Object.hasOwn(DEMO_ALLOW_LIST, v) ? DEMO_ALLOW_LIST[v] : DEFAULT_ROLE;
}

/** The demo code step: any 6 digits work. Nothing is checked or sent. */
export function isDemoCode(code: string): boolean {
  return /^\d{6}$/.test(code.replace(/\s/g, ""));
}

/** A shared link's "#" fragment, held in page memory while the officer signs in. */
export type HeldFragment = { path: string; fragment: string } | null;

/**
 * The held fragment after a page asks to hold `fragment` for `path`. An empty fragment for the
 * same path keeps what is held, so a second run of the page's effect, after the address has
 * already moved to /login, cannot wipe the answers. Sign-out and sign-in clear it.
 */
export function holdNext(prev: HeldFragment, path: string, fragment: string): HeldFragment {
  if (fragment && fragment !== "#") return { path, fragment };
  return prev && prev.path === path ? prev : null;
}

/** The fragment to put back after sign-in on `path`: only one held for that same page. */
export function heldFor(held: HeldFragment, path: string): string {
  return held && held.path === path ? held.fragment : "";
}
