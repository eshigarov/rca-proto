import s31 from "../data/s31.json";
import { useMemo, useState } from "react";
import weeks from "../data/downtime.json";
import { CASES, EVENTS, assetById, eventById } from "../data";
import type { RcaCase } from "../types";

const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (iso: string) => iso.split("-").reverse().join(".");
const cases = CASES as unknown as RcaCase[];
const statCases = cases.filter((c: any) => !/Шаблон/i.test(c.src || ""));
const TODAY = new Date("2026-12-08T00:00:00Z");
const parseRu = (s: string) => { const [d, m, y] = (s || "").split(".").map(Number); return d && m && y ? new Date(Date.UTC(y, m - 1, d)) : null; };
const statusOf = (a: any) => a.done ? "Выполнено" : (parseRu(a.due) && parseRu(a.due)! < TODAY ? "Просрочено" : "В работе");

export function Pick({ onOpenRca }: { onOpenRca: () => void }) {
  const zones = (s31 as any).zones;
  const [zone, setZone] = useState<"kc" | "ksmd" | "en">("kc");
  const z = zones[zone];
  const weeks = z.blocks[0].weeks as any[];
  const [wi, setWi] = useState(() => Math.max(0, weeks.findIndex((w) => w.w0 === 628)));
  const w = weeks[Math.min(wi, weeks.length - 1)];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">3.1 · разбор простоев</p>
          <h1 className="h2 mt-1">Выбор простоя</h1>
          <p className="small muted">ТОП простоев недели · технические неплановые · по склеенной модели</p>
        </div>
        <div className="flex gap-1">
          {([["kc", "ККД и конвейеры"], ["ksmd", "КСМД"], ["en", "Энергетики"]] as const).map(([k, l]) => (
            <button key={k} className={"btn btn-xs " + (zone === k ? "btn-primary" : "btn-ghost")} onClick={() => setZone(k)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="card pad flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button className="btn btn-xs btn-ghost" onClick={() => setWi(Math.max(0, wi - 1))}>←</button>
          <div><p className="mono">неделя</p><b>{w.label}</b></div>
          <button className="btn btn-xs btn-ghost" onClick={() => setWi(Math.min(weeks.length - 1, wi + 1))}>→</button>
        </div>
        <span className="pill">неделя {wi + 1} из {weeks.length}</span>
      </div>

      {z.blocks.map((b: any) => {
        const bw = b.weeks.find((x: any) => x.w0 === w.w0) || b.weeks[0];
        return (
          <div className="card pad" key={b.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div><b>{b.name}</b> <span className="small muted">· {b.note}</span></div>
              <div className="small"><b>{fmt(bw.totalH, 1)} ч</b> · {fmt(bw.totalN)} событий · ТОП-5 = {bw.topShare} % часов блока</div>
            </div>
            <div className="overflow-x-auto mt-2">
              <table className="t">
                <thead><tr><th>№</th><th>Агрегат → машина → механизм</th><th>Причина · системная</th><th style={{ textAlign: "right" }}>За неделю, ч</th><th style={{ textAlign: "right" }}>Событий</th><th style={{ textAlign: "right" }}>Пред. неделя, ч</th><th style={{ textAlign: "right" }}>Δ, ч</th><th style={{ textAlign: "right" }}>С начала года, ч</th><th style={{ textAlign: "right" }}>Повторов</th><th>Разбор</th></tr></thead>
                <tbody>{bw.rows.map((r: any, k: number) => {
                  const d = r.h - r.prev;
                  return (
                    <tr key={k}>
                      <td className="mono">{k + 1}</td>
                      <td><b>{r.agg}</b>{r.ma ? " → " + r.ma : ""}{r.me ? " → " + r.me : ""}</td>
                      <td>{r.pr}{r.sp ? " · " + r.sp : ""}</td>
                      <td style={{ textAlign: "right" }}><b>{fmt(r.h, 1)}</b></td>
                      <td style={{ textAlign: "right" }}>{r.n}</td>
                      <td style={{ textAlign: "right" }}>{fmt(r.prev, 1)}</td>
                      <td style={{ textAlign: "right", color: d > 0 ? "var(--color-acid-ink)" : d < 0 ? "#1c6b32" : undefined }}>{d > 0 ? "+" : ""}{fmt(d, 1)}</td>
                      <td style={{ textAlign: "right" }}>{fmt(r.ytd, 1)}</td>
                      <td style={{ textAlign: "right" }}>{r.repeats}</td>
                      <td>{r.status === "нет разбора" ? <button className="btn btn-xs btn-ghost" onClick={onOpenRca}>Провести RCA</button> : <span className="small">{r.status}</span>}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Registry({ onOpenRca }: { onOpenRca: () => void }) {
  const hours = statCases.reduce((s: number, c: any) => s + eventById(c.eventId).hours, 0);
  const done = statCases.filter((c: any) => c.status === "Проведён").length;
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">3.3 · разбор простоев</p>
        <h1 className="h2 mt-1">Статистика и реестр RCA</h1>
        <p className="small muted">Проведённые разборы и карточки · реестр</p>
      </div>
      <div className="kpis">
        <div className="kpi"><span className="mono">разборов</span><b>{statCases.length}</b><span className="small muted">без шаблонного кейса</span></div>
        <div className="kpi"><span className="mono">проведено</span><b>{done}</b><span className="small muted">закрытых</span></div>
        <div className="kpi"><span className="mono">в работе</span><b>{statCases.length - done}</b><span className="small muted">открытых</span></div>
        <div className="kpi"><span className="mono">часы простоев</span><b>{fmt(hours, 1)} ч</b><span className="small muted">по разборам</span></div>
      </div>
      <div className="card pad">
        <p className="mono mb-2">реестр разборов</p>
        <div className="overflow-x-auto"><table className="t">
          <thead><tr><th>ID</th><th>Актив</th><th>Начало простоя</th><th style={{ textAlign: "right" }}>Часы</th><th>Категория</th><th>Статус</th><th>Дата</th><th>Ответственный</th><th></th></tr></thead>
          <tbody>{statCases.map((c: any) => (
            <tr key={c.id}><td><b>{c.id}</b></td><td>{assetById(eventById(c.eventId).assetId).path.slice(-1)[0]}</td><td>{eventById(c.eventId).start}</td><td style={{ textAlign: "right" }}>{fmt(eventById(c.eventId).hours, 1)}</td><td>{c.category || c.description?.slice(0, 30)}</td><td><span className={c.status === "Проведён" ? "pill ok" : "pill warn"}>{c.status}</span></td><td>{c.date}</td><td>{c.resp || "—"}</td><td style={{ textAlign: "right" }}><button className="btn btn-xs btn-ghost" onClick={onOpenRca}>открыть</button></td></tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}

type Act = { id: string; title: string; owner: string; due: string; status: string; effect: number; caseId: string };
const acts: Act[] = statCases.flatMap((c: any) => (c.actions || []).map((a: any) => ({ ...a, caseId: c.id, status: statusOf(a) })));

export function Actions() {
  const done = acts.filter((a) => a.status === "Выполнено").length;
  const over = acts.filter((a) => a.status === "Просрочено").length;
  const work = acts.length - done - over;
  const byOwner = useMemo(() => {
    const m = new Map<string, number>();
    acts.forEach((a) => m.set(a.owner || "—", (m.get(a.owner || "—") || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, []);
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">3.4 · разбор простоев</p>
        <h1 className="h2 mt-1">Мероприятия по разборам</h1>
        <p className="small muted">Проведённые разборы · план и факт</p>
      </div>
      <div className="kpis">
        <div className="kpi"><span className="mono">мероприятий</span><b>{acts.length}</b><span className="small muted">всего</span></div>
        <div className="kpi"><span className="mono">выполнено</span><b>{done}</b><span className="small muted">{Math.round((done / Math.max(1, acts.length)) * 100)} %</span></div>
        <div className="kpi"><span className="mono">в работе</span><b>{work}</b><span className="small muted">ожидают</span></div>
        <div className="kpi"><span className="mono">просрочено</span><b>{over}</b><span className="small muted">срок вышел</span></div>
      </div>
      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">просроченные</p>
          {acts.filter((a) => a.status === "Просрочено").length === 0 && <p className="small muted">Нет просроченных.</p>}
          {acts.filter((a) => a.status === "Просрочено").map((a) => (
            <div key={a.id} className="small" style={{ marginBottom: 6 }}><b>{a.id}</b> · {a.title.slice(0, 80)} <span className="muted">· {a.owner} · до {a.due}</span></div>
          ))}
        </div>
        <div className="card pad">
          <p className="mono mb-2">по ответственным</p>
          {byOwner.map(([o, n]) => <div key={o} className="flex justify-between gap-3 small"><span>{o}</span><b>{n}</b></div>)}
        </div>
      </div>
      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">все мероприятия</p>
        <table className="t">
          <thead><tr><th>ID</th><th>Мероприятие</th><th>Разбор</th><th>Тип</th><th>Ответственный</th><th>Срок</th><th>Статус</th><th style={{ textAlign: "right" }}>Эффект, ч/год</th></tr></thead>
          <tbody>{acts.map((a: any) => (
            <tr key={a.id}><td>{a.id}</td><td>{a.title}</td><td>{a.caseId}</td><td>{a.type}</td><td>{a.owner}</td><td>{a.due}</td><td><span className={a.status === "Выполнено" ? "pill ok" : a.status === "Просрочено" ? "pill warn" : "pill"}>{a.status}</span></td><td style={{ textAlign: "right" }}>{fmt(a.effect || 0)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

export function Effect() {
  const rows = statCases.map((c: any) => ({ id: c.id, agg: assetById(eventById(c.eventId).assetId).path.slice(-1)[0], effect: (c.actions || []).reduce((s: number, a: any) => s + (+a.effect || 0), 0), n: (c.actions || []).length, done: (c.actions || []).filter((a: any) => a.status === "Выполнено").length }));
  const total = rows.reduce((s, r) => s + r.effect, 0);
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">3.5 · разбор простоев</p>
        <h1 className="h2 mt-1">Эффективность мероприятий</h1>
        <p className="small muted">Эффект по разборам и мероприятиям · ч/год</p>
      </div>
      <div className="kpis">
        <div className="kpi"><span className="mono">суммарный эффект</span><b>{fmt(total)} ч/год</b><span className="small muted">по всем разборам</span></div>
        <div className="kpi"><span className="mono">разборов</span><b>{rows.length}</b><span className="small muted">с мероприятиями</span></div>
        <div className="kpi"><span className="mono">мероприятий</span><b>{rows.reduce((s, r) => s + r.n, 0)}</b><span className="small muted">всего</span></div>
        <div className="kpi"><span className="mono">выполнено</span><b>{rows.reduce((s, r) => s + r.done, 0)}</b><span className="small muted">с эффектом</span></div>
      </div>
      <div className="grid2">
        {rows.map((r) => (
          <div key={r.id} className="card pad">
            <div className="flex justify-between"><span className="mono">{r.id}</span><span className="pill">{fmt(r.effect)} ч/год</span></div>
            <div className="h3 mt-1">{r.agg}</div>
            <p className="small muted">мероприятий {r.n} · выполнено {r.done}</p>
            <div style={{ height: 4, background: "#e8e4db", marginTop: 8 }}><div style={{ width: (r.effect / Math.max(1, total)) * 100 + "%", height: "100%", background: "var(--color-acid)" }} /></div>
          </div>
        ))}
      </div>
      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">сводка</p>
        <table className="t">
          <thead><tr><th>Разбор</th><th>Актив</th><th style={{ textAlign: "right" }}>Мероприятий</th><th style={{ textAlign: "right" }}>Выполнено</th><th style={{ textAlign: "right" }}>Эффект, ч/год</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td>{r.id}</td><td>{r.agg}</td><td style={{ textAlign: "right" }}>{r.n}</td><td style={{ textAlign: "right" }}>{r.done}</td><td style={{ textAlign: "right" }}>{fmt(r.effect)}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
