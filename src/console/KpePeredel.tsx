import { useState } from "react";
import data from "../data/kpe-views.json";

type G = { label: string; units: number; note: string; ktg: number; kg: number; kio: number; cal: number; planned: number; unplTech: number; unplOther: number; work: number };
const groups = data.groups as G[];
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });

export default function KpePeredel() {
  const [i, setI] = useState(0);
  const g = groups[i];
  const other = Math.max(0, g.cal - g.work - g.planned - g.unplTech);
  const pct = (h: number) => (h / g.cal) * 100;
  const rows = [
    { l: "Календарный фонд", v: 100, h: g.cal, kind: "base" },
    { l: "Плановые простои", v: -pct(g.planned), h: g.planned, kind: "minus" },
    { l: "Внеплановые технические", v: -pct(g.unplTech), h: g.unplTech, kind: "minus" },
    { l: "КТГ", v: g.ktg, h: g.cal - g.planned - g.unplTech, kind: "sum" },
    { l: "Прочие остановки", v: -pct(other), h: other, kind: "minus" },
    { l: "КИО", v: g.kio, h: g.work, kind: "sum" },
  ];
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">1.2 · выполнение КПЭ</p>
        <h1 className="h2 mt-1">КТГ и КИО переделов: водопад от календарного фонда</h1>
        <p className="small muted">638 суток · 01.01.2025 — 30.09.2026 · КТГ = Тисп / Ткал · КИО = Траб / Ткал</p>
      </div>

      <div className="grid3" style={{ gridTemplateColumns: "repeat(5,minmax(0,1fr))" }}>
        {groups.map((x, k) => (
          <button key={x.label} className={"card pad text-left" + (k === i ? " " : "")} onClick={() => setI(k)}
            style={{ borderColor: k === i ? "var(--color-ink)" : undefined, boxShadow: k === i ? "0 10px 24px -20px rgba(11,11,12,.6)" : undefined }}>
            <p className="mono">{x.units} ед. · {x.note}</p>
            <div className="h3 mt-1">{x.label}</div>
            <div className="mt-2 flex items-baseline gap-2"><b style={{ fontSize: 22 }}>{fmt(x.ktg, 1)}</b><span className="small muted">/ {fmt(x.kio, 1)}</span></div>
            <p className="mono">КТГ / КИО, %</p>
          </button>
        ))}
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">{g.label} · водопад</p>
          <span className="pill">{g.units} агрегатов · КФВ {fmt(g.cal)} ч</span>
        </div>
        <div className="mt-4 space-y-2">
          {rows.map((r) => (
            <div key={r.l} className="flex items-center gap-3">
              <div className="small" style={{ width: 200 }}>{r.l}</div>
              <div className="flex-1" style={{ height: 16, background: "#eeeae2", position: "relative" }}>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.min(100, Math.abs(r.v)) + "%", background: r.kind === "base" ? "#d8d4cb" : r.kind === "sum" ? "var(--color-ink)" : "var(--color-acid)" }} />
              </div>
              <div className="small" style={{ width: 150, textAlign: "right" }}>
                <b>{r.v > 0 && r.kind === "minus" ? "" : ""}{fmt(Math.abs(r.v), 2)} %</b>
                <span className="muted"> · {fmt(r.h)} ч</span>
              </div>
            </div>
          ))}
        </div>
        <p className="small muted mt-3">Водопад читается сверху вниз: от календарного фонда отнимаются плановые и внеплановые технические простои — получается КТГ; затем прочие остановки — КИО.</p>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">состав времени · {g.label}</p>
        <table className="t">
          <thead><tr><th>Компонент</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>Доля КФВ</th></tr></thead>
          <tbody>
            {[["Календарный фонд", g.cal], ["Плановые простои", g.planned], ["Внеплановые технические", g.unplTech], ["Прочие остановки", other], ["Время работы", g.work]].map(([l, v]) => (
              <tr key={l as string}><td>{l}</td><td style={{ textAlign: "right" }}>{fmt(v as number)}</td><td style={{ textAlign: "right" }}>{fmt(((v as number) / g.cal) * 100, 2)} %</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
