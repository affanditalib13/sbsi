"use client";

// The screening form (ticket 8; ARCHITECTURE.md sections 3 and 5). KE mode: the 15 questions
// grouped by dimension, then B1 with its note. "See result" goes to /result#<link> only when
// everything is answered. Answers live in this page's memory only (decision D4): nothing is saved,
// so a refresh, or leaving the page, clears them. PBT self-check mode (ticket 10, ?mode=pbt) is
// the same form without B1. There is no switch between modes on the form: the start page chooses,
// and a PBT officer who opens KE mode is moved to PBT mode by RoleGate.
//
// "Continue in KE mode" on a shared PBT result opens /screen#<PBT-mode link>: the KE form then
// starts with those 15 answers filled in (still editable) and B1 to answer, and the "#" part is
// taken off the address, so Back from the result gives an empty form as before (decision D4).
//
// The rules (what counts as answered, the note, the link) are in src/lib/form.ts, with tests.

import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BURDEN_QUESTION, DIMENSIONS, QUESTIONS } from "@/config/criteria";
import type { TextKey } from "@/config/text";
import { answeredCount, B1_ID, prefillFrom, questionText, stillToAnswer, toFragment, type FormState } from "@/lib/form";
import { NOTE_MAX } from "@/lib/share";
import type { AnswerValue, Mode } from "@/lib/types";
import { useLang } from "../providers";
import { RoleGate, useCheckedHash } from "../components/RoleGate";

export default function ScreenPage() {
  return (
    // RoleGate's Suspense boundary also covers useSearchParams below. RoleGate reads ?mode the
    // same way, and moves a PBT officer from KE mode to ?mode=pbt before this renders.
    <RoleGate route="/screen">
      <ScreenByMode />
    </RoleGate>
  );
}

function ScreenByMode() {
  const mode: Mode = useSearchParams().get("mode") === "pbt" ? "pbt" : "ke";
  // Keyed by mode, so a move between modes (by address) always starts a fresh, empty form.
  return <ScreenForm mode={mode} key={mode} />;
}

const CHOICES: readonly { value: AnswerValue; letter: string; label: TextKey }[] = [
  { value: "yes", letter: "y", label: "answer_yes" },
  { value: "no", letter: "n", label: "answer_no" },
  { value: "notSure", letter: "u", label: "answer_notSure" },
];

/** Scrolls to a question (or B1) and puts focus on its chosen answer, or its first one. */
function jumpTo(id: string, first = false) {
  const box = document.getElementById(`q-${id}`);
  if (!box) return;
  const checked = first ? null : box.querySelector<HTMLInputElement>("input:checked");
  const radio = checked ?? box.querySelector<HTMLInputElement>("input");
  box.scrollIntoView({ block: "center" });
  radio?.focus({ preventScroll: true });
}

