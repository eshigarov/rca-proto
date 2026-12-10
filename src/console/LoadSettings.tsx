import { useState } from "react";
const fmt = (n: number) => n.toLocaleString("ru-RU");

export default function LoadSettings() {
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [gap, setGap] = useState(10);
  return (
    <div className="space-y-4">
      <div>
        <p className="mono">4.2 · данные</p>
        <h1 className="h2 mt-1">Загрузить выгрузку СПЭП</h1>
        <p className="small muted">Обновление данных, настройки склейки и требования к файлу</p>
      </div>

      <div className="card pad">
        <div style={{ border: "2px dashed var(--color-line)", borderRadius: 14, padding: "28px 20px", textAlign: "center" }}>
          <p className="h3">Перетащите файлы сюда</p>
          <p className="small muted mt-1">выгрузка СПЭП .xlsx (дробление или обогащение) · книга «Шаблон RCA» · уровни бункеров .csv · набор .ksmd.json</p>
          <button className="btn btn-primary mt-3" onClick={() => alert("Загрузка в прототипе отключена: данные встроены")}>или выберите файл</button>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <span className="mono">режим загрузки</span>
          <label className="small"><input type="radio" checked={mode === "append"} onChange={() => setMode("append")} /> Дополнить текущие данные</label>
          <label className="small"><input type="radio" checked={mode === "replace"} onChange={() => setMode("replace")} /> Заменить полностью</label>
          <div className="flex-1" />
          <button className="btn btn-ghost" onClick={() => alert("Сохранение копии .html — в следующей версии")}>Сохранить копию (.html)…</button>
          <button className="btn btn-ghost" onClick={() => alert("Исходные данные уже активны")}>Вернуть исходные данные</button>
        </div>
      </div>

      <div className="grid2">
        <div className="card pad">
          <p className="mono">текущий набор</p>
          <div className="mt-2 space-y-1.5 small">
            <div className="flex justify-between"><span>Записей СПЭП</span><b>211 185</b></div>
            <div className="flex justify-between"><span>Склеенных событий</span><b>165 968</b></div>
            <div className="flex justify-between"><span>Агрегатов</span><b>36</b></div>
            <div className="flex justify-between"><span>Период</span><b>01.01.2025 — 30.09.2026</b></div>
            <div className="flex justify-between"><span>Часы простоя</span><b>86 025,3 ч</b></div>
            <div className="flex justify-between"><span>Размер файла</span><b>11,0 МБ</b></div>
          </div>
        </div>
        <div className="card pad">
          <p className="mono">4.2.0 · выгрузки смежных подразделений</p>
          <div className="mt-2 space-y-1.5 small">
            <div className="flex justify-between"><span>ЦЖДТ</span><b>273 841 записей</b></div>
            <div className="flex justify-between"><span>Период</span><b>31.12.2024 — 31.08.2026</b></div>
            <div className="flex justify-between"><span>С временем начала и окончания</span><b>100,0 %</b></div>
            <div className="flex justify-between"><span>ID простоя</span><b>100 %</b></div>
            <div className="flex justify-between"><span>ID группы</span><b>100 %</b></div>
          </div>
          <p className="small muted mt-2">Период между первой и последней записью не доказывает полноту выгрузки.</p>
        </div>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">4.2.2 · Состав текущего набора данных</p>
        <table className="t">
          <thead><tr><th>Набор</th><th>Файл</th><th style={{ textAlign: "right" }}>Записей</th><th style={{ textAlign: "right" }}>Заменено дней</th></tr></thead>
          <tbody>
            <tr><td>СПЭП · дробление</td><td className="mono">rca-v3.31.html (встроенные данные)</td><td style={{ textAlign: "right" }}>211 185</td><td style={{ textAlign: "right" }}>0</td></tr>
            <tr><td>ККД · суточный ряд</td><td className="mono">встроенный ряд</td><td style={{ textAlign: "right" }}>638 × 2</td><td style={{ textAlign: "right" }}>0</td></tr>
            <tr><td>Бункеры · уровни</td><td className="mono">встроенный ряд</td><td style={{ textAlign: "right" }}>8 736</td><td style={{ textAlign: "right" }}>0</td></tr>
            <tr><td>ОФ · мельницы и ВПВД</td><td className="mono">встроенный ряд</td><td style={{ textAlign: "right" }}>9 995</td><td style={{ textAlign: "right" }}>0</td></tr>
            <tr><td>Книга RCA</td><td className="mono">Шаблон RCA.xlsx + 3 разбора</td><td style={{ textAlign: "right" }}>3</td><td style={{ textAlign: "right" }}>0</td></tr>
          </tbody>
        </table>
      </div>

      <div className="card pad">
        <p className="mono mb-2">4.2.3 · Настройки расчёта</p>
        <div className="grid2">
          <label className="block"><span className="small muted">Допуск на стык кусков одного простоя, мин</span>
            <input className="inp mt-1" type="number" value={gap} onChange={(e) => setGap(Number(e.target.value))} />
          </label>
          <label className="block"><span className="small muted">Порог «хорошо» по КГ, %</span>
            <input className="inp mt-1" type="number" defaultValue={90} />
          </label>
          <label className="block"><span className="small muted">Порог «внимание» по КГ, %</span>
            <input className="inp mt-1" type="number" defaultValue={80} />
          </label>
          <label className="block"><span className="small muted">Режим события</span>
            <select className="inp mt-1" defaultValue="glue"><option value="glue">склеенное событие</option><option value="row">запись СПЭП</option></select>
          </label>
        </div>
        <p className="small muted mt-2">Смена допуска пересобирает склеенную модель; суммарные часы простоя не зависят от допуска.</p>
      </div>

      <div className="card pad">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="mono">4.2.4 · Резервные копии набора данных</p>
            <p className="small muted mt-1">хранилище пусто</p>
          </div>
          <button className="btn btn-xs btn-ghost" onClick={() => alert("Резервное копирование в прототипе отключено")}>Создать копию</button>
        </div>
      </div>

      <div className="card pad overflow-x-auto">
        <p className="mono mb-2">4.2.5 · Целевые значения показателей</p>
        <p className="small muted mb-2">переопределено вручную: 0 из 26</p>
        <table className="t">
          <thead><tr><th>Показатель</th><th style={{ textAlign: "right" }}>Цель</th><th>Источник</th></tr></thead>
          <tbody>
            <tr><td>КТГ · техническая готовность</td><td style={{ textAlign: "right" }}>85,5 %</td><td className="muted">бюджет 2026 · КСМД</td></tr>
            <tr><td>КГ · готовность к работе</td><td style={{ textAlign: "right" }}>86,8 %</td><td className="muted">бюджет 2026 · КСМД</td></tr>
            <tr><td>КИО · использование</td><td style={{ textAlign: "right" }}>75,7 %</td><td className="muted">бюджет 2026 · КСМД</td></tr>
            <tr><td>Часы отказов за период</td><td style={{ textAlign: "right" }}>8 664 ч</td><td className="muted">бюджет 2026 · СД + МД</td></tr>
            <tr><td>КИО ККД</td><td style={{ textAlign: "right" }}>72,4 %</td><td className="muted">реестр 4.2.5 · ККД</td></tr>
          </tbody>
        </table>
        <p className="small muted mt-2">Остальные 21 показатель цели не заданы — считаются по базе «среднее за весь набор данных».</p>
      </div>

      <div className="card pad">
        <p className="mono mb-2">4.2.6 · Палитра графиков</p>
        <div className="flex flex-wrap gap-2">
          {["#0b0b0c", "#ff5a1f", "#2b4bff", "#c2410c", "#e3b04b", "#9aa0a6", "#c9c4b8", "#efeee9"].map((c) => (
            <span key={c} title={c} style={{ width: 32, height: 22, background: c, border: "1px solid var(--color-line)" }} />
          ))}
        </div>
        <p className="small muted mt-2">Цвета серий: КТГ · КГ · КИО · внеплановые · плановые · прочие · нейтраль · фон.</p>
      </div>

      <div className="card pad">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="mono">4.2.7 · Корпоративный шаблон PowerPoint</p>
            <p className="small muted mt-1">экспорт раздела 1.2 в презентацию · в прототипе отключён</p>
          </div>
          <button className="btn btn-xs btn-ghost" onClick={() => alert("Экспорт в PowerPoint в прототипе отключён")}>Выгрузить .pptx</button>
        </div>
      </div>

      <details className="card pad">
        <summary className="cursor-pointer"><span className="mono">4.2.1 · требования к файлу</span></summary>
        <div className="mt-3 small">
          <p><b>Формат:</b> книга Excel .xlsx, первая строка — заголовки колонок. Лист первый или «Таблица детализации».</p>
          <p className="mt-2"><b>Обязательные колонки:</b> Агрегат · Тип простоя · Вид простоя · Причина · Учетная дата простоя · Длительность простоя, мин.</p>
          <p className="mt-2"><b>Необязательные:</b> Участок · Группа агрегатов · Зона ответственности · Машина · Механизм · Единица оборудования · Детальная причина · Системная причина · Группа системных причин · Служба · Смена · Бригада · Собственный/Несобственный · Длительность, час · ID группы · ID простоя · Время начала · Время окончания · Примечание · ID родительского простоя.</p>
        </div>
      </details>
    </div>
  );
}
