import { Criterion, LETTER_COLOR, mean } from './types'
import { useI18n } from './i18n'

export const heatColor = (v: number | null) => (v == null ? 'transparent' : `hsl(${(v - 1) * 30} 65% 55% / .55)`)

export interface Series { label: string; color: string; values: (number | null)[]; dashed?: boolean }

export function Radar({ criteria, series }: { criteria: Criterion[]; series: Series[] }) {
  const { t } = useI18n()
  const n = criteria.length
  const R = 92, cx = 170, cy = 150
  const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n
  const pt = (i: number, v: number, r = R): [number, number] => [
    cx + Math.cos(angle(i)) * ((r * v) / 5),
    cy + Math.sin(angle(i)) * ((r * v) / 5),
  ]
  const visible = series.filter(s => s.values.some(v => v != null))
  return (
    <div>
      <svg viewBox="0 0 340 300" role="img" aria-label={t('chart.radar')} className="radar">
        {[1, 2, 3, 4, 5].map(k => (
          <polygon key={k} points={criteria.map((_, i) => pt(i, k).join(',')).join(' ')} fill="none" stroke="var(--line)" />
        ))}
        {criteria.map((c, i) => {
          const [x, y] = pt(i, 5)
          const [lx, ly] = pt(i, 5, R + 14)
          const cs = Math.cos(angle(i))
          return (
            <g key={c.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" />
              <text x={lx} y={ly + 3} fontSize="10" fontWeight="500" fill={LETTER_COLOR[c.letter]}
                textAnchor={Math.abs(cs) < 0.3 ? 'middle' : cs > 0 ? 'start' : 'end'}>
                {t(`criterion.${c.key}.short`)}
              </text>
            </g>
          )
        })}
        {visible.map(s => (
          <polygon key={s.label} points={s.values.map((v, i) => pt(i, v ?? 0).join(',')).join(' ')}
            fill={s.color} fillOpacity={s.dashed ? 0 : 0.15} stroke={s.color} strokeWidth={2}
            strokeDasharray={s.dashed ? '5 4' : undefined} />
        ))}
      </svg>
      <div className="legend">
        {visible.map(s => <span key={s.label}><i style={{ background: s.color }} />{s.label}</span>)}
      </div>
    </div>
  )
}

export interface HeatRow { id: string; name: string; values: (number | null)[] }

export function Heatmap({ criteria, rows, selected, onSelect }: {
  criteria: Criterion[]; rows: HeatRow[]; selected?: string; onSelect?: (id: string) => void
}) {
  const { t, fmt } = useI18n()
  const avg = criteria.map((_, i) => mean(rows.map(r => r.values[i])))
  return (
    <div className="scroll">
      <table className="heat">
        <thead>
          <tr>
            <th />
            {criteria.map(c => (
              <th key={c.id} className={`g${c.letter}`} title={t(`criterion.${c.key}`)}>
                <span>{t(`criterion.${c.key}.short`)}</span>
              </th>
            ))}
            <th><span>{t('scores.total')}</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const total = mean(r.values)
            return (
              <tr key={r.id} className={r.id === selected ? 'selected' : ''}>
                <td className="name"><button className="link" onClick={() => onSelect?.(r.id)}>{r.name}</button></td>
                {r.values.map((v, i) => <td key={i} style={{ background: heatColor(v) }}>{v ?? ''}</td>)}
                <td style={{ background: heatColor(total) }}><b>{fmt(total)}</b></td>
              </tr>
            )
          })}
          <tr className="avg">
            <td>{t('scores.team')}</td>
            {avg.map((v, i) => <td key={i} style={{ background: heatColor(v) }}>{fmt(v)}</td>)}
            <td style={{ background: heatColor(mean(avg)) }}>{fmt(mean(avg))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
