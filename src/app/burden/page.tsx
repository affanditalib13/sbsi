"use client";

// The net burden worksheet (ticket 12; ARCHITECTURE.md sections 3 and 5, decision D9). Pilot lead only.
// The Standard Cost Model table from SBSI_MVP_Brief_v3.md section 10: the pilot lead edits, adds
// or removes steps, and netBurden() in burden.ts works out hours added, hours saved, the net
// burden and whether One-In-One-Out is met. "Fill from pilot dashboard" uses the figures the
// dashboard shows in this visit (the 12 samples, or a loaded or pasted CSV) and says which.
// Nothing is saved: the steps stay in page memory (providers.tsx) while the pilot lead moves to the
// dashboard and back, and a refresh or sign-out goes back to the sample steps. The pilot lead
// prints or copies the figures.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BURDEN_SAMPLE } from "@/config/burdenSample";
import type { TextKey } from "@/config/text";
import {
  figuresText,
  fillFromPilot,
  formatNet,
  formatNumber,
  hoursPerYear,
  netBurden,
  readFigure,
  sampleSteps,
  toStep,
  type FillTarget,
  type WorksheetStep,
} from "@/lib/burden";
import { minutesAndSeconds, pilotFigures } from "@/lib/pilot";
import { tryCopy } from "@/lib/result";
import type { BurdenKind } from "@/lib/types";
import { useLang, usePilotData, useWorksheet, type Worksheet } from "../providers";
import { RoleGate } from "../components/RoleGate";

/** A message, built when shown, so it follows the EN / BM switch. */
type Msg = Worksheet["hint"];
const START: Worksheet = { steps: sampleSteps(), hint: (t) => t("w_hint"), nextId: BURDEN_SAMPLE.length + 1 };

const sampleName = (target: FillTarget) => BURDEN_SAMPLE.find((s) => s.fills === target)!.nameKey;

type Box = "time" | "cases" | "officers";
const BOXES: [Box, TextKey][] = [
  ["time", "w_t"],
  ["cases", "w_c"],
  ["officers", "w_o"],
];

export default function BurdenPage() {
  return (
    <RoleGate route="/burden">
      <Worksheet />
    </RoleGate>
  );
}

