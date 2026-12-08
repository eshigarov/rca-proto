import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";
const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildGlue(buildModel(raw.p));
const EXCL = /^\s*неплановая\s+остановка\s+смежного\s+оборудования/i;
const grp = (g) => { const s=(g||"").toLowerCase(); return /крупного/.test(s)?1:/среднего|мелкого/.test(s)?2:3; };
const blockOf = (i) => {
  const zon = m.D.ZON[m.zo[i]-1] || "";
  if (/^\s*смежник/i.test(zon)) return 0;
  if (/^\s*энергетик/i.test(zon)) return 4;
  return grp(m.D.GRP[m.gr[i]]);
};
const dayDate = (d) => new Date(m.d0.getTime() + d*86400000);
const dow = (d) => (dayDate(d).getUTCDay()+6)%7;
const weekStart = (d) => d - dow(d);
const lastWeek = weekStart(m.dayMax);
const firstWeek = weekStart(0);
const weeks = [];
for (let w=firstWeek; w<=lastWeek; w+=7) weeks.push(w);
const W = new Map(); // w0|block|key
const Y = new Map(); // year|block|key
const P = new Map(); // w0|block|key previous
const keyOf = (i) => m.ag[i]+"|"+(m.ma[i]||0)+"|"+"|"+(m.me[i]||0)+"|"+m.pr[i];
for (let i=0;i<m.n;i++){
  if (m.tp[i]!==m.tehnpCode) continue;
  if (EXCL.test(m.D.PRI[m.pr[i]-1]||"")) continue;
  const b=blockOf(i); if (!b) continue;
  const d=m.day[i], w=weekStart(d), k=keyOf(i);
  const get=(map,key,init)=>{ let e=map.get(key); if(!e){e=init();map.set(key,e);} return e; };
  const e=get(W,w+"|"+b+"|"+k,()=>({h:0,n:0,hP:0,nP:0,eq:{},sp:{},ids:[]}));
  e.h+=m.h[i]; e.n++; e.ids.push(i);
  e.eq[m.eq[i]]=(e.eq[m.eq[i]]||0)+m.h[i];
  e.sp[m.sp[i]]=(e.sp[m.sp[i]]||0)+m.h[i];
  const pe=get(W,(w-7)+"|"+b+"|"+k,()=>({h:0,n:0,hP:0,nP:0,eq:{},sp:{},ids:[]}));
  pe.hP+=m.h[i]; pe.nP++;
  const y=dayDate(d).getUTCFullYear();
  const ye=get(Y,y+"|"+b+"|"+k,()=>({h:0,n:0}));
  ye.h+=m.h[i]; ye.n++;
}
const top=(o)=>{let b=0,bh=-1;for(const q in o){if(o[q]>bh){bh=o[q];b=+q;}}return b;};
const cases=JSON.parse(fs.readFileSync(new URL("../src/data/rca-real.json",import.meta.url)));
const norm=s=>String(s||"").replace(/\s+/g," ").trim().toLowerCase();
const rcaStatus=(agg,pri)=>{ const c=(cases.cases||[]).find(x=>norm(x.agg)===norm(agg)&&norm(x.cat)===norm(pri)); return c? (c.status==="Закрыт"?"разобран":"в разборе") : "нет разбора"; };
const blocks=[{id:1,name:"ККД",note:"дробилки крупного дробления"},{id:3,name:"Конвейеры",note:"тракты подачи, возврата и приёма, СМ-19 / СМ-20, новый корпус"},{id:2,name:"КСМД",note:"дробилки среднего и мелкого дробления"},{id:4,name:"Энергетики",note:"зона ответственности «Энергетики»"}];
const out={weeks:weeks.map(w=>({w0:w,label:dayDate(w).toLocaleDateString("ru-RU",{day:"2-digit",month:"2-digit"})+"–"+dayDate(Math.min(m.dayMax,w+6)).toLocaleDateString("ru-RU",{day:"2-digit",month:"2-digit"})})),zones:{}};
for(const z of [{id:"kc",name:"ККД и конвейеры",blocks:[1,3]},{id:"ksmd",name:"КСМД",blocks:[2]},{id:"en",name:"Энергетики",blocks:[4]}]){
  out.zones[z.id]={id:z.id,name:z.name,blocks:[]};
  for(const bid of z.blocks){
    const b=blocks.find(x=>x.id===bid);
    const bw=[];
    for(const w of weeks){
      const rows=[]; let th=0,tn=0;
      for(const [key,e] of W){ const [ww,bb,kk]=key.split("|"); if(+ww!==w||+bb!==bid||e.n===0) continue; th+=e.h;tn+=e.n;
        const [ag,ma,me,pr]=kk.split("|").map(Number);
        const y=dayDate(w).getUTCFullYear(); const ye=Y.get(y+"|"+bid+"|"+kk)||{h:0,n:0};
        rows.push({agg:m.D.AGG[ag-1],ma:ma?m.D.MAC[ma-1]:"",me:me?m.D.MEC[me-1]:"",pr:m.D.PRI[pr-1],h:+e.h.toFixed(2),n:e.n,prev:+e.hP.toFixed(2),ytd:+ye.h.toFixed(1),repeats:ye.n,status:rcaStatus(m.D.AGG[ag-1],m.D.PRI[pr-1]),eq:top(e.eq)?m.D.EQU[top(e.eq)-1]:"",sp:top(e.sp)?m.D.SPR[top(e.sp)-1]:""});
      }
      rows.sort((a,c)=>c.h-a.h||c.n-a.n);
      const topH=rows.slice(0,5).reduce((s,x)=>s+x.h,0);
      bw.push({w0:w,totalH:+th.toFixed(1),totalN:tn,rows:rows.slice(0,5),topShare:th?Math.round(topH/th*100):0});
    }
    out.zones[z.id].blocks.push({id:b.id,name:b.name,note:b.note,weeks:bw});
  }
}
fs.writeFileSync(new URL("../src/data/s31.json",import.meta.url),JSON.stringify(out));
const wk=out.zones.kc.blocks[0].weeks.find(x=>x.w0===628);
console.log("weeks",weeks.length,"kkd",wk&&wk.totalH,wk&&wk.totalN,"conv",out.zones.kc.blocks[1].weeks.find(x=>x.w0===628)?.totalH);
console.log("size",fs.statSync(new URL("../src/data/s31.json",import.meta.url)).size);
