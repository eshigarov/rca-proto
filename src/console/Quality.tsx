import data from "../data/quality.json";
const kpi = data.kpi as any[];
const months = data.months as any[];
const top = data.top as any[];
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (ym: string) => ym.slice(2).replace("-", ".");
const COLORS = ["#0b0b0c", "#ff5a1f", "#2b4bff", "#1c6b32", "#b8410c", "#6f6c66"];
function path(key: string, color: string) {
  const W = 1000, H = 180;
  return months.map((m, i) => {
    const v = (m.pct[key] ?? 0) / 100;
    return (i ? "L" : "M") + ((i / (months.length - 1)) * W).toFixed(1) + " " + (H - v * H).toFixed(1);
  }).join(" ");
}
const total = data.owner.own + data.owner.other + data.owner.none;

export default function Quality() {
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">4.1 · данные</p>
        <h1 className="h2 mt-1">Наполненность классификатора</h1>
        <p className="small muted">{fmt(data.totalEvents)} склеенных событий · доля заполнения по событиям и часам</p>
      </div>

      <div className="card pad">
        <p className="mono mb-2">собственный / несобственный простой</p>
        <div className="flex" style={{ height: 18 }}>
          <div style={{ width: (data.owner.own / total) * 100 + "%", background: "var(--color-ink)" }} title="Собственный" />
          <div style={{ width: (data.owner.other / total) * 100 + "%", background: "var(--color-acid)" }} title="Несобственный" />
          <div style={{ width: (data.owner.none / total) * 100 + "%", background: "#d8d4cb" }} title="Не указано" />
        </div>
        <div className="flex flex-wrap gap-4 mt-2 small">
          <span>Собственный <b>{fmt(data.owner.own)}</b> ч</span>
          <span>Несобственный <b>{fmt(data.owner.other)}</b> ч</span>
          <span className="muted">не указано <b>{fmt(data.owner.none)}</b> ч</span>
        </div>
      </div>

      <div className="grid3" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
        {kpi.map((x) => (
          <div key={x.key} className="kpi">
            <span className="mono">{x.label}</span>
            <b>{fmt(x.events, 1)} %</b>
            <span className="small muted">{fmt(x.hours, 1)} % часов · {fmt(x.gaps)} пропусков</span>
          </div>
        ))}
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">4.1.1 · наполненность по месяцам</p>
          <div className="flex flex-wrap gap-3 small muted">
            {kpi.map((x, i) => <span key={x.key}><span style={{ display: "inline-block", width: 12, height: 2, background: COLORS[i], marginRight: 5, verticalAlign: "middle" }} />{x.label}</span>)}
          </div>
        </div>
        <svg viewBox="0 0 1000 180" style={{ width: "100%", height: 220, display: "block" }} preserveAspectRatio="none">
          {[0, 20, 40, 60, 80, 100].map((v) => <g key={v}><line x1="0" y1={180 - (v / 100) * 180} x2="1000" y2={180 - (v / 100) * 180} stroke="#e8e4db" /><text x="4" y={180 - (v / 100) * 180 - 4} fontSize="10" fill="#8a8175">{v}%</text></g>)}
          {kpi.map((x, i) => <path key={x.key} d={path(x.key, COLORS[i])} fill="none" stroke={COLORS[i]} strokeWidth="1.5" />)}
          {months.map((m, i) => i % 3 === 0 ? <text key={m.ym} x={(i / (months.length - 1)) * 1000} y={176} fontSize="10" fill="#8a8175" textAnchor={i === 0 ? "start" : "middle"}>{ru(m.ym)}</text> : null)}
        </svg>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">4.1.2 · что именно не классифицировано</p>
        <table className="t">
          <thead><tr><th>Причина</th><th>Агрегат</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>События</th><th style={{ textAlign: "right" }}>Без детальной</th><th style={{ textAlign: "right" }}>Без системной</th></tr></thead>
          <tbody>{top.map((r, i) => (
            <tr key={i}><td>{r.cause}</td><td>{r.agg}</td><td style={{ textAlign: "right" }}>{fmt(r.h, 1)}</td><td style={{ textAlign: "right" }}>{fmt(r.n)}</td><td style={{ textAlign: "right" }}>{fmt(r.noD)}</td><td style={{ textAlign: "right" }}>{fmt(r.noS)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
