import {
  startTransition,
  type CSSProperties,
  type FormEvent,
  useEffect,
  useState,
} from 'react'

import './App.css'
import {
  REQUIRED_TAG_KEYS,
  type HistoryItem,
  type MetaTagKey,
  type PreviewResponse,
  type UTMParams,
} from './types'

type Theme = 'light' | 'dark'
type Platform = 'x' | 'slack' | 'linkedin'
type Screen = 'home' | 'workspace'
type TagFilter = 'all' | 'present' | 'missing'

interface PlatformCardContent {
  accent: string
  description: string
  hostname: string
  image: string | null
  label: string
  metadata: string
  title: string
  url: string
}

interface TagGroupDefinition {
  description: string
  label: string
  keys: MetaTagKey[]
}

const HISTORY_STORAGE_KEY = 'link-preview-studio-history'
const THEME_STORAGE_KEY = 'link-preview-studio-theme'

const EMPTY_UTM: UTMParams = {
  source: '',
  medium: '',
  campaign: '',
  term: '',
  content: '',
}

const TAG_LABELS: Record<MetaTagKey, string> = {
  'meta:description': '<meta name="description">',
  'og:description': 'og:description',
  'og:image': 'og:image',
  'og:title': 'og:title',
  'og:url': 'og:url',
  'page:title': '<title>',
  'twitter:card': 'twitter:card',
  'twitter:description': 'twitter:description',
  'twitter:image': 'twitter:image',
  'twitter:title': 'twitter:title',
}

const TAG_GROUPS: TagGroupDefinition[] = [
  {
    description: 'Document fallback metadata',
    label: 'Basics',
    keys: ['page:title', 'meta:description'],
  },
  {
    description: 'Primary Open Graph fields',
    label: 'Open Graph',
    keys: ['og:title', 'og:description', 'og:image', 'og:url'],
  },
  {
    description: 'Twitter/X social card fields',
    label: 'Twitter',
    keys: ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'],
  },
]

const PLATFORM_OPTIONS: Array<{
  id: Platform
  hint: string
  label: string
}> = [
  {
    hint: 'Timeline card',
    id: 'x',
    label: 'X / Twitter',
  },
  {
    hint: 'Message unfurl',
    id: 'slack',
    label: 'Slack',
  },
  {
    hint: 'Feed attachment',
    id: 'linkedin',
    label: 'LinkedIn',
  },
]

const UTM_FIELDS: Array<{
  helper: string
  key: keyof UTMParams
  label: string
  placeholder: string
}> = [
  {
    helper: 'Where the click originates',
    key: 'source',
    label: 'Source',
    placeholder: 'newsletter',
  },
  {
    helper: 'The channel type',
    key: 'medium',
    label: 'Medium',
    placeholder: 'social',
  },
  {
    helper: 'The campaign name',
    key: 'campaign',
    label: 'Campaign',
    placeholder: 'spring-launch',
  },
  {
    helper: 'Optional search keyword',
    key: 'term',
    label: 'Term',
    placeholder: 'brand-story',
  },
  {
    helper: 'Optional creative variant',
    key: 'content',
    label: 'Content',
    placeholder: 'hero-card-a',
  },
]

