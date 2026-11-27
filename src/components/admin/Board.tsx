"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { moveLead } from "@/app/admin/actions/leads";

export type Card = { id: number; status: string; company: string; detail: string; score: number; hot: boolean };

export default function Board({ columns, cards }: { columns: { id: string; label: string }[]; cards: Card[] }) {
  const [list, move] = useOptimistic(cards, (all, m: { id: number; status: string }) => all.map((c) => (c.id === m.id ? { ...c, status: m.status } : c)));
  const [, start] = useTransition();
  const [over, setOver] = useState("");
  const drop = (id: number, status: string) => {
    const card = list.find((c) => c.id === id);
    if (!card || card.status === status) return;
    if (status === "won" && !window.confirm(`Mark ${card.company} as won and create an order?`)) return;
    start(async () => { move({ id, status }); await moveLead(id, status); });
  };
  return (
    <div className="a-board">
      {columns.map((col) => (
        <section key={col.id} className={over === col.id ? "over" : ""} aria-label={col.label}
          onDragOver={(e) => { e.preventDefault(); setOver(col.id); }} onDragLeave={() => setOver("")}
          onDrop={(e) => { e.preventDefault(); setOver(""); drop(Number(e.dataTransfer.getData("text/plain")), col.id); }}>
          <h2>{col.label} <span>{list.filter((c) => c.status === col.id).length}</span></h2>
          {list.filter((c) => c.status === col.id).map((c) => (
            <article key={c.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}>
              <Link href={`/admin/leads/${c.id}`}>{c.company}</Link>
              <p>{c.detail}</p>
              <div><span className={c.hot ? "a-hot" : "a-muted"}>{c.hot ? "Hot · " : ""}{c.score}</span>
                <select aria-label={`Move ${c.company}`} value={c.status} onChange={(e) => drop(c.id, e.target.value)}>{columns.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              </div>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
