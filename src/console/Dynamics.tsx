import { useState } from "react";
import data from "../data/dynamics.json";

const fmt = (n: number) => n.toLocaleString("ru-RU");
const num = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });

export default function Dynamics() {
  const [mode, setMode] = useState<"hours" | "events">("hours");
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
    </div>
  );
}
