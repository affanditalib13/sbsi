"use client";

import Link from "next/link";
import { useLang } from "./providers";

// Any unexpected error in a page (ARCHITECTURE.md section 7). No code or message on screen.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { t } = useLang();
  return (
    <div className="msg">
      <h1>{t("error_h")}</h1>
      <p className="lede">{t("error_p")}</p>
      <div className="row">
        <button className="btn pri" type="button" onClick={() => retry()}>
          {t("error_retry")}
        </button>
        <Link className="btn" href="/">
          {t("dn_back")}
        </Link>
      </div>
    </div>
  );
}
