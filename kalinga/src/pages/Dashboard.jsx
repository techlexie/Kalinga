import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck, CheckCircle2, ClipboardList, History, MessageCircle, Users } from 'lucide-react'
import { signOut, supabase } from '../supabaseClient'
import { Today, Plan, Checkups, PastDays, Notes, Family, Form, button, card } from '../components/Tabs'

const tabs = [
  ['Today', CheckCircle2, Today],
  ['Care plan', ClipboardList, Plan],
  ['Check-ups', CalendarCheck, Checkups],
  ['History', History, PastDays],
  ['Notes', MessageCircle, Notes],
  ['Family', Users, Family],
]

export default function Dashboard({ user }) {
  const [circles, setCircles] = useState(null)
  const [circleId, setCircleId] = useState('')
  const [data, setData] = useState(null)
  const [tab, setTab] = useState(0)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(navigator.onLine)

  const loadCircles = useCallback(async () => {
    const token = localStorage.getItem('invite')
    let joined
    if (token) {
      const res = await supabase.rpc('join_circle', { invite: token })
      localStorage.removeItem('invite')
      if (res.error) setError(res.error.message)
      joined = res.data
    }
    const { data, error } = await supabase.from('circles').select()
    if (error) return setError(error.message)
    setCircles(data)
    setCircleId((id) => joined || (data.some((c) => c.id === id) ? id : data[0]?.id || ''))
  }, [])

  const load = useCallback(async () => {
    if (!circleId) return
    const names = ['members', 'tasks', 'logs', 'checkups', 'notes']
    const results = await Promise.all(
      names.map((n) => supabase.from(n).select().eq('circle_id', circleId))
    )
    const failed = results.find((r) => r.error)
    if (failed) return setError(failed.error.message)
    setData({ circleId, ...Object.fromEntries(names.map((n, i) => [n, results[i].data])) })
  }, [circleId])

  useEffect(() => { loadCircles() }, [loadCircles])

  useEffect(() => {
    load()
    const channel = supabase
      .channel(`care-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public' }, load)
      .subscribe((status) => status === 'SUBSCRIBED' && load())
    const sync = () => {
      setOnline(navigator.onLine)
      load()
    }
    const events = ['online', 'offline', 'focus']
    events.forEach((e) => window.addEventListener(e, sync))
    const timer = setInterval(sync, 60000)
    return () => {
      supabase.removeChannel(channel)
      events.forEach((e) => window.removeEventListener(e, sync))
      clearInterval(timer)
    }
  }, [load])

  async function run(query) {
    setError('')
    const { error } = await query
    if (error) setError(error.code === '23505' ? 'Someone already marked this as done.' : error.message)
    await load()
    return !error
  }

  async function createCircle({ patient }) {
    const { data: id, error } = await supabase.rpc('create_circle', { patient })
    if (error) return setError(error.message)
    await loadCircles()
    setCircleId(id)
    return true
  }

  const circle = circles?.find((c) => c.id === circleId)
  const ready = circle && data?.circleId === circleId
  const me = ready && data.members.find((m) => m.user_id === user.id)
  const Current = tabs[tab][2]

  return (
    <div className="min-h-screen pb-24">
      <header className="flex items-center justify-between bg-white px-5 py-3">
        <span className="flex items-center gap-2 font-display text-2xl font-extrabold">
          <img src="/logo.png" alt="" className="size-9" /> Kalinga
        </span>
        <button onClick={signOut} className={`${button} border-2 border-ink`}>Sign out</button>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 py-5">
        {!online && <p className={`${card} !bg-sun`}>You’re offline. Confirm with your family before giving any medicine.</p>}
        {error && <p role="alert" className={`${card} font-semibold text-red-700`}>{error}</p>}
        {!circles && <p>Loading…</p>}

        {circles?.length === 0 && (
          <div className="text-center">
            <img src="/kali-happy.png" alt="" className="mx-auto h-36 w-auto" />
            <h1 className="mb-4 font-display text-3xl font-extrabold">Who are you caring for?</h1>
            <Form fields={[['patient', 'Patient’s name']]} label="Create care circle" onSave={createCircle} />
            <p className="mt-4">Invited by family? Open their invite link instead.</p>
          </div>
        )}

        {circle && (
          <>
            <h1 className="font-display text-3xl font-extrabold">{circle.patient_name}’s care</h1>
            {circles.length > 1 && (
              <select aria-label="Care circle" value={circleId} onChange={(e) => setCircleId(e.target.value)} className={card}>
                {circles.map((c) => <option key={c.id} value={c.id}>{c.patient_name}</option>)}
              </select>
            )}
            {ready
              ? <Current data={data} circleId={circleId} user={user} primary={me?.role === 'primary'} run={run} online={online} />
              : <p>Loading…</p>}
          </>
        )}
      </main>

      {circle && (
        <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-ink/10 bg-white py-2">
          {tabs.map(([name, Icon], i) => (
            <button key={name} onClick={() => setTab(i)} aria-current={tab === i ? 'page' : undefined}
              className={`flex cursor-pointer flex-col items-center rounded-xl px-2 py-1 text-xs font-semibold ${tab === i ? 'bg-leaf' : ''}`}>
              <Icon className="size-6" aria-hidden="true" />
              {name}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}