"use client";

// The result page (ticket 9; ARCHITECTURE.md sections 3, 5 and 7). Decodes the link, runs
// screen() and shows the route, total, five ratings, B1 (KE mode), the Not sure follow-up list
// and the questions that triggered the score, with Copy link, Print and Start a new screen.
// A link that does not decode shows a plain message, never a partial result.
//
// The page reads the link only from useCheckedHash(), the fragment RoleGate checked, never from
// the address itself, so it can only show a link the gate allowed for this role (ticket 7 rule).
//
// Ticket 10: every result lists all 15 answers. A PBT-mode result read by KE or the pilot lead is
// the shared-result view: a banner says a PBT officer shared it, and the B1 card says B1 was not
// asked, with "Continue in KE mode" (the KE form with these 15 answers filled in).

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { DIMENSIONS, LOW_MAX, QUESTIONS } from "@/config/criteria";
import { ROUTE_KEY, ratingKey, type TextKey } from "@/config/text";
import { questionText } from "@/lib/form";
import { continueHref, isSharedView, shareLink, tryCopy, whyRoute } from "@/lib/result";
import { screen } from "@/lib/screen";
import { decode } from "@/lib/share";
import type { AnswerValue, SharedScreen } from "@/lib/types";
import { useLang, useSignIn } from "../providers";
import { RoleGate, siteOrigin, useCheckedHash } from "../components/RoleGate";

export default function ResultPage() {
  return (
    <RoleGate route="/result">
      <Result />
    </RoleGate>
  );
}

function Result() {
  const hash = useCheckedHash();
  const d = useMemo(() => decode(hash), [hash]);
  if (!d.ok) return <BrokenLink otherVersion={d.reason === "badVersion"} key={hash} />;
  // Keyed by the link, so a different link starts fresh (focus, copy message).
  return <ResultView s={d.value} key={hash} />;
}

/** Moves focus to the heading once, so a screen reader announces the new page. */
function useFocusOnMount() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}

function BrokenLink({ otherVersion }: { otherVersion: boolean }) {
  const { t } = useLang();
  const heading = useFocusOnMount();
  return (
    <div className="err">
      <h1 ref={heading} tabIndex={-1}>
        {t(otherVersion ? "err_ver" : "err_h")}
      </h1>
      {!otherVersion && <p className="note">{t("err_p")}</p>}
      <div className="row">
        <Link className="btn pri" href="/">
          {t("again")}
        </Link>
      </div>
    </div>
  );
}

const ANSWER: Record<AnswerValue, { key: TextKey; cls: string }> = {
  yes: { key: "answer_yes", cls: "y" },
  no: { key: "answer_no", cls: "n" },
  notSure: { key: "answer_notSure", cls: "u" },
};
const WHY: Record<ReturnType<typeof whyRoute>, TextKey> = { low: "why_lo", high: "why_hi", total: "why_tot" };

