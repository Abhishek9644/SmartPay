import { useState } from 'react'
import { State, Expense, CATEGORIES, METHODS, iso, money } from '../lib/engine'
import { Card, Field, Num, inp, btn, ghost, uid } from '../ui'
const blank = (): Expense => ({ id: '', amount: 0, category: 'Food', date: iso(new Date()), description: '', method: 'UPI', essential: false, recurring: false })
export default function Expenses({ st, set }: { st: State; set: (f: (s: State) => State) => void }) {
  const [f, setF] = useState<Expense>(blank()), [q, setQ] = useState(''), [cat, setCat] = useState('')
  const m = (n: number) => money(n, st.profile.currency)
  const save = () => { if (f.amount <= 0) return; set(s => ({ ...s, expenses: f.id ? s.expenses.map(e => e.id === f.id ? f : e) : [{ ...f, id: uid() }, ...s.expenses] })); setF(blank()) }
  const rows = st.expenses.filter(e => (!cat || e.category === cat) && (e.description + e.category).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="space-y-4">
      <Card title={f.id ? 'Edit expense' : 'Add expense'}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="Amount"><Num v={f.amount} on={n => setF({ ...f, amount: n })} /></Field>
          <Field label="Category"><select className={inp} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Date"><input className={inp} type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Payment method"><select className={inp} value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{METHODS.map(c => <option key={c}>{c}</option>)}</select></Field>
          <div className="col-span-2"><Field label="Description"><input className={inp} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Field></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.essential} onChange={e => setF({ ...f, essential: e.target.checked })} />Essential</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.recurring} onChange={e => setF({ ...f, recurring: e.target.checked })} />Recurring</label>
        </div>
        <div className="mt-3 flex gap-2"><button className={btn} onClick={save} disabled={f.amount <= 0}>{f.id ? 'Save changes' : 'Add expense'}</button>{f.id && <button className={ghost} onClick={() => setF(blank())}>Cancel</button>}</div>
      </Card>
      <Card title={`Expenses (${rows.length})`}>
        <div className="flex gap-2 mb-3"><input className={inp} placeholder="Search expenses" value={q} onChange={e => setQ(e.target.value)} />
          <select className={inp + ' max-w-40'} value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
        {rows.length === 0 && <p className="text-sm text-[#6B8277]">No expenses match. Add one above.</p>}
        {rows.map(e => <div key={e.id} className="flex items-center justify-between gap-2 py-2 border-t border-[#E3ECE6] dark:border-[#22352D] text-sm">
          <div><div className="font-medium">{e.description || e.category}</div><div className="text-xs text-[#6B8277]">{e.date} · {e.category} · {e.method} · {e.essential ? 'essential' : 'optional'}{e.recurring ? ' · recurring' : ''}</div></div>
          <div className="flex items-center gap-2"><span className="font-semibold">{m(e.amount)}</span>
            <button className="text-xs underline" onClick={() => setF(e)}>Edit</button>
            <button className="text-xs underline text-red-600" onClick={() => confirm('Delete this expense?') && set(s => ({ ...s, expenses: s.expenses.filter(x => x.id !== e.id) }))}>Delete</button></div></div>)}
      </Card>
    </div>)
}
