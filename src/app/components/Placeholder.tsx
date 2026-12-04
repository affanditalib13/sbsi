"use client";

// Ticket 7: stands in for a screen that a later ticket builds, so the demo sign-in and the
// access table can be tried on every route. Each later ticket deletes its own placeholder page.

import { useLang } from "../providers";
import type { TextKey } from "@/config/text";

export function Placeholder({ title, ticket, children }: { title: TextKey; ticket: number; children?: React.ReactNode }) {
  const { t } = useLang();
  return (
    <div className="msg">
      {children}
      <h1>{t(title)}</h1>
      <p className="lede">{t("stub_p", { n: ticket })}</p>
      <p>
        <a href="/mockups/index.html">{t("foot_mockup")}</a>
      </p>
    </div>
  );
}
