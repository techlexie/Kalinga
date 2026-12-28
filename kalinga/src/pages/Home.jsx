import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell, CalendarCheck, CheckCircle2, ClipboardList, Download, History,
  LogIn, MessageCircle, QrCode, UserPlus, Users,
} from 'lucide-react'
import { signOut } from '../supabaseClient'

const sampleTasks = [
  { id: 1, time: '8:00 AM', title: 'Morning medicine', by: 'Ana' },
  { id: 2, time: '12:00 PM', title: 'Change wound dressing', by: null },
  { id: 3, time: '8:00 PM', title: 'Evening medicine', by: null },
]

const features = [
  { icon: ClipboardList, title: 'One care plan', text: 'Medicines, tasks and warning signs together.' },
  { icon: Users, title: 'Everyone sees it', text: 'Know who did what, and when.' },
  { icon: CalendarCheck, title: 'Check-ups in view', text: 'Never lose track of the next visit.' },
]

const steps = [
  { icon: LogIn, title: 'Sign in', text: 'Continue with Google.' },
  { icon: UserPlus, title: 'Create a circle', text: 'Add the patient’s name.' },
  { icon: ClipboardList, title: 'Add the plan', text: 'Copy it from the discharge paper.' },
  { icon: QrCode, title: 'Invite family', text: 'Share a QR code or link.' },
  { icon: CheckCircle2, title: 'Mark done', text: 'Everyone sees who and when.' },
  { icon: Bell, title: 'Add check-ups', text: 'Save the date and what to bring.' },
  { icon: History, title: 'View history', text: 'See done and missed tasks.' },
  { icon: MessageCircle, title: 'Leave notes', text: 'Post short family updates.' },
  { icon: Download, title: 'Install', text: 'Add Kalinga to your home screen.' },
]

const button =
  'cursor-pointer rounded-full font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink'

export default function Home({ user }) {
  const [tasks, setTasks] = useState(sampleTasks)

  function toggle(id) {
    setTasks((list) =>
      list.map((t) => (t.id === id ? { ...t, by: t.by ? null : 'You' } : t))
    )
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <span className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <img src="/logo.png" alt="" className="size-11" />
            Kalinga
          </span>
          <div className="flex items-center gap-4">
            {user ? (
              <button onClick={signOut} className={`${button} border-2 border-ink px-6 py-2`}>
                Sign out
              </button>
            ) : (
              <Link to="/login" className={`${button} border-2 border-ink px-6 py-2`}>
                Login
              </Link>
            )}
            <span className="font-semibold">EN</span>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-10 md:grid-cols-2 md:py-16">
          <div>
            <h1 className="font-display text-5xl font-extrabold leading-tight md:text-6xl">
              Did someone already give the medicine?
            </h1>
            <p className="mt-5 max-w-md text-lg">
              Kalinga gives your family one shared after-care plan, so everyone knows what’s done
              and what’s next.
            </p>
            {user ? (
              <p className="mt-7 font-semibold">
                Signed in as {user.user_metadata?.full_name ?? user.email}
              </p>
            ) : (
              <Link to="/signup" className={`${button} mt-7 inline-block bg-sun px-7 py-4 text-lg`}>
                Create account
              </Link>
            )}
          </div>

          <div className="flex items-end">
            <img
              src="/kali-happy.png"
              alt="Kali, the Kalinga care guide"
              className="relative z-10 -mr-4 h-32 w-auto shrink-0 sm:h-48"
            />
          <div className="min-w-0 flex-1 rounded-3xl bg-ocean p-5 md:p-7">
            <h2 className="font-display text-2xl font-semibold text-white">Lola’s care today</h2>
            <p className="text-white">Sample plan. Tap a button to try it.</p>
            <ul className="mt-4 space-y-3">
              {tasks.map((t) => (
                <li
                  key={t.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl p-4 ${t.by ? 'bg-leaf' : 'bg-white'}`}
                >
                  <div>
                    <p className="font-semibold">{t.title}</p>
                    <p className="text-sm">
                      {t.by ? `Done by ${t.by}` : `Due ${t.time}`}
                    </p>
                  </div>
                  <button
                    onClick={() => toggle(t.id)}
                    className={`${button} shrink-0 px-4 py-2 ${t.by ? 'border-2 border-ink' : 'bg-mint'}`}
                  >
                    {t.by ? 'Undo' : 'Done'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          </div>
        </section>

        <section className="bg-leaf">
          <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 md:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="text-center">
                <Icon className="mx-auto size-10 text-ink" aria-hidden="true" />
                <h2 className="mt-3 font-display text-2xl font-semibold">{title}</h2>
                <p className="mt-1">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-12">
          <div className="flex items-end justify-center gap-4">
            <h2 className="pb-3 font-display text-3xl font-extrabold">How to use Kalinga</h2>
          </div>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex items-center gap-4 rounded-2xl bg-white p-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-leaf">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold">{i + 1}. {title}</h3>
                  <p className="text-sm">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="bg-white px-5 py-6 text-center text-sm">
        <p className="mt-2">Kaagapay mo sa pag kalinga.</p>
        <p className="mt-1">© 2026 Kalinga</p>
      </footer>
    </div>
  )
}