// Deterministic financial engine. No AI, no network: every number shown in the app comes from here.
export type Profile = {
  income: number; salaryDay: number; rent: number; living: number; utilities: number
  savingsTarget: number; emergencyTarget: number; balance: number; currency: string; notify: boolean
  /** Discretionary allowances that sit inside the living budget (e.g. eating out). Cuttable. */
  catBudgets: Record<string, number>
}
export type Expense = { id: string; amount: number; category: string; date: string; description: string; method: string; essential: boolean; recurring: boolean }
export type Bill = { id: string; name: string; amount: number; due: string; paid: boolean }
export type Goal = { id: string; name: string; target: number; saved: number; deadline: string; monthly: number }
export type Plan = { id: string; months: number; extra: number; from: string }
export type State = { profile: Profile; expenses: Expense[]; bills: Bill[]; goals: Goal[]; plans: Plan[] }
export type Status = 'healthy' | 'caution' | 'risk'

export const CATEGORIES = ['Rent','Groceries','Food','Transport','Utilities','Shopping','Entertainment','Healthcare','Education','Travel','EMI / Debt','Savings','Other']
export const METHODS = ['UPI','Card','Cash','Bank transfer']
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const money = (n: number, cur = 'INR') => new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : undefined, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Math.round(n))
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const DAY = 864e5

export function cycle(today: Date, salaryDay: number) {
  const day = Math.min(28, Math.max(1, salaryDay))
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  let start = new Date(t.getFullYear(), t.getMonth(), day)
  if (start > t) start = new Date(t.getFullYear(), t.getMonth() - 1, day)
  const next = new Date(start.getFullYear(), start.getMonth() + 1, day)
  const totalDays = Math.round((+next - +start) / DAY)
  const daysLeft = Math.max(1, Math.round((+next - +t) / DAY))
  return { start, next, totalDays, daysLeft, elapsed: totalDays - daysLeft }
}

export function flexBudgetOf(p: Profile) { return p.income - p.rent - p.living - p.utilities - p.savingsTarget }

export function summarize(st: State, today = new Date()) {
  const p = st.profile
  const c = cycle(today, p.salaryDay)
  const s0 = iso(c.start), s1 = iso(c.next)
  const ex = st.expenses.filter(e => e.date >= s0 && e.date < s1)
  const saved = sum(ex.filter(e => e.category === 'Savings').map(e => e.amount))
  const spend = ex.filter(e => e.category !== 'Savings')
  const essentialSpent = sum(spend.filter(e => e.essential).map(e => e.amount))
  const optionalSpent = sum(spend.filter(e => !e.essential).map(e => e.amount))
  const catSpent: Record<string, number> = {}
  spend.forEach(e => { catSpent[e.category] = (catSpent[e.category] || 0) + e.amount })
  // Optional spending first uses its category allowance (already inside the living budget); only the excess hits the flexible budget.
  const optByCat: Record<string, number> = {}
  spend.filter(e => !e.essential).forEach(e => { optByCat[e.category] = (optByCat[e.category] || 0) + e.amount })
  const within = sum(Object.entries(optByCat).map(([k, v]) => Math.min(v, p.catBudgets[k] || 0)))
  const over = optionalSpent - within
  const committed = p.rent + p.living + p.utilities
  const essentialOverrun = Math.max(0, essentialSpent - Math.max(0, committed - sum(Object.values(p.catBudgets))))
  const flexBudget = flexBudgetOf(p)
  const flexSpent = over + essentialOverrun
  const flexRemaining = flexBudget - flexSpent
  const unpaidEssentials = Math.max(0, committed - essentialSpent - within)
  const unpaidBills = sum(st.bills.filter(b => !b.paid && b.due < s1).map(b => b.amount))
  const remainingSavings = Math.max(0, p.savingsTarget - saved)
  // Money reserved once each: unpaid essentials, unpaid bills, remaining savings target.
  const availableCash = p.balance - unpaidEssentials - unpaidBills - remainingSavings
  const safeToSpend = Math.max(0, Math.min(flexRemaining, availableCash))
  const projectedFlexSpent = c.elapsed >= 5 ? (flexSpent / c.elapsed) * c.totalDays : flexSpent
  const pct = flexBudget > 0 ? flexSpent / flexBudget : flexSpent > 0 ? 2 : 0
  let status: Status = 'healthy'
  if (pct >= 0.8 || (c.elapsed >= 5 && projectedFlexSpent > flexBudget)) status = 'caution'
  if (flexRemaining < 0 || availableCash < 0) status = 'risk'
  const projectedSavings = p.savingsTarget + Math.min(0, flexRemaining)
  return {
    ...c, committed, flexBudget, flexSpent, flexRemaining, essentialSpent, optionalSpent, saved, catSpent, optByCat,
    unpaidEssentials, unpaidBills, remainingSavings, availableCash, safeToSpend, dailyLimit: safeToSpend / c.daysLeft,
    weeklyLimit: safeToSpend / Math.max(1, c.daysLeft / 7), remainingBudget: flexRemaining + unpaidEssentials,
    totalSpent: essentialSpent + optionalSpent, savingsPct: p.savingsTarget > 0 ? (saved / p.savingsTarget) * 100 : 100,
    flexPct: pct * 100, projectedSavings, status,
  }
}
export type Summary = ReturnType<typeof summarize>

