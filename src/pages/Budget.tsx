import { useState } from 'react'
import { State, Summary, money, recoveryPlans, iso } from '../lib/engine'
import { Card, Bar, Field, Num, inp, btn, ghost, uid } from '../ui'
export default function Budget({ st, s, set }: { st: State; s: Summary; set: (f: (s: State) => State) => void }) {
  const p = st.profile, m = (n: number) => money(n, p.currency)
  const [short, setShort] = useState(Math.max(0, Math.round(p.savingsTarget - s.projectedSavings)))
  const [bill, setBill] = useState({ name: '', amount: 0, due: iso(s.next) })
  const rec = recoveryPlans(p, short)
  const setCat = (k: string, v: number) => set(x => ({ ...x, profile: { ...x.profile, catBudgets: { ...x.profile.catBudgets, [k]: v } } }))
  return (
    <div className="space-y-4">
      <Card title="Planned vs actual">
        {Object.entries(p.catBudgets).map(([k, b]) => { const a = s.catSpent[k] || 0, pct = b ? (a / b) * 100 : 0
          return <div key={k} className="py-2"><div className="flex justify-between text-sm"><span>{k} {a > b && <b className="text-red-600">over by {m(a - b)}</b>}{a <= b && pct >= 80 && <b className="text-amber-600">near limit</b>}</span><span>{m(a)} / <input className="w-20 bg-transparent border-b text-right" type="number" value={b} onChange={e => setCat(k, Number(e.target.value))} aria-label={`${k} budget`} /></span></div><Bar pct={pct} tone={a > b ? 'red' : pct >= 80 ? 'amber' : 'green'} /></div> })}
        <div className="mt-3 text-sm">Essentials: {m(s.essentialSpent)} spent, {m(s.unpaidEssentials)} still to pay. Safe to spend per week: <b>{m(s.weeklyLimit)}</b>.</div>
        <p className="mt-2 text-xs text-[#6B8277]">Category budgets are carved out of your living budget. Unused amounts are never counted as savings until you record a Savings expense.</p>
      </Card>
      <Card title="Bills and planned expenses">
        {st.bills.map(b => <div key={b.id} className="flex justify-between items-center text-sm py-1"><span className={b.paid ? 'line-through opacity-60' : ''}>{b.name} · {b.due}</span><span className="flex gap-3 items-center">{m(b.amount)}
          <button className="underline text-xs" onClick={() => set(x => ({ ...x, bills: x.bills.map(y => y.id === b.id ? { ...y, paid: !y.paid } : y) }))}>{b.paid ? 'Mark unpaid' : 'Mark paid'}</button>
          <button className="underline text-xs text-red-600" onClick={() => set(x => ({ ...x, bills: x.bills.filter(y => y.id !== b.id) }))}>Remove</button></span></div>)}
        <div className="grid grid-cols-3 gap-2 mt-3"><input className={inp} placeholder="Bill name" value={bill.name} onChange={e => setBill({ ...bill, name: e.target.value })} /><Num v={bill.amount} on={n => setBill({ ...bill, amount: n })} /><input className={inp} type="date" value={bill.due} onChange={e => setBill({ ...bill, due: e.target.value })} /></div>
        <button className={btn + ' mt-2'} disabled={!bill.name || bill.amount <= 0} onClick={() => { set(x => ({ ...x, bills: [...x.bills, { id: uid(), paid: false, ...bill }] })); setBill({ ...bill, name: '', amount: 0 }) }}>Add bill</button>
      </Card>
      <Card title="Savings recovery planner">
        <Field label={`Savings shortfall (target ${m(p.savingsTarget)})`}><Num v={short} on={setShort} /></Field>
        <table className="w-full text-sm mt-3"><thead className="text-left text-xs text-[#6B8277]"><tr><th>Period</th><th>Extra a month</th><th>Flexible budget after</th><th /></tr></thead><tbody>
          {rec.plans.map(r => <tr key={r.months} className="border-t border-[#E3ECE6] dark:border-[#22352D]"><td className="py-2">{r.months} {r.months === 1 ? 'month' : 'months'}</td><td>{m(r.extra)}</td><td className={r.affordable ? '' : 'text-red-600'}>{r.affordable ? m(r.flexAfter) : 'Not affordable'}</td>
            <td><button className={ghost} disabled={!r.affordable || short <= 0} onClick={() => set(x => ({ ...x, plans: [...x.plans, { id: uid(), months: r.months, extra: r.extra, from: iso(new Date()) }] }))}>Save plan</button></td></tr>)}</tbody></table>
        {rec.advice && <p className="text-sm mt-2 text-amber-700 dark:text-amber-400">{rec.advice}</p>}
        {st.plans.map(pl => <div key={pl.id} className="flex justify-between text-sm mt-2 border-t pt-2 border-[#E3ECE6] dark:border-[#22352D]"><span>Saved plan: {m(pl.extra)} extra a month for {pl.months} months, from {pl.from}</span><button className="underline text-xs text-red-600" onClick={() => set(x => ({ ...x, plans: x.plans.filter(y => y.id !== pl.id) }))}>Remove</button></div>)}
      </Card>
    </div>)
}
