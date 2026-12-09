import { useMemo, useState } from "react";
import ev from "../data/home-events.json";

const E = ev as any;
const TYPES: string[] = E.types, AGGS: string[] = E.aggs, CAUSES: string[] = E.causes, ZONES: string[] = E.zones;
const MACS: string[] = E.macs, MECS: string[] = E.mecs, SLUS: string[] = E.slus;
const D = E.d as number[], A = E.a as number[], C = E.c as number[], Z = E.z as number[], T = E.t as number[], H = E.h as number[];
const MC = E.mc as number[], MH = E.mh as number[], SL = E.sl as number[], SH = E.sh as number[];
const N = H.length;
const D0 = Date.UTC(2025, 0, 1);
const UNITS = 36;
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const iso = (day: number) => new Date(D0 + day * 86400000).toISOString().slice(0, 10);
const dayOf = (s: string) => Math.round((Date.parse(s + "T00:00:00Z") - D0) / 86400000);
const ru = (s: string) => s.split("-").reverse().join(".");
const RESERVE_FULL = 2877.7;
const GOALS = { ktg: 85.5, kg: 86.8, kio: 75.7 };
/** округление «половина вниз» — как в исходнике: 2,15 -> 2,1; 8,69 -> 8,7 */
const halfDown = (x: number) => { const y = x * 10, f = Math.floor(y), frac = y - f; return (frac > 0.5 + 1e-9 ? f + 1 : f) / 10; };

type F = { types: Set<number>; zones: Set<string>; shifts: Set<number>; agg: string; cause: string; mac: string; mec: string; slu: string };