export function notifications(st: State, s: Summary): string[] {
  const p = st.profile, m = (n: number) => money(n, p.currency), out: string[] = []
  if (!p.notify) return out
  if (s.flexPct >= 80) out.push(`You have used ${Math.round(s.flexPct)}% of your flexible budget, with ${s.daysLeft} days left until payday.`)
  if (s.projectedSavings < p.savingsTarget) out.push(`Your current spending may cause you to miss your ${m(p.savingsTarget)} savings goal. Cutting ${m(p.savingsTarget - s.projectedSavings)} of discretionary spending gets you back on track.`)
  if (out.length < 3) out.push(`You can safely spend ${m(s.dailyLimit)} today if you keep to your budget.`)
  return out.slice(0, 3)
}

export type Purchase = { name: string; amount: number; category: string; essential: boolean; recurring: boolean; date: string }
export type Option = { id: string; title: string; detail: string; savingsAfter: number; ok: boolean }
export type Cut = { category: string; cut: number }
export type Decision = {
  verdict: 'safe' | 'risky' | 'unsafe'; headline: string; shortfall: number; cuts: Cut[]; cutsTotal: number
  options: Option[]; recommendation: string; breakdown: [string, number][]
}

/** Share of an unspent category allowance we are willing to suggest cutting. Essentials are never touched. */
export const CUT_SHARE = 0.6

export function decide(st: State, s: Summary, pu: Purchase): Decision {
  const p = st.profile, m = (n: number) => money(n, p.currency)
  const nextCycle = pu.date >= iso(s.next)
  const safe = nextCycle ? s.flexBudget : s.safeToSpend
  const shortfall = Math.max(0, pu.amount - safe)
  const cash = nextCycle ? Infinity : s.availableCash
  const cuts: Cut[] = Object.entries(p.catBudgets)
    .map(([category, b]) => ({ category, cut: Math.floor(Math.max(0, b - (s.optByCat[category] || 0)) * CUT_SHARE) }))
    .filter(c => c.cut > 0).sort((a, b) => b.cut - a.cut)
  const cutsTotal = sum(cuts.map(c => c.cut))
  const breakdown: [string, number][] = [
    ['Bank balance you entered', p.balance], ['Reserved: unpaid essentials', -s.unpaidEssentials],
    ['Reserved: unpaid bills', -s.unpaidBills], ['Reserved: savings still to set aside', -s.remainingSavings],
    ['Available cash', s.availableCash], ['Flexible budget left this cycle', s.flexRemaining],
    ['Safe to spend (lower of the two)', s.safeToSpend],
  ]
  const unit = pu.recurring ? ' per month' : ''
  if (shortfall === 0) {
    return { verdict: 'safe', shortfall, cuts: [], cutsTotal, options: [], breakdown,
      headline: `${pu.name} costs ${m(pu.amount)}${unit}. Your safe-to-spend amount is ${m(safe)}, so this fits without touching your ${m(p.savingsTarget)} savings target.`,
      recommendation: `Go ahead. After this you will still have ${m(safe - pu.amount)} safe to spend.` }
  }
  const options: Option[] = []
  if (!pu.essential) options.push({ id: 'delay', title: 'Delay until next month', detail: `Next cycle's flexible budget is ${m(s.flexBudget)}${pu.amount <= s.flexBudget ? ', which covers it.' : ', which still would not cover it alone.'}`, savingsAfter: p.savingsTarget, ok: true })
  const fix = Math.min(shortfall, cutsTotal)
  options.push({ id: 'cut', title: `Buy now and cut ${m(fix)} of discretionary spending`, detail: cutsTotal >= shortfall ? `Your savings target of ${m(p.savingsTarget)} stays intact.` : `Cuts only cover part of it; ${m(shortfall - cutsTotal)} would still reduce savings.`, savingsAfter: p.savingsTarget - Math.max(0, shortfall - cutsTotal), ok: cash >= pu.amount })
  options.push({ id: 'savings', title: 'Buy now and adjust your savings plan', detail: `You would save ${m(Math.max(0, p.savingsTarget - shortfall))} instead of ${m(p.savingsTarget)}, a ${m(shortfall)} shortfall to recover later.`, savingsAfter: p.savingsTarget - shortfall, ok: cash >= pu.amount })
  if (!pu.recurring) {
    const per = Math.ceil(pu.amount / 3), fits = per <= s.flexBudget
    options.push({ id: 'emi', title: 'Pay in 3 installments', detail: `${m(per)} a month for 3 months. ${fits ? 'Fits your future flexible budget' : 'Does not fit your flexible budget'}; only valid if there are no fees or interest.`, savingsAfter: p.savingsTarget, ok: fits })
  }
  let verdict: Decision['verdict'] = cash < pu.amount ? 'unsafe' : 'risky'
  let recommendation: string
  if (cash < pu.amount) recommendation = `Not now. After reserving money for essentials, bills and savings, you only have ${m(Math.max(0, s.availableCash))} available.${pu.essential ? ' Since this is essential, look for a cheaper option or part-payment.' : ' Delay it or pay in installments.'}`
  else if (cutsTotal >= shortfall) recommendation = `Buy now only if you accept cutting ${m(shortfall)} from discretionary categories. That protects your savings target.${pu.essential ? '' : ' Delaying is the safest choice.'}`
  else if (pu.essential) recommendation = `This is essential, so buy it, and expect savings to fall short by ${m(shortfall - cutsTotal)} this cycle. Use the recovery planner to catch up.`
  else recommendation = `Delay this purchase. Cuts cannot cover the ${m(shortfall)} gap without hurting savings.`
  return { verdict, shortfall, cuts, cutsTotal, options, recommendation, breakdown,
    headline: `${pu.name} costs ${m(pu.amount)}${unit}, but your safe-to-spend amount is only ${m(safe)}. Buying now would put your ${m(p.savingsTarget)} savings target at risk by ${m(shortfall)}.` }
}

