const document={getElementById:()=>null,addEventListener:()=>{},createElement:()=>({style:{},appendChild(){},setAttribute(){},classList:{add(){},remove(){}},dataset:{}}),querySelector:()=>null,querySelectorAll:()=>[]};
const window={};
const localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
let MODELS=null,OFM=null,LV=null,KKD=null;
let CHAIN;
const CH={params:{},res:null,der:null,key:null};
var ALPH = (function(){var s='';for(var c=40;c<127;c++)if(c!==92&&c!==60)s+=String.fromCharCode(c);return s.slice(0,84);})();

var RDX = 42, CODE = new Int16Array(128);
(function () { for (var i = 0; i < 128; i++) CODE[i] = -1;
  for (var j = 0; j < ALPH.length; j++) CODE[ALPH.charCodeAt(j)] = j; })();

function decodeCol(str, n) {
  var out = new Int32Array(n), i = 0, k = 0, len = str.length;
  while (i < len && k < n) {
    var v = 0, mul = 1;
    for (;;) {
      var d = CODE[str.charCodeAt(i++)];
      if (d < RDX) { v += d * mul; break; }
      v += (d - RDX) * mul; mul *= RDX;
    }
    out[k++] = v;
  }
  return out;
}

/* --------------------------- модель данных -------------------------------- */
var M = null;   // текущая модель
var TT = document.getElementById('tt');

var TYPE_GROUP = {
  'Технические плановые': 'teh', 'Технические неплановые': 'teh',
  'Технологические плановые': 'tehnol', 'Технологические неплановые': 'tehnol',
  'Внутренние подразделения': 'org', 'Внешние организации': 'org',
  'Отсутствие загрузки оборудования': 'org'   // v3.19 · тип известен, отнесение прежнее (организационные)
};
var GROUP_NAME = { teh: 'Технические', tehnol: 'Технологические', org: 'Организационные' };
var PLANNED_TYPES = { 'Технические плановые': 1, 'Технологические плановые': 1 };
/* Резерв (отсутствие загрузки оборудования) для знаменателя КГ. В выгрузке
   СПЭП нет типа простоя «Отсутствие загрузки», поэтому резерв распознаётся по
   полю «Причина». Режим 'wide' дополнительно относит к резерву плановое снятие
   нагрузки с участка. */
var RESERVE_CAUSES = {
  strict: ['Резерв (излишние мощности)'],
  wide: ['Резерв (излишние мощности)', 'Плановая остановка оборудования (снятие нагрузки с участка)']
};
var TEH_PLAN_TYPE = 'Технические плановые', TEH_UNPL_TYPE = 'Технические неплановые';
var KG_GOOD = 90, KG_WARN = 80;      // пороги подсветки КГ, %
function kgCls(v) { return v == null ? '' : v >= KG_GOOD ? 'good' : v >= KG_WARN ? 'warn' : 'crit'; }
/** v3.24 · выполнение норматива (методика СГОК, п. 41): факт ≥ норматива — выполнен (good), иначе не выполнен (crit); без норматива — fb. */
function normCls(v, t, fb) { if (v == null || !isFinite(v)) return ''; if (t != null && isFinite(t)) return v >= t ? 'good' : 'crit'; return fb ? fb(v) : ''; }
function kgColor(v) { return v == null ? 'var(--neutral)' : v >= KG_GOOD ? 'var(--good)' : v >= KG_WARN ? 'var(--warn)' : 'var(--crit)'; }
var TYPE_COLOR = {
  'Технические плановые': 'var(--t-tehpl)', 'Технические неплановые': 'var(--t-tehnp)',
  'Технологические плановые': 'var(--t-tehnpl)', 'Технологические неплановые': 'var(--t-tehnnp)',
  'Внутренние подразделения': 'var(--t-vnutr)', 'Внешние организации': 'var(--t-vnesh)'
};
var PAL = ['var(--s1)','var(--s2)','var(--s3)','var(--s5)','var(--s7)','var(--s6)',
           'var(--s4)','var(--s8)','var(--neutral)','var(--seq300)','var(--seq600)','var(--serious)'];

function unzg(u) { return (u % 2) ? -((u + 1) / 2) : u / 2; }
function buildModel(p) {
  var n = p.n, D = p.dict, C = p.cols, v2 = (p.v || 1) >= 2 || !!C.ts, q, i;
  var m = { n: n, D: D };
  m.ag = decodeCol(C.ag, n); m.zo = decodeCol(C.zo, n); m.ma = decodeCol(C.ma, n);
  m.me = decodeCol(C.me, n); m.eq = decodeCol(C.eq, n); m.vd = decodeCol(C.vd, n);
  m.tp = decodeCol(C.tp, n); m.pr = decodeCol(C.pr, n); m.dp = decodeCol(C.dp, n);
  m.sp = decodeCol(C.sp, n); m.sv = decodeCol(C.sv, n); m.sh = decodeCol(C.sh, n);
  m.br = decodeCol(C.br, n); m.ow = decodeCol(C.ow, n);
  if (C.gp) m.gp = decodeCol(C.gp, n);
  if (C.pid) {                                   // ID простоя: zigzag-дельта
    var pz = decodeCol(C.pid, n); m.pid = new Array(n);
    for (q = 0, i = 0; q < n; q++) { i += unzg(pz[q]); m.pid[q] = i ? String(i) : null; }
  }
  if (C.pp) {                                    // ID родительского простоя: zigzag-дельта
    var ppz = decodeCol(C.pp, n); m.pp = new Array(n);
    for (q = 0, i = 0; q < n; q++) { i += unzg(ppz[q]); m.pp[q] = i ? String(i) : null; }
  }
  if (D.GIDN != null && !D.GID) {                // словарь ид. групп: zigzag-дельта
    var gz = decodeCol(D.GIDN, D.GIDNL), gl = new Array(D.GIDNL), ga = 0;
    for (q = 0; q < D.GIDNL; q++) { ga += unzg(gz[q]); gl[q] = String(ga); }
    D.GID = gl;
  }
  var mn = decodeCol(C.mn, n);
  m.h = new Float64Array(n);
  for (i = 0; i < n; i++) m.h[i] = mn[i] / 100 / 60;
  // дни: дельта-кодирование (v2 — zigzag, записи упорядочены по времени начала)
  var dd = decodeCol(C.d, n), day = new Int32Array(n), acc = 0;
  for (i = 0; i < n; i++) { acc += v2 ? unzg(dd[i]) : dd[i]; day[i] = acc; }
  m.day = day;
  m.d0 = new Date(p.d0 + 'T00:00:00Z');
  if (C.ts) {                                    // время начала (с от d0, дельта) и окончания (= начало + длительность)
    var td = decodeCol(C.ts, n), t = +p.t0 || 0; m.ts = new Float64Array(n); m.te = new Float64Array(n);   // v3.27 · t0 — начало отсчёта до d0
    for (i = 0; i < n; i++) { t += td[i]; m.ts[i] = t; m.te[i] = t + mn[i] / 100 * 60; }
  }
  if (C.nag) {                                   // разобранное «Примечание к детальной причине»
    m.nag = decodeCol(C.nag, n); m.npr = decodeCol(C.npr, n); m.nzo = decodeCol(C.nzo, n);
    var a1 = decodeCol(C.nts, n), a2 = decodeCol(C.nte, n); m.nts = new Float64Array(n); m.nte = new Float64Array(n);
    for (i = 0; i < n; i++) { m.nts[i] = a1[i] ? m.ts[i] + unzg(a1[i] - 1) : -1; m.nte[i] = a2[i] ? m.ts[i] + unzg(a2[i] - 1) : -1; }
  }
  if (C.nt) m.nt = decodeCol(C.nt, n);
  if (C.ndp) m.ndp = decodeCol(C.ndp, n);
  if (!D.NOTE) D.NOTE = [];
  if (!D.NAG) { D.NAG = []; D.NPR = []; D.NZO = []; }
  finishModel(m);
  return m;
}

function finishModel(m) {
  var n = m.n, D = m.D, i;
  // группа агрегата на запись
  m.gr = new Int32Array(n);
  for (i = 0; i < n; i++) m.gr[i] = D.AG2GR[m.ag[i]];
  // месяц (индекс) на запись
  var months = [], mkey = {}, mo = new Int32Array(n);
  for (i = 0; i < n; i++) {
    var dt = new Date(m.d0.getTime() + m.day[i] * 86400000);
    var k = dt.getUTCFullYear() * 12 + dt.getUTCMonth();
    if (!(k in mkey)) { mkey[k] = 1; }
    mo[i] = k;
  }
  var keys = Object.keys(mkey).map(Number).sort(function (a, b) { return a - b; });
  var kidx = {}; keys.forEach(function (k, j) { kidx[k] = j; });
  m.moKeys = keys; m.moLabels = keys.map(monthLabel);
  for (i = 0; i < n; i++) mo[i] = kidx[mo[i]];
  m.mo = mo; m.nMo = keys.length;
  // производные признаки
  m.grpOf = new Int8Array(D.TIP.length + 1);      // 0 неизв, 1 teh, 2 tehnol, 3 org
  m.planOf = new Uint8Array(D.TIP.length + 1);
  m.unknownTypes = [];
  for (i = 1; i <= D.TIP.length; i++) {
    var t = D.TIP[i - 1], g = TYPE_GROUP[t];
    if (!g) { m.unknownTypes.push(t); g = 'org'; }
    m.grpOf[i] = g === 'teh' ? 1 : (g === 'tehnol' ? 2 : 3);
    m.planOf[i] = PLANNED_TYPES[t] ? 1 : 0;
  }
  m.tehplCode = D.TIP.indexOf(TEH_PLAN_TYPE) + 1;     // 0 — типа нет в выгрузке
  m.tehnpCode = D.TIP.indexOf(TEH_UNPL_TYPE) + 1;
  // резерв по причине: флаг на код причины, для обоих режимов
  m.resOf = {};
  Object.keys(RESERVE_CAUSES).forEach(function (md) {
    var arr = new Uint8Array(D.PRI.length + 1);
    RESERVE_CAUSES[md].forEach(function (nm) { var j = D.PRI.indexOf(nm); if (j >= 0) arr[j + 1] = 1; });
    m.resOf[md] = arr;
  });
  // «узел»: механизм → иначе машина → иначе 0
  m.node = new Int32Array(n);
  for (i = 0; i < n; i++) m.node[i] = m.me[i] ? m.me[i] : 0;
  m.dayMin = 0; m.dayMax = 0;
  for (i = 0; i < n; i++) { if (m.day[i] > m.dayMax) m.dayMax = m.day[i]; }
}

function monthLabel(k) {
  var MN = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
  return MN[k % 12] + ' ' + String(Math.floor(k / 12)).slice(2);
}
function shortName(s, k) { s = String(s || ''); k = k || 44; return s.length > k ? s.slice(0, k - 1) + '…' : s; }
function cleanAgg(s) {
  var t = String(s || '');
  t = t.replace(/\s*\([^)]*(?:СГОК|ОФ\.|УД)\s*[^)]*\)/g, '');      // служебные коды площадки
  t = t.replace(/\s*\(([^)]+)\)\s*$/, ' · $1');                    // «Конвейер X(Тракт …)» → «Конвейер X · Тракт …»
  t = t.replace(/\s+/g, ' ').replace(/\s*·\s*$/, '').trim();
  return t || String(s || '');
}
function cleanDpr(s) {
  var t = String(s || '').replace(/^Неисправность базовых узлов дробилки из-за выхода из строя\s*/i, '');
  t = t.replace(/^"?[-—]"?\s+по причине\s+/i, '');
  t = t.trim();
  return t || String(s || '');
}

