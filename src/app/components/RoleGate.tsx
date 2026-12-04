"use client";

// Applies the demo access table (src/config/access.ts) on one page, in the browser
// (ARCHITECTURE.md sections 5 and 12). A demo of the rule, not a control: it protects nothing.
//
//   signed out          -> /login?next=<path and query>; a "#" fragment is held in page memory
//   PBT on KE-mode form -> /screen?mode=pbt
//   role not allowed    -> "Your role cannot open this screen"
//   otherwise           -> the page

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { GatedRoute } from "@/config/access";
import { decide, loginHref } from "@/lib/access";
import { decode } from "@/lib/share";
import type { Mode, Role } from "@/lib/types";
import { useLang, useSignIn } from "../providers";

type Props = { route: GatedRoute; children: React.ReactNode };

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

  // The address fragment, read in an effect, after the page is on screen. Reading it during the
  // first render is too early: after an in-app move such as /login -> /result#..., Next.js updates
  // the address only when the new page commits, so the first render would see the old address
  // and could show a KE-mode result to a PBT officer for a frame. null = not read yet.
  const [hash, setHash] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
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
  if (decision.kind === "open") return <>{children}</>;
  if (decision.kind === "refuse") return <Refused openTo={decision.openTo} />;
  return null;
}

function Refused({ openTo }: { openTo: readonly Role[] }) {
  const { t } = useLang();
  const { user, signOut } = useSignIn();
  // Move focus to the heading, so a screen reader announces that the screen changed.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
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
