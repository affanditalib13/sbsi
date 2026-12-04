"use client";

// Demo sign-in (ARCHITECTURE.md sections 3, 5 and 12). Three demo officers in one click, or an
// email step (checks only that it looks like a .gov.my address) and a code step (any 6 digits).
// Nothing is sent or stored: the role lives in page memory (providers.tsx). A demo, not security.

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ACCESS, DEMO_OFFICERS, ROLES, type Screen } from "@/config/access";
import type { TextKey } from "@/config/text";
import { emailProblem, isDemoCode, roleForEmail, safeNext } from "@/lib/access";
import type { Role } from "@/lib/types";
import { useLang, useSignIn } from "../providers";

export default function LoginPage() {
  // useSearchParams needs a Suspense boundary in a static export.
  return (
    <Suspense fallback={null}>
      <Login />
    </Suspense>
  );
}

/** The access table shown on this page, one row per screen. */
const ACCESS_ROWS: [TextKey, Screen][] = [
  ["ac1", "screenPbt"],
  ["ac2", "screenKe"],
  ["ac_keres", "resultKe"],
  ["ac4", "pilot"],
  ["ac5", "burden"],
];

/** The name of the screen in `next`, for "Sign in to open {s}". The start page is not named. */
function nextName(next: string): TextKey | null {
  const url = new URL(next, "https://sbsi.invalid");
  switch (url.pathname) {
    case "/screen":
      return url.searchParams.get("mode") === "pbt" ? "scr_screenPbt" : "scr_screenKe";
    case "/result":
      return "scr_result";
    case "/pilot":
      return "scr_pilot";
    case "/burden":
      return "scr_burden";
    default:
      return null;
  }
}

const pillClass = (r: Role) => (r === "pbt" ? "pill pbt" : r === "lead" ? "pill lead" : "pill");

function Login() {
  const { t } = useLang();
  const { signIn, takeFragment } = useSignIn();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const nextKey = nextName(next);

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [emailErr, setEmailErr] = useState<TextKey | null>(null);
  const [codeErr, setCodeErr] = useState<TextKey | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const moved = useRef(false);

  // Move focus to the field of the step just shown (not on first load).
  useEffect(() => {
    if (!moved.current) return;
    (step === "code" ? codeRef : emailRef).current?.focus();
  }, [step]);

  const finish = (address: string) => {
    const e = address.trim().toLowerCase();
    signIn({ role: roleForEmail(e), email: e });
    // Put back a shared link's fragment, held while signed out (ARCHITECTURE.md section 5).
    const path = next.split("?")[0];
    router.replace(next + takeFragment(path));
  };

  const onEmail = (ev: React.FormEvent) => {
    ev.preventDefault();
    const problem = emailProblem(email);
    setEmailErr(problem);
    if (problem) {
      emailRef.current?.focus();
      return;
    }
    moved.current = true;
    setCode("");
    setCodeErr(null);
    setStep("code");
  };

  const onCode = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!isDemoCode(code)) {
      setCodeErr("li_badcode");
      codeRef.current?.focus();
      return;
    }
    finish(email);
  };

  return (
    <div className="lgrid">
      <div className="lcard">
        <span className="pill demo-pill">{t("demo_badge")}</span>
        <h1>{t("li_h1")}</h1>
        <p className="lede">{t("li_lede")}</p>
        {nextKey && <p className="li-next">{t("li_next", { s: t(nextKey) })}</p>}

        {step === "email" ? (
          <form onSubmit={onEmail} noValidate>
            <label htmlFor="li-e">{t("li_email")}</label>
            <input
              ref={emailRef}
              type="email"
              id="li-e"
              autoComplete="username"
              inputMode="email"
              placeholder="nama@ekonomi.gov.my"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={emailErr ? "true" : "false"}
              aria-describedby={emailErr ? "li-eerr" : undefined}
            />
            <p className="ferr" id="li-eerr" role="alert">
              {emailErr ? t(emailErr) : ""}
            </p>
            <button className="btn pri" type="submit">
              {t("li_send")}
            </button>
          </form>
        ) : (
          <form onSubmit={onCode} noValidate>
            <p className="li-sent">{t("li_sent", { e: email.trim().toLowerCase() })}</p>
            <label htmlFor="li-c">{t("li_code")}</label>
            <input
              ref={codeRef}
              className="code"
              type="text"
              id="li-c"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={7}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-invalid={codeErr ? "true" : "false"}
              aria-describedby={codeErr ? "li-cerr" : undefined}
            />
            <p className="ferr" id="li-cerr" role="alert">
              {codeErr ? t(codeErr) : ""}
            </p>
            <button className="btn pri" type="submit">
              {t("li_go")}
            </button>
            <button
              className="linkbtn"
              type="button"
              onClick={() => {
                moved.current = true;
                setStep("email");
              }}
            >
              {t("li_other")}
            </button>
          </form>
        )}
        <div className="mocknote">{t("li_demo_note")}</div>
      </div>

      <div>
        <h2>{t("li_demo")}</h2>
        <p className="note">{t("li_demo_n")}</p>
        <div className="demo">
          {DEMO_OFFICERS.map((d) => (
            <button key={d.email} type="button" onClick={() => finish(d.email)}>
              <span>
                <b>{d.name}</b> <span className="em">{d.email}</span>
              </span>
              <span className={pillClass(d.role)}>{t(`role_${d.role}`)}</span>
              <small>{t(`rd_${d.role}`)}</small>
            </button>
          ))}
        </div>

        <h2>{t("li_acc")}</h2>
        <div className="scroll">
          <table className="acc">
            <thead>
              <tr>
                <th scope="col">{t("ac_h")}</th>
                {ROLES.map((r) => (
                  <th scope="col" className="c" key={r}>
                    {t(`role_${r}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ACCESS_ROWS.map(([label, screen]) => (
                <tr key={screen}>
                  <th scope="row">{t(label)}</th>
                  {ROLES.map((r) =>
                    ACCESS[screen].includes(r) ? (
                      <td className="c yes" key={r}>
                        <span aria-hidden="true">✓</span>
                        <span className="sr">{t("answer_yes")}</span>
                      </td>
                    ) : (
                      <td className="c no" key={r}>
                        <span aria-hidden="true">–</span>
                        <span className="sr">{t("answer_no")}</span>
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">{t("li_accn")}</p>
      </div>
    </div>
  );
}
