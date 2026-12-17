// People sign in with a one-time link emailed to them. The link lands here with ?token=…
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import logo from '../../assets/asooke-palace-logo.png'
import { api, errorText } from '../../lib/api'
import { getSession, saveSession, type Session } from '../session'
import { Button, Field } from '../ui'
import { inputClass } from '../styles'

type State = 'checking' | 'form' | 'sending' | 'sent' | { error: string }

export function LoginPage() {
  const [state, setState] = useState<State>('checking')
  const navigate = useNavigate()

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) {
      if (getSession()) navigate('/admin', { replace: true })
      else void Promise.resolve().then(() => setState('form'))
      return
    }
    api<Session>('/admin/auth/verify', { method: 'POST', body: { token } })
      .then((session) => {
        saveSession(session)
        navigate('/admin', { replace: true })
      })
      .catch((error) => setState({ error: errorText(error) }))
  }, [navigate])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    setState('sending')
    try {
      await api('/admin/auth/login-link', { method: 'POST', body: { email } })
      setState('sent')
    } catch (error) {
      setState({ error: errorText(error) })
    }
  }

  const showForm = state === 'form' || state === 'sending' || typeof state === 'object'

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-wine-deep px-4 py-12">
      <img src={logo} alt="Asòòkè Palace" className="mb-8 h-14 w-auto" />
      <div className="w-full max-w-sm rounded-lg bg-paper p-6 sm:p-8">
        <h1 className="text-xl font-medium">Sign in to the admin</h1>
        <p className="mt-1 text-sm text-muted">We’ll email you a link. No password needed.</p>

        {state === 'checking' && <p className="mt-5 text-sm text-muted">One moment…</p>}

        {state === 'sent' && (
          <>
            <p role="status" className="mt-5 rounded-md bg-shelf p-3 text-sm/relaxed">
              Check your email. If that address is on the team, a sign-in link is on its way. It works once and expires in 15 minutes.
            </p>
            <button type="button" onClick={() => setState('form')} className="mt-3 cursor-pointer text-sm underline underline-offset-4">
              Use a different email
            </button>
          </>
        )}

        {showForm && (
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <Field label="Your email">
              <input name="email" type="email" required autoComplete="email" className={inputClass} />
            </Field>
            {typeof state === 'object' && (
              <p role="alert" className="text-sm text-danger">
                {state.error}
              </p>
            )}
            <Button type="submit" busy={state === 'sending'} className="w-full py-3">
              {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
            </Button>
          </form>
        )}
      </div>
      <a href="/" className="mt-6 text-sm text-paper/60 hover:text-paper">
        Back to the website
      </a>
    </div>
  )
}
