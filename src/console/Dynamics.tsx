import { useState } from "react";
import data from "../data/dynamics.json";
import agg from "../data/month-agg.json";
import sysClass from "../data/sys-class.json";
const SC = sysClass as any;
const M = agg.months as string[];
const ROWS = agg.rows as any[];
const LINKS = agg.links as any[];
const maxCell = Math.max(...ROWS.flatMap((r) => r.all), 1);

const fmt = (n: number) => n.toLocaleString("ru-RU");
const num = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });

export default function Dynamics() {
  const [mode, setMode] = useState<"hours" | "events">("hours");
  const [sel, setSel] = useState<string>("");
  const maxH = Math.max(...data.months.map((m) => m.ph + m.uh));
  const maxN = Math.max(...data.months.map((m) => m.pn + m.un));
  const max = mode === "hours" ? maxH : maxN;
  const totalN = data.plannedN + data.unplannedN;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">2.3 · динамика · 638 суток</p>
          <h1 className="h2 mt-1">Плановые и внеплановые простои</h1>
          <p className="small muted">Помесячная динамика без внутренних подразделений · 01.01.2025 — 30.09.2026</p>
        </div>
        <div className="flex gap-1">
          <button className={"btn btn-xs " + (mode === "hours" ? "btn-primary" : "btn-ghost")} onClick={() => setMode("hours")}>Часы</button>
          <button className={"btn btn-xs " + (mode === "events" ? "btn-primary" : "btn-ghost")} onClick={() => setMode("events")}>События</button>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">всего</span><b>{fmt(data.totalH)} ч</b><span className="small muted">{fmt(totalN)} событий · без внутренних</span></div>
        <div className="kpi"><span className="mono">плановые</span><b>{fmt(data.plannedH)} ч</b><span className="small muted">{Math.round((data.plannedH / data.totalH) * 100)} % · {fmt(data.plannedN)} записей</span></div>
        <div className="kpi"><span className="mono">внеплановые</span><b>{fmt(data.unplannedH)} ч</b><span className="small muted">{Math.round((data.unplannedH / data.totalH) * 100)} % · {fmt(data.unplannedN)} записей</span></div>
        <div className="kpi"><span className="mono">средняя длительность</span><b>{num(data.totalH / totalN, 2)} ч</b><span className="small muted">на запись</span></div>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">2.3.1 · соотношение по месяцам · {mode === "hours" ? "часы" : "события"}</p>
          <div className="flex items-center gap-3 small muted">
            <span><span style={{ display: "inline-block", width: 9, height: 9, background: "var(--color-ink)", marginRight: 5 }} />плановые</span>
            <span><span style={{ display: "inline-block", width: 9, height: 9, background: "var(--color-acid)", marginRight: 5 }} />внеплановые</span>
          </div>
        </div>
        <div className="mt-4 flex items-end gap-1" style={{ height: 220 }}>
          {data.months.map((m, i) => {
            const p = mode === "hours" ? m.ph : m.pn;
            const u = mode === "hours" ? m.uh : m.un;
            const total = p + u;
            const h = (total / max) * 200;
            return (
              <div key={m.ym} className="flex-1 flex flex-col justify-end items-center" title={m.ym + " · " + fmt(Math.round(total)) + (mode === "hours" ? " ч" : " записей")}>
                <div style={{ width: "100%", maxWidth: 34, height: h, display: "flex", flexDirection: "column" }}>
                  <div style={{ height: (u / total) * h, background: "var(--color-acid)" }} />
                  <div style={{ height: (p / total) * h, background: "var(--color-ink)" }} />
                </div>
                <div className="mono" style={{ fontSize: 9, marginTop: 4, whiteSpace: "nowrap", opacity: i % 3 === 0 ? 1 : 0 }}>
                  {m.ym.slice(2).replace("-", ".")}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">2.3.2 · помесячная таблица</p>
        <table className="t">
          <thead><tr><th>Месяц</th><th style={{ textAlign: "right" }}>Плановые, ч</th><th style={{ textAlign: "right" }}>Внеплановые, ч</th><th style={{ textAlign: "right" }}>Всего, ч</th><th style={{ textAlign: "right" }}>События</th><th style={{ textAlign: "right" }}>Средняя, ч</th><th style={{ textAlign: "right" }}>Доля внепл.</th></tr></thead>
          <tbody>{data.months.map((m) => {
            const th = m.ph + m.uh; const tn = m.pn + m.un;
            return (
              <tr key={m.ym}>
                <td><b>{m.ym}</b></td>
                <td style={{ textAlign: "right" }}>{fmt(Math.round(m.ph))}</td>
                <td style={{ textAlign: "right" }}>{fmt(Math.round(m.uh))}</td>
                <td style={{ textAlign: "right" }}><b>{fmt(Math.round(th))}</b></td>
                <td style={{ textAlign: "right" }}>{fmt(tn)}</td>
                <td style={{ textAlign: "right" }}>{num(th / tn, 2)}</td>
                <td style={{ textAlign: "right" }}>{Math.round((m.uh / th) * 100)} %</td>
              </tr>
            );
          })}</tbody>
          <tfoot><tr>
            <td><b>Итого</b></td>
            <td style={{ textAlign: "right" }}><b>{fmt(Math.round(data.plannedH))}</b></td>
            <td style={{ textAlign: "right" }}><b>{fmt(Math.round(data.unplannedH))}</b></td>
            <td style={{ textAlign: "right" }}><b>{fmt(Math.round(data.totalH))}</b></td>
            <td style={{ textAlign: "right" }}><b>{fmt(totalN)}</b></td>
            <td style={{ textAlign: "right" }}><b>{num(data.totalH / totalN, 2)}</b></td>
            <td style={{ textAlign: "right" }}><b>{Math.round((data.unplannedH / data.totalH) * 100)} %</b></td>
          </tr></tfoot>
        </table>
      </div>
      <div className="card pad overflow-x-auto">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="mono">2.3.3 · Тепловая карта: оборудование × месяцы</p>
          <span className="small muted">часы простоя · ось: агрегат · строк: {ROWS.length} · клик по строке — динамика ниже</span>
        </div>
        <table className="t mt-2" style={{ fontSize: 10 }}>
          <thead><tr><th style={{ textAlign: "left" }}>Агрегат</th>
            {M.map((m) => <th key={m} style={{ textAlign: "center", fontSize: 9 }}>{m.slice(2).replace("-", ".")}</th>)}
            <th style={{ textAlign: "right" }}>Итого</th></tr></thead>
          <tbody>{ROWS.map((r) => (
            <tr key={r.agg} onClick={() => setSel(r.agg === sel ? "" : r.agg)} style={{ cursor: "pointer", background: r.agg === sel ? "#f4f2ec" : undefined }}>
              <td style={{ whiteSpace: "nowrap", fontSize: 11 }}>{r.agg}</td>
              {r.all.map((v: number, i: number) => (
                <td key={i} title={r.agg + " · " + M[i] + ": " + num(v, 1) + " ч"}
                  style={{ textAlign: "center", background: "rgba(255,90,31," + (v / maxCell) * 0.9 + ")", color: v / maxCell > 0.55 ? "#fff" : undefined }}>
                  {v ? Math.round(v) : ""}
                </td>
              ))}
              <td style={{ textAlign: "right" }}><b>{num(r.total, 0)}</b></td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      <div className="card pad">
        <p className="mono mb-2">2.3.4 · ТОП простоев по узлам</p>
        <p className="small muted mb-2">связка «узел + причина» · сравнение последнего месяца с предыдущим</p>
        {LINKS.slice(0, 10).map((l) => {
          const last = l.series[l.series.length - 1], prev = l.series[l.series.length - 2] || 0;
          const d = last - prev;
          return (
            <div key={l.agg + l.cause} style={{ marginBottom: 7 }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.agg} · {l.cause}</span>
                <span className="mono small"><b>{num(l.total, 0)}</b> ч · {l.n} соб. · Δ {d > 0 ? "+" : ""}{num(d, 0)}</span>
              </div>
              <div style={{ height: 3, background: "var(--color-line)", marginTop: 3 }}>
                <div style={{ height: 3, width: (l.total / LINKS[0].total) * 100 + "%", background: "var(--color-acid)" }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card pad">
        <p className="mono mb-2">2.3.6 · Системные и разовые: по узлам и месяцам</p>
        <p className="small muted mb-2">
          показано 12 мес. из {M.length} · системных <b>{SC.cnt.sys}</b> · разовых <b>{SC.cnt.one}</b> · ниже порога {SC.cnt.low}
        </p>
        <p className="small muted mb-2">
          правило: окно {SC.rule.window} мес. с наработкой агрегата; связка значима при ≥ {SC.rule.minHours} ч за период
          или ≥ {Math.round(SC.rule.minShare * 100)} % часов узла; системная — в ≥ {SC.rule.monthsMin} месяцах окна, иначе разовая.
        </p>
        <div className="grid2">
          <div>
            <p className="mono">системные · топ по часам</p>
            {SC.sys.slice(0, 8).map((l: any) => (
              <div key={"s" + l.ag + l.pr + l.sp} className="small" style={{ marginBottom: 4 }}>
                {l.ag} · {l.pr} <span className="muted">· {num(l.h, 0)} ч · {l.mos} мес.</span>
              </div>
            ))}
          </div>
          <div>
            <p className="mono">разовые · топ по часам</p>
            {SC.one.slice(0, 8).map((l: any) => (
              <div key={"o" + l.ag + l.pr + l.sp} className="small" style={{ marginBottom: 4 }}>
                {l.ag} · {l.pr} <span className="muted">· {num(l.h, 1)} ч · {l.mos} мес.</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card pad">
        <div className="flex items-baseline justify-between gap-2">
          <p className="mono">2.3.7 · Динамика по выбранной строке</p>
          <button className="btn btn-xs btn-ghost" onClick={() => setSel("")}>Скрыть</button>
        </div>
        {!sel && <p className="small muted mt-2">Выберите строку в тепловой карте 2.3.3.</p>}
        {sel && (() => {
          const r = ROWS.find((x) => x.agg === sel);
          if (!r) return null;
          const mx = Math.max(1, ...r.all);
          return (
            <div className="mt-2">
              <p className="small muted">{sel} · {num(r.total, 0)} ч за период</p>
              <div className="flex items-end gap-1" style={{ height: 90 }}>
                {r.all.map((v: number, i: number) => (
                  <div key={i} title={M[i] + ": " + num(v, 1) + " ч"} style={{ flex: 1, height: Math.max(2, (v / mx) * 90) + "px", background: "var(--color-acid)" }} />
                ))}
              </div>
              <div className="flex gap-1 small muted mt-1">
                {r.all.map((_: number, i: number) => <span key={i} style={{ flex: 1, textAlign: "center", fontSize: 9 }}>{i % 3 === 0 ? M[i].slice(2).replace("-", ".") : ""}</span>)}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