CHAIN = (function () {
'use strict';

/* ------------------------------ технологическая схема ---------------------- */
var STAGES = [
  { id: 'RU',   name: 'Рудоуправление',            short: 'РУ',        ext: true,  ord: 0 },
  { id: 'ZHDT', name: 'ЦЖДТ',                       short: 'ЦЖДТ',      ext: true,  ord: 1 },
  { id: 'KKD',  name: 'Крупное дробление (ККД)',    short: 'ККД',       ord: 2, units: ['КД1', 'КД2'], outside: true },
  { id: 'TP1',  name: 'Тракт приёма руды №1',       short: 'Тракт приёма №1', ord: 3, units: ['КЛ-1', '1ПС-1', 'СМ-3.1', 'СМ-3.2'], seq: true, outside: true },
  { id: 'TP2',  name: 'Тракт приёма руды №2',       short: 'Тракт приёма №2', ord: 3, units: ['КЛ-2', '1ПС-2', 'СМ-4.1', 'СМ-4.2'], seq: true, outside: true },
  { id: 'SD',   name: 'Среднее дробление',          short: 'СД',        ord: 4, units: ['Л1', 'Л2', 'Л3', 'Л3а', 'Л4', 'Л4а'] },
  { id: 'MD',   name: 'Мелкое дробление',           short: 'МД',        ord: 5, units: ['Л5', 'Л5а', 'Л6', 'Л6а', 'Л7', 'Л8', 'Л9', 'Л10', 'Л11', 'Л12'] },
  { id: 'SM',   name: 'СМ-19, СМ-20 и новый корпус', short: 'СМ-19/20', ord: 6, units: ['СМ-19', 'СМ-20', 'СМ-19А', 'СМ-19Б', 'СМ-20А', 'СМ-20Б'] },
  { id: 'TV1',  name: 'Тракт возврата руды №1',     short: 'Тракт возврата №1', ord: 6, units: ['2ПУ-1', '3ПС-1', 'СМ-1', 'СМ-5'], seq: true },
  { id: 'TV2',  name: 'Тракт возврата руды №2',     short: 'Тракт возврата №2', ord: 6, units: ['2ПУ-2', '3ПС-2', 'СМ-2', 'СМ-6'], seq: true },
  { id: 'TS1',  name: 'Тракт подачи руды №1',       short: 'Тракт подачи №1', ord: 7, units: ['2ПС-1', 'ОБ-1'], seq: true },
  { id: 'TS2',  name: 'Тракт подачи руды №2',       short: 'Тракт подачи №2', ord: 7, units: ['2ПС-2', 'ОБ-2'], seq: true },
  { id: 'BUNK', name: 'Бункеры ОФ',                 short: 'Бункеры',   ord: 8, buffer: true },
  { id: 'MILL', name: 'Мельницы 1-й стадии и ВПВД (ОФ)', short: 'Мельницы 1СТ / ВПВД', ord: 9,
    units: ['ВПВД 11', 'М11', 'ВПВД 12', 'М12', 'ВПВД 21', 'М21', 'ВПВД 22', 'М22', 'ВПВД 31', 'М31', 'ВПВД 32', 'М32', 'ВПВД 41', 'М41', 'ВПВД 42', 'М42'] },
  { id: 'OF2',  name: 'Мельницы 2–3 стадии (ОФ)',   short: 'Мельницы 2–3 ст.', ord: 10 },
  { id: 'OF',   name: 'Обогатительная фабрика (прочее)', short: 'ОФ', ord: 10, ext: true },
  { id: 'CAM',  name: 'ЦАМ',                        short: 'ЦАМ',       ext: true,  ord: 11 },
  { id: 'OTH',  name: 'Другой смежный цех',         short: 'Смежный цех', ext: true, ord: 11 }
];
var STAGE = {}; STAGES.forEach(function (s, i) { s.idx = i; STAGE[s.id] = s; });
var UNIT_STAGE = {};
STAGES.forEach(function (s) { (s.units || []).forEach(function (u) { UNIT_STAGE[u] = s.id; }); });
/* Кто на кого может влиять: влияющая стадия → список стадий-«жертв» с типом влияния.
   'feed' — отсутствие подачи (влияние вниз по потоку), 'take' — невозможность отвести
   продукт (влияние вверх по потоку), 'both' — общий узел. */
var INFLUENCE = {
  RU:   { ZHDT: 'feed', KKD: 'feed', TP1: 'feed', TP2: 'feed', SD: 'feed', MD: 'feed', MILL: 'feed' },
  ZHDT: { KKD: 'feed', TP1: 'feed', TP2: 'feed', SD: 'feed', MD: 'feed', MILL: 'feed' },
  KKD:  { TP1: 'feed', TP2: 'feed', SD: 'feed', MD: 'feed', MILL: 'feed' },
  TP1:  { SD: 'feed', MD: 'feed', KKD: 'take' },
  TP2:  { SD: 'feed', MD: 'feed', KKD: 'take' },
  SD:   { MD: 'feed', TP1: 'take', TP2: 'take', KKD: 'take' },
  MD:   { SD: 'take', SM: 'feed', TV1: 'feed', TV2: 'feed', TS1: 'feed', TS2: 'feed', MILL: 'feed' },
  SM:   { SD: 'both', MD: 'both', TV1: 'both', TV2: 'both', TS1: 'feed', TS2: 'feed' },
  TV1:  { MD: 'take', SD: 'take', SM: 'take' },
  TV2:  { MD: 'take', SD: 'take', SM: 'take' },
  TS1:  { MD: 'take', SD: 'take', SM: 'take', BUNK: 'feed', MILL: 'feed' },
  TS2:  { MD: 'take', SD: 'take', SM: 'take', BUNK: 'feed', MILL: 'feed' },
  BUNK: { TS1: 'take', TS2: 'take', MD: 'take', SD: 'take', MILL: 'feed' },
  MILL: { BUNK: 'take', TS1: 'take', TS2: 'take', MD: 'take', SD: 'take', OF2: 'feed' },
  OF:   { MILL: 'both', BUNK: 'take', MD: 'take', SD: 'take' }
};
/* Прямое соседство стадий (для оценки «вероятного» родителя): чем ближе, тем выше балл. */
var ADJACENT = {
  SD: { KKD: 3, TP1: 3, TP2: 3, MD: 2, SM: 2, ZHDT: 1, RU: 1, TV1: 1, TV2: 1, TS1: 1, TS2: 1, BUNK: 1 },
  MD: { SD: 3, SM: 3, TV1: 3, TV2: 3, TS1: 2, TS2: 2, BUNK: 2, KKD: 1, TP1: 1, TP2: 1, MILL: 1 },
  SM: { MD: 3, SD: 2, TV1: 2, TV2: 2, TS1: 2, TS2: 2, BUNK: 1 },
  TV1: { MD: 3, SM: 2, TV1: 3 }, TV2: { MD: 3, SM: 2, TV2: 3 },
  TS1: { BUNK: 3, MILL: 2, MD: 2, SM: 2, TS1: 3 }, TS2: { BUNK: 3, MILL: 2, MD: 2, SM: 2, TS2: 3 },
  KKD: { ZHDT: 3, RU: 2, TP1: 2, TP2: 2, KKD: 2 }, TP1: { KKD: 3, SD: 2, TP1: 3 }, TP2: { KKD: 3, SD: 2, TP2: 3 },
  MILL: { BUNK: 3, TS1: 3, TS2: 3, MD: 2, MILL: 1, OF: 1 }, OF2: { MILL: 3 }, OF: { MILL: 2 }
};

/* ------------------------------ виды простоя (по причине) ----------------- */
var K = { OWN: 0, ADJ: 1, ADJP: 2, BUNK: 3, MDCAP: 4, SDCAP: 5, NOORE: 6, RES: 7, NOEV: 8, EXTZ: 9, KKDCAP: 10, TVCAP: 11, OFALL: 12 };
var K_NAME = ['Собственный простой', 'Неплановая остановка смежного оборудования', 'Плановая остановка смежного оборудования',
  'Полные бункеры ОБ', 'Переполнение бункеров МД / недостаточный фронт МД', 'Недостаточный фронт СД', 'Отсутствие руды',
  'Резерв / снятие нагрузки', 'Воздействие без события-источника', 'Смежная зона ответственности', 'Недостаточный фронт ККД',
  'Ограничение трактов возврата', 'Общая остановка фабрики'];
function lower(s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); }
function kindOfCause(c) {
  var t = lower(c);
  if (/остановка смежного оборудования|перепростой в ремонте из-за смежного/.test(t)) return /^плановая/.test(t) ? K.ADJP : K.ADJ;
  if (/полные бункера об|заполненные оси/.test(t)) return K.BUNK;
  if (/переполнение бункеров мд|недостаточный фронт мд/.test(t)) return K.MDCAP;
  if (/недостаточный фронт сд/.test(t)) return K.SDCAP;
  if (/недостаточный фронт ккд/.test(t)) return K.KKDCAP;
  if (/ограничение по тех\.?состояни\w* конвейерных трактов возврата/.test(t)) return K.TVCAP;
  if (/отсутствие руды|перебои по руде|гибкого графика/.test(t)) return K.NOORE;
  if (/^резерв|снятие нагрузки с участка/.test(t)) return K.RES;
  if (/металлосигнализатор|прохождение металла|попадание металла|попадание постороннего предмета/.test(t)) return K.NOEV;
  if (/общая остановка фабрики/.test(t)) return K.OFALL;
  return K.OWN;
}
/* Внешняя стадия по зоне ответственности / тексту причины. */
function extStageOf(zone, cause) {
  var z = ' ' + lower(zone).replace(/[()]/g, ' ') + ' ', c = ' ' + lower(cause).replace(/[()]/g, ' ') + ' ';
  if (/ждт/.test(z) || /вертуш|думпкар|локомотив|ждт/.test(c)) return 'ZHDT';
  if (/ смежники (ру|ур) |рудоуправл/.test(z) || /рудоуправл|экскават|погрузк/.test(c)) return 'RU';
  if (/ксмд|дроблен/.test(z)) return 'CD';
  if (/ смежники цо |обогат| оф /.test(z) || /бункера об | оси об |обогатительн| оф /.test(c)) return 'OF';
  if (/цам/.test(z) || / цам /.test(c)) return 'CAM';
  if (/^ смежники/.test(z)) return 'OTH';
  return null;
}
function isSmZone(zone) { return /^смежники/i.test(String(zone || '').trim()); }
function plannedNote(text) { return /ппр|плановая|т\.?о\.?\b|техническое обслуживание|ремонт/i.test(text || ''); }

/* ------------------------------ канонизация агрегатов --------------------- */
/** unitOf(name) → { u: 'Л3а' | 'КД2' | '1ПС-2' | 'СМ-19А' | 'М22' | 'ВПВД 22' | 'ТА' | null, st: stageId } */
function unitOf(name) {
  var t = lower(name).replace(/\s+/g, ' ').trim(), m;
  if ((m = /линия\s*крупного\s*дробления\s*№?\s*(\d)/.exec(t)) || (m = /линия\s*дробления\s*кд[\s\-№]*(\d)/.exec(t)) || (m = /^ккд[\s\-№]*(\d)/.exec(t)))
    return { u: 'КД' + m[1], st: 'KKD' };
  if ((m = /питател\S*\s*(?:п\s*)?№?\s*([12])\s*-\s*(1[01])\b/.exec(t))) return { u: 'П' + m[1] + '-' + m[2], st: 'KKD' };   // v3.22 · питатели ККД
  if ((m = /линия\s*дробления\s*№?\s*(\d+)\s*(а)?/.exec(t))) {
    var u = 'Л' + m[1] + (m[2] ? 'а' : '');
    return { u: u, st: UNIT_STAGE[u] || (+m[1] <= 4 ? 'SD' : 'MD') };
  }
  if ((m = /(?:^|\s|конвейер\s*)(кл|1пс|2пу|3пс|2пс|об)\s*-?\s*(\d+)/.exec(t))) {
    var u2 = m[1].toUpperCase() + '-' + m[2];
    return { u: u2, st: UNIT_STAGE[u2] || 'OF' };
  }
  if ((m = /(?:^|\s|конвейер\s*)см\s*-?\s*(\d+)(?:[.,](\d))?\s*(а|б)?/.exec(t))) {
    var u3 = 'СМ-' + m[1] + (m[2] ? '.' + m[2] : '') + (m[3] ? m[3].toUpperCase() : '');
    return { u: u3, st: UNIT_STAGE[u3] || 'SM' };
  }
  if ((m = /мельниц\w*[^\d]*?(\d{2})\b/.exec(t)) || (m = /^м\s*-?\s*(\d{2})$/.exec(t))) {
    var nn = m[1], st = (nn[1] === '1' || nn[1] === '2') ? 'MILL' : 'OF2';
    return { u: 'М' + nn, st: st };
  }
  if ((m = /в[пд]вд\s*№?\s*(\d{2})/.exec(t))) return { u: 'ВПВД ' + m[1], st: 'MILL' };
  if (/тяговый агрегат|локомотив|тепловоз|электровоз|думпкар/.test(t)) return { u: 'ТА', st: 'ZHDT' };
  if (/экскават|экг/.test(t)) return { u: 'ЭКГ', st: 'RU' };
  return { u: null, st: null };
}
function unitLabel(u) {
  if (!u) return '';
  if (/^Л\d/.test(u)) return 'Линия ' + u.slice(1);
  if (/^КД\d/.test(u)) return 'ККД-' + u.slice(2);
  if (/^М\d\d$/.test(u)) return 'Мельница ' + u.slice(1);
  if (u === 'ТА') return 'Тяговый агрегат';
  return u;
}

/* v3.22 · узел целевой схемы ЦД v1.2: линия, нитка тракта, СМ-19, СМ-20, новый корпус, ККД, питатель, катучий конвейер. */
function schemeNode(u) {
  if (!u) return null;
  if (/^Л\d/.test(u)) return 'L:' + u;
  if (u === 'СМ-19') return 'SM19';
  if (u === 'СМ-20') return 'SM20';
  if (/^СМ-(19|20)[АБ]$/.test(u)) return 'NK';
  if (u === '2ПУ-1' || u === '3ПС-1' || u === 'СМ-1' || u === 'СМ-5') return 'TV1';
  if (u === '2ПУ-2' || u === '3ПС-2' || u === 'СМ-2' || u === 'СМ-6') return 'TV2';
  if (u === '2ПС-1' || u === 'ОБ-1') return 'TS1';
  if (u === '2ПС-2' || u === 'ОБ-2') return 'TS2';
  if (u === 'КЛ-1' || u === '1ПС-1') return 'TP1';
  if (u === 'КЛ-2' || u === '1ПС-2') return 'TP2';
  if (/^СМ-[34]\.[12]$/.test(u)) return 'C' + u.slice(3);
  if (/^КД[12]$/.test(u)) return 'KKD' + u.slice(2);
  if (/^П[12]-1[01]$/.test(u)) return 'F' + u.slice(1);
  return null;
}
/* ------------------------------ свободное примечание ---------------------- */
/** Разбор свободного «Примечания»: оборудование-источник и/или причина. */
var FREE_UNIT_RX = [
  [/ккд\s*-?\s*([12])\b/g, function (m) { return 'КД' + m[1]; }],
  [/\bкд\s*-?\s*([12])\b/g, function (m) { return 'КД' + m[1]; }],
  [/\b(кл|1пс|2пу|3пс|2пс|об)\s*-?\s*([12])\s*[,\/]\s*([12])\b/g, function (m) { return m[1].toUpperCase() + '-' + m[2] + '|' + m[1].toUpperCase() + '-' + m[3]; }],
  [/\b(кл|1пс|2пу|3пс|2пс|об)\s*-?\s*([12])\b/g, function (m) { return m[1].toUpperCase() + '-' + m[2]; }],
  [/\bсм\s*-?\s*(19|20)\s*(а|б)\b/g, function (m) { return 'СМ-' + m[1] + m[2].toUpperCase(); }],
  [/\bсм\s*-?\s*([3-4])[.,]([12])\b/g, function (m) { return 'СМ-' + m[1] + '.' + m[2]; }],
  [/\bсм\s*-?\s*(19|20|1|2|5|6)\b/g, function (m) { return 'СМ-' + m[1]; }],
  [/\b(1|2)\s*-?\s*(?:ый|й|ой)?\s*тракт\w*\s*при[её]м/g, function (m) { return '@TP' + m[1]; }],
  [/\b(1|2)\s*-?\s*(?:ый|й|ой)?\s*тракт\w*\s*возврат/g, function (m) { return '@TV' + m[1]; }],
  [/\b(1|2)\s*-?\s*(?:ый|й|ой)?\s*тракт\w*\s*подач/g, function (m) { return '@TS' + m[1]; }],
  [/тракт\w*\s*при[её]ма?\s*(?:руды\s*)?№?\s*([12])\b/g, function (m) { return '@TP' + m[1]; }],
  [/тракт\w*\s*возврат\w*\s*(?:руды\s*)?№?\s*([12])\b/g, function (m) { return '@TV' + m[1]; }],
  [/тракт\w*\s*подач\w*\s*(?:руды\s*)?№?\s*([12])\b/g, function (m) { return '@TS' + m[1]; }],
  [/\bккд\b/g, function () { return '@KKD'; }],
  [/тракт\w*\s*при[её]м/g, function () { return '@TP'; }],
  [/мельниц/g, function () { return '@MILL'; }],
  [/бункер\w*\s*(?:мд|md)|полные\s*бункера\s*мд|переполнен\w*\s*бункер/g, function () { return '@MDCAP'; }],
  [/бункер\w*\s*об\b|бункер/g, function () { return '@BUNK'; }],
  [/линия\s*(?:дробления\s*)?№?\s*(\d+)\s*(а)?\b/g, function (m) { return 'Л' + m[1] + (m[2] ? 'а' : ''); }],
  [/\bл\s*-?\s*(\d{1,2})\s*(а)?\b/g, function (m) { return 'Л' + m[1] + (m[2] ? 'а' : ''); }]
];
var FREE_CAUSE_RX = [
  [/неритмичн|вертуш|б\/р\b|б\/руды|без руды|нет руды|отсутствие руды|мало кварцит|мало руды|точек погрузки|точки погрузки|медленная выгрузка|подача руды|перебои/, 'Отсутствие руды (неритмичная подача)'],
  [/забутовк/, 'Забутовка'], [/сложени/, 'Сложение крупных кусков руды'],
  [/з[\/.]\s?т\b|забивк.*течк|з\.т\./, 'Забивка течки'],
  [/ппр/, 'ППР'], [/\bт\.?о\b|техобслуж|тех\.?\s*обслуж/, 'Техническое обслуживание'],
  [/пересменк/, 'Пересменка'], [/погод|ливень|снег|мороз/, 'Погодные условия'],
  [/калибровк/, 'Калибровка'], [/плитняк/, 'Плитняк'], [/крупная руда|негабарит|крупный кусок/, 'Крупная руда / негабарит'],
  [/отключ|ввод|контактн|напряж|электроснаб/, 'Отключение электроснабжения'],
  [/большая нагрузка|перегруз/, 'Перегрузка конвейера'],
  [/металл/, 'Прохождение металла'], [/ремонт/, 'Ремонт'],
  [/осмотр|сит/, 'Осмотр / замена сит'], [/налипани/, 'Налипание'],
  [/переезд|переехал/, 'Переезд конвейера ОБ'], [/взрыв/, 'Массовый взрыв']
];
function parseFree(text) {
  var t = ' ' + lower(text).replace(/[«»"']/g, ' ') + ' ', units = [], cause = null;
  FREE_UNIT_RX.forEach(function (r) {
    r[0].lastIndex = 0; var m;
    while ((m = r[0].exec(t))) { r[1](m).split('|').forEach(function (u) { if (units.indexOf(u) < 0) units.push(u); }); }
  });
  // «@TP» без номера при наличии «@TP1» — убираем общий
  units = units.filter(function (u) { return !(u === '@TP' && (units.indexOf('@TP1') >= 0 || units.indexOf('@TP2') >= 0)); });
  units = units.filter(function (u) { return !(u === '@KKD' && (units.indexOf('КД1') >= 0 || units.indexOf('КД2') >= 0)); });
  for (var i = 0; i < FREE_CAUSE_RX.length; i++) if (FREE_CAUSE_RX[i][0].test(t)) { cause = FREE_CAUSE_RX[i][1]; break; }
  return { units: units, cause: cause };
}

/* ------------------------------ утилиты ----------------------------------- */
function lowerBound(sorted, key, v) {
  var lo = 0, hi = sorted.length;
  while (lo < hi) { var mid = (lo + hi) >> 1; if (key[sorted[mid]] < v) lo = mid + 1; else hi = mid; }
  return lo;
}
function overlap(a1, a2, b1, b2) { return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1)); }

/* Способы определения родителя. */
var M = { NONE: 0, ID: 1, NOTE: 2, NOTE_VIRT: 3, FREE: 4, SIBL: 5, PROB: 6, BUNK: 7, EXT: 8, MANUAL: 9, CAP: 10, SELF: 11, PLAN: 12, PLANX: 13, SCH: 14 };
var M_NAME = ['—', 'По ID родительского простоя', 'По примечанию (запись найдена)', 'Источник вне выгрузки: по примечанию (ККД, тракты приёма)',
  'Источник вне выгрузки: по свободному примечанию', 'По соседним записям того же эпизода', 'По времени и технологической схеме',
  'Схема v1.2 · через бункер ОФ: простой мельницы', 'Внешняя причина по зоне ответственности', 'Ручная проверка',
  'Схема v1.2 · через бункер СД / МД: простой линий соседнего передела', 'Собственная причина', 'По графику ППР смежного агрегата', 'ППР участка (агрегат-источник не указан)',
  'Схема v1.2 · жёсткая связь (линия, нитка тракта, СМ-19 / СМ-20, резерв)'];
var M_SHORT = ['—', 'по ID', 'по примечанию', 'вне выгрузки', 'свободное прим.', 'соседние записи', 'по схеме', 'буфер ОФ', 'внешняя', 'ручная', 'буфер СД/МД', 'собственный', 'ППР смежного', 'ППР участка', 'схема'];
var M_CONF = [0, 1, 0.99, 0.75, 0.75, 0.8, 0.55, 0.85, 0.9, 0, 0.85, 1, 0.6, 0.45, 0.95];
/* Направление влияния. */
var DIR = { NONE: 0, FEED: 1, TAKE: 2 };
var DIR_NAME = ['—', 'Нет подачи (сверху по потоку)', 'Нет отвода продукта (снизу по потоку)'];

/* ============================================================================
   build(cd, of, lv, opts) → результат
   cd — строковая модель ЦД (ts/te в секундах от cd.d0, поля nag/npr/nzo/nts/nte/nt/pp);
   of — модель ОФ (тот же формат, свой d0) или null; lv — уровни бункеров или null.
   ========================================================================== */
function build(cd, of, lv, opts) {
  opts = opts || {};
  var FULL_KT = opts.fullKt != null ? opts.fullKt : 24;     // «полный» бункер, тыс. т (все 4 секции на 6)
  var LOW_KT = opts.lowKt != null ? opts.lowKt : 12, CRIT_KT = opts.critKt != null ? opts.critKt : 8;
  var LAG = (opts.lagH != null ? opts.lagH : 2) * 3600;     // запас на заполнение/опорожнение бункера
  var n = cd.n, D = cd.D, i, j;
  var cdE = Math.round(cd.d0.getTime() / 1000);
  var ofN = of ? of.n : 0, ofE = of ? Math.round(of.d0.getTime() / 1000) : 0;

  /* ---- единый реестр узлов-событий: [0,n) ЦД, [n,n+ofN) ОФ, далее виртуальные ---- */
  var N0 = n + ofN;
  var virt = [];                       // {u, st, cause, zone, ts, te, src:'note'|'free', rows:[]}
  var vKey = new Map();
  var nodeTs = [], nodeTe = [];         // абсолютные секунды (epoch)
  var nodeUnit = [], nodeStage = [], nodeKind = [], nodeIsCd = [];
  var cdUnit = new Array(D.AGG.length + 1), cdStage = new Array(D.AGG.length + 1);
  for (i = 1; i <= D.AGG.length; i++) { var uo = unitOf(D.AGG[i - 1]); cdUnit[i] = uo.u; cdStage[i] = uo.st || 'MD'; }
  var priKind = new Int8Array(D.PRI.length + 1), priText = D.PRI;
  for (i = 1; i <= D.PRI.length; i++) priKind[i] = kindOfCause(D.PRI[i - 1]);
  var zonExt = new Array(D.ZON.length + 1), zonSm = new Uint8Array(D.ZON.length + 1);
  for (i = 1; i <= D.ZON.length; i++) { zonExt[i] = extStageOf(D.ZON[i - 1], ''); zonSm[i] = isSmZone(D.ZON[i - 1]) ? 1 : 0; }
  var nagUnit = new Array((D.NAG || []).length + 1), nagStage = new Array((D.NAG || []).length + 1);
  for (i = 1; i <= (D.NAG || []).length; i++) { var no = unitOf(D.NAG[i - 1]); nagUnit[i] = no.u; nagStage[i] = no.st; }
  var nprKind = new Int8Array((D.NPR || []).length + 1);
  for (i = 1; i <= (D.NPR || []).length; i++) nprKind[i] = kindOfCause(D.NPR[i - 1]);
  var nzoExt = new Array((D.NZO || []).length + 1);
  for (i = 1; i <= (D.NZO || []).length; i++) nzoExt[i] = extStageOf(D.NZO[i - 1], '');
  var priByName = {};
  for (i = 1; i <= D.PRI.length; i++) priByName[lower(D.PRI[i - 1]).replace(/\s+/g, '')] = i;
  var nprToPri = new Int32Array((D.NPR || []).length + 1);
  for (i = 1; i <= (D.NPR || []).length; i++) nprToPri[i] = priByName[lower(D.NPR[i - 1]).replace(/\s+/g, '')] || 0;

  for (i = 0; i < n; i++) {
    nodeTs[i] = cdE + cd.ts[i]; nodeTe[i] = cdE + cd.te[i];
    nodeUnit[i] = cdUnit[cd.ag[i]]; nodeStage[i] = cdStage[cd.ag[i]]; nodeKind[i] = priKind[cd.pr[i]]; nodeIsCd[i] = 1;
  }
  var ofUnit = [], ofStage = [], ofKind = [], ofZonExt = [], ofZonSm = [];
  if (of) {
    var OD = of.D;
    for (i = 1; i <= OD.AGG.length; i++) { var ou = unitOf(OD.AGG[i - 1]); ofUnit[i] = ou.u; ofStage[i] = ou.st || 'OF'; }
    var ofPriKind = new Int8Array(OD.PRI.length + 1);
    for (i = 1; i <= OD.PRI.length; i++) ofPriKind[i] = kindOfCause(OD.PRI[i - 1]);
    for (i = 1; i <= OD.ZON.length; i++) { ofZonExt[i] = extStageOf(OD.ZON[i - 1], ''); ofZonSm[i] = isSmZone(OD.ZON[i - 1]) ? 1 : 0; }
    for (j = 0; j < ofN; j++) {
      nodeTs[n + j] = ofE + of.ts[j]; nodeTe[n + j] = ofE + of.te[j];
      nodeUnit[n + j] = ofUnit[of.ag[j]]; nodeStage[n + j] = ofStage[of.ag[j]]; nodeKind[n + j] = ofPriKind[of.pr[j]]; nodeIsCd[n + j] = 0;
    }
  }
  function addVirt(u, st, cause, zone, ts, te, src, fromRow) {
    var key = u + '|' + Math.round(ts / 300);                 // одно событие на агрегат и 5-минутное окно начала
    var id = vKey.get(key);
    if (id == null) {
      // ищем существующее виртуальное событие того же агрегата с пересекающимся интервалом
      var lst = vByUnit[u] || [];
      for (var q = 0; q < lst.length; q++) {
        var v0 = virt[lst[q] - N0];
        if (Math.abs(v0.ts - ts) <= 1800 || (v0.ts <= te + 1800 && v0.te >= ts - 1800 && v0.src === src && v0.cause === cause)) { id = lst[q]; break; }
      }
    }
    if (id == null) {
      id = N0 + virt.length;
      virt.push({ u: u, st: st, cause: cause, zone: zone, ts: ts, te: te, src: src, rows: [], kind: kindOfCause(cause) });
      vKey.set(key, id); (vByUnit[u] || (vByUnit[u] = [])).push(id);
      nodeTs[id] = ts; nodeTe[id] = te; nodeUnit[id] = u; nodeStage[id] = st; nodeKind[id] = kindOfCause(cause); nodeIsCd[id] = 0;
    } else {
      var v = virt[id - N0];
      if (ts < v.ts) { v.ts = ts; nodeTs[id] = ts; }
      if (te > v.te) { v.te = te; nodeTe[id] = te; }
    }
    virt[id - N0].rows.push(fromRow);
    return id;
  }
  var vByUnit = {};

  /* ---- индексы ЦД по агрегату (отсортированы по ts) ---- */
  var order = new Array(n); for (i = 0; i < n; i++) order[i] = i;
  order.sort(function (a, b) { return nodeTs[a] - nodeTs[b] || a - b; });
  var byUnit = {};
  for (var q = 0; q < n; q++) { i = order[q]; var ku = nodeUnit[i] || ('#' + cd.ag[i]); (byUnit[ku] || (byUnit[ku] = [])).push(i); }
  var byStage = {}, unitCover = {};
  for (q = 0; q < n; q++) { i = order[q]; (byStage[nodeStage[i]] || (byStage[nodeStage[i]] = [])).push(i); }
  Object.keys(byUnit).forEach(function (u) { var l = byUnit[u]; unitCover[u] = [nodeTs[l[0]], nodeTs[l[l.length - 1]]]; });
  var ofOrder = [], ofByStage = {};
  if (of) {
    for (j = 0; j < ofN; j++) ofOrder.push(n + j);
    ofOrder.sort(function (a, b) { return nodeTs[a] - nodeTs[b]; });
    ofOrder.forEach(function (id) { (ofByStage[nodeStage[id]] || (ofByStage[nodeStage[id]] = [])).push(id); });
  }
  var pidIdx = new Map();
  if (cd.pid) for (i = 0; i < n; i++) if (cd.pid[i]) pidIdx.set(cd.pid[i], i);

  /* ---- результат по строкам ЦД ---- */
  var kind = new Int8Array(n), parent = new Int32Array(n), method = new Int8Array(n), conf = new Float32Array(n),
      dir = new Int8Array(n), via = new Array(n), extSt = new Array(n), score = new Int16Array(n);
  var pathNote = new Array(n), isPlan = new Uint8Array(n);
  for (i = 0; i < n; i++) parent[i] = -1;
  var shiftSec = 0;

  /* --- сдвиг времени примечания относительно записи (авто) --- */
  (function detectShift() {
    var counts = {}, tried = 0;
    for (var i2 = 0; i2 < n && tried < 3000; i2++) {
      if (!cd.nag || !cd.nag[i2] || cd.nts[i2] < 0) continue;
      var u = nagUnit[cd.nag[i2]], lst = u && byUnit[u]; if (!lst) continue;
      tried++;
      var nts = cdE + cd.nts[i2], a = lowerBound(lst, nodeTs, nts - 13 * 3600), b = lowerBound(lst, nodeTs, nts + 13 * 3600), seen = {};
      for (var k = a; k < b; k++) { var d = nodeTs[lst[k]] - nts, sh = Math.round(d / 3600); if (Math.abs(d - sh * 3600) <= 90 && !seen[sh]) { seen[sh] = 1; counts[sh] = (counts[sh] || 0) + 1; } }
    }
    var best = 0, bc = -1; Object.keys(counts).forEach(function (k) { if (counts[k] > bc) { bc = counts[k]; best = +k; } });
    shiftSec = bc > 0 ? best * 3600 : 0;
  })();

  /* --- 1. вид простоя, внешние по зоне --- */
  for (i = 0; i < n; i++) {
    kind[i] = nodeKind[i];
    if (kind[i] === K.OWN && zonSm[cd.zo[i]]) kind[i] = K.EXTZ;
  }

  /* --- 1а. уровни бункеров — только справочно (по схеме v1.2 в связях не используются) --- */
  var lvT0 = lv ? Math.round(new Date(lv.t0 + ':00Z').getTime() / 1000) : 0, lvStep = lv ? lv.step : 3600;
  function levelAt(t) {
    if (!lv) return null;
    var k = Math.floor((t - lvT0) / lvStep); if (k < 0 || k >= lv.n) return null;
    var sum = 0;
    for (var s = 0; s < lv.s.length; s++) { var c = lv.s[s].charCodeAt(k); if (c === 46) return null; sum += (c - 48); }
    return sum * (lv.unitT || 1000) / 1000;      // тыс. т
  }
  var ofCover = of && ofOrder.length ? [nodeTs[ofOrder[0]], nodeTe[ofOrder[ofOrder.length - 1]]] : null;
  var cdCover = n ? [nodeTs[order[0]], nodeTe[order[n - 1]]] : [0, 0];
  var bunkLevel = new Float32Array(n), bunkMills = new Array(n);
  for (i = 0; i < n; i++) { var lv0 = levelAt(nodeTs[i]); bunkLevel[i] = lv0 == null ? -1 : lv0; }
  var ppMissing = 0, nSibl = 0, nProb = 0, nPlan = 0, nPlanX = 0, allActive = order;
  /* --- 1б. собственная причина при зоне смежника: внешний корень по зоне --- */
  for (i = 0; i < n; i++) {
    if (kind[i] !== K.EXTZ) continue;
    var zx = zonExt[cd.zo[i]];
    if (/ккд/i.test(D.ZON[cd.zo[i] - 1] || '')) { extSt[i] = 'CD'; method[i] = M.EXT; conf[i] = 0.85; continue; }
    if (zx === 'OF') { kind[i] = K.BUNK; continue; }
    if (zx && zx !== 'CD') { extSt[i] = zx; method[i] = M.EXT; conf[i] = 0.9; dir[i] = DIR.FEED; }
  }
  /* ===========================================================================
     v3.22 · ЦЕЛЕВАЯ СХЕМА ЦД v1.2 (05.10.2026): родитель определяется только схемой.
     П1 линия = один узел; П2 нитка тракта = один узел; П3 жёсткая связь до ближайшего
     буфера; П4 резервные нитки (пара встаёт только при одновременном стопе обеих);
     П5 буфер (бункеры СД, МД, ОФ) — связь только по факту записи СПЭП на другой стороне
     с причиной «отсутствие руды / загрузки» или «заполнение бункера», уровни не используются;
     П6 СМ-19 и СМ-20 без резерва останавливают весь КСМД.
     Примечание СПЭП («агрегат-источник») в выбор родителя не входит: оно сравнивается со
     схемой (R.noteUnit / R.noteAgree) для оценки качества заполнения СПЭП.
     Источники вне выгрузки (ККД, тракты приёма, ЦЖДТ, РУ) — по зоне ответственности или
     примечанию: их записей в наборе нет, схему за буфером СД проверить нельзя.
     ========================================================================= */
  var DELTA = (opts.deltaMin != null ? opts.deltaMin : 10) * 60;     // допуск δ на расхождение начала, с
  var END_TOL = 60;                                                    // родитель должен ещё стоять в момент начала следствия (допуск 1 мин)
  var NK_LINE = { 'L:Л3а': 1, 'L:Л4а': 1, 'L:Л5а': 1, 'L:Л6а': 1 };
  function lineStage(X) { return X && X.slice(0, 2) === 'L:' ? (UNIT_STAGE[X.slice(2)] || null) : null; }
  /* Кто останавливает узел X сразу (обратная матрица влияния п. 3): [узел-источник, резервная пара-условие]. */
  var CORE_UP = [['SM19', null], ['SM20', null], ['TV1', 'TV2'], ['TV2', 'TV1'], ['TS1', 'TS2'], ['TS2', 'TS1']];
  var REV = {};
  function revImm(X) {
    if (REV[X]) return REV[X];
    var out = [[X, null]];
    if (X.slice(0, 2) === 'L:') { if (NK_LINE[X]) out.push(['NK', null]); out = out.concat(CORE_UP); }
    else if (X === 'NK') out = out.concat(CORE_UP);
    else if (X === 'SM19' || X === 'SM20') out = out.concat(CORE_UP.filter(function (y) { return y[0] !== X; }));
    else if (X === 'TV1' || X === 'TV2') out = out.concat([['SM19', null], ['SM20', null], ['TS1', 'TS2'], ['TS2', 'TS1']]);
    else if (X === 'TS1' || X === 'TS2') out = out.concat([['SM19', null], ['SM20', null], ['TV1', 'TV2'], ['TV2', 'TV1']]);
    else if (X === 'TP1' || X === 'TP2') { var t = X.slice(2); out = out.concat([['C' + (+t + 2) + '.1', 'C' + (+t + 2) + '.2'], ['C' + (+t + 2) + '.2', 'C' + (+t + 2) + '.1']]); }
    else if (/^C[34]\.[12]$/.test(X)) out.push(['TP' + (+X[1] - 2), null]);
    else if (/^KKD[12]$/.test(X)) { var k = X[3]; out = out.concat([['F' + k + '-10', 'F' + k + '-11'], ['F' + k + '-11', 'F' + k + '-10'], ['TP1', 'TP2'], ['TP2', 'TP1']]); }
    else if (/^F[12]-1[01]$/.test(X)) out = out.concat([['KKD' + X[1], null], ['TP1', 'TP2'], ['TP2', 'TP1']]);
    REV[X] = out;
    return out;
  }
  /* узел схемы для каждой записи ЦД */
  var snode = new Array(n);
  for (i = 0; i < n; i++) snode[i] = schemeNode(nodeUnit[i]);
  /* почасовой индекс записей по узлам: «активна в момент t ± δ» */
  var hIdx = {};
  for (i = 0; i < n; i++) {
    var X0 = snode[i]; if (!X0) continue;
    var mp = hIdx[X0] || (hIdx[X0] = new Map());
    for (var hh = Math.floor((nodeTs[i] - DELTA) / 3600), h1 = Math.floor((nodeTe[i] + DELTA) / 3600); hh <= h1; hh++) { var bl = mp.get(hh); if (!bl) mp.set(hh, bl = []); bl.push(i); }
  }
  function activeAt(X, t, skip) {
    var mp = hIdx[X]; if (!mp) return [];
    var bl = mp.get(Math.floor(t / 3600)); if (!bl) return [];
    var out = [];
    for (var q = 0; q < bl.length; q++) { var r = bl[q]; if (r !== skip && nodeTs[r] <= t + DELTA && nodeTe[r] >= t - END_TOL) out.push(r); }
    return out;
  }
  function anyActive(X, t, skip) { return activeAt(X, t, skip).length > 0; }

  /* --- 2. какие записи — следствия (только причины-следствия) --- */
  var RES_ADJ_RX = /предыдущего\s*\/\s*последующего|смежного оборудования/i;
  var resAdj = new Uint8Array(n), dep = new Uint8Array(n);
  for (i = 0; i < n; i++) {
    var kd = kind[i];
    if (kd === K.RES && RES_ADJ_RX.test(priText[cd.pr[i] - 1] || '')) resAdj[i] = 1;
    if (kd === K.ADJ || kd === K.ADJP || kd === K.NOORE || kd === K.BUNK || kd === K.MDCAP || kd === K.SDCAP || kd === K.KKDCAP || kd === K.TVCAP || kd === K.OFALL || resAdj[i]) dep[i] = 1;
  }
  /* зона ответственности «Смежники ККД ОФ» — источник ККД (вне выгрузки), «Смежники ЦО» — бункеры ОФ */
  var zonKkd = new Uint8Array(D.ZON.length + 1);
  for (i = 1; i <= D.ZON.length; i++) zonKkd[i] = /ккд/i.test(D.ZON[i - 1] || '') ? 1 : 0;
  for (i = 0; i < n; i++) if (dep[i] && zonExt[cd.zo[i]] === 'OF' && !zonKkd[cd.zo[i]] && kind[i] !== K.BUNK && !resAdj[i]) kind[i] = K.BUNK;

  /* --- 3. что пишут в примечаниях (для сравнения со схемой, в выбор родителя не входит) --- */
  var noteUnit = new Array(n), noteSrc = new Int8Array(n);       // 1 — структурированное примечание, 2 — свободное
  for (i = 0; i < n; i++) {
    var nu0 = cd.nag && cd.nag[i] ? nagUnit[cd.nag[i]] : null;
    if (nu0 && nu0 !== nodeUnit[i]) { noteUnit[i] = nu0; noteSrc[i] = 1; continue; }
    if (dep[i] && cd.nt && cd.nt[i]) {
      var fr0 = parseFree(D.NOTE[cd.nt[i] - 1]);
      for (var q0 = 0; q0 < fr0.units.length; q0++) { var uu0 = fr0.units[q0]; if (uu0 !== nodeUnit[i] && (UNIT_STAGE[uu0] || /^@(KKD|TP[12]?|TV[12]|TS[12])$/.test(uu0))) { noteUnit[i] = uu0; noteSrc[i] = 2; break; } }
    }
  }
  /* источник вне выгрузки по примечанию: ККД, тракты приёма, питатели, ЦЖДТ / РУ */
  function outsideUnit(u) {
    if (!u) return null;
    if (u[0] === '@') { var s0 = u.slice(1); return s0 === 'KKD' ? 'KKD' : /^TP[12]?$/.test(s0) ? (s0.length > 2 ? s0 : 'TP1') : null; }
    var st0 = UNIT_STAGE[u] || (u === 'ТА' ? 'ZHDT' : u === 'ЭКГ' ? 'RU' : null);
    if (!st0) return null;
    if (byUnit[u]) return null;                                   // агрегат есть в выгрузке — решает схема
    return (st0 === 'KKD' || st0 === 'TP1' || st0 === 'TP2' || st0 === 'ZHDT' || st0 === 'RU') ? st0 : null;
  }

  /* --- 4. проход по времени: родитель по схеме --- */
  var posOf = new Int32Array(n); for (q = 0; q < n; q++) posOf[order[q]] = q;
  var ofMill = [];                                   // записи ОФ: мельницы / ВПВД с собственной причиной
  if (of) for (j = 0; j < ofN; j++) {
    var idm = n + j, kjm = nodeKind[idm];
    if (nodeStage[idm] !== 'MILL' && nodeStage[idm] !== 'OF2') continue;
    if (kjm === K.NOORE || kjm === K.ADJ || kjm === K.ADJP) continue;
    if (ofZonSm[of.zo[j]] && ofZonExt[of.zo[j]] === 'CD') continue;
    ofMill.push(idm);
  }
  var millIdx = new Map();
  ofMill.forEach(function (idm) { for (var h2 = Math.floor((nodeTs[idm] - DELTA) / 3600), h3 = Math.floor((nodeTe[idm] + DELTA) / 3600); h2 <= h3; h2++) { var b2 = millIdx.get(h2); if (!b2) millIdx.set(h2, b2 = []); b2.push(idm); } });
  function millsAt(t) { var b3 = millIdx.get(Math.floor(t / 3600)) || []; return b3.filter(function (idm) { return nodeTs[idm] <= t + DELTA && nodeTe[idm] >= t - END_TOL; }); }
  function resolved(r) { return r >= n || !dep[r] || parent[r] >= 0 || !!extSt[r]; }
  /* v3.27 · С4-5 · плановая остановка (ППР, ТО, плановые работы) — сама или в начале цепочки кандидата */
  function planNode(r) {
    for (var d4 = 0; r >= 0 && d4 < 12; d4++) {
      if (r < n) { if (cd.planOf[cd.tp[r]] || isPlan[r]) return true; if (!dep[r] || parent[r] < 0) return false; r = parent[r]; continue; }
      if (r < N0) return !!(of && of.planOf && of.planOf[of.tp[r - n]]);
      var v4 = virt[r - N0]; return !!v4 && (v4.kind === K.ADJP || plannedNote(v4.cause));
    }
    return false;
  }
  /* выбор: сначала — с установленной цепочкой; затем v3.27 · С4-5 · неплановое событие раньше планового (ППР не основная причина:
     при наложении ППР одного агрегата и отказа другого первопричина — отказ, ППР — усиливающий фактор); затем самый ранний;
     при равенстве — собственная причина */
  function pickEarliest(cands) {
    var best = -1, bOk = false, bPl = true;
    for (var q2 = 0; q2 < cands.length; q2++) {
      var r = cands[q2], ok = resolved(r), pl = planNode(r);
      if (best < 0 || (ok && !bOk) || (ok === bOk && ((!pl && bPl) || (pl === bPl && (nodeTs[r] < nodeTs[best] || (nodeTs[r] === nodeTs[best] && r < n && best < n && !dep[r] && dep[best])))))) { best = r; bOk = ok; bPl = pl; }
    }
    return best;
  }
  /* усиливающие факторы: плановые остановки среди кандидатов, когда первопричина — неплановое событие */
  var aggr = new Array(n), nAggr = 0;
  function setAggr(i0, p0, list) {
    if (p0 < 0 || planNode(p0)) return;
    var a0 = [];
    list.forEach(function (r) { if (r !== p0 && a0.indexOf(r) < 0 && planNode(r)) a0.push(r); });
    if (a0.length) { aggr[i0] = a0.slice(0, 6); nAggr++; }
  }
  /* число независимых источников: узлы кандидатов с собственной причиной (следствия того же события не считаются) */
  function rootNodes(cands) { var s = {}, k2 = 0; cands.forEach(function (r) { if (r < n && dep[r]) return; var key = r < n ? snode[r] : 'OF:' + nodeUnit[r]; if (!s[key]) { s[key] = 1; k2++; } }); return Math.max(1, k2); }
  var alt = new Array(n);            // прочие кандидаты (для разбора)
  var nImm = 0, nBuf = 0, nOut = 0, nMulti = 0;
  var linesOf = function (stg) { return Object.keys(hIdx).filter(function (X) { return lineStage(X) === stg; }); };
  var SD_NODES = linesOf('SD'), MD_NODES = linesOf('MD');
  for (q = 0; q < n; q++) {
    i = order[q];
    if (!dep[i]) continue;
    var X = snode[i], t = nodeTs[i], cands = [], kk = kind[i];
    /* 4.1 жёсткая связь (П1–П4, П6) */
    var pairPl = [];                                                 // v3.27 · С4-5 · ППР резервной нитки — усиливающий фактор
    if (X) {
      var rv = revImm(X);
      for (var a = 0; a < rv.length; a++) {
        var Y = rv[a][0], pair = rv[a][1];
        if (pair && !anyActive(pair, t, i)) continue;              // резервная нитка работала — поток забрала она
        var act = activeAt(Y, t, i), pMin = Infinity;
        if (pair) activeAt(pair, t, i).forEach(function (r) { if (nodeTs[r] < pMin) pMin = nodeTs[r]; if (pairPl.indexOf(r) < 0) pairPl.push(r); });
        for (var b = 0; b < act.length; b++) {
          var E = act[b];
          if (pair && nodeTs[E] < pMin) continue;                     // из резервной пары родитель — нитка, вставшая второй: первая одна ничего не останавливала (П4)
          if (dep[E] && posOf[E] > q) continue;                      // следствие не может быть родителем более ранней записи
          if (Y === X && (dep[E] || nodeTs[E] > t)) continue;          // внутри узла родитель — только собственная причина, начатая не позже
          if (cands.indexOf(E) < 0) cands.push(E);
        }
      }
    }
    if (cands.length) {
      parent[i] = pickEarliest(cands); method[i] = M.SCH; var nr = rootNodes(cands); setAggr(i, parent[i], cands.concat(pairPl));
      conf[i] = nr > 1 ? 0.8 : 0.95; if (nr > 1) { nMulti++; alt[i] = cands.filter(function (r) { return r !== parent[i]; }).slice(0, 8); }
      nImm++; continue;
    }
    /* 4.2 внешний источник по зоне ответственности (ЦЖДТ, РУ, ЦАМ …) / ККД по зоне */
    var ze = zonExt[cd.zo[i]];
    if (zonKkd[cd.zo[i]] && !(kk === K.BUNK)) {
      var ku = noteUnit[i] && /^КД[12]$/.test(noteUnit[i]) ? noteUnit[i] : 'ККД';
      parent[i] = addVirt(ku, 'KKD', priText[cd.pr[i] - 1], D.ZON[cd.zo[i] - 1], nodeTs[i], nodeTe[i], 'note', i);
      method[i] = M.EXT; conf[i] = 0.85; via[i] = ['зона «' + D.ZON[cd.zo[i] - 1] + '»']; nOut++; continue;
    }
    if (ze && ze !== 'CD' && ze !== 'OF') {
      var fr = cd.nt && cd.nt[i] ? parseFree(D.NOTE[cd.nt[i] - 1]) : null;
      extSt[i] = ze; method[i] = M.EXT; conf[i] = 0.9; dir[i] = DIR.FEED;
      if (fr && fr.units.length) via[i] = fr.units.filter(function (u) { return u[0] !== '@'; }).slice(0, 2);
      continue;
    }
    /* 4.3 через буфер (П5): только по записи с причиной «нет загрузки» / «заполнение бункера» */
    var bc = [], bKind = '';
    if (kk === K.BUNK || kk === K.OFALL) { bc = millsAt(t); bKind = 'OF'; }
    else if (kk === K.MDCAP && lineStage(X) !== 'MD') { MD_NODES.forEach(function (Y2) { activeAt(Y2, t, i).forEach(function (E2) { if (!dep[E2] || posOf[E2] < q) bc.push(E2); }); }); bKind = 'MD'; }
    else if (kk === K.SDCAP && lineStage(X) === 'MD') { SD_NODES.forEach(function (Y2) { activeAt(Y2, t, i).forEach(function (E2) { if (!dep[E2] || posOf[E2] < q) bc.push(E2); }); }); bKind = 'SD'; }
    else if (resAdj[i] && (lineStage(X) === 'SD' || lineStage(X) === 'MD')) {
      (lineStage(X) === 'SD' ? MD_NODES : SD_NODES).forEach(function (Y2) { activeAt(Y2, t, i).forEach(function (E2) { if (!dep[E2] || posOf[E2] < q) bc.push(E2); }); });
      bKind = lineStage(X) === 'SD' ? 'MD' : 'SD';
    }
    else if (kk === K.TVCAP) { ['TV1', 'TV2'].forEach(function (Y2) { activeAt(Y2, t, i).forEach(function (E2) { if (!dep[E2] || posOf[E2] < q) bc.push(E2); }); }); bKind = 'TV'; }
    if (bc.length) {
      parent[i] = pickEarliest(bc); var nb = rootNodes(bc); setAggr(i, parent[i], bc);
      method[i] = bKind === 'OF' ? M.BUNK : M.CAP; conf[i] = nb > 1 ? 0.7 : 0.85; dir[i] = (bKind === 'SD' || bKind === 'KKD') ? DIR.FEED : DIR.TAKE;
      if (nb > 1) { nMulti++; alt[i] = bc.filter(function (r) { return r !== parent[i]; }).slice(0, 8); }
      if (bKind === 'OF') bunkMills[i] = [parent[i]].concat(alt[i] || []);
      nBuf++; continue;
    }
    if (kk === K.BUNK || kk === K.OFALL) {
      extSt[i] = 'OF'; method[i] = M.BUNK; conf[i] = 0.6; dir[i] = DIR.TAKE;
      if (!of || !ofCover || t < ofCover[0] || t > ofCover[1]) via[i] = ['нет данных ОФ'];
      else via[i] = ['простоев мельниц 1СТ нет — приём ОФ ниже выработки дробления'];
      continue;
    }
    /* 4.4 источник вне выгрузки по примечанию (ККД, тракты приёма) — только для линий СД / МД (за буфером СД) */
    var ou = (lineStage(X) === 'SD' || lineStage(X) === 'MD') ? outsideUnit(noteUnit[i]) : null;
    if (ou === 'ZHDT' || ou === 'RU') { extSt[i] = ou; method[i] = M.EXT; conf[i] = 0.85; dir[i] = DIR.FEED; via[i] = [noteUnit[i]]; continue; }
    if (ou) {
      var vu = noteUnit[i][0] === '@' ? STAGE[ou].short : noteUnit[i];
      var vc = noteSrc[i] === 1 && cd.npr[i] ? D.NPR[cd.npr[i] - 1] : (kk === K.ADJP ? 'Плановая остановка' : 'Остановка (по примечанию)');
      var vts = noteSrc[i] === 1 && cd.nts[i] >= 0 ? cdE + cd.nts[i] + shiftSec : nodeTs[i], vte = noteSrc[i] === 1 && cd.nte[i] >= 0 ? cdE + cd.nte[i] + shiftSec : nodeTe[i];
      if (vte < vts) vte = vts;
      parent[i] = addVirt(vu, ou, vc, noteSrc[i] === 1 && cd.nzo[i] ? D.NZO[cd.nzo[i] - 1] : '', vts, vte, noteSrc[i] === 1 ? 'note' : 'free', i);
      method[i] = noteSrc[i] === 1 ? M.NOTE_VIRT : M.FREE; conf[i] = 0.75; dir[i] = DIR.FEED; nOut++; continue;
    }
    if (kk === K.MDCAP || kk === K.SDCAP || kk === K.TVCAP) {
      method[i] = M.CAP; conf[i] = 0.5; dir[i] = kk === K.SDCAP ? DIR.FEED : DIR.TAKE;
      via[i] = ['в это время ни одна линия ' + (kk === K.SDCAP ? 'СД' : kk === K.MDCAP ? 'МД' : 'тракта возврата') + ' не стояла — ограничение производительности'];
      continue;
    }
    /* 4.5 плановая остановка без источника — ППР участка */
    if (kk === K.ADJP || cd.planOf[cd.tp[i]]) { method[i] = M.PLANX; conf[i] = 0.45; isPlan[i] = 1; nPlanX++; via[i] = ['ППР участка: агрегат-источник в СПЭП не указан']; continue; }
    method[i] = M.MANUAL;
  }
  /* записи, чей родитель — плановый простой, тоже помечаем как ППР */
  for (i = 0; i < n; i++) if (!isPlan[i] && parent[i] >= 0 && parent[i] < n && cd.planOf[cd.tp[parent[i]]] && dep[i]) isPlan[i] = 1;

  /* --- 5. сравнение примечания со схемой: 1 совпадает, −1 не совпадает, 0 примечания нет --- */
  var noteAgree = new Int8Array(n), noteStat = { n: 0, agree: 0, dis: 0, hAgree: 0, hDis: 0 };
  function sameNode(u, id) {
    if (id < 0) return false;
    var u2 = id < N0 ? nodeUnit[id] : virt[id - N0].u;
    if (u === u2) return true;
    var X1 = u[0] === '@' ? u.slice(1) : schemeNode(u), X2 = id < n ? snode[id] : (id >= N0 ? schemeNode(u2) || (virt[id - N0].st) : null);
    if (X1 === 'KKD' && /^(KKD|КД|ККД)/.test(String(X2 || u2))) return true;
    return !!X1 && X1 === X2;
  }

  /* --- 6. ОФ: мельницы / ВПВД «Отсутствие руды» из-за ЦД — через бункер ОФ (П5): СМ-19, СМ-20, обе нитки подачи --- */
  var ofParent = new Int32Array(ofN), ofMethod = new Int8Array(ofN), ofConf = new Float32Array(ofN), ofExt = new Array(ofN), ofKindArr = new Int8Array(ofN), ofVia = new Array(ofN), ofLevel = new Float32Array(ofN);
  for (j = 0; j < ofN; j++) { ofParent[j] = -1; ofLevel[j] = -1; }
  if (of) {
    for (j = 0; j < ofN; j++) {
      var id = n + j, kj0 = nodeKind[id], zj = of.zo[j], ze2 = ofZonExt[zj];
      ofKindArr[j] = kj0;
      var lvj = levelAt(nodeTs[id]); if (lvj != null) ofLevel[j] = lvj;
      var fromCd = (ze2 === 'CD') || (kj0 === K.NOORE && !ze2);
      if (ofZonSm[zj] && ze2 && ze2 !== 'CD') { ofExt[j] = ze2; ofMethod[j] = M.EXT; ofConf[j] = 0.9; continue; }
      if (!fromCd && !(kj0 === K.ADJ || kj0 === K.ADJP)) continue;
      if (!fromCd) continue;
      if (kj0 !== K.NOORE && kj0 !== K.ADJ && kj0 !== K.ADJP) { ofExt[j] = 'CD'; ofMethod[j] = M.EXT; ofConf[j] = 0.8; ofVia[j] = ['качество продукта дробления']; continue; }
      var t4 = nodeTs[id], oc = [];
      [['SM19', null], ['SM20', null], ['TS1', 'TS2'], ['TS2', 'TS1']].forEach(function (yp) {
        if (yp[1] && !anyActive(yp[1], t4, -1)) return;
        activeAt(yp[0], t4, -1).forEach(function (E3) { if (oc.indexOf(E3) < 0) oc.push(E3); });
      });
      if (oc.length) { ofParent[j] = pickEarliest(oc); ofMethod[j] = M.BUNK; ofConf[j] = rootNodes(oc) > 1 ? 0.7 : 0.85; continue; }
      ofExt[j] = 'CD';
      if (t4 < cdCover[0] - 86400 || t4 > cdCover[1] + 86400) { ofMethod[j] = M.MANUAL; ofConf[j] = 0.3; ofVia[j] = ['нет данных ЦД за период']; continue; }
      /* полного останова подачи не было: бункер ОФ опустел из-за выработки КСМД ниже приёма ОФ (баланс, П4 / П5) */
      var one = ['TS1', 'TS2'].filter(function (Y4) { return anyActive(Y4, t4, -1); }), nl = 0;
      SD_NODES.concat(MD_NODES).forEach(function (Y5) { if (anyActive(Y5, t4, -1)) nl++; });
      ofMethod[j] = M.CAP; ofConf[j] = 0.4;
      ofVia[j] = ['СМ-19, СМ-20 и пара ниток подачи работали — бункер ОФ опустел из-за выработки КСМД ниже приёма ОФ' + (one.length ? '; стояла одна нитка подачи (' + one.map(function (x) { return x === 'TS1' ? '№1' : '№2'; }).join(', ') + '), по П4 поток забирает вторая' : '') + (nl ? '; стояло линий СД / МД: ' + nl : '')];
    }
  }

  /* --- 10. корни: следуем по родителям до собственного события --- */
  var nodeParent = new Int32Array(N0 + virt.length); for (i = 0; i < nodeParent.length; i++) nodeParent[i] = -1;
  var nodeExt = new Array(N0 + virt.length);
  for (i = 0; i < n; i++) { nodeParent[i] = parent[i]; nodeExt[i] = extSt[i] || null; }
  for (j = 0; j < ofN; j++) { nodeParent[n + j] = ofParent[j]; nodeExt[n + j] = ofExt[j] || null; }
  for (var v2 = 0; v2 < virt.length; v2++) {
    var vv = virt[v2], vid = N0 + v2;
    var vk = vv.kind, vext = extStageOf(vv.zone, vv.cause);
    if (vk === K.NOORE || (vk === K.ADJ || vk === K.ADJP || vk === K.OWN) && vext && vext !== 'CD') { nodeExt[vid] = vext || 'ZHDT'; vv.ext = nodeExt[vid]; }
    else if (vk === K.ADJ || vk === K.ADJP) {
      // v3.22 · источник вне выгрузки (ККД, тракты приёма): записей за буфером СД в наборе нет — событие-источник само является корнем
      vv.noSrc = true;
    }
  }
  var NN = nodeParent.length;
  var root = new Int32Array(NN), depth = new Int8Array(NN), rootExt = new Array(NN);
  for (i = 0; i < NN; i++) {
    var cur = i, d = 0, seen2 = {};
    while (nodeParent[cur] >= 0 && d < 12 && !seen2[cur]) { seen2[cur] = 1; cur = nodeParent[cur]; d++; }
    root[i] = cur; depth[i] = d; rootExt[i] = nodeExt[cur] || null;
  }
  /* v3.22 · сравнение примечания СПЭП со схемой (цепочка родителей до корня) */
  for (i = 0; i < n; i++) {
    var nu3 = noteUnit[i]; if (!nu3) continue;
    noteStat.n++;
    var ok3 = false, c3 = nodeParent[i], d3 = 0;
    while (c3 >= 0 && d3 < 12 && !ok3) { if (sameNode(nu3, c3)) ok3 = true; c3 = nodeParent[c3]; d3++; }
    if (!ok3 && alt[i]) ok3 = alt[i].some(function (r) { return sameNode(nu3, r); });   // назван один из одновременных источников (резервная пара, несколько мельниц)
    var re3 = rootExt[i], ou3 = outsideUnit(nu3);
    if (!ok3 && re3 && ou3 && (re3 === ou3 || ((ou3 === 'KKD' || ou3 === 'TP1' || ou3 === 'TP2') && (re3 === 'CD' || re3 === 'ZHDT' || re3 === 'RU')))) ok3 = true;   // ККД / тракт приёма стояли из-за ЦЖДТ / РУ — примечание называет промежуточное звено
    noteAgree[i] = ok3 ? 1 : -1;
    if (ok3) { noteStat.agree++; noteStat.hAgree += cd.h[i]; } else { noteStat.dis++; noteStat.hDis += cd.h[i]; }
  }
  /* направление для строк ЦД с родителем */
  for (i = 0; i < n; i++) {
    if (dir[i]) continue;
    var p2 = parent[i];
    if (p2 >= 0) { var rel = (INFLUENCE[nodeStage[p2]] || {})[nodeStage[i]]; dir[i] = rel === 'take' ? DIR.TAKE : rel === 'feed' ? DIR.FEED : (STAGE[nodeStage[p2]].ord > STAGE[nodeStage[i]].ord ? DIR.TAKE : DIR.FEED); }
    else if (extSt[i]) dir[i] = (extSt[i] === 'OF' ? DIR.TAKE : DIR.FEED);
  }

  function activeNodes(st, ts, te) {
    var out = [], lst = byStage[st] || [];
    var a = lowerBound(lst, nodeTs, ts - 48 * 3600), b = lowerBound(lst, nodeTs, te + 60);
    for (var k = a; k < b; k++) { var j2 = lst[k]; if (nodeTe[j2] >= ts && (kind[j2] === K.OWN || kind[j2] === K.NOEV || parent[j2] >= 0 || extSt[j2])) out.push(j2); }
    for (var v = 0; v < virt.length; v++) if (virt[v].st === st && virt[v].ts <= te && virt[v].te >= ts) out.push(N0 + v);
    return out;
  }
  return {
    activeNodes: activeNodes, cdCover: cdCover,
    n: n, ofN: ofN, N0: N0, virt: virt, kind: kind, parent: parent, method: method, conf: conf, dir: dir, via: via, extSt: extSt, score: score,
    root: root, depth: depth, rootExt: rootExt, nodeParent: nodeParent, nodeTs: nodeTs, nodeTe: nodeTe, nodeUnit: nodeUnit, nodeStage: nodeStage,
    nodeKind: nodeKind, nodeExt: nodeExt, bunkLevel: bunkLevel, bunkMills: bunkMills, levelAt: levelAt,
    ofParent: ofParent, ofMethod: ofMethod, ofConf: ofConf, ofExt: ofExt, ofKind: ofKindArr, ofVia: ofVia, ofLevel: ofLevel,
    shiftH: shiftSec / 3600, ppMissing: ppMissing, nSibl: nSibl, nProb: nProb, ofCover: ofCover,
    isPlan: isPlan, nPlan: nPlan, nPlanX: nPlanX,
    noteUnit: noteUnit, noteAgree: noteAgree, noteSrc: noteSrc, noteStat: noteStat, alt: alt, snode: snode, dep: dep, resAdj: resAdj,
    aggr: aggr, nAggr: nAggr, planNode: planNode,   // v3.27 · С4-5 · ППР — усиливающий фактор
    nImm: nImm, nBuf: nBuf, nOut: nOut, nMulti: nMulti, deltaMin: DELTA / 60,
    params: { fullKt: FULL_KT, lowKt: LOW_KT, critKt: CRIT_KT, lagH: LAG / 3600, deltaMin: DELTA / 60 }
  };
}

return { build: build, schemeNode: schemeNode, unitOf: unitOf, unitLabel: unitLabel, parseFree: parseFree, kindOfCause: kindOfCause, extStageOf: extStageOf,
  STAGES: STAGES, STAGE: STAGE, UNIT_STAGE: Object.assign(UNIT_STAGE, { 'П1-10': 'KKD', 'П1-11': 'KKD', 'П2-10': 'KKD', 'П2-11': 'KKD' }), INFLUENCE: INFLUENCE, K: K, K_NAME: K_NAME, M: M, M_NAME: M_NAME, M_SHORT: M_SHORT, M_CONF: M_CONF, DIR: DIR, DIR_NAME: DIR_NAME };
})();function chainRes() {
  var m = MODELS.row;
  var key = m.n + '|' + (OFM ? OFM.n : 0) + '|' + (LV ? LV.n : 0) + '|' + JSON.stringify(CH.params) + '|' + (m.src || '') + '|' + (typeof kxVer === 'function' ? kxVer(m) + '|' + (OFM ? kxVer(OFM) : 0) : '');   // v3.12 · версия содержимого
  if (CH.res && CH.key === key) return CH.res;
  CH.res = CHAIN.build(m, OFM, LV, CH.params); CH.key = key; CH.der = null;
  return CH.res;
}

