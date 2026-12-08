import data from "../data/summary.json";

const fmt = (n: number) => n.toLocaleString("ru-RU");
const pct = (n: number, d: number) => (Math.round((n / d) * 1000) / 10).toFixed(1).replace(".", ",");

export default function Summary() {
  const maxMonth = Math.max(...data.months.map((m) => m.planned + m.unplanned));
  const maxAgg = Math.max(...data.topAgg.map((a) => a.hours));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">2.1 · свод · 638 суток</p>
          <h1 className="h2 mt-1">Куда уходит время простоя</h1>
          <p className="small muted">Собственный простой · без внутренних подразделений (32 522 ч учтены в КИО) · 01.01.2025 — 30.09.2026</p>
        </div>
        <span className="pill">{fmt(data.total)} ч</span>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">собственный простой</span><b>{fmt(data.total)} ч</b><span className="small muted">{fmt(data.events)} событий · {String(data.perDay).replace(".", ",")} ч/сут</span></div>
        <div className="kpi"><span className="mono">внеплановые</span><b>{fmt(data.unplanned)} ч</b><span className="small muted">{pct(data.unplanned, data.total)} % · {Math.round(data.unplanned / 638)} ч/сут</span></div>
        <div className="kpi"><span className="mono">плановые</span><b>{fmt(data.planned)} ч</b><span className="small muted">{pct(data.planned, data.total)} %</span></div>
        <div className="kpi"><span className="mono">агрегатов в расчёте</span><b>36</b><span className="small muted">линии, тракты, конвейеры</span></div>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">2.1.2 · динамика простоя по месяцам</p>
          <div className="flex items-center gap-3 small muted">
            <span><span style={{ display: "inline-block", width: 9, height: 9, background: "var(--color-ink)", marginRight: 5 }} />плановые</span>
            <span><span style={{ display: "inline-block", width: 9, height: 9, background: "var(--color-acid)", marginRight: 5 }} />внеплановые</span>
          </div>
        </div>
        <div className="mt-4 flex items-end gap-1" style={{ height: 220 }}>
          {data.months.map((m, i) => {
            const total = m.planned + m.unplanned;
            const h = (total / maxMonth) * 200;
            return (
              <div key={m.ym} className="flex-1 flex flex-col justify-end items-center" title={m.ym + ": " + fmt(Math.round(total)) + " ч"}>
                <div style={{ width: "100%", maxWidth: 34, height: h, display: "flex", flexDirection: "column" }}>
                  <div style={{ height: (m.unplanned / total) * h, background: "var(--color-acid)" }} />
                  <div style={{ height: (m.planned / total) * h, background: "var(--color-ink)" }} />
                </div>
                <div className="mono" style={{ fontSize: 9, marginTop: 4, whiteSpace: "nowrap", opacity: i % 3 === 0 ? 1 : 0 }}>
                  {m.ym.slice(2).replace("-", ".")}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono">2.1.3 · ТОП-12 агрегатов по простою</p>
          <div className="mt-3 space-y-2">
            {data.topAgg.map((a, i) => (
              <div key={a.name}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="small"><span className="mono" style={{ marginRight: 7 }}>{i + 1}</span>{a.name}</span>
                  <b className="small">{fmt(a.hours)} ч</b>
                </div>
                <div style={{ height: 3, background: "#e8e4db", marginTop: 4 }}>
                  <div style={{ width: (a.hours / maxAgg) * 100 + "%", height: "100%", background: "var(--color-ink)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <div className="card pad">
            <p className="mono">структура по типам</p>
            <table className="t mt-2">
              <thead><tr><th>Тип</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>Доля</th></tr></thead>
              <tbody>{data.types.map((t) => (
                <tr key={t.name}><td>{t.name}</td><td style={{ textAlign: "right" }}>{fmt(t.hours)}</td><td style={{ textAlign: "right" }}>{pct(t.hours, data.total)} %</td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className="card pad">
            <p className="mono">ТОП-5 причин</p>
            <div className="mt-2 space-y-1.5">
              {data.topCauses.slice(0, 5).map((c) => (
                <div key={c.name} className="flex justify-between gap-3 small"><span>{c.name}</span><b>{fmt(c.hours)} ч</b></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
