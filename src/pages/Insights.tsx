import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { State, Summary, money } from '../lib/engine'
import { Card } from '../ui'
const COLORS = ['#0E9F6E', '#D99A0B', '#3B82A0', '#B45FA3', '#D64545', '#6B8277', '#8AB84A', '#E07A3F']
export default function Insights({ st, s }: { st: State; s: Summary }) {
  const m = (n: number) => money(n, st.profile.currency)
  const data = Object.entries(s.catSpent).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const over = Object.entries(st.profile.catBudgets).filter(([k, b]) => (s.catSpent[k] || 0) > b)
  return (
    <div className="space-y-4">
      <Card title="Where this cycle's money went">
        {data.length === 0 ? <p className="text-sm text-[#6B8277]">Add expenses to see your spending mix.</p> :
          <div className="h-64"><ResponsiveContainer><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>{data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={(v: number) => m(v)} /></PieChart></ResponsiveContainer></div>}
        {data.map((d, i) => <div key={d.name} className="flex justify-between text-sm py-0.5"><span><span className="inline-block w-2.5 h-2.5 rounded-full mr-2" style={{ background: COLORS[i % COLORS.length] }} />{d.name}</span><span>{m(d.value)}</span></div>)}
      </Card>
      <Card title="What stands out">
        <ul className="text-sm space-y-2 list-disc pl-5">
          {data[0] && <li>{data[0].name} is your biggest category at {m(data[0].value)}.</li>}
          {over.length ? over.map(([k, b]) => <li key={k}>{k} is over its {m(b)} budget by {m((s.catSpent[k] || 0) - b)}.</li>) : <li>No category is over budget.</li>}
          <li>Optional spending so far: {m(s.optionalSpent)}. Essentials: {m(s.essentialSpent)}.</li>
          <li>You are projected to save {m(s.projectedSavings)} against a {m(st.profile.savingsTarget)} target.</li>
          <li>Emergency fund target: {m(st.profile.emergencyTarget)}, which is {Math.ceil(st.profile.emergencyTarget / Math.max(1, st.profile.savingsTarget))} months at your current savings rate.</li>
        </ul></Card>
    </div>)
}
