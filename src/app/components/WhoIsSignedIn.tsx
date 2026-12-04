"use client";

// Header: the signed-in demo role, labelled "Demo sign-in", and "Sign out" (ARCHITECTURE.md section 3).

import { usePathname, useRouter } from "next/navigation";
import { GATED_ROUTES } from "@/config/access";
import { useLang, useSignIn } from "../providers";

export function WhoIsSignedIn() {
  const { t } = useLang();
  const { user, signOut } = useSignIn();
  const router = useRouter();
  const pathname = usePathname();
  if (!user) return null;

  const onSignOut = () => {
    signOut();
    // On a gated page, RoleGate now sees "signed out" and goes to /login?next=<this page>, as for
    // any signed-out visit. Pushing /login here as well would race with it.
    if (pathname !== "/login" && !(GATED_ROUTES as readonly string[]).includes(pathname)) router.replace("/login");
  };

  return (
    <div className="who">
      <span className="rp">{t("demo_badge")}</span>
      <span>{t(`role_${user.role}`)}</span>
      <button type="button" onClick={onSignOut}>
        {t("who_out")}
      </button>
    </div>
  );
}
