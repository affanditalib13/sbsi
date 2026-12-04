"use client";

import Link from "next/link";
import "./globals.css";
import { HTML_LANG, TEXT } from "@/config/text";

// Last resort, when the layout itself fails. It replaces the layout, so there is no
// language switch here: both languages are shown at once.

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>{`SBSI: ${TEXT.error_h.en}`}</title>
        <main className="wrap msg">
          {(["en", "bm"] as const).map((l) => (
            <div key={l} lang={HTML_LANG[l]}>
              <h1>{TEXT.error_h[l]}</h1>
              <p className="lede">{TEXT.error_p[l]}</p>
            </div>
          ))}
          <div className="row">
            <button className="btn pri" type="button" onClick={() => retry()}>
              {TEXT.error_retry.en} / <span lang="ms">{TEXT.error_retry.bm}</span>
            </button>
            <Link className="btn" href="/">
              {TEXT.dn_back.en} / <span lang="ms">{TEXT.dn_back.bm}</span>
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
