import './ProgressBar.css'

export function ProgressBar({ owned, total }) {
  const pct = total > 0 ? Math.round((owned / total) * 100) : 0

  return (
    <div className="progress-container">
      <div className="progress-text">
        {owned}/{total} cartas ({pct}%)
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
