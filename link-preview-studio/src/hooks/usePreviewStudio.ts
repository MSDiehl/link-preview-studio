import { startTransition, useEffect, useState } from 'react'

import { EMPTY_UTM, HISTORY_STORAGE_KEY, THEME_STORAGE_KEY } from '../app/constants'
import { loadHistory, loadScreen, loadTheme, readScreenFromHash } from '../app/storage'
import type { Platform, Screen, TagFilter, Theme } from '../app/types'
import { buildRefreshState, getHostname, upsertHistory } from '../utils/preview'
import type {
  HistoryItem,
  MetaTagKey,
  PreviewResponse,
  UTMParams,
} from '../types'

export function usePreviewStudio() {
  const [urlInput, setUrlInput] = useState('')
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [utm, setUtm] = useState<UTMParams>(EMPTY_UTM)
  const [showUtmBuilder, setShowUtmBuilder] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [pendingRequestUrl, setPendingRequestUrl] = useState<string | null>(null)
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
    setPendingRequestUrl(trimmedUrl)
    setError(null)

    let requestSucceeded = false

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

      requestSucceeded = true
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
        setPendingRequestUrl(null)
        setIsLoading(false)
      })
      navigateTo('workspace')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to inspect that page right now.',
      )
    } finally {
      if (!requestSucceeded) {
        setPendingRequestUrl(null)
        setIsLoading(false)
      }
    }
  }

  function submitPreview(): void {
    void inspectUrl(urlInput, utm)
  }

  function updateUrlInput(value: string): void {
    setUrlInput(value)
    setError(null)
  }

  function toggleTheme(): void {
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

  function toggleUtmBuilder(): void {
    setShowUtmBuilder((currentState) => !currentState)
  }

  function updateUtm(key: keyof UTMParams, value: string): void {
    setUtm((currentUtm) => ({
      ...currentUtm,
      [key]: value,
    }))
  }

  function selectHistoryItem(item: HistoryItem): void {
    setUrlInput(item.url)
    setUtm(EMPTY_UTM)
    setShowUtmBuilder(false)
    void inspectUrl(item.url, EMPTY_UTM)
  }

  function resetUtm(): void {
    setUtm(EMPTY_UTM)
  }

  async function copyTag(key: MetaTagKey, value: string | null): Promise<void> {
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

  const isRefreshingPreview = isLoading && preview !== null
  const activeHistoryUrl = pendingRequestUrl ?? preview?.requestedUrl ?? null
  const refreshState = buildRefreshState(pendingRequestUrl)
  const refreshAnnouncement = isRefreshingPreview
    ? `Refreshing preview data for ${pendingRequestUrl ?? 'the selected URL'}.`
    : ''

  return {
    activeHistoryUrl,
    activePlatform,
    copiedTag,
    error,
    history,
    isLoading,
    isRefreshingPreview,
    pendingRequestUrl,
    preview,
    refreshAnnouncement,
    refreshState,
    screen,
    setActivePlatform,
    setTagFilter,
    showUtmBuilder,
    submitPreview,
    copyTag,
    navigateTo,
    resetUtm,
    selectHistoryItem,
    tagFilter,
    theme,
    toggleTheme,
    toggleUtmBuilder,
    updateUtm,
    updateUrlInput,
    urlInput,
    utm,
  }
}