export function recoveryPlans(p: Profile, shortfall: number) {
  const flex = Math.max(0, flexBudgetOf(p))
  const plans = [1, 2, 3, 6].map(months => {
    const extra = Math.ceil(shortfall / months)
    return { months, extra, affordable: extra <= flex, newMonthlySavings: p.savingsTarget + extra, flexAfter: flex - extra }
  })
  const best = plans.find(x => x.affordable)
  let advice = ''
  if (shortfall <= 0) advice = 'No shortfall to recover.'
  else if (!best) advice = flex > 0
    ? `None of these fit. You would need about ${Math.ceil(shortfall / flex)} months, or lower your savings target.`
    : 'Your income has no room for extra savings right now. Lower your savings target or cut recurring costs.'
  return { plans, advice, flex }
}

export function goalPlan(g: Goal, today = new Date()) {
  const remaining = Math.max(0, g.target - g.saved)
  const d = new Date(g.deadline)
  const months = Math.max(1, (d.getFullYear() - today.getFullYear()) * 12 + d.getMonth() - today.getMonth())
  const required = Math.ceil(remaining / months)
  let eta: Date | null = null
  if (remaining === 0) eta = today
  else if (g.monthly > 0) { eta = new Date(today.getFullYear(), today.getMonth() + Math.ceil(remaining / g.monthly), today.getDate()) }
  return { remaining, months, required, pct: g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0, eta, onTrack: eta !== null && eta <= d }
}

export function sample(today = new Date()): State {
  const c = cycle(today, 1), d = (n: number) => iso(new Date(c.start.getFullYear(), c.start.getMonth(), c.start.getDate() + Math.min(n, c.elapsed)))
  const e = (id: string, amount: number, category: string, n: number, description: string, essential: boolean, method = 'UPI', recurring = false): Expense => ({ id, amount, category, date: d(n), description, method, essential, recurring })
  return {
    profile: { income: 22000, salaryDay: 1, rent: 8000, living: 8000, utilities: 0, savingsTarget: 5000, emergencyTarget: 100000, balance: 22000, currency: 'INR', notify: true, catBudgets: { Food: 2000, Entertainment: 1000, Shopping: 1000 } },
    expenses: [e('1', 8000, 'Rent', 0, 'Monthly rent', true, 'Bank transfer', true), e('2', 1800, 'Groceries', 1, 'Weekly groceries', true), e('3', 450, 'Transport', 2, 'Metro card', true), e('4', 350, 'Food', 2, 'Dinner out', false), e('5', 300, 'Entertainment', 3, 'Movie', false, 'Card')],
    bills: [{ id: 'b1', name: 'Phone recharge', amount: 400, due: iso(new Date(c.next.getFullYear(), c.next.getMonth(), 0)), paid: false }],
    goals: [{ id: 'g1', name: 'Emergency fund', target: 100000, saved: 12000, deadline: iso(new Date(today.getFullYear() + 2, today.getMonth(), 1)), monthly: 3000 }, { id: 'g2', name: 'Laptop', target: 70000, saved: 8000, deadline: iso(new Date(today.getFullYear() + 1, today.getMonth(), 1)), monthly: 2000 }],
    plans: [],
  }
}
