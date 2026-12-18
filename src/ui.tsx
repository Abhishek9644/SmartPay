import { ReactNode } from 'react'
import type { Status } from './lib/engine'
export const Card = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl bg-white dark:bg-[#13201B] border border-[#DCE6DF] dark:border-[#22352D] p-4 ${className}`}>
    {title && <h2 className="text-sm font-semibold text-[#4E675C] dark:text-[#8FB0A0] mb-3">{title}</h2>}{children}
  </section>)
const TONE = { green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500' }
export const toneOf = (s: Status) => (s === 'healthy' ? 'green' : s === 'caution' ? 'amber' : 'red') as keyof typeof TONE
export const Bar = ({ pct, tone = 'green' }: { pct: number; tone?: keyof typeof TONE }) => (
  <div className="h-2 rounded-full bg-[#E3ECE6] dark:bg-[#1F3029] overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)}>
    <div className={`h-full ${TONE[tone]}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></div>)
export const inp = 'w-full rounded-lg border border-[#C9D8CF] dark:border-[#2B4338] bg-transparent px-3 py-2 text-sm'
export const btn = 'rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40'
export const ghost = 'rounded-lg border border-[#C9D8CF] dark:border-[#2B4338] px-3 py-2 text-sm font-medium hover:bg-[#EDF3EF] dark:hover:bg-[#1A2B24]'
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-xs font-medium text-[#4E675C] dark:text-[#8FB0A0]">{label}<div className="mt-1 text-[#10231C] dark:text-[#E6F0EA]">{children}</div></label>)
export const Num = ({ v, on, min = 0 }: { v: number; on: (n: number) => void; min?: number }) => (
  <input className={inp} type="number" inputMode="numeric" min={min} value={Number.isFinite(v) ? v : ''} onChange={e => on(e.target.value === '' ? 0 : Number(e.target.value))} />)
export const Stat = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) => (
  <div><div className="text-xs text-[#4E675C] dark:text-[#8FB0A0]">{label}</div><div className={`text-xl font-bold ${tone || ''}`}>{value}</div>{sub && <div className="text-xs text-[#6B8277]">{sub}</div>}</div>)
export const uid = () => Math.random().toString(36).slice(2, 10)
