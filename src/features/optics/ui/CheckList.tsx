import type { Check } from '../model/physics'

interface Props {
  checks: Check[]
  feasible: boolean
  onSolve: () => void
  solved: boolean
  locked: boolean
}

function formatValue(value: number, unit: string) {
  if (unit === '倍') return `${value.toFixed(2)}×`
  if (unit === 'D') return `${value.toFixed(2)} D`
  if (unit === 'mm') return `${value.toFixed(1)} mm`
  if (unit === '°') return `${value.toFixed(0)}°`
  if (unit === 's') return `${value.toFixed(2)} s`
  if (unit === '段') return `${Math.round(value)} 段`
  if (unit === '%') return `${Math.round(value * 100)}%`
  if (unit === '') return value.toFixed(2)
  return `${value.toFixed(2)}${unit}`
}

export function CheckList({ checks, feasible, onSolve, solved, locked }: Props) {
  return <section className="checks" aria-labelledby="checks-title">
    <div className="panel-heading">
      <span className="sequence">05</span>
      <h2 id="checks-title">同时成立的判据</h2>
      <span className={`verdict ${feasible ? 'pass' : 'halt'}`} role="status">
        {feasible ? '全部成立' : `${checks.filter(c => !c.ok).length} 项未达`}
      </span>
    </div>
    <ul className="check-list">
      {checks.map(check => <li key={check.id} className={check.ok ? 'ok' : 'bad'}>
        <span className="check-mark" aria-hidden="true">{check.ok ? '✔' : '✖'}</span>
        <span className="check-label">{check.label}</span>
        <span className="check-value">
          {formatValue(check.value, check.unit)}
          <em> / {formatValue(check.target, check.unit)}</em>
        </span>
      </li>)}
    </ul>
    <div className="check-actions">
      <button type="button" className="secondary" onClick={onSolve} disabled={locked}>为我解这组孔板与快门</button>
      <p className="check-note">{solved ? '已按判据把孔板纸位和快门一并解出。' : '每条判据都要同时成立，才叫真的同框。'}</p>
    </div>
  </section>
}
