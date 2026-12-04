"use client";

import { useLang } from "../providers";

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="wrap">
        {/* A plain <a>: the mockup is a static file, not a Next.js page. */}
        <a href="/mockups/index.html">{t("foot_mockup")}</a>
      </div>
    </footer>
  );
}
