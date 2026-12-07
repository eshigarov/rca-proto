import summary from "../data/summary.json";
import rel from "../data/reliability.json";
import quality from "../data/quality.json";
import cmp from "../data/compare-class.json";
import { CASES } from "../data";

const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const cases = CASES as any[];
const acts = cases.flatMap((c) => c.actions || []);
const aggs = (cmp.aggregates as any[]).slice().sort((a, b) => b.uh - a.uh);
const topUn = (quality.top as any[]).slice(0, 5);

function Jump({ go, to, title, sub }: { go: (r: string) => void; to: string; title: string; sub: string }) {
  return (
    <button className="card pad text-left" onClick={() => go(to)}>
      <div className="flex items-center justify-between gap-2"><b>{title}</b><span className="mono">→</span></div>
      <p className="small muted mt-1">{sub}</p>
    </button>
  );
}

export function Instruction() {
  const S = [
    ["1", "Что считается простоем", "Запись СПЭП — интервал, когда агрегат не работал. Простой относится к учётной дате начала. Часы суммируются по агрегатам, поэтому это машино-часы, а не длительность остановки цеха."],
    ["2", "Классификация", "Тип простоя → вид → причина → детальная причина. Плановые и внеплановые технические — зона ремонтов; технологические — зона технологии; внутренние подразделения и внешние организации — организационные."],
    ["3", "Склейка событий", "Куски одного физического простоя склеиваются по ID группы, а при его отсутствии — по стыку времени: одинаковые агрегат, машина, механизм, оборудование, тип, вид, причина и деталь, разрыв не более 10 минут. Часы объединённого события — сумма часов, а не разность окончаний."],
    ["4", "Цепочки и первопричина", "Каждая запись прослеживается по схеме ЦД v1.2: РУ → ЦЖДТ → ККД → тракты приёма → СД → МД → СМ-19/20 → тракты возврата → тракты подачи → бункеры ОФ → мельницы. Родитель — запись на связанном узле, стоящая в момент начала следствия; допуск 10 минут. Различаются собственные, внутренние, внешние остановки, ППР и ручная проверка."],
    ["5", "RCA", "Шесть шагов: событие → стратегия → Исикава → 5 почему → мероприятия → результат. Обязательный минимум: заполненные корневые причины, по два «почему» на каждую, хотя бы одно мероприятие и закрытый статус."],
    ["6", "Эффект", "Эффект мероприятия — ожидаемое снижение часов простоя в год. Суммарный эффект по разбору сравнивается с часами события; мероприятия без эффекта не считаются."],
    ["7", "Метрики", "КТГ = Тисп / Ткал, КГ = Траб / Тном, КИО = Траб / Ткал. MTBF = наработка / число отказов, MTTR = часы отказов / число отказов, MTTF = среднее время от выпуска из ремонта до первой внеплановой остановки. Отказ — склеенный технический неплановый простой."],
    ["8", "Границы", "Парк — 36 единиц ЦД. Мельницы и ВПВД — отдельная выгрузка ОФ. ККД — отдельный суточный ряд. Данные смежников (ЦЖДТ, РУ) хранятся отдельно и не входят в парк ЦД."],
  ];
  return (
    <div className="space-y-4">
      <div><p className="mono">инструкция</p><h1 className="h2 mt-1">Методология разбора простоев</h1><p className="small muted">Как читать консоль и считать показатели</p></div>
      <div className="grid2">
        {S.map(([n, t, d]) => (
          <div key={n} className="card pad">
            <div className="flex items-center gap-2"><span className="pill dark">{n}</span><b>{t}</b></div>
            <p className="small muted mt-2">{d}</p>
          </div>
        ))}
      </div>
      <div className="card pad">
        <p className="mono mb-2">быстрые ссылки</p>
        <p className="small muted">Разделы 1.1–1.4 — выполнение КПЭ; 2.1–2.5 — анализ; 3.1–3.5 — разбор; 4.1–4.2 — данные. Все цифры в консоли считаются из одного набора СПЭП и склеенной модели.</p>
      </div>
    </div>
  );
}

