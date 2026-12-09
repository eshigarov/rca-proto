import { useEffect, useMemo, useState } from "react";
import plan from "./plan.json";
import Summary from "./Summary";
import Dynamics from "./Dynamics";
import KpeDay from "./KpeDay";
import KpePeredel from "./KpePeredel";
import KpeMonth from "./KpeMonth";
import Reliability from "./Reliability";
import { Pick, Registry, Actions, Effect } from "./Block3";
import Quality from "./Quality";
import { Instruction, DRK, CTOIR } from "./Service";
import LoadSettings from "./LoadSettings";
import Chains from "./Chains";
import Compare from "./Compare";
import Classifier from "./Classifier";
import RcaWorkspace from "../RcaWorkspace";

type Route = keyof typeof plan;

const NAV: Array<{ group?: string; items: Array<{ id: string; label: string; num?: string }> }> = [
  { items: [ { id: "home", label: "Главная" }, { id: "instruction", label: "Инструкция" }, { id: "drk", label: "ДРК" }, { id: "ctoir", label: "ЦТОиР" } ] },
  { group: "Выполнение КПЭ", items: [
    { id: "kpe-day", label: "КПЭ по суткам", num: "1.1" },
    { id: "kpe-peredel", label: "КПЭ по переделам", num: "1.2" },
    { id: "kpe-month", label: "КПЭ по месяцам", num: "1.3" },
    { id: "kpe-reliability", label: "Показатели надёжности", num: "1.4" },
  ]},
  { group: "Анализ простоев", items: [
    { id: "an-summary", label: "Свод", num: "2.1" },
    { id: "an-chains", label: "Цепочки простоев", num: "2.2" },
    { id: "an-dynamics", label: "Динамика", num: "2.3" },
    { id: "an-compare", label: "Сравнение оборудования", num: "2.4" },
    { id: "an-classifier", label: "Классификатор", num: "2.5" },
  ]},
  { group: "Разбор простоев", items: [
    { id: "rca-pick", label: "Выбор простоя", num: "3.1" },
    { id: "rca-workspace", label: "Провести RCA", num: "3.2" },
    { id: "rca-registry", label: "Статистика и реестр", num: "3.3" },
    { id: "rca-actions", label: "Мероприятия", num: "3.4" },
    { id: "rca-effect", label: "Эффект мероприятий", num: "3.5" },
  ]},
  { group: "Данные", items: [
    { id: "data-quality", label: "Качество классификации", num: "4.1" },
    { id: "data-load", label: "Загрузка и настройки", num: "4.2" },
  ]},
];

const KPI = [
  { label: "КТГ · техническая готовность", value: "92,7 %", sub: "цель 85,5 · +7,2 п.п." },
  { label: "КГ · готовность к работе", value: "89,0 %", sub: "цель 86,8 · +2,1 п.п." },
  { label: "КИО · использование", value: "84,4 %", sub: "цель 75,7 · +8,7 п.п." },
  { label: "Простой за период", value: "86 025 ч", sub: "внеплановые 45 951 ч · 53 %" },
];

const TOP_AGG = [
  ["Линия дробления КД 2", 3487], ["Линия дробления КД 1", 3252], ["Линия дробления №1", 3147],
  ["Линия дробления №3а", 3143], ["Линия дробления №4а", 2962],
] as Array<[string, number]>;

const TOP_CAUSE = [
  ["Неплановая остановка смежного оборудования", 18155], ["Отсутствие руды", 6908],
  ["Полные бункера ОБ", 4348], ["Неисправность базовых узлов дробилки", 2485],
  ["Плановая остановка смежного оборудования", 1738],
] as Array<[string, number]>;

