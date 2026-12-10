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

const isoWeekOf = (d: Date) => {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - day + 3);
  const first = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const fday = (first.getUTCDay() + 6) % 7;
  first.setUTCDate(first.getUTCDate() - fday + 3);
  return 1 + Math.round((t.getTime() - first.getTime()) / (7 * 86400000));
};
const weekStartOf = (y: number, w: number) => {
  const jan4 = new Date(Date.UTC(y, 0, 4));
  return new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400000 + (w - 1) * 7 * 86400000);
};
const ZONES: ["all" | "kc" | "ksmd" | "en", string][] = [
  ["all", "Все зоны"], ["kc", "ККД и конвейеры"], ["ksmd", "КСМД"], ["en", "Энергетики"],
];
const zoneOf = (ev: any) => {
  const top = assetById(ev.assetId).path[0] || "";
  if (/^ЦД|Тракт|Конвейер|СМ-19|СМ-20/i.test(top)) return "kc";
  if (/Энерг/i.test(top)) return "en";
  return "ksmd";
};

type RegRow = { c: any; ev: any; zone: string; week: number; done: boolean; h: number; overdue: number; actDone: number; actAll: number };

export function Registry({ onOpenRca }: { onOpenRca: () => void }) {
  const [zone, setZone] = useState<"all" | "kc" | "ksmd" | "en">("all");
  const [week, setWeek] = useState<number | null>(null);
  const [tab, setTab] = useState<"all" | "work" | "done">("all");
  const [hidden, setHidden] = useState<string[]>([]);

  const all: RegRow[] = useMemo(
    () => cases.filter((c: any) => !hidden.includes(c.id)).map((c: any) => {
      const ev = eventById(c.eventId);
      const done = c.status === "Проведён" && !/Шаблон/i.test(c.src || "");
      const acts = (c.actions || []) as any[];
      const overdue = acts.filter((a) => !a.done && parseRu(a.due) && parseRu(a.due)! < TODAY).length;
      const d0 = new Date(ev.start.replace(" ", "T") + ":00Z");
      return { c, ev, zone: zoneOf(ev), week: isoWeekOf(d0), done, h: ev.hours, overdue, actDone: acts.filter((a) => a.done).length, actAll: acts.length };
    }),
    [hidden],
  );

  const curWeek = isoWeekOf(TODAY) - 1;                       // разбирается прошедшая неделя
  const doneWeeks = all.filter((r) => r.done).map((r) => r.week);
  const firstWeek = doneWeeks.length ? Math.min(...doneWeeks) : curWeek;
  const elapsed = Math.max(0, curWeek - firstWeek);           // прошедшие учётные недели
  const plan = elapsed * 3 * 2;   // 3 зоны × норма 2 разбора в неделю
  const doneIn = (w: number, z?: string) => all.filter((r) => r.done && r.week === w && (!z || z === "all" || r.zone === z)).length;
  const weeksRange = Array.from({ length: elapsed }, (_, i) => firstWeek + i);
  const withNorm = weeksRange.filter((w) => doneIn(w) >= 6).length;
  const doneTotal = all.filter((r) => r.done).length;
  const inWork = all.filter((r) => !r.done).length;
  let streak = 0;
  for (let w = curWeek - 1; w >= firstWeek; w--) { if (doneIn(w) >= 6) break; streak++; }

  const rows = ZONES.filter(([k]) => zone === "all" || k === zone);
  const shown = all.filter((r) => (zone === "all" || r.zone === zone) && (week == null || r.week === week)
    && (tab === "all" || (tab === "done" ? r.done : !r.done)))
    .sort((a, b) => b.ev.start.localeCompare(a.ev.start));

  const cell = (w: number, z: string) => {
    const d = all.filter((r) => r.done && r.week === w && (z === "all" || r.zone === z)).length;
    const inw = all.filter((r) => !r.done && r.week === w && (z === "all" || r.zone === z)).length;
    const norm = z === "all" ? 6 : 2;
    const future = w > curWeek;
    const bg = future ? "#f7f6f3" : d >= norm ? "#dff0d8" : d > 0 ? "#fdf3d8" : "#fff";
    return (
      <td key={w} onClick={() => setWeek(week === w ? null : w)} title={w + " неделя"}
        style={{ padding: "2px 3px", textAlign: "center", fontSize: 10, cursor: "pointer", background: bg,
          outline: w === curWeek ? "1px solid var(--color-ink)" : undefined, outlineOffset: -1, color: future ? "#b6b2a8" : undefined }}>
        {d > 0 ? <b>{d}</b> : future ? "" : <span style={{ color: "#cfcbc2" }}>0</span>}
        {inw > 0 && <div style={{ fontSize: 9, color: "#8a8578" }}>+{inw}</div>}
      </td>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">3.3 · разбор простоев</p>
          <h1 className="h2 mt-1">Статистика и реестр RCA</h1>
          <p className="small muted">Ведомость нормы разборов: 2 проведения на зону в неделю, итог недели — 6</p>
        </div>
        <div className="flex gap-1">{ZONES.map(([k, l]) => (
          <button key={k} className={"btn btn-xs " + (zone === k ? "btn-primary" : "btn-ghost")} onClick={() => { setZone(k); setWeek(null); }}>{l}</button>
        ))}</div>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="mono">недель с нормой</span><b>{withNorm} из {elapsed}</b><span className="small muted">учёт с недели {firstWeek} · норма 2 на зону</span></div>
        <div className="kpi"><span className="mono">проведено разборов</span><b>{doneTotal}</b><span className="small muted">план прошедших недель {plan} · {plan ? Math.round((doneTotal / plan) * 100) : 0} %</span></div>
        <div className="kpi"><span className="mono">в работе</span><b>{inWork}</b><span className="small muted">карточки без полного RCA</span></div>
        <div className="kpi"><span className="mono">разбирается сейчас</span><b>{doneIn(curWeek)} из 6</b><span className="small muted">неделя {curWeek} · простои недели {curWeek} разбираются на {curWeek + 1}-й</span></div>
        <div className="kpi"><span className="mono">недель подряд без нормы</span><b>{streak}</b><span className="small muted">до последней закрытой недели</span></div>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">3.3.1 · разборы по неделям простоя · 2026</p>
          <span className="small muted">клик по ячейке или номеру недели фильтрует реестр</span>
        </div>
        <div className="overflow-x-auto mt-2">
          <table className="t" style={{ fontSize: 10 }}>
            <thead><tr><th style={{ textAlign: "left", whiteSpace: "nowrap" }}>Зона · норма в неделю</th>
              {Array.from({ length: 53 }, (_, i) => i + 1).map((w) => (
                <th key={w} onClick={() => setWeek(week === w ? null : w)}
                  style={{ padding: "2px 3px", textAlign: "center", cursor: "pointer", fontSize: 9,
                    background: week === w ? "var(--color-ink)" : undefined, color: week === w ? "#fff" : undefined }}
                  title={"с " + weekStartOf(2026, w).toISOString().slice(0, 10)}>{w}</th>
              ))}
              <th style={{ padding: "2px 4px", textAlign: "center", verticalAlign: "middle" }}>Итого</th></tr></thead>
            <tbody>
              {rows.map(([k, l]) => (
                <tr key={k}>
                  <td style={{ whiteSpace: "nowrap", fontSize: 11 }}>{l} · {k === "all" ? 6 : 2}</td>
                  {Array.from({ length: 53 }, (_, i) => cell(i + 1, k))}
                  <td style={{ textAlign: "center", verticalAlign: "middle", fontSize: 11, whiteSpace: "nowrap" }}><b>{all.filter((r) => r.done && (k === "all" || r.zone === k)).length}</b>
                    {all.filter((r) => !r.done && (k === "all" || r.zone === k)).length > 0 && <span style={{ fontSize: 9, color: "#8a8578" }}> +{all.filter((r) => !r.done && (k === "all" || r.zone === k)).length}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-3 mt-2 small muted">
          <span><i style={{ display: "inline-block", width: 10, height: 10, background: "#dff0d8", border: "1px solid #c9dcc2" }} /> норма выполнена</span>
          <span><i style={{ display: "inline-block", width: 10, height: 10, background: "#fdf3d8", border: "1px solid #ecdcae" }} /> меньше нормы</span>
          <span><i style={{ display: "inline-block", width: 10, height: 10, background: "#fff", border: "1px solid #ddd" }} /> разборов нет</span>
          <span><i style={{ display: "inline-block", width: 10, height: 10, border: "1px solid var(--color-ink)" }} /> разбирается сейчас</span>
          <span>в ячейке: проведено, мелко — в работе</span>
        </div>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono">3.3.2 · реестр разборов</p>
          <div className="flex items-center gap-1">
            {([["all", "Все"], ["work", "В работе"], ["done", "Проведённые"]] as const).map(([k, l]) => (
              <button key={k} className={"btn btn-xs " + (tab === k ? "btn-primary" : "btn-ghost")} onClick={() => setTab(k)}>{l}</button>
            ))}
            {week != null && <button className="btn btn-xs btn-ghost" onClick={() => setWeek(null)}>сбросить неделю {week}</button>}
          </div>
        </div>
        <p className="small muted mt-1">{shown.length} разборов · проведено {shown.filter((r) => r.done).length} · в работе {shown.filter((r) => !r.done).length} · {fmt(shown.reduce((s, r) => s + r.h, 0), 0)} ч простоя</p>
        <div className="overflow-x-auto mt-2"><table className="t">
          <thead><tr><th>ID разбора</th><th>Цех</th><th>Агрегат</th><th>Начало простоя</th><th>Окончание</th><th style={{ textAlign: "right" }}>Длит., ч</th><th>Категория причины</th><th>Статус</th><th>Дата разбора</th><th>Ответственный</th><th>5 почему</th><th>Мероприятия</th><th /></tr></thead>
          <tbody>{shown.map((r) => (
            <tr key={r.c.id}>
              <td><b>{r.c.id}</b></td>
              <td>{assetById(r.ev.assetId).path[0]}</td>
              <td>{assetById(r.ev.assetId).path.slice(-1)[0]}</td>
              <td className="mono">{ru(r.ev.start.slice(0, 10))}</td>
              <td className="mono">{ru(r.ev.end.slice(0, 10))}</td>
              <td style={{ textAlign: "right" }}>{fmt(r.h, 1)}</td>
              <td>{r.ev.cause}</td>
              <td><span className={r.done ? "pill ok" : "pill warn"}>{r.done ? "Проведён" : "В работе"}</span></td>
              <td className="mono">{r.c.date}</td>
              <td>{r.c.resp || "—"}</td>
              <td>{r.done ? "✓ проведено" : "нет"}</td>
              <td>{r.actDone} / {r.actAll}{r.overdue > 0 && <div className="small muted">{r.overdue} просроч.</div>}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <button className="btn btn-xs btn-ghost" style={{ marginRight: 6 }} onClick={onOpenRca}>открыть</button>
                <button className="btn btn-xs btn-ghost" onClick={() => setHidden((h) => [...h, r.c.id])}>удалить</button>
              </td>
            </tr>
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
          <p className="mono mb-2">3.4.1 · ТОП просроченных мероприятий · дней просрочки на сегодня</p>
          {(() => {
            const list = acts.filter((a) => a.status === "Просрочено")
              .map((a) => ({ ...a, days: Math.round((TODAY.getTime() - (parseRu(a.due) || TODAY).getTime()) / 86400000) }))
              .sort((x, y) => y.days - x.days);
            if (!list.length) return <p className="small muted">Нет просроченных.</p>;
            const maxD = Math.max(1, ...list.map((a) => a.days));
            return list.map((a) => (
              <div key={a.id} style={{ marginBottom: 7 }}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <b className="mono">{a.id}</b> · {a.title.slice(0, 60)}
                  </span>
                  <b className="mono">{a.days} дн.</b>
                </div>
                <div style={{ height: 3, background: "var(--color-line)", marginTop: 3 }}>
                  <div style={{ height: 3, width: (a.days / maxD) * 100 + "%", background: "#c2410c" }} />
                </div>
                <div className="small muted">{a.owner} · срок {a.due}</div>
              </div>
            ));
          })()}
        </div>
        <div className="card pad">
          <p className="mono mb-2">3.4.2 · Мероприятия по ответственным</p>
          {byOwner.map(([o, n]) => (
            <div key={o} style={{ marginBottom: 6 }}>
              <div className="flex justify-between gap-3 small"><span>{o}</span><b>{n}</b></div>
              <div style={{ height: 3, background: "var(--color-line)", marginTop: 3 }}>
                <div style={{ height: 3, width: (n / Math.max(1, acts.length)) * 100 + "%", background: "var(--color-acid)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">3.4.3 · Мероприятия</p>
        <table className="t">
          <thead><tr><th>ID</th><th>Мероприятие</th><th>Разбор</th><th>Тип</th><th>Ответственный</th><th>Срок</th><th>Статус</th><th style={{ textAlign: "right" }}>Эффект, ч/год</th></tr></thead>
          <tbody>{acts.map((a: any) => (
            <tr key={a.id}><td>{a.id}</td><td>{a.title}</td><td>{a.caseId}</td><td>{a.type}</td><td>{a.owner}</td><td>{a.due}</td><td><span className={a.status === "Выполнено" ? "pill ok" : a.status === "Просрочено" ? "pill warn" : "pill"}>{a.status}</span></td><td style={{ textAlign: "right" }}>{fmt(a.effect || 0)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="card pad">
        <p className="mono mb-2">3.4.4 · Исполнение по разборам</p>
        {statCases.map((c: any) => {
          const list = (c.actions || []) as any[];
          const d = list.filter((a) => a.done).length;
          return (
            <div key={c.id} style={{ marginBottom: 8 }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="small"><b className="mono">{c.id}</b> · {assetById(eventById(c.eventId).assetId).path.slice(-1)[0]}</span>
                <b className="mono">{d} / {list.length}</b>
              </div>
              <div style={{ height: 4, background: "var(--color-line)", marginTop: 3 }}>
                <div style={{ height: 4, width: (list.length ? (d / list.length) * 100 : 0) + "%", background: "var(--color-acid)" }} />
              </div>
            </div>
          );
        })}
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
        <p className="mono mb-2">3.5.1 · Сводка по мероприятиям</p>
        <table className="t">
          <thead><tr><th>Разбор</th><th>Мероприятие</th><th>Привязка</th><th>Срок</th><th>Статус</th><th style={{ textAlign: "right" }}>Эффект, ч/год</th></tr></thead>
          <tbody>{statCases.flatMap((c: any) => ((c.actions || []) as any[]).map((a) => (
            <tr key={c.id + a.id}>
              <td>{c.id}</td>
              <td><b className="mono">{a.id}</b> · {a.title.slice(0, 70)}</td>
              <td>{assetById(eventById(c.eventId).assetId).path.slice(-1)[0]}</td>
              <td className="mono">{a.due}</td>
              <td><span className={a.done ? "pill ok" : (parseRu(a.due) && parseRu(a.due)! < TODAY ? "pill warn" : "pill")}>{a.done ? "Выполнено" : (parseRu(a.due) && parseRu(a.due)! < TODAY ? "Просрочено" : "В работе")}</span></td>
              <td style={{ textAlign: "right" }}>{fmt(+a.effect || 0)}</td>
            </tr>
          )))}</tbody>
        </table>
      </div>
      <div className="card pad">
        <p className="mono mb-2">3.5.2 · Карточки оценки</p>
        {statCases.flatMap((c: any) => ((c.actions || []) as any[]).map((a) => (
          <div key={c.id + a.id} style={{ borderTop: "1px solid var(--color-line)", paddingTop: 8, marginTop: 8 }}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="small"><b className="mono">{a.id}</b> · {a.title.slice(0, 70)}</span>
              <span className={a.done ? "pill ok" : "pill warn"}>{a.done ? "внедрено" : "не внедрено"}</span>
            </div>
            <p className="small muted mt-1">Привязка: {assetById(eventById(c.eventId).assetId).path.join(" → ")} · факт: {a.done || "—"} · статус: {a.status || (a.done ? "Выполнено" : "Просрочено")}</p>
            <p className="small muted">{a.done ? "Оценка «до/после» появится после накопления 3 мес. наблюдения за привязанной связкой." : "Мероприятие не внедрено (нет даты факта, статус «Просрочено») — оценка невозможна. По плановой дате оценка не выполняется."}</p>
          </div>
        )))}
      </div>
    </div>
  );
}
