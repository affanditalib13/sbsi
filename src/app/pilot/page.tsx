"use client";

// The pilot dashboard (ticket 11; ARCHITECTURE.md sections 3 and 5, decision D9). Pilot lead only.
// Starts with the 12 sample applications, clearly labelled. The pilot lead can load a CSV file or
// paste rows instead. The file is read in this browser with File.text(): nothing is uploaded,
// sent or saved, so a refresh goes back to the samples. The rows on show live in providers.tsx
// (ticket 12), so the net burden worksheet can fill from the same figures in this visit.
//
// Every figure comes from pilotFigures() in pilot.ts, which scores each row with screen().
// The bars are plain CSS and hidden from screen readers; each row also says its figures in text.

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { DIMENSIONS, LOW_MAX, QUESTIONS } from "@/config/criteria";
import { PILOT_SAMPLE } from "@/config/pilotSample";
import { ROUTE_KEY, ratingKey, type TextKey } from "@/config/text";
import { questionText } from "@/lib/form";
import {
  PILOT_MAX_BYTES,
  PILOT_MAX_ROWS,
  SAMPLE_ROWS,
  minutesAndSeconds,
  parsePilotCsv,
  pilotFigures,
  sampleCsv,
  shortList,
} from "@/lib/pilot";
import type { Dimension, PilotRow, PilotSource, Route } from "@/lib/types";
import { useLang, usePilotData } from "../providers";
import { RoleGate } from "../components/RoleGate";

type T = (key: TextKey, vars?: Record<string, string | number>) => string;
/** A message, built when shown, so it follows the EN / BM switch. */
type Msg = (t: T) => string;

const SAMPLE_NAME = new Map(PILOT_SAMPLE.map((s) => [s.ref, s.project]));
// The paste box starts with the header and the first 3 samples, as an example of the format.
const PASTE_EXAMPLE = sampleCsv().split("\n").slice(0, 4).join("\n");

export default function PilotPage() {
  return (
    <RoleGate route="/pilot">
      <Dashboard />
    </RoleGate>
  );
}

