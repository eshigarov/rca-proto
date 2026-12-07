import { useMemo, useState } from "react";
import data from "../data/kpe-day.json";

type Day = { d: string; kkd: number | null; cd: number; m1: number | null; bunk: number | null; ratio: number | null };
const days = data.days as Day[];
const k = data.kpi;

const fmt = (n: number, d = 1) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (iso: string) => iso.split("-").reverse().join(".");

function linePath(get: (x: Day) => number | null, min: number, max: number, W: number, H: number) {
  let d = ""; let started = false;
  days.forEach((x, i) => {
    const v = get(x);
    if (v == null) { started = false; return; }
    const px = (i / (days.length - 1)) * W;
    const py = H - ((v - min) / (max - min)) * H;
    d += (started ? " L" : " M") + px.toFixed(1) + " " + py.toFixed(1);
    started = true;
  });
  return d;
}

function Chart() {
  const W = 1000, H = 240;
  const series = [
    { key: "kkd", label: "ККД", color: "#e2564c", get: (x: Day) => x.kkd },
    { key: "cd", label: "КСМД", color: "#0b0b0c", get: (x: Day) => x.cd },
    { key: "m1", label: "Мельницы 1 ст.", color: "#2b4bff", get: (x: Day) => x.m1 },
  ];
  return (
    <div>
      <div className="flex items-center gap-4 small muted mb-2">
        {series.map((s) => <span key={s.key}><span style={{ display: "inline-block", width: 14, height: 2, background: s.color, marginRight: 6, verticalAlign: "middle" }} />{s.label}</span>)}
      </div>
      <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: 260, display: "block" }} preserveAspectRatio="none">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1="0" y1={H - (v / 100) * H} x2={W} y2={H - (v / 100) * H} stroke="#e8e4db" strokeWidth="1" />
            <text x="4" y={H - (v / 100) * H - 4} fontSize="10" fill="#8a8175">{v}%</text>
          </g>
        ))}
        {series.map((s) => <path key={s.key} d={linePath(s.get, 0, 100, W, H)} fill="none" stroke={s.color} strokeWidth="1.6" />)}
        {[0, 106, 212, 318, 424, 530, 637].map((i) => (
          <text key={i} x={(i / 637) * W} y={H - 4} fontSize="10" fill="#8a8175" textAnchor={i === 0 ? "start" : i === 637 ? "end" : "middle"}>{ru(days[i].d).slice(0, 5)}</text>
        ))}
      </svg>
    </div>
  );
}

export default function KpeDay() {
  const last = days[days.length - 1].d;
  const [date, setDate] = useState(last);
  const day = useMemo(() => days.find((x) => x.d === date) || days[days.length - 1], [date]);
  const hourly = (data.hourly as Record<string, number[]>)[day.d] || Array(24).fill(0);
  const top = (data.topByDay as Record<string, Array<{ asset: string; cause: string; h: number }>>)[day.d] || [];
  const maxH = Math.max(...hourly, 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">1.1 · выполнение КПЭ · 638 суток</p>
          <h1 className="h2 mt-1">КИО переделов, бункеры и безрудье по суткам</h1>
          <p className="small muted">01.01.2025 — 30.09.2026 · бункеры → конвейеры → КИО по переделам</p>
        </div>
        <span className="pill">2 линии ККД · 16 линий КСМД · 8 мельниц</span>
      </div>

      <div className="grid3" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
        <div className="kpi"><span className="mono">КИО ККД</span><b>{fmt(k.kkd)} %</b><span className="small muted">2 линии · среднесуточный</span></div>
        <div className="kpi"><span className="mono">КИО КСМД</span><b>{fmt(k.cd)} %</b><span className="small muted">16 линий (СД 6 + МД 10)</span></div>
        <div className="kpi"><span className="mono">КИО мельниц 1 ст.</span><b>{fmt(k.m1)} %</b><span className="small muted">8 мельниц</span></div>
        <div className="kpi"><span className="mono">средний уровень бункеров</span><b>{fmt(k.bunk, 2)}</b><span className="small muted">тыс. т на секцию · 4,0–5,0: {k.bunkShare} % суток</span></div>
        <div className="kpi"><span className="mono">остановка участка</span><b>{fmt(k.stop)} ч</b><span className="small muted">критерий СМ-19</span></div>
        <div className="kpi"><span className="mono">соотношение МД/СД</span><b>{fmt(k.ratio, 2)}</b><span className="small muted">маш.-ч МД на 1 маш.-ч СД</span></div>
        <div className="kpi"><span className="mono">безрудье ККД</span><b>{fmt(k.oreKkd, 0)}</b><span className="small muted">маш.-ч · {fmt(k.oreKkdShare)} % простоя ККД</span></div>
        <div className="kpi"><span className="mono">безрудье мельниц 1 ст.</span><b>{fmt(k.oreM1, 0)}</b><span className="small muted">маш.-ч · {fmt(k.oreM1Share)} % простоя мельниц</span></div>
      </div>

      <div className="card pad">
        <p className="mono mb-3">1.1 · КИО по суткам</p>
        <Chart />
      </div>

      <div className="grid2">
        <div className="card pad">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="mono">1.1.1 · сутки: главный простой и хронология</p>
            <input className="inp" type="date" min={days[0].d} max={last} value={day.d} onChange={(e) => setDate(e.target.value)} style={{ width: 160 }} />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            <div><span className="mono">ККД</span><div className="h3">{day.kkd == null ? "—" : fmt(day.kkd) + " %"}</div></div>
            <div><span className="mono">КСМД</span><div className="h3">{fmt(day.cd)} %</div></div>
            <div><span className="mono">мельницы</span><div className="h3">{day.m1 == null ? "—" : fmt(day.m1) + " %"}</div></div>
            <div><span className="mono">МД/СД</span><div className="h3">{day.ratio == null ? "—" : fmt(day.ratio, 2)}</div></div>
          </div>
          <p className="mono mt-4 mb-2">часы простоя по часам суток</p>
          <div className="flex items-end gap-1" style={{ height: 90 }}>
            {hourly.map((v, h) => (
              <div key={h} className="flex-1" title={h + ":00 — " + fmt(v, 1) + " ч"} style={{ height: Math.max(2, (v / maxH) * 86), background: v > 0 ? "var(--color-acid)" : "#e8e4db" }} />
            ))}
          </div>
          <div className="flex justify-between mono mt-1"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
        </div>

        <div className="card pad">
          <p className="mono mb-2">главные простои суток</p>
          {top.length === 0 && <p className="small muted">Записей нет.</p>}
          <div className="space-y-2">
            {top.map((t, i) => (
              <div key={i} className="flex items-start justify-between gap-3">
                <div><div className="small"><span className="mono" style={{ marginRight: 7 }}>{i + 1}</span><b>{t.asset}</b></div><div className="small muted">{t.cause}</div></div>
                <b className="small" style={{ whiteSpace: "nowrap" }}>{fmt(t.h, 2)} ч</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card pad">
        <p className="mono mb-2">1.1.2 · повторяющиеся паттерны</p>
        <table className="t">
          <thead><tr><th>Агрегат</th><th>Причина</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>Записей</th></tr></thead>
          <tbody>{(data.patterns as Array<{asset:string;cause:string;h:number;n:number}>).map((p, i) => (
            <tr key={i}><td>{p.asset}</td><td>{p.cause}</td><td style={{ textAlign: "right" }}>{fmt(p.h, 0)}</td><td style={{ textAlign: "right" }}>{p.n}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
