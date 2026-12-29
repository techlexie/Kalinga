import { useState } from 'react'
import { Check, ClipboardList, Pill } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../supabaseClient'
import { ask } from './Confirm'

export const card = 'block w-full rounded-2xl bg-white p-4 shadow-sm'
export const button = 'cursor-pointer rounded-full px-4 py-2 font-semibold disabled:opacity-40'

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
const clock = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Manila' })
const when = (t) => new Date(t).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
const time = (t) => (t ? new Date(`2000-01-01T${t}`).toLocaleTimeString('en-PH', { timeStyle: 'short' }) : 'Any time')
const taskFields = [['kind', 'Type', ['medicine', 'task', 'warning']], ['title', 'Name'], ['due_time', 'Time (leave blank for warning signs)', 'time', true], ['details', 'Instructions', 'text', true]]
const checkupFields = [['date', 'Date', 'date'], ['place', 'Place'], ['bring', 'Things to bring', 'text', true]]
const daily = (tasks) =>
  tasks.filter((t) => t.kind !== 'warning').sort((a, b) => (a.due_time || '99').localeCompare(b.due_time || '99'))

// fields: [name, label, type, optional]
export function Form({ fields, label, onSave, values: initial = {} }) {
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const values = Object.fromEntries(new FormData(form))
    for (const key in values) values[key] = values[key].trim() || null
    if (fields.some(([name, , , optional]) => !optional && !values[name])) return
    setBusy(true)
    if (await onSave(values)) form.reset()
    setBusy(false)
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-3 text-left`}>
      {fields.map(([name, text, type = 'text', optional]) => (
        <label key={name} className="block font-semibold">
          {text}
          {Array.isArray(type) ? (
            <select name={name} defaultValue={initial[name] ?? undefined} className="mt-1 w-full rounded-xl border-2 border-ink/20 p-2">
              {type.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : (
            <input name={name} type={type} defaultValue={initial[name] ?? ''} required={!optional} className="mt-1 w-full rounded-xl border-2 border-ink/20 p-2" />
          )}
        </label>
      ))}
      <button disabled={busy} className={`${button} w-full bg-sun`}>{label}</button>
    </form>
  )
}

export function Today({ data, run, online, user, primary }) {
  const logs = data.logs.filter((l) => l.day === today())
  const list = daily(data.tasks.filter((t) => !t.removed_at))
  if (!list.length) return <p className={card}>No tasks yet. Add them in Care plan.</p>

  return (
    <>
      <h2 className="font-display text-xl font-semibold">Today’s checklist</h2>
      {list.map((t) => {
        const log = logs.find((l) => l.task_id === t.id)
        const late = !log && t.due_time && t.due_time < clock()
        return (
          <div key={t.id} className={`${card} flex items-center justify-between gap-3 ${log ? '!bg-leaf' : late ? '!bg-sun' : ''}`}>
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${log ? 'bg-mint' : 'bg-mist'}`}>
              {log ? <Check className="size-6" aria-hidden="true" />
                : t.kind === 'medicine' ? <Pill className="size-6" aria-hidden="true" />
                : <ClipboardList className="size-6" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t.title}</p>
              {t.details && <p className="text-sm">{t.details}</p>}
              <p className="text-sm">
                {log ? `Done by ${log.by_name}, ${when(log.done_at)}` : `${late ? 'Missed' : 'Due'}: ${time(t.due_time)}`}
              </p>
            </div>
            {!log ? (
              <button disabled={!online} className={`${button} bg-mint`}
                onClick={async () => (await ask(`Mark "${t.title}" as done?`)) && run(supabase.from('logs').insert({ task_id: t.id }))}>
                Done
              </button>
            ) : (log.user_id === user.id || primary) && (
              <button disabled={!online} className={`${button} border-2 border-ink`}
                onClick={async () => (await ask('Undo this entry?')) && run(supabase.from('logs').delete().eq('id', log.id))}>
                Undo
              </button>
            )}
          </div>
        )
      })}
    </>
  )
}

