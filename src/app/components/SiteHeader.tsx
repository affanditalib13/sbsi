"use client";

import Link from "next/link";
import { useLang } from "../providers";
import { LangSwitch } from "./LangSwitch";
import { SkipLink } from "./SkipLink";
import { WhoIsSignedIn } from "./WhoIsSignedIn";

export function SiteHeader() {
  const { t } = useLang();
  return (
    <header className="top">
      <SkipLink />
      <div className="wrap brand">
        <Link href="/" className="home">
          <svg className="crest" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="19" fill="#e6f5c8" />
            <path d="M20 7c7 5 9 12 6 19-2 4-5 6-6 7-1-1-4-3-6-7-3-7-1-14 6-19z" fill="#00463c" />
            <path d="M20 12v20" stroke="#e6f5c8" strokeWidth="1.6" />
            <path d="M20 20l4-3M20 25l-4-3" stroke="#e6f5c8" strokeWidth="1.4" />
          </svg>
          <span>
            <b>{t("app_name")}</b>
            <small>{t("brand")}</small>
          </span>
        </Link>
        <div className="tools">
          <LangSwitch />
          <WhoIsSignedIn />
        </div>
      </div>
    </header>
  );
}