export default function Home({ go, onOpenRca }: { go: (r: string) => void; onOpenRca: () => void }) {
  const [from, setFrom] = useState("2025-01-01");
  const [to, setTo] = useState("2026-09-30");
  const [preset, setPreset] = useState<"all" | "ytd" | "q" | "m" | "d30">("all");
  const [openF, setOpenF] = useState(false);
  const [f, setF] = useState<F>({ types: new Set(), zones: new Set(), shifts: new Set(), agg: "", cause: "", mac: "", mec: "", slu: "" });

  const setPeriod = (p: typeof preset) => {
    setPreset(p);
    const end = "2026-09-30", endDay = dayOf(end);
    if (p === "all") { setFrom("2025-01-01"); setTo(end); }
    if (p === "ytd") { setFrom("2026-01-01"); setTo(end); }
    if (p === "d30") { setFrom(iso(endDay - 29)); setTo(end); }
    if (p === "q") { setFrom(iso(endDay - 90)); setTo(end); }
    if (p === "m") { setFrom(iso(endDay - 29)); setTo(end); }
  };

  const calc = useMemo(() => {
    const d0 = Math.max(0, dayOf(from)), d1 = Math.min(637, dayOf(to));
    const days = d1 - d0 + 1;
    const cal = 24 * days * UNITS;
    let all = 0, techPl = 0, techUn = 0, unpl = 0, ppr = 0, n = 0;
    const byAgg = new Map<number, number>(), byCause = new Map<number, number>();
    for (let i = 0; i < N; i++) {
      const day = D[i];
      if (day < d0 || day > d1) continue;
      if (f.types.size && !f.types.has(T[i])) continue;
      if (f.zones.size && !f.zones.has(ZONES[Z[i]])) continue;
      if (f.shifts.size && !f.shifts.has(SH[i])) continue;
      if (f.agg && AGGS[A[i]] !== f.agg) continue;
      if (f.cause && CAUSES[C[i]] !== f.cause) continue;
      if (f.mac && MACS[MC[i]] !== f.mac) continue;
      if (f.mec && MECS[MH[i]] !== f.mec) continue;
      if (f.slu && SLUS[SL[i]] !== f.slu) continue;
      const hrs = H[i];
      all += hrs; n++;
      const ty = TYPES[T[i]];
      const isPlanned = ty === "Технические плановые" || ty === "Технологические плановые";
      if (isPlanned) { /* плановые */ } else {
        unpl += hrs;
        byAgg.set(A[i], (byAgg.get(A[i]) || 0) + hrs);
        byCause.set(C[i], (byCause.get(C[i]) || 0) + hrs);
      }
      if (ty === "Технические плановые") techPl += hrs;
      if (ty === "Технические неплановые") techUn += hrs;
      if ((CAUSES[C[i]] || "").startsWith("Планово-предупредительный ремонт")) ppr += hrs;
    }
    const reserve = RESERVE_FULL * (days / 638);
    const work = cal - all;
    const nom = cal - ppr - reserve;
    const top = (m2: Map<number, number>, names: string[]) => [...m2.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5)
      .map(([k, v]) => ({ name: names[k], hours: v }));
    return {
      days, cal, all, techPl, techUn, unpl, n, ppr,
      ktg: cal ? ((cal - techPl - techUn) / cal) * 100 : 0,
      kg: nom > 0 ? (work / nom) * 100 : 0,
      kio: cal ? (work / cal) * 100 : 0,
      topAgg: top(byAgg, AGGS), topCause: top(byCause, CAUSES),
    };
  }, [from, to, f]);

  const activeF = f.types.size + f.zones.size + f.shifts.size + (f.agg ? 1 : 0) + (f.cause ? 1 : 0) + (f.mac ? 1 : 0) + (f.mec ? 1 : 0) + (f.slu ? 1 : 0);
  const maxA = Math.max(1, ...calc.topAgg.map((x) => x.hours));
  const maxC = Math.max(1, ...calc.topCause.map((x) => x.hours));
  const pp = (v: number, g: number, floor = false) => { const d = v - g; const r = floor ? Math.floor(d * 10) / 10 : Math.round(d * 10) / 10; return (r >= 0 ? "+" : "") + String(r).replace(".", ","); };

  return (
    <div className="space-y-4">
      <div>
        <p className="mono">Дашборд простоев КСМД · СГОК</p>
        <h1 className="h2 mt-1">Главная</h1>
        <p className="small muted">Итоги периода и переходы в разделы</p>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center gap-2">
          <input className="inp" style={{ width: 130 }} type="date" value={from} min="2025-01-01" max="2026-09-30"
            onChange={(e) => { setFrom(e.target.value); setPreset("all"); }} />
          <span className="muted">—</span>
          <input className="inp" style={{ width: 130 }} type="date" value={to} min="2025-01-01" max="2026-09-30"
            onChange={(e) => { setTo(e.target.value); setPreset("all"); }} />
          <button className={"btn btn-xs " + (preset === "all" ? "btn-primary" : "btn-ghost")} onClick={() => setPeriod("all")}>Весь период</button>
          <button className={"btn btn-xs " + (preset === "ytd" ? "btn-primary" : "btn-ghost")} onClick={() => setPeriod("ytd")}>С начала года</button>
          <button className={"btn btn-xs " + (preset === "q" ? "btn-primary" : "btn-ghost")} onClick={() => setPeriod("q")}>Квартал</button>
          <button className={"btn btn-xs " + (preset === "m" ? "btn-primary" : "btn-ghost")} onClick={() => setPeriod("m")}>Месяц</button>
          <button className={"btn btn-xs " + (preset === "d30" ? "btn-primary" : "btn-ghost")} onClick={() => setPeriod("d30")}>30 дней</button>
          <button className={"btn btn-xs " + (activeF ? "btn-primary" : "btn-ghost")} onClick={() => setOpenF(!openF)}>Фильтры{activeF ? " · " + activeF : ""}</button>
          <span className="pill" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
            title={"Отобрано " + fmt(calc.n) + " из " + fmt(N) + " простоев · " + fmt(calc.all) + " ч"}>
            Отобрано <b>{fmt(calc.n)}</b> из {fmt(N)} · <b>{fmt(calc.all)}</b> ч
          </span>
        </div>

        {openF && (
          <div className="mt-3 grid gap-2" style={{ borderTop: "1px solid var(--color-line)", paddingTop: 10 }}>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mono" style={{ width: 110 }}>тип</span>
              {TYPES.map((x, i) => (
                <button key={x} className={"btn btn-xs " + (f.types.has(i) ? "btn-primary" : "btn-ghost")}
                  onClick={() => setF((p) => { const s = new Set(p.types); s.has(i) ? s.delete(i) : s.add(i); return { ...p, types: s }; })}>{x}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mono" style={{ width: 110 }}>зона отв.</span>
              {ZONES.map((x) => (
                <button key={x} className={"btn btn-xs " + (f.zones.has(x) ? "btn-primary" : "btn-ghost")}
                  onClick={() => setF((p) => { const s = new Set(p.zones); s.has(x) ? s.delete(x) : s.add(x); return { ...p, zones: s }; })}>{x}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mono" style={{ width: 110 }}>смена</span>
              {[1, 2, 3].map((s) => (
                <button key={s} className={"btn btn-xs " + (f.shifts.has(s) ? "btn-primary" : "btn-ghost")}
                  onClick={() => setF((p) => { const n2 = new Set(p.shifts); n2.has(s) ? n2.delete(s) : n2.add(s); return { ...p, shifts: n2 }; })}>Смена {s}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono" style={{ width: 110 }}>агрегат</span>
              <select className="inp" value={f.agg} onChange={(e) => setF((p) => ({ ...p, agg: e.target.value }))}>
                <option value="">все</option>{AGGS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              <span className="mono" style={{ width: 60 }}>причина</span>
              <select className="inp" value={f.cause} onChange={(e) => setF((p) => ({ ...p, cause: e.target.value }))}>
                <option value="">все</option>{CAUSES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono" style={{ width: 110 }}>машина</span>
              <select className="inp" value={f.mac} onChange={(e) => setF((p) => ({ ...p, mac: e.target.value }))}>
                <option value="">все</option>{MACS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              <span className="mono" style={{ width: 60 }}>механизм</span>
              <select className="inp" value={f.mec} onChange={(e) => setF((p) => ({ ...p, mec: e.target.value }))}>
                <option value="">все</option>{MECS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              <span className="mono" style={{ width: 60 }}>служба</span>
              <select className="inp" value={f.slu} onChange={(e) => setF((p) => ({ ...p, slu: e.target.value }))}>
                <option value="">все</option>{SLUS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
              <button className="btn btn-xs btn-ghost" onClick={() => setF({ types: new Set(), zones: new Set(), shifts: new Set(), agg: "", cause: "", mac: "", mec: "", slu: "" })}>Сбросить</button>
            </div>
          </div>
        )}
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="mono">итоги периода</p>
          <span className="small muted">{ru(from)} — {ru(to)} · {calc.days} сут. · цель по КСМД (СД + МД); в области также ККД (2 ед.) — цель ККД в реестре 4.2.5; конвейеры (18 ед.) бюджетом не нормируются</span>
        </div>
        <div className="kpis mt-2">
          {[
            { k: "КТГ · техническая готовность", v: calc.ktg, g: GOALS.ktg },
            { k: "КГ · готовность к работе", v: calc.kg, g: GOALS.kg },
            { k: "КИО · использование", v: calc.kio, g: GOALS.kio },
          ].map((c) => (
            <div className="kpi" key={c.k} style={{ position: "relative", overflow: "hidden" }}>
              <span className="mono">{c.k}</span>
              <b>{fmt(c.v, 1)} <span style={{ fontSize: 13, fontWeight: 400 }}>%</span></b>
              <span className="small muted">цель {String(c.g).replace(".", ",")} · {pp(c.v, c.g, c.k.indexOf("КГ") === 0)} п.п.</span>
              <i style={{ position: "absolute", left: 0, bottom: 0, height: 3, width: Math.max(2, Math.min(100, c.v)) + "%", background: "var(--color-acid)" }} />
            </div>
          ))}
          <div className="kpi" style={{ position: "relative", overflow: "hidden" }}>
            <span className="mono">Простой за период</span>
            <b>{fmt(calc.all)} <span style={{ fontSize: 13, fontWeight: 400 }}>ч</span></b>
            <span className="small muted">внеплановые {fmt(calc.unpl)} ч · {Math.round((calc.unpl / (calc.all || 1)) * 100)} %</span>
            <i style={{ position: "absolute", left: 0, bottom: 0, height: 3, width: Math.max(2, Math.min(100, (calc.all / calc.cal) * 300)) + "%", background: "var(--color-acid)" }} />
          </div>
        </div>
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">ТОП-5 агрегатов по внеплановым простоям</p>
          {calc.topAgg.map((x, i) => (
            <div key={x.name} style={{ marginBottom: 8 }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="small"><span className="mono" style={{ marginRight: 8, color: "#b6b2a8" }}>{i + 1}</span>{x.name}</span>
                <b className="mono">{fmt(x.hours)} ч</b>
              </div>
              <div style={{ height: 3, background: "var(--color-line)", marginTop: 4 }}>
                <div style={{ height: 3, width: (x.hours / maxA) * 100 + "%", background: "var(--color-acid)" }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card pad">
          <p className="mono mb-2">ТОП-5 причин внеплановых простоев</p>
          {calc.topCause.map((x, i) => (
            <div key={x.name} style={{ marginBottom: 8 }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span className="mono" style={{ marginRight: 8, color: "#b6b2a8" }}>{i + 1}</span>{x.name}</span>
                <b className="mono">{fmt(x.hours)} ч</b>
              </div>
              <div style={{ height: 3, background: "var(--color-line)", marginTop: 4 }}>
                <div style={{ height: 3, width: (x.hours / maxC) * 100 + "%", background: "var(--color-acid)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mono mb-2">Разделы</p>
        <div className="grid2">
          {[
            { n: 1, t: "Выполнение КПЭ", s: "Как отработали и что мешало", items: [["1.1", "КПЭ по суткам", "kpe-day"], ["1.2", "КПЭ по переделам", "kpe-peredel"], ["1.3", "КПЭ по месяцам", "kpe-month"], ["1.4", "Показатели надёжности", "kpe-reliability"]] },
            { n: 2, t: "Анализ простоев", s: "Почему стояли и чья зона", items: [["2.1", "Свод", "an-summary"], ["2.2", "Цепочки простоев", "an-chains"], ["2.3", "Динамика", "an-dynamics"], ["2.4", "Сравнение оборудования", "an-compare"], ["2.5", "Классификатор", "an-classifier"]] },
            { n: 3, t: "Разбор простоев", s: "Разобрать причину и довести меры", items: [["3.1", "Выбор простоя", "rca-pick"], ["3.2", "Провести RCA", "rca-workspace"], ["3.3", "Статистика и реестр", "rca-registry"], ["3.4", "Мероприятия", "rca-actions"], ["3.5", "Эффект мероприятий", "rca-effect"]] },
            { n: 4, t: "Данные", s: "Обновить выгрузку и проверить качество", items: [["4.1", "Качество классификации", "data-quality"], ["4.2", "Загрузка и настройки", "data-load"]] },
          ].map((b) => (
            <div className="card pad" key={b.n}>
              <div className="flex items-start gap-2">
                <span className="mono" style={{ width: 22, height: 22, borderRadius: 4, background: "var(--color-line)", display: "grid", placeItems: "center", fontSize: 11 }}>{b.n}</span>
                <div>
                  <b>{b.t}</b>
                  <div className="small muted">{b.s}</div>
                </div>
              </div>
              <div className="mt-2 space-y-1">
                {b.items.map(([num, label, route]) => (
                  <button key={num} className="small" style={{ display: "block", textAlign: "left" }} onClick={() => go(route)}>
                    <span className="mono" style={{ marginRight: 8, color: "#b6b2a8" }}>{num}</span>{label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
