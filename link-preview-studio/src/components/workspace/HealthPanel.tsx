import type { CSSProperties } from 'react'

import type { RefreshState } from '../../app/types'
import type { PreviewResponse } from '../../types'
import LoadingOverlay from '../shared/LoadingOverlay'
import MetricCard from '../shared/MetricCard'

interface HealthPanelProps {
  isRefreshingPreview: boolean
  missingCount: number
  presentCount: number
  preview: PreviewResponse
  refreshState: RefreshState
}

function HealthPanel({
  isRefreshingPreview,
  missingCount,
  presentCount,
  preview,
  refreshState,
}: HealthPanelProps) {
  const scoreStyle = {
    '--score': `${preview.health.score}%`,
  } as CSSProperties

  return (
    <section
      aria-busy={isRefreshingPreview}
      className={`panel health-panel ${isRefreshingPreview ? 'loading-surface' : ''}`}
    >
      {isRefreshingPreview ? (
        <LoadingOverlay detail={refreshState.detail} label={refreshState.label} />
      ) : null}

      <div className="health-panel__header">
        <div>
          <p className="section-label">Meta health</p>
          <h2>Coverage and warnings</h2>
        </div>
        <div className="score-ring" style={scoreStyle}>
          <span>{preview.health.score}%</span>
        </div>
      </div>

      <div className="health-metrics">
        <MetricCard label="Present" value={`${presentCount} tags`} />
        <MetricCard label="Missing" value={`${missingCount} tags`} />
      </div>

      <p className="coverage-copy">
        {preview.health.present.length} of {preview.health.total} required fields are present.
      </p>

      <div className="coverage-list">
        {preview.warnings.length > 0 ? (
          preview.warnings.map((warning) => (
            <div className="coverage-warning" key={warning}>
              {warning}
            </div>
          ))
        ) : (
          <div className="coverage-warning coverage-warning--muted">
            Warnings and fallback notes will appear here after a successful
            inspection.
          </div>
        )}
      </div>
    </section>
  )
}

export default HealthPanel
