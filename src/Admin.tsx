import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Access, Player, Profile, Role, Team, displayName } from './types'
import { useI18n } from './i18n'

type Outcome = PromiseLike<{ error: { message: string } | null }>

export default function Admin({ profile }: { profile: Profile }) {
  const { t } = useI18n()
  const [teams, setTeams] = useState<Team[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [access, setAccess] = useState<Access[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [teamId, setTeamId] = useState('')
  const [error, setError] = useState('')
  const [armed, setArmed] = useState('')
  const [teamName, setTeamName] = useState('')
  const [season, setSeason] = useState('2026/2027')
  const [names, setNames] = useState('')
  const [linkTeam, setLinkTeam] = useState<Record<string, string>>({})

  const loadAll = useCallback(async () => {
    const [tm, pr, ac] = await Promise.all([
      supabase.from('teams').select('*').order('name'),
      supabase.from('profiles').select('*').order('name'),
      supabase.from('team_access').select('*'),
    ])
    const err = tm.error ?? pr.error ?? ac.error
    if (err) { setError(err.message); return }
    const teamList = (tm.data ?? []) as Team[]
    setTeams(teamList)
    setProfiles((pr.data ?? []) as Profile[])
    setAccess((ac.data ?? []) as Access[])
    setTeamId(cur => cur || (teamList[0]?.id ?? ''))
  }, [])

  const loadPlayers = useCallback(async (tid: string) => {
    if (!tid) { setPlayers([]); return }
    const res = await supabase.from('players').select('*').eq('team_id', tid).order('first_name')
    if (res.error) { setError(res.error.message); return }
    setPlayers((res.data ?? []) as Player[])
  }, [])

  useEffect(() => { loadAll() }, [loadAll])
  useEffect(() => { loadPlayers(teamId) }, [teamId, loadPlayers])

  async function run(op: Outcome) {
    const { error: err } = await op
    setError(err ? err.message : '')
    setArmed('')
    await loadAll()
    await loadPlayers(teamId)
  }

  const createTeam = () => {
    if (!teamName.trim()) return
    run(supabase.from('teams').insert({ name: teamName.trim(), season: season.trim() }))
    setTeamName('')
  }

  const addPlayers = () => {
    const rows = names.split('\n').map(x => x.trim()).filter(Boolean).map(first_name => ({ team_id: teamId, first_name }))
    if (!rows.length || !teamId) return
    run(supabase.from('players').insert(rows))
    setNames('')
  }

  const removePlayer = (id: string) => (armed === id ? run(supabase.from('players').delete().eq('id', id)) : setArmed(id))

  return (
    <div>
      {error && <p className="error">{error}</p>}

      <h2>{t('admin.teams')}</h2>
      <div className="card">
        {teams.map(tm => <div className="row" key={tm.id}><span>{tm.name} <span className="muted">({tm.season})</span></span></div>)}
        <label htmlFor="team-name">{t('admin.newTeam')}</label>
        <input id="team-name" type="text" placeholder={t('admin.teamPlaceholder')} value={teamName} onChange={e => setTeamName(e.target.value)} />
        <label htmlFor="season">{t('admin.season')}</label>
        <input id="season" type="text" value={season} onChange={e => setSeason(e.target.value)} />
        <div style={{ height: 10 }} />
        <button className="on" onClick={createTeam}>{t('admin.createTeam')}</button>
      </div>

      <h2>{t('admin.players')}</h2>
      <div className="card">
        <label htmlFor="team-pick">{t('admin.team')}</label>
        <select id="team-pick" value={teamId} onChange={e => setTeamId(e.target.value)}>
          {teams.map(tm => <option key={tm.id} value={tm.id}>{tm.name} ({tm.season})</option>)}
        </select>
        {players.map(p => (
          <div className="row" key={p.id}>
            <span>{displayName(p)}</span>
            <button onClick={() => removePlayer(p.id)}>{armed === p.id ? t('admin.sure') : t('admin.remove')}</button>
          </div>
        ))}
        <label htmlFor="names">{t('admin.addPlayersLabel')}</label>
        <textarea id="names" rows={4} value={names} onChange={e => setNames(e.target.value)} />
        <div style={{ height: 10 }} />
        <button className="on" onClick={addPlayers} disabled={!teamId}>{t('admin.add')}</button>
      </div>

      <h2>{t('admin.users')}</h2>
      <p className="muted">{t('admin.inviteHint')}</p>
      {profiles.map(p => {
        const mine = access.filter(a => a.user_id === p.id)
        const type = p.role === 'tc' ? 'tc' : 'coach'
        const label = p.name ?? p.id
        return (
          <div className="card" key={p.id}>
            <div className="row">
              <b>{label}</b>
              <select aria-label={t('admin.roleOf', { name: label })} value={p.role} disabled={p.id === profile.id}
                onChange={e => run(supabase.from('profiles').update({ role: e.target.value as Role }).eq('id', p.id))}>
                <option value="admin">{t('role.admin')}</option>
                <option value="coach">{t('role.coach')}</option>
                <option value="tc">{t('role.tc')}</option>
              </select>
            </div>
            {p.role !== 'admin' && (
              <>
                {mine.map(a => (
                  <div className="row" key={a.team_id}>
                    <span>{teams.find(x => x.id === a.team_id)?.name ?? a.team_id} <span className="muted">({t(`role.${a.type}`)})</span></span>
                    <button onClick={() => run(supabase.from('team_access').delete().match({ user_id: p.id, team_id: a.team_id }))}>{t('admin.unlink')}</button>
                  </div>
                ))}
                <div className="row">
                  <select aria-label={t('admin.linkTeamLabel')} value={linkTeam[p.id] ?? ''} onChange={e => setLinkTeam({ ...linkTeam, [p.id]: e.target.value })}>
                    <option value="">{t('admin.chooseTeam')}</option>
                    {teams.filter(tm => !mine.some(a => a.team_id === tm.id)).map(tm => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
                  </select>
                  <button disabled={!linkTeam[p.id]} onClick={() => {
                    run(supabase.from('team_access').insert({ user_id: p.id, team_id: linkTeam[p.id], type }))
                    setLinkTeam({ ...linkTeam, [p.id]: '' })
                  }}>{t('admin.link')}</button>
                </div>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
