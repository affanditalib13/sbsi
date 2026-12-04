"use client";

// Page memory for every page: the EN / BM choice (ARCHITECTURE.md section 5, "Language") and,
// from ticket 7, the demo sign-in (section 5, "Signing in (demo)"). Nothing is saved or sent:
// every visit starts in English and signed out, and a refresh or a typed address resets both.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { HTML_LANG, TEXT, type TextKey } from "@/config/text";
import { heldFor, holdNext, type HeldFragment } from "@/lib/access";
import type { Lang, Role } from "@/lib/types";

type Vars = Record<string, string | number>;

interface LangContext {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** The label in the current language, with any {name} placeholders filled from vars. */
  t: (key: TextKey, vars?: Vars) => string;
}

/** The signed-in demo officer. A demo: it lives in page memory and protects nothing (D7). */
export interface DemoUser {
  role: Role;
  email: string;
}

interface SignInContext {
  user: DemoUser | null;
  signIn: (u: DemoUser) => void;
  signOut: () => void;
  /** Keeps a shared link's "#" fragment while the officer signs in, for the page at `path`. */
  holdFragment: (path: string, fragment: string) => void;
  /** Returns the held fragment if it was held for `path`, and forgets it either way. */
  takeFragment: (path: string) => string;
}

const LangCtx = createContext<LangContext | null>(null);
const SignInCtx = createContext<SignInContext | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [user, setUser] = useState<DemoUser | null>(null);
  // A ref, not state: the held fragment never needs a re-render, and it must survive the
  // in-app move to /login and back.
  const held = useRef<HeldFragment>(null);

  // layout.tsx renders <html lang="en">; keep it in step so screen readers use the right voice.
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);

  const t = useCallback(
    (key: TextKey, vars?: Vars) => {
      const s = TEXT[key][lang];
      return vars ? s.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : s;
    },
    [lang],
  );
  const langValue = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  const signInValue = useMemo<SignInContext>(
    () => ({
      user,
      signIn: (u) => setUser(u),
      signOut: () => {
        held.current = null;
        setUser(null);
      },
      holdFragment: (path, fragment) => {
        held.current = holdNext(held.current, path, fragment);
      },
      takeFragment: (path) => {
        const f = heldFor(held.current, path);
        held.current = null;
        return f;
      },
    }),
    [user],
  );

  return (
    <LangCtx.Provider value={langValue}>
      <SignInCtx.Provider value={signInValue}>{children}</SignInCtx.Provider>
    </LangCtx.Provider>
  );
}

export function useLang(): LangContext {
  const c = useContext(LangCtx);
  if (!c) throw new Error("useLang must be used inside <Providers>");
  return c;
}

export function useSignIn(): SignInContext {
  const c = useContext(SignInCtx);
  if (!c) throw new Error("useSignIn must be used inside <Providers>");
  return c;
}