const BLOCKS = [
  { n: "1", t: "Выполнение КПЭ", d: "Как отработали и что мешало", to: "kpe-day", items: ["1.1 КПЭ по суткам", "1.2 КПЭ по переделам", "1.3 КПЭ по месяцам", "1.4 Показатели надёжности"] },
  { n: "2", t: "Анализ простоев", d: "Почему стояли и чья зона", to: "an-summary", items: ["2.1 Свод", "2.2 Цепочки простоев", "2.3 Динамика", "2.4 Сравнение оборудования", "2.5 Классификатор"] },
  { n: "3", t: "Разбор простоев", d: "Разобрать причину и довести меры", to: "rca-pick", items: ["3.1 Выбор простоя", "3.2 Провести RCA", "3.3 Статистика и реестр", "3.4 Мероприятия", "3.5 Эффект мероприятий"], rca: true },
  { n: "4", t: "Данные", d: "Обновить выгрузку и проверить качество", to: "data-quality", items: ["4.1 Качество классификации", "4.2 Загрузка и настройки"] },
];

function Bar({ v, max, color }: { v: number; max: number; color?: string }) {
  return (
    <div style={{ height: 4, background: "#e8e4db", borderRadius: 3, overflow: "hidden", marginTop: 5 }}>
      <div style={{ width: (v / max) * 100 + "%", height: "100%", background: color || "var(--color-acid)" }} />
    </div>
  );
}

