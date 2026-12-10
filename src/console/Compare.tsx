import { useMemo, useState } from "react";
import data from "../data/compare-class.json";
import aggKpiJson from "../data/agg-kpi.json";
import relJson from "../data/reliability.json";

type Agg = { id: number; name: string; h: number; uh: number; n: number; avg: number; causes: Array<{ name: string; h: number }>; months: number[] };
const aggs = data.aggregates as Agg[];
const months = data.months as string[];
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (ym: string) => ym.slice(2).replace("-", ".");
const extra = (name: string) => {
  const k: any = (aggKpiJson as any[]).find((x) => x.name === name) || {};
  const r: any = (relJson.aggs as any[]).find((x) => x.name === name) || {};
  return {
    tech: (k.techPl || 0) + (k.techUn || 0),
    fail: r.fail || 0,
    mtbf: r.mtbf || 0,
    mttr: r.mttr || 0,
    mttf: k.mttf || 0,
    ktg: k.ktg || 0,
    kio: k.kio || 0,
  };
};

function Line({ vals, color, max }: { vals: number[]; color: string; max: number }) {
  const W = 1000, H = 180;
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - (v / max) * H] as const);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return <path d={d} fill="none" stroke={color} strokeWidth="1.8" />;
}

export default function Compare() {
  const [aId, setAId] = useState(4);
  const [bId, setBId] = useState(7);
  const a = aggs.find((x) => x.id === aId)!;
  const b = aggs.find((x) => x.id === bId)!;
  const max = Math.max(...a.months, ...b.months, 1);
  const delta = (x: number, y: number) => {
    const d = y - x;
    const p = x ? (d / x) * 100 : 0;
    return { d, p, cls: d > 0 ? "var(--color-acid-ink)" : d < 0 ? "#1c6b32" : "var(--color-mute)" };
  };
  const uhd = delta(a.uh, b.uh);
  const nd = delta(a.n, b.n);
  const ad = delta(a.avg, b.avg);
  const hd = delta(a.h, b.h);
  const metric = (label: string, x: number, y: number, d: { d: number; p: number; cls: string }, dec = 0, unit = "ч") => (
    <tr><td>{label}</td><td style={{ textAlign: "right" }}>{fmt(x, dec)} {unit}</td><td style={{ textAlign: "right" }}>{fmt(y, dec)} {unit}</td>
      <td style={{ textAlign: "right", color: d.cls }}>{d.d > 0 ? "+" : ""}{fmt(d.d, dec)} {unit} · {d.p > 0 ? "+" : ""}{fmt(d.p, 1)} %</td></tr>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">2.4 · анализ простоев</p>
          <h1 className="h2 mt-1">Сравнение двух объектов</h1>
          <p className="small muted">Период 01.01.2025 — 30.09.2026 · 638 суток · внеплановые простои</p>
        </div>
      </div>

      <div className="grid2">
        {[{ v: aId, set: setAId, x: a, tag: "Объект A" }, { v: bId, set: setBId, x: b, tag: "Объект B" }].map((o, i) => (
          <div className="card pad" key={i}>
            <div className="flex items-center justify-between gap-2">
              <span className="mono">{o.tag}</span>
              <select className="inp" style={{ maxWidth: 300 }} value={o.v} onChange={(e) => o.set(Number(e.target.value))}>
                {aggs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-3">
              <div><span className="mono">всего</span><div className="h3">{fmt(o.x.h)} ч</div></div>
              <div><span className="mono">внеплан</span><div className="h3">{fmt(o.x.uh)} ч</div></div>
              <div><span className="mono">событий</span><div className="h3">{fmt(o.x.n)}</div></div>
              <div><span className="mono">средняя</span><div className="h3">{fmt(o.x.avg, 2)} ч</div></div>
            </div>
            <p className="mono mt-3 mb-1">топ причин</p>
            {o.x.causes.slice(0, 3).map((c) => (
              <div key={c.name} className="flex justify-between gap-3 small"><span>{c.name}</span><b>{fmt(c.h)} ч</b></div>
            ))}
          </div>
        ))}
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">2.4.1 · динамика внеплановых простоев по месяцам</p>
          <div className="flex gap-4 small muted">
            <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--color-ink)", marginRight: 6, verticalAlign: "middle" }} />{a.name}</span>
            <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--color-acid)", marginRight: 6, verticalAlign: "middle" }} />{b.name}</span>
          </div>
        </div>
        <svg viewBox="0 0 1000 180" style={{ width: "100%", height: 210, display: "block" }} preserveAspectRatio="none">
          {[0, 0.25, 0.5, 0.75, 1].map((p) => <line key={p} x1="0" y1={180 - p * 180} x2="1000" y2={180 - p * 180} stroke="#e8e4db" strokeWidth="1" />)}
          <Line vals={a.months} color="#0b0b0c" max={max} />
          <Line vals={b.months} color="#ff5a1f" max={max} />
          {months.map((m, i) => i % 3 === 0 ? <text key={m} x={(i / (months.length - 1)) * 1000} y={176} fontSize="10" fill="#8a8175" textAnchor={i === 0 ? "start" : "middle"}>{ru(m)}</text> : null)}
        </svg>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">2.4.2 · итоги и разница B − A</p>
        <table className="t">
          <thead><tr><th>Показатель</th><th style={{ textAlign: "right" }}>{a.name}</th><th style={{ textAlign: "right" }}>{b.name}</th><th style={{ textAlign: "right" }}>Разница</th></tr></thead>
          <tbody>
            {metric("Простой всего", a.h, b.h, hd)}
            {metric("Внеплановый простой", a.uh, b.uh, uhd)}
            {metric("Событий", a.n, b.n, nd, 0, "")}
            {metric("Средняя длительность", a.avg, b.avg, ad, 2)}
          </tbody>
        </table>
        <p className="small muted mt-3">Красным — где B хуже A, зелёным — где лучше. Сравнение идёт по внеплановым часам, как в оригинале.</p>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">2.4.3 · Сравнение — дельта Б − А по ключевым показателям</p>
        <table className="t">
          <thead><tr><th>Показатель</th><th style={{ textAlign: "right" }}>{a.name}</th><th style={{ textAlign: "right" }}>{b.name}</th><th style={{ textAlign: "right" }}>Дельта Б − А</th></tr></thead>
          <tbody>
            {metric("Доля внеплановых", a.h ? (a.uh / a.h) * 100 : 0, b.h ? (b.uh / b.h) * 100 : 0, delta(a.h ? (a.uh / a.h) * 100 : 0, b.h ? (b.uh / b.h) * 100 : 0), 1, "%")}
            {metric("Технические простои", extra(a.name).tech, extra(b.name).tech, delta(extra(a.name).tech, extra(b.name).tech), 0, "ч")}
            {metric("Отказов", extra(a.name).fail, extra(b.name).fail, delta(extra(a.name).fail, extra(b.name).fail), 0, "")}
            {metric("MTBF", extra(a.name).mtbf, extra(b.name).mtbf, delta(extra(a.name).mtbf, extra(b.name).mtbf), 1, "ч")}
            {metric("MTTR", extra(a.name).mttr, extra(b.name).mttr, delta(extra(a.name).mttr, extra(b.name).mttr), 2, "ч")}
            {metric("MTTF", extra(a.name).mttf, extra(b.name).mttf, delta(extra(a.name).mttf, extra(b.name).mttf), 1, "сут")}
            {metric("КТГ", extra(a.name).ktg, extra(b.name).ktg, delta(extra(a.name).ktg, extra(b.name).ktg), 2, "%")}
            {metric("КИО", extra(a.name).kio, extra(b.name).kio, delta(extra(a.name).kio, extra(b.name).kio), 2, "%")}
          </tbody>
        </table>
        <p className="small muted mt-3">MTBF, MTTR, MTTF, КТГ и КИО считаются только для уровня «агрегат» (баланс фонда времени раздела 1.3).</p>
      </div>
    </div>
  );
}
