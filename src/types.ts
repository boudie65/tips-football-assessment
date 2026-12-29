export type Role = 'admin' | 'coach' | 'tc'
export type Period = 'autumn' | 'winter_break' | 'end_of_season'
export type Letter = 'T' | 'I' | 'P' | 'S'

export const PERIODS: { id: Period; color: string }[] = [
  { id: 'autumn', color: '#6b8cae' },
  { id: 'winter_break', color: '#e08a3c' },
  { id: 'end_of_season', color: '#3fa66b' },
]

export interface Profile { id: string; name: string | null; role: Role }
export interface Team { id: string; name: string; season: string }
export interface Access { user_id: string; team_id: string; type: 'coach' | 'tc' }
export interface Player { id: string; team_id: string; first_name: string; initial: string | null; active: boolean }
export interface Criterion { id: number; key: string; letter: Letter; sort_order: number }
export interface Score { player_id: string; period: Period; criterion_id: number; score: number }
export interface Note { player_id: string; period: Period; strength: string | null; focus_point: string | null }

export const LETTER_COLOR: Record<Letter, string> = { T: 'var(--T)', I: 'var(--I)', P: 'var(--P)', S: 'var(--S)' }

export const displayName = (p: Player) => p.first_name + (p.initial ? ` ${p.initial}.` : '')

export function mean(values: (number | null | undefined)[]): number | null {
  const nums = values.filter((x): x is number => typeof x === 'number')
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null
}