export function Plan({ data, circleId, primary, run }) {
  const [editing, setEditing] = useState('')

  async function save(id, v) {
    const ok = await run(supabase.from('tasks').update(v).eq('id', id))
    if (ok) setEditing('')
    return ok
  }

  return (
    <>
      <p className="text-sm">Copy entries exactly from the discharge paper or prescription. Medicines and tasks repeat daily.</p>
      {['medicine', 'task', 'warning'].map((kind) => (
        <section key={kind} className="space-y-2">
          <h2 className="font-display text-xl font-semibold">{{ medicine: 'Medicines', task: 'Tasks', warning: 'Warning signs' }[kind]}</h2>
          {data.tasks.filter((t) => t.kind === kind && !t.removed_at).map((t) => editing === t.id ? (
            <div key={t.id} className="space-y-1">
              <p className="text-sm font-semibold">For a different medicine, remove this one and add a new entry.</p>
              <Form fields={taskFields} values={t} label="Save changes" onSave={(v) => save(t.id, v)} />
              <button className="cursor-pointer text-sm underline" onClick={() => setEditing('')}>Cancel</button>
            </div>
          ) : (
            <div key={t.id} className={`${card} flex justify-between gap-3`}>
              <div>
                <p className="font-semibold">{t.title}</p>
                <p className="text-sm">{kind !== 'warning' && `${time(t.due_time)}. `}{t.details}</p>
              </div>
              {primary && (
                <div className="flex shrink-0 items-start gap-3">
                  <button className="cursor-pointer text-sm underline" onClick={() => setEditing(t.id)}>Edit</button>
                  <button className="cursor-pointer text-sm underline"
                    onClick={async () => (await ask(`Remove "${t.title}"?`)) && run(supabase.from('tasks').update({ removed_at: new Date().toISOString() }).eq('id', t.id))}>
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </section>
      ))}
      {primary && (
        <Form label="Add to plan" onSave={(v) => run(supabase.from('tasks').insert({ ...v, circle_id: circleId }))}
          fields={taskFields} />
      )}
    </>
  )
}

export function Checkups({ data, circleId, primary, run }) {
  const [editing, setEditing] = useState('')

  async function save(id, v) {
    const ok = await run(supabase.from('checkups').update(v).eq('id', id))
    if (ok) setEditing('')
    return ok
  }

  const list = data.checkups.filter((c) => c.date >= today()).sort((a, b) => a.date.localeCompare(b.date))
  return (
    <>
      {!list.length && <p className={card}>No upcoming check-ups.</p>}
      {list.map((c, i) => editing === c.id ? (
        <div key={c.id} className="space-y-1">
          <Form fields={checkupFields} values={c} label="Save changes" onSave={(v) => save(c.id, v)} />
          <button className="cursor-pointer text-sm underline" onClick={() => setEditing('')}>Cancel</button>
        </div>
      ) : (
        <div key={c.id} className={`${card} ${i === 0 ? '!bg-leaf' : ''}`}>
          <p className="font-semibold">{i === 0 && 'Next: '}{c.date}, {c.place}</p>
          {c.bring && <p>Bring: {c.bring}</p>}
          {primary && <button className="mr-3 cursor-pointer text-sm underline" onClick={() => setEditing(c.id)}>Edit</button>}
          {primary && (
            <button className="cursor-pointer text-sm underline"
              onClick={async () => (await ask('Remove this check-up?')) && run(supabase.from('checkups').delete().eq('id', c.id))}>
              Remove
            </button>
          )}
        </div>
      ))}
      {primary && (
        <Form label="Save check-up" onSave={(v) => run(supabase.from('checkups').insert({ ...v, circle_id: circleId }))}
          fields={checkupFields} />
      )}
    </>
  )
}

export function PastDays({ data }) {
  const [day, setDay] = useState(today())
  const local = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
  const logs = data.logs.filter((l) => l.day === day)
  const missed = day < today()
    ? daily(data.tasks).filter((t) => local(t.created_at) <= day && (!t.removed_at || local(t.removed_at) > day) && !logs.some((l) => l.task_id === t.id))
    : []

  return (
    <>
      <input type="date" aria-label="History date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} className={card} />
      {logs.map((l) => <p key={l.id} className={`${card} !bg-leaf`}><b>{l.title}</b><br />{l.by_name}, {when(l.done_at)}</p>)}
      {missed.map((t) => <p key={t.id} className={`${card} !bg-sun`}><b>{t.title}</b><br />Not marked done</p>)}
      {!logs.length && !missed.length && <p className={card}>Nothing recorded.</p>}
    </>
  )
}

export function Notes({ data, circleId, run }) {
  return (
    <>
      <Form label="Post note" fields={[['body', 'Update about the patient']]}
        onSave={(v) => run(supabase.from('notes').insert({ ...v, circle_id: circleId }))} />
      {[...data.notes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((n) => (
        <div key={n.id} className={card}>
          <p>{n.body}</p>
          <p className="text-sm">{n.author}, {when(n.created_at)}</p>
        </div>
      ))}
    </>
  )
}

export function Family({ data, circleId, user, primary, run }) {
  const [link, setLink] = useState('')

  async function invite() {
    let token
    const ok = await run(
      supabase.from('invites').insert({ circle_id: circleId }).select().single()
        .then((res) => ((token = res.data?.token), res))
    )
    if (ok) setLink(`${window.location.origin}/join/${token}`)
  }

  return (
    <>
      {data.members.map((m) => (
        <div key={m.user_id} className={`${card} flex justify-between gap-3`}>
          <p><b>{m.name}</b><br />{m.role === 'primary' ? 'Primary caregiver' : 'Family member'}</p>
          {primary && m.user_id !== user.id && (
            <button className="cursor-pointer text-sm underline"
              onClick={async () => (await ask(`Remove ${m.name}?`)) && run(supabase.from('members').delete().match({ circle_id: circleId, user_id: m.user_id }))}>
              Remove
            </button>
          )}
        </div>
      ))}
      {primary && <button onClick={invite} className={`${button} w-full bg-sun`}>Invite family</button>}
      {primary && link && (
        <div className={`${card} flex flex-col items-center gap-3 text-center`}>
          <QRCodeSVG value={link} size={200} />
          <p className="break-all text-sm">{link}</p>
          <button onClick={() => navigator.clipboard.writeText(link)} className={`${button} bg-mint`}>Copy link</button>
          <p className="text-sm">Expires in 24 hours. Share only with family.</p>
        </div>
      )}
    </>
  )
}