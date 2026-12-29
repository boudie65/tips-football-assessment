import { FormEvent, useState } from 'react'
import { supabase } from './supabase'
import { LanguageSwitcher, useI18n } from './i18n'

export default function Login() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [error, setError] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setStatus('busy')
    setError(false)
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })
    if (err) {
      setError(true)
      setStatus('idle')
    } else {
      setStatus('sent')
    }
  }

  return (
    <main className="narrow">
      <div className="topbar">
        <h1>{t('app.title')}</h1>
        <LanguageSwitcher />
      </div>
      {status === 'sent' ? (
        <div className="card">{t('login.sent')}</div>
      ) : (
        <form className="card" onSubmit={submit}>
          <label htmlFor="email">{t('login.email')}</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <div style={{ height: 10 }} />
          <button className="on" disabled={status === 'busy'}>{t('login.send')}</button>
          {error && <p className="error">{t('login.error')}</p>}
        </form>
      )}
      <p className="muted">{t('login.inviteOnly')}</p>
    </main>
  )
}
