import { PLATFORM_OPTIONS } from '../../app/constants'
import type {
  Platform,
  PlatformCardContent,
  RefreshState,
  SourceRow,
} from '../../app/types'
import type { PreviewResponse } from '../../types'
import LoadingOverlay from '../shared/LoadingOverlay'
import MetricCard from '../shared/MetricCard'
import PlatformPreview from '../shared/PlatformPreview'

interface PreviewWorkspacePanelProps {
  activeCard: PlatformCardContent
  activePlatform: Platform
  isRefreshingPreview: boolean
  onActivePlatformChange: (platform: Platform) => void
  preview: PreviewResponse
  refreshState: RefreshState
  sourceRows: SourceRow[]
}

function PreviewWorkspacePanel({
  activeCard,
  activePlatform,
  isRefreshingPreview,
  onActivePlatformChange,
  preview,
  refreshState,
  sourceRows,
}: PreviewWorkspacePanelProps) {
  return (
    <section
      aria-busy={isRefreshingPreview}
      className={`panel preview-workspace ${isRefreshingPreview ? 'loading-surface' : ''}`}
    >
      {isRefreshingPreview ? (
        <LoadingOverlay detail={refreshState.detail} label={refreshState.label} />
      ) : null}

      <div className="section-heading preview-workspace__heading">
        <div>
          <p className="section-label">Preview workspace</p>
          <h2>Review one platform at a time</h2>
        </div>
        <p className="section-note">
          Switch between platforms instead of comparing three narrow cards
          at once. The goal here is quick review, not visual clutter.
        </p>
      </div>

      <div className="preview-toolbar">
        <div aria-label="Preview platforms" className="platform-switcher" role="tablist">
          {PLATFORM_OPTIONS.map((platformOption) => (
            <button
              aria-selected={activePlatform === platformOption.id}
              className={`switcher-button ${
                activePlatform === platformOption.id ? 'switcher-button--active' : ''
              }`}
              key={platformOption.id}
              onClick={() => onActivePlatformChange(platformOption.id)}
              role="tab"
              type="button"
            >
              <span className="switcher-button__label">{platformOption.label}</span>
              <span className="switcher-button__hint">{platformOption.hint}</span>
            </button>
          ))}
        </div>

        <div className="preview-toolbar__meta">
          <span>Card type</span>
          <strong>{activeCard.metadata}</strong>
        </div>
      </div>

      <div className="preview-stage">
        <div className="preview-stage__canvas">
          <PlatformPreview card={activeCard} platform={activePlatform} />
        </div>

        <aside className="preview-inspector">
          <div className="preview-inspector__intro">
            <p className="section-label">Active view</p>
            <h3>{activeCard.label}</h3>
            <p className="muted-copy">
              This preview uses the tags most likely to drive how the link
              renders on {activeCard.label}.
            </p>
          </div>

          <div className="inspector-metrics">
            <MetricCard label="Resolved host" value={activeCard.hostname} />
            <MetricCard
              label="Image status"
              value={activeCard.image ? 'Image found' : 'No image tag'}
            />
            <MetricCard
              label="Canonical URL"
              value={preview.tags['og:url'] ? 'og:url present' : 'Using fetched URL'}
            />
          </div>

          <div className="source-list">
            {sourceRows.map((row) => (
              <div className="source-row" key={row.label}>
                <span>{row.label}</span>
                <strong>{row.value}</strong>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}

export default PreviewWorkspacePanel
