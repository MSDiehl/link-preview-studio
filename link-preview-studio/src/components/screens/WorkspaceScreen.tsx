import type { HistoryItem, MetaTagKey, PreviewResponse } from '../../types'
import type {
  Platform,
  RefreshState,
  TagFilter,
  Theme,
} from '../../app/types'
import {
  buildPlatformCard,
  buildSourceRows,
  buildVisibleTagGroups,
  formatTimestamp,
  getHostname,
} from '../../utils/preview'
import LoadingOverlay from '../shared/LoadingOverlay'
import SummaryItem from '../shared/SummaryItem'
import AuditPanel from '../workspace/AuditPanel'
import HealthPanel from '../workspace/HealthPanel'
import HistoryPanel from '../workspace/HistoryPanel'
import PreviewWorkspacePanel from '../workspace/PreviewWorkspacePanel'

interface WorkspaceScreenProps {
  activeHistoryUrl: string | null
  activePlatform: Platform
  copiedTag: MetaTagKey | null
  history: HistoryItem[]
  isLoading: boolean
  isRefreshingPreview: boolean
  onBackHome: () => void
  onCopyTag: (key: MetaTagKey, value: string | null) => Promise<void>
  onHistorySelect: (item: HistoryItem) => void
  onPlatformChange: (platform: Platform) => void
  onTagFilterChange: (tagFilter: TagFilter) => void
  onThemeToggle: () => void
  pendingRequestUrl: string | null
  preview: PreviewResponse | null
  refreshState: RefreshState
  tagFilter: TagFilter
  theme: Theme
}

function WorkspaceScreen({
  activeHistoryUrl,
  activePlatform,
  copiedTag,
  history,
  isLoading,
  isRefreshingPreview,
  onBackHome,
  onCopyTag,
  onHistorySelect,
  onPlatformChange,
  onTagFilterChange,
  onThemeToggle,
  pendingRequestUrl,
  preview,
  refreshState,
  tagFilter,
  theme,
}: WorkspaceScreenProps) {
  const activeCard = buildPlatformCard(activePlatform, preview)
  const sourceRows = buildSourceRows(activePlatform, preview)
  const visibleTagGroups = buildVisibleTagGroups(preview, tagFilter)
  const presentCount = preview?.health.present.length ?? 0
  const missingCount = preview?.health.missing.length ?? 0
  const visibleTagCount = visibleTagGroups.reduce(
    (total, group) => total + group.keys.length,
    0,
  )

  return (
    <>
      <header className="panel workspace-header">
        <div className="workspace-header__main">
          <div>
            <p className="section-label">Results workspace</p>
            <h2>Review preview, health, and tags</h2>
            <p className="section-note">
              The heavier QA tools live here so the fetch screen can stay focused.
            </p>
          </div>

          <button className="nav-button" onClick={onBackHome} type="button">
            Back to fetch page
          </button>
        </div>

        <div className="workspace-header__actions">
          <button className="theme-toggle" onClick={onThemeToggle} type="button">
            {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>

          {preview ? (
            <div
              aria-busy={isRefreshingPreview}
              className={`summary-strip ${isRefreshingPreview ? 'loading-surface' : ''}`}
            >
              {isRefreshingPreview ? (
                <LoadingOverlay detail={refreshState.detail} label={refreshState.label} />
              ) : null}
              <SummaryItem label="Health score" value={`${preview.health.score}%`} />
              <SummaryItem label="Resolved host" value={getHostname(preview.resolved.url)} />
              <SummaryItem label="Status" value={`HTTP ${preview.statusCode}`} />
              <SummaryItem label="Checked" value={formatTimestamp(preview.checkedAt)} />
            </div>
          ) : null}
        </div>
      </header>

      {preview ? (
        <main className="dashboard">
          <div className="dashboard-main">
            <PreviewWorkspacePanel
              activeCard={activeCard}
              activePlatform={activePlatform}
              isRefreshingPreview={isRefreshingPreview}
              onActivePlatformChange={onPlatformChange}
              preview={preview}
              refreshState={refreshState}
              sourceRows={sourceRows}
            />

            <AuditPanel
              copiedTag={copiedTag}
              isRefreshingPreview={isRefreshingPreview}
              missingCount={missingCount}
              onCopyTag={onCopyTag}
              onTagFilterChange={onTagFilterChange}
              presentCount={presentCount}
              preview={preview}
              refreshState={refreshState}
              tagFilter={tagFilter}
              visibleTagCount={visibleTagCount}
              visibleTagGroups={visibleTagGroups}
            />
          </div>

          <aside className="dashboard-sidebar">
            <HealthPanel
              isRefreshingPreview={isRefreshingPreview}
              missingCount={missingCount}
              presentCount={presentCount}
              preview={preview}
              refreshState={refreshState}
            />

            <HistoryPanel
              activeHistoryUrl={activeHistoryUrl}
              history={history}
              isLoading={isLoading}
              onHistorySelect={onHistorySelect}
              pendingRequestUrl={pendingRequestUrl}
            />
          </aside>
        </main>
      ) : (
        <section className="panel empty-workspace">
          <p className="section-label">No Preview Yet</p>
          <h2>Generate a preview from the fetch page first</h2>
          <p className="section-note">
            Once you inspect a URL, the full preview workspace, metadata audit,
            health checks, and recent history will appear here.
          </p>
          <button
            className="nav-button nav-button--primary"
            onClick={onBackHome}
            type="button"
          >
            Go to fetch page
          </button>
        </section>
      )}
    </>
  )
}

export default WorkspaceScreen
