import { useState } from "react";
import { CATEGORIES, type Action, type Cause, type DowntimeEvent, type RcaCase, type Asset, type WhyChain } from "./types";
import { assetTrail } from "./data";

type Props = { c: RcaCase; ev: DowntimeEvent; asset: Asset; patch: (p: Partial<RcaCase>) => void };

const uid = (p: string) => p + "-" + Math.random().toString(36).slice(2, 7);

export function EventTab({ c, ev, asset, patch }: Props) {
  return (
    <div className="space-y-3">
      <div className="card pad">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="mono">блок 1 · событие</p>
            <h3 className="h3 mt-1">{asset.path.join(" → ")}</h3>
            <p className="small muted mt-1">{ev.start} — {ev.end} · <b>{ev.hours.toFixed(1)} ч</b> · {ev.category} · {ev.cause}</p>
          </div>
          <span className={c.status === "Проведён" ? "pill ok" : "pill warn"}>{c.status}</span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="t">
            <thead><tr><th>Агрегат → узел</th><th>Начало</th><th>Окончание</th><th>Часы</th><th>Причина</th><th>Детальная причина</th><th>Примечание</th></tr></thead>
            <tbody>
              {ev.records.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.unit}</b><br /><span className="muted">{r.node}</span></td>
                  <td>{r.start}</td><td>{r.end}</td><td><b>{r.hours}</b></td>
                  <td>{r.cause}</td><td>{r.detail}</td><td className="muted">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card pad">
        <p className="mono">описание отказа</p>
        <textarea className="inp mt-2" value={c.description} onChange={(e) => patch({ description: e.target.value })} placeholder="Что разрушилось и как · по строке на пункт" />
      </div>

      <div className="card pad">
        <div className="flex items-center justify-between">
          <p className="mono">параметры работы до отказа</p>
          <button className="btn btn-ghost btn-xs" onClick={() => patch({ parameters: [...c.parameters, { name: "", value: "", unit: "", source: "" }] })}>+ параметр</button>
        </div>
        {c.parameters.length === 0 ? <p className="small muted mt-2">Параметры не внесены.</p> : (
          <div className="mt-2 space-y-2">
            {c.parameters.map((p, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input className="inp col-span-4" placeholder="Параметр" value={p.name} onChange={(e) => { const n = [...c.parameters]; n[i] = { ...p, name: e.target.value }; patch({ parameters: n }); }} />
                <input className="inp col-span-3" placeholder="Значение" value={p.value} onChange={(e) => { const n = [...c.parameters]; n[i] = { ...p, value: e.target.value }; patch({ parameters: n }); }} />
                <input className="inp col-span-2" placeholder="Ед." value={p.unit} onChange={(e) => { const n = [...c.parameters]; n[i] = { ...p, unit: e.target.value }; patch({ parameters: n }); }} />
                <input className="inp col-span-3" placeholder="Источник" value={p.source} onChange={(e) => { const n = [...c.parameters]; n[i] = { ...p, source: e.target.value }; patch({ parameters: n }); }} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card pad">
        <div className="flex items-center justify-between">
          <p className="mono">повторяемость отказа</p>
          <button className="btn btn-ghost btn-xs" onClick={() => patch({ repeats: [...c.repeats, { date: "", what: "", hours: 0, done: "" }] })}>+ случай</button>
        </div>
        {c.repeats.length === 0 ? <p className="small muted mt-2">Повторы не внесены. Если отказ разовый — оставьте пустым.</p> : (
          <table className="t mt-2"><thead><tr><th>Дата</th><th>Что отказало</th><th>Простой, ч</th><th>Что сделали</th></tr></thead>
            <tbody>{c.repeats.map((r, i) => (
              <tr key={i}>
                <td><input className="inp" value={r.date} onChange={(e) => { const n = [...c.repeats]; n[i] = { ...r, date: e.target.value }; patch({ repeats: n }); }} /></td>
                <td><input className="inp" value={r.what} onChange={(e) => { const n = [...c.repeats]; n[i] = { ...r, what: e.target.value }; patch({ repeats: n }); }} /></td>
                <td><input className="inp" type="number" value={r.hours} onChange={(e) => { const n = [...c.repeats]; n[i] = { ...r, hours: Number(e.target.value) }; patch({ repeats: n }); }} /></td>
                <td><input className="inp" value={r.done} onChange={(e) => { const n = [...c.repeats]; n[i] = { ...r, done: e.target.value }; patch({ repeats: n }); }} /></td>
              </tr>))}</tbody></table>
        )}
      </div>

      <details className="card pad">
        <summary className="cursor-pointer"><span className="mono">участники RCA · присутствовали {c.participants.filter((p) => p.present).length} из {c.participants.length}</span></summary>
        <div className="mt-3 space-y-1.5">
          {c.participants.map((p, i) => (
            <div key={p.role} className="flex items-center gap-3">
              <input type="checkbox" checked={p.present} onChange={(e) => { const n = [...c.participants]; n[i] = { ...p, present: e.target.checked }; patch({ participants: n }); }} />
              <span className="small" style={{ minWidth: 250 }}>{p.role}</span>
              <input className="inp" placeholder="ФИО" value={p.name} onChange={(e) => { const n = [...c.participants]; n[i] = { ...p, name: e.target.value }; patch({ participants: n }); }} />
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

export function StrategyTab({ c, patch }: Props) {
  const s = c.strategy;
  const set = (p: Partial<typeof s>) => patch({ strategy: { ...s, ...p } });
  return (
    <div className="card pad space-y-4">
      <p className="mono">блок 2 · стратегия обслуживания</p>
      <div className="grid2">
        <label className="block"><span className="small muted">Наработка, моточасы</span><input className="inp mt-1" type="number" value={s.hours ?? ""} onChange={(e) => set({ hours: e.target.value === "" ? null : Number(e.target.value) })} /></label>
        <label className="block"><span className="small muted">Стратегия обслуживания узла</span>
          <select className="inp mt-1" value={s.mode} onChange={(e) => set({ mode: e.target.value })}>
            <option value="">— выберите —</option><option>По наработке</option><option>По состоянию</option><option>До отказа</option><option>Комбинированная</option>
          </select>
        </label>
        <label className="block"><span className="small muted">Дата последнего ремонта</span><input className="inp mt-1" value={s.lastRepair} onChange={(e) => set({ lastRepair: e.target.value })} placeholder="дд.мм.гггг" /></label>
        <label className="block"><span className="small muted">ППР по СПЭП</span><input className="inp mt-1" value={s.ppr} onChange={(e) => set({ ppr: e.target.value })} placeholder="дд.мм.гггг" /></label>
      </div>
      <p className="small muted">Блок универсален: тип оборудования не фиксируется, поля описывают стратегию для любого актива.</p>
    </div>
  );
}

export function IshikawaTab({ c, patch }: Props) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const roots = c.causes.filter((x) => x.root).length;
  const add = (cat: string) => {
    const text = (draft[cat] || "").trim();
    if (!text) return;
    const next: Cause = { id: uid("C"), category: cat as Cause["category"], text, root: false };
    patch({ causes: [...c.causes, next] });
    setDraft({ ...draft, [cat]: "" });
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="mono">блок 3 · диаграмма исикавы · причин {c.causes.length} · коренных {roots}</p>
        <span className="pill">{roots === 0 ? "коренная причина не отмечена" : "корень: " + c.causes.filter((x) => x.root).map((x) => x.category).join(", ")}</span>
      </div>
      <div className="grid3">
        {CATEGORIES.map((cat) => {
          const list = c.causes.filter((x) => x.category === cat);
          return (
            <div key={cat} className="card pad">
              <p className="cat">{cat}</p>
              <div className="mt-2 space-y-1.5">
                {list.map((x) => (
                  <div key={x.id} className={"cause" + (x.root ? " root" : "")}>
                    <div className="flex items-start gap-2">
                      <button title="коренная причина" onClick={() => patch({ causes: c.causes.map((y) => y.id === x.id ? { ...y, root: !y.root } : y) })} className="mt-0.5">
                        <span className="dot" style={{ opacity: x.root ? 1 : .18 }} />
                      </button>
                      <span className="small flex-1">{x.text}</span>
                      <button className="muted" onClick={() => patch({ causes: c.causes.filter((y) => y.id !== x.id), whys: c.whys.filter((w) => w.causeId !== x.id) })}>×</button>
                    </div>
                    {x.root && <p className="cat mt-1" style={{ color: "var(--color-acid-ink)" }}>корень</p>}
                  </div>
                ))}
                {list.length === 0 && <p className="small muted">нет причин</p>}
              </div>
              <div className="mt-2 flex gap-1">
                <input className="inp" placeholder="+ причина" value={draft[cat] || ""} onChange={(e) => setDraft({ ...draft, [cat]: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") add(cat); }} />
                <button className="btn btn-ghost btn-xs" onClick={() => add(cat)}>+</button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="small muted">Клик по точке слева от причины помечает её коренной. Ветки можно переименовать под свой передел — структура 6М остаётся.</p>
    </div>
  );
}

export function WhysTab({ c, patch }: Props) {
  const roots = c.causes.filter((x) => x.root);
  const chainOf = (causeId: string) => c.whys.find((w) => w.causeId === causeId);
  const ensure = (causeId: string): WhyChain => {
    const ex = chainOf(causeId);
    if (ex) return ex;
    const w: WhyChain = { id: uid("W"), causeId, steps: ["", "", "", "", ""] };
    patch({ whys: [...c.whys, w] });
    return w;
  };
  const setStep = (causeId: string, i: number, v: string) => {
    const w = chainOf(causeId);
    if (w) {
      const steps = [...w.steps];
      steps[i] = v;
      patch({ whys: c.whys.map((x) => (x.id === w.id ? { ...x, steps } : x)) });
    } else {
      const steps = ["", "", "", "", ""];
      steps[i] = v;
      patch({ whys: [...c.whys, { id: uid("W"), causeId, steps }] });
    }
  };
  return (
    <div className="space-y-3">
      <p className="mono">блок 4 · анализ «5 почему» · цепочек {c.whys.length} · коренных {roots.length}</p>
      {roots.length === 0 && <div className="card pad small muted">Сначала отметьте коренную причину на шаге 3 — цепочка строится по каждой коренной.</div>}
      {roots.map((r) => {
        const w = chainOf(r.id);
        const filled = w ? w.steps.filter((s) => s.trim()).length : 0;
        return (
          <div key={r.id} className="card pad">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="small"><b>Коренная причина</b> · {r.category}: {r.text}</p>
              <span className={filled >= 2 ? "pill ok" : "pill warn"}>{filled} из 5 · {filled >= 2 ? "засчитано" : "нужно 2+"}</span>
            </div>
            <table className="t mt-2">
              <thead><tr><th style={{ width: 42 }}>Шаг</th><th>Вопрос</th><th>Ответ</th></tr></thead>
              <tbody>{[0, 1, 2, 3, 4].map((i) => (
                <tr key={i}><td className="mono">{i + 1}</td><td className="muted">почему?</td>
                  <td><input className="inp" value={w?.steps[i] || ""} onChange={(e) => setStep(r.id, i, e.target.value)} /></td></tr>
              ))}</tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

export function ActionsTab({ c, patch }: Props) {
  const add = () => {
    const a: Action = { id: "M-" + Math.floor(Math.random() * 900 + 100), title: "", causeId: null, type: "Корректирующее", owner: "", due: "", status: "В работе", effect: 0 };
    patch({ actions: [...c.actions, a] });
  };
  const set = (i: number, p: Partial<Action>) => { const n = [...c.actions]; n[i] = { ...n[i], ...p }; patch({ actions: n }); };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="mono">блок 5 · мероприятия · {c.actions.length}</p>
        <button className="btn btn-ghost btn-xs" onClick={add}>+ мероприятие</button>
      </div>
      <div className="card pad overflow-x-auto">
        <table className="t">
          <thead><tr><th>★</th><th>Мероприятие</th><th>Коренная причина</th><th>Тип</th><th>Ответственный</th><th>Срок</th><th>Статус</th><th>Эффект, ч/год</th><th></th></tr></thead>
          <tbody>{c.actions.map((a, i) => (
            <tr key={a.id}>
              <td><button onClick={() => patch({ actions: c.actions.map((x) => ({ ...x, main: x.id === a.id ? !x.main : x.main })) })} style={{ color: a.main ? "var(--color-acid)" : "#bbb" }}>★</button></td>
              <td style={{ minWidth: 220 }}><input className="inp" value={a.title} onChange={(e) => set(i, { title: e.target.value })} /></td>
              <td style={{ minWidth: 170 }}><select className="inp" value={a.causeId || ""} onChange={(e) => set(i, { causeId: e.target.value || null })}>
                <option value="">—</option>{c.causes.filter((x) => x.root).map((x) => <option key={x.id} value={x.id}>{x.text.slice(0, 34)}</option>)}</select></td>
              <td><select className="inp" value={a.type} onChange={(e) => set(i, { type: e.target.value as Action["type"] })}><option>Системное</option><option>Корректирующее</option><option>Предупреждающее</option></select></td>
              <td><input className="inp" value={a.owner} onChange={(e) => set(i, { owner: e.target.value })} /></td>
              <td><input className="inp" value={a.due} onChange={(e) => set(i, { due: e.target.value })} placeholder="дд.мм.гггг" /></td>
              <td><select className="inp" value={a.status} onChange={(e) => set(i, { status: e.target.value as Action["status"] })}><option>Выполнено</option><option>В работе</option><option>Просрочено</option></select></td>
              <td><input className="inp" type="number" value={a.effect} onChange={(e) => set(i, { effect: Number(e.target.value) })} /></td>
              <td><button className="muted" onClick={() => patch({ actions: c.actions.filter((x) => x.id !== a.id) })}>×</button></td>
            </tr>))}</tbody>
        </table>
        {c.actions.length === 0 && <p className="small muted mt-2">Мероприятий нет. Добавьте хотя бы одно для готовности разбора.</p>}
      </div>
    </div>
  );
}

export function ResultTab({ c, patch }: Props) {
  const total = c.actions.length;
  const done = c.actions.filter((a) => a.status === "Выполнено").length;
  const overdue = c.actions.filter((a) => a.status === "Просрочено").length;
  const exec = total ? Math.round((done / total) * 100) : 0;
  const effect = c.actions.reduce((s, a) => s + (a.effect || 0), 0);
  const roots = c.causes.filter((x) => x.root);
  const whysOk = roots.length > 0 && roots.every((r) => (c.whys.find((w) => w.causeId === r.id)?.steps.filter((s) => s.trim()).length || 0) >= 2);
  const check = [
    { t: "Событие выбрано", ok: !!c.eventId },
    { t: "Дата разбора", ok: !!c.date },
    { t: "Участники: отмечено присутствие", ok: c.participants.some((p) => p.present) },
    { t: "Описание отказа", ok: c.description.trim().length > 20 },
    { t: "Исикава: есть коренная причина", ok: roots.length > 0 },
    { t: "«5 почему»: 2+ ответа по каждой", ok: whysOk },
    { t: "Мероприятия: что, кто, срок", ok: total > 0 && c.actions.every((a) => a.title && a.owner && a.due) },
    { t: "Основное мероприятие отмечено", ok: c.actions.some((a) => a.main) },
  ];
  const ready = check.filter((x) => x.ok).length;
  return (
    <div className="space-y-3">
      <div className="kpis">
        <div className="kpi"><span className="mono">мероприятий</span><b>{total}</b></div>
        <div className="kpi"><span className="mono">выполнено</span><b>{done}</b></div>
        <div className="kpi"><span className="mono">просрочено</span><b>{overdue}</b></div>
        <div className="kpi"><span className="mono">исполнение</span><b>{exec}%</b></div>
      </div>
      <div className="card pad">
        <div className="flex items-center justify-between">
          <p className="mono">готовность разбора · {ready} из {check.length}</p>
          <span className={ready === check.length ? "pill ok" : "pill warn"}>{ready === check.length ? "готов" : "есть пробелы"}</span>
        </div>
        <div className="mt-3 grid2">
          {check.map((x) => <div key={x.t} className="small"><span style={{ color: x.ok ? "#1c6b32" : "var(--color-acid-ink)" }}>{x.ok ? "✓" : "!"}</span> {x.t}</div>)}
        </div>
      </div>
      <div className="card pad flex flex-wrap items-center justify-between gap-3">
        <div><p className="mono">суммарный эффект</p><b style={{ fontSize: 26 }}>{effect} ч/год</b></div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={() => patch({ status: c.status === "Проведён" ? "В работе" : "Проведён" })}>{c.status === "Проведён" ? "Вернуть в работу" : "Завершить разбор"}</button>
          <button className="btn btn-primary" onClick={() => alert("Экспорт PPTX — следующий шаг")}>Выгрузить в PowerPoint</button>
        </div>
      </div>
    </div>
  );
}
