import { useMemo, useState } from 'react'
import { State, Summary, Purchase, CATEGORIES, decide, iso, money } from '../lib/engine'
import { Card, Field, Num, inp, btn, uid } from '../ui'
const TONE = { safe: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950', risky: 'border-amber-500 bg-amber-50 dark:bg-amber-950', unsafe: 'border-red-500 bg-red-50 dark:bg-red-950' }
export default function Afford({ st, s, set }: { st: State; s: Summary; set: (f: (s: State) => State) => void }) {
  const m = (n: number) => money(n, st.profile.currency)
  const [pu, setPu] = useState<Purchase>({ name: 'Headphones', amount: 3000, category: 'Shopping', essential: false, recurring: false, date: iso(new Date()) })
  const [go, setGo] = useState(false), [off, setOff] = useState<Record<string, boolean>>({}), [done, setDone] = useState(false)
  const d = useMemo(() => decide(st, s, pu), [st, s, pu])
  const accepted = d.cuts.filter(c => !off[c.category]), acceptedTotal = accepted.reduce((a, c) => a + c.cut, 0)
  const savingsHit = Math.max(0, d.shortfall - acceptedTotal)
  const record = () => { set(x => ({ ...x, expenses: [{ id: uid(), amount: pu.amount, category: pu.category, date: pu.date, description: pu.name, method: 'UPI', essential: pu.essential, recurring: pu.recurring }, ...x.expenses],
    profile: { ...x.profile, catBudgets: Object.fromEntries(Object.entries(x.profile.catBudgets).map(([k, v]) => [k, v - (accepted.find(c => c.category === k)?.cut || 0)])) } })); setDone(true) }
  return (
    <div className="space-y-4">
      <Card title="Can I afford this?">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label="Item"><input className={inp} value={pu.name} onChange={e => { setPu({ ...pu, name: e.target.value }); setGo(false); setDone(false) }} /></Field>
          <Field label="Amount"><Num v={pu.amount} on={n => { setPu({ ...pu, amount: n }); setGo(false); setDone(false) }} /></Field>
          <Field label="Category"><select className={inp} value={pu.category} onChange={e => setPu({ ...pu, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Purchase date"><input className={inp} type="date" value={pu.date} onChange={e => setPu({ ...pu, date: e.target.value })} /></Field>
          <Field label="Type"><select className={inp} value={pu.essential ? 'e' : 'o'} onChange={e => setPu({ ...pu, essential: e.target.value === 'e' })}><option value="o">Optional</option><option value="e">Essential</option></select></Field>
          <Field label="Frequency"><select className={inp} value={pu.recurring ? 'r' : 'o'} onChange={e => setPu({ ...pu, recurring: e.target.value === 'r' })}><option value="o">One-time</option><option value="r">Recurring monthly</option></select></Field>
        </div>
        <button className={btn + ' mt-3'} disabled={pu.amount <= 0 || !pu.name} onClick={() => { setGo(true); setOff({}); setDone(false) }}>Check my decision</button>
      </Card>
      {go && <>
        <div className={`rounded-2xl border-2 p-4 ${TONE[d.verdict]}`}>
          <div className="text-xs font-semibold">{d.verdict === 'safe' ? 'Safe to buy' : d.verdict === 'risky' ? 'Risky for your savings' : 'Not affordable right now'}</div>
          <p className="mt-1 font-medium">{d.headline}</p><p className="mt-2 text-sm"><b>Recommendation:</b> {d.recommendation}</p></div>
        {d.options.length > 0 && <Card title="Your options">{d.options.map((o, i) => <div key={o.id} className={`py-2 border-t first:border-0 border-[#E3ECE6] dark:border-[#22352D] ${o.ok ? '' : 'opacity-50'}`}><div className="text-sm font-semibold">Option {i + 1}: {o.title}</div><div className="text-sm text-[#4E675C] dark:text-[#8FB0A0]">{o.detail}</div></div>)}</Card>}
        {d.cuts.length > 0 && <Card title="Suggested adjustments (never essentials)">
          {d.cuts.map(c => <label key={c.category} className="flex items-center justify-between py-1 text-sm"><span><input type="checkbox" className="mr-2" checked={!off[c.category]} onChange={e => setOff({ ...off, [c.category]: !e.target.checked })} />Reduce {c.category} by {m(c.cut)}</span><span className="text-[#6B8277]">{m((st.profile.catBudgets[c.category] || 0))} → {m((st.profile.catBudgets[c.category] || 0) - (off[c.category] ? 0 : c.cut))}</span></label>)}
          <p className="text-sm mt-2">Accepted cuts free {m(acceptedTotal)}. Savings this month would be <b>{m(st.profile.savingsTarget - savingsHit)}</b> of {m(st.profile.savingsTarget)}.</p>
          <button className={btn + ' mt-3'} disabled={done || d.verdict === 'unsafe'} onClick={record}>{done ? 'Purchase recorded' : 'Buy now: record purchase and apply cuts'}</button>
          {done && <p className="text-xs mt-2 text-[#6B8277]">Category budgets were lowered. Restore them in the Budget Planner whenever you like.</p>}</Card>}
        {d.verdict === 'safe' && <button className={btn} disabled={done} onClick={record}>{done ? 'Purchase recorded' : 'Record this purchase'}</button>}
        <Card title="How we got this number">{d.breakdown.map(([k, v]) => <div key={k} className={`flex justify-between text-sm py-0.5 ${k.startsWith('Safe') || k.startsWith('Available') ? 'font-bold border-t mt-1 pt-1 border-[#E3ECE6] dark:border-[#22352D]' : ''}`}><span>{k}</span><span>{m(v)}</span></div>)}
          <p className="text-xs text-[#6B8277] mt-2">Your bank balance is never treated as spendable. Essentials, bills and your savings target are reserved first, and each rupee is counted once.</p></Card></>}
    </div>)
}
