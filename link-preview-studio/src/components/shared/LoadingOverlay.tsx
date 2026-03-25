import type { RefreshState } from '../../app/types'

export function LoadingSpinner({ className }: { className?: string }) {
  const classes = ['loading-spinner', className].filter(Boolean).join(' ')

  return <span aria-hidden="true" className={classes} />
}

function LoadingOverlay({ detail, label }: RefreshState) {
  return (
    <div className="loading-overlay">
      <div className="loading-overlay__content">
        <LoadingSpinner className="loading-spinner--overlay" />
        <div className="loading-overlay__copy">
          <strong>{label}</strong>
          <span>{detail}</span>
        </div>
      </div>
    </div>
  )
}

export default LoadingOverlay
