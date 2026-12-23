import { State, Profile, sample } from '../lib/engine'
import { Card, Field, Num, inp, ghost } from '../ui'
export default function Settings({ st, set, replace, dark, setDark, signOut }: { st: State; set: (f: (s: State) => State) => void; replace: (s: State) => void; dark: boolean; setDark: (b: boolean) => void; signOut?: () => void }) {
  const p = st.profile
  const up = (patch: Partial<Profile>) => set(x => ({ ...x, profile: { ...x.profile, ...patch } }))
  const num = (label: string, k: keyof Profile, hint?: string) => <Field label={label + (hint ? ` (${hint})` : '')}><Num v={p[k] as number} on={n => up({ [k]: n })} /></Field>
  return (
    <div className="space-y-4">
      <Card title="Financial profile"><div className="grid grid-cols-2 gap-3">
        {num('Monthly salary', 'income')}{num('Salary day', 'salaryDay', '1 to 28')}{num('Rent or EMI', 'rent')}{num('Living expenses', 'living', 'includes category budgets')}
        {num('Utilities and bills', 'utilities')}{num('Monthly savings target', 'savingsTarget')}{num('Emergency fund target', 'emergencyTarget')}{num('Bank balance', 'balance', 'what you hold today')}
        <Field label="Currency"><select className={inp} value={p.currency} onChange={e => up({ currency: e.target.value })}>{['INR', 'USD', 'EUR', 'GBP'].map(c => <option key={c}>{c}</option>)}</select></Field></div>
        <p className="text-sm mt-3">Flexible spending budget (calculated): <b>{p.income - p.rent - p.living - p.utilities - p.savingsTarget}</b></p></Card>
      <Card title="Preferences">
        <label className="flex items-center gap-2 text-sm py-1"><input type="checkbox" checked={dark} onChange={e => setDark(e.target.checked)} />Dark theme</label>
        <label className="flex items-center gap-2 text-sm py-1"><input type="checkbox" checked={p.notify} onChange={e => up({ notify: e.target.checked })} />Show spending alerts on the dashboard</label></Card>
      <p className="text-xs text-[#6B8277]">SmartSpend gives budgeting guidance from the numbers you enter. It is not financial, investment or tax advice.</p>
      <Card title="Data"><div className="flex gap-2 flex-wrap">
        <button className={ghost} onClick={() => confirm('Replace your data with sample data?') && replace(sample())}>Load sample data</button>
        <button className={ghost} onClick={() => confirm('Delete all expenses, bills and goals?') && set(x => ({ ...x, expenses: [], bills: [], goals: [], plans: [] }))}>Clear all records</button>
        {signOut && <button className={ghost} onClick={signOut}>Sign out</button>}</div></Card>
    </div>)
}
