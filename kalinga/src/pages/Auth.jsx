import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { signInWithGoogle, supabase } from '../supabaseClient'

const input =
  'mt-1 w-full rounded-xl border-2 border-ink/20 bg-white px-4 py-3 focus:border-ocean focus:outline-none'
const button =
  'w-full cursor-pointer rounded-full px-6 py-3 font-semibold disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink'

function PasswordField({ label, error, ...props }) {
  const [show, setShow] = useState(false)
  const Icon = show ? EyeOff : Eye

  return (
    <div>
      <label htmlFor={props.name} className="font-semibold">{label}</label>
      <div className="relative">
        <input {...props} id={props.name} type={show ? 'text' : 'password'} className={`${input} pr-12`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${props.name}-error` : undefined}
          required
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={`${show ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          className="absolute right-3 top-1/2 -translate-y-1/3 cursor-pointer p-1"
        >
          <Icon className="size-5" aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p id={`${props.name}-error`} role="alert" className="mt-1 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export default function Auth({ mode }) {
  const isSignup = mode === 'signup'
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const passwordError =
    isSignup && form.password && form.password.length < 8
      ? 'Password must be at least 8 characters.'
      : ''
  const confirmError =
    isSignup && form.confirm && form.password !== form.confirm ? 'Passwords don’t match.' : ''

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    const { name, email, password, confirm } = form
    if (isSignup && (password.length < 8 || password !== confirm)) return
    setBusy(true)
    const { data, error } = isSignup
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
        })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return setError(error.message)
    if (isSignup && !data.session) {
      setMessage('Check your email for a link to confirm your account.')
    }
  }

  async function handleGoogle() {
    setError('')
    const { error } = await signInWithGoogle()
    if (error) setError(error.message)
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm rounded-3xl bg-white p-7">
        <Link to="/" className="flex items-center justify-center gap-2 font-display text-2xl font-extrabold">
          <img src="/logo.png" alt="" className="size-11" />
          Kalinga
        </Link>
        
        <h1 className="mt-3 text-center font-display text-3xl font-extrabold">
          {isSignup ? 'Create your account' : 'Welcome back'}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isSignup && (
            <label className="block font-semibold">
              Full name
              <input className={input} name="name" value={form.name} onChange={update} autoComplete="name" required />
            </label>
          )}
          <label className="block font-semibold">
            Email
            <input className={input} type="email" name="email" value={form.email} onChange={update} autoComplete="email" required />
          </label>
          <PasswordField
            label="Password"
            name="password"
            value={form.password}
            onChange={update}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            error={passwordError}
          />
          {isSignup && (
            <PasswordField
              label="Confirm password"
              name="confirm"
              value={form.confirm}
              onChange={update}
              autoComplete="new-password"
              error={confirmError}
            />
          )}
          {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-leaf p-3 font-semibold">{message}</p>}
          <button disabled={busy} className={`${button} bg-sun`}>
            {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
          </button>
        </form>

        <button onClick={handleGoogle} className={`${button} mt-3 border-2 border-ink`}>
          Continue with Google
        </button>

        <p className="mt-5 text-center">
          {isSignup ? 'Already have an account? ' : 'New to Kalinga? '}
          <Link to={isSignup ? '/login' : '/signup'} className="font-semibold underline">
            {isSignup ? 'Log in' : 'Create account'}
          </Link>
        </p>
      </div>
    </main>
  )
}