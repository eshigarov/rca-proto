import { useMemo, useState } from "react";
import data from "../data/chains.json";
import extra from "../data/chains-extra.json";
const PARENTS = (extra as any).parents as any[];
const REGISTRY = (extra as any).registry as any[];

const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const CAT_LABEL: Record<string, string> = {
  own: "Собственный простой",
  plan: "ППР участка",
  in: "Цепочка внутри ЦД",
  ext: "Внешние (РУ, ЦЖДТ, ОФ)",
  of: "Бункеры / ОФ",
  manual: "Ручная проверка",
  virt: "ККД и тракты приёма",
};
const EXT = new Set(["ZHDT", "RU", "OF", "OF2", "MILL", "BUNK", "CAM"]);
const INT = new Set(["KKD", "SD", "MD", "SM", "TV1", "TV2", "TP1", "TP2", "TS1", "TS2", "OTH"]);

export default function Chains() {
  const [filter, setFilter] = useState<"all" | "ext" | "int" | "none">("all");
  const cat = (k: string) => data.cats.find((c: any) => c.key === k) || { h: 0, n: 0 };
  const dependent = ["plan", "in", "ext", "of", "manual", "virt"].reduce((s, k) => s + cat(k).h, 0);
  const depN = ["plan", "in", "ext", "of", "manual", "virt"].reduce((s, k) => s + cat(k).n, 0);
  const own = cat("own");
  const unresolved = cat("manual").h + cat("plan").h;
  const max = Math.max(...["plan", "in", "ext", "of", "manual", "virt"].map((k) => cat(k).h));
  const rows = useMemo(() => (data.topRoots as any[]).filter((r) => {
    if (filter === "all") return true;
    if (filter === "ext") return EXT.has(r.stage);
    if (filter === "int") return INT.has(r.stage);
    return !r.stage || r.stage === "?" || /не указан|ручная|—/i.test(r.label);
  }), [filter]);
  const stageName = (s: string) => {
    const x = (data.stageNames as any)[s];
    return x ? x.short || x.name : s || "—";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">2.2 · цепочки простоев · 638 суток</p>
          <h1 className="h2 mt-1">Цепочки простоев: итог</h1>
          <p className="small muted">Какое первичное событие фактически остановило оборудование · 211 185 записей · 86 025 ч</p>
        </div>
        <span className="pill">схема ЦД v1.2 · допуск 10 мин</span>
        <span className="pill">движок: chain-engine.mjs</span>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">всего</span><b>{fmt(data.total, 1)} ч</b><span className="small muted">211 185 записей</span></div>
        <div className="kpi"><span className="mono">зависимые остановки</span><b>{fmt(dependent)} ч</b><span className="small muted">{fmt((dependent / data.total) * 100, 1)} % · {fmt(depN)} записей</span></div>
        <div className="kpi"><span className="mono">собственные</span><b>{fmt(own.h)} ч</b><span className="small muted">{fmt(own.n)} записей · корень в самой записи</span></div>
        <div className="kpi"><span className="mono">первопричина не установлена</span><b>{fmt(unresolved)} ч</b><span className="small muted">ручная проверка {fmt(cat("manual").h)} + ППР {fmt(cat("plan").h)}</span></div>
      </div>

      <div className="card pad">
        <p className="mono mb-3">2.2.0 · смежные простои → первопричина · 37 753 маш.-ч · 140 986 записей</p>
        <div className="space-y-2.5">
          {["ext", "in", "of", "manual", "plan", "virt"].map((k) => (
            <div key={k}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="small">{CAT_LABEL[k]} <span className="muted">· {fmt(cat(k).n)} записей</span></span>
                <b className="small">{fmt(cat(k).h)} ч · {fmt((cat(k).h / dependent) * 100, 1)} %</b>
              </div>
              <div style={{ height: 5, background: "#e8e4db", marginTop: 4 }}>
                <div style={{ width: (cat(k).h / max) * 100 + "%", height: "100%", background: k === "ext" || k === "of" ? "var(--color-acid)" : "var(--color-ink)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">внешние · первопричина у смежника</p>
          <div className="space-y-1.5">
            {[["ЦЖДТ", 10450], ["РУ", 6851], ["ОФ (полные бункеры, мельницы)", 4733]].map(([n, v]) => (
              <div key={n as string} className="flex justify-between gap-3 small"><span>{n}</span><b>{fmt(v as number)} ч</b></div>
            ))}
            <div className="flex justify-between gap-3 small" style={{ borderTop: "1px solid var(--color-line)", paddingTop: 6 }}><span>Всего внешних</span><b>{fmt(cat("ext").h)} ч · {fmt((cat("ext").h / dependent) * 100, 1)} %</b></div>
          </div>
        </div>
        <div className="card pad">
          <p className="mono mb-2">внутренние · ЦД из-за ЦД</p>
          <div className="space-y-1.5">
            <div className="flex justify-between gap-3 small"><span>Цепочка внутри ЦД</span><b>{fmt(cat("in").h)} ч</b></div>
            <div className="flex justify-between gap-3 small"><span>ККД и тракты приёма</span><b>{fmt(cat("virt").h)} ч</b></div>
            <div className="flex justify-between gap-3 small"><span>ППР участка</span><b>{fmt(cat("plan").h)} ч</b></div>
            <div className="flex justify-between gap-3 small"><span>Ручная проверка</span><b>{fmt(cat("manual").h)} ч</b></div>
            <div className="flex justify-between gap-3 small" style={{ borderTop: "1px solid var(--color-line)", paddingTop: 6 }}><span>ППР всего</span><b>{fmt((data as any).ppr.h)} ч · {fmt((data as any).ppr.n)} записей</b></div>
          </div>
        </div>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">2.2.1 · первопричины</p>
          <div className="flex gap-1">
            {([["all", "Все"], ["ext", "Внешние"], ["int", "Внутренние"], ["none", "Не установлено"]] as const).map(([k, l]) => (
              <button key={k} className={"btn btn-xs " + (filter === k ? "btn-primary" : "btn-ghost")} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto mt-2">
          <table className="t">
            <thead><tr><th>Первопричина</th><th>Звено</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>Записей</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i}><td>{r.label}</td><td className="muted">{stageName(r.stage)}</td><td style={{ textAlign: "right" }}>{fmt(r.h)}</td><td style={{ textAlign: "right" }}>{fmt(r.n)}</td></tr>
            ))}</tbody>
          </table>
          {rows.length === 0 && <p className="small muted mt-2">Нет строк под фильтром.</p>}
        </div>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">2.2.2 · Родительские простои</p>
        <p className="small muted mb-2">первопричины, на которые «повешены» зависимые остановки</p>
        <table className="t">
          <thead><tr><th>Родительский узел</th><th>Причина-первопричина</th><th>Звено</th><th style={{ textAlign: "right" }}>Зависимых, ч</th><th style={{ textAlign: "right" }}>Записей</th></tr></thead>
          <tbody>{PARENTS.map((p, i) => (
            <tr key={i}>
              <td>{p.unit}</td>
              <td>{p.cause}</td>
              <td className="muted">{stageName(p.stage)}</td>
              <td style={{ textAlign: "right" }}><b>{fmt(p.h)}</b></td>
              <td style={{ textAlign: "right" }}>{fmt(p.n)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">2.2.3 · Реестр по агрегатам ЦД: причины и даты</p>
        <p className="small muted mb-2">36 агрегатов ЦД · часы, записи, период и топ-3 причины</p>
        <table className="t">
          <thead><tr><th>Агрегат</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>Записей</th><th>Период</th><th>Топ-3 причины</th></tr></thead>
          <tbody>{REGISTRY.map((r, i) => (
            <tr key={i}>
              <td>{r.agg}</td>
              <td style={{ textAlign: "right" }}>{fmt(r.h, 1)}</td>
              <td style={{ textAlign: "right" }}>{fmt(r.n)}</td>
              <td className="mono small">{r.first.split("-").reverse().join(".")} — {r.last.split("-").reverse().join(".")}</td>
              <td className="small">{r.top.map((c: any) => c.cause + " — " + fmt(c.h) + " ч").join(" · ")}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
