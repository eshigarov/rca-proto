import data from "../data/kpe-views.json";
import aggKpi from "../data/agg-kpi.json";

/** худшие по КТГ агрегаты (файл уже отсортирован по КТГ) */
const aggWorst = (aggKpi as any[]).slice(0, 22);
const k = data.kpi;
const months = data.months as Array<{ ym: string; ktg: number; kg: number; kio: number; ut: number; uo: number; pt: number; pchr: number }>;
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (ym: string) => ym.slice(2).replace("-", ".");
function line(get: (m: any) => number, color: string) {
  const W = 1000, H = 180;
  return months.map((m, i) => {
    const v = (get(m) - 60) / 40;
    return (i ? "L" : "M") + ((i / (months.length - 1)) * W).toFixed(1) + " " + (H - v * H).toFixed(1);
  }).join(" ");
}
export default function KpeMonth() {
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">1.3 · выполнение КПЭ</p>
        <h1 className="h2 mt-1">КТГ, КГ и КИО за период</h1>
        <p className="small muted">638 суток · 36 единиц оборудования · методика СГОК</p>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">КТГ</span><b>{fmt(k.ktg, 2)} %</b><span className="small muted">Тисп {fmt(k.serv)} / Ткал {fmt(k.cal)} ч</span></div>
        <div className="kpi"><span className="mono">КГ</span><b>{fmt(k.kg, 2)} %</b><span className="small muted">Траб {fmt(k.work)} / Тном {fmt(k.nom)} ч</span></div>
        <div className="kpi"><span className="mono">КИО</span><b>{fmt(k.kio, 2)} %</b><span className="small muted">Траб {fmt(k.work)} / Ткал {fmt(k.cal)} ч</span></div>
        <div className="kpi"><span className="mono">неисправное время</span><b>{fmt(k.unserv)} ч</b><span className="small muted">Тпл.технич + Твн.технич</span></div>
      </div>

      <div className="card pad">
        <p className="mono mb-2">баланс времени</p>
        <div className="grid3" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
          {[["Календарный фонд", k.cal], ["Номинальное время", k.nom], ["Время работы", k.work], ["Резерв", k.res], ["ППР", k.ppr], ["Плановые технические", k.pt], ["Внеплановые технические", k.ut], ["Прочие внеплановые", k.uo]].map(([l, v]) => (
            <div key={l as string} className="card pad" style={{ padding: 12 }}>
              <span className="mono">{l}</span>
              <div className="h3">{fmt(v as number)} ч</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">1.3.1 · КТГ, КГ и КИО по месяцам</p>
          <div className="flex gap-4 small muted">
            <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--color-ink)", marginRight: 6, verticalAlign: "middle" }} />КТГ</span>
            <span><span style={{ display: "inline-block", width: 14, height: 2, background: "var(--color-acid)", marginRight: 6, verticalAlign: "middle" }} />КГ</span>
            <span><span style={{ display: "inline-block", width: 14, height: 2, background: "#2b4bff", marginRight: 6, verticalAlign: "middle" }} />КИО</span>
          </div>
        </div>
        <svg viewBox="0 0 1000 180" style={{ width: "100%", height: 220, display: "block" }} preserveAspectRatio="none">
          {[60, 70, 80, 90, 100].map((v) => <g key={v}><line x1="0" y1={180 - ((v - 60) / 40) * 180} x2="1000" y2={180 - ((v - 60) / 40) * 180} stroke="#e8e4db" /><text x="4" y={180 - ((v - 60) / 40) * 180 - 4} fontSize="10" fill="#8a8175">{v}%</text></g>)}
          <path d={line((m) => m.ktg, "#0b0b0c")} fill="none" stroke="#0b0b0c" strokeWidth="1.6" />
          <path d={line((m) => m.kg, "#ff5a1f")} fill="none" stroke="#ff5a1f" strokeWidth="1.6" />
          <path d={line((m) => m.kio, "#2b4bff")} fill="none" stroke="#2b4bff" strokeWidth="1.6" />
          {months.map((m, i) => i % 3 === 0 ? <text key={m.ym} x={(i / (months.length - 1)) * 1000} y={176} fontSize="10" fill="#8a8175" textAnchor={i === 0 ? "start" : "middle"}>{ru(m.ym)}</text> : null)}
        </svg>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">1.3.2 · по месяцам</p>
        <table className="t">
          <thead><tr><th>Месяц</th><th style={{ textAlign: "right" }}>КТГ</th><th style={{ textAlign: "right" }}>КГ</th><th style={{ textAlign: "right" }}>КИО</th><th style={{ textAlign: "right" }}>Плановые, ч</th><th style={{ textAlign: "right" }}>Внепл. техн., ч</th><th style={{ textAlign: "right" }}>Прочие, ч</th></tr></thead>
          <tbody>{months.map((m) => (
            <tr key={m.ym}><td><b>{m.ym}</b></td><td style={{ textAlign: "right" }}>{fmt(m.ktg, 1)}</td><td style={{ textAlign: "right" }}>{fmt(m.kg, 1)}</td><td style={{ textAlign: "right" }}>{fmt(m.kio, 1)}</td><td style={{ textAlign: "right" }}>{fmt(m.pt)}</td><td style={{ textAlign: "right" }}>{fmt(m.ut)}</td><td style={{ textAlign: "right" }}>{fmt(m.uo)}</td></tr>
          ))}</tbody>
        </table>
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">1.3.3 · КТГ и КИО по агрегатам</p>
          <p className="small muted mb-2">сортировка по КТГ, худшие сверху</p>
          {aggWorst.map((a: any) => (
            <div key={a.name} style={{ marginBottom: 6 }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</span>
                <b className="mono">{fmt(a.ktg, 1)} %</b>
              </div>
              <div style={{ height: 3, background: "var(--color-line)", marginTop: 3 }}>
                <div style={{ height: 3, width: a.ktg + "%", background: "var(--color-ink)" }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card pad">
          <p className="mono mb-2">1.3.4 · КГ по агрегатам</p>
          <p className="small muted mb-2">остаток до 100 % — потери номинального времени по категориям СГОК</p>
          {aggWorst.map((a: any) => {
            const lossTechUn = (a.techUn / a.cal) * 100;
            const lossOther = ((a.tehnolUn + a.org) / a.cal) * 100;
            const lossTehnolPl = (a.tehnolPl / a.cal) * 100;
            const lossTechPl = ((a.techPl - a.ppr) / a.cal) * 100;
            const rest = Math.max(0, 100 - a.kg - lossTechUn - lossOther - lossTehnolPl - lossTechPl);
            return (
              <div key={a.name} style={{ marginBottom: 7 }}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</span>
                  <b className="mono">{fmt(a.kg, 1)} %</b>
                </div>
                <div className="flex" style={{ height: 5, marginTop: 3, background: "var(--color-line)" }}>
                  <i style={{ width: a.kg + "%", background: "var(--color-ink)" }} />
                  <i style={{ width: lossTechUn + "%", background: "#c2410c" }} />
                  <i style={{ width: lossOther + "%", background: "#e3b04b" }} />
                  <i style={{ width: lossTehnolPl + "%", background: "#9aa0a6" }} />
                  <i style={{ width: lossTechPl + "%", background: "#c9c4b8" }} />
                  <i style={{ width: rest + "%", background: "#efeee9" }} />
                </div>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2 mt-2 small muted">
            <span>■ КГ</span><span style={{ color: "#c2410c" }}>■ Твн. технич</span><span style={{ color: "#e3b04b" }}>■ Твн прочие</span>
            <span style={{ color: "#9aa0a6" }}>■ Тпл. технол без резерва</span><span>■ Тпл. технич вне ППР</span><span>■ требует классификации</span>
          </div>
        </div>
      </div>
    </div>
  );
}
