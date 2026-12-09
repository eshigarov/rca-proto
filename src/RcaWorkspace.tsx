import { useEffect, useMemo, useState } from "react";
import { CASES, EVENTS, assetById, assetLabel, assetTrail, eventById } from "./data";
import type { RcaCase } from "./types";
import { EventTab, StrategyTab, IshikawaTab, WhysTab, ActionsTab, ResultTab } from "./tabs";

const STORE = "cortex.rca.v2";
const TABS = ["Событие", "Стратегия", "Исикава", "5 почему", "Мероприятия", "Результат"];

/** Шаблонный кейс из книги RCA — черновик: в оригинале он числится «В работе». */
const norm = (arr: RcaCase[]) => arr.map((c) => (/Шаблон/i.test((c as any).src || "") ? { ...c, status: "В работе" as const } : c));

function loadCases(): RcaCase[] {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const arr = JSON.parse(raw) as RcaCase[];
      if (Array.isArray(arr) && arr.length && arr.every((c) => c && EVENTS.some((e) => e.id === c.eventId))) {
        return norm(arr);
      }
    }
  } catch {}
  try { localStorage.removeItem("cortex.rca.v1"); } catch {}
  return norm(CASES);
}

export default function RcaWorkspace({ onBack }: { onBack: () => void }) {
  const [cases, setCases] = useState<RcaCase[]>(loadCases);
  const [selected, setSelected] = useState<string>(cases[0]?.id || "");
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "work" | "done">("all");
  const [showNew, setShowNew] = useState(false);

  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(cases)); }, [cases]);

  const cur = cases.find((c) => c.id === selected) || cases[0];
  const ev = cur ? eventById(cur.eventId) : null;
  const asset = ev ? assetById(ev.assetId) : null;

  const list = useMemo(() => cases.filter((c) => {
    if (filter === "work" && c.status !== "В работе") return false;
    if (filter === "done" && c.status !== "Проведён") return false;
    const e = eventById(c.eventId);
    const a = assetById(e.assetId);
    const hay = (c.id + " " + a.path.join(" ") + " " + e.cause + " " + e.category).toLowerCase();
    return hay.includes(q.toLowerCase());
  }), [cases, filter, q]);

  const patch = (p: Partial<RcaCase>) => {
    if (!cur) return;
    setCases((prev) => prev.map((c) => (c.id === cur.id ? { ...c, ...p } : c)));
  };

  const create = (eventId: string) => {
    const nums = cases.map((c) => Number(c.id.replace(/\D/g, "")) || 0);
    const id = "RCA-" + String(Math.max(0, ...nums) + 1).padStart(3, "0");
    const base = CASES[0].participants.map((p) => ({ ...p, present: false, name: "" }));
    const next: RcaCase = {
      id, eventId, date: new Date().toLocaleDateString("ru-RU"), status: "В работе", description: "",
      strategy: { hours: null, lastRepair: "", ppr: "", mode: "" }, causes: [], whys: [], actions: [], participants: base, parameters: [], repeats: [],
    };
    setCases([next, ...cases]);
    setSelected(id);
    setTab(0);
    setShowNew(false);
  };

  const used = new Set(cases.map((c) => c.eventId));
  const roots = cur ? cur.causes.filter((x) => x.root) : [];
  const progress = cur ? [
    !!cur.description.trim(), !!cur.strategy.mode, roots.length > 0,
    roots.length > 0 && roots.every((r) => (cur.whys.find((w) => w.causeId === r.id)?.steps.filter((s) => s.trim()).length || 0) >= 2),
    cur.actions.length > 0, cur.status === "Проведён",
  ] : [];

  return (
    <div className="app">
      <header className="top">
        <div className="mark">C</div>
        <div className="brand">
          <div className="brand-title">Cortex · RCA</div>
          <div className="mono sub">разбор простоев · универсальный контур</div>
        </div>
        <div className="flex-1" />
        <span className="pill demo">данные демонстрационные</span>
        <button className="btn btn-ghost" onClick={onBack}>← К консоли</button>
        <button className="btn btn-acid" onClick={() => setShowNew(true)}>+ Новый разбор</button>
      </header>

      <div className="shell">
        <aside className="side">
          <div className="flex items-center justify-between">
            <p className="mono">история разборов · {cases.length}</p>
            <span className="mono">{cases.filter((c) => c.status === "В работе").length} в работе</span>
          </div>
          <input className="inp mt-2" placeholder="Поиск: актив, причина, ID" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="flex gap-1 mt-2">
            {([["all", "Все"], ["work", "В работе"], ["done", "Проведённые"]] as const).map(([k, l]) => (
              <button key={k} className={"btn btn-xs " + (filter === k ? "btn-primary" : "btn-ghost")} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>

          <div className="mt-3 space-y-1">
            {list.map((c) => {
              const e = eventById(c.eventId);
              const a = assetById(e.assetId);
              return (
                <button key={c.id} className={"case-item" + (c.id === cur?.id ? " on" : "")} onClick={() => { setSelected(c.id); setTab(0); }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono">{c.id}</span>
                    <span className={c.status === "Проведён" ? "pill ok" : "pill warn"} style={{ fontSize: 10.5 }}>{c.status}</span>
                  </div>
                  <div className="small" style={{ fontWeight: 600, marginTop: 2 }}>{assetLabel(a)}</div>
                  <div className="small muted">{assetTrail(a)}</div>
                  <div className="mono" style={{ marginTop: 3 }}>{c.date} · {e.hours.toFixed(1)} ч · {e.cause}</div>
                </button>
              );
            })}
            {list.length === 0 && <p className="small muted">Ничего не найдено.</p>}
          </div>

          <div className="card pad mt-4">
            <p className="mono">как устроено</p>
            <p className="small muted mt-1">Разбор не привязан к типу оборудования: актив задаётся путём «передел → участок → агрегат → узел», шаги и формы универсальны.</p>
          </div>
        </aside>

        <main className="main">
          {!cur && <div className="card pad">Разборов нет. Создайте первый.</div>}
          {cur && ev && asset && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="mono">{cur.id} · {asset.kind}</p>
                  <h1 className="h2 mt-1">{assetLabel(asset)} — {ev.cause}</h1>
                  <p className="small muted mt-1">{asset.path.join(" → ")}</p>
                  <p className="small muted">{ev.start} — {ev.end} · {ev.hours.toFixed(1)} ч · {ev.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cur.status === "Проведён" ? "pill ok" : "pill warn"}>{cur.status}</span>
                  <span className="pill">{progress.filter(Boolean).length} / 6 шагов</span>
                </div>
              </div>

              <div className="tabs mt-4">
                {TABS.map((t, i) => (
                  <button key={t} className={"tab" + (tab === i ? " on" : "")} onClick={() => setTab(i)}>
                    <span className="n">{i + 1}</span>{t}
                    {progress[i] ? <span style={{ marginLeft: 6, color: tab === i ? "#ffb38f" : "#1c6b32" }}>✓</span> : null}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                {tab === 0 && <EventTab c={cur} ev={ev} asset={asset} patch={patch} />}
                {tab === 1 && <StrategyTab c={cur} ev={ev} asset={asset} patch={patch} />}
                {tab === 2 && <IshikawaTab c={cur} ev={ev} asset={asset} patch={patch} />}
                {tab === 3 && <WhysTab c={cur} ev={ev} asset={asset} patch={patch} />}
                {tab === 4 && <ActionsTab c={cur} ev={ev} asset={asset} patch={patch} />}
                {tab === 5 && <ResultTab c={cur} ev={ev} asset={asset} patch={patch} />}
              </div>
            </>
          )}
        </main>
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 grid place-items-center" style={{ background: "rgba(11,11,12,.42)" }} onClick={() => setShowNew(false)}>
          <div className="card pad" style={{ width: 720, maxWidth: "92vw", background: "#fbfbfa" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div><p className="mono">новый разбор</p><h3 className="h2 mt-1" style={{ fontSize: 20 }}>Выберите простой</h3></div>
              <button className="muted" onClick={() => setShowNew(false)}>×</button>
            </div>
            <div className="mt-3 space-y-2" style={{ maxHeight: "56vh", overflow: "auto" }}>
              {EVENTS.map((e) => {
                const a = assetById(e.assetId);
                const busy = used.has(e.id);
                return (
                  <button key={e.id} className="case-item" disabled={busy} style={{ opacity: busy ? .45 : 1, borderColor: "var(--color-line)" }} onClick={() => !busy && create(e.id)}>
                    <div className="flex items-center justify-between"><span className="mono">{e.id}</span><span className="mono">{e.hours.toFixed(1)} ч</span></div>
                    <div className="small" style={{ fontWeight: 600 }}>{assetLabel(a)} · {e.cause}</div>
                    <div className="small muted">{a.path.join(" → ")}</div>
                    <div className="mono">{e.start} — {e.end} {busy ? "· разбор уже есть" : ""}</div>
                  </button>
                );
              })}
            </div>
            <p className="small muted mt-3">В реальном контуре список приходит из СПЭП с фильтрами по переделу, активу и периоду.</p>
          </div>
        </div>
      )}
    </div>
  );
}