function Home({ go, onOpenRca }: { go: (r: string) => void; onOpenRca: () => void }) {
  const maxA = Math.max(...TOP_AGG.map((x) => x[1]));
  const maxC = Math.max(...TOP_CAUSE.map((x) => x[1]));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">01.01.2025 — 30.09.2026 · 638 суток</p>
          <h1 className="h2 mt-1">Главная</h1>
          <p className="small muted">Итоги периода и переходы в разделы · цель по КСМД (СД + МД); конвейеры бюджетом не нормируются</p>
        </div>
        <div className="flex gap-2">
          <span className="pill">165 968 простоев</span>
          <span className="pill">36 агрегатов</span>
        </div>
      </div>

      <div className="kpis">
        {KPI.map((k) => (
          <div key={k.label} className="kpi">
            <span className="mono">{k.label}</span>
            <b>{k.value}</b>
            <span className="small muted">{k.sub}</span>
          </div>
        ))}
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono">ТОП-5 агрегатов по внеплановым простоям</p>
          <div className="mt-3 space-y-2.5">
            {TOP_AGG.map(([name, v], i) => (
              <div key={name}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="small"><span className="mono" style={{ marginRight: 8 }}>{i + 1}</span>{name}</span>
                  <b className="small">{v.toLocaleString("ru-RU")} ч</b>
                </div>
                <Bar v={v} max={maxA} />
              </div>
            ))}
          </div>
        </div>
        <div className="card pad">
          <p className="mono">ТОП-5 причин внеплановых простоев</p>
          <div className="mt-3 space-y-2.5">
            {TOP_CAUSE.map(([name, v], i) => (
              <div key={name}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="small"><span className="mono" style={{ marginRight: 8 }}>{i + 1}</span>{name}</span>
                  <b className="small">{v.toLocaleString("ru-RU")} ч</b>
                </div>
                <Bar v={v} max={maxC} color="#0b0b0c" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <p className="mono mb-2">разделы</p>
        <div className="grid grid-cols-2 gap-3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
          {BLOCKS.map((b) => (
            <button key={b.n} className="card pad text-left" onClick={() => (b.rca ? onOpenRca() : go(b.to))}>
              <div className="flex items-center gap-2">
                <span className="pill dark" style={{ padding: "2px 8px" }}>{b.n}</span>
                <b>{b.t}</b>
              </div>
              <p className="small muted mt-1">{b.d}</p>
              <div className="mt-2 space-y-1">
                {b.items.map((x) => <div key={x} className="small" style={{ color: "var(--color-mute)" }}>{x}</div>)}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Placeholder({ route, onOpenRca }: { route: string; onOpenRca: () => void }) {
  const p = (plan as any)[route] as { title: string; h2: string[]; pane: string } | undefined;
  if (!p) return <div className="card pad">Раздел не найден.</div>;
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">раздел консоли · {p.pane}</p>
        <h1 className="h2 mt-1">{p.title}</h1>
        <p className="small muted">Перенос в очереди. Ниже — состав блока из оригинала, чтобы не потерять ни одного элемента.</p>
      </div>
      <div className="card pad">
        <p className="mono mb-2">блоки раздела</p>
        <div className="space-y-1.5">
          {p.h2.length === 0 && <p className="small muted">В оригинале раздел собирается динамически; состав уточняется при переносе.</p>}
          {p.h2.map((h, i) => <div key={i} className="small"><span className="mono" style={{ marginRight: 8 }}>{i + 1}</span>{h}</div>)}
        </div>
      </div>
      <div className="card pad flex flex-wrap items-center justify-between gap-3">
        <p className="small muted">Этот экран ещё не перенесён. Контур RCA уже работает.</p>
        <button className="btn btn-primary" onClick={onOpenRca}>Открыть RCA</button>
      </div>
    </div>
  );
}

const readHash = () => {
  const h = window.location.hash.replace(/^#\/?/, "");
  return h || "home";
};

export default function Console() {
  const [route, setRouteState] = useState<string>(readHash);

  useEffect(() => {
    const onHash = () => setRouteState(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const setRoute = (r: string) => {
    if (readHash() === r) { setRouteState(r); return; }
    window.location.hash = "/" + r;
  };
  const onOpenRca = () => setRoute("rca-workspace");
  const rcaRoute = route.startsWith("rca-");
  const title = useMemo(() => ((plan as any)[route]?.title as string) || "Главная", [route]);

  return (
    <div className="app">
      <header className="top">
        <div className="mark">C</div>
        <div className="brand">
          <div className="brand-title">Cortex · Простои КСМД</div>
          <div className="mono sub">инженерная консоль · 01.01.2025 — 30.09.2026</div>
        </div>
        <div className="flex-1" />
        <span className="pill demo">данные СПЭП · 165 968</span>
        <button className="btn btn-ghost" onClick={onOpenRca}>RCA</button>
      </header>

      <div className="c-shell">
        <aside className="c-side">
          <div className="mono" style={{ marginBottom: 8 }}>разделы</div>
          {NAV.map((g, gi) => (
            <div key={gi} style={{ marginBottom: 10 }}>
              {g.group && <div className="c-group">{g.group}</div>}
              {g.items.map((it) => (
                <button key={it.id} className={"c-item" + (route === it.id ? " on" : "")}
                  onClick={() => setRoute(it.id)}>
                  {it.num && <span className="mono" style={{ width: 26, display: "inline-block" }}>{it.num}</span>}
                  <span>{it.label}</span>
                </button>
              ))}
            </div>
          ))}
          <div className="card pad" style={{ marginTop: 12 }}>
            <p className="mono">статус переноса</p>
            <p className="small muted mt-1">Вся консоль работает: Главная, Инструкция, ДРК, ЦТОиР, 1.1–1.4, 2.1–2.5, 3.1–3.5, 4.1–4.2.</p>
          </div>
        </aside>

        <main className="c-main">
          {route === "home" ? <Home go={setRoute} onOpenRca={onOpenRca} /> : route === "an-summary" ? <Summary /> : route === "an-dynamics" ? <Dynamics /> : route === "kpe-day" ? <KpeDay /> : route === "kpe-peredel" ? <KpePeredel /> : route === "kpe-month" ? <KpeMonth /> : route === "kpe-reliability" ? <Reliability /> : route === "rca-pick" ? <Pick onOpenRca={onOpenRca} /> : route === "rca-registry" ? <Registry onOpenRca={onOpenRca} /> : route === "rca-actions" ? <Actions /> : route === "rca-effect" ? <Effect /> : route === "data-quality" ? <Quality /> : route === "data-load" ? <LoadSettings /> : route === "instruction" ? <Instruction /> : route === "drk" ? <DRK go={setRoute} /> : route === "ctoir" ? <CTOIR go={setRoute} /> : route === "an-chains" ? <Chains /> : route === "an-compare" ? <Compare /> : route === "an-classifier" ? <Classifier /> : route === "rca-workspace" ? <RcaWorkspace onBack={() => setRoute("rca-pick")} /> : <Placeholder route={route} onOpenRca={onOpenRca} />}
        </main>
      </div>
    </div>
  );
}
