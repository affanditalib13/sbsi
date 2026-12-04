"use client";

import { HTML_LANG } from "@/config/text";
import type { Lang } from "@/lib/types";
import { useLang } from "../providers";

const LANGS: Lang[] = ["en", "bm"];

export function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div className="lang" role="group" aria-label={t("lang_group")}>
      {LANGS.map((l) => (
        <button key={l} type="button" lang={HTML_LANG[l]} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
