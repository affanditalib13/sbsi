"use client";

// Page memory for every page: the EN / BM choice (ARCHITECTURE.md section 5, "Language") and,
// from ticket 7, the demo sign-in (section 5, "Signing in (demo)"), and from ticket 12, the pilot
// data the dashboard shows and the worksheet as it was left, so the worksheet can fill from the
// dashboard and a trip to the dashboard keeps the worksheet. Nothing is saved or sent: every
// visit starts in English, signed out, with the 12 samples and the sample steps, and a refresh
// or a typed address resets them all.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { HTML_LANG, TEXT, type TextKey } from "@/config/text";
import { heldFor, holdNext, type HeldFragment } from "@/lib/access";
import type { WorksheetStep } from "@/lib/burden";
import { SAMPLE_ROWS } from "@/lib/pilot";
import type { Lang, PilotRow, PilotSource, Role } from "@/lib/types";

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

/** The rows the pilot dashboard shows, and where they came from. Page memory only. */
export interface PilotData {
  source: PilotSource;
  rows: readonly PilotRow[];
}
const SAMPLE_DATA: PilotData = { source: "sample", rows: SAMPLE_ROWS };

interface PilotContext {
  data: PilotData;
  setData: (d: PilotData) => void;
}

/** The net burden worksheet as the pilot lead left it. null = the sample steps, untouched. */
export interface Worksheet {
  steps: WorksheetStep[];
  /** The line under the table, built when shown so it follows the EN / BM switch. */
  hint: (t: LangContext["t"], lang: Lang) => string;
  nextId: number;
}

interface WorksheetContext {
  sheet: Worksheet | null;
  setSheet: React.Dispatch<React.SetStateAction<Worksheet | null>>;
}

const LangCtx = createContext<LangContext | null>(null);
const SignInCtx = createContext<SignInContext | null>(null);
const PilotCtx = createContext<PilotContext | null>(null);
const WorksheetCtx = createContext<WorksheetContext | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [user, setUser] = useState<DemoUser | null>(null);
  const [pilot, setPilot] = useState<PilotData>(SAMPLE_DATA);
  const [sheet, setSheet] = useState<Worksheet | null>(null);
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
        // A loaded pilot file or typed figures must not stay for the next person to sign in.
        setPilot(SAMPLE_DATA);
        setSheet(null);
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

  const pilotValue = useMemo<PilotContext>(() => ({ data: pilot, setData: setPilot }), [pilot]);
  const sheetValue = useMemo<WorksheetContext>(() => ({ sheet, setSheet }), [sheet]);

  return (
    <LangCtx.Provider value={langValue}>
      <SignInCtx.Provider value={signInValue}>
        <PilotCtx.Provider value={pilotValue}>
          <WorksheetCtx.Provider value={sheetValue}>{children}</WorksheetCtx.Provider>
        </PilotCtx.Provider>
      </SignInCtx.Provider>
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

/** The pilot data, shared by the dashboard and the net burden worksheet (ticket 12). */
export function usePilotData(): PilotContext {
  const c = useContext(PilotCtx);
  if (!c) throw new Error("usePilotData must be used inside <Providers>");
  return c;
}

/** The net burden worksheet as it was left in this visit (ticket 12). */
export function useWorksheet(): WorksheetContext {
  const c = useContext(WorksheetCtx);
  if (!c) throw new Error("useWorksheet must be used inside <Providers>");
  return c;
}
