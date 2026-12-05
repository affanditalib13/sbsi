"use client";

// The browser tab title for the page shown, in the chosen language (WCAG 2.4.2). Pages are
// client components and the title must follow the EN/BM switch, so it cannot come from Next.js
// metadata. React puts this <title> in the document head (the way the Next.js docs suggest for
// client components), and it is in the exported HTML too, before any script runs.

import { usePathname } from "next/navigation";
import { pageTitleKey } from "@/lib/title";
import { useLang } from "../providers";

export function PageTitle() {
  const pathname = usePathname();
  const { t } = useLang();
  const key = pageTitleKey(pathname);
  const app = t("app_name");
  const page = key ? t(key) : null;
  // "Sign in to SBSI" already names the app, so it is not repeated after it.
  const title = page === null ? `${app}: ${t("brand")}` : page.includes(app) ? page : `${page} | ${app}`;
  return <title>{title}</title>;
}
