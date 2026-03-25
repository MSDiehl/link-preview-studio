import { REQUIRED_TAG_KEYS, type MetaTagKey, type PreviewResponse } from '../../types'
import { TAG_LABELS } from '../../app/constants'
import type { RefreshState, TagFilter, TagGroupDefinition } from '../../app/types'
import LoadingOverlay from '../shared/LoadingOverlay'

interface AuditPanelProps {
  copiedTag: MetaTagKey | null
  isRefreshingPreview: boolean
  missingCount: number
  onCopyTag: (key: MetaTagKey, value: string | null) => Promise<void>
  onTagFilterChange: (tagFilter: TagFilter) => void
  presentCount: number
  preview: PreviewResponse
  refreshState: RefreshState
  tagFilter: TagFilter
  visibleTagCount: number
  visibleTagGroups: TagGroupDefinition[]
}

function AuditPanel({
  copiedTag,
  isRefreshingPreview,
  missingCount,
  onCopyTag,
  onTagFilterChange,
  presentCount,
  preview,
  refreshState,
  tagFilter,
  visibleTagCount,
  visibleTagGroups,
}: AuditPanelProps) {
  return (
    <section
      aria-busy={isRefreshingPreview}
      className={`panel audit-panel ${isRefreshingPreview ? 'loading-surface' : ''}`}
    >
      {isRefreshingPreview ? (
        <LoadingOverlay detail={refreshState.detail} label={refreshState.label} />
      ) : null}

      <div className="audit-panel__top">
        <div>
          <p className="section-label">Metadata audit</p>
          <h2>Tags</h2>
          <p className="section-note">
            Filter the checklist down to what matters right now, then copy
            the exact value you need.
          </p>
        </div>

        <div className="audit-filters" role="tablist">
          <button
            aria-selected={tagFilter === 'all'}
            className={`filter-chip ${tagFilter === 'all' ? 'filter-chip--active' : ''}`}
            onClick={() => onTagFilterChange('all')}
            role="tab"
            type="button"
          >
            All
            <span>{REQUIRED_TAG_KEYS.length}</span>
          </button>
          <button
            aria-selected={tagFilter === 'present'}
            className={`filter-chip ${tagFilter === 'present' ? 'filter-chip--active' : ''}`}
            onClick={() => onTagFilterChange('present')}
            role="tab"
            type="button"
          >
            Present
            <span>{presentCount}</span>
          </button>
          <button
            aria-selected={tagFilter === 'missing'}
            className={`filter-chip ${tagFilter === 'missing' ? 'filter-chip--active' : ''}`}
            onClick={() => onTagFilterChange('missing')}
            role="tab"
            type="button"
          >
            Missing
            <span>{missingCount}</span>
          </button>
        </div>
      </div>

      {visibleTagCount > 0 ? (
        <div className="tag-groups">
          {visibleTagGroups.map((group) => (
            <section className="tag-group" key={group.label}>
              <header className="tag-group__header">
                <div>
                  <h3>{group.label}</h3>
                  <p className="muted-copy">{group.description}</p>
                </div>
                <span className="tag-group__count">{group.keys.length}</span>
              </header>

              <ul className="tag-compact-list">
                {group.keys.map((key) => {
                  const value = preview.tags[key] ?? null
                  const isPresent = Boolean(value)

                  return (
                    <li className="tag-compact-item" key={key}>
                      <div className="tag-compact-item__top">
                        <div className="tag-item-meta">
                          <div className="tag-item-label">
                            <span
                              className={`tag-dot ${
                                isPresent ? 'tag-dot--present' : 'tag-dot--missing'
                              }`}
                            />
                            <span className="tag-name">{TAG_LABELS[key]}</span>
                          </div>

                          <span
                            className={`tag-badge ${
                              isPresent ? 'tag-badge--present' : 'tag-badge--missing'
                            }`}
                          >
                            {isPresent ? 'Present' : 'Missing'}
                          </span>
                        </div>

                        <button
                          className="copy-button copy-button--compact"
                          disabled={!isPresent}
                          onClick={() => void onCopyTag(key, value)}
                          type="button"
                        >
                          {copiedTag === key ? 'Copied' : 'Copy'}
                        </button>
                      </div>

                      <p
                        className={`tag-snippet ${isPresent ? '' : 'tag-snippet--missing'}`}
                        title={value ?? 'No value found on the page.'}
                      >
                        {value ?? 'No value found on the page.'}
                      </p>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No tags match the current filter yet.</p>
        </div>
      )}
    </section>
  )
}

export default AuditPanel
