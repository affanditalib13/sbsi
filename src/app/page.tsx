"use client";

import Link from "next/link";
import { useLang } from "./providers";
import { RoleGate } from "./components/RoleGate";

// Start page (ARCHITECTURE.md section 3): what SBSI does, then KE mode or PBT self-check.
export default function StartPage() {
  return (
    <RoleGate route="/">
      <Start />
    </RoleGate>
  );
}

function Start() {
  const { t } = useLang();
  return (
    <>
      <h1>{t("st_h1")}</h1>
      <p className="lede">{t("st_lede")}</p>

      <div className="choices">
        {/* prefetch off until ticket 8 builds the real /screen; ticket 8 can remove it. */}
        <Link className="choice" href="/screen" prefetch={false}>
          <span className="pill">{t("mode_ke")}</span>
          <h2>{t("ke_h")}</h2>
          <p>{t("ke_p")}</p>
          <ul>
            <li>{t("ke_l1")}</li>
            <li>{t("ke_l2")}</li>
          </ul>
          <span className="go">{t("ke_go")}</span>
        </Link>
        <Link className="choice" href="/screen?mode=pbt" prefetch={false}>
          <span className="pill pbt">{t("mode_pbt")}</span>
          <h2>{t("mode_pbt")}</h2>
          <p>{t("pbt_p")}</p>
          <ul>
            <li>{t("pbt_l1")}</li>
            <li>{t("pbt_l2")}</li>
          </ul>
          <span className="go">{t("pbt_go")}</span>
        </Link>
      </div>

      {/* Ticket 8 removes this note when /screen exists. */}
      <p className="soon">{t("st_soon")}</p>

      <div className="facts">
        <div>
          <b>{t("f1h")}</b>
          <span>{t("f1")}</span>
        </div>
        <div>
          <b>{t("f2h")}</b>
          <span>{t("f2")}</span>
        </div>
        <div>
          <b>{t("f3h")}</b>
          <span>{t("f3")}</span>
        </div>
      </div>
    </>
  );
}
