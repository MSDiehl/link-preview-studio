import type { HistoryItem } from '../types'
import { HISTORY_STORAGE_KEY, THEME_STORAGE_KEY } from './constants'
import type { Screen, Theme } from './types'

export function loadHistory(): HistoryItem[] {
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

export function loadTheme(): Theme {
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

export function loadScreen(): Screen {
  if (typeof window === 'undefined') {
    return 'home'
  }

  return readScreenFromHash(window.location.hash)
}

export function readScreenFromHash(rawHash: string): Screen {
  return rawHash === '#workspace' ? 'workspace' : 'home'
}
