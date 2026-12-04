"use client";

// Holds the EN / BM choice for every page (ARCHITECTURE.md section 5, "Language").
// Page memory only: every visit starts in English, and nothing is saved.
// From ticket 7 it also holds the demo sign-in.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { HTML_LANG, TEXT, type TextKey } from "@/config/text";
import type { Lang } from "@/lib/types";

interface LangContext {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TextKey) => string;
}

const Ctx = createContext<LangContext | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  // layout.tsx renders <html lang="en">; keep it in step so screen readers use the right voice.
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);

  const t = useCallback((key: TextKey) => TEXT[key][lang], [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangContext {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLang must be used inside <Providers>");
  return c;
}
