import type { FormEvent } from 'react'

import { UTM_FIELDS } from '../../app/constants'
import type { RefreshState, Theme } from '../../app/types'
import { formatTimestamp, getHostname } from '../../utils/preview'
import type { PreviewResponse, UTMParams } from '../../types'
import LoadingOverlay from '../shared/LoadingOverlay'

interface HomeScreenProps {
  error: string | null
  isLoading: boolean
  isRefreshingPreview: boolean
  onOpenWorkspace: () => void
  onResetUtm: () => void
  onSubmit: () => void
  onThemeToggle: () => void
  onToggleUtmBuilder: () => void
  onUrlInputChange: (value: string) => void
  onUtmChange: (key: keyof UTMParams, value: string) => void
  preview: PreviewResponse | null
  refreshState: RefreshState
  showUtmBuilder: boolean
  theme: Theme
  urlInput: string
  utm: UTMParams
}

function HomeScreen({
  error,
  isLoading,
  isRefreshingPreview,
  onOpenWorkspace,
  onResetUtm,
  onSubmit,
  onThemeToggle,
  onToggleUtmBuilder,
  onUrlInputChange,
  onUtmChange,
  preview,
  refreshState,
  showUtmBuilder,
  theme,
  urlInput,
  utm,
}: HomeScreenProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit()
  }

  return (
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
          <button className="theme-toggle" onClick={onThemeToggle} type="button">
            {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>

          {preview ? (
            <button
              className="nav-button nav-button--primary"
              onClick={onOpenWorkspace}
              type="button"
            >
              Open latest results
            </button>
          ) : null}
        </div>
      </header>

      <section className="panel command-panel command-panel--home">
        <div
          className={`command-panel__header ${preview ? '' : 'command-panel__header--compact'}`}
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
            <div
              aria-busy={isRefreshingPreview}
              className={`latest-result-card ${isRefreshingPreview ? 'loading-surface' : ''}`}
            >
              {isRefreshingPreview ? (
                <LoadingOverlay detail={refreshState.detail} label={refreshState.label} />
              ) : null}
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
                onClick={onOpenWorkspace}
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
                onChange={(event) => onUrlInputChange(event.target.value)}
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
              onClick={onToggleUtmBuilder}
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
                <button className="text-button" onClick={onResetUtm} type="button">
                  Clear all
                </button>
              </div>

              <div className="utm-grid">
                {UTM_FIELDS.map((field) => (
                  <label className="field-group" htmlFor={`utm-${field.key}`} key={field.key}>
                    <span className="field-label">{field.label}</span>
                    <input
                      id={`utm-${field.key}`}
                      onChange={(event) => onUtmChange(field.key, event.target.value)}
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
  )
}

export default HomeScreen