function Dashboard() {
  const { t, lang } = useLang();
  const { data, setData } = usePilotData();
  // Shown next to the control that was used: the file button at the top, or the paste box.
  const [msg, setMsgState] = useState<{ at: "top" | "paste"; m: Msg } | null>(null);
  const [paste, setPaste] = useState(PASTE_EXAMPLE);
  const f = useMemo(() => pilotFigures(data.rows), [data.rows]);

  const shortDim = (id: Dimension) => {
    const d = DIMENSIONS.find((x) => x.id === id)!;
    return (d.short ?? d.label)[lang];
  };
  // Sample names have a BM version; names from a file or paste are shown as they are.
  const name = (r: PilotRow) => (data.source === "sample" ? (SAMPLE_NAME.get(r.ref)?.[lang] ?? r.project) : r.project);
  const routeWord = (r: Route) => t(r === "Low exposure" ? "lo_s" : "hi_s");
  const time = (minutes: number) => {
    const { m, s } = minutesAndSeconds(minutes);
    return s ? t("min", { m, s }) : t("d_min0", { m });
  };

  /** Reads CSV text. Keeps what is on screen if nothing in it is usable. */
  function load(text: string, source: Exclude<PilotSource, "sample">) {
    const setMsg = (m: Msg) => setMsgState({ at: source === "paste" ? "paste" : "top", m });
    const { rows, badLines, tooLarge } = parsePilotCsv(text);
    if (tooLarge) {
      setMsg((t) => t("d_big", { rows: PILOT_MAX_ROWS }));
      return;
    }
    if (rows.length === 0) {
      setMsg((t) => t("d_nov") + t("d_kept"));
      return;
    }
    setData({ source, rows });
    const { shown, more } = shortList(badLines);
    setMsg(
      (t) =>
        t("d_ld", { n: rows.length }) +
        (shown.length ? t("d_skip", { l: shown.join(", ") + (more ? t("d_more", { n: more }) : "") }) : ""),
    );
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const setMsg = (m: Msg) => setMsgState({ at: "top", m });
    const file = e.target.files?.[0];
    e.target.value = ""; // so loading the same file again still fires a change
    if (!file) return;
    if (file.size > PILOT_MAX_BYTES) {
      setMsg((t) => t("d_big", { rows: PILOT_MAX_ROWS }));
      return;
    }
    let text: string;
    try {
      text = await file.text(); // read in this browser; nothing is uploaded
    } catch {
      setMsg((t) => t("d_readfail") + t("d_kept"));
      return;
    }
    load(text, "file");
  }

  function backToSample() {
    setData({ source: "sample", rows: SAMPLE_ROWS });
    setMsgState({ at: "paste", m: (t) => t("d_back") });
  }

  const n = f.n;
  const byTotal = [...f.results].sort((a, b) => b.result.total - a.result.total); // stable: ties stay in CSV order
  const maxNotSure = Math.max(1, ...f.notSureByQuestion.map((x) => x.count));
  const drawn = f.notSureByQuestion.filter((x) => x.count > 0);
  const insight =
    drawn.length >= 2
      ? t("d_uins", { a: drawn[0].questionId, b: drawn[1].questionId })
      : drawn.length === 1
        ? t("d_uins1", { a: drawn[0].questionId })
        : t("d_unone");
  const pct = n ? Math.round((f.lowCount / n) * 100) : 0;
  const median = f.medianMinutes ?? 0;

  const kpis: [string, string, string][] = [
    [String(n), t("k1"), ""],
    [`${pct}%`, t("k2", { low: f.lowCount, n }), ""],
    [t("of", { a: f.matchCount, n }), t("k3"), t("k3c")],
    [time(median), t("k4"), t(median <= 5 ? "under5" : "over5")],
    [String(f.notSureDecidedCount), t("k5"), t("k5c", { u: f.notSureTotal })],
  ];

  const fmt = t("d_fmt").split(/\{(cols|low|higher)\}/);
  const code: Record<string, string> = { cols: "ref,project,pbt,answers,minutes,officer_route", low: "low", higher: "higher" };

  return (
    <div className="dash">
      <div className="dhead">
        <div>
          <h1>
            {t("d_h1")} {data.source === "sample" && <span className="pill sample">{t("d_badge")}</span>}
          </h1>
          <p className="lede">{t("d_sub", { low: f.lowCount, n, x: LOW_MAX, a: f.matchCount })}</p>
        </div>
        <div className="row noprint">
          <label className="btn filebtn">
            {t("d_load")}
            <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr" onChange={onFile} />
          </label>
          {/* An in-app link keeps the loaded rows: a typed address reloads the page (ticket 12). */}
          <Link className="btn" href="/burden">
            {t("d_toburden")}
          </Link>
        </div>
      </div>
      <p className="note">
        {data.source === "sample" ? t("d_src_s") : t(data.source === "file" ? "d_src_f" : "d_src_p", { n })}
      </p>
      <p className="toast noprint" role="status">
        {msg?.at === "top" ? msg.m(t) : ""}
      </p>

      <div className="kpis">
        {kpis.map(([v, label, c], i) => (
          <div className="kpi" key={i}>
            <b>{v}</b>
            <span>{label}</span>
            {c && (
              <>
                <br />
                <em>{c}</em>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="dgrid">
        <div>
          <h2>{t("d_routes")}</h2>
          <ul className="bars">
            {byTotal.map((r) => (
              <li className="hbar" key={r.row.line}>
                <span aria-hidden="true" title={name(r.row)}>
                  {r.row.ref}
                </span>
                <span className="sr">
                  {r.row.ref}{" "}
                  {t("d_bar_sr", { name: name(r.row), t: r.result.total, max: QUESTIONS.length, route: t(ROUTE_KEY[r.result.route]) })}
                </span>
                <span className="t" aria-hidden="true">
                  <i className={r.result.route === "Low exposure" ? "" : "c"} style={{ width: `${(r.result.total / QUESTIONS.length) * 100}%` }} />
                </span>
                <span className="v" aria-hidden="true">
                  {r.result.total}
                </span>
              </li>
            ))}
          </ul>
          <p className="note">{t("d_routes_n")}</p>

          <h2>{t("d_dims")}</h2>
          <ul className="bars">
            {DIMENSIONS.map((d) => {
              const c = f.dimensions[d.id];
              return (
                <li className="hbar" key={d.id}>
                  <span>{shortDim(d.id)}</span>
                  <span className="sr">{t("d_dim_sr", { h: c.high, m: c.moderate })}</span>
                  <span className="t split" aria-hidden="true">
                    <i className="c" style={{ width: `${n ? (c.high / n) * 100 : 0}%` }} />
                    <i className="m" style={{ width: `${n ? (c.moderate / n) * 100 : 0}%` }} />
                  </span>
                  <span className="v" aria-hidden="true">
                    {c.high}+{c.moderate}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="note">{t("d_dims_n")}</p>
        </div>

        <div>
          <h2>{t("d_uh")}</h2>
          <p className="note">{t("d_usub")}</p>
          <ul className="bars">
            {f.notSureByQuestion.map((x) => {
              const q = QUESTIONS.find((q) => q.id === x.questionId)!;
              const text = questionText(q)[lang];
              return (
                <li className="hbar" key={x.questionId}>
                  <span title={text}>{x.questionId}</span>
                  <span className="sr">{text}</span>
                  <span className="t" aria-hidden="true">
                    <i className="m" style={{ width: `${(x.count / maxNotSure) * 100}%` }} />
                  </span>
                  <span className="v">{x.count}</span>
                </li>
              );
            })}
          </ul>
          <p className="note">{insight}</p>
        </div>
      </div>

      <h2 id="d-apps">{t("d_apps")}</h2>
      <div className="scroll" role="region" aria-labelledby="d-apps" tabIndex={0}>
        <table className="heat">
          <thead>
            <tr>
              <th scope="col">{t("th_ref")}</th>
              <th scope="col">{t("th_proj")}</th>
              <th scope="col">{t("th_pbt")}</th>
              {DIMENSIONS.map((d) => (
                <th scope="col" key={d.id}>
                  {shortDim(d.id)}
                </th>
              ))}
              <th scope="col" className="n">
                {t("th_tot")}
              </th>
              <th scope="col">{t("th_tool")}</th>
              <th scope="col">{t("th_off")}</th>
              <th scope="col" className="n">
                {t("th_time")}
              </th>
            </tr>
          </thead>
          <tbody>
            {f.results.map((r) => {
              const low = r.result.route === "Low exposure";
              return (
                <tr key={r.row.line}>
                  <th scope="row">{r.row.ref}</th>
                  <td>
                    {name(r.row)}
                    {r.notSureDecided && (
                      <>
                        {" "}
                        <span className="tag Moderate">{t("usd")}</span>
                      </>
                    )}
                  </td>
                  <td className="nw">{r.row.pbt}</td>
                  {DIMENSIONS.map((d) => {
                    const rating = r.result.perDimension[d.id].rating;
                    return (
                      <td className="c" key={d.id}>
                        <span className={`tag ${rating}`}>{t(ratingKey(rating))}</span>
                      </td>
                    );
                  })}
                  <td className="n">{r.result.total}</td>
                  <td className={low ? "r-lo" : "r-hi"}>{routeWord(r.result.route)}</td>
                  <td>
                    {routeWord(r.row.officerRoute)}
                    {!r.matchesOfficer && (
                      <>
                        {" "}
                        <span className="tag High">{t("differs")}</span>
                      </>
                    )}
                  </td>
                  <td className="n">{time(r.row.minutes)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <details className="noprint">
        <summary>{t("d_paste_s")}</summary>
        <p className="note">
          {fmt.map((part, i) =>
            i % 2 ? <code key={i}>{code[part]}</code> : <Fragment key={i}>{part}</Fragment>,
          )}
        </p>
        <label htmlFor="d-paste">{t("d_paste_l")}</label>
        <textarea id="d-paste" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} />
        <div className="row">
          <button className="btn pri" type="button" onClick={() => load(paste, "paste")}>
            {t("d_apply")}
          </button>
          <button className="btn" type="button" onClick={backToSample}>
            {t("d_reset")}
          </button>
        </div>
        <p className="toast" role="status">
          {msg?.at === "paste" ? msg.m(t) : ""}
        </p>
      </details>
    </div>
  );
}
