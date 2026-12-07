import fs from "fs";
import zlib from "zlib";
import { buildModel } from "./chain-engine.mjs";
import { sgBalance } from "./sg-engine.mjs";

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), of = buildModel(raw.of);
const K = raw.kkd;
const nd = 638;
const all = Array.from({ length: m.D.AGG.length }, (_, i) => i + 1);
const groupsOf = (model) => {
  const out = [];
  for (let g = 0; g < model.D.GRP.length; g++) {
    const u = [];
    for (let a = 1; a <= model.D.AGG.length; a++) if (model.D.AG2GR[a] === g) u.push(a);
    if (u.length) out.push({ g, name: model.D.GRP[g], units: u });
  }
  return out;
};
const cg = groupsOf(m), og = groupsOf(of);
const find = (arr, re) => arr.find((x) => re.test(x.name));
const kkdG = find(cg, /крупного дробления/i);
const sd = find(cg, /среднего дробления/i), md = find(cg, /мелкого дробления/i);
const conv = cg.filter((x) => /Тракт|СМ-19|Новый корпус/i.test(x.name));
const mill = find(og, /Мельницы 1СТ/i), vpv = find(og, /Валковые/i);

const row = (label, b, units, note) => ({
  label, units, note,
  ktg: +b.KTG.toFixed(2), kg: +b.KG.toFixed(2), kio: +b.KIO.toFixed(2),
  cal: Math.round(b.calendarHours), planned: Math.round(b.plannedTechnicalHours),
  unplTech: Math.round(b.unplannedTechnicalHours), unplOther: Math.round(b.unplannedOtherHours),
  plannedTech: Math.round(b.plannedTechnologicalHours), reserve: Math.round(b.reserveHours),
  work: Math.round(b.workHours),
});

const park = sgBalance(m, all, 0, nd - 1);
const ksmdUnits = [...sd.units, ...md.units];
const convUnits = conv.flatMap((x) => x.units);
const ksmd = sgBalance(m, ksmdUnits, 0, nd - 1);
const convB = sgBalance(m, convUnits, 0, nd - 1);
const kkdCal = 2 * 24 * nd;
const kkdPlanned = K.ppr.reduce((a, b) => a + (b || 0), 0);
const kkdUnpl = K.teh.reduce((a, b) => a + (b || 0), 0);
const kkdTot = K.tot.reduce((a, b) => a + (b || 0), 0);
const kkdRow = {
  label: "ЦД ККД", units: 2, note: "зашитый ряд ККД",
  ktg: +(100 * (1 - (kkdPlanned + kkdUnpl) / kkdCal)).toFixed(2),
  kg: +(100 * (1 - (kkdTot - (kkdPlanned + kkdUnpl)) / (kkdCal - kkdPlanned))).toFixed(2),
  kio: +(100 * (1 - kkdTot / kkdCal)).toFixed(2),
  cal: kkdCal, planned: Math.round(kkdPlanned), unplTech: Math.round(kkdUnpl),
  unplOther: Math.round(kkdTot - kkdPlanned - kkdUnpl), plannedTech: 0, reserve: 0,
  work: Math.round(kkdCal - kkdTot),
};
const rows = [
  kkdRow,
  row("ЦД КСМД", ksmd, ksmdUnits.length, "выгрузка ЦД"),
  row("ЦО Мельницы 1 ст.", sgBalance(of, mill.units, 0, nd - 1), mill.units.length, "выгрузка ОФ"),
  row("ЦД конвейера", convB, convUnits.length, "выгрузка ЦД"),
  row("ЦО ВПВД", sgBalance(of, vpv.units, 0, nd - 1), vpv.units.length, "выгрузка ОФ"),
];
// monthly park
const byMonth = new Map();
for (let i = 0; i < m.n; i++) {
  const d = new Date(m.d0.getTime() + m.day[i] * 86400000);
  const ym = d.toISOString().slice(0, 7);
  const r = byMonth.get(ym) || { ym, from: m.day[i], to: m.day[i] };
  r.from = Math.min(r.from, m.day[i]); r.to = Math.max(r.to, m.day[i]);
  byMonth.set(ym, r);
}
const months = [...byMonth.values()].sort((a, b) => a.ym.localeCompare(b.ym)).map((r) => {
  const b = sgBalance(m, all, r.from, r.to);
  return { ym: r.ym, ktg: +b.KTG.toFixed(2), kg: +b.KG.toFixed(2), kio: +b.KIO.toFixed(2),
    ut: Math.round(b.unplannedTechnicalHours), uo: Math.round(b.unplannedOtherHours),
    pt: Math.round(b.plannedTechnicalHours), pchr: Math.round(b.plannedTechnologicalHours) };
});
const out = {
  kpi: { ktg: +park.KTG.toFixed(2), kg: +park.KG.toFixed(2), kio: +park.KIO.toFixed(2),
    cal: Math.round(park.calendarHours), nom: Math.round(park.nominalHours), work: Math.round(park.workHours),
    serv: Math.round(park.serviceableHours), unserv: Math.round(park.unserviceableHours),
    pt: Math.round(park.plannedTechnicalHours), ut: Math.round(park.unplannedTechnicalHours),
    ptch: Math.round(park.plannedTechnologicalHours), uo: Math.round(park.unplannedOtherHours),
    uh: Math.round(park.unplannedHours), ppr: Math.round(park.pprHours), inv: Math.round(park.investmentProjectHours),
    res: Math.round(park.reserveHours), units: park.units, days: park.days },
  groups: rows, months,
};
fs.writeFileSync(new URL("../src/data/kpe-views.json", import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out.kpi));
for (const r of rows) console.log(r.label, r.ktg, r.kio, r.units);
console.log("months", months.length, months[0], months.at(-1));
