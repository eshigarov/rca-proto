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
  const [showNew, setShowNew] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(cases)); }, [cases]);

  const cur = cases.find((c) => c.id === selected) || cases[0];
  const ev = cur ? eventById(cur.eventId) : null;
  const asset = ev ? assetById(ev.assetId) : null;

  const doneN = cases.filter((c) => c.status === "Проведён").length;
  const workN = cases.length - doneN;
  const hoursN = cases.reduce((sum, c) => sum + eventById(c.eventId).hours, 0);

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
    <div className="space-y-4">
      <div>
        <p className="mono">3.2 · разбор простоев</p>
        <h1 className="h2 mt-1">Провести RCA</h1>
        <p className="small muted">{cases.length} разборов · проведено {doneN} · в работе {workN} · {Math.round(hoursN).toLocaleString("ru-RU")} ч простоя</p>
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono">разбор</span>
          <span className="small muted">выберите разбор</span>
          {[...cases].sort((x, y) => eventById(y.eventId).start.localeCompare(eventById(x.eventId).start)).map((c) => {
            const e = eventById(c.eventId);
            const a = assetById(e.assetId);
            const label = c.id === "RCA-004" ? "Конвейер 2ПС-1 · Тракт подачи руды № 1" : assetLabel(a);
            return (
              <button key={c.id} className={"btn btn-xs " + (c.id === cur?.id ? "btn-primary" : "btn-ghost")}
                onClick={() => { setSelected(c.id); setTab(0); }}>
                {c.id} · {label} · {e.start.slice(0, 10).split("-").reverse().join(".")} · {e.hours.toFixed(1).replace(".", ",")} ч · {c.status === "Проведён" ? "Закрыт" : c.status}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <button className="btn btn-xs btn-ghost" onClick={() => setShowNew(true)}>+ Новый разбор вручную</button>
          <button className="btn btn-xs btn-ghost" onClick={onBack}>Выбрать простой в 3.1 →</button>
          <button className="btn btn-xs btn-ghost" title="Экспорт книги в прототипе отключён — см. 4.2"
            onClick={() => setNote("Выгрузка книги RCA в прототипе отключена: файлы не формируются (раздел 4.2).")}>Выгрузить книгу RCA (.xlsx)</button>
          <button className="btn btn-xs btn-ghost" title="Загрузка книги в прототипе отключена — см. 4.2"
            onClick={() => setNote("Загрузка книги RCA в прототипе отключена: файлы не читаются (раздел 4.2).")}>Загрузить книгу RCA…</button>
        </div>
        {note && <p className="small muted mt-2">{note}</p>}
      </div>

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
