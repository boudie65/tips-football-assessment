import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { Access, Profile } from './types'
import { LanguageSwitcher, useI18n } from './i18n'
import Login from './Login'
import Scores from './Scores'
import Admin from './Admin'

export default function App() {
  const { t } = useI18n()
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [access, setAccess] = useState<Access[]>([])
  const [noProfile, setNoProfile] = useState(false)
  const [tab, setTab] = useState<'scores' | 'admin'>('scores')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id
  useEffect(() => {
    if (!uid) { setProfile(null); setAccess([]); setNoProfile(false); return }
    ;(async () => {
      const p = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
      if (p.error || !p.data) { setNoProfile(true); return }
      setProfile(p.data as Profile)
      const a = await supabase.from('team_access').select('*').eq('user_id', uid)
      setAccess((a.data ?? []) as Access[])
    })()
  }, [uid])

  if (session === undefined) return <main className="narrow"><p className="muted">{t('common.loading')}</p></main>
  if (!session) return <Login />
  if (!profile) {
    return (
      <main className="narrow">
        <p className={noProfile ? 'error' : 'muted'}>{noProfile ? t('app.noProfile') : t('common.loading')}</p>
        <button onClick={() => supabase.auth.signOut()}>{t('common.signOut')}</button>
      </main>
    )
  }

  return (
    <main>
      <header className="topbar">
        <div>
          <h1>{t('app.title')}</h1>
          <span className="muted">{profile.name} · {t(`role.${profile.role}`)}</span>
        </div>
        <div className="topbar-actions">
          <LanguageSwitcher />
          <button onClick={() => supabase.auth.signOut()}>{t('common.signOut')}</button>
        </div>
      </header>
      {profile.role === 'admin' && (
        <div className="seg">
          <button className={tab === 'scores' ? 'on' : ''} onClick={() => setTab('scores')}>{t('nav.scores')}</button>
          <button className={tab === 'admin' ? 'on' : ''} onClick={() => setTab('admin')}>{t('nav.admin')}</button>
        </div>
      )}
      {profile.role === 'admin' && tab === 'admin' ? <Admin profile={profile} /> : <Scores profile={profile} access={access} />}
    </main>
  )
}