/** Подписи узлов цепочки. */
function nodeLabel(R, id, short) {
  var m = MODELS.row, n = m.n;
  if (id < n) return CHAIN.unitLabel(R.nodeUnit[id]) || cleanAgg(m.D.AGG[m.ag[id] - 1]);
  if (id < R.N0) { var j = id - n; return 'ОФ · ' + (OFM.D.AGG[OFM.ag[j] - 1] || ''); }
  var v = R.virt[id - R.N0]; return CHAIN.unitLabel(v.u) + (short ? '' : ' (вне выгрузки)');
}
function nodeCause(R, id) {
  var m = MODELS.row, n = m.n;
  if (id < n) return m.D.PRI[m.pr[id] - 1] || '';
  if (id < R.N0) { var j = id - n; return OFM.D.PRI[OFM.pr[j] - 1] || ''; }
  return R.virt[id - R.N0].cause || '';
}
function nodeDetail(R, id) {
  var m = MODELS.row, n = m.n;
  if (id < n) return m.dp[id] ? cleanDpr(m.D.DPR[m.dp[id] - 1]) : (m.nt && m.nt[id] ? m.D.NOTE[m.nt[id] - 1] : '');
  if (id < R.N0) { var j = id - n; return OFM.dp[j] && !/^не требуется$/i.test(OFM.D.DPR[OFM.dp[j] - 1]) ? OFM.D.DPR[OFM.dp[j] - 1] : (OFM.nt && OFM.nt[j] ? OFM.D.NOTE[OFM.nt[j] - 1] : ''); }
  var v = R.virt[id - R.N0]; return v.zone || '';
}
function nodeZone(R, id) {
  var m = MODELS.row, n = m.n;
  if (id < n) return m.zo[id] ? m.D.ZON[m.zo[id] - 1] : '';
  if (id < R.N0) { var j = id - n; return OFM.zo[j] ? OFM.D.ZON[OFM.zo[j] - 1] : ''; }
  return R.virt[id - R.N0].zone || '';
}
function nodeHours(R, id) {
  var m = MODELS.row, n = m.n;
  if (id < n) return m.h[id];
  if (id < R.N0) return OFM.h[id - n];
  var v = R.virt[id - R.N0]; return (v.te - v.ts) / 3600;
}
/** Текст причины для внешнего корня: свободное примечание → причина примечания → причина записи. */
function extCauseText(R, i) {
  var m = MODELS.row, K = CHAIN.K;
  var free = m.nt && m.nt[i] ? CHAIN.parseFree(m.D.NOTE[m.nt[i] - 1]) : null;
  if (free && free.cause) return free.cause;
  if (m.nag && m.npr[i]) return m.D.NPR[m.npr[i] - 1];
  var pr = m.D.PRI[m.pr[i] - 1];
  if (R.kind[i] === K.ADJ || R.kind[i] === K.ADJP || R.kind[i] === K.EXTZ) {
    if (R.kind[i] === K.EXTZ) return pr;
    if (free && free.units.length) return 'Остановка смежного оборудования (через ' + free.units.filter(function (x) { return x[0] !== '@'; }).map(CHAIN.unitLabel).join(', ') + ')';
    if (m.nt && m.nt[i]) return 'Остановка смежного оборудования: «' + shortName(m.D.NOTE[m.nt[i] - 1].toLowerCase(), 40) + '»';
    return R.kind[i] === K.ADJP ? 'Плановая остановка смежного оборудования (причина не уточнена)' : 'Остановка смежного оборудования (причина не уточнена)';
  }
  return pr;
}

