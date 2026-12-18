import { describe, it, expect } from 'vitest'
import { summarize, decide, recoveryPlans, goalPlan, cycle, flexBudgetOf, type State, type Purchase } from './engine'

const T = new Date(2026, 11, 17) // 17 Dec 2026, salary day 1
const base = (over: Partial<State['profile']> = {}): State => ({
  profile: { income: 22000, salaryDay: 1, rent: 8000, living: 8000, utilities: 0, savingsTarget: 5000, emergencyTarget: 100000, balance: 22000, currency: 'INR', notify: true, catBudgets: { Food: 2000, Entertainment: 1000, Shopping: 1000 }, ...over },
  expenses: [], bills: [], goals: [], plans: [],
})
const buy = (amount: number, o: Partial<Purchase> = {}): Purchase => ({ name: 'Headphones', amount, category: 'Shopping', essential: false, recurring: false, date: '2026-12-17', ...o })

describe('profile maths', () => {
  it('derives the flexible budget (22000-8000-8000-5000 = 1000)', () => expect(flexBudgetOf(base().profile)).toBe(1000))
  it('computes the pay cycle and days to salary', () => { const c = cycle(T, 1); expect(c.daysLeft).toBe(15); expect(c.totalDays).toBe(31) })
  it('cycle rolls back when salary day is later in month', () => expect(cycle(new Date(2026, 11, 3), 5).daysLeft).toBe(2))
})

describe('summary', () => {
  it('reserves essentials and savings once; never treats balance as spendable', () => {
    const s = summarize(base({ balance: 100000 }), T)
    expect(s.unpaidEssentials).toBe(16000); expect(s.remainingSavings).toBe(5000)
    expect(s.availableCash).toBe(79000); expect(s.safeToSpend).toBe(1000)
  })
  it('recorded savings reduce the reserve (no double counting)', () => {
    const st = base(); st.expenses.push({ id: 'x', amount: 2000, category: 'Savings', date: '2026-12-05', description: '', method: 'UPI', essential: false, recurring: false })
    const s = summarize(st, T); expect(s.saved).toBe(2000); expect(s.remainingSavings).toBe(3000); expect(s.savingsPct).toBe(40)
  })
  it('optional spend inside a category allowance does not touch the flexible budget', () => {
    const st = base(); st.expenses.push({ id: 'x', amount: 1500, category: 'Food', date: '2026-12-05', description: '', method: 'UPI', essential: false, recurring: false })
    expect(summarize(st, T).flexRemaining).toBe(1000)
  })
  it('spend above the allowance hits the flexible budget and flags risk when negative', () => {
    const st = base(); st.expenses.push({ id: 'x', amount: 4000, category: 'Shopping', date: '2026-12-05', description: '', method: 'UPI', essential: false, recurring: false })
    const s = summarize(st, T); expect(s.flexRemaining).toBe(-2000); expect(s.status).toBe('risk'); expect(s.projectedSavings).toBe(3000)
  })
  it('ignores expenses from previous cycles', () => {
    const st = base(); st.expenses.push({ id: 'x', amount: 9999, category: 'Shopping', date: '2026-11-20', description: '', method: 'UPI', essential: false, recurring: false })
    expect(summarize(st, T).totalSpent).toBe(0)
  })
  it('unpaid bills are reserved', () => {
    const st = base(); st.bills.push({ id: 'b', name: 'x', amount: 700, due: '2026-12-25', paid: false })
    expect(summarize(st, T).availableCash).toBe(22000 - 16000 - 5000 - 700)
  })
})

describe('Can I afford this?', () => {
  it('headphones ₹3,000 with ₹1,000 safe → risky, ₹2,000 shortfall, 4 options', () => {
    const st = base({ balance: 25000 }), d = decide(st, summarize(st, T), buy(3000))
    expect(d.verdict).toBe('risky'); expect(d.shortfall).toBe(2000); expect(d.options.map(o => o.id)).toEqual(['delay', 'cut', 'savings', 'emi'])
    expect(d.options.find(o => o.id === 'savings')!.savingsAfter).toBe(3000)
    expect(d.cutsTotal).toBeGreaterThanOrEqual(2000)
  })
  it('a big bank balance does not make an optional purchase safe', () => {
    const st = base({ balance: 500000 }); expect(decide(st, summarize(st, T), buy(3000)).verdict).toBe('risky')
  })
  it('small optional purchase is safe', () => { const st = base(); expect(decide(st, summarize(st, T), buy(600)).verdict).toBe('safe') })
  it('unsafe when cash after reservations is insufficient', () => {
    const st = base({ balance: 22000 }); const d = decide(st, summarize(st, T), buy(3000)); expect(d.verdict).toBe('unsafe')
  })
  it('never proposes cutting essentials', () => {
    const st = base({ balance: 25000 }); const d = decide(st, summarize(st, T), buy(3000))
    expect(d.cuts.every(c => ['Food', 'Entertainment', 'Shopping'].includes(c.category))).toBe(true)
  })
  it('recurring purchases skip installments and delay is optional-only', () => {
    const st = base({ balance: 25000 }); const s = summarize(st, T)
    expect(decide(st, s, buy(3000, { recurring: true })).options.some(o => o.id === 'emi')).toBe(false)
    expect(decide(st, s, buy(3000, { essential: true })).options.some(o => o.id === 'delay')).toBe(false)
  })
  it('purchase dated next cycle is judged against next cycle budget', () => {
    const st = base(); expect(decide(st, summarize(st, T), buy(900, { date: '2027-01-02' })).verdict).toBe('safe')
  })
  it('zero cuts available falls back to delay recommendation', () => {
    const st = base({ balance: 25000, catBudgets: {} }); expect(decide(st, summarize(st, T), buy(3000)).recommendation).toMatch(/Delay/)
  })
})

describe('recovery planner', () => {
  it('splits a ₹3,000 shortfall 3000/1500/1000/500', () => expect(recoveryPlans(base().profile, 3000).plans.map(p => p.extra)).toEqual([3000, 1500, 1000, 500]))
  it('only marks plans that fit the flexible budget as affordable', () => expect(recoveryPlans(base().profile, 3000).plans.map(p => p.affordable)).toEqual([false, false, true, true]))
  it('suggests longer period or lower target when nothing fits', () => {
    expect(recoveryPlans(base().profile, 30000).advice).toMatch(/30 months/)
    expect(recoveryPlans(base({ income: 21000 }).profile, 3000).advice).toMatch(/Lower your savings target/)
  })
  it('rounds up so the shortfall is fully recovered', () => expect(recoveryPlans(base().profile, 1000).plans[2].extra * 3).toBeGreaterThanOrEqual(1000))
})

describe('goals', () => {
  const g = { id: '1', name: 'Laptop', target: 70000, saved: 10000, deadline: '2027-12-17', monthly: 5000 }
  it('required monthly contribution', () => { const p = goalPlan(g, T); expect(p.months).toBe(12); expect(p.required).toBe(5000) })
  it('estimated completion and on-track flag', () => { const p = goalPlan(g, T); expect(p.eta!.getMonth()).toBe(11); expect(p.onTrack).toBe(true) })
  it('an unexpected purchase pushes completion later', () => {
    const before = goalPlan(g, T), after = goalPlan({ ...g, saved: 4000 }, T)
    expect(+after.eta!).toBeGreaterThan(+before.eta!); expect(after.required).toBeGreaterThan(before.required)
  })
  it('completed goals', () => expect(goalPlan({ ...g, saved: 70000 }, T).pct).toBe(100))
})
