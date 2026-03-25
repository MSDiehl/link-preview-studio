import { PLATFORM_OPTIONS, TAG_GROUPS, TAG_LABELS } from '../app/constants'
import type {
  Platform,
  PlatformCardContent,
  RefreshState,
  SourceRow,
  TagFilter,
  TagGroupDefinition,
} from '../app/types'
import type { HistoryItem, MetaTagKey, PreviewResponse } from '../types'

export function buildPlatformCard(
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

export function buildSourceRows(
  platform: Platform,
  preview: PreviewResponse | null,
): SourceRow[] {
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

export function buildVisibleTagGroups(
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

export function buildRefreshState(url: string | null): RefreshState {
  if (!url) {
    return {
      detail: 'Fetching fresh metadata and rebuilding the share preview.',
      label: 'Refreshing preview data',
    }
  }

  return {
    detail: url,
    label: `Refreshing ${getHostname(url)}`,
  }
}

export function upsertHistory(
  currentHistory: HistoryItem[],
  item: HistoryItem,
): HistoryItem[] {
  return [item, ...currentHistory.filter((entry) => entry.url !== item.url)].slice(0, 10)
}

export function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function formatCompactUrl(url: string): string {
  try {
    const parsedUrl = new URL(url)
    const compactPath = parsedUrl.pathname === '/' ? '' : parsedUrl.pathname
    return `${parsedUrl.hostname.replace(/^www\./, '')}${compactPath}`
  } catch {
    return url
  }
}

export function formatTimestamp(value: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

function firstDefined(...values: Array<string | null | undefined>): string | undefined {
  for (const value of values) {
    if (value) {
      return value
    }
  }

  return undefined
}

function getSourceLabel(
  preview: PreviewResponse,
  keys: readonly MetaTagKey[],
): string | null {
  const sourceKey = keys.find((key) => Boolean(preview.tags[key]))
  return sourceKey ? TAG_LABELS[sourceKey] : null
}
