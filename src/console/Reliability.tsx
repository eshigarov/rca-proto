import data from "../data/reliability.json";
import aggKpi from "../data/agg-kpi.json";
const k = data.kpi;
const aggByName = new Map((aggKpi as any[]).map((a) => [a.name, a]));
const mttfRows = (data.aggs as any[])
  .map((x) => {
    const a: any = aggByName.get(x.name) || {};
    return { ...x, mttf: a.mttf ?? null, cycles: a.cycles || 0, censored: a.censored || 0, ktg: a.ktg ?? 0 };
  })
  .sort((p, q) => (p.mttf ?? 1e9) - (q.mttf ?? 1e9));
const maxMttf = Math.max(1, ...mttfRows.map((r) => r.mttf || 0));
const aggs = (data.aggs as any[]).filter((x) => x.fail > 0);
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const mtbf = [...aggs].filter((x) => x.mtbf != null).sort((a, b) => a.mtbf - b.mtbf).slice(0, 15);
const mttr = [...aggs].filter((x) => x.mttr != null).sort((a, b) => b.mttr - a.mttr).slice(0, 15);
const maxB = Math.max(...mtbf.map((x) => x.mtbf), 1);
const maxT = Math.max(...mttr.map((x) => x.mttr), 1);

const TCAL_DAYS = 638;
const FAIL_TARGET = Math.round((1953.6 + 3003.1) * TCAL_DAYS / 365);

export default function Reliability() {
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">1.4 · выполнение КПЭ</p>
        <h1 className="h2 mt-1">Надёжность парка КСМД: MTBF, MTTR, MTTF, частота отказов</h1>
        <p className="small muted">638 суток · отказ = технический неплановый простой, склеенный в событие</p>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">MTBF по парку</span><b>{fmt(k.mtbf, 1)} ч</b><span className="small muted">наработки на отказ</span></div>
        <div className="kpi"><span className="mono">MTTR по парку</span><b>{fmt(k.mttr, 2)} ч</b><span className="small muted">на восстановление</span></div>
        <div className="kpi"><span className="mono">MTTF по парку</span><b>{fmt(k.mttf, 1)} сут.</b><span className="small muted">выпусков {fmt(k.cycles)} · без отказа {fmt(k.censoredShare)} %</span></div>
        <div className="kpi"><span className="mono">отказов за период</span><b>{fmt(k.fail)}</b><span className="small muted">склеенных событий</span></div>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">часы отказов</span><b>{fmt(k.failH)} ч</b><span className="small muted">{fmt(k.failShare, 1)} % КФВ · цель {fmt(FAIL_TARGET)} ч — хуже на {fmt(Math.round(k.failH - FAIL_TARGET))} ч ({Math.round((k.failH / FAIL_TARGET - 1) * 100)} %)</span></div>
        <div className="kpi"><span className="mono">наработка</span><b>{fmt(k.work)} ч</b><span className="small muted">КФВ минус все простои</span></div>
        <div className="kpi"><span className="mono">частота отказов</span><b>{fmt(k.rate, 2)}</b><span className="small muted">на 1000 ч наработки</span></div>
        <div className="kpi"><span className="mono">календарный фонд</span><b>{fmt(k.cal)} ч</b><span className="small muted">36 единиц × 638 сут × 24</span></div>
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">1.4.1 · MTBF по агрегатам · часы наработки на отказ</p>
          <div className="space-y-1.5">
            {mtbf.map((x) => (
              <div key={x.id}>
                <div className="flex justify-between gap-3 small"><span>{x.name}</span><b>{fmt(x.mtbf, 0)}</b></div>
                <div style={{ height: 3, background: "#e8e4db", marginTop: 2 }}><div style={{ width: (x.mtbf / maxB) * 100 + "%", height: "100%", background: "var(--color-ink)" }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card pad">
          <p className="mono mb-2">1.4.2 · MTTR по агрегатам · часы на восстановление</p>
          <div className="space-y-1.5">
            {mttr.map((x) => (
              <div key={x.id}>
                <div className="flex justify-between gap-3 small"><span>{x.name}</span><b>{fmt(x.mttr, 2)}</b></div>
                <div style={{ height: 3, background: "#e8e4db", marginTop: 2 }}><div style={{ width: (x.mttr / maxT) * 100 + "%", height: "100%", background: "var(--color-acid)" }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card pad">
        <p className="mono mb-2">1.4.3 · MTTF по агрегатам</p>
        <p className="small muted mb-2">сутки от выпуска из ремонта до первой внеплановой остановки · доля циклов без отказа</p>
        {mttfRows.slice(0, 20).map((x) => (
          <div key={x.name} style={{ marginBottom: 6 }}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.name}</span>
              <span className="mono small">
                <b>{x.mttf == null ? "—" : fmt(x.mttf, 1)}</b> сут · {x.censored} % без отк.
              </span>
            </div>
            <div style={{ height: 3, background: "var(--color-line)", marginTop: 3 }}>
              <div style={{ height: 3, width: Math.min(100, ((x.mttf || 0) / maxMttf) * 100) + "%", background: "var(--color-acid)" }} />
            </div>
          </div>
        ))}
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">1.4.4 · Показатели надёжности по агрегатам</p>
        <p className="small muted mb-2">MTBF · MTTR · MTTF · циклы без отказа</p>
        <table className="t">
          <thead><tr><th>Агрегат</th><th style={{ textAlign: "right" }}>Отказов</th><th style={{ textAlign: "right" }}>Часы отказов</th><th style={{ textAlign: "right" }}>Наработка, ч</th><th style={{ textAlign: "right" }}>MTBF, ч</th><th style={{ textAlign: "right" }}>MTTR, ч</th><th style={{ textAlign: "right" }}>MTTF, сут</th><th style={{ textAlign: "right" }}>Циклов без отказа</th><th style={{ textAlign: "right" }}>Отказов / 1000 ч</th><th style={{ textAlign: "right" }}>КТГ, %</th></tr></thead>
          <tbody>{mttfRows.map((x) => (
            <tr key={x.name}>
              <td>{x.name}</td>
              <td style={{ textAlign: "right" }}>{fmt(x.fail)}</td>
              <td style={{ textAlign: "right" }}>{fmt(x.failH, 1)}</td>
              <td style={{ textAlign: "right" }}>{fmt(x.work)}</td>
              <td style={{ textAlign: "right" }}>{x.mtbf == null ? "—" : fmt(x.mtbf, 1)}</td>
              <td style={{ textAlign: "right" }}>{x.mttr == null ? "—" : fmt(x.mttr, 2)}</td>
              <td style={{ textAlign: "right" }}>{x.mttf == null ? "—" : fmt(x.mttf, 1)}</td>
              <td style={{ textAlign: "right" }}>{x.censored} % <span className="muted">· {x.cycles} цикл.</span></td>
              <td style={{ textAlign: "right" }}>{x.rate == null ? "—" : fmt(x.rate, 2)}</td>
              <td style={{ textAlign: "right" }}>{fmt(x.ktg, 2)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
