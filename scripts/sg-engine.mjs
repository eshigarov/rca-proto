let MODELS=null;
const document={getElementById:()=>null,addEventListener:()=>{},createElement:()=>({style:{},appendChild(){},setAttribute(){},classList:{add(){},remove(){}}})};
const window={};
const localStorage={getItem:()=>null,setItem:()=>{}};
var ALPH = (function(){var s='';for(var c=40;c<127;c++)if(c!==92&&c!==60)s+=String.fromCharCode(c);return s.slice(0,84);})();
const CH={};
let SG;
SG = (function () {
  'use strict';
  var C = { PT: 1, PL: 2, UT: 3, U: 4, X: 5 };          // категории времени простоя
  var C_NAME = { 1: 'Тпл.технич', 2: 'Тпл.технол', 3: 'Твн.технич', 4: 'Твн (прочие)', 5: 'Требует классификации (учтено в Твн)' };
  var RANK = { 1: 0, 3: 1, 2: 2, 4: 3, 5: 4 };           // приоритет записи при пересечении
  /* Карта «Тип простоя СПЭП → категория СГОК» (п. 47 задания). Неизвестный тип не относится молча к организационным. */
  var TIP_MAP = {
    'технические плановые': C.PT,
    'технологические плановые': C.PL,
    'технические неплановые': C.UT,
    'технологические неплановые': C.U,
    'внутренние подразделения': C.U,
    'внешние организации': C.U,
    'отсутствие загрузки оборудования': C.U
  };
  function low(s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); }
  /* Классификаторы по реальным полям СПЭП (тип, вид, причина, зона). Не по одному слову. */
  function isPPRText(pri, vid, cat) {
    var p = low(pri), v = low(vid);
    if (/перепрост/.test(p)) return false;                                 // перепростой — потеря сверх графика, не ППР
    if (/^планово-предупредительный ремонт/.test(p) || /^ппр\b/.test(p)) return true;   // причина однозначно указывает ППР
    if (v === 'ппр' && cat === C.PT) return true;                         // вид простоя «ППР» у технических плановых
    return false;
  }
  function isReserveText(pri) {
    var p = low(pri);
    if (/предыдущ|последующ|смежн|бункер|отсутствие руды|по руде|руды\b|загрузк[аи] по вине|неприем|невыдач/.test(p)) return false;   // потеря работы, не резерв
    return /^резерв \(излишние мощности\)/.test(p) || /^резерв \(краткосрочный\)/.test(p) || /снятие нагрузки с участка/.test(p);
  }
  function isInvestText(pri, zone) { return /инвест/.test(low(zone)) || /инвест/.test(low(pri)); }
  function isGeneralText(pri, vid) { return /общая остановка/.test(low(pri)) || /общая остановка/.test(low(vid)); }
  /** Классификация модели: категория и флаги по кодам справочников (кэш на модели). */
  function cls(m) {
    if (m.__sgc) return m.__sgc;
    var D = m.D, n = m.n, cat = new Int8Array(n), fl = new Int8Array(n), i;
    var tipCat = new Int8Array((D.TIP || []).length + 1), unknown = {};
    for (i = 1; i <= (D.TIP || []).length; i++) { var c0 = TIP_MAP[low(D.TIP[i - 1])]; tipCat[i] = c0 || C.X; if (!c0) unknown[D.TIP[i - 1]] = 1; }
    var priPPR = {}, priRes = {}, priInv = {}, priGen = {};
    for (i = 0; i < n; i++) {
      var c = m.tp[i] ? tipCat[m.tp[i]] : C.X; cat[i] = c;
      var pri = D.PRI[m.pr[i] - 1] || '', vid = m.vd && D.VID ? (D.VID[m.vd[i] - 1] || '') : '', zon = m.zo && D.ZON ? (D.ZON[m.zo[i] - 1] || '') : '';
      var f = 0;
      if (isPPRText(pri, vid, c)) { f = 1; priPPR[pri] = 1; }
      else if (isInvestText(pri, zon)) { f = 2; priInv[pri + (zon ? ' · зона «' + zon + '»' : '')] = 1; }
      else if (isGeneralText(pri, vid)) { f = 3; priGen[pri] = 1; }
      else if (isReserveText(pri)) { f = 4; priRes[pri] = 1; }
      fl[i] = f;                                                             // 1 ППР · 2 инвест · 3 общая остановка · 4 резерв
    }
    m.__sgc = { cat: cat, fl: fl, unknown: Object.keys(unknown), ppr: Object.keys(priPPR), res: Object.keys(priRes), inv: Object.keys(priInv), gen: Object.keys(priGen) };
    return m.__sgc;
  }
  /** Эффективные часы: тройки (запись, календарные сутки от m.d0, часы) без пересечений внутри агрегата. */
  function eff(m) {
    if (m.__sge) return m.__sge;
    var K = cls(m), n = m.n, R = [], Dd = [], H = [], i;
    if (!m.ts) {
      for (i = 0; i < n; i++) { R.push(i); Dd.push(m.day[i]); H.push(m.h[i]); }
    } else {
      var per = new Map();
      for (i = 0; i < n; i++) { var l = per.get(m.ag[i]); if (!l) { l = []; per.set(m.ag[i], l); } l.push(i); }
      per.forEach(function (l) {
        var ev = [];
        l.forEach(function (r) { if (m.te[r] > m.ts[r]) { ev.push([m.ts[r], 1, r]); ev.push([m.te[r], -1, r]); } });
        ev.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
        var act = [], t0 = null;
        function owner() {
          var best = -1;
          for (var q = 0; q < act.length; q++) {
            var r = act[q];
            if (best < 0) { best = r; continue; }
            var ra = RANK[K.cat[r]], rb = RANK[K.cat[best]];
            if (ra < rb || (ra === rb && (m.ts[r] < m.ts[best] || (m.ts[r] === m.ts[best] && r < best)))) best = r;
          }
          return best;
        }
        for (var e = 0; e < ev.length; e++) {
          var t = ev[e][0];
          if (act.length && t0 != null && t > t0) {
            var o = owner(), a = t0;
            while (a < t) {
              var day = Math.floor(a / 86400), b = Math.min(t, (day + 1) * 86400), hh = (b - a) / 3600, L = R.length - 1;
              if (L >= 0 && R[L] === o && Dd[L] === day) H[L] += hh; else { R.push(o); Dd.push(day); H.push(hh); }
              a = b;
            }
          }
          if (ev[e][1] > 0) act.push(ev[e][2]); else { var k = act.indexOf(ev[e][2]); if (k >= 0) act.splice(k, 1); }
          t0 = t;
        }
      });
    }
    var ord = new Int32Array(R.length); for (i = 0; i < R.length; i++) ord[i] = i;
    ord.sort(function (x, y) { return Dd[x] - Dd[y]; });
    var r2 = new Int32Array(R.length), d2 = new Int32Array(R.length), h2 = new Float64Array(R.length);
    for (i = 0; i < ord.length; i++) { r2[i] = R[ord[i]]; d2[i] = Dd[ord[i]]; h2[i] = H[ord[i]]; }
    m.__sge = { r: r2, d: d2, h: h2, len: r2.length };
    return m.__sge;
  }
  function lb(arr, len, v) { var lo = 0, hi = len; while (lo < hi) { var mid = (lo + hi) >> 1; if (arr[mid] < v) lo = mid + 1; else hi = mid; } return lo; }
  function acc() { return { pt: 0, pl: 0, ut: 0, u: 0, x: 0, ppr: 0, inv: 0, gen: 0, res: 0, nPT: 0, nPL: 0, nUT: 0, nU: 0, nX: 0, n: 0 }; }
  function add(A, cat, f, h) {
    if (cat === C.PT) A.pt += h; else if (cat === C.PL) A.pl += h; else if (cat === C.UT) A.ut += h; else if (cat === C.U) A.u += h; else A.x += h;
    if (f === 1) A.ppr += h; else if (f === 2) A.inv += h; else if (f === 3) A.gen += h; else if (f === 4) A.res += h;
    if (f) { if (cat === C.PT) A.nPT += h; else if (cat === C.PL) A.nPL += h; else if (cat === C.UT) A.nUT += h; else if (cat === C.U) A.nU += h; else A.nX += h; }
  }
  /** Досчитать баланс: календарный фонд tcal, часы категорий → времена и коэффициенты + проверки. */
  function finish(A, tcal) {
    var B = {
      calendarHours: tcal,
      plannedTechnicalHours: A.pt, plannedTechnologicalHours: A.pl,
      unplannedTechnicalHours: A.ut, unplannedOtherHours: A.u, unclassifiedHours: A.x,
      unplannedHours: A.ut + A.u + A.x,
      pprHours: A.ppr, investmentProjectHours: A.inv, generalShutdownHours: A.gen, reserveHours: A.res
    };
    B.downHours = B.plannedTechnicalHours + B.plannedTechnologicalHours + B.unplannedHours;
    B.workHours = tcal - B.downHours;
    B.nominalHours = tcal - B.pprHours - B.investmentProjectHours - B.generalShutdownHours - B.reserveHours;
    B.unserviceableHours = B.plannedTechnicalHours + B.unplannedTechnicalHours;
    B.serviceableHours = tcal - B.unserviceableHours;
    /* потери КГ = Тном − Траб по категориям: часы категории, кроме часов, исключённых из Тном (ППР, инвест, общая остановка, резерв) */
    B.lossKG = { pt: A.pt - A.nPT, pl: A.pl - A.nPL, ut: A.ut - A.nUT, u: A.u - A.nU, x: A.x - A.nX };
    B.KG = B.nominalHours > 0 ? B.workHours / B.nominalHours * 100 : null;
    B.KTG = tcal > 0 ? B.serviceableHours / tcal * 100 : null;
    B.KIO = tcal > 0 ? B.workHours / tcal * 100 : null;
    B.KIP = null; B.kipNote = 'не применяется';   // выход на линию для технологического оборудования ЦД / ОФ не определён
    B.warn = [];
    if (tcal > 0 && B.nominalHours <= 0) B.warn.push('Номинальное время ≤ 0, проверить классификацию простоев');
    if (B.workHours < -1e-6) B.warn.push('Траб < 0: простои больше календарного фонда — проверить пересечения и состав парка');
    ['KG', 'KTG', 'KIO'].forEach(function (k) { if (B[k] != null && (B[k] < -1e-6 || B[k] > 100 + 1e-6)) B.warn.push(k + ' вне диапазона 0–100 %'); });
    if (B.nominalHours > tcal + 1e-6 || B.serviceableHours > tcal + 1e-6 || B.workHours > tcal + 1e-6) B.warn.push('нарушено тождество: время больше Ткал');
    /* совместимость с прежними полями потребителей */
    B.kfv = tcal; B.ktg = B.KTG; B.kio = B.KIO; B.kg = B.KG; B.nom = B.nominalHours; B.workSG = B.workHours;
    B.tehpl = A.pt; B.tehnp = A.ut; B.teh = A.pt + A.ut; B.res = A.res; B.ppr = A.ppr;
    return B;
  }
  /** Баланс за период [from, to] (сутки шкалы модели m) по набору агрегатов units.
   *  opts.group: 'unit' | 'month' | 'day' — дополнительно вернуть разбивку; opts.offs — сдвиг суток шкалы M → шкала m. */
  function balance(m, units, from, to, opts) {
    opts = opts || {};
    var K = cls(m), E = eff(m), set = {}, N = units.length, D = Math.max(0, to - from + 1), i;
    units.forEach(function (a) { set[a] = 1; });
    var tot = acc(), grp = opts.group ? new Map() : null;
    var a0 = lb(E.d, E.len, from), b0 = lb(E.d, E.len, to + 1);
    for (i = a0; i < b0; i++) {
      var r = E.r[i]; if (!set[m.ag[r]]) continue;
      var c = K.cat[r], f = K.fl[r], h = E.h[i];
      add(tot, c, f, h);
      if (grp) {
        var key = opts.group === 'unit' ? m.ag[r] : opts.group === 'day' ? E.d[i] : m.mo ? monthOfDay(m, E.d[i]) : 0;
        var g = grp.get(key); if (!g) { g = acc(); grp.set(key, g); } add(g, c, f, h);
      }
    }
    var out = finish(tot, 24 * D * N);
    out.units = N; out.days = D; out.from = from; out.to = to;
    if (grp) {
      out.groups = new Map();
      if (opts.group === 'unit') units.forEach(function (a) { var g = grp.get(a) || acc(), b = finish(g, 24 * D); b.a = a; out.groups.set(a, b); });
      else if (opts.group === 'day') for (var d = from; d <= to; d++) { var b1 = finish(grp.get(d) || acc(), 24 * N); b1.d = d; out.groups.set(d, b1); }
      else monthsIn(m, from, to).forEach(function (x) { var b2 = finish(grp.get(x.j) || acc(), 24 * x.days * N); b2.j = x.j; b2.days = x.days; out.groups.set(x.j, b2); });
    }
    return out;
  }
  /* месяц модели по календарным суткам (ключ y*12+mm, как m.moKeys) */
  function monthOfDay(m, d) {
    if (!m.__sgMo) { m.__sgMo = {}; (m.moKeys || []).forEach(function (k, j) { m.__sgMo[k] = j; }); }
    var dt = new Date(m.d0.getTime() + d * 86400000), k = dt.getUTCFullYear() * 12 + dt.getUTCMonth(), j = m.__sgMo[k];
    return j == null ? -1 - k : j;
  }
  function monthsIn(m, from, to) {
    var out = [], seen = {};
    for (var d = from; d <= to; d++) { var j = monthOfDay(m, d); if (!seen[j]) { seen[j] = { j: j, days: 0 }; out.push(seen[j]); } seen[j].days++; }
    return out;
  }
  /** Итерация эффективных часов (запись, часы) за период по агрегатам — для разрезов (зоны, причины) в тех же часах, что и ядро. */
  function each(m, units, from, to, fn) {
    var K = cls(m), E = eff(m), set = null, i;
    if (units) { set = {}; units.forEach(function (a) { set[a] = 1; }); }
    var a0 = lb(E.d, E.len, from), b0 = lb(E.d, E.len, to + 1);
    for (i = a0; i < b0; i++) { var r = E.r[i]; if (set && !set[m.ag[r]]) continue; fn(r, E.h[i], K.cat[r], K.fl[r], E.d[i]); }
  }
  /** КГ и КТГ по виду простоя / зоне ответственности (п. 21–22): длительность hours относительно Тном / Ткал. */
  function kgOf(B, hours) { return B.nominalHours > 0 ? (B.nominalHours - hours) / B.nominalHours * 100 : null; }
  function ktgOf(B, hours) { return B.calendarHours > 0 ? (B.calendarHours - hours) / B.calendarHours * 100 : null; }
  /** КИП: Тлин = Тисп − Трезерв − Тотс.бригады − Твзр (взрывные работы — только АТЦ). Для ЦД / ОФ не применяется. */
  function kip(B, opts) {
    opts = opts || {};
    if (!opts.applicable) return { KIP: null, note: 'не применяется' };
    var line = B.serviceableHours - B.reserveHours - (opts.noCrewHours || 0) - (opts.atc ? (opts.blastingHours || 0) : 0);
    return { noCrewHours: opts.noCrewHours || 0, blastingHours: opts.atc ? (opts.blastingHours || 0) : 0, lineHours: line, KIP: B.serviceableHours > 0 ? line / B.serviceableHours * 100 : null };
  }
  /** Чистая формула (для контрольных расчётов): часы категорий → коэффициенты. */
  function fromHours(h) {
    var A = acc();
    A.pt = h.pt || 0; A.pl = h.pl || 0; A.ut = h.ut || 0; A.u = h.u || 0; A.x = 0;
    A.ppr = h.ppr || 0; A.inv = h.inv || 0; A.gen = h.gen || 0; A.res = h.res || 0;
    A.nPT = A.ppr; A.nPL = 0; A.nUT = 0; A.nU = 0;
    return finish(A, h.tcal);
  }
  function reset(m) { if (m) { delete m.__sgc; delete m.__sge; delete m.__sgMo; } }
  return { C: C, C_NAME: C_NAME, TIP_MAP: TIP_MAP, cls: cls, eff: eff, balance: balance, each: each, kgOf: kgOf, ktgOf: ktgOf, kip: kip, fromHours: fromHours, reset: reset,
    isPPRText: isPPRText, isReserveText: isReserveText, isInvestText: isInvestText, isGeneralText: isGeneralText };
})();
export function sgBalance(m, units, from, to){ return SG.balance(m, units, from, to, {}); }
