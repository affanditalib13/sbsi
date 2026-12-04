"use client";

// Applies the demo access table (src/config/access.ts) on one page, in the browser
// (ARCHITECTURE.md sections 5 and 12). A demo of the rule, not a control: it protects nothing.
//
//   signed out          -> /login?next=<path and query>; a "#" fragment is held in page memory
//   PBT on KE-mode form -> /screen?mode=pbt
//   role not allowed    -> "Your role cannot open this screen"
//   otherwise           -> the page

import { Suspense, useEffect, useSyncExternalStore } from "react";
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

// The address fragment, read after mount and on every change ("" while prerendering).
function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const getHash = () => window.location.hash;
const getServerHash = () => "";
const noSubscribe = () => () => {};

function Gate({ route, children }: Props) {
  const { user, holdFragment } = useSignIn();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const hash = useSyncExternalStore(subscribeHash, getHash, getServerHash);
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);

  let mode: Mode | null = null;
  if (route === "/screen") mode = search.get("mode") === "pbt" ? "pbt" : "ke";
  if (route === "/result") {
    const d = decode(hash);
    mode = d.ok ? d.value.mode : null;
  }

  const decision = decide(user?.role ?? null, route, mode);
  const query = search.toString();

  useEffect(() => {
    if (decision.kind === "signIn") {
      // Read the fragment straight from the address: it may be newer than the render.
      holdFragment(route, window.location.hash);
      router.replace(loginHref(pathname, query));
    } else if (decision.kind === "toPbtMode") {
      router.replace("/screen?mode=pbt");
    }
  }, [decision.kind, holdFragment, route, pathname, query, router]);

  // Nothing until mounted: the prerendered page is always "signed out", and the fragment is
  // only known in the browser.
  if (!mounted) return null;
  if (decision.kind === "open") return <>{children}</>;
  if (decision.kind === "refuse") return <Refused openTo={decision.openTo} />;
  return null;
}

function Refused({ openTo }: { openTo: readonly Role[] }) {
  const { t } = useLang();
  const { user, signOut } = useSignIn();
  if (!user) return null;

  return (
    <div className="err" role="alert">
      <h1>{t("dn_h")}</h1>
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