function Worksheet() {
  const { t, lang } = useLang();
  const { data } = usePilotData();
  const { sheet, setSheet } = useWorksheet();
  const { steps, hint } = sheet ?? START;
  const update = (f: (w: Worksheet) => Partial<Worksheet>) => setSheet((w) => ({ ...(w ?? START), ...f(w ?? START) }));
  const setSteps = (f: (ss: WorksheetStep[]) => WorksheetStep[]) => update((w) => ({ steps: f(w.steps) }));
  const setHint = (hint: Msg) => update(() => ({ hint }));
  const [copy, setCopy] = useState<"ok" | "fail" | null>(null);
  const focusNext = useRef<number | "add" | null>(null);
  const addBtn = useRef<HTMLButtonElement>(null);

  const figures = useMemo(() => steps.map(toStep), [steps]);
  const totals = netBurden(figures);
  const anyInvalid = figures.some((f) => f.invalid);
  const nameOf = (s: WorksheetStep) => s.name ?? (s.nameKey ? t(s.nameKey as TextKey) : "");
  const hrs = (x: number) => formatNumber(x, lang);
  const verdict = t(totals.met ? "n_ok" : "n_bad");

  // Focus after adding or removing a step: the new step's name, the next step's name, or Add.
  useEffect(() => {
    const f = focusNext.current;
    focusNext.current = null;
    if (f === "add") addBtn.current?.focus();
    else if (f !== null) document.getElementById(`ws-name-${f}`)?.focus();
  }, [steps]);

  // Screen readers hear the net and the verdict once typing pauses, not at every key.
  const live = `${t("n_h")}: ${formatNet(totals.net, lang)} ${t("w_hr")}. ${verdict}.`;
  const [announced, setAnnounced] = useState(live);
  useEffect(() => {
    const id = setTimeout(() => setAnnounced(live), 900);
    return () => clearTimeout(id);
  }, [live]);

  function change(id: number, patch: Partial<WorksheetStep>) {
    setSteps((ss) => ss.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    setCopy(null);
  }

  function addStep() {
    // The id is taken inside the update, so two quick clicks still get different ids.
    update((w) => {
      focusNext.current = w.nextId;
      return {
        steps: [...w.steps, { id: w.nextId, name: "", kind: "saved", time: "0", cases: "0", officers: "1" }],
        nextId: w.nextId + 1,
      };
    });
    setCopy(null);
  }

  function removeStep(id: number) {
    const i = steps.findIndex((s) => s.id === id);
    const next = steps[i + 1] ?? steps[i - 1];
    focusNext.current = next ? next.id : "add";
    setSteps((ss) => ss.filter((s) => s.id !== id));
    setCopy(null);
  }

  function reset() {
    setSheet({ ...START, hint: (t) => t("w_restored") });
    setCopy(null);
  }

  function fill() {
    const f = pilotFigures(data.rows);
    const r = fillFromPilot(steps, f);
    setCopy(null);
    if (!r.ok) {
      const key: TextKey = r.reason === "noRows" ? "w_norows" : r.reason === "noScreenStep" ? "w_noscreen" : "w_nocases";
      // A name typed by the pilot lead is kept as written; a sample name follows the language.
      const typed = steps.find((s) => s.fills === "screen")?.name?.trim() || null;
      setHint((t) => t(key, { step: typed ?? t(sampleName("screen")) }));
      return;
    }
    const u = r.used;
    const source = data.source;
    update(() => ({ steps: r.steps }));
    setHint((t, lang) => {
      const { m, s } = minutesAndSeconds(u.medianMinutes);
      const filled = t("w_filled", {
        m: s ? t("min", { m, s }) : t("d_min0", { m }),
        h: formatNumber(u.screenHours, lang, { digits: 3 }),
        u: Math.round((u.withNotSure / u.n) * 100),
        l: Math.round((u.lowCount / u.n) * 100),
        c: u.casesPerYear,
      });
      const from = source === "sample" ? t("w_from_s") : t(source === "file" ? "w_from_f" : "w_from_p", { n: u.n });
      const skipped = r.skipped.length ? t("w_skip", { steps: r.skipped.map((x) => t(sampleName(x))).join(", ") }) : "";
      return filled + from + skipped;
    });
  }

  async function copyFigures() {
    // Cleared first, so a second click is announced again even with the same words.
    flushSync(() => setCopy(null));
    const sum = t("n_sum", { a: hrs(totals.added), s: hrs(totals.saved) });
    const text = figuresText(
      steps.map((s, i) => ({ name: nameOf(s), step: figures[i] })),
      lang,
      {
        head: [t("w_step"), t("w_kind"), t("w_t"), t("w_c"), t("w_o"), t("w_h")],
        added: t("w_added"),
        saved: t("w_saved"),
        unnamed: t("w_noname"),
        lines: [`${t("n_h")}: ${formatNet(totals.net, lang)} ${t("w_hr")}`, sum, verdict, hint(t, lang).trim()],
      },
    );
    const clip = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    const ok = await tryCopy(text, clip ? (x) => clip.writeText(x) : undefined);
    setCopy(ok ? "ok" : "fail");
  }

  const max = Math.max(totals.added, totals.saved, 1);
  const net = formatNet(totals.net, lang);
  const evenly = totals.net === 0;

  return (
    <div className="burden">
      <h1>{t("ac5")}</h1>
      <p className="lede">{t("w_lede")}</p>
      <div className="bgrid">
        <div>
          <div className="scroll" role="region" aria-label={t("ac5")} tabIndex={0}>
            <table className="ws">
              <thead>
                <tr>
                  <th scope="col">{t("w_step")}</th>
                  <th scope="col">{t("w_kind")}</th>
                  {BOXES.map(([, k]) => (
                    <th scope="col" className="n" key={k}>
                      {t(k)}
                    </th>
                  ))}
                  <th scope="col" className="n">
                    {t("w_h")}
                  </th>
                  <th scope="col" className="noprint">
                    <span className="sr">{t("w_del_n", { n: "" }).trim()}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {steps.map((s, i) => {
                  const n = i + 1;
                  return (
                    <tr key={s.id}>
                      <td>
                        <input
                          type="text"
                          id={`ws-name-${s.id}`}
                          className="wsname"
                          value={nameOf(s)}
                          onChange={(e) => change(s.id, { name: e.target.value })}
                          aria-label={t("w_lab", { f: t("w_name"), n })}
                        />
                        <span className="print-only" aria-hidden="true">
                          {nameOf(s)}
                        </span>
                      </td>
                      <td>
                        <select
                          value={s.kind}
                          onChange={(e) => change(s.id, { kind: e.target.value as BurdenKind })}
                          aria-label={t("w_lab", { f: t("w_kind"), n })}
                        >
                          <option value="added">{t("w_added")}</option>
                          <option value="saved">{t("w_saved")}</option>
                        </select>
                      </td>
                      {BOXES.map(([box, k]) => {
                        const bad = readFigure(s[box]).invalid;
                        return (
                          <td className="n" key={box}>
                            <input
                              type="text"
                              inputMode="decimal"
                              className="wsnum"
                              value={s[box]}
                              onChange={(e) => change(s.id, { [box]: e.target.value })}
                              aria-label={t("w_lab", { f: t(k), n })}
                              aria-invalid={bad || undefined}
                              aria-describedby={bad ? "ws-bad" : undefined}
                            />
                          </td>
                        );
                      })}
                      <td className="n hrs">{hrs(hoursPerYear(figures[i]))}</td>
                      <td className="noprint">
                        <button className="x" type="button" onClick={() => removeStep(s.id)} aria-label={t("w_del_n", { n })}>
                          ×
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p id="ws-bad" className="ferr" role="status">
            {anyInvalid ? t("w_bad") : ""}
          </p>
          <div className="row noprint">
            <button className="btn" type="button" ref={addBtn} onClick={addStep}>
              {t("w_add")}
            </button>
            <button className="btn" type="button" onClick={fill}>
              {t("w_pilot")}
            </button>
            <button className="btn" type="button" onClick={reset}>
              {t("w_reset")}
            </button>
          </div>
          <p className="note" role="status">
            {hint(t, lang)}
          </p>
        </div>

        <aside className={`net${totals.met ? "" : " fail"}`}>
          <p className="nh">{t("n_h")}</p>
          <p className="big">
            {net} {t("w_hr")}
          </p>
          <p className={`verdict ${totals.met ? "r-lo" : "r-hi"}`}>{verdict}</p>
          <div className="scale" aria-hidden="true">
            <div>
              <span>{t("w_added")}</span>
              <i className="c" style={{ width: `${(totals.added / max) * 100}%` }} />
            </div>
            <div>
              <span>{t("w_saved")}</span>
              <i style={{ width: `${(totals.saved / max) * 100}%` }} />
            </div>
          </div>
          <p className="sum">{t("n_sum", { a: hrs(totals.added), s: hrs(totals.saved) })}</p>
          <p className="note">{t(totals.met ? (evenly ? "n_evenp" : "n_okp") : "n_badp")}</p>
          {anyInvalid && <p className="ferr">{t("w_bad")}</p>}
          <p className="sr" aria-live="polite">
            {announced}
          </p>
        </aside>
      </div>

      <div className="row noprint actions">
        <button className="btn pri" type="button" onClick={copyFigures}>
          {t("w_copy")}
        </button>
        <button className="btn" type="button" onClick={() => window.print()}>
          {t("print")}
        </button>
        <Link className="btn" href="/pilot">
          {t("w_topilot")}
        </Link>
      </div>
      <p className="toast noprint" role="status">
        {copy && t(copy === "ok" ? "w_copied" : "w_copyfail")}
      </p>
    </div>
  );
}