/** Производные признаки по строкам: категория, корень, ключ корня, подпись. */
function chainDerived() {
  var R = chainRes(); if (CH.der) return CH.der;
  var m = MODELS.row, n = m.n, K = CHAIN.K, MM = CHAIN.M, i;
  var cat = new Array(n), rootKey = new Array(n), rootLabel = new Array(n), rootStage = new Array(n), rootCause = new Array(n), rootUnit = new Array(n), plan = new Uint8Array(n);
  for (i = 0; i < n; i++) {
    var r = R.root[i], ext = R.rootExt[i], mth = R.method[i], k = R.kind[i];
    plan[i] = (R.isPlan && R.isPlan[i]) ? 1 : ((r < n && m.planOf[m.tp[r]] && r !== i) ? 1 : 0);
    var c;
    if (mth === MM.PLANX) c = 'plan';
    else if (mth === MM.MANUAL) c = 'manual';
    else if (ext) c = (ext === 'OF' ? 'of' : ext === 'CD' ? 'virt' : 'ext');
    else if (r === i) c = 'own';
    else if (r < n) c = R.method[r] === MM.MANUAL ? 'manual' : 'in';   // v3.22 · корень — следствие без установленного источника
    else if (r < R.N0) c = 'of';
    else c = 'virt';
    // виртуальная смежная остановка без источника выше — ручная
    if (c === 'virt' && r >= R.N0 && R.virt[r - R.N0].unresolved) c = 'manual';
    if (c === 'of' && mth === CHAIN.M.BUNK && R.conf[i] < 0.65 && ext === 'OF') c = 'of';
    cat[i] = c;
    var st, cause, unit = '';
    if (ext) {
      st = ext === 'CD' ? 'KKD' : ext;
      // причина: у последнего узла перед внешним
      if (r === i) cause = extCauseText(R, i);
      else cause = nodeCause(R, r) + (r >= R.N0 ? '' : '');
      if (r !== i) unit = nodeLabel(R, r, true);
      if (ext === 'OF' && r === i && k === K.BUNK) { st = 'BUNK'; cause = R.via[i] && R.via[i][0] === 'нет данных ОФ' ? 'Полные бункеры (нет данных ОФ за период)' : 'Полные бункеры: ОФ принимает меньше выработки дробления (простоев мельниц нет)'; }
      if (ext === 'CD') { st = 'KKD'; }
    } else {
      st = R.nodeStage[r] || 'MD'; cause = nodeCause(R, r); unit = nodeLabel(R, r, true);
      if (r < n && (k === K.MDCAP || k === K.SDCAP) && r === i) cause = m.D.PRI[m.pr[i] - 1];
    }
    if (c === 'manual') { st = R.nodeStage[i]; cause = m.D.PRI[m.pr[i] - 1]; unit = ''; }
    if (c === 'plan') { st = R.nodeStage[i]; cause = 'ППР участка (агрегат-источник в СПЭП не указан)'; unit = ''; }
    rootStage[i] = st; rootCause[i] = cause; rootUnit[i] = unit;
    rootKey[i] = (ext ? 'E|' + st + '|' + (r !== i ? unit + '|' : '') + cause : 'N|' + st + '|' + unit + '|' + cause) + (c === 'manual' ? '|M' : c === 'plan' ? '|P' : '');
    rootLabel[i] = (ext ? (CHAIN.STAGE[st] ? CHAIN.STAGE[st].short : st) + (r !== i && unit ? ' → ' + unit : '') + ' · ' : (unit ? unit + ' · ' : '')) + cause;
  }
  CH.der = { cat: cat, rootKey: rootKey, rootLabel: rootLabel, rootStage: rootStage, rootCause: rootCause, rootUnit: rootUnit, plan: plan };
  return CH.der;
}