export function DRK({ go }: { go: (r: string) => void }) {
  return (
    <div className="space-y-4">
      <div><p className="mono">вид · ДРК</p><h1 className="h2 mt-1">ДРК: надёжность и ремонты</h1><p className="small muted">Срез для дирекции по ремонтам: готовность, отказы, просроченные мероприятия</p></div>
      <div className="kpis">
        <div className="kpi"><span className="mono">КТГ</span><b>{(rel.kpi as any).ktg ?? "92,7"} %</b><span className="small muted">техническая готовность</span></div>
        <div className="kpi"><span className="mono">MTBF</span><b>{fmt((rel.kpi as any).mtbf, 1)} ч</b><span className="small muted">наработка на отказ</span></div>
        <div className="kpi"><span className="mono">отказов</span><b>{fmt((rel.kpi as any).fail)}</b><span className="small muted">склеенных событий</span></div>
        <div className="kpi"><span className="mono">просрочено</span><b>{acts.filter((a: any) => a.status === "Просрочено").length}</b><span className="small muted">мероприятий</span></div>
      </div>
      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">ТОП-5 агрегатов по внеплановым</p>
          {aggs.slice(0, 5).map((a, i) => (
            <div key={a.id} className="flex justify-between gap-3 small"><span><span className="mono" style={{ marginRight: 7 }}>{i + 1}</span>{a.name}</span><b>{fmt(a.uh)} ч</b></div>
          ))}
        </div>
        <div className="card pad">
          <p className="mono mb-2">куда идти</p>
          <div className="space-y-2">
            <Jump go={go} to="kpe-reliability" title="1.4 Надёжность" sub="MTBF/MTTR/MTTF и отказы по агрегатам" />
            <Jump go={go} to="kpe-peredel" title="1.2 По переделам" sub="КТГ и КИО пяти переделов" />
            <Jump go={go} to="rca-actions" title="3.4 Мероприятия" sub="план, факт, просрочка" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CTOIR({ go }: { go: (r: string) => void }) {
  const kpi = quality.kpi as any[];
  return (
    <div className="space-y-4">
      <div><p className="mono">вид · ЦТОиР</p><h1 className="h2 mt-1">ЦТОиР: качество данных и разборы</h1><p className="small muted">Срез для центра ТОиР: наполненность классификатора, разборы, мероприятия</p></div>
      <div className="kpis">
        <div className="kpi"><span className="mono">детальная причина</span><b>{fmt(kpi[0].events, 1)} %</b><span className="small muted">{fmt(kpi[0].gaps)} пропусков</span></div>
        <div className="kpi"><span className="mono">системная причина</span><b>{fmt(kpi[1].events, 1)} %</b><span className="small muted">{fmt(kpi[1].gaps)} пропусков</span></div>
        <div className="kpi"><span className="mono">разборов</span><b>{cases.length}</b><span className="small muted">в реестре</span></div>
        <div className="kpi"><span className="mono">мероприятий</span><b>{acts.length}</b><span className="small muted">{acts.filter((a: any) => a.status === "Выполнено").length} выполнено</span></div>
      </div>
      <div className="grid2">
        <div className="card pad">
          <p className="mono mb-2">что не классифицировано</p>
          {topUn.map((r, i) => (
            <div key={i} className="small" style={{ marginBottom: 6 }}><b>{r.cause}</b> · {r.agg} — {fmt(r.h, 1)} ч, без детальной {fmt(r.noD)}</div>
          ))}
        </div>
        <div className="card pad">
          <p className="mono mb-2">куда идти</p>
          <div className="space-y-2">
            <Jump go={go} to="data-quality" title="4.1 Качество" sub="наполненность и пропуски" />
            <Jump go={go} to="rca-registry" title="3.3 Реестр RCA" sub="разборы и статусы" />
            <Jump go={go} to="an-chains" title="2.2 Цепочки" sub="первопричины и зоны" />
          </div>
        </div>
      </div>
    </div>
  );
}