function ResultView({ s }: { s: SharedScreen }) {
  const { lang, t } = useLang();
  const { user } = useSignIn();
  const heading = useFocusOnMount();
  const ke = s.mode === "ke";

  const r = screen(s.answers, ke ? s.burden : undefined);
  const why = whyRoute(r);
  const low = why === "low";
  const valueOf = new Map(s.answers.map((a) => [a.questionId, a.value]));
  const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
  // "Ask the PBT:" makes no sense to the PBT officer reading their own self-check. The mockup always
  // shows it; hiding it for the PBT role is a deliberate change (ARCHITECTURE.md section 5).
  const pbtReader = user?.role === "pbt";
  const askPbt = !pbtReader;
  const shared = isSharedView(s, user?.role);

  // Print only. The link carries no date, so the screen shows none. Set again just before each
  // print (the Print button, Ctrl+P or the browser menu all send "beforeprint"), so a page left
  // open overnight prints today's date. Written in the current language at every render.
  const [printedAt, setPrintedAt] = useState(() => new Date());
  useEffect(() => {
    // flushSync draws the new date at once: the browser takes the print copy straight after
    // "beforeprint", before React would otherwise get round to it.
    const now = () => flushSync(() => setPrintedAt(new Date()));
    window.addEventListener("beforeprint", now);
    return () => window.removeEventListener("beforeprint", now);
  }, []);
  const printDate = printedAt.toLocaleDateString(lang === "bm" ? "ms-MY" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [copy, setCopy] = useState<{ ok: boolean; link: string } | null>(null);
  // When copying fails, focus goes to the box holding the link (which selects it), so a keyboard
  // or screen-reader user lands on it after hearing "Copy failed".
  const linkBox = useRef<HTMLInputElement>(null);
  const copyFailed = copy?.ok === false;
  useEffect(() => {
    if (copyFailed) linkBox.current?.focus();
  }, [copyFailed, copy]);
  async function copyLink() {
    // Cleared in the page first (flushSync draws it now), so a second click shows, and a screen
    // reader reads, the message again even when it is the same words.
    flushSync(() => setCopy(null));
    const link = shareLink(siteOrigin(), s);
    const clip = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    const ok = await tryCopy(link, clip ? (text) => clip.writeText(text) : undefined);
    setCopy({ ok, link });
  }

  return (
    <>
      {shared && (
        <p className="banner">
          <b>{t("banner_h")}</b>
          {t("banner")}
        </p>
      )}
      <div className="modebar">
        <span className={ke ? "pill" : "pill pbt"}>{t(ke ? "mode_ke" : "mode_pbt")}</span>
        {shared && <span>{t("opened")}</span>}
        <span className="print-only">{t("printed", { date: printDate })}</span>
      </div>

      <div className="resgrid">
        <div>
          <div className={low ? "stamp" : "stamp hi"}>
            <p className="note stamp-lbl">{t("route")}</p>
            <h1 ref={heading} tabIndex={-1}>
              <span className="route">{t(ROUTE_KEY[r.route])}</span>
              <span className="sr">, {t("tot_sr", { n: r.total })}</span>
              <span className="tot" aria-hidden="true">
                {r.total}
                <small> / 15</small>
              </span>
            </h1>
            <p>
              {t(WHY[why], { x: LOW_MAX })}
              {!low && t("why_focus")}
            </p>
          </div>

          <div className="card">
            <h2>{t("dimr")}</h2>
            <div className="dims">
              {DIMENSIONS.map((d) => {
                const p = r.perDimension[d.id];
                return (
                  <div className={`dim ${p.rating}`} key={d.id}>
                    <span>{d.label[lang]}</span>
                    <div className="bar" role="img" aria-label={`${d.label[lang]}: ${t("ofthree", { n: p.score })}`}>
                      {[0, 1, 2].map((k) => (
                        <i key={k} className={k < p.score ? "f" : undefined} />
                      ))}
                    </div>
                    <span className={`tag ${p.rating}`}>{t(ratingKey(p.rating))}</span>
                  </div>
                );
              })}
            </div>
            <p className="note">{t("dimleg", { x: LOW_MAX })}</p>
          </div>

          {/* B1 is shown in KE mode only (BRIEF.md: never shown in PBT mode). */}
          {ke && s.burden && (
            <div className="card">
              <h2>{t("b1_h")}</h2>
              <p className="b1-ans">
                <b>{t(s.burden.flag ? "answer_yes" : "answer_no")}</b>
                {s.burden.flag ? `: ${s.burden.note || t("nonote")}` : t("noinfo")}
              </p>
              <p className="note">{t("b1feeds")}</p>
            </div>
          )}
          {/* Shared view: PBT self-check does not ask B1, so KE can go on in KE mode to answer it. */}
          {shared && (
            <div className="card">
              <h2>{t("b1_h")}</h2>
              <p className="b1-ans">
                <b>{t("notans")}</b>
                {t("notans2")}
              </p>
              <div className="noprint">
                <Link className="btn pri" href={continueHref(s)} aria-describedby="cont-n">
                  {t("cont")}
                </Link>
                <p className="note" id="cont-n">
                  {t("cont_n")}
                </p>
              </div>
            </div>
          )}

          <div className="card answers">
            <h2>{t("ans_h")}</h2>
            {DIMENSIONS.map((d) => (
              <Fragment key={d.id}>
                <h3>{d.label[lang]}</h3>
                <ul className="trig">
                  {QUESTIONS.filter((q) => q.dimension === d.id).map((q) => {
                    const a = ANSWER[valueOf.get(q.id)!];
                    return (
                      <li key={q.id}>
                        <b>{q.id}</b>
                        <span>{questionText(q)[lang]}</span>
                        <span className={`ans ${a.cls}`}>{t(a.key)}</span>
                      </li>
                    );
                  })}
                </ul>
              </Fragment>
            ))}
          </div>
        </div>

        <div>
          <div className="card">
            <h2>
              {t("fu_h")} ({r.followUp.length})
            </h2>
            {r.followUp.length > 0 ? (
              <ul className="trig follow">
                {r.followUp.map((id) => (
                  <li key={id}>
                    <b>{id}</b>
                    <span>
                      {askPbt && t("ask")}
                      {questionText(byId.get(id)!)[lang]}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="note">{t("fu_none")}</p>
            )}
          </div>

          <div className="card">
            <h2>
              {t("tr_h")} ({r.triggers.length})
            </h2>
            <ul className="trig">
              {r.triggers.length === 0 && <li>{t("none")}</li>}
              {r.triggers.map((id) => {
                const a = ANSWER[valueOf.get(id)!];
                return (
                  <li key={id}>
                    <b>{id}</b>
                    <span>{questionText(byId.get(id)!)[lang]}</span>
                    <span className={`ans ${a.cls}`}>{t(a.key)}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="noprint">
            <div className="row">
              <button className="btn pri" type="button" onClick={copyLink}>
                {t("copy")}
              </button>
              <button className="btn" type="button" onClick={() => window.print()}>
                {t("print")}
              </button>
              <Link className="btn" href="/">
                {t("again")}
              </Link>
            </div>
            {/* Always in the page, so screen readers announce the message when it appears. */}
            <p className="toast" role="status">
              {/* By who copies, not the link's mode: only a PBT officer is told to send it to KE. */}
              {copy && t(copy.ok ? (pbtReader ? "copied" : "copied_ke") : "copyfail")}
            </p>
            {copy && !copy.ok && (
              <input
                className="linkbox"
                type="text"
                readOnly
                ref={linkBox}
                value={copy.link}
                aria-label={t("linkbox")}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
              />
            )}
          </div>
          <p className="note">{t("aid")}</p>
        </div>
      </div>
    </>
  );
}
