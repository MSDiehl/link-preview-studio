import type { MetaTagKey, UTMParams } from '../types'

export type Theme = 'light' | 'dark'
export type Platform = 'x' | 'slack' | 'linkedin'
export type Screen = 'home' | 'workspace'
export type TagFilter = 'all' | 'present' | 'missing'

export interface PlatformCardContent {
  accent: string
  description: string
  hostname: string
  image: string | null
  label: string
  metadata: string
  title: string
  url: string
}

export interface TagGroupDefinition {
  description: string
  label: string
  keys: MetaTagKey[]
}

export interface PlatformOption {
  id: Platform
  hint: string
  label: string
}

export interface RefreshState {
  detail: string
  label: string
}

export interface SourceRow {
  label: string
  value: string
}

export interface UTMFieldDefinition {
  helper: string
  key: keyof UTMParams
  label: string
  placeholder: string
}
