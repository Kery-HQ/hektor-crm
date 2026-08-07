"use client";

import { useMemo, useState } from "react";

/**
 * Sales targets: set a quarterly target per rep, record closed deals, and see
 * attainment against target.
 */

type Rep = { id: string; name: string; target: number; closed: number };

const START: Rep[] = [
  { id: "r1", name: "Amara Osei", target: 40000, closed: 31500 },
  { id: "r2", name: "Kai Lindqvist", target: 40000, closed: 42000 },
  { id: "r3", name: "Sena Vural", target: 25000, closed: 12000 },
  { id: "r4", name: "Rui Tavares", target: 25000, closed: 25000 },
];

const MIN_TARGET = 5000;

export default function TargetsPage() {
  const [reps, setReps] = useState<Rep[]>(START);
  const [amount, setAmount] = useState("");
  const [selected, setSelected] = useState("r1");
  const [history, setHistory] = useState<{ id: string; amount: number }[]>([]);

  const totals = useMemo(() => {
    const target = reps.reduce((s, r) => s + r.target, 0);
    const closed = reps.reduce((s, r) => s + r.closed, 0);
    return { target, closed, pct: target ? Math.round((closed / target) * 100) : 0 };
  }, [reps]);

  const atRisk = useMemo(() => reps.filter((r) => r.closed < r.target), [reps]);

  function setTarget(id: string, raw: string) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    setReps((rs) => rs.map((r) => (r.id === id ? { ...r, target: n } : r)));
  }

  function logDeal() {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) return;
    setReps((rs) => rs.map((r) => (r.id === selected ? { ...r, closed: r.closed + n } : r)));
    setHistory((h) => [...h, { id: selected, amount: n }]);
    setAmount("");
  }

  function undoLast() {
    const last = history[history.length - 1];
    if (!last) return;
    setReps((rs) => rs.map((r) => (r.id === last.id ? { ...r, closed: r.closed - last.amount } : r)));
    setHistory((h) => h.slice(0, -1));
  }

  const money = (n: number) => `$${n.toLocaleString()}`;
  const cell = "px-3 py-2 text-sm";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Quarterly targets</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Targets must be at least {money(MIN_TARGET)}. Reps below target are flagged as at risk.
      </p>

      <table className="mt-6 w-full border-collapse overflow-hidden rounded-xl border border-zinc-200">
        <thead className="bg-zinc-50">
          <tr>
            <th className={`${cell} text-left`}>Rep</th>
            <th className={`${cell} text-left`}>Target</th>
            <th className={`${cell} text-left`}>Closed</th>
            <th className={`${cell} text-left`}>Attainment</th>
            <th className={`${cell} text-left`}>Status</th>
          </tr>
        </thead>
        <tbody>
          {reps.map((r) => (
            <tr key={r.id} className="border-t border-zinc-100">
              <td className={cell}>{r.name}</td>
              <td className={cell}>
                <input
                  type="number"
                  value={r.target}
                  onChange={(e) => setTarget(r.id, e.target.value)}
                  className="w-28 rounded border border-zinc-300 px-2 py-1"
                />
              </td>
              <td className={cell}>{money(r.closed)}</td>
              <td className={cell}>{Math.round((r.closed / r.target) * 100)}%</td>
              <td className={cell}>{r.closed < r.target ? "At risk" : "On track"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-zinc-500">Rep</span>
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm">
            {reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-zinc-500">Deal amount</span>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-32 rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
        </label>
        <button type="button" onClick={logDeal} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white">Log deal</button>
        <button type="button" onClick={undoLast} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm">Undo last deal</button>
      </div>

      <div className="mt-8 rounded-xl border border-zinc-200 p-5 text-sm">
        <div className="flex justify-between"><span className="text-zinc-500">Total target</span><span>{money(totals.target)}</span></div>
        <div className="flex justify-between"><span className="text-zinc-500">Total closed</span><span>{money(totals.closed)}</span></div>
        <div className="flex justify-between font-semibold"><span>Attainment</span><span>{totals.pct}%</span></div>
        <div className="mt-2 text-zinc-500">Reps at risk: {atRisk.length}</div>
      </div>
    </div>
  );
}
