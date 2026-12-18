import { State, Summary, money, notifications } from '../lib/engine'
import { Card, Bar, Stat, toneOf } from '../ui'
const LABEL = { healthy: 'Healthy: on track for your savings goal', caution: 'Caution: spending is rising and savings may be affected', risk: 'At risk: you are likely to miss your savings target' }
const BG = { green: 'bg-emerald-600', amber: 'bg-amber-500', red: 'bg-red-600' }
export default function Dashboard({ st, s, go }: { st: State; s: Summary; go: (t: string) => void }) {
  const p = st.profile, m = (n: number) => money(n, p.currency), tone = toneOf(s.status)
  const upcoming = st.bills.filter(b => !b.paid)
  return (
    <div className="space-y-4">
      <div className={`rounded-2xl p-5 text-white ${BG[tone]}`}>
        <div className="text-sm opacity-90">{LABEL[s.status]}</div>
        <div className="mt-2 text-4xl font-extrabold">{m(s.safeToSpend)}</div>
        <div className="text-sm opacity-90">safe to spend until payday, {m(s.dailyLimit)} a day for {s.daysLeft} days</div>
        <button onClick={() => go('afford')} className="mt-4 rounded-lg bg-white text-[#10231C] px-4 py-2 text-sm font-bold">Can I afford this?</button>
      </div>
      <Card><div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat label="Monthly income" value={m(p.income)} />
        <Stat label="Spent so far" value={m(s.totalSpent)} />
        <Stat label="Remaining budget" value={m(s.remainingBudget)} sub={`${m(s.unpaidEssentials)} still committed`} />
        <Stat label="Saved this cycle" value={m(s.saved)} sub={`target ${m(p.savingsTarget)}`} />
      </div></Card>
      <div className="grid sm:grid-cols-2 gap-4">
        <Card title="Savings target"><div className="flex justify-between text-sm mb-2"><span>{Math.round(s.savingsPct)}% achieved</span><span>{m(s.saved)} / {m(p.savingsTarget)}</span></div><Bar pct={s.savingsPct} tone={s.savingsPct >= 100 ? 'green' : tone} />
          <p className="mt-2 text-xs text-[#6B8277]">Projected savings this cycle: {m(s.projectedSavings)}</p></Card>
        <Card title="Flexible budget"><div className="flex justify-between text-sm mb-2"><span>{Math.round(s.flexPct)}% used</span><span>{m(s.flexRemaining)} left of {m(s.flexBudget)}</span></div><Bar pct={s.flexPct} tone={tone} />
          <p className="mt-2 text-xs text-[#6B8277]">About {m(s.weeklyLimit)} a week is safe to spend.</p></Card>
      </div>
      <Card title="Heads-up">{notifications(st, s).map((n, i) => <p key={i} className="text-sm py-1">{n}</p>)}{!p.notify && <p className="text-sm text-[#6B8277]">Notifications are off. Turn them on in Settings.</p>}</Card>
      <Card title="Upcoming bills and planned expenses">{upcoming.length === 0 ? <p className="text-sm text-[#6B8277]">No unpaid bills. Add them in the Budget Planner.</p> : upcoming.map(b => <div key={b.id} className="flex justify-between text-sm py-1"><span>{b.name} <span className="text-[#6B8277]">due {b.due}</span></span><span className="font-semibold">{m(b.amount)}</span></div>)}</Card>
    </div>)
}
