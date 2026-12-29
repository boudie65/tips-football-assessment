import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Access, Criterion, LETTER_COLOR, Note, PERIODS, Period, Player, Profile, Score, Team, displayName, mean } from './types'
import { Heatmap, Radar, heatColor } from './charts'
import { useI18n } from './i18n'

const LETTERS = ['T', 'I', 'P', 'S'] as const

export default function Scores({ profile, access }: { profile: Profile; access: Access[] }) {
  const { t, fmt } = useI18n()
  const [teams, setTeams] = useState<Team[]>([])
  const [teamId, setTeamId] = useState('')
  const [criteria, setCriteria] = useState<Criterion[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [scores, setScores] = useState<Score[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [period, setPeriod] = useState<Period>('autumn')
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ;(async () => {
      const [tm, cr] = await Promise.all([
        supabase.from('teams').select('*').order('name'),
        supabase.from('criteria').select('*').order('sort_order'),
      ])
      if (tm.error || cr.error) { setError((tm.error ?? cr.error)!.message); setReady(true); return }
      const teamList = (tm.data ?? []) as Team[]
      setTeams(teamList)
      setCriteria((cr.data ?? []) as Criterion[])
      if (teamList.length) setTeamId(teamList[0].id)
      setReady(true)
    })()
  }, [])

  const load = useCallback(async (tid: string) => {
    const pl = await supabase.from('players').select('*').eq('team_id', tid).eq('active', true).order('first_name')
    if (pl.error) { setError(pl.error.message); return }
    const list = (pl.data ?? []) as Player[]
    setPlayers(list)
    setSelected(s => (list.some(p => p.id === s) ? s : list[0]?.id ?? ''))
    const ids = list.map(p => p.id)
    if (!ids.length) { setScores([]); setNotes([]); return }
    const [sc, no] = await Promise.all([
      supabase.from('scores').select('player_id,period,criterion_id,score').in('player_id', ids),
      supabase.from('notes').select('player_id,period,strength,focus_point').in('player_id', ids),
    ])
    if (sc.error || no.error) { setError((sc.error ?? no.error)!.message); return }
    setScores((sc.data ?? []) as Score[])
    setNotes((no.data ?? []) as Note[])
  }, [])

  useEffect(() => { if (teamId) load(teamId) }, [teamId, load])

  const canWrite = profile.role === 'admin' || access.some(a => a.team_id === teamId && a.type === 'coach')
  const valueOf = (pid: string, per: Period, cid: number) =>
    scores.find(s => s.player_id === pid && s.period === per && s.criterion_id === cid)?.score ?? null

  async function setScore(pid: string, cid: number, value: number) {
    const same = valueOf(pid, period, cid) === value
    setScores(prev => {
      const rest = prev.filter(s => !(s.player_id === pid && s.period === period && s.criterion_id === cid))
      return same ? rest : [...rest, { player_id: pid, period, criterion_id: cid, score: value }]
    })
    const res = same
      ? await supabase.from('scores').delete().match({ player_id: pid, period, criterion_id: cid })
      : await supabase.from('scores').upsert({ player_id: pid, period, criterion_id: cid, score: value, entered_by: profile.id })
    if (res.error) { setError(res.error.message); load(teamId) } else setError('')
  }

  async function saveNote(pid: string, field: 'strength' | 'focus_point', text: string) {
    const current = notes.find(n => n.player_id === pid && n.period === period)
    if ((current?.[field] ?? '') === text) return
    const value = text || null
    const row: Note = {
      player_id: pid, period,
      strength: field === 'strength' ? value : current?.strength ?? null,
      focus_point: field === 'focus_point' ? value : current?.focus_point ?? null,
    }
    const { error: err } = await supabase.from('notes').upsert({ ...row, entered_by: profile.id })
    if (err) { setError(err.message); return }
    setError('')
    setNotes(prev => [...prev.filter(n => !(n.player_id === pid && n.period === period)), row])
  }

  if (!ready) return <p className="muted">{t('common.loading')}</p>
  if (!teams.length) return <div className="card">{t('scores.noTeam')}</div>

  const player = players.find(p => p.id === selected)
  const rows = players.map(p => ({ id: p.id, name: displayName(p), values: criteria.map(c => valueOf(p.id, period, c.id)) }))
  const teamAvg = (per: Period) => criteria.map(c => mean(players.map(p => valueOf(p.id, per, c.id))))
  const note = notes.find(n => n.player_id === selected && n.period === period)

  return (
    <div>
      {teams.length > 1 && (
        <>
          <label htmlFor="team">{t('scores.team')}</label>
          <select id="team" value={teamId} onChange={e => setTeamId(e.target.value)}>
            {teams.map(tm => <option key={tm.id} value={tm.id}>{tm.name} ({tm.season})</option>)}
          </select>
          <div style={{ height: 12 }} />
        </>
      )}
      {!canWrite && <p className="muted">{t('scores.readOnly')}</p>}
      {error && <p className="error">{error}</p>}
      <div className="seg">
        {PERIODS.map(p => (
          <button key={p.id} className={p.id === period ? 'on' : ''} onClick={() => setPeriod(p.id)}>{t(`period.${p.id}`)}</button>
        ))}
      </div>

      {!players.length ? (
        <div className="card">{t('scores.noPlayers')}</div>
      ) : (
        <>
          <Heatmap criteria={criteria} rows={rows} selected={selected} onSelect={setSelected} />
          <p className="muted">{t('scores.tapName')}</p>

          {player && (
            <>
              <h2>{displayName(player)}</h2>
              <div className="card">
                {criteria.map(c => {
                  const v = valueOf(player.id, period, c.id)
                  const label = t(`criterion.${c.key}`)
                  return (
                    <div className="criterion" key={c.id}>
                      <b style={{ borderColor: LETTER_COLOR[c.letter] }}>{label}</b>
                      {canWrite ? (
                        <div className="score-buttons">
                          {[1, 2, 3, 4, 5].map(n => (
                            <button key={n} className={v === n ? 'on' : ''} aria-label={`${label} ${n}`} onClick={() => setScore(player.id, c.id, n)}>{n}</button>
                          ))}
                        </div>
                      ) : (
                        <span className="chip" style={{ background: heatColor(v) }}>{v ?? '–'}</span>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="card" key={player.id + period}>
                <label htmlFor="strength">{t('scores.strength')}</label>
                <input id="strength" type="text" defaultValue={note?.strength ?? ''} readOnly={!canWrite}
                  onBlur={e => canWrite && saveNote(player.id, 'strength', e.target.value.trim())} />
                <label htmlFor="focus">{t('scores.focus')}</label>
                <input id="focus" type="text" defaultValue={note?.focus_point ?? ''} readOnly={!canWrite}
                  onBlur={e => canWrite && saveNote(player.id, 'focus_point', e.target.value.trim())} />
              </div>
              <div className="card">
                <Radar criteria={criteria} series={[
                  ...PERIODS.map(p => ({ label: t(`period.${p.id}`), color: p.color, values: criteria.map(c => valueOf(player.id, p.id, c.id)) })),
                  { label: t('scores.teamAverage'), color: 'var(--muted)', dashed: true, values: teamAvg(period) },
                ]} />
              </div>
              <div className="card scroll">
                <table className="heat">
                  <thead>
                    <tr>
                      <th />
                      {LETTERS.map(L => <th key={L} className={`g${L}`} style={{ padding: '6px 8px', fontSize: 12 }}>{t(`group.${L}`)}</th>)}
                      <th style={{ padding: '6px 8px', fontSize: 12 }}>{t('scores.total')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PERIODS.map(p => {
                      const perLetter = (L: string) => mean(criteria.filter(c => c.letter === L).map(c => valueOf(player.id, p.id, c.id)))
                      const total = mean(criteria.map(c => valueOf(player.id, p.id, c.id)))
                      return (
                        <tr key={p.id}>
                          <td style={{ paddingRight: 10 }}>{t(`period.${p.id}`)}</td>
                          {LETTERS.map(L => <td key={L} style={{ background: heatColor(perLetter(L)) }}>{fmt(perLetter(L))}</td>)}
                          <td style={{ background: heatColor(total) }}><b>{fmt(total)}</b></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h2>{t('scores.teamSeason')}</h2>
          <div className="card">
            <Radar criteria={criteria} series={PERIODS.map(p => ({ label: t(`period.${p.id}`), color: p.color, values: teamAvg(p.id) }))} />
          </div>
        </>
      )}
    </div>
  )
}
