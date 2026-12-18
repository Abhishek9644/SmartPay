import { useState } from 'react'
import { State, goalPlan, iso, money } from '../lib/engine'
import { Card, Bar, Field, Num, inp, btn, uid } from '../ui'
export default function Goals({ st, set }: { st: State; set: (f: (s: State) => State) => void }) {
  const m = (n: number) => money(n, st.profile.currency)
  const [g, setG] = useState({ name: '', target: 0, saved: 0, deadline: iso(new Date(new Date().getFullYear() + 1, new Date().getMonth(), 1)), monthly: 0 })
  const upd = (id: string, patch: object) => set(x => ({ ...x, goals: x.goals.map(y => y.id === id ? { ...y, ...patch } : y) }))
  return (
    <div className="space-y-4">
      {st.goals.map(goal => { const p = goalPlan(goal)
        return <Card key={goal.id}><div className="flex justify-between"><h3 className="font-bold">{goal.name}</h3><button className="text-xs underline text-red-600" onClick={() => set(x => ({ ...x, goals: x.goals.filter(y => y.id !== goal.id) }))}>Delete</button></div>
          <div className="flex justify-between text-sm my-2"><span>{m(goal.saved)} of {m(goal.target)}</span><span>{Math.round(p.pct)}%</span></div><Bar pct={p.pct} tone={p.onTrack ? 'green' : 'amber'} />
          <div className="grid grid-cols-2 gap-2 text-sm mt-3"><div>Needed each month<br /><b>{m(p.required)}</b></div><div>Estimated finish<br /><b>{p.eta ? p.eta.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'Set a monthly contribution'}</b></div></div>
          {!p.onTrack && p.remaining > 0 && <p className="text-sm text-amber-700 dark:text-amber-400 mt-2">At this pace you will miss {goal.deadline}. Raise the monthly contribution to {m(p.required)}.</p>}
          <div className="grid grid-cols-2 gap-2 mt-3"><Field label="Saved so far"><Num v={goal.saved} on={n => upd(goal.id, { saved: n })} /></Field><Field label="Monthly contribution"><Num v={goal.monthly} on={n => upd(goal.id, { monthly: n })} /></Field></div></Card> })}
      <Card title="New goal"><div className="grid grid-cols-2 gap-3">
        <Field label="Name"><input className={inp} value={g.name} onChange={e => setG({ ...g, name: e.target.value })} /></Field><Field label="Target amount"><Num v={g.target} on={n => setG({ ...g, target: n })} /></Field>
        <Field label="Deadline"><input className={inp} type="date" value={g.deadline} onChange={e => setG({ ...g, deadline: e.target.value })} /></Field><Field label="Already saved"><Num v={g.saved} on={n => setG({ ...g, saved: n })} /></Field></div>
        <button className={btn + ' mt-3'} disabled={!g.name || g.target <= 0} onClick={() => { set(x => ({ ...x, goals: [...x.goals, { id: uid(), ...g }] })); setG({ ...g, name: '', target: 0, saved: 0 }) }}>Add goal</button></Card>
    </div>)
}