/** Строки ЦД под фильтрами панели и порогом уверенности (ниже порога → ручная проверка).
 *  v3.27 · С4-5 · кнопка «Убрать плановые ремонты»: без собственных плановых ремонтов и цепочек, начинающихся с планового ремонта. */


var GLUE_GAP_SEC = 600;
var GLUE_COPY = ['ag','zo','ma','me','eq','vd','tp','pr','dp','sp','sv','sh','br','ow','gr','nt','ndp','nag','npr','nzo'];
var GLUE_KEY = ['ag','ma','me','eq','tp','vd','pr','dp'];
function glueModel(raw) {
  if (!raw.gp) return raw;
  var n = raw.n, i, g, q;
  /** Собрать модель из списка блоков [индекс записи-представителя, часы, окончание].
   *  Поля классификации берутся от представителя (самой ранней записи). */
  function pack(src, blocks) {
    var k = blocks.length, m = { n: k, D: src.D, d0: src.d0, src: src.src, glued: true, rawN: n };
    GLUE_COPY.forEach(function (f) { if (src[f]) m[f] = new Int32Array(k); });
    m.h = new Float64Array(k); m.day = new Int32Array(k); m.gp = new Int32Array(k);
    m.rep = new Int32Array(k);   // v3.3 · индекс записи-представителя в исходной (несклеенной) модели
    if (src.ts) { m.ts = new Float64Array(k); m.te = new Float64Array(k); }
    for (var p = 0; p < k; p++) {
      var b = blocks[p], r = b[0];
      GLUE_COPY.forEach(function (f) { if (m[f]) m[f][p] = src[f][r]; });
      m.h[p] = b[1]; m.day[p] = src.day[r]; m.gp[p] = src.gp[r]; m.rep[p] = src.rep ? src.rep[r] : r;
      if (src.ts) { m.ts[p] = src.ts[r]; m.te[p] = b[2]; }
    }
    return m;
  }
  /* --- проход 1: по «Идентификатору группы простоев» --- */
  var repOf = new Map(), hSum = new Map(), teMax = new Map(), loose = [];
  for (i = 0; i < n; i++) {
    g = raw.gp[i];
    if (!g) { loose.push(i); continue; }
    hSum.set(g, (hSum.get(g) || 0) + raw.h[i]);
    if (raw.ts) { var tm = teMax.get(g); if (tm == null || raw.te[i] > tm) teMax.set(g, raw.te[i]); }
    var r = repOf.get(g);
    if (r == null || (raw.ts ? raw.ts[i] < raw.ts[r] : raw.day[i] < raw.day[r])) repOf.set(g, i);
  }
  var reps = [];
  repOf.forEach(function (r, key) { reps.push([r, hSum.get(key), raw.ts ? teMax.get(key) : 0]); });
  loose.forEach(function (r) { reps.push([r, raw.h[r], raw.ts ? raw.te[r] : 0]); });
  reps.sort(function (a, b) { return raw.day[a[0]] - raw.day[b[0]] || a[0] - b[0]; });
  var m = pack(raw, reps);
  m.gluedById = m.n; m.stitched = 0;

  /* --- проход 2 (v3.2): дошивка по стыку времени поверх результата прохода 1 ---
     Блоки сортируются по ключу совпадения (первое поле ключа — агрегат), затем по
     времени начала; один линейный проход с накоплением в текущий открытый блок,
     поэтому объединение транзитивно (A→B→C — одно событие). Наложение интервалов
     считается стыком. Часы объединённого события — сумма часов входящих записей,
     а не разность te − ts: в выгрузке встречаются перекрытия. Сложность O(n log n). */
  if (m.ts && m.n > 1 && GLUE_GAP_SEC > 0) {           // v3.3 · допуск 0 = дошивка отключена (настройка 4.2.3)
    var b1 = m, kn = GLUE_KEY.length, ord = new Array(b1.n);
    for (i = 0; i < b1.n; i++) ord[i] = i;
    ord.sort(function (a, b) {
      for (var f = 0; f < kn; f++) { var d = b1[GLUE_KEY[f]][a] - b1[GLUE_KEY[f]][b]; if (d) return d; }
      return b1.ts[a] - b1.ts[b] || a - b;
    });
    var sameKey = function (a, b) { for (var f = 0; f < kn; f++) if (b1[GLUE_KEY[f]][a] !== b1[GLUE_KEY[f]][b]) return false; return true; };
    var blocks = [], cur = null;
    for (q = 0; q < ord.length; q++) {
      var j = ord[q];
      if (cur && sameKey(cur[0], j) && b1.ts[j] - cur[2] <= GLUE_GAP_SEC) {
        cur[1] += b1.h[j]; if (b1.te[j] > cur[2]) cur[2] = b1.te[j];
      } else { cur = [j, b1.h[j], b1.te[j]]; blocks.push(cur); }
    }
    blocks.sort(function (a, b) { return b1.day[a[0]] - b1.day[b[0]] || a[0] - b[0]; });
    m = pack(b1, blocks);
    m.gluedById = b1.n; m.stitched = b1.n - m.n;
  }
  finishModel(m);
  m.dayMax = raw.dayMax;
  return m;
}


export function buildGlue(m){return glueModel(m);}
export function computeChains(p,of,lv,kkd){
  MODELS={row:buildModel(p),glue:null};
  OFM=of?buildModel(of):null;
  LV=lv||null; KKD=kkd||null;
  CH.res=null; CH.der=null; CH.key=null;
  return chainDerived();
}
export { buildModel };

export function getModels(){return {row:MODELS.row, of:OFM};}

export function getChainMeta(){return {STAGE:CHAIN.STAGE, K:CHAIN.K, M:CHAIN.M};}
