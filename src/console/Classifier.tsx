import { useMemo, useState } from "react";
import data from "../data/compare-class.json";

type Node = { id: string; parent: string | null; level: number; name: string; h: number; n: number };
const nodes = data.nodes as Node[];
const months = data.months as string[];
const monthly = data.monthly as Record<string, number[]>;
const byId = new Map(nodes.map((n) => [n.id, n]));
const kids = new Map<string | null, Node[]>();
for (const n of nodes) {
  const k = n.parent;
  if (!kids.has(k)) kids.set(k, []);
  kids.get(k)!.push(n);
}
for (const arr of kids.values()) arr.sort((a, b) => b.h - a.h);
const fmt = (n: number, d = 0) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (ym: string) => ym.slice(2).replace("-", ".");
const LVL = ["", "Тип", "Вид", "Причина", "Детальная причина"];
const total = nodes.filter((n) => !n.parent).reduce((s, n) => s + n.h, 0);

export default function Classifier() {
  const roots = kids.get(null) || [];
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(roots.map((r) => r.id)));
  const [sel, setSel] = useState<string>(roots[0]?.id || "");
  const toggle = (id: string) => {
    const s = new Set(expanded);
    if (s.has(id)) s.delete(id); else s.add(id);
    setExpanded(s);
  };
  const visible = useMemo(() => {
    const out: Node[] = [];
    const walk = (list: Node[]) => {
      for (const n of list) {
        out.push(n);
        if (expanded.has(n.id)) walk(kids.get(n.id) || []);
      }
    };
    walk(roots);
    return out;
  }, [expanded, roots]);
  const expandTo = (depth: number) => {
    setExpanded(new Set(nodes.filter((n) => n.level < depth && (kids.get(n.id) || []).length > 0).map((n) => n.id)));
  };
  const node = byId.get(sel) || roots[0];
  const vals = monthly[node?.id] || [];
  const max = Math.max(...vals, 1);
  const parent = node?.parent ? byId.get(node.parent) : null;
  const share = parent && parent.h ? (node.h / parent.h) * 100 : (node ? (node.h / total) * 100 : 0);
  const children = kids.get(node?.id || "") || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono">2.5 · анализ простоев</p>
          <h1 className="h2 mt-1">Дерево классификации простоев</h1>
          <p className="small muted">Тип → Вид → Причина → Детальная причина · {nodes.length} узлов · {fmt(total)} ч</p>
        </div>
        <span className="pill" title="видимых строк в дереве / всего узлов">строк: {fmt(visible.length)} из {fmt(nodes.length)}</span>
      </div>

      <div className="grid2" style={{ gridTemplateColumns: "1.35fr 1fr" }}>
        <div className="card">
          <div className="pad" style={{ paddingBottom: 0 }}>
            <div className="flex items-center justify-between">
              <p className="mono">дерево</p>
              <div className="flex gap-1">
                {[2, 3, 4].map((d) => (
                  <button key={d} className="btn btn-xs btn-ghost" onClick={() => expandTo(d)}>до L{d}</button>
                ))}
                <button className="btn btn-xs btn-ghost" onClick={() => setExpanded(new Set(nodes.filter((n) => (kids.get(n.id) || []).length > 0).map((n) => n.id)))}>всё</button>
                <button className="btn btn-xs btn-ghost" onClick={() => setExpanded(new Set())}>свернуть</button>
              </div>
            </div>
          </div>
          <div style={{ maxHeight: 560, overflow: "auto" }} className="mt-2">
            <table className="t">
              <thead><tr><th>Значение</th><th style={{ textAlign: "right" }}>Часы</th><th style={{ textAlign: "right" }}>Записей</th><th style={{ textAlign: "right" }}>Ср. длит., ч</th><th style={{ textAlign: "right" }}>Доля</th></tr></thead>
              <tbody>{visible.map((n) => {
                const hasKids = (kids.get(n.id) || []).length > 0;
                const isSel = n.id === sel;
                return (
                  <tr key={n.id} style={{ background: isSel ? "#fff4ee" : undefined, cursor: "pointer" }} onClick={() => setSel(n.id)}>
                    <td style={{ paddingLeft: 8 + (n.level - 1) * 16 }}>
                      {hasKids ? (
                        <button className="mono" style={{ width: 16, marginRight: 4 }} onClick={(e) => { e.stopPropagation(); toggle(n.id); }}>{expanded.has(n.id) ? "▾" : "▸"}</button>
                      ) : <span style={{ display: "inline-block", width: 20 }} />}
                      <span className="mono" style={{ fontSize: 9, color: "var(--color-mute)", marginRight: 6 }}>{LVL[n.level]}</span>
                      {n.name}
                    </td>
                    <td style={{ textAlign: "right" }}>{fmt(n.h)}</td>
                    <td style={{ textAlign: "right" }}>{fmt(n.n)}</td>
                    <td style={{ textAlign: "right" }}>{fmt(n.n ? n.h / n.n : 0, 2)}</td>
                    <td style={{ textAlign: "right" }}>{fmt((n.h / total) * 100, 1)} %</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <div className="card pad">
            <p className="mono">{node ? LVL[node.level] : ""}</p>
            <h3 className="h3 mt-1">{node?.name}</h3>
            <div className="flex gap-4 mt-3">
              <div><span className="mono">часы</span><div className="h3">{fmt(node?.h || 0)}</div></div>
              <div><span className="mono">записей</span><div className="h3">{fmt(node?.n || 0)}</div></div>
              <div><span className="mono">доля</span><div className="h3">{fmt(share, 1)} %</div></div>
            </div>
            <p className="small muted mt-2">{parent ? "Доля от родителя: " + parent.name : "Доля от всего объёма"}</p>
          </div>

          <div className="card pad">
            <p className="mono mb-2">2.5.1 · динамика по значению</p>
            <div className="flex items-end gap-1" style={{ height: 120 }}>
              {vals.map((v, i) => (
                <div key={i} className="flex-1" title={months[i] + " — " + fmt(v, 1) + " ч"} style={{ height: Math.max(2, (v / max) * 116), background: "var(--color-ink)" }} />
              ))}
            </div>
            <div className="flex justify-between mono mt-1"><span>{ru(months[0])}</span><span>{ru(months[Math.floor(months.length / 2)])}</span><span>{ru(months[months.length - 1])}</span></div>
          </div>

          {children.length > 0 && (
            <div className="card pad">
              <p className="mono mb-2">внутри · топ-5</p>
              {children.slice(0, 5).map((c) => (
                <div key={c.id} className="flex justify-between gap-3 small" style={{ cursor: "pointer" }} onClick={() => { setSel(c.id); const s = new Set(expanded); s.add(node!.id); setExpanded(s); }}>
                  <span>{c.name}</span><b>{fmt(c.h)} ч</b>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