function ScreenForm({ mode }: { mode: Mode }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const ke = mode === "ke";

  // The "#" part RoleGate checked: a PBT-mode link from "Continue in KE mode", or nothing.
  // Only the KE form is filled from it, and only once, when the form first appears.
  const hash = useCheckedHash();
  const [first] = useState<FormState["answers"]>(() => (ke ? prefillFrom(hash) : {}));
  const prefilled = answeredCount(first) > 0;
  const [answers, setAnswers] = useState<FormState["answers"]>(first);
  const [b1, setB1] = useState<boolean | null>(null);
  // Kept while B1 is No, so switching back to Yes brings it back. Only sent when B1 is Yes.
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  const state: FormState = { mode, answers, b1, note };
  const missing = stillToAnswer(state);
  const complete = missing.length === 0;
  const n = answeredCount(answers);
  const empty = n === 0 && b1 === null && note === "";

  // Focus for the "Clear all answers?" step: on Cancel, back to the Clear button.
  const clearBtn = useRef<HTMLButtonElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const focusClearOnClose = useRef(false);
  useEffect(() => {
    if (confirming) cancelBtn.current?.focus();
    else if (focusClearOnClose.current) clearBtn.current?.focus();
    focusClearOnClose.current = false;
  }, [confirming]);

  // Take any "#" part off the address once read, so the answers do not stay there, and Back from
  // the result gives an empty form. Only the first one fills the form in.
  useEffect(() => {
    if (hash && hash !== "#") router.replace(ke ? "/screen" : "/screen?mode=pbt", { scroll: false });
  }, [hash, ke, router]);
  // Filled in from a shared result: go straight to B1, the one answer left. Once, on first show.
  useEffect(() => {
    if (prefilled) jumpTo(B1_ID, true);
  }, [prefilled]);

  function seeResult() {
    // Shown as disabled until complete. Pressed early, it takes the officer to what is missing.
    if (!complete) {
      jumpTo(missing[0]);
      return;
    }
    router.push(`/result#${toFragment(state)}`);
  }

  function cancelClear() {
    focusClearOnClose.current = true;
    setConfirming(false);
  }

  function clearAll() {
    setAnswers({});
    setB1(null);
    setNote("");
    setConfirming(false);
    // Runs before the cleared form renders, so ask for the first answer, not the checked one.
    jumpTo(QUESTIONS[0].id, true);
  }

  return (
    <>
      <div className="modebar">
        <span className={ke ? "pill" : "pill pbt"}>{t(ke ? "mode_ke" : "mode_pbt")}</span>
        <span>{t(ke ? "mt_ke" : "mt_pbt")}</span>
      </div>

      <div className="formgrid">
        {/* No action: Enter in the form must never submit it, which would reload and clear it. */}
        <form noValidate autoComplete="off" onSubmit={(e) => e.preventDefault()}>
          <h1>{t("fm_h1")}</h1>
          <p className="lede">{t("fm_lede")}</p>

          {DIMENSIONS.map((d, gi) => (
            <div className="dgroup" key={d.id}>
              <h2 id={`dim-${d.id}`}>
                {gi + 1}. {d.label[lang]}
              </h2>
              {QUESTIONS.filter((q) => q.dimension === d.id).map((q) => (
                <fieldset className="q" key={q.id} id={`q-${q.id}`} aria-describedby={`help-${q.id}`}>
                  <legend>
                    <span className="id">{q.id}</span>
                    <span>{questionText(q)[lang]}</span>
                  </legend>
                  <p className="help" id={`help-${q.id}`}>
                    {t("help")}
                    {q.help[lang]}
                  </p>
                  <div className="opts">
                    {CHOICES.map((c) => (
                      <label className={`opt ${c.letter}`} key={c.value}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={c.value}
                          checked={answers[q.id] === c.value}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: c.value }))}
                        />
                        <span>{t(c.label)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          ))}

          {/* B1 is asked and sent in KE mode only (BRIEF.md: never shown in PBT mode). */}
          {ke && (
            <div className="b1">
              <h2 id="b1-h">
                {t("b1_h")} <span className="note">{t("b1_sub")}</span>
              </h2>
              <fieldset className="q" id={`q-${B1_ID}`}>
                <legend>{BURDEN_QUESTION[lang]}</legend>
                <div className="opts">
                  {([true, false] as const).map((v) => (
                    <label className={`opt ${v ? "y" : "n"}`} key={String(v)}>
                      <input type="radio" name="b1" value={v ? "yes" : "no"} checked={b1 === v} onChange={() => setB1(v)} />
                      <span>{t(v ? "answer_yes" : "answer_no")}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {b1 === true && (
                <div className="b1note">
                  <label htmlFor="b1-text">
                    <b>{t("b1_lbl")}</b>
                  </label>
                  {/* maxLength counts an emoji as 2, so it is stricter than the link's 280 and
                      can never make a link that decode() rejects. The counter uses the same count. */}
                  <textarea
                    id="b1-text"
                    rows={2}
                    maxLength={NOTE_MAX}
                    // Some browsers' spellcheck sends the text to an outside service.
                    spellCheck={false}
                    autoCorrect="off"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    aria-describedby="b1-warn b1-count"
                  />
                  <p className="warn">
                    <span id="b1-warn">{t("b1_warn")}</span> <span id="b1-count">{`${note.length}/${NOTE_MAX}`}</span>
                  </p>
                </div>
              )}
            </div>
          )}
        </form>

        <aside className="side">
          <p className="count" aria-live="polite" aria-atomic="true">
            <b>
              {t("answered", { n })}
              {ke && t(b1 === null ? "b1todo" : "b1done")}
            </b>
          </p>
          <div className="prog" aria-hidden="true">
            <i style={{ width: `${(n / QUESTIONS.length) * 100}%` }} />
          </div>
          <p className="note" id="still">
            {complete ? (
              t("allans")
            ) : (
              <>
                {t("still")}
                {missing.map((id, i) => (
                  // The space sits between the items, so the list can wrap there and a line
                  // never starts with a comma.
                  <Fragment key={id}>
                    {i > 0 && " "}
                    <span className="still-item">
                      <button type="button" className="jump" onClick={() => jumpTo(id)}>
                        {id}
                      </button>
                      {i < missing.length - 1 && ","}
                    </span>
                  </Fragment>
                ))}
              </>
            )}
          </p>
          <button
            type="button"
            className="btn pri wide"
            aria-disabled={!complete}
            aria-describedby="still"
            onClick={seeResult}
          >
            {t("see")}
          </button>
          {confirming ? (
            <div
              className="clr"
              role="group"
              aria-labelledby="clr-q"
              onKeyDown={(e) => {
                if (e.key === "Escape") cancelClear();
              }}
            >
              <p id="clr-q">
                <b>{t("clr_q")}</b>
              </p>
              <div className="row">
                <button type="button" className="btn" onClick={clearAll}>
                  {t("clr_yes")}
                </button>
                <button type="button" className="btn" ref={cancelBtn} onClick={cancelClear}>
                  {t("clr_no")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn wide"
              ref={clearBtn}
              disabled={empty}
              onClick={() => setConfirming(true)}
            >
              {t("clear")}
            </button>
          )}
          <p className="note">{t("side_note")}</p>
        </aside>
      </div>
    </>
  );
}