function App() {
  const [urlInput, setUrlInput] = useState('')
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [utm, setUtm] = useState<UTMParams>(EMPTY_UTM)
  const [showUtmBuilder, setShowUtmBuilder] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedTag, setCopiedTag] = useState<MetaTagKey | null>(null)
  const [activePlatform, setActivePlatform] = useState<Platform>('x')
  const [tagFilter, setTagFilter] = useState<TagFilter>('all')
  const [screen, setScreen] = useState<Screen>(loadScreen)

  useEffect(() => {
    document.documentElement.dataset.theme = theme

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Theme persistence is optional, so ignore storage failures.
    }
  }, [theme])

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history))
    } catch {
      // History persistence is optional when storage is unavailable.
    }
  }, [history])

  useEffect(() => {
    if (!copiedTag) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      setCopiedTag(null)
    }, 1_500)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [copiedTag])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    const syncScreen = () => {
      setScreen(readScreenFromHash(window.location.hash))
    }

    syncScreen()
    window.addEventListener('hashchange', syncScreen)

    return () => {
      window.removeEventListener('hashchange', syncScreen)
    }
  }, [])

  async function inspectUrl(rawUrl: string, utmParams: UTMParams): Promise<void> {
    const trimmedUrl = rawUrl.trim()

    if (!trimmedUrl) {
      setError('Paste a public URL to generate a preview.')
      return
    }

    try {
      const parsedUrl = new URL(trimmedUrl)

      if (!/^https?:$/.test(parsedUrl.protocol)) {
        throw new Error()
      }
    } catch {
      setError('Enter a full URL that begins with http:// or https://.')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/preview', {
        body: JSON.stringify({
          url: trimmedUrl,
          utm: utmParams,
        }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })
      const payload = (await response.json().catch(() => null)) as
        | PreviewResponse
        | { error?: string }
        | null

      if (!response.ok || !payload || !('tags' in payload)) {
        throw new Error(
          payload && 'error' in payload && payload.error
            ? payload.error
            : 'Unable to inspect that page right now.',
        )
      }

      startTransition(() => {
        setPreview(payload)
        setHistory((currentHistory) =>
          upsertHistory(currentHistory, {
            checkedAt: payload.checkedAt,
            hostname: getHostname(payload.resolved.url),
            title: payload.resolved.title ?? 'Untitled page',
            url: payload.requestedUrl,
          }),
        )
      })
      navigateTo('workspace')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to inspect that page right now.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    void inspectUrl(urlInput, utm)
  }

  function handleThemeToggle(): void {
    setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'))
  }

  function navigateTo(nextScreen: Screen): void {
    if (typeof window === 'undefined') {
      setScreen(nextScreen)
      return
    }

    const nextHash = nextScreen === 'workspace' ? '#workspace' : '#home'

    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
      return
    }

    setScreen(nextScreen)
  }

  function handleUtmChange(key: keyof UTMParams, value: string): void {
    setUtm((currentUtm) => ({
      ...currentUtm,
      [key]: value,
    }))
  }

  function handleHistorySelect(item: HistoryItem): void {
    setUrlInput(item.url)
    setUtm(EMPTY_UTM)
    setShowUtmBuilder(false)
    void inspectUrl(item.url, EMPTY_UTM)
  }

  function handleResetUtm(): void {
    setUtm(EMPTY_UTM)
  }

  async function handleCopyTag(key: MetaTagKey, value: string | null): Promise<void> {
    if (!value) {
      return
    }

    try {
      await navigator.clipboard.writeText(value)
      setCopiedTag(key)
    } catch {
      setError('Clipboard access was blocked, so the tag value could not be copied.')
    }
  }

  const scoreStyle = {
    '--score': `${preview?.health.score ?? 0}%`,
  } as CSSProperties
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
    <div className="app-shell">
      {screen === 'home' ? (
        <>
          <header className="panel topbar topbar--home">
            <div className="topbar__main">
              <span className="eyebrow">Marketing QA for shared links</span>
              <h1>Link Preview Studio</h1>
              <p className="hero-text">
                Check what people will actually see before a link gets dropped into
                Slack, email, a launch deck, or a social post.
              </p>
            </div>

            <div className="topbar__meta topbar__meta--home">
              <button className="theme-toggle" onClick={handleThemeToggle} type="button">
                {theme === 'light' ? 'Dark mode' : 'Light mode'}
              </button>

              {preview ? (
                <button
                  className="nav-button nav-button--primary"
                  onClick={() => navigateTo('workspace')}
                  type="button"
                >
                  Open latest results
                </button>
              ) : null}
            </div>
          </header>

          <section className="panel command-panel command-panel--home">
            <div
              className={`command-panel__header ${
                preview ? '' : 'command-panel__header--compact'
              }`}
            >
              <div>
                <p className="section-label">Inspect a URL</p>
                <h2>Fetch the page and build the share preview</h2>
                <p className="section-note">
                  The page is fetched on the server so you can inspect metadata
                  without running into browser CORS limits.
                </p>
              </div>

              {preview ? (
                <div className="latest-result-card">
                  <p className="section-label">Latest result</p>
                  <div className="latest-result-card__grid">
                    <div>
                      <span>Host</span>
                      <strong>{getHostname(preview.resolved.url)}</strong>
                    </div>
                    <div>
                      <span>Health</span>
                      <strong>{preview.health.score}%</strong>
                    </div>
                    <div>
                      <span>Checked</span>
                      <strong>{formatTimestamp(preview.checkedAt)}</strong>
                    </div>
                  </div>
                  <button
                    className="nav-button nav-button--primary"
                    onClick={() => navigateTo('workspace')}
                    type="button"
                  >
                    Review workspace
                  </button>
                </div>
              ) : null}
            </div>

            <form className="url-form" onSubmit={handleSubmit}>
              <label className="field-group" htmlFor="url-input">
                <span className="field-label">Public URL</span>
                <div className="input-row">
                  <input
                    autoComplete="off"
                    id="url-input"
                    inputMode="url"
                    onChange={(event) => {
                      setUrlInput(event.target.value)
                      setError(null)
                    }}
                    placeholder="https://www.example.com/blog/launch-post"
                    spellCheck={false}
                    type="url"
                    value={urlInput}
                  />
                  <button className="primary-button" disabled={isLoading} type="submit">
                    {isLoading ? 'Inspecting...' : 'Generate preview'}
                  </button>
                </div>
              </label>

              <div className="form-toolbar">
                <button
                  className="secondary-button"
                  onClick={() => setShowUtmBuilder((currentState) => !currentState)}
                  type="button"
                >
                  {showUtmBuilder ? 'Hide UTM builder' : 'Add UTM parameters'}
                </button>

                <span className="form-hint">
                  Use the exact campaign URL the team plans to share.
                </span>
              </div>

              {showUtmBuilder ? (
                <div className="utm-builder">
                  <div className="utm-header">
                    <div>
                      <p className="field-label">UTM builder</p>
                      <p className="muted-copy">
                        Values are appended before the server fetches the page so
                        you can validate a campaign-ready link.
                      </p>
                    </div>
                    <button className="text-button" onClick={handleResetUtm} type="button">
                      Clear all
                    </button>
                  </div>

                  <div className="utm-grid">
                    {UTM_FIELDS.map((field) => (
                      <label className="field-group" htmlFor={`utm-${field.key}`} key={field.key}>
                        <span className="field-label">{field.label}</span>
                        <input
                          id={`utm-${field.key}`}
                          onChange={(event) => handleUtmChange(field.key, event.target.value)}
                          placeholder={field.placeholder}
                          type="text"
                          value={utm[field.key]}
                        />
                        <span className="field-helper">{field.helper}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
            </form>

            <div aria-live="polite" className="status-stack">
              {error ? (
                <div className="status-card status-card--error">
                  <p className="status-title">Preview unavailable</p>
                  <p>{error}</p>
                </div>
              ) : null}

              {preview && !error ? (
                <div className="status-card status-card--success">
                  <p className="status-title">Preview generated</p>
                  <p>
                    Checked <strong>{preview.requestedUrl}</strong> and resolved to{' '}
                    <strong>{preview.fetchedUrl}</strong>.
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        </>
      ) : (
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

              <button className="nav-button" onClick={() => navigateTo('home')} type="button">
                Back to fetch page
              </button>
            </div>

            <div className="workspace-header__actions">
              <button className="theme-toggle" onClick={handleThemeToggle} type="button">
                {theme === 'light' ? 'Dark mode' : 'Light mode'}
              </button>

              {preview ? (
                <div className="summary-strip">
                  <SummaryItem
                    label="Health score"
                    value={`${preview.health.score}%`}
                  />
                  <SummaryItem
                    label="Resolved host"
                    value={getHostname(preview.resolved.url)}
                  />
                  <SummaryItem
                    label="Status"
                    value={`HTTP ${preview.statusCode}`}
                  />
                  <SummaryItem
                    label="Checked"
                    value={formatTimestamp(preview.checkedAt)}
                  />
                </div>
              ) : null}
            </div>
          </header>

          {preview ? (
            <main className="dashboard">
              <div className="dashboard-main">
                <section className="panel preview-workspace">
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
                    onClick={() => setActivePlatform(platformOption.id)}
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
                    value={preview?.tags['og:url'] ? 'og:url present' : 'Using fetched URL'}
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

          <section className="panel audit-panel">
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
                  onClick={() => setTagFilter('all')}
                  role="tab"
                  type="button"
                >
                  All
                  <span>{REQUIRED_TAG_KEYS.length}</span>
                </button>
                <button
                  aria-selected={tagFilter === 'present'}
                  className={`filter-chip ${tagFilter === 'present' ? 'filter-chip--active' : ''}`}
                  onClick={() => setTagFilter('present')}
                  role="tab"
                  type="button"
                >
                  Present
                  <span>{presentCount}</span>
                </button>
                <button
                  aria-selected={tagFilter === 'missing'}
                  className={`filter-chip ${tagFilter === 'missing' ? 'filter-chip--active' : ''}`}
                  onClick={() => setTagFilter('missing')}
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
                        const value = preview?.tags[key] ?? null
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
                                onClick={() => void handleCopyTag(key, value)}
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
              </div>

              <aside className="dashboard-sidebar">
                <section className="panel health-panel">
            <div className="health-panel__header">
              <div>
                <p className="section-label">Meta health</p>
                <h2>Coverage and warnings</h2>
              </div>
              <div className="score-ring" style={scoreStyle}>
                <span>{preview?.health.score ?? 0}%</span>
              </div>
            </div>

            <div className="health-metrics">
              <MetricCard label="Present" value={`${presentCount} tags`} />
              <MetricCard label="Missing" value={`${missingCount} tags`} />
            </div>

            <p className="coverage-copy">
              {preview
                ? `${preview.health.present.length} of ${preview.health.total} required fields are present.`
                : 'Run a preview to score the page and surface missing fields.'}
            </p>

            <div className="coverage-list">
              {(preview?.warnings.length ?? 0) > 0 ? (
                preview?.warnings.map((warning) => (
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
                      className="history-button"
                      onClick={() => handleHistorySelect(item)}
                      type="button"
                    >
                      <span className="history-title">{item.title}</span>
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
                onClick={() => navigateTo('home')}
                type="button"
              >
                Go to fetch page
              </button>
            </section>
          )}
        </>
      )}
    </div>
  )
}

function PlatformPreview({
  card,
  platform,
}: {
  card: PlatformCardContent
  platform: Platform
}) {
  if (platform === 'x') {
    return (
      <div className="social-surface social-surface--x">
        <div className="x-shell">
          <div className="social-post-header">
            <div className="social-avatar">LP</div>
            <div className="social-author">
              <strong>Marketing QA Bot</strong>
              <span>@linkpreviewstudio</span>
            </div>
          </div>

          <p className="social-post-copy">
            Previewing how this URL would expand inside an X timeline post.
          </p>

          <div className="x-link-card">
            <PreviewImage className="preview-image--hero" image={card.image} label={card.label} />
            <div className="x-link-card__copy">
              <p className="platform-host">{card.hostname}</p>
              <h3>{card.title}</h3>
              <p className="platform-description">{card.description}</p>
              <p className="platform-url">{card.url}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (platform === 'slack') {
    return (
      <div className="social-surface social-surface--slack">
        <div className="slack-shell">
          <div className="slack-message">
            <div className="slack-avatar">M</div>

            <div className="slack-message__body">
              <div className="slack-author-row">
                <strong>Marketing Ops</strong>
                <span>#launch-room</span>
              </div>

              <p className="social-post-copy">
                Shared a link for final social preview review.
              </p>

              <div className="slack-unfurl">
                <div className="slack-unfurl__accent" style={{ backgroundColor: card.accent }} />

                <div className="slack-unfurl__copy">
                  <p className="platform-host">{card.hostname}</p>
                  <h3>{card.title}</h3>
                  <p className="platform-description">{card.description}</p>
                  <p className="platform-url">{card.url}</p>
                </div>

                <PreviewImage
                  className="preview-image--thumb"
                  image={card.image}
                  label={card.label}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="social-surface social-surface--linkedin">
      <div className="linkedin-shell">
        <div className="linkedin-header">
          <div className="social-avatar social-avatar--linkedin">in</div>
          <div className="social-author">
            <strong>Brand Team</strong>
            <span>Shared with your network</span>
          </div>
        </div>

        <p className="social-post-copy">
          This is how the URL attachment would look in a professional feed.
        </p>

        <div className="linkedin-card">
          <PreviewImage className="preview-image--hero" image={card.image} label={card.label} />
          <div className="linkedin-card__copy">
            <p className="platform-host">{card.hostname}</p>
            <h3>{card.title}</h3>
            <p className="platform-description">{card.description}</p>
            <p className="platform-url">{card.url}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function PreviewImage({
  className,
  image,
  label,
}: {
  className?: string
  image: string | null
  label: string
}) {
  const classes = ['preview-image', className, image ? '' : 'preview-image--empty']
    .filter(Boolean)
    .join(' ')

  return image ? (
    <div className={classes}>
      <img alt="" loading="lazy" referrerPolicy="no-referrer" src={image} />
    </div>
  ) : (
    <div className={classes}>
      <span>{label} preview image unavailable</span>
    </div>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function buildPlatformCard(
  platform: Platform,
  preview: PreviewResponse | null,
): PlatformCardContent {
  const platformOption = PLATFORM_OPTIONS.find((item) => item.id === platform)

  if (!preview) {
    return {
      accent: platform === 'slack' ? '#36c5f0' : platform === 'linkedin' ? '#0a66c2' : '#111111',
      description:
        'Run a preview to fill this surface with the extracted title, description, image, and URL.',
      hostname: 'waiting-for-a-url.com',
      image: null,
      label: platformOption?.label ?? platform,
      metadata:
        platform === 'x'
          ? 'summary_large_image'
          : platform === 'slack'
            ? 'shared link'
            : 'feed card',
      title: 'Preview placeholder',
      url: 'https://example.com/campaign-preview',
    }
  }

  const hostname = getHostname(preview.resolved.url)
  const fallbackTitle = preview.resolved.title ?? 'Untitled page'
  const fallbackDescription =
    preview.resolved.description ?? 'No supporting description was provided.'
  const fallbackImage = preview.resolved.image
  const shortUrl = formatCompactUrl(preview.resolved.url)

  if (platform === 'x') {
    return {
      accent: '#111111',
      description:
        firstDefined(
          preview.tags['twitter:description'],
          preview.tags['og:description'],
          preview.tags['meta:description'],
        ) ?? fallbackDescription,
      hostname,
      image:
        firstDefined(preview.tags['twitter:image'], preview.tags['og:image']) ??
        fallbackImage,
      label: 'X / Twitter',
      metadata: preview.tags['twitter:card'] ?? 'summary_large_image',
      title:
        firstDefined(
          preview.tags['twitter:title'],
          preview.tags['og:title'],
          preview.tags['page:title'],
        ) ?? fallbackTitle,
      url: shortUrl,
    }
  }

  if (platform === 'slack') {
    return {
      accent: '#36c5f0',
      description:
        firstDefined(
          preview.tags['og:description'],
          preview.tags['twitter:description'],
          preview.tags['meta:description'],
        ) ?? fallbackDescription,
      hostname,
      image:
        firstDefined(preview.tags['og:image'], preview.tags['twitter:image']) ??
        fallbackImage,
      label: 'Slack',
      metadata: 'shared link',
      title:
        firstDefined(
          preview.tags['og:title'],
          preview.tags['twitter:title'],
          preview.tags['page:title'],
        ) ?? fallbackTitle,
      url: shortUrl,
    }
  }

  return {
    accent: '#0a66c2',
    description:
      firstDefined(
        preview.tags['og:description'],
        preview.tags['twitter:description'],
        preview.tags['meta:description'],
      ) ?? fallbackDescription,
    hostname,
    image:
      firstDefined(preview.tags['og:image'], preview.tags['twitter:image']) ??
      fallbackImage,
    label: 'LinkedIn',
    metadata: 'feed card',
    title:
      firstDefined(
        preview.tags['og:title'],
        preview.tags['twitter:title'],
        preview.tags['page:title'],
      ) ?? fallbackTitle,
    url: shortUrl,
  }
}

function buildSourceRows(
  platform: Platform,
  preview: PreviewResponse | null,
): Array<{ label: string; value: string }> {
  if (!preview) {
    return [
      { label: 'Title source', value: 'Waiting for preview data' },
      { label: 'Description source', value: 'Waiting for preview data' },
      { label: 'Image source', value: 'Waiting for preview data' },
    ]
  }

  const titleKeys =
    platform === 'x'
      ? (['twitter:title', 'og:title', 'page:title'] as const)
      : (['og:title', 'twitter:title', 'page:title'] as const)
  const descriptionKeys =
    platform === 'x'
      ? (['twitter:description', 'og:description', 'meta:description'] as const)
      : (['og:description', 'twitter:description', 'meta:description'] as const)
  const imageKeys =
    platform === 'x'
      ? (['twitter:image', 'og:image'] as const)
      : (['og:image', 'twitter:image'] as const)

  return [
    {
      label: 'Title source',
      value: getSourceLabel(preview, titleKeys) ?? 'No social title found',
    },
    {
      label: 'Description source',
      value: getSourceLabel(preview, descriptionKeys) ?? 'No description found',
    },
    {
      label: 'Image source',
      value: getSourceLabel(preview, imageKeys) ?? 'No image tag found',
    },
  ]
}

function getSourceLabel(
  preview: PreviewResponse,
  keys: readonly MetaTagKey[],
): string | null {
  const sourceKey = keys.find((key) => Boolean(preview.tags[key]))
  return sourceKey ? TAG_LABELS[sourceKey] : null
}

function buildVisibleTagGroups(
  preview: PreviewResponse | null,
  tagFilter: TagFilter,
): TagGroupDefinition[] {
  return TAG_GROUPS.map((group) => ({
    ...group,
    keys: group.keys.filter((key) => {
      const hasValue = Boolean(preview?.tags[key])

      if (tagFilter === 'present') {
        return hasValue
      }

      if (tagFilter === 'missing') {
        return !hasValue
      }

      return true
    }),
  })).filter((group) => group.keys.length > 0)
}

function loadHistory(): HistoryItem[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const rawHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY)

    if (!rawHistory) {
      return []
    }

    const parsedHistory = JSON.parse(rawHistory) as HistoryItem[]
    return parsedHistory.slice(0, 10)
  } catch {
    return []
  }
}

function loadTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'light'
  }

  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)

    if (storedTheme === 'light' || storedTheme === 'dark') {
      return storedTheme
    }
  } catch {
    // Fall back to the system preference below.
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function loadScreen(): Screen {
  if (typeof window === 'undefined') {
    return 'home'
  }

  return readScreenFromHash(window.location.hash)
}

function readScreenFromHash(rawHash: string): Screen {
  return rawHash === '#workspace' ? 'workspace' : 'home'
}

function upsertHistory(
  currentHistory: HistoryItem[],
  item: HistoryItem,
): HistoryItem[] {
  return [item, ...currentHistory.filter((entry) => entry.url !== item.url)].slice(0, 10)
}

function firstDefined(...values: Array<string | null | undefined>): string | undefined {
  return values.find((value) => Boolean(value))
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function formatCompactUrl(url: string): string {
  try {
    const parsedUrl = new URL(url)
    const compactPath = parsedUrl.pathname === '/' ? '' : parsedUrl.pathname
    return `${parsedUrl.hostname.replace(/^www\./, '')}${compactPath}`
  } catch {
    return url
  }
}

function formatTimestamp(value: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

export default App
