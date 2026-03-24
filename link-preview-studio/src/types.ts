export const REQUIRED_TAG_KEYS = [
  'og:title',
  'og:description',
  'og:image',
  'og:url',
  'twitter:card',
  'twitter:title',
  'twitter:description',
  'twitter:image',
  'page:title',
  'meta:description',
] as const

export type MetaTagKey = (typeof REQUIRED_TAG_KEYS)[number]

export interface UTMParams {
  source: string
  medium: string
  campaign: string
  term: string
  content: string
}

export interface PreviewHealth {
  total: number
  present: MetaTagKey[]
  missing: MetaTagKey[]
  score: number
}

export interface PreviewResponse {
  checkedAt: string
  fetchedUrl: string
  requestedUrl: string
  resolved: {
    description: string | null
    image: string | null
    title: string | null
    twitterCard: string | null
    url: string
  }
  statusCode: number
  tags: Record<MetaTagKey, string | null>
  warnings: string[]
  health: PreviewHealth
}

export interface HistoryItem {
  checkedAt: string
  hostname: string
  title: string
  url: string
}
