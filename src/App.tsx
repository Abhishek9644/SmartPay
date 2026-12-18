import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { State, sample, summarize } from './lib/engine'
import { supabase } from './lib/supabase'
import { inp, btn } from './ui'
import Dashboard from './pages/Dashboard'; import Expenses from './pages/Expenses'; import Budget from './pages/Budget'
import Afford from './pages/Afford'; import Goals from './pages/Goals'; import Insights from './pages/Insights'; import Settings from './pages/Settings'
const TABS = [['dashboard', 'Dashboard'], ['expenses', 'Expenses'], ['budget', 'Budget'], ['afford', 'Can I afford this?'], ['goals', 'Goals'], ['insights', 'Insights'], ['settings', 'Settings']] as const
const KEY = 'smartspend.v1'
const load = (): State => { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r) } catch { /* ignore */ } return sample() }

function Auth() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [up, setUp] = useState(false)
  const go = async () => { const r = up ? await supabase!.auth.signUp({ email, password: pw }) : await supabase!.auth.signInWithPassword({ email, password: pw }); setMsg(r.error ? r.error.message : up ? 'Check your email to confirm, then sign in.' : '') }
  return <div className="min-h-screen grid place-items-center p-4"><div className="w-full max-w-sm space-y-3"><h1 className="text-3xl font-extrabold">SmartSpend</h1><p className="text-sm text-[#4E675C]">Sign in to spend confidently and save consistently.</p>
    <input className={inp} placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /><input className={inp} type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} />
    <button className={btn + ' w-full'} onClick={go}>{up ? 'Create account' : 'Sign in'}</button><button className="text-sm underline" onClick={() => setUp(!up)}>{up ? 'I already have an account' : 'Create an account'}</button>{msg && <p className="text-sm text-red-600">{msg}</p>}</div></div>
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null), [ready, setReady] = useState(!supabase)
  const [st, setSt] = useState<State>(load), [tab, setTab] = useState('dashboard'), [dark, setDark] = useState(localStorage.getItem('ss.dark') === '1')
  const loaded = useRef(!supabase)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('ss.dark', dark ? '1' : '0') }, [dark])
  useEffect(() => { if (!supabase) return; supabase.auth.getSession().then(r => { setSession(r.data.session); setReady(true) }); const { data } = supabase.auth.onAuthStateChange((_e, s) => { loaded.current = false; setSession(s) }); return () => data.subscription.unsubscribe() }, [])
  useEffect(() => { if (!supabase || !session) return; supabase.from('app_state').select('data').eq('user_id', session.user.id).maybeSingle().then(r => { if (r.data?.data) setSt(r.data.data as State); loaded.current = true; if (!r.data) supabase!.from('app_state').upsert({ user_id: session.user.id, data: st }) }) /* eslint-disable-next-line */ }, [session])
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(st)); if (!supabase || !session || !loaded.current) return; const t = setTimeout(() => { supabase!.from('app_state').upsert({ user_id: session.user.id, data: st, updated_at: new Date().toISOString() }) }, 600); return () => clearTimeout(t) }, [st, session])
  const s = useMemo(() => summarize(st), [st])
  const set = (f: (x: State) => State) => setSt(f)
  if (!ready) return null
  if (supabase && !session) return <Auth />
  const page = { dashboard: <Dashboard st={st} s={s} go={setTab} />, expenses: <Expenses st={st} set={set} />, budget: <Budget st={st} s={s} set={set} />, afford: <Afford st={st} s={s} set={set} />, goals: <Goals st={st} set={set} />, insights: <Insights st={st} s={s} />, settings: <Settings st={st} set={set} replace={setSt} dark={dark} setDark={setDark} signOut={supabase && session ? () => supabase!.auth.signOut() : undefined} /> }[tab]
  return (
    <div className="min-h-screen sm:flex">
      <nav className="hidden sm:flex flex-col w-56 shrink-0 p-4 gap-1 border-r border-[#DCE6DF] dark:border-[#22352D] sticky top-0 h-screen">
        <div className="text-2xl font-extrabold mb-4">SmartSpend</div>
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`text-left rounded-lg px-3 py-2 text-sm font-semibold ${tab === k ? 'bg-emerald-600 text-white' : k === 'afford' ? 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-[#1A2B24]' : 'hover:bg-[#E9F0EB] dark:hover:bg-[#1A2B24]'}`}>{l}</button>)}
        {!supabase && <p className="mt-auto text-xs text-[#6B8277]">Demo mode: data stays in this browser.</p>}
      </nav>
      <main className="flex-1 p-4 pb-24 sm:pb-6 max-w-3xl w-full mx-auto"><h1 className="text-xl font-extrabold mb-4">{TABS.find(t => t[0] === tab)![1]}</h1>{page}</main>
      <nav className="sm:hidden fixed bottom-0 inset-x-0 flex overflow-x-auto bg-white dark:bg-[#13201B] border-t border-[#DCE6DF] dark:border-[#22352D]">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 min-w-20 py-3 text-xs font-semibold whitespace-nowrap px-2 ${tab === k ? 'text-emerald-600 border-t-2 border-emerald-600' : 'text-[#6B8277]'}`}>{k === 'afford' ? 'Afford?' : l}</button>)}
      </nav>
    </div>)
}
