import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck, CheckCircle2, ClipboardList, History, MessageCircle, Users } from 'lucide-react'
import { signOut, supabase } from '../supabaseClient'
import { ask, ConfirmModal } from '../components/Confirm'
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
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [profile, setProfile] = useState(false)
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
    setAdding(false)
    setTab(1)
    return true
  }

  async function loadDemo() {
    if (!(await ask('Create a new demo circle with made-up data?'))) return
    setError('')
    setBusy(true)
    const { data: id, error } = await supabase.rpc('create_circle', { patient: 'Lola (Demo)' })
    if (error) {
      setBusy(false)
      return setError(error.message)
    }
    const nextWeek = new Date(Date.now() + 7 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
    const task = (kind, title, due_time, details) => ({ circle_id: id, kind, title, due_time, details })
    const results = await Promise.all([
      supabase.from('tasks').insert([
        task('medicine', 'Morning medicine', '08:00', 'Sample only: after breakfast'),
        task('task', 'Change wound dressing', '12:00', 'Sample only: keep it clean and dry'),
        task('medicine', 'Evening medicine', '20:00', 'Sample only: after dinner'),
        task('warning', 'Fever or wound swelling', null, 'Sample only: contact the doctor'),
      ]),
      supabase.from('checkups').insert({ circle_id: id, date: nextWeek, place: 'Sample Health Center', bring: 'Discharge paper, medicine list' }),
      supabase.from('notes').insert({ circle_id: id, body: 'Kumain na si Lola.' }),
    ])
    const failed = results.find((r) => r.error)
    if (failed) setError(failed.error.message)
    await loadCircles()
    setCircleId(id)
    setTab(0)
    setBusy(false)
  }

  async function renamePatient({ patient }) {
    const { error } = await supabase.from('circles').update({ patient_name: patient }).eq('id', circleId).select().single()
    if (error) return setError(error.message)
    await loadCircles()
    setRenaming(false)
    return true
  }

  async function saveProfile({ name }) {
    setError('')
    const saved = await supabase.auth.updateUser({ data: { display_name: name } })
    if (saved.error) return setError(saved.error.message)
    await supabase.auth.refreshSession()
    const { error } = await supabase.rpc('update_my_name', { new_name: name })
    if (error) return setError(error.message)
    await load()
    setProfile(false)
    return true
  }

  const myName = user.user_metadata?.display_name ?? user.user_metadata?.full_name ?? ''
  const circle = circles?.find((c) => c.id === circleId)
  const ready = circle && data?.circleId === circleId
  const me = ready && data.members.find((m) => m.user_id === user.id)
  const Current = tabs[tab][2]
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
  const todo = ready ? data.tasks.filter((t) => !t.removed_at && t.kind !== 'warning') : []
  const done = todo.filter((t) => data.logs.some((l) => l.task_id === t.id && l.day === day)).length

  return (
    <div className={`min-h-screen pb-24 lg:pb-0 ${circle ? 'lg:pl-60' : ''}`}>
      <header className={`sticky top-0 z-10 flex h-16 items-center justify-between bg-white px-5 shadow-sm ${circle ? 'lg:-ml-60' : ''}`}>
        <span className="flex items-center gap-2 font-display text-2xl font-extrabold">
          <img src="/logo.png" alt="" className="size-9" /> Kalinga
        </span>
        <div className="flex gap-2">
          <button onClick={() => setProfile(!profile)} aria-expanded={profile} className={button}>Profile</button>
          <button onClick={signOut} className={`${button} border-2 border-ink`}>Sign out</button>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 py-5 lg:max-w-3xl lg:px-8 lg:py-8">
        {!online && <p className={`${card} !bg-sun`}>You’re offline. Confirm with your family before giving any medicine.</p>}
        {error && <p role="alert" className={`${card} font-semibold text-red-700`}>{error}</p>}
        {!circles && <p>Loading…</p>}
        {profile && (
          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold">My profile</h2>
            <p className="text-sm">{user.email}</p>
            <Form fields={[['name', 'Display name']]} values={{ name: myName }} label="Save profile" onSave={saveProfile} />
          </section>
        )}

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
            <section className="rounded-3xl bg-ocean p-5 text-white shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {new Date().toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', weekday: 'long', month: 'long', day: 'numeric' })}
                  </p>
                  <h1 className="font-display text-3xl font-extrabold">{circle.patient_name}’s care</h1>
                </div>
                <img src={todo.length && done === todo.length ? '/kali-proud.png' : '/kali-caring.png'} alt="" className="h-24 w-auto" />
              </div>
              {todo.length > 0 && (
                <>
                  <progress value={done} max={todo.length} aria-label="Tasks done today"
                    className="mt-3 h-3 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-sun [&::-webkit-progress-bar]:bg-white [&::-webkit-progress-value]:bg-sun" />
                  <p className="mt-1 font-semibold">{done} of {todo.length} done today</p>
                </>
              )}
            </section>
            <div className="flex items-center gap-2">
              <select aria-label="Choose patient" value={circleId} onChange={(e) => setCircleId(e.target.value)} className={`${card} min-w-0 flex-1 font-semibold`}>
                {circles.map((c) => <option key={c.id} value={c.id}>{c.patient_name}</option>)}
              </select>
              <button onClick={() => setAdding(!adding)} aria-expanded={adding} className={`${button} shrink-0 bg-sun`}>
                {adding ? 'Cancel' : '+ Add patient'}
              </button>
            </div>
            {me?.role === 'primary' && (
              <button onClick={() => setRenaming(!renaming)} aria-expanded={renaming} className="cursor-pointer text-sm underline">
                {renaming ? 'Cancel rename' : 'Edit patient name'}
              </button>
            )}
            {renaming && me?.role === 'primary' && (
              <Form key={circleId} fields={[['patient', 'Patient’s name']]} values={{ patient: circle.patient_name }} label="Save name" onSave={renamePatient} />
            )}
            {adding && <Form fields={[['patient', 'Patient’s name']]} label="Save patient" onSave={createCircle} />}
            {ready
              ? <Current data={data} circleId={circleId} user={user} primary={me?.role === 'primary'} run={run} online={online} />
              : <p>Loading…</p>}
          </>
        )}
        {circles && (
          <button onClick={loadDemo} disabled={busy || !online} className={`${button} mx-auto block text-sm text-ocean underline`}>
            {busy ? 'Preparing demo…' : 'Load demo data'}
          </button>
        )}

      </main>

      {circle && (
        <nav className="fixed inset-x-0 bottom-0 flex justify-around rounded-t-3xl bg-white px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(11,52,66,0.1)] lg:top-16 lg:right-auto lg:w-60 lg:flex-col lg:justify-start lg:gap-2 lg:rounded-none lg:p-4">
          {tabs.map(([name, Icon], i) => (
            <button key={name} onClick={() => setTab(i)} aria-current={tab === i ? 'page' : undefined}
              className={`flex cursor-pointer flex-col items-center rounded-2xl px-2 py-1.5 text-xs font-semibold transition-colors hover:bg-mist lg:flex-row lg:gap-3 lg:px-4 lg:py-3 lg:text-base ${tab === i ? 'bg-leaf text-ink' : 'text-ink/60'}`}>
              <Icon className="size-6" aria-hidden="true" />
              {name}
            </button>
          ))}
        </nav>
      )}
      <ConfirmModal />
    </div>
  )
}