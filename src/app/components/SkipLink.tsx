"use client";

import { useLang } from "../providers";

// First stop for the Tab key, so keyboard users can pass the header (WCAG 2.4.1).
// It moves focus itself and never follows "#main": on /result and /screen the "#" part of the
// address holds the answers, so changing it would replace the result or the filled-in form.
export function SkipLink() {
  const { t } = useLang();
  return (
    <a
      className="skip"
      href="#main"
      onClick={(e) => {
        e.preventDefault();
        const main = document.getElementById("main");
        main?.focus({ preventScroll: true });
        main?.scrollIntoView();
      }}
    >
      {t("skip")}
    </a>
  );
}
