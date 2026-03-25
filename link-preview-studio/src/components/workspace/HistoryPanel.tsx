import type { HistoryItem } from '../../types'
import { formatTimestamp } from '../../utils/preview'
import { LoadingSpinner } from '../shared/LoadingOverlay'

interface HistoryPanelProps {
  activeHistoryUrl: string | null
  history: HistoryItem[]
  isLoading: boolean
  onHistorySelect: (item: HistoryItem) => void
  pendingRequestUrl: string | null
}

function HistoryPanel({
  activeHistoryUrl,
  history,
  isLoading,
  onHistorySelect,
  pendingRequestUrl,
}: HistoryPanelProps) {
  return (
    <section className="panel history-panel">
      <div className="section-heading history-panel__heading">
        <div>
          <p className="section-label">Recent checks</p>
          <h2>Last 10 URLs</h2>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="empty-copy">
          Recent URLs appear here after the first successful preview.
        </p>
      ) : (
        <ul className="history-list">
          {history.map((item) => (
            <li key={`${item.url}-${item.checkedAt}`}>
              <button
                className={`history-button ${
                  item.url === activeHistoryUrl ? 'history-button--active' : ''
                }`}
                disabled={isLoading}
                onClick={() => onHistorySelect(item)}
                type="button"
              >
                <span className="history-title-row">
                  <span className="history-title">{item.title}</span>
                  {item.url === pendingRequestUrl ? (
                    <span className="history-state">
                      <LoadingSpinner className="loading-spinner--small" />
                      Refreshing
                    </span>
                  ) : null}
                </span>
                <span className="history-meta">
                  {item.hostname} • {formatTimestamp(item.checkedAt)}
                </span>
                <span className="history-url">{item.url}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default HistoryPanel
