"use client";

// Applies the demo access table (src/config/access.ts) on one page, in the browser
// (ARCHITECTURE.md sections 5 and 12). A demo of the rule, not a control: it protects nothing.
//
//   signed out          -> /login?next=<path and query>; a "#" fragment is held in page memory
//   PBT on KE-mode form -> /screen?mode=pbt
//   role not allowed    -> "Your role cannot open this screen"
//   otherwise           -> the page

import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { GatedRoute } from "@/config/access";
import { decide, loginHref } from "@/lib/access";
import { decode } from "@/lib/share";
import type { Mode, Role } from "@/lib/types";
import { useLang, useSignIn } from "../providers";

type Props = { route: GatedRoute; children: React.ReactNode };

// The "#" fragment that the gate checked. A page inside the gate (the result page, tickets 9
// and 10) must read its link from useCheckedHash(), never from window.location.hash, so it can
// only ever show the link the gate allowed for this role.
const CheckedHash = createContext<string | null>(null);

/** The "#" fragment RoleGate checked for this role, with its "#". Only inside an open RoleGate. */
export function useCheckedHash(): string {
  const h = useContext(CheckedHash);
  if (h === null) throw new Error("useCheckedHash must be used inside an open <RoleGate>");
  return h;
}

/**
 * The site's origin (such as https://sbsi-nine.vercel.app), for the result page's "Copy link".
 * Lives here because only this file may read the address. It returns the origin only, never
 * the path or the "#" part: the link itself is rebuilt from the checked fragment (lib/result.ts).
 */
export function siteOrigin(): string {
  return window.location.origin;
}

export function RoleGate(props: Props) {
  // useSearchParams needs a Suspense boundary in a static export.
  return (
    <Suspense fallback={null}>
      <Gate {...props} />
    </Suspense>
  );
}

function Gate({ route, children }: Props) {
  const { user, holdFragment } = useSignIn();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  // The address fragment, read after each commit, before the browser paints. Reading it during
  // render is too early: after an in-app move such as /login -> /result#..., or a Next.js move
  // from one result link to another on the same page, Next.js updates the address only when
  // that render commits, so a render would see the old address and could show a KE-mode result
  // to a PBT officer. A layout effect runs after Next.js has updated the address and before
  // paint, and a change re-renders at once, so no frame shows the old decision. Re-read after
  // every commit (no dependency list) because a Next.js move fires no "hashchange" event.
  // This relies on Next.js re-rendering the gate on a move that changes only the "#" part. That
  // is not documented: it was found by reading Next.js 16's source (app-router.js memoises
  // useSearchParams on the full address, "#" included) and confirmed in a browser. After any
  // Next.js upgrade, check it by hand on the built site: sign in as the demo PBT officer on
  // /result#v=1&m=pbt&a=nnnnnnnnnnnnnnn, then run in the browser console
  //   window.next.router.push("/result#v=1&m=ke&a=nnnnnnnnnnnnnnn&b=0")
  // The page must show "Your role cannot open this screen".
  // null = not read yet.
  const [hash, setHash] = useState<string | null>(null);
  // The lint rules below are switched off on purpose: this effect copies an outside value (the
  // address) into state before paint, and the equality check stops it after one extra render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const now = window.location.hash;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (now !== hash) setHash(now);
  });
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);

  let mode: Mode | null = null;
  if (route === "/screen") mode = search.get("mode") === "pbt" ? "pbt" : "ke";
  if (route === "/result") {
    const d = decode(hash ?? "");
    mode = d.ok ? d.value.mode : null;
  }

  const decision = decide(user?.role ?? null, route, mode);
  const query = search.toString();
  const ready = hash !== null;

  useEffect(() => {
    if (!ready) return;
    if (decision.kind === "signIn") {
      holdFragment(route, window.location.hash);
      router.replace(loginHref(pathname, query));
    } else if (decision.kind === "toPbtMode") {
      router.replace("/screen?mode=pbt");
    }
  }, [ready, decision.kind, holdFragment, route, pathname, query, router]);

  // Nothing until the fragment has been read: the prerendered page is always "signed out", and
  // the fragment is only known in the browser, after the page commits.
  if (!ready) return null;
  if (decision.kind === "open") return <CheckedHash.Provider value={hash}>{children}</CheckedHash.Provider>;
  if (decision.kind === "refuse") return <Refused openTo={decision.openTo} />;
  return null;
}

function Refused({ openTo }: { openTo: readonly Role[] }) {
  const { t } = useLang();
  const { user, signOut } = useSignIn();
  // Move focus to the heading, so a screen reader announces that the screen changed.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  if (!user) return null;

  return (
    <div className="err">
      <h1 ref={heading} tabIndex={-1}>
        {t("dn_h")}
      </h1>
      <p>
        {t("dn_p", {
          r: t(`role_${user.role}`),
          list: openTo.map((r) => t(`role_${r}`)).join(", "),
        })}
      </p>
      <p className="note">{t("dn_demo")}</p>
      <div className="row">
        <Link className="btn pri" href="/">
          {t("dn_back")}
        </Link>
        {/* Signing out is enough: the gate then sends the officer to sign-in and back here. */}
        <button className="btn" type="button" onClick={signOut}>
          {t("dn_sw")}
        </button>
      </div>
    </div>
  );
}
