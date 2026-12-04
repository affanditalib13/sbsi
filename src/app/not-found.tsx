"use client";

import Link from "next/link";
import { useLang } from "./providers";

// Any unknown address (ARCHITECTURE.md section 7).
export default function NotFound() {
  const { t } = useLang();
  return (
    <div className="msg">
      <h1>{t("nf_h")}</h1>
      <p className="lede">{t("nf_p")}</p>
      <Link className="btn pri" href="/">
        {t("dn_back")}
      </Link>
    </div>
  );
}
